import { SoundEngine } from './audio';
import { ENEMIES } from './data/enemies';
import { MAPS } from './data/maps';
import { TOWERS, getNextLevelStats } from './data/towers';
import { generateEndlessWave, type EndlessWaveSpec } from './endlessWaves';
import { bakePath, samplePath } from './path';
import { ObjectPool } from './pool';
import { generateProceduralMap, getLocalDateKey } from './proceduralMap';
import { CanvasRenderer } from './renderer';
import { getClassicCampaignLevel } from './campaign/campaignGenerator';
import { computeUnlockedHats, loadSaveData, persistSaveData, recordCampaignLevelClear, recordEndlessWave } from './storage';
import type {
  AmberGemEntity,
  BakedPath,
  CampaignLevelMeta,
  CampaignMapId,
  EnemyEntity,
  EnemyId,
  FloatingTextEntity,
  GameMode,
  GamePhase,
  HatId,
  HudSnapshot,
  MapDef,
  MapId,
  MapTheme,
  ParticleEntity,
  ProjectileEntity,
  PuddleEntity,
  SaveData,
  SelectedPadInfo,
  TowerEntity,
  TowerId,
  WaveBannerInfo,
} from './types';

export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.05;
export const MAX_SUB_STEPS = 4;

const ROAR_COOLDOWN = 45;
const SHOWER_COOLDOWN = 60;
const GEM_PICKUP_RADIUS = 40;
const PAD_HIT_RADIUS = 46;
const WAVE_PREP_COUNTDOWN = 12;
const EARLY_CALL_BONUS = 15;
const HIGH_GROUND_RANGE_MULT = 1.25;
export const MAX_ACTIVE_ENEMIES = 65;

interface ScheduledSpawn {
  enemyId: EnemyId;
  pathIndex: number;
  spawnTime: number;
  hpMultiplier: number;
  speedMultiplier: number;
  rewardMultiplier: number;
}

export type HudListener = (snapshot: HudSnapshot) => void;

export function computeVolcanoStars(eggsRemaining: number, maxEggs: number): number {
  if (eggsRemaining >= maxEggs) return 3;
  if (eggsRemaining >= 3) return 2;
  return 1;
}

export function computeExpectedDamage(
  baseDamage: number,
  armorRule: 'reduced' | 'full',
  airBonus: number,
  targetArmor: boolean,
  targetFlying: boolean,
): number {
  let dmg = baseDamage;
  if (targetFlying && airBonus > 0) {
    dmg *= 1 + airBonus;
  }
  if (targetArmor && armorRule === 'reduced') {
    dmg *= 0.5;
  }
  return Math.max(1, Math.round(dmg));
}

export class GameSimulation {
  private renderer: CanvasRenderer | null = null;
  readonly audio = new SoundEngine();
  private hudListener: HudListener | null = null;
  private rafId: number | null = null;
  private lastFrameTime = 0;
  private accumulator = 0;

  save: SaveData = loadSaveData();
  mode: GameMode = 'sunny';
  mapId: MapId = 'jungle_river';
  phase: GamePhase = 'TITLE';
  map: MapDef = MAPS.jungle_river;
  bakedPaths: BakedPath[] = [];

  amber = 200;
  eggs = 10;
  maxEggs = 10;
  waveIndex = 0;
  waveState: 'PREP' | 'ACTIVE' | 'CLEARING' = 'PREP';
  nextWaveCountdown = WAVE_PREP_COUNTDOWN;
  waveElapsed = 0;
  spawnQueue: ScheduledSpawn[] = [];
  speed: 1 | 2 = 1;

  roarCooldown = 0;
  showerCooldown = 0;
  sunnyTrickleTimer = 0;
  time = 0;

  towers: TowerEntity[] = [];
  enemies: EnemyEntity[] = [];
  private nextUid = 1;

  readonly projectiles: ObjectPool<ProjectileEntity>;
  readonly particles: ObjectPool<ParticleEntity>;
  readonly floatingTexts: ObjectPool<FloatingTextEntity>;
  readonly puddles: ObjectPool<PuddleEntity>;
  readonly amberGems: ObjectPool<AmberGemEntity>;

  selectedPadId: string | null = null;
  private pointerDown = false;
  private gemCombo = 0;
  private gemComboTimer = 0;

  shakeTimer = 0;
  shakeIntensity = 0;
  roarAnimTimer = 0;
  showerAnimTimer = 0;
  rescueAnimTimer = 0;
  rescueBannerTimer = 0;
  eggCheerTimer = 0;
  eggLossPulse = 0;
  amberBounce = 0;

  campaignLevel: CampaignLevelMeta | null = null;
  private campaignHpMult = 1;
  private campaignSpeedMult = 1;
  private campaignAmberMult = 1;
  isEndless = false;
  isDailyExpedition = false;
  expeditionSeed: number | null = null;
  beatBestWave = false;
  private initialBestEndlessWave = 0;

  starsEarned = 0;
  newlyUnlockedHats: HatId[] = [];
  stats = {
    crittersPopped: 0,
    maxGemCombo: 0,
    eggsSaved: 0,
    amberCollected: 0,
  };

  private lastHudKey = '';

  constructor(options?: { canvas?: HTMLCanvasElement; onHud?: HudListener }) {
    this.projectiles = new ObjectPool<ProjectileEntity>(256, () => ({
      active: false,
      kind: 'dart',
      towerId: 'raptor',
      towerLevel: 1,
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      targetX: 0,
      targetY: 0,
      vx: 0,
      vy: 0,
      speed: 520,
      damage: 0,
      reservedDamage: 0,
      targetUid: -1,
      armorRule: 'reduced',
      airBonus: 0,
      splashRadius: 0,
      slowPercent: 0,
      slowDuration: 0,
      pierceRemaining: 0,
      piercedUid: -1,
      flightProgress: 0,
      flightDuration: 0.5,
      maxTravelDist: 0,
      traveledDist: 0,
      spawnPuddle: false,
      clusterOnImpact: false,
    }));

    this.particles = new ObjectPool<ParticleEntity>(512, () => ({
      active: false,
      kind: 'dot',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 4,
      maxRadius: 4,
      color: '#FFFFFF',
      alpha: 1,
      life: 0,
      maxLife: 0.4,
      gravity: 0,
    }));

    this.floatingTexts = new ObjectPool<FloatingTextEntity>(96, () => ({
      active: false,
      text: '',
      x: 0,
      y: 0,
      vy: -38,
      color: '#FEF08A',
      life: 0,
      maxLife: 0.85,
      scale: 1,
    }));

    this.puddles = new ObjectPool<PuddleEntity>(32, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 48,
      slowPercent: 0.5,
      life: 0,
      maxLife: 3,
    }));

    this.amberGems = new ObjectPool<AmberGemEntity>(96, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      groundY: 0,
      value: 8,
      age: 0,
      magnetizing: false,
      bouncePhase: 0,
    }));

    this.audio.setMuted(this.save.muted);
    if (options?.canvas) {
      this.attachCanvas(options.canvas);
    }
    if (options?.onHud) {
      this.hudListener = options.onHud;
    }
    this.bakedPaths = this.map.paths.map((pts) => bakePath(pts, 4));
  }

  attachCanvas(canvas: HTMLCanvasElement): void {
    try {
      this.renderer = new CanvasRenderer(canvas);
    } catch {
      this.renderer = null; // No 2D context: keep the menus usable instead of crashing.
    }
  }

  setHudListener(listener: HudListener | null): void {
    this.hudListener = listener;
    this.emitHud(true);
  }

  resize(width: number, height: number): void {
    this.renderer?.resize(width, height);
    this.emitHud(true);
  }

  startLoop(): void {
    if (this.rafId !== null || typeof requestAnimationFrame === 'undefined') return;
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      const frameDt = Math.min(Math.max(0, (now - this.lastFrameTime) / 1000), MAX_FRAME_DT);
      this.lastFrameTime = now;
      this.advanceFrame(frameDt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopLoop(): void {
    if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  // Fixed-timestep loop: 2x executes two 1/60s ticks rather than doubling dt, preventing tunneling.
  advanceFrame(frameDt: number): number {
    let steps = 0;
    if (this.phase === 'PLAYING') {
      this.accumulator += frameDt * this.speed;
      while (this.accumulator >= FIXED_DT && steps < MAX_SUB_STEPS) {
        this.stepSimulation(FIXED_DT);
        this.accumulator -= FIXED_DT;
        steps++;
      }
      if (this.accumulator >= FIXED_DT) {
        this.accumulator %= FIXED_DT;
      }
    }
    this.stepVisualFX(frameDt);
    this.renderFrame();
    this.emitHud(false);
    return steps;
  }

  private resetRunState(mode: GameMode): void {
    this.bakedPaths = this.map.paths.map((pts) => bakePath(pts, 4));
    this.phase = 'PLAYING';
    this.maxEggs = mode === 'sunny' ? 10 : 5;
    this.eggs = this.maxEggs;
    this.amber = this.map.startingAmber[mode];
    this.waveIndex = 0;
    this.waveState = 'PREP';
    this.nextWaveCountdown = WAVE_PREP_COUNTDOWN;
    this.waveElapsed = 0;
    this.spawnQueue = [];
    this.speed = 1;
    this.accumulator = 0;

    this.roarCooldown = 0;
    this.showerCooldown = 0;
    this.sunnyTrickleTimer = 0;
    this.selectedPadId = null;
    this.gemCombo = 0;
    this.gemComboTimer = 0;
    this.shakeTimer = 0;
    this.roarAnimTimer = 0;
    this.showerAnimTimer = 0;
    this.rescueAnimTimer = 0;
    this.rescueBannerTimer = 0;
    this.eggCheerTimer = 0;
    this.eggLossPulse = 0;
    this.amberBounce = 0;

    this.starsEarned = 0;
    this.newlyUnlockedHats = [];
    this.stats = {
      crittersPopped: 0,
      maxGemCombo: 0,
      eggsSaved: this.eggs,
      amberCollected: 0,
    };

    this.towers = [];
    this.enemies = [];
    this.projectiles.clear();
    this.particles.clear();
    this.floatingTexts.clear();
    this.puddles.clear();
    this.amberGems.clear();
  }

  private getCurrentSavedBestWave(mode: GameMode, isDaily: boolean): number {
    if (isDaily) {
      const todayKey = getLocalDateKey();
      return this.save.dailyBestWave.date === todayKey ? this.save.dailyBestWave[mode] : 0;
    }
    return this.save.bestEndlessWave[mode];
  }

  startMap(mapId: CampaignMapId, mode: GameMode): void {
    this.campaignLevel = null;
    this.campaignHpMult = 1;
    this.campaignSpeedMult = 1;
    this.campaignAmberMult = 1;
    this.mapId = mapId;
    this.mode = mode;
    this.map = MAPS[mapId];
    this.isEndless = false;
    this.isDailyExpedition = false;
    this.expeditionSeed = null;
    this.beatBestWave = false;
    this.initialBestEndlessWave = 0;
    this.resetRunState(mode);
    this.emitHud(true);
  }

  startCampaignLevel(continentId: string, levelNumber: number, mode: GameMode): void {
    const level = getClassicCampaignLevel(continentId, levelNumber);
    this.campaignLevel = level.meta;
    this.campaignHpMult = level.hpMultiplier;
    this.campaignSpeedMult = level.speedMultiplier;
    this.campaignAmberMult = level.amberBonusMultiplier;
    this.mapId = level.mapDef.id;
    this.mode = mode;
    this.map = level.mapDef;
    this.isEndless = false;
    this.isDailyExpedition = false;
    this.expeditionSeed = level.meta.seed;
    this.beatBestWave = false;
    this.initialBestEndlessWave = 0;
    this.resetRunState(mode);
    this.emitHud(true);
  }

  startEndless(mode: GameMode, seed: number, isDaily: boolean, themeOverride?: MapTheme): void {
    const normalizedSeed = (seed >>> 0) || 1;
    this.campaignLevel = null;
    this.campaignHpMult = 1;
    this.campaignSpeedMult = 1;
    this.campaignAmberMult = 1;
    this.mapId = 'endless';
    this.mode = mode;
    this.map = generateProceduralMap(normalizedSeed, themeOverride);
    this.isEndless = true;
    this.isDailyExpedition = isDaily;
    this.expeditionSeed = normalizedSeed;
    this.initialBestEndlessWave = this.getCurrentSavedBestWave(mode, isDaily);
    this.beatBestWave = false;
    this.resetRunState(mode);
    this.emitHud(true);
  }

  /** Seamlessly continues a victorious campaign defense into Endless mode. */
  continueIntoEndless(): void {
    if (this.phase !== 'VICTORY' && this.phase !== 'PLAYING') return;
    this.isEndless = true;
    this.isDailyExpedition = false;
    this.expeditionSeed = null;
    this.initialBestEndlessWave = this.getCurrentSavedBestWave(this.mode, false);
    this.beatBestWave = false;
    this.phase = 'PLAYING';
    this.waveState = 'PREP';
    this.nextWaveCountdown = WAVE_PREP_COUNTDOWN;
    this.selectedPadId = null;
    this.emitHud(true);
  }

  getWaveSpec(index: number): EndlessWaveSpec {
    if (!this.isEndless && index < this.map.waves.length) {
      return {
        waveNumber: index + 1,
        wave: this.map.waves[index],
        hpMultiplier: this.campaignHpMult,
        speedMultiplier: this.campaignSpeedMult,
        rewardMultiplier: this.campaignAmberMult,
      };
    }
    return generateEndlessWave(index + 1, this.bakedPaths.length, this.expeditionSeed ?? 1337);
  }



  setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase !== 'PLAYING') {
      this.selectedPadId = null;
    }
    this.emitHud(true);
  }

  togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.selectedPadId = null;
      this.emitHud(true);
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.emitHud(true);
    }
  }

  pauseForBackground(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.selectedPadId = null;
      this.emitHud(true);
    }
    this.audio.suspend();
  }

  toggleSpeed(): void {
    this.speed = this.speed === 1 ? 2 : 1;
    this.emitHud(true);
  }

  toggleMute(): boolean {
    const next = !this.save.muted;
    this.save = persistSaveData({ ...this.save, muted: next });
    this.audio.setMuted(next);
    this.emitHud(true);
    return next;
  }

  equipHat(hatId: HatId | null): void {
    if (hatId !== null && !this.save.unlockedHats.includes(hatId)) return;
    this.save = persistSaveData({ ...this.save, equippedHat: hatId });
    this.emitHud(true);
  }

  getEffectiveRange(tower: TowerEntity): number {
    const base = TOWERS[tower.id].levels[tower.level - 1].range;
    return Math.round(base * (tower.highGround ? HIGH_GROUND_RANGE_MULT : 1));
  }

  placeTower(padId: string, towerId: TowerId): boolean {
    const pad = this.map.pads.find((p) => p.id === padId);
    if (!pad) return false;
    if (this.towers.some((t) => t.padId === padId)) return false;

    const cost = TOWERS[towerId].levels[0].cost;
    if (this.amber < cost) return false;

    this.amber -= cost;
    this.towers.push({
      uid: this.nextUid++,
      padId: pad.id,
      id: towerId,
      level: 1,
      x: pad.x,
      y: pad.y,
      highGround: Boolean(pad.highGround),
      totalInvested: cost,
      cooldown: 0.1,
      aimAngle: 0,
      facingLeft: false,
      recoilTimer: 0,
      hopTimer: 0.28,
      shotCounter: 0,
      amberTimer: TOWERS[towerId].levels[0].amberInterval ?? 10,
      doubleShotPending: 0,
      doubleShotTargetUid: -1,
    });

    this.selectedPadId = null;
    this.audio.playBuild();
    this.spawnBurst(pad.x, pad.y, '#FEF08A', 8);
    this.emitHud(true);
    return true;
  }

  upgradeTower(padId: string): boolean {
    const tower = this.towers.find((t) => t.padId === padId);
    if (!tower) return false;

    const nextStats = getNextLevelStats(TOWERS[tower.id], tower.level);
    if (!nextStats || this.amber < nextStats.cost) return false;

    this.amber -= nextStats.cost;
    tower.totalInvested += nextStats.cost;
    tower.level = (tower.level + 1) as 1 | 2 | 3;
    tower.hopTimer = 0.28;
    if (tower.id === 'brachio' && nextStats.amberInterval) {
      tower.amberTimer = Math.min(tower.amberTimer, nextStats.amberInterval);
    }

    this.selectedPadId = null;
    this.audio.playUpgrade();
    this.spawnBurst(tower.x, tower.y, '#FACC15', 12);
    this.spawnFloatingText('Lv.' + tower.level + '!', tower.x, tower.y - 28, '#4ADE80', 1.1);
    this.emitHud(true);
    return true;
  }

  sellTower(padId: string): number {
    const idx = this.towers.findIndex((t) => t.padId === padId);
    if (idx === -1) return 0;

    const tower = this.towers[idx];
    const refund = Math.floor(tower.totalInvested * 0.8);
    this.amber += refund;
    this.towers.splice(idx, 1);
    this.selectedPadId = null;

    this.audio.playSell();
    this.spawnBurst(tower.x, tower.y, '#F59E0B', 8);
    this.spawnFloatingText('+' + refund, tower.x, tower.y - 16, '#FACC15', 1.0);
    this.emitHud(true);
    return refund;
  }

  dismissSelection(): void {
    if (this.selectedPadId !== null) {
      this.selectedPadId = null;
      this.emitHud(true);
    }
  }

  callWaveEarly(): boolean {
    if (this.phase !== 'PLAYING' || this.waveState !== 'PREP') return false;
    if (this.waveIndex >= this.map.waves.length) return false;

    this.amber += EARLY_CALL_BONUS;
    this.stats.amberCollected += EARLY_CALL_BONUS;
    this.amberBounce = 0.25;
    const cave = this.map.cavePositions[0];
    this.spawnFloatingText('+' + EARLY_CALL_BONUS + '!', cave.x + 40, cave.y - 20, '#4ADE80', 1.15);
    this.audio.playAmberCollect(3);
    this.beginWave();
    this.emitHud(true);
    return true;
  }

  activateMegaRoar(): boolean {
    if (this.phase !== 'PLAYING' || this.roarCooldown > 0) return false;
    this.roarCooldown = ROAR_COOLDOWN;
    this.roarAnimTimer = 0.95;
    this.shakeTimer = 0.7;
    this.shakeIntensity = 6;
    this.audio.playRoar();

    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.distance = Math.max(0, e.distance - 95);
      const bp = this.bakedPaths[e.pathIndex];
      const pt = samplePath(bp, e.distance);
      e.x = pt.x;
      e.y = pt.y;
      e.remainingDistance = Math.max(0, bp.totalLength - e.distance);

      if (e.boss) {
        e.slowFactor = Math.max(e.slowFactor, 0.5);
        e.slowTimer = Math.max(e.slowTimer, 2.0);
      } else {
        e.stunTimer = Math.max(e.stunTimer, 2.0);
        this.spawnFloatingText('STUN!', e.x, e.y - 24, '#FACC15', 0.95);
      }
    }

    this.emitHud(true);
    return true;
  }

  activateBerryShower(): boolean {
    if (this.phase !== 'PLAYING' || this.showerCooldown > 0) return false;
    this.showerCooldown = SHOWER_COOLDOWN;
    this.showerAnimTimer = 1.4;
    this.audio.playBerryShower();

    for (let i = 0; i < 6; i++) {
      const gx = 200 + i * 170 + ((i % 2) * 35 - 15);
      const gy = 180 + ((i * 137) % 340);
      this.spawnAmberGem(gx, gy - 80, gy, 10);
    }

    this.emitHud(true);
    return true;
  }

  // Hit priority: Amber Gems (40px) strictly beat Build Pads (46px) so swiping gems never opens a wheel.
  handlePointerDown(clientX: number, clientY: number): void {
    this.audio.unlock();
    if (this.phase !== 'PLAYING' || !this.renderer) return;

    const world = this.renderer.viewportToWorld(clientX, clientY);
    this.pointerDown = true;
    if (this.collectGemsNear(world.x, world.y) > 0) {
      return;
    }

    let hitPadId: string | null = null;
    let bestDist = PAD_HIT_RADIUS;
    for (const pad of this.map.pads) {
      const d = Math.hypot(pad.x - world.x, pad.y - world.y);
      if (d <= bestDist) {
        bestDist = d;
        hitPadId = pad.id;
      }
    }

    if (hitPadId) {
      this.selectedPadId = this.selectedPadId === hitPadId ? null : hitPadId;
      this.emitHud(true);
    } else if (this.selectedPadId !== null) {
      this.selectedPadId = null;
      this.emitHud(true);
    }
  }

  // Any held pointer sweeps up gems, even if it started on empty terrain or a pad.
  handlePointerMove(clientX: number, clientY: number): void {
    if (!this.pointerDown || this.phase !== 'PLAYING' || !this.renderer) return;
    const world = this.renderer.viewportToWorld(clientX, clientY);
    this.collectGemsNear(world.x, world.y);
  }

  handlePointerUp(): void {
    this.pointerDown = false;
  }

  collectGemsNear(wx: number, wy: number): number {
    let collected = 0;
    for (const g of this.amberGems.items) {
      if (!g.active) continue;
      if (Math.hypot(g.x - wx, g.y - wy) <= GEM_PICKUP_RADIUS) {
        this.bankGem(g, true);
        collected++;
      }
    }
    return collected;
  }

  private bankGem(g: AmberGemEntity, tapped: boolean): void {
    g.active = false;
    this.amber += g.value;
    this.stats.amberCollected += g.value;
    this.amberBounce = 0.22;

    if (tapped) {
      this.gemComboTimer = 1.2;
      this.audio.playAmberCollect(this.gemCombo);
      this.gemCombo++;
      if (this.gemCombo > this.stats.maxGemCombo) {
        this.stats.maxGemCombo = this.gemCombo;
      }
    }

    this.spawnBurst(g.x, g.y, '#FEF08A', 6);
    this.spawnFloatingText('+' + g.value, g.x, g.y - 10, '#FEF08A', 0.95);
    this.emitHud(false);
  }

  stepSimulation(dt: number): void {
    this.time += dt;

    if (this.roarCooldown > 0) this.roarCooldown = Math.max(0, this.roarCooldown - dt);
    if (this.showerCooldown > 0) this.showerCooldown = Math.max(0, this.showerCooldown - dt);
    if (this.gemComboTimer > 0) {
      this.gemComboTimer -= dt;
      if (this.gemComboTimer <= 0) this.gemCombo = 0;
    }

    this.updateWaveState(dt);
    this.updatePuddles(dt);
    this.updateEnemies(dt);
    this.updateTowers(dt);
    this.updateProjectiles(dt);
    this.updateAmberGems(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
  }

  private stepVisualFX(dt: number): void {
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.roarAnimTimer > 0) this.roarAnimTimer = Math.max(0, this.roarAnimTimer - dt);
    if (this.showerAnimTimer > 0) this.showerAnimTimer = Math.max(0, this.showerAnimTimer - dt);
    if (this.rescueAnimTimer > 0) this.rescueAnimTimer = Math.max(0, this.rescueAnimTimer - dt);
    if (this.rescueBannerTimer > 0) this.rescueBannerTimer = Math.max(0, this.rescueBannerTimer - dt);
    if (this.eggCheerTimer > 0) this.eggCheerTimer = Math.max(0, this.eggCheerTimer - dt);
    if (this.eggLossPulse > 0) this.eggLossPulse = Math.max(0, this.eggLossPulse - dt);
    if (this.amberBounce > 0) this.amberBounce = Math.max(0, this.amberBounce - dt);
  }

  private updateWaveState(dt: number): void {
    if (this.waveState === 'PREP') {
      if (this.waveIndex > 0 || this.towers.length > 0) {
        this.nextWaveCountdown -= dt;
        if (this.nextWaveCountdown <= 0) {
          this.beginWave();
        }
      }
      return;
    }

    if (this.waveState === 'ACTIVE') {
      this.waveElapsed += dt;

      if (this.mode === 'sunny') {
        this.sunnyTrickleTimer += dt;
        if (this.sunnyTrickleTimer >= 4) {
          this.sunnyTrickleTimer -= 4;
          this.amber += 3;
          this.stats.amberCollected += 3;
        }
      }

      while (this.spawnQueue.length > 0 && this.spawnQueue[0].spawnTime <= this.waveElapsed) {
        if (this.enemies.length >= MAX_ACTIVE_ENEMIES) {
          this.spawnQueue[0].spawnTime = this.waveElapsed + 0.25;
          break;
        }
        const next = this.spawnQueue.shift()!;
        this.spawnEnemy(
          next.enemyId,
          next.pathIndex,
          0,
          next.hpMultiplier,
          next.speedMultiplier,
          next.rewardMultiplier,
        );
      }

      if (this.spawnQueue.length === 0 && this.enemies.length === 0) {
        this.onWaveCleared();
      }
    }
  }

  beginWave(): void {
    if (!this.isEndless && this.waveIndex >= this.map.waves.length) return;
    const spec = this.getWaveSpec(this.waveIndex);

    this.waveState = 'ACTIVE';
    this.waveElapsed = 0;
    this.nextWaveCountdown = 0;
    this.spawnQueue = [];

    for (const group of spec.wave.groups) {
      const pathIdx = group.pathIndex ?? 0;
      for (let i = 0; i < group.count; i++) {
        this.spawnQueue.push({
          enemyId: group.enemyId,
          pathIndex: Math.min(pathIdx, this.bakedPaths.length - 1),
          spawnTime: group.delay + i * group.interval,
          hpMultiplier: spec.hpMultiplier,
          speedMultiplier: spec.speedMultiplier,
          rewardMultiplier: spec.rewardMultiplier,
        });
      }
    }
    this.spawnQueue.sort((a, b) => a.spawnTime - b.spawnTime);
  }

  private onWaveCleared(): void {
    this.eggCheerTimer = 1.2;
    this.audio.playUpgrade();

    for (const t of this.towers) {
      if (t.id === 'brachio' && t.level === 3) {
        this.spawnAmberGem(t.x, t.y - 16, t.y + 18, 35);
      }
    }

    const clearedWave = this.waveIndex + 1;
    this.waveIndex++;

    if (this.isEndless) {
      const todayKey = getLocalDateKey();
      const updated = recordEndlessWave(
        this.save,
        this.mode,
        clearedWave,
        this.isDailyExpedition,
        todayKey,
      );
      this.save = persistSaveData(updated);
      if (clearedWave > this.initialBestEndlessWave) {
        this.beatBestWave = true;
      }
      this.waveState = 'PREP';
      this.nextWaveCountdown = WAVE_PREP_COUNTDOWN;
      this.emitHud(true);
      return;
    }

    if (this.waveIndex >= this.map.waves.length) {
      this.handleVictory();
      return;
    }

    this.waveState = 'PREP';
    this.nextWaveCountdown = WAVE_PREP_COUNTDOWN;
    this.emitHud(true);
  }

  private handleVictory(): void {
    for (const g of this.amberGems.items) {
      if (g.active) this.bankGem(g, false);
    }

    this.phase = 'VICTORY';
    this.stats.eggsSaved = this.eggs;
    const prevHats = new Set(this.save.unlockedHats);

    const nextSave: SaveData = {
      ...this.save,
      stars: { ...this.save.stars },
      sunnyCleared: [...this.save.sunnyCleared],
    };

    if (this.campaignLevel) {
      this.starsEarned =
        this.mode === 'volcano' ? computeVolcanoStars(this.eggs, this.maxEggs) : 0;
      const res = recordCampaignLevelClear(
        this.save,
        'classic',
        this.campaignLevel.continentId,
        this.campaignLevel.levelNumber,
        this.starsEarned,
      );
      this.newlyUnlockedHats = res.newlyUnlockedHats;
      this.save = persistSaveData(res.save);
    } else {
      if (this.mapId !== 'endless') {
        if (this.mode === 'volcano') {
          this.starsEarned = computeVolcanoStars(this.eggs, this.maxEggs);
          nextSave.stars[this.mapId] = Math.max(nextSave.stars[this.mapId] ?? 0, this.starsEarned);
        } else {
          this.starsEarned = 0;
          if (!nextSave.sunnyCleared.includes(this.mapId)) {
            nextSave.sunnyCleared.push(this.mapId);
          }
        }
      }

      nextSave.unlockedHats = computeUnlockedHats(nextSave);
      this.newlyUnlockedHats = nextSave.unlockedHats.filter((h) => !prevHats.has(h));
      this.save = persistSaveData(nextSave);
    }

    this.audio.playFanfare();
    this.emitHud(true);
  }

  spawnEnemy(
    enemyId: EnemyId,
    pathIndex: number,
    startDistance: number,
    hpMultiplier = 1,
    speedMultiplier = 1,
    rewardMultiplier = 1,
  ): EnemyEntity {
    const def = ENEMIES[enemyId];
    const bp = this.bakedPaths[Math.min(pathIndex, this.bakedPaths.length - 1)];
    const clampedDist = Math.max(0, Math.min(bp.totalLength, startDistance));
    const pt = samplePath(bp, clampedDist);
    const scaledHp = Math.max(1, Math.round(def.baseHp * hpMultiplier));
    const scaledReward = Math.max(1, Math.round(def.amberReward * rewardMultiplier));

    const enemy: EnemyEntity = {
      uid: this.nextUid++,
      id: enemyId,
      pathIndex: Math.min(pathIndex, this.bakedPaths.length - 1),
      distance: clampedDist,
      remainingDistance: Math.max(0, bp.totalLength - clampedDist),
      x: pt.x,
      y: pt.y,
      angle: pt.angle,
      hp: scaledHp,
      maxHp: scaledHp,
      incomingDamage: 0,
      speed: def.speed * (this.mode === 'sunny' ? 0.8 : 1.0) * speedMultiplier,
      radius: def.radius,
      armor: def.armor,
      flying: def.flying,
      boss: def.boss,
      amberReward: scaledReward,
      eggCost: def.eggCost,
      slowFactor: 0,
      slowTimer: 0,
      stunTimer: 0,
      hitFlashTimer: 0,
      wobblePhase: Math.random() * Math.PI * 2,
      splitMask: 0,
      alive: true,
    };

    this.enemies.push(enemy);

    if (enemy.boss) {
      this.shakeTimer = 1.0;
      this.shakeIntensity = 6;
      this.audio.playBossRumble();
      this.emitHud(true);
    }

    return enemy;
  }

  private updatePuddles(dt: number): void {
    for (const p of this.puddles.items) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      for (const e of this.enemies) {
        if (!e.alive || e.flying) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= p.radius + e.radius * 0.5) {
          this.applySlow(e, p.slowPercent, 0.4);
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e) continue;
      if (!e.alive) {
        this.enemies.splice(i, 1);
        continue;
      }

      e.wobblePhase += dt;
      if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) e.slowFactor = 0;
      }
      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        continue;
      }

      const effSpeed = e.speed * (1 - e.slowFactor);
      e.distance += effSpeed * dt;
      const bp = this.bakedPaths[e.pathIndex];
      const pt = samplePath(bp, e.distance);
      e.x = pt.x;
      e.y = pt.y;
      e.angle = pt.angle;
      e.remainingDistance = Math.max(0, bp.totalLength - e.distance);

      if (e.distance >= bp.totalLength) {
        e.alive = false;
        this.enemies.splice(i, 1);
        this.onEnemyReachedNest(e);
        // Rescue/defeat can clear or end the board mid-loop; stop before indexing a stale array.
        if (this.phase !== 'PLAYING' || this.enemies.length === 0) break;
      }
    }
  }

  private onEnemyReachedNest(e: EnemyEntity): void {
    this.eggs = Math.max(0, this.eggs - e.eggCost);
    this.eggLossPulse = 0.5;
    this.audio.playEggLost();

    if (this.eggs <= 0) {
      if (this.mode === 'sunny') {
        this.triggerMamaTrexRescue();
      } else {
        this.phase = 'DEFEAT';
        this.selectedPadId = null;
        this.stats.eggsSaved = 0;
      }
    }
    this.emitHud(true);
  }

  private triggerMamaTrexRescue(): void {
    this.rescueAnimTimer = 1.6;
    this.rescueBannerTimer = 2.6;
    this.shakeTimer = 0.6;
    this.shakeIntensity = 5;
    this.eggs = 3;
    this.audio.playRescueSneeze();

    for (const e of this.enemies) {
      if (e.alive) {
        this.spawnBurst(e.x, e.y, '#FEF08A', 8);
        e.alive = false;
      }
    }
    this.enemies = [];
    this.emitHud(true);
  }

  private getAuraBonusFor(tower: TowerEntity): number {
    let best = 0;
    for (const other of this.towers) {
      if (other.id !== 'brachio') continue;
      const stats = TOWERS.brachio.levels[other.level - 1];
      const radius = stats.auraRadius ?? 130;
      if (Math.hypot(other.x - tower.x, other.y - tower.y) <= radius) {
        best = Math.max(best, stats.auraSpeedBonus ?? 0);
      }
    }
    return best;
  }

  private updateTowers(dt: number): void {
    for (const t of this.towers) {
      if (t.recoilTimer > 0) t.recoilTimer = Math.max(0, t.recoilTimer - dt);
      if (t.hopTimer > 0) t.hopTimer = Math.max(0, t.hopTimer - dt);

      const def = TOWERS[t.id];
      const stats = def.levels[t.level - 1];

      if (t.id === 'brachio') {
        if (this.waveState === 'ACTIVE') {
          t.amberTimer -= dt;
          if (t.amberTimer <= 0) {
            t.amberTimer = stats.amberInterval ?? 10;
            t.recoilTimer = 0.14;
            this.spawnAmberGem(t.x, t.y - 16, t.y + 22, stats.amberAmount ?? 20);
          }
        }
        continue;
      }

      if (t.doubleShotPending > 0) {
        t.doubleShotPending -= dt;
        if (t.doubleShotPending <= 0) {
          const target =
            this.enemies.find((e) => e.uid === t.doubleShotTargetUid && e.alive) ??
            this.pickTarget(t);
          if (target) {
            this.fireProjectile(t, target, true);
          }
        }
      }

      t.cooldown -= dt;
      if (t.cooldown > 0) continue;

      const target = this.pickTarget(t);
      if (!target) continue;

      const auraBonus = this.getAuraBonusFor(t);
      const effectiveRate = stats.fireRate * (1 + auraBonus);
      t.cooldown = 1 / Math.max(0.1, effectiveRate);
      t.aimAngle = Math.atan2(target.y - t.y, target.x - t.x);
      t.facingLeft = target.x < t.x;
      t.recoilTimer = 0.14;
      t.shotCounter++;

      if (t.id === 'ankylo') {
        this.performAnkyloSlam(t, target);
      } else {
        this.fireProjectile(t, target, false);
        if (t.id === 'raptor' && t.level === 3) {
          t.doubleShotPending = 0.07;
          t.doubleShotTargetUid = target.uid;
        }
      }
    }
  }

  // Picks the in-range valid-domain critter closest to the nest not already doomed by incomingDamage.
  pickTarget(tower: TowerEntity): EnemyEntity | null {
    const def = TOWERS[tower.id];
    const range = this.getEffectiveRange(tower);
    let best: EnemyEntity | null = null;

    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.flying && !def.canTargetAir) continue;
      if (!e.flying && !def.canTargetGround) continue;
      if (e.hp - e.incomingDamage <= 0) continue;

      const d = Math.hypot(e.x - tower.x, e.y - tower.y);
      if (d > range + e.radius * 0.5) continue;

      if (!best || e.remainingDistance < best.remainingDistance) {
        best = e;
      }
    }
    return best;
  }

  private performAnkyloSlam(tower: TowerEntity, target: EnemyEntity): void {
    const def = TOWERS.ankylo;
    const stats = def.levels[tower.level - 1];
    const splash = stats.splashRadius ?? 65;
    const isDizzySlam = tower.level === 3 && tower.shotCounter % 3 === 0;

    this.audio.playSlam(false);
    this.spawnRing(target.x, target.y, splash, isDizzySlam ? '#FACC15' : '#FB923C');

    for (const e of this.enemies) {
      if (!e.alive || e.flying) continue;
      if (Math.hypot(e.x - target.x, e.y - target.y) <= splash + e.radius) {
        const dmg = computeExpectedDamage(stats.damage, def.armorRule, 0, e.armor, e.flying);
        this.damageEnemy(e, dmg);
        if (isDizzySlam && !e.boss && e.alive) {
          e.stunTimer = Math.max(e.stunTimer, 0.8);
          this.spawnFloatingText('STUN!', e.x, e.y - 20, '#FACC15', 0.9);
        }
      }
    }
  }

  private fireProjectile(tower: TowerEntity, target: EnemyEntity, isSecondDart: boolean): void {
    const p = this.projectiles.acquire();
    if (!p) return;

    const def = TOWERS[tower.id];
    const stats = def.levels[tower.level - 1];
    const dx = target.x - tower.x;
    const dy = target.y - tower.y;
    const dist = Math.max(1, Math.hypot(dx, dy));

    p.towerId = tower.id;
    p.towerLevel = tower.level;
    p.x = tower.x + (isSecondDart ? 4 : 0);
    p.y = tower.y - 6;
    p.startX = p.x;
    p.startY = p.y;
    p.targetX = target.x;
    p.targetY = target.y;
    p.damage = stats.damage;
    p.armorRule = def.armorRule;
    p.airBonus = stats.airBonus ?? 0;
    p.splashRadius = stats.splashRadius ?? 0;
    p.slowPercent = stats.slowPercent ?? 0;
    p.slowDuration = stats.slowDuration ?? 0;
    p.pierceRemaining = tower.id === 'ptero' && tower.level === 3 ? 1 : 0;
    p.piercedUid = -1;
    p.flightProgress = 0;
    p.flightDuration = 0.55;
    p.maxTravelDist = 0;
    p.traveledDist = 0;
    p.spawnPuddle = tower.id === 'dilopho' && tower.level === 3;
    p.clusterOnImpact = tower.id === 'stego' && tower.level === 3;

    if (tower.id === 'stego') {
      p.kind = 'melon';
      p.targetUid = -1;
      p.reservedDamage = 0;
      p.speed = 340;
      p.flightDuration = Math.max(0.35, Math.min(0.75, dist / 380));
      this.audio.playSlam(true);
    } else {
      p.kind = tower.id === 'dilopho' ? 'goo' : tower.id === 'ptero' ? 'feather' : 'dart';
      p.speed = tower.id === 'ptero' ? 760 : tower.id === 'dilopho' ? 460 : 580;
      p.vx = (dx / dist) * p.speed;
      p.vy = (dy / dist) * p.speed;
      p.targetUid = target.uid;

      const expected = computeExpectedDamage(
        stats.damage,
        def.armorRule,
        p.airBonus,
        target.armor,
        target.flying,
      );
      p.reservedDamage = expected;
      target.incomingDamage += expected;

      if (tower.id === 'dilopho') this.audio.playGoo();
      else if (tower.id === 'ptero') this.audio.playSniper();
      else this.audio.playDart();
    }
  }

  private releaseReservation(p: ProjectileEntity): void {
    if (p.reservedDamage <= 0 || p.targetUid < 0) return;
    const target = this.enemies.find((e) => e.uid === p.targetUid);
    if (target) {
      target.incomingDamage = Math.max(0, target.incomingDamage - p.reservedDamage);
    }
    p.reservedDamage = 0;
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles.items) {
      if (!p.active) continue;

      if (p.kind === 'melon' || p.kind === 'cluster') {
        p.flightProgress += dt / p.flightDuration;
        const t = Math.min(1, p.flightProgress);
        p.x = p.startX + (p.targetX - p.startX) * t;
        p.y = p.startY + (p.targetY - p.startY) * t;

        if (t >= 1) {
          this.detonateMortar(p);
          p.active = false;
        }
        continue;
      }

      if (p.piercedUid !== -1) {
        const step = p.speed * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.traveledDist += step;

        for (const e of this.enemies) {
          if (!e.alive || e.uid === p.piercedUid) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + 12) {
            const dmg = computeExpectedDamage(p.damage, p.armorRule, p.airBonus, e.armor, e.flying);
            this.damageEnemy(e, dmg);
            p.active = false;
            break;
          }
        }
        if (p.traveledDist >= p.maxTravelDist) {
          p.active = false;
        }
        continue;
      }

      const target = this.enemies.find((e) => e.uid === p.targetUid && e.alive);
      if (target) {
        p.targetX = target.x;
        p.targetY = target.y;
      }
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.speed * dt;

      if (dist <= step + (target?.radius ?? 10)) {
        this.releaseReservation(p);
        if (target && target.alive) {
          const dmg = computeExpectedDamage(
            p.damage,
            p.armorRule,
            p.airBonus,
            target.armor,
            target.flying,
          );
          this.damageEnemy(target, dmg);
          if (p.slowPercent > 0 && target.alive) {
            this.applySlow(target, p.slowPercent, p.slowDuration);
          }
          if (p.spawnPuddle) {
            this.spawnPuddle(target.x, target.y, p.slowPercent);
          }
          if (p.pierceRemaining > 0) {
            p.pierceRemaining--;
            p.piercedUid = target.uid;
            p.maxTravelDist = 110;
            p.traveledDist = 0;
            // Keep the incoming flight vector when the hit lands exactly on the target (avoids 0/0 NaN).
            if (dist >= 1) {
              p.vx = (dx / dist) * p.speed;
              p.vy = (dy / dist) * p.speed;
            }
            continue;
          }
        }
        p.active = false;
      } else {
        p.vx = (dx / dist) * p.speed;
        p.vy = (dy / dist) * p.speed;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
  }

  private detonateMortar(p: ProjectileEntity): void {
    this.spawnRing(p.targetX, p.targetY, p.splashRadius, '#F472B6');
    this.spawnBurst(p.targetX, p.targetY, '#10B981', 10);

    for (const e of this.enemies) {
      if (!e.alive || e.flying) continue;
      if (Math.hypot(e.x - p.targetX, e.y - p.targetY) <= p.splashRadius + e.radius) {
        const dmg = computeExpectedDamage(p.damage, p.armorRule, 0, e.armor, e.flying);
        this.damageEnemy(e, dmg);
      }
    }

    if (p.clusterOnImpact) {
      for (let i = 0; i < 3; i++) {
        const sub = this.projectiles.acquire();
        if (!sub) break;
        const angle = (i * Math.PI * 2) / 3 + 0.4;
        sub.kind = 'cluster';
        sub.towerId = 'stego';
        sub.towerLevel = 3;
        sub.x = p.targetX;
        sub.y = p.targetY;
        sub.startX = p.targetX;
        sub.startY = p.targetY;
        sub.targetX = p.targetX + Math.cos(angle) * 52;
        sub.targetY = p.targetY + Math.sin(angle) * 52;
        sub.damage = Math.round(p.damage * 0.45);
        sub.armorRule = 'full';
        sub.airBonus = 0;
        sub.splashRadius = 46;
        sub.flightProgress = 0;
        sub.flightDuration = 0.28;
        sub.reservedDamage = 0;
        sub.targetUid = -1;
        sub.clusterOnImpact = false;
        sub.spawnPuddle = false;
        sub.pierceRemaining = 0;
        sub.piercedUid = -1;
      }
    }
  }

  applySlow(enemy: EnemyEntity, slowPercent: number, duration: number): void {
    const capped = enemy.boss ? Math.min(0.5, slowPercent) : slowPercent;
    if (capped >= enemy.slowFactor) {
      enemy.slowFactor = capped;
      enemy.slowTimer = Math.max(enemy.slowTimer, duration);
    }
  }

  damageEnemy(enemy: EnemyEntity, amount: number): void {
    if (!enemy.alive || amount <= 0) return;
    enemy.hp -= amount;
    enemy.hitFlashTimer = 0.06;

    // Magma Golem splits 2 Tar Blobs at 75%, 50%, and 25% HP thresholds
    if (enemy.boss && enemy.hp > 0) {
      const ratio = enemy.hp / enemy.maxHp;
      const thresholds: Array<{ pct: number; bit: number }> = [
        { pct: 0.75, bit: 1 },
        { pct: 0.5, bit: 2 },
        { pct: 0.25, bit: 4 },
      ];
      for (const th of thresholds) {
        if (ratio <= th.pct && (enemy.splitMask & th.bit) === 0) {
          enemy.splitMask |= th.bit;
          this.spawnEnemy('tar_blob', enemy.pathIndex, enemy.distance - 14);
          this.spawnEnemy('tar_blob', enemy.pathIndex, enemy.distance + 14);
          this.spawnBurst(enemy.x, enemy.y, '#EF4444', 10);
        }
      }
    }

    if (enemy.hp <= 0) {
      enemy.hp = 0;
      enemy.alive = false;
      this.stats.crittersPopped++;
      this.audio.playPop();
      this.spawnBurst(enemy.x, enemy.y, ENEMIES[enemy.id].secondaryColor, enemy.boss ? 22 : 9);
      this.spawnAmberGem(enemy.x, enemy.y - 10, enemy.y + 8, enemy.amberReward);
    }
  }

  private spawnPuddle(x: number, y: number, slowPercent: number): void {
    const p = this.puddles.acquire();
    if (!p) return;
    p.x = x;
    p.y = y;
    p.radius = 48;
    p.slowPercent = slowPercent;
    p.life = 3.0;
    p.maxLife = 3.0;
  }

  spawnAmberGem(x: number, y: number, groundY: number, value: number): void {
    const g = this.amberGems.acquire();
    if (!g) {
      this.amber += value;
      this.stats.amberCollected += value;
      return;
    }
    g.x = Math.max(80, Math.min(1200, x));
    g.y = Math.max(90, Math.min(650, y));
    g.groundY = Math.max(100, Math.min(655, groundY));
    g.vx = (Math.random() - 0.5) * 45;
    g.vy = -120;
    g.value = value;
    g.age = 0;
    g.magnetizing = false;
    g.bouncePhase = Math.random() * Math.PI * 2;
  }

  private updateAmberGems(dt: number): void {
    for (const g of this.amberGems.items) {
      if (!g.active) continue;
      g.age += dt;

      if (!g.magnetizing && g.age >= 6.0) {
        g.magnetizing = true;
      }

      if (g.magnetizing) {
        const tx = 130;
        const ty = 42;
        const dx = tx - g.x;
        const dy = ty - g.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 26) {
          this.bankGem(g, false);
        } else {
          const pull = 560 * dt;
          g.x += (dx / dist) * pull;
          g.y += (dy / dist) * pull;
        }
        continue;
      }

      if (g.y < g.groundY || g.vy < 0) {
        g.vy += 420 * dt;
        g.x = Math.max(70, Math.min(1210, g.x + g.vx * dt));
        g.y += g.vy * dt;
        if (g.y >= g.groundY) {
          g.y = g.groundY;
          g.vy = 0;
          g.vx = 0;
        }
      }
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles.acquire();
      if (!pt) break;
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 60 + Math.random() * 110;
      pt.kind = 'dot';
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(a) * spd;
      pt.vy = Math.sin(a) * spd - 35;
      pt.radius = 3.5 + Math.random() * 3;
      pt.maxRadius = pt.radius;
      pt.color = color;
      pt.alpha = 1;
      pt.life = 0.35 + Math.random() * 0.25;
      pt.maxLife = pt.life;
      pt.gravity = 240;
    }
  }

  private spawnRing(x: number, y: number, maxRadius: number, color: string): void {
    const pt = this.particles.acquire();
    if (!pt) return;
    pt.kind = 'ring';
    pt.x = x;
    pt.y = y;
    pt.vx = 0;
    pt.vy = 0;
    pt.radius = 12;
    pt.maxRadius = maxRadius;
    pt.color = color;
    pt.alpha = 0.9;
    pt.life = 0.26;
    pt.maxLife = 0.26;
    pt.gravity = 0;
  }

  private spawnFloatingText(text: string, x: number, y: number, color: string, scale = 1): void {
    const ft = this.floatingTexts.acquire();
    if (!ft) return;
    ft.text = text;
    ft.x = x;
    ft.y = y;
    ft.vy = -40;
    ft.color = color;
    ft.life = 0.85;
    ft.maxLife = 0.85;
    ft.scale = scale;
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles.items) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (const ft of this.floatingTexts.items) {
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  private getEggMood(): 'calm' | 'nervous' | 'cheer' {
    if (this.eggCheerTimer > 0) return 'cheer';
    const nest = this.map.nestPos;
    for (const e of this.enemies) {
      if (e.alive && Math.hypot(e.x - nest.x, e.y - nest.y) <= 220) {
        return 'nervous';
      }
    }
    return 'calm';
  }

  private renderFrame(): void {
    if (!this.renderer) return;
    this.renderer.render({
      map: this.map,
      bakedPaths: this.bakedPaths,
      towers: this.towers,
      enemies: this.enemies,
      projectiles: this.projectiles.items,
      particles: this.particles.items,
      floatingTexts: this.floatingTexts.items,
      puddles: this.puddles.items,
      amberGems: this.amberGems.items,
      amber: this.amber,
      eggs: this.eggs,
      maxEggs: this.maxEggs,
      eggMood: this.getEggMood(),
      selectedPadId: this.selectedPadId,
      equippedHat: this.save.equippedHat,
      time: this.time,
      shakeTimer: this.shakeTimer,
      shakeIntensity: this.shakeIntensity,
      roarAnimTimer: this.roarAnimTimer,
      showerAnimTimer: this.showerAnimTimer,
      rescueAnimTimer: this.rescueAnimTimer,
    });
  }

  getHudSnapshot(): HudSnapshot {
    const hasWave = this.isEndless || this.waveIndex < this.map.waves.length;
    const waveDef = hasWave ? this.getWaveSpec(this.waveIndex).wave : undefined;
    const preview: EnemyId[] = waveDef
      ? Array.from(new Set(waveDef.groups.map((g) => g.enemyId)))
      : [];
    const nextWaveHasAir = preview.includes('ash_bat');
    const activeWaveHasAir =
      this.waveState === 'ACTIVE' &&
      (this.enemies.some((e) => e.flying) || this.spawnQueue.some((s) => s.enemyId === 'ash_bat'));

    let bossHp = 0;
    let bossMaxHp = 0;
    for (const e of this.enemies) {
      if (e.alive && e.boss) {
        bossHp += Math.max(0, e.hp);
        bossMaxHp += e.maxHp;
      }
    }
    const bossBar = bossMaxHp > 0 ? { hp: Math.ceil(bossHp), maxHp: bossMaxHp } : null;

    let selectedPad: SelectedPadInfo | null = null;
    if (this.selectedPadId) {
      const pad = this.map.pads.find((p) => p.id === this.selectedPadId);
      if (pad) {
        const screen = this.renderer
          ? this.renderer.worldToViewport(pad.x, pad.y)
          : { x: pad.x, y: pad.y };
        const tower = this.towers.find((t) => t.padId === pad.id);
        const mult = pad.highGround ? HIGH_GROUND_RANGE_MULT : 1;
        selectedPad = {
          padId: pad.id,
          screenX: Math.round(screen.x),
          screenY: Math.round(screen.y),
          highGround: Boolean(pad.highGround),
          tower: tower
            ? (() => {
                const nextStats = getNextLevelStats(TOWERS[tower.id], tower.level);
                return {
                  id: tower.id,
                  level: tower.level,
                  upgradeCost: nextStats ? nextStats.cost : null,
                  sellRefund: Math.floor(tower.totalInvested * 0.8),
                  effectiveRange: Math.round(TOWERS[tower.id].levels[tower.level - 1].range * mult),
                  nextRange: nextStats ? Math.round(nextStats.range * mult) : null,
                };
              })()
            : null,
        };
      }
    }

    const cave = this.map.cavePositions[0];
    const caveScreen = this.renderer
      ? this.renderer.worldToViewport(cave.x + 56, cave.y)
      : { x: cave.x + 56, y: cave.y };

    const waveBanner: WaveBannerInfo = {
      visible:
        this.phase === 'PLAYING' &&
        this.waveState === 'PREP' &&
        (this.isEndless || this.waveIndex < this.map.waves.length),
      screenX: Math.round(caveScreen.x),
      screenY: Math.round(caveScreen.y),
      countdown: Math.ceil(Math.max(0, this.nextWaveCountdown)),
      preview,
      hasAir: nextWaveHasAir,
      waveNumber: this.waveIndex + 1,
    };

    return {
      mode: this.mode,
      mapId: this.mapId,
      phase: this.phase,
      amber: this.amber,
      eggs: this.eggs,
      maxEggs: this.maxEggs,
      waveIndex: this.waveIndex,
      totalWaves: this.map.waves.length,
      waveState: this.waveState,
      nextWaveCountdown: Math.round(this.nextWaveCountdown * 10) / 10,
      nextWavePreview: preview,
      nextWaveHasAir,
      activeWaveHasAir,
      speed: this.speed,
      muted: this.save.muted,
      roarCooldown: Math.round(this.roarCooldown * 10) / 10,
      showerCooldown: Math.round(this.showerCooldown * 10) / 10,
      bossBar,
      selectedPad,
      waveBanner,
      rescueBannerTimer: Math.round(this.rescueBannerTimer * 10) / 10,
      eggLossPulse: this.eggLossPulse > 0 ? 1 : 0,
      amberBounce: this.amberBounce > 0 ? 1 : 0,
      campaignLevel: this.campaignLevel,
      isEndless: this.isEndless,
      isDailyExpedition: this.isDailyExpedition,
      expeditionSeed: this.expeditionSeed,
      bestEndlessWave: this.getCurrentSavedBestWave(this.mode, this.isDailyExpedition),
      beatBestWave: this.beatBestWave,
      starsEarned: this.starsEarned,
      newlyUnlockedHats: this.newlyUnlockedHats,
      stats: { ...this.stats },
    };
  }

  private emitHud(force: boolean): void {
    if (!this.hudListener) return;
    const snap = this.getHudSnapshot();
    const bossPct = snap.bossBar ? Math.round((snap.bossBar.hp / snap.bossBar.maxHp) * 100) : -1;
    const key = [
      snap.phase,
      snap.mode,
      snap.mapId,
      snap.amber,
      snap.eggs,
      snap.waveIndex,
      snap.waveState,
      Math.ceil(snap.nextWaveCountdown),
      snap.speed,
      snap.muted ? 1 : 0,
      Math.ceil(snap.roarCooldown * 2),
      Math.ceil(snap.showerCooldown * 2),
      bossPct,
      snap.selectedPad?.padId ?? '',
      snap.selectedPad?.tower?.level ?? 0,
      snap.activeWaveHasAir ? 1 : 0,
      snap.rescueBannerTimer > 0 ? 1 : 0,
      snap.eggLossPulse,
      snap.amberBounce,
      this.save.equippedHat ?? '',
      snap.isEndless ? 1 : 0,
      snap.beatBestWave ? 1 : 0,
      snap.bestEndlessWave,
    ].join('|');

    if (force || key !== this.lastHudKey) {
      this.lastHudKey = key;
      this.hudListener(snap);
    }
  }
}
