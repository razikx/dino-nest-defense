import { SoundEngine } from '../audio';
import { ObjectPool } from '../pool';
import { getPackRushCampaignLevel } from '../campaign/campaignGenerator';
import { loadSaveData, persistSaveData, recordCampaignLevelClear, recordPackRushEndlessWave, recordPackRushResult } from '../storage';
import type { CampaignLevelMeta, GameMode, HatId, SaveData, ValleyId } from '../types';
import {
  BOSS_BOOST_META,
  createEmptyBoostStacks,
  getAmberFeverMultiplier,
  getBarricadeHpMultiplier,
  getHyperDashCooldown,
  getHyperDashDamageMultiplier,
  getMegaPopMultiplier,
  getSuperTowersRateMultiplier,
  rollBossBoostChoices,
} from './boosts';
import {
  applyIronBarricadesBoost,
  assignOutpostChoice,
  isOutpostChoiceKind,
  isUnchosenOutpost,
  getNestPad,
  runWaveClearRebuildAndPayday,
  spawnSpawnerBurst,
  triggerBonusStampedeBurst,
  updateContinuousSpawners,
  updateOutpostCombat,
  updateStepToBuild,
  createInitialPads,
} from './buildPads';
import { getEndlessSiegeWave, type EndlessSiegeWaveSpec } from './endlessSiege';
import {
  generateProceduralValley,
  getLocalDateKey,
  type ProceduralValleyOptions,
} from './proceduralValley';
import {
  FIXED_DT,
  HERO_HOLD_RALLY_TIME,
  MAX_ACTIVE_COINS,
  MAX_ACTIVE_INVADERS,
  PAD_COSTS,
  PAD_TRIGGER_BUFFER,
  PAYDAY_MAGNET_DURATION,
  RALLY_COOLDOWN,
  STEGO_SLOW_DURATION,
  STEGO_SLOW_FACTOR,
} from './constants';
import {
  applyFlockSeparation,
  checkFriendlyBarricadeLeap,
  SpatialHashGrid,
} from './flock';
import {
  createHero,
  damageHero,
  getHeroMagnetRadius,
  triggerDinoDash,
  updateHero,
} from './hero';
import { PACK_RUSH_VALLEYS } from './maps';
import { PackRushRenderer } from './packRushRenderer';
import { computeVolcanoStars, createSwarmInvader, SiegeDirector } from './siegeDirector';
import type {
  BoostStacks,
  BossBoostId,
  BuildPadState,
  OutpostChoiceKind,
  OutpostPickerSnapshot,
  CoinArcEntity,
  CoinEntity,
  HeroState,
  JoystickVisual,
  PackFloatingText,
  PackParticle,
  PackProjectile,
  PackRushGamePhase,
  PackRushHudSnapshot,
  PackUnit,
  SwarmInvader,
  SwarmInvaderId,
  ValleyDef,
} from './types';

export class PackRushEngine {
  valley: ValleyDef = PACK_RUSH_VALLEYS.clover_valley;
  mode: GameMode = 'sunny';
  gamePhase: PackRushGamePhase = 'PLAYING';
  speed: 1 | 2 = 1;
  amber = 55;
  amberBounce = 0;
  time = 0;
  shakeTimer = 0;
  nestHitFlash = 0;
  rescueBannerTimer = 0;
  rallyStoneProgress = 0;
  starsEarned = 0;
  campaignLevel: CampaignLevelMeta | null = null;
  private campaignHpMult = 1;
  private campaignSpeedMult = 1;
  private campaignAmberMult = 1;
  newlyUnlockedHats: HatId[] = [];
  isEndless = false;
  isDailyValley = false;
  valleySeed: number | null = null;
  bestEndlessWave = 0;
  beatBestWave = false;
  pendingBoostChoices: BossBoostId[] = [];
  boostStacks: BoostStacks = createEmptyBoostStacks();
  currentEndlessWaveSpec: EndlessSiegeWaveSpec | null = null;
  save: SaveData;

  hero: HeroState;
  pads: BuildPadState[] = [];
  packUnits: PackUnit[] = [];
  invaders: SwarmInvader[] = [];
  director = new SiegeDirector();
  grid = new SpatialHashGrid();
  renderer = new PackRushRenderer();
  audio: SoundEngine;

  coins: ObjectPool<CoinEntity>;
  coinArcs: ObjectPool<CoinArcEntity>;
  projectiles: ObjectPool<PackProjectile>;
  particles: ObjectPool<PackParticle>;
  floatingTexts: ObjectPool<PackFloatingText>;

  joystick: JoystickVisual = {
    active: false,
    originX: 0,
    originY: 0,
    knobX: 0,
    knobY: 0,
    fadeAlpha: 0,
  };

  private nextUidCounter = 1;
  private coinCombo = 0;
  private coinComboTimer = 0;
  private stats = { crittersPopped: 0, coinsCollected: 0, buildingsBuilt: 0 };

  // Pointer & keyboard input state
  private pointerDown = false;
  private activePointerId: number | null = null;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerStartedOnHero = false;
  private joyVecX = 0;
  private joyVecY = 0;
  private keys = new Set<string>();

  // Loop & canvas state
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private cssW = 1280;
  private cssH = 720;
  private rafId: number | null = null;
  private lastFrameMs = 0;
  private accumulator = 0;
  private hudListener: ((snap: PackRushHudSnapshot) => void) | null = null;
  private hudEmitAccum = 0;

  constructor(sharedAudio?: SoundEngine, initialSave?: SaveData) {
    this.save = initialSave ? { ...initialSave } : loadSaveData();
    this.audio = sharedAudio ?? new SoundEngine();
    this.audio.setMuted(this.save.muted);

    this.coins = new ObjectPool<CoinEntity>(MAX_ACTIVE_COINS, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      z: 0,
      vz: 0,
      value: 1,
      age: 0,
      vacuuming: false,
    }));
    this.coinArcs = new ObjectPool<CoinArcEntity>(64, () => ({
      active: false,
      startX: 0,
      startY: 0,
      targetX: 0,
      targetY: 0,
      progress: 0,
      duration: 0.24,
    }));
    this.projectiles = new ObjectPool<PackProjectile>(160, () => ({
      active: false,
      kind: 'feather',
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      targetX: 0,
      targetY: 0,
      vx: 0,
      vy: 0,
      speed: 520,
      damage: 14,
      splashRadius: 0,
      ignoreArmor: false,
      pierceRemaining: 0,
      piercedUid: 0,
      flightProgress: 0,
      flightDuration: 0.45,
      traveled: 0,
      maxTravel: 320,
      clusterOnImpact: false,
    }));
    this.particles = new ObjectPool<PackParticle>(384, () => ({
      active: false,
      kind: 'dot',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 5,
      maxRadius: 12,
      color: '#FEF3C7',
      alpha: 1,
      life: 0,
      maxLife: 0.3,
    }));
    this.floatingTexts = new ObjectPool<PackFloatingText>(64, () => ({
      active: false,
      text: '',
      x: 0,
      y: 0,
      vy: -30,
      color: '#FEF08A',
      life: 0,
      maxLife: 0.8,
      scale: 1,
    }));

    this.hero = createHero(this.valley.nestPos.x, this.valley.nestPos.y);
    this.startValley('clover_valley', 'sunny');
  }

  private allocUid(): number {
    return this.nextUidCounter++;
  }

  syncSave(save: SaveData): void {
    this.save = { ...save };
    this.audio.setMuted(save.muted);
    this.emitHud();
  }

  attachCanvas(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.applyCanvasSize();
  }

  resize(width: number, height: number): void {
    this.cssW = Math.max(320, width);
    this.cssH = Math.max(240, height);
    this.applyCanvasSize();
    this.renderer.updateCamera(this.hero, this.cssW, this.cssH, FIXED_DT);
  }

  private applyCanvasSize(): void {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    this.canvas.width = Math.round(this.cssW * dpr);
    this.canvas.height = Math.round(this.cssH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setHudListener(listener: ((snap: PackRushHudSnapshot) => void) | null): void {
    this.hudListener = listener;
    if (listener) listener(this.getHudSnapshot());
  }

  startValley(valleyId: ValleyId, mode: GameMode): void {
    this.initRun(PACK_RUSH_VALLEYS[valleyId], mode, false, false, null);
  }

  startCampaignLevel(continentId: string, levelNumber: number, mode: GameMode): void {
    const level = getPackRushCampaignLevel(continentId, levelNumber);
    this.initRun(level.valleyDef, mode, false, false, level.meta.seed);
    this.campaignLevel = level.meta;
    this.campaignHpMult = level.hpMultiplier;
    this.campaignSpeedMult = level.speedMultiplier;
    this.campaignAmberMult = level.amberBonusMultiplier;
    this.emitHud();
  }

  startEndlessValley(mode: GameMode, opts: ProceduralValleyOptions): void {
    const valley = generateProceduralValley(opts);
    this.initRun(valley, mode, true, Boolean(opts.isDaily), valley.seed ?? opts.seed);
  }

  private initRun(
    valley: ValleyDef,
    mode: GameMode,
    isEndless: boolean,
    isDailyValley: boolean,
    valleySeed: number | null,
  ): void {
    this.valley = valley;
    this.mode = mode;
    this.gamePhase = 'PLAYING';
    this.speed = 1;
    this.amber = this.valley.startingAmber[mode];
    this.amberBounce = 0;
    this.time = 0;
    this.shakeTimer = 0;
    this.nestHitFlash = 0;
    this.rescueBannerTimer = 0;
    this.rallyStoneProgress = 0;
    this.campaignLevel = null;
    this.campaignHpMult = 1;
    this.campaignSpeedMult = 1;
    this.campaignAmberMult = 1;
    this.newlyUnlockedHats = [];
    this.starsEarned = 0;
    this.isEndless = isEndless;
    this.isDailyValley = isDailyValley;
    this.valleySeed = valleySeed;
    this.beatBestWave = false;
    this.pendingBoostChoices = [];
    this.outpostPickerPadId = null;
    this.boostStacks = createEmptyBoostStacks();
    this.currentEndlessWaveSpec = null;

    const todayKey = getLocalDateKey();
    if (isDailyValley) {
      this.bestEndlessWave =
        this.save.packRushDailyBest && this.save.packRushDailyBest.date === todayKey
          ? this.save.packRushDailyBest.wave
          : 0;
    } else {
      this.bestEndlessWave = this.save.packRushBestEndlessWave;
    }

    this.coinCombo = 0;
    this.coinComboTimer = 0;
    this.stats = { crittersPopped: 0, coinsCollected: 0, buildingsBuilt: 0 };

    this.pads = createInitialPads(this.valley);
    this.hero = createHero(this.valley.nestPos.x, this.valley.nestPos.y);
    this.packUnits = [];
    this.invaders = [];
    this.director.reset();

    this.coins.clear();
    this.coinArcs.clear();
    this.projectiles.clear();
    this.particles.clear();
    this.floatingTexts.clear();

    this.joyVecX = 0;
    this.joyVecY = 0;
    this.pointerDown = false;
    this.activePointerId = null;
    this.joystick.active = false;
    this.joystick.fadeAlpha = 0;

    this.renderer.resetCamera(this.hero.x, this.hero.y);
    this.renderer.updateCamera(this.hero, this.cssW, this.cssH, FIXED_DT);
    this.emitHud();
  }

  /** Transitions a handcrafted valley Victory seamlessly into Endless Siege Wave N+1. */
  continueIntoEndless(): boolean {
    if (this.gamePhase !== 'VICTORY' || this.isEndless) return false;
    this.isEndless = true;
    this.isDailyValley = false;
    this.valleySeed = 31337;
    this.bestEndlessWave = this.save.packRushBestEndlessWave;
    this.beatBestWave = false;
    this.pendingBoostChoices = [];
    this.currentEndlessWaveSpec = null;
    this.gamePhase = 'PLAYING';
    this.director.phase = 'PREP';
    this.director.paydayTimer = 0;
    this.lastFrameMs = performance.now();
    this.spawnFloatingText(this.hero.x, this.hero.y - 42, '∞ ENDLESS SIEGE!', '#C084FC', 1.25);
    this.emitHud();
    return true;
  }

  /** Picks one of the 3 offered Boss-Clear Dino Boosts and resumes Payday. */
  selectBossBoost(boostId: BossBoostId): boolean {
    if (!this.pendingBoostChoices.includes(boostId)) return false;
    this.boostStacks[boostId] += 1;
    this.pendingBoostChoices = [];

    if (boostId === 'iron_barricades') {
      applyIronBarricadesBoost(this.pads, this.boostStacks.iron_barricades);
    } else if (boostId === 'hyper_dash') {
      const nextMaxCd = getHyperDashCooldown(this.boostStacks.hyper_dash);
      this.hero.dashCooldown = Math.min(this.hero.dashCooldown, nextMaxCd);
    }

    const meta = BOSS_BOOST_META[boostId];
    this.audio.playFanfare();
    this.spawnRing(this.hero.x, this.hero.y, 24, 110, meta.borderColor, 0.4);
    this.spawnFloatingText(
      this.hero.x,
      this.hero.y - 44,
      `${meta.icon} ${meta.title} ×${this.boostStacks[boostId]}!`,
      '#FACC15',
      1.25,
    );
    this.lastFrameMs = performance.now();
    this.emitHud();
    return true;
  }

  private getUpcomingWaveSpec(): EndlessSiegeWaveSpec | null {
    if (!this.isEndless) return null;
    const laneIds = this.valley.lanes.map((l) => l.id);
    return getEndlessSiegeWave(
      this.director.waveIndex + 1,
      laneIds,
      this.mode,
      this.valleySeed ?? 1337,
    );
  }

  startLoop(): void {
    if (this.rafId !== null) return;
    this.lastFrameMs = performance.now();
    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;

      if (this.gamePhase === 'PLAYING') {
        this.accumulator += rawDt * this.speed;
        let steps = 0;
        while (this.accumulator >= FIXED_DT && steps < 6) {
          this.step(FIXED_DT);
          this.accumulator -= FIXED_DT;
          steps++;
        }
      }

      this.renderer.updateCamera(this.hero, this.cssW, this.cssH, rawDt);
      if (this.ctx) {
        this.renderFrame(this.ctx);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.releaseActivePointer();
    this.keys.clear();
  }

  toggleSpeed(): void {
    this.speed = this.speed === 1 ? 2 : 1;
    this.emitHud();
  }

  /** Drops the active joystick pointer and stops hero movement (pause / background / mode exit). */
  releaseActivePointer(): void {
    this.activePointerId = null;
    this.pointerDown = false;
    this.joystick.active = false;
    this.joyVecX = 0;
    this.joyVecY = 0;
    this.pointerStartedOnHero = false;
    this.hero.holdOnHeroTimer = 0;
  }

  togglePause(): void {
    if (this.gamePhase === 'PLAYING') this.releaseActivePointer();
    if (this.gamePhase === 'PLAYING') {
      this.gamePhase = 'PAUSED';
    } else if (this.gamePhase === 'PAUSED') {
      this.gamePhase = 'PLAYING';
      this.lastFrameMs = performance.now();
    }
    this.emitHud();
  }

  pauseForBackground(): void {
    this.releaseActivePointer();
    if (this.gamePhase === 'PLAYING') {
      this.gamePhase = 'PAUSED';
      this.emitHud();
    }
    this.audio.suspend();
  }

  /** Tapping Battle Horn (or completing Rally Stone) vacuums all floor coins and begins Siege. */
  triggerBattleHorn(): boolean {
    if (this.gamePhase !== 'PLAYING' || this.pendingBoostChoices.length > 0) return false;
    const endlessSpec = this.getUpcomingWaveSpec();
    const waveOverride = endlessSpec ? endlessSpec.wave : null;
    if (!this.director.startSiege(this.valley, waveOverride)) return false;
    this.currentEndlessWaveSpec = endlessSpec;

    this.rallyStoneProgress = 0;
    this.vacuumAllCoins();
    this.audio.playBattleHorn();

    const danger = this.director.getDangerLanes(this.valley, waveOverride);
    if (danger.some((d) => d.hasBoss)) {
      this.shakeTimer = 0.6;
      this.audio.playBossRumble();
    }

    this.spawnFloatingText(this.hero.x, this.hero.y - 36, 'SIEGE!', '#F97316', 1.25);
    this.emitHud();
    return true;
  }

  vacuumAllCoins(): void {
    for (let i = 0; i < this.coins.items.length; i++) {
      const c = this.coins.items[i];
      if (c.active) c.vacuuming = true;
    }
  }

  activateDinoDash(): boolean {
    if (this.gamePhase !== 'PLAYING' || this.pendingBoostChoices.length > 0) return false;
    const { mx, my } = this.getMoveVector();
    const dashCd = getHyperDashCooldown(this.boostStacks.hyper_dash);
    const dashDmgMult = getHyperDashDamageMultiplier(this.boostStacks.hyper_dash);
    const ok = triggerDinoDash(
      this.hero,
      mx,
      my,
      this.invaders,
      (inv, dmg, kx, ky) => {
        inv.knockbackVx += kx;
        inv.knockbackVy += ky;
        this.damageInvader(inv, dmg, true);
      },
      (x, y) => {
        this.audio.playDinoDash();
        this.spawnRing(x, y, 22, 95, '#F97316', 0.28);
        this.spawnBurst(x, y, '#FEF08A', 8);
      },
      dashCd,
      dashDmgMult,
    );
    if (ok) this.emitHud();
    return ok;
  }

  activateRallyWhistle(): number {
    if (this.gamePhase !== 'PLAYING' || this.pendingBoostChoices.length > 0) return 0;
    if (this.hero.rallyCooldown > 0 || this.hero.respawnTimer > 0) return 0;

    this.hero.rallyCooldown = RALLY_COOLDOWN;
    this.hero.rallyRingTimer = 0.7;

    const { spawned, steered } = triggerBonusStampedeBurst(
      this.pads,
      this.packUnits,
      this.mode,
      () => this.allocUid(),
    );
    this.audio.playRallyWhistle();

    for (let i = 0; i < this.pads.length; i++) {
      const pad = this.pads[i];
      if ((pad.kind === 'nest' || pad.kind === 'cave') && pad.status === 'BUILT' && pad.level > 0) {
        this.spawnRing(pad.x, pad.y, 18, 68, '#FACC15', 0.45);
      }
    }
    this.spawnFloatingText(
      this.hero.x,
      this.hero.y - 38,
      spawned > 0 ? `⚡ BONUS RUSH ×${spawned}!` : '⚡ RALLY!',
      '#FACC15',
      1.2,
    );
    this.emitHud();
    return steered;
  }

  // Pointer handlers: Floating Thumbstick (drag >= 12px) + Tap-to-Run (< 12px) + Hold-on-Hero Rally
  handlePointerDown(clientX: number, clientY: number, pointerId = 0): void {
    if (this.gamePhase !== 'PLAYING' || !this.canvas) return;
    // Ignore stray extra fingers while one pointer already owns the thumbstick/tap.
    if (this.activePointerId !== null) return;
    this.activePointerId = pointerId;
    this.audio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const world = this.renderer.screenToWorld(clientX, clientY, rect);

    this.pointerDown = true;
    this.pointerStartX = sx;
    this.pointerStartY = sy;
    this.joystick.originX = sx;
    this.joystick.originY = sy;
    this.joystick.knobX = sx;
    this.joystick.knobY = sy;
    this.joystick.active = false;
    this.joyVecX = 0;
    this.joyVecY = 0;

    const dxHero = world.x - this.hero.x;
    const dyHero = world.y - this.hero.y;
    this.pointerStartedOnHero = dxHero * dxHero + dyHero * dyHero <= (this.hero.radius + 24) * (this.hero.radius + 24);
    this.hero.holdOnHeroTimer = 0;
  }

  handlePointerMove(clientX: number, clientY: number, pointerId = 0): void {
    if (!this.pointerDown || !this.canvas || pointerId !== this.activePointerId) return;
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const dx = sx - this.pointerStartX;
    const dy = sy - this.pointerStartY;
    const dist = Math.hypot(dx, dy);

    if (dist >= 12) {
      this.pointerStartedOnHero = false;
      this.joystick.active = true;
      this.joystick.fadeAlpha = 1;
      const maxR = this.cssW < 820 ? 46 : 54;
      const clamped = Math.min(maxR, dist);
      const nx = dx / dist;
      const ny = dy / dist;
      this.joystick.knobX = this.joystick.originX + nx * clamped;
      this.joystick.knobY = this.joystick.originY + ny * clamped;
      this.joyVecX = nx * (clamped / maxR);
      this.joyVecY = ny * (clamped / maxR);
    }
  }

  handlePointerUp(clientX?: number, clientY?: number, pointerId = 0): void {
    if (pointerId !== this.activePointerId) return;
    this.activePointerId = null;
    if (!this.pointerDown) return;
    const wasJoystick = this.joystick.active;
    this.pointerDown = false;
    this.joystick.active = false;
    this.joyVecX = 0;
    this.joyVecY = 0;
    this.pointerStartedOnHero = false;
    this.hero.holdOnHeroTimer = 0;

    if (!wasJoystick && this.canvas && clientX !== undefined && clientY !== undefined) {
      const rect = this.canvas.getBoundingClientRect();
      const world = this.renderer.screenToWorld(clientX, clientY, rect);
      this.hero.tapTarget = { x: world.x, y: world.y };
      this.hero.tapRingTimer = 0.32;
    }
  }

  handleKeyDown(key: string): void {
    const k = key.toLowerCase();
    this.keys.add(k);
    if (k === ' ') this.activateDinoDash();
    else if (k === 'r') this.activateRallyWhistle();
    else if (k === 'enter' && this.director.phase !== 'SIEGE') this.triggerBattleHorn();
  }

  handleKeyUp(key: string): void {
    this.keys.delete(key.toLowerCase());
  }

  private getMoveVector(): { mx: number; my: number } {
    let mx = this.joyVecX;
    let my = this.joyVecY;
    if (this.keys.has('w') || this.keys.has('arrowup')) my -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) my += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;
    return { mx, my };
  }

  /** Fixed 1/60s simulation tick (also called directly by deterministic unit tests). */
  step(dt: number): void {
    if (this.gamePhase !== 'PLAYING' || this.pendingBoostChoices.length > 0) return;
    this.time += dt;

    if (this.amberBounce > 0) this.amberBounce = Math.max(0, this.amberBounce - dt * 4);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.nestHitFlash > 0) this.nestHitFlash = Math.max(0, this.nestHitFlash - dt);
    if (this.rescueBannerTimer > 0) this.rescueBannerTimer = Math.max(0, this.rescueBannerTimer - dt);
    if (this.coinComboTimer > 0) {
      this.coinComboTimer -= dt;
      if (this.coinComboTimer <= 0) this.coinCombo = 0;
    }
    if (!this.joystick.active && this.joystick.fadeAlpha > 0) {
      this.joystick.fadeAlpha = Math.max(0, this.joystick.fadeAlpha - dt * 6.2);
    }

    // Hold-on-Hero 0.8s Rally Whistle gesture
    if (this.pointerDown && this.pointerStartedOnHero && !this.joystick.active) {
      this.hero.holdOnHeroTimer += dt;
      if (this.hero.holdOnHeroTimer >= HERO_HOLD_RALLY_TIME) {
        this.pointerStartedOnHero = false;
        this.hero.holdOnHeroTimer = 0;
        this.activateRallyWhistle();
      }
    }

    const nestPad = getNestPad(this.pads);
    const nestLevel = (nestPad.level === 0 ? 1 : nestPad.level) as 1 | 2 | 3;

    // 1. Update Alpha Hero movement & auto-attack
    const { mx, my } = this.getMoveVector();
    updateHero(this.hero, dt, nestLevel, mx, my, this.valley, this.pads, this.invaders, {
      onAutoAttack: (target, damage) => {
        this.firePebble(this.hero.x, this.hero.y - 6, target, damage);
        this.audio.playDart();
      },
    });

    // Rally Stone step-on trigger during Prep
    if (this.director.phase !== 'SIEGE') {
      const rdx = this.hero.x - this.valley.rallyStonePos.x;
      const rdy = this.hero.y - this.valley.rallyStonePos.y;
      if (rdx * rdx + rdy * rdy <= 36 * 36) {
        this.rallyStoneProgress += dt / 0.6;
        if (this.rallyStoneProgress >= 1) {
          this.triggerBattleHorn();
        }
      } else {
        this.rallyStoneProgress = Math.max(0, this.rallyStoneProgress - dt * 2);
      }
    }

    // 2. Step-to-Build proximity coin drain (12 coins/s)
    const barricadeHpMult = getBarricadeHpMultiplier(this.boostStacks.iron_barricades);
    updateStepToBuild(this.hero, this.pads, dt, {
      getAmber: () => this.amber,
      spendOneAmber: () => {
        if (this.amber <= 0) return false;
        this.amber -= 1;
        return true;
      },
      onCoinDrain: (pad, stepIdx) => {
        this.spawnCoinArc(this.hero.x, this.hero.y - 10, pad.x, pad.y);
        this.audio.playCoinTick(stepIdx);
      },
      onDwellLocked: (pad) => {
        if (isUnchosenOutpost(pad) && this.outpostPickerPadId !== pad.id) {
          this.outpostPickerPadId = pad.id;
          this.emitHud();
        }
      },
      onPadCompleted: (pad) => {
        this.stats.buildingsBuilt += 1;
        this.audio.playBuildPop();
        this.spawnBurst(pad.x, pad.y, '#FEF3C7', 10);
        this.spawnFloatingText(pad.x, pad.y - 26, `Lv.${pad.level}!`, '#22C55E', 1.15);
        if ((pad.kind === 'cave' || pad.kind === 'nest') && this.director.phase === 'SIEGE') {
          spawnSpawnerBurst(pad, this.packUnits, this.mode, () => this.allocUid(), 0);
        }
        this.emitHud();
      },
    }, barricadeHpMult);

    this.syncOutpostPicker();

    // 3. Continuous Main Nest & Dino Cave soldier spawning during Siege waves
    updateContinuousSpawners(
      this.pads,
      this.packUnits,
      this.mode,
      this.director.phase,
      dt,
      () => this.allocUid(),
      undefined,
      this.boostStacks.turbo_spawns,
    );

    // 4. Outpost & Nest Defender combat
    const towerRateMult = getSuperTowersRateMultiplier(this.boostStacks.super_towers);
    updateOutpostCombat(this.pads, this.invaders, dt, {
      fireFeather: (fx, fy, target, dmg, pierce) => {
        this.fireFeather(fx, fy, target, dmg, pierce);
        this.audio.playSniper();
      },
      fireMelon: (fx, fy, target, dmg, splash, cluster) => {
        this.fireMelon(fx, fy, target, dmg, splash, cluster);
        this.audio.playSlam(false);
      },
    }, towerRateMult);

    // 5. Update Pack Dinos & Swarm Invaders
    this.updatePackUnits(dt);
    this.updateInvaders(dt, nestPad);
    if (this.gamePhase !== 'PLAYING') return;

    // 6. Spatial-Hash O(n) soft circle separation & obstacle push-out
    applyFlockSeparation(this.grid, this.invaders, this.packUnits, this.hero, this.valley);

    // 7. Projectiles, Coins, Coin Arcs, Particles, Floating Texts
    this.updateProjectiles(dt);
    this.updateCoins(dt);
    this.updateCoinArcs(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // 8. Siege Director state transitions (PREP -> SIEGE -> PAYDAY -> VICTORY)
    let aliveCount = 0;
    for (let i = 0; i < this.invaders.length; i++) {
      if (this.invaders[i].alive) aliveCount++;
    }
    this.director.update(
      dt,
      this.valley,
      aliveCount,
      (invaderId, laneId) => this.spawnInvader(invaderId, laneId),
      (isFinalWave, completedWave) => this.handleWaveCleared(isFinalWave, completedWave, nestPad),
      this.isEndless,
    );

    // Compact dead arrays cleanly after frame updates
    this.compactEntities();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private handleWaveCleared(
    isFinalWave: boolean,
    completedWave: number,
    nestPad: BuildPadState,
  ): void {
    this.audio.playFanfare();
    this.hero.paydayMagnetTimer = PAYDAY_MAGNET_DURATION;

    const amberMult = getAmberFeverMultiplier(this.boostStacks.amber_fever) * this.campaignAmberMult;
    runWaveClearRebuildAndPayday(
      this.pads,
      this.packUnits,
      (berryPad, bonus) => {
        const boosted = Math.max(1, Math.round(bonus * amberMult));
        this.spawnCoinShower(berryPad.x, berryPad.y, boosted);
        this.spawnFloatingText(berryPad.x, berryPad.y - 24, `+${boosted} 🔶`, '#FACC15', 1.1);
      },
    );

    if (this.isEndless) {
      const prevBest = this.bestEndlessWave;
      const todayKey = getLocalDateKey();
      this.save = persistSaveData(
        recordPackRushEndlessWave(this.save, completedWave, this.isDailyValley, todayKey),
      );
      const nextBest = this.isDailyValley
        ? (this.save.packRushDailyBest?.wave ?? completedWave)
        : this.save.packRushBestEndlessWave;
      if (completedWave > prevBest) {
        this.beatBestWave = true;
      }
      this.bestEndlessWave = Math.max(prevBest, nextBest);

      if (completedWave % 5 === 0) {
        this.releaseActivePointer();
        this.pendingBoostChoices = rollBossBoostChoices(completedWave, this.valleySeed ?? 1337);
      }
      this.spawnFloatingText(this.hero.x, this.hero.y - 40, 'PAYDAY! 2× MAGNET', '#FACC15', 1.2);
      this.emitHud();
      return;
    }

    if (isFinalWave) {
      this.vacuumAllCoins();
      this.gamePhase = 'VICTORY';
      this.starsEarned = this.mode === 'volcano' ? computeVolcanoStars(nestPad) : 3;
      if (this.campaignLevel) {
        const res = recordCampaignLevelClear(
          this.save,
          'packRush',
          this.campaignLevel.continentId,
          this.campaignLevel.levelNumber,
          this.mode === 'volcano' ? this.starsEarned : 0,
        );
        this.newlyUnlockedHats = res.newlyUnlockedHats;
        this.save = persistSaveData(res.save);
      } else if (this.valley.id !== 'endless_valley') {
        this.save = persistSaveData(
          recordPackRushResult(this.save, this.valley.id, this.mode, this.starsEarned),
        );
      }
      this.emitHud();
    } else {
      this.spawnFloatingText(this.hero.x, this.hero.y - 40, 'PAYDAY! 2× MAGNET', '#FACC15', 1.2);
      this.emitHud();
    }
  }

  spawnInvader(id: SwarmInvaderId, laneId: number, x?: number, y?: number): SwarmInvader | null {
    if (this.invaders.length >= MAX_ACTIVE_INVADERS) return null;
    const inv = createSwarmInvader(id, laneId, this.valley, this.allocUid(), this.mode, x, y);
    if (this.isEndless && this.currentEndlessWaveSpec) {
      const spec = this.currentEndlessWaveSpec;
      inv.maxHp = Math.max(10, Math.round(inv.maxHp * spec.hpMultiplier));
      inv.hp = inv.maxHp;
      inv.moveSpeed = Math.round(inv.moveSpeed * spec.speedMultiplier);
      inv.coinDrop = Math.max(1, Math.round(inv.coinDrop * spec.amberMultiplier));
    } else if (!this.isEndless && this.campaignLevel) {
      inv.maxHp = Math.max(10, Math.round(inv.maxHp * this.campaignHpMult));
      inv.hp = inv.maxHp;
      inv.moveSpeed = Math.round(inv.moveSpeed * this.campaignSpeedMult);
      inv.coinDrop = Math.max(1, Math.round(inv.coinDrop * this.campaignAmberMult));
    }
    this.invaders.push(inv);
    return inv;
  }

  private updatePackUnits(dt: number): void {
    for (let i = 0; i < this.packUnits.length; i++) {
      const u = this.packUnits[i];
      if (!u.alive) continue;

      if (u.hitFlashTimer > 0) u.hitFlashTimer = Math.max(0, u.hitFlashTimer - dt);
      if (u.leapTimer > 0) u.leapTimer = Math.max(0, u.leapTimer - dt);
      if (u.rallyFollowTimer > 0) u.rallyFollowTimer = Math.max(0, u.rallyFollowTimer - dt);

      // Wave-end recall: cheer and dash cleanly back into home Nest/Cave.
      if (u.recalling) {
        const home = this.pads.find((p) => p.id === u.cavePadId) ?? getNestPad(this.pads);
        const dx = home.x - u.x;
        const dy = home.y - u.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= home.radius * 0.75 + 14) {
          u.alive = false;
          this.spawnDustPuffs(u.x, u.y, 2, '#FEF3C7');
          continue;
        }
        const spd = u.moveSpeed * 1.35;
        u.vx = (dx / dist) * spd;
        u.vy = (dy / dist) * spd;
        u.facingLeft = u.vx < -5;
        u.x += u.vx * dt;
        u.y += u.vy * dt;
        u.walkPhase += dt * (spd * 0.075);
        checkFriendlyBarricadeLeap(u, this.pads);
        continue;
      }

      // Sprint straight toward nearest ground invader (steered toward Hero's side during Rally Whistle).
      let target: SwarmInvader | null = null;
      let bestScore = Infinity;
      for (let j = 0; j < this.invaders.length; j++) {
        const inv = this.invaders[j];
        if (!inv.alive || inv.flying) continue;
        const dUnit = Math.hypot(inv.x - u.x, inv.y - u.y);
        const score =
          u.rallyFollowTimer > 0
            ? Math.hypot(inv.x - this.hero.x, inv.y - this.hero.y) * 0.65 + dUnit * 0.35
            : dUnit;
        if (score < bestScore) {
          bestScore = score;
          target = inv;
        }
      }

      if (target) {
        const dx = target.x - u.x;
        const dy = target.y - u.y;
        const dist = Math.hypot(dx, dy);
        if (dist >= 1) {
          u.vx = (dx / dist) * u.moveSpeed;
          u.vy = (dy / dist) * u.moveSpeed;
          u.facingLeft = u.vx < -5;
        }
      } else {
        const goalX = u.rallyFollowTimer > 0 ? this.hero.x : u.rallyX;
        const goalY = u.rallyFollowTimer > 0 ? this.hero.y : u.rallyY;
        const dx = goalX - u.x;
        const dy = goalY - u.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 24) {
          u.vx = (dx / dist) * u.moveSpeed;
          u.vy = (dy / dist) * u.moveSpeed;
          u.facingLeft = u.vx < -5;
        } else {
          u.vx = 0;
          u.vy = 0;
        }
      }

      u.x += u.vx * dt;
      u.y += u.vy * dt;
      const spd = Math.hypot(u.vx, u.vy);
      if (spd > 8) u.walkPhase += dt * (spd * 0.075);

      // Rushing soldiers leap right over friendly Barricades!
      checkFriendlyBarricadeLeap(u, this.pads);

      // Pop-on-Contact 1v1 Impact with any ground invader.
      let hitInvader: SwarmInvader | null = null;
      for (let j = 0; j < this.invaders.length; j++) {
        const inv = this.invaders[j];
        if (!inv.alive || inv.flying) continue;
        const reach = u.radius + inv.radius + 6;
        const dx = inv.x - u.x;
        const dy = inv.y - u.y;
        if (dx * dx + dy * dy <= reach * reach) {
          hitInvader = inv;
          break;
        }
      }
      if (hitInvader) {
        this.popSoldierOnContact(u, hitInvader);
      }
    }
  }

  /** Kingshot-style Pop-on-Contact impact scaled by soldier tier (Raptor / Trike / Alpha Rex). */
  private popSoldierOnContact(u: PackUnit, primary: SwarmInvader): void {
    if (!u.alive) return;
    u.alive = false;

    const cx = (u.x + primary.x) * 0.5;
    const cy = (u.y + primary.y) * 0.5;
    const popDamage = Math.round(u.damage * getMegaPopMultiplier(this.boostStacks.mega_pop));
    this.audio.playSoldierPop(u.kind);

    if (u.kind === 'rex') {
      // Lv.3 Alpha Rex: 140 DMG + 65px armor-cracking mega-stomp AOE + micro screen-shake.
      this.shakeTimer = Math.max(this.shakeTimer, 0.14);
      this.spawnPopStar(cx, cy, 48, '#FFFFFF', '#EF4444', 10, 0.26);
      this.spawnRing(cx, cy, 24, 68, '#FACC15', 0.26);
      this.spawnDustPuffs(cx, cy, 10, '#FED7AA');
      this.spawnFloatingText(cx, cy - 20, 'BOOM!', '#EF4444', 1.15);

      // Snapshot length so Magma Golem split blobs spawned mid-loop aren't hit this frame.
      const invCount = this.invaders.length;
      for (let i = 0; i < invCount; i++) {
        const inv = this.invaders[i];
        if (!inv.alive || inv.flying) continue;
        const dx = inv.x - cx;
        const dy = inv.y - cy;
        const d = Math.hypot(dx, dy);
        if (d <= u.splashRadius + inv.radius) {
          const nx = d >= 1 ? dx / d : 0;
          const ny = d >= 1 ? dy / d : -1;
          inv.knockbackVx += nx * u.knockback;
          inv.knockbackVy += ny * u.knockback;
          this.damageInvader(inv, popDamage, true);
        }
      }
    } else if (u.kind === 'trike') {
      // Lv.2 Armored Trike: 85 DMG + 42px knockback shockwave pop.
      this.spawnPopStar(cx, cy, 34, '#38BDF8', '#FACC15', 8, 0.21);
      this.spawnRing(cx, cy, 18, 46, '#38BDF8', 0.22);
      this.spawnDustPuffs(cx, cy, 6, '#FEF3C7');
      this.spawnFloatingText(cx, cy - 16, 'POW!', '#38BDF8', 0.95);

      // Snapshot length so Magma Golem split blobs spawned mid-loop aren't hit this frame.
      const invCount = this.invaders.length;
      for (let i = 0; i < invCount; i++) {
        const inv = this.invaders[i];
        if (!inv.alive || inv.flying) continue;
        const dx = inv.x - cx;
        const dy = inv.y - cy;
        const d = Math.hypot(dx, dy);
        if (d <= u.splashRadius + inv.radius) {
          const nx = d >= 1 ? dx / d : 0;
          const ny = d >= 1 ? dy / d : -1;
          inv.knockbackVx += nx * u.knockback;
          inv.knockbackVy += ny * u.knockback;
          this.damageInvader(inv, popDamage, true);
        }
      }
    } else {
      // Basic Nest Soldier / Lv.1 Raptor: single-target pop (40/50/60 DMG).
      this.spawnPopStar(cx, cy, 22, '#FEF08A', '#F97316', 6, 0.16);
      this.spawnRing(cx, cy, 14, 28, '#FFFFFF', 0.17);
      this.spawnDustPuffs(cx, cy, 4, '#FEF3C7');

      const dx = primary.x - u.x;
      const dy = primary.y - u.y;
      const d = Math.hypot(dx, dy);
      if (d >= 1) {
        primary.knockbackVx += (dx / d) * u.knockback;
        primary.knockbackVy += (dy / d) * u.knockback;
      }
      this.damageInvader(primary, popDamage, false);
    }
  }

  private updateInvaders(dt: number, nestPad: BuildPadState): void {
    for (let i = this.invaders.length - 1; i >= 0; i--) {
      const inv = this.invaders[i];
      if (!inv || !inv.alive) continue;

      if (inv.attackCooldown > 0) inv.attackCooldown = Math.max(0, inv.attackCooldown - dt);
      if (inv.hitFlashTimer > 0) inv.hitFlashTimer = Math.max(0, inv.hitFlashTimer - dt);
      if (inv.slowTimer > 0) {
        inv.slowTimer = Math.max(0, inv.slowTimer - dt);
        if (inv.slowTimer === 0) inv.slowFactor = 1;
      }
      inv.wobblePhase += dt * 4.5;

      // Apply decaying knockback velocity
      if (Math.abs(inv.knockbackVx) > 1 || Math.abs(inv.knockbackVy) > 1) {
        inv.x += inv.knockbackVx * dt;
        inv.y += inv.knockbackVy * dt;
        const damp = Math.exp(-8 * dt);
        inv.knockbackVx *= damp;
        inv.knockbackVy *= damp;
      }

      // Check local combat targets by role
      const engaged = this.tryInvaderCombat(inv, nestPad, dt);
      if (this.gamePhase !== 'PLAYING' || this.invaders.length === 0) return;
      if (engaged) continue;

      // Advance along lane waypoints (flying bats steer directly toward nearest Tower or Nest)
      let goalX = nestPad.x;
      let goalY = nestPad.y;
      if (inv.flying) {
        const towerTarget = this.findNearestOutpostTower(inv.x, inv.y);
        if (towerTarget) {
          goalX = towerTarget.x;
          goalY = towerTarget.y;
        }
      } else {
        const lane = this.valley.lanes.find((l) => l.id === inv.laneId) ?? this.valley.lanes[0];
        if (inv.waypointIndex < lane.waypoints.length) {
          const wp = lane.waypoints[inv.waypointIndex];
          const wdx = wp.x - inv.x;
          const wdy = wp.y - inv.y;
          if (wdx * wdx + wdy * wdy < 36 * 36 && inv.waypointIndex < lane.waypoints.length - 1) {
            inv.waypointIndex += 1;
          }
          const cur = lane.waypoints[inv.waypointIndex];
          goalX = cur.x;
          goalY = cur.y;
        }
      }

      const effSpeed = inv.moveSpeed * (inv.slowTimer > 0 ? inv.slowFactor : 1);
      const dx = goalX - inv.x;
      const dy = goalY - inv.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= 1) {
        inv.vx = (dx / dist) * effSpeed;
        inv.vy = (dy / dist) * effSpeed;
        inv.x += inv.vx * dt;
        inv.y += inv.vy * dt;
      }
    }
  }

  private tryInvaderCombat(inv: SwarmInvader, nestPad: BuildPadState, dt: number): boolean {
    // 1. Check built Barricades (ground invaders stop to chew them; Ash Bats fly over)
    if (!inv.flying) {
      for (let i = 0; i < this.pads.length; i++) {
        const pad = this.pads[i];
        if (pad.kind !== 'barricade' || pad.status !== 'BUILT') continue;
        const dx = pad.x - inv.x;
        const dy = pad.y - inv.y;
        const dist = Math.hypot(dx, dy);
        const biteRange = pad.radius + inv.radius + 10;
        if (dist <= biteRange) {
          if (inv.attackCooldown <= 0) {
            inv.attackCooldown = 1 / inv.attackRate;
            let dmg = inv.damage;
            // Rock Beetle deals 2x siege damage to Barricades; Lv.2 Stone Wall resists beetle attacks.
            if (inv.id === 'rock_beetle') {
              dmg *= pad.level >= 2 ? 1.3 : 2.0;
            }
            this.damagePad(pad, Math.round(dmg));
            // Lv.3 Spiky Thorns reflects 10 DMG per bite
            if (pad.level === 3) {
              this.damageInvader(inv, 10, true);
            }
          }
          return true;
        }
        // Rock Beetles actively steer toward nearby Barricades within 150px
        if (inv.id === 'rock_beetle' && dist < 150 && dist >= 1) {
          const effSpeed = inv.moveSpeed * (inv.slowTimer > 0 ? inv.slowFactor : 1);
          inv.x += (dx / dist) * effSpeed * dt;
          inv.y += (dy / dist) * effSpeed * dt;
          return true;
        }
      }
    }

    // 2. Pop-on-contact check if a rushing Pack Soldier is already touching this ground invader
    if (!inv.flying) {
      for (let i = 0; i < this.packUnits.length; i++) {
        const u = this.packUnits[i];
        if (!u.alive || u.recalling) continue;
        const reach = inv.radius + u.radius + 6;
        const dx = u.x - inv.x;
        const dy = u.y - inv.y;
        if (dx * dx + dy * dy <= reach * reach) {
          this.popSoldierOnContact(u, inv);
          return !inv.alive;
        }
      }

      // Check Alpha Hero melee contact
      if (this.hero.respawnTimer <= 0 && this.hero.dizzyTimer <= 0) {
        const hDist = Math.hypot(this.hero.x - inv.x, this.hero.y - inv.y);
        if (hDist <= inv.radius + this.hero.radius + 8) {
          if (inv.attackCooldown <= 0) {
            inv.attackCooldown = 1 / inv.attackRate;
            damageHero(this.hero, inv.damage, this.mode, this.valley.nestPos);
          }
          return true;
        }
      }
    }

    // 3. Flying Ash Bats & Ember Imps attack nearby Outpost Towers
    if (inv.flying || inv.id === 'ember_imp') {
      const tower = this.findNearestOutpostTower(inv.x, inv.y);
      if (tower) {
        const dist = Math.hypot(tower.x - inv.x, tower.y - inv.y);
        if (dist <= tower.radius + inv.radius + 10) {
          if (inv.attackCooldown <= 0) {
            inv.attackCooldown = 1 / inv.attackRate;
            this.damagePad(tower, inv.damage);
          }
          return true;
        }
      }
    }

    // 4. Golden Egg Nest bite!
    const ndx = nestPad.x - inv.x;
    const ndy = nestPad.y - inv.y;
    const nDist = Math.hypot(ndx, ndy);
    if (nDist <= nestPad.radius + inv.radius + 8) {
      if (inv.attackCooldown <= 0) {
        inv.attackCooldown = 1 / inv.attackRate;
        this.damageNest(nestPad, inv.damage);
      }
      return true;
    }

    return false;
  }

  private findNearestOutpostTower(x: number, y: number): BuildPadState | null {
    let best: BuildPadState | null = null;
    let bestDistSq = Infinity;
    for (let i = 0; i < this.pads.length; i++) {
      const pad = this.pads[i];
      if (pad.status !== 'BUILT') continue;
      if (pad.kind !== 'ptero_tower' && pad.kind !== 'stego_slinger') continue;
      const dx = pad.x - x;
      const dy = pad.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = pad;
      }
    }
    return best;
  }

  private damagePad(pad: BuildPadState, amount: number): void {
    pad.hp = Math.max(0, pad.hp - amount);
    pad.hitFlashTimer = 0.08;
    if (pad.hp <= 0) {
      pad.status = 'DESTROYED';
      this.spawnBurst(pad.x, pad.y, '#D6D3D1', 10);
      this.audio.playSlam(false);
    }
  }

  private damageNest(nestPad: BuildPadState, amount: number): void {
    nestPad.hp = Math.max(0, nestPad.hp - amount);
    nestPad.hitFlashTimer = 0.1;
    this.nestHitFlash = 0.28;
    this.audio.playEggLost();

    if (nestPad.hp <= 0) {
      if (this.mode === 'sunny') {
        // Sunny Stampede Kid Mode: Mama T-Rex stomps across the valley, clears invaders, heals Nest to 50%!
        this.triggerMamaTrexRescue(nestPad);
      } else {
        this.gamePhase = 'DEFEAT';
        this.emitHud();
      }
    }
  }

  triggerMamaTrexRescue(nestPad: BuildPadState): void {
    nestPad.hp = Math.round(nestPad.maxHp * 0.5);
    this.invaders = [];
    // Also clear any pending spawns on the current wave so the valley gets breathing room
    for (let i = 0; i < this.director.spawnQueues.length; i++) {
      this.director.spawnQueues[i].spawned = this.director.spawnQueues[i].group.count;
    }
    this.rescueBannerTimer = 3.2;
    this.shakeTimer = 0.65;
    this.audio.playRescueSneeze();
    this.spawnRing(nestPad.x, nestPad.y, 40, 420, '#FACC15', 0.6);
    this.emitHud();
  }

  damageInvader(inv: SwarmInvader, rawDmg: number, ignoreArmor: boolean): void {
    if (!inv.alive) return;
    const dmg = inv.armor && !ignoreArmor ? Math.max(1, Math.round(rawDmg * 0.6)) : rawDmg;
    inv.hp -= dmg;
    inv.hitFlashTimer = 0.06;

    // Magma Golem boss spawns 3 Tar Blobs every 25% HP lost (75%, 50%, 25%)
    if (inv.boss && inv.hp > 0) {
      const ratio = inv.hp / Math.max(1, inv.maxHp);
      const thresholds = [
        { bit: 1, val: 0.75 },
        { bit: 2, val: 0.5 },
        { bit: 4, val: 0.25 },
      ];
      for (let t = 0; t < thresholds.length; t++) {
        const th = thresholds[t];
        if (ratio <= th.val && (inv.splitMask & th.bit) === 0) {
          inv.splitMask |= th.bit;
          for (let s = 0; s < 3; s++) {
            this.spawnInvader('tar_blob', inv.laneId, inv.x + (s - 1) * 24, inv.y + 16);
          }
        }
      }
    }

    if (inv.hp <= 0) {
      inv.alive = false;
      this.stats.crittersPopped += 1;
      this.audio.playPop();
      this.spawnBurst(inv.x, inv.y, inv.boss ? '#F97316' : '#FEF3C7', inv.boss ? 18 : 6);
      const dropAmber = Math.max(
        1,
        Math.round(inv.coinDrop * getAmberFeverMultiplier(this.boostStacks.amber_fever)),
      );
      this.spawnCoinShower(inv.x, inv.y, dropAmber);
    }
  }

  spawnCoinShower(x: number, y: number, totalAmber: number): void {
    // Split large payouts (e.g. 30 Amber boss shower) into crisp bouncing coins
    let remaining = totalAmber;
    const coinVal = totalAmber >= 15 ? 3 : totalAmber >= 5 ? 2 : 1;
    while (remaining > 0) {
      const val = Math.min(remaining, coinVal);
      remaining -= val;
      const coin = this.coins.acquire();
      if (!coin) {
        // Pool full: credit directly so players never lose coins
        this.amber += val;
        this.stats.coinsCollected += val;
        continue;
      }
      const angle = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 85;
      coin.x = x;
      coin.y = y;
      coin.vx = Math.cos(angle) * spd;
      coin.vy = Math.sin(angle) * spd;
      coin.z = 8;
      coin.vz = 95 + Math.random() * 55;
      coin.value = val;
      coin.age = 0;
      coin.vacuuming = false;
    }
  }

  private updateCoins(dt: number): void {
    const magnetR = getHeroMagnetRadius(this.hero, this.mode);
    const magnetRSq = magnetR * magnetR;

    for (let i = 0; i < this.coins.items.length; i++) {
      const c = this.coins.items[i];
      if (!c.active) continue;
      c.age += dt;

      // Parabolic bounce on drop
      if (c.z > 0 || c.vz > 0) {
        c.z += c.vz * dt;
        c.vz -= 360 * dt;
        if (c.z <= 0) {
          c.z = 0;
          c.vz = Math.abs(c.vz) > 45 ? -c.vz * 0.4 : 0;
        }
      }

      const dx = this.hero.x - c.x;
      const dy = this.hero.y - c.y;
      const dSq = dx * dx + dy * dy;
      if (dSq <= magnetRSq) {
        c.vacuuming = true;
      }

      if (c.vacuuming) {
        const dist = Math.sqrt(dSq);
        if (dist <= this.hero.radius + 14 || dist < 1) {
          c.active = false;
          this.amber += c.value;
          this.stats.coinsCollected += c.value;
          this.amberBounce = 1;
          this.audio.playAmberCollect(this.coinCombo);
          this.coinCombo = Math.min(7, this.coinCombo + 1);
          this.coinComboTimer = 0.6;
        } else {
          const pullSpeed = 480;
          c.x += (dx / dist) * pullSpeed * dt;
          c.y += (dy / dist) * pullSpeed * dt;
        }
      } else {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        const damp = Math.exp(-5 * dt);
        c.vx *= damp;
        c.vy *= damp;
      }
    }
  }

  private firePebble(fx: number, fy: number, target: SwarmInvader, dmg: number): void {
    const p = this.projectiles.acquire();
    if (!p) {
      this.damageInvader(target, dmg, false);
      return;
    }
    const dx = target.x - fx;
    const dy = target.y - fy;
    const dist = Math.hypot(dx, dy);
    const nx = dist >= 1 ? dx / dist : 1;
    const ny = dist >= 1 ? dy / dist : 0;
    p.kind = 'pebble';
    p.x = fx;
    p.y = fy;
    p.startX = fx;
    p.startY = fy;
    p.targetX = target.x;
    p.targetY = target.y;
    p.speed = 540;
    p.vx = nx * p.speed;
    p.vy = ny * p.speed;
    p.damage = dmg;
    p.splashRadius = 0;
    p.ignoreArmor = false;
    p.pierceRemaining = 0;
    p.piercedUid = 0;
    p.flightProgress = 0;
    p.flightDuration = 0.3;
    p.traveled = 0;
    p.maxTravel = 180;
    p.clusterOnImpact = false;
  }

  private fireFeather(
    fx: number,
    fy: number,
    target: SwarmInvader,
    dmg: number,
    pierce: number,
  ): void {
    const p = this.projectiles.acquire();
    if (!p) {
      this.damageInvader(target, dmg, false);
      return;
    }
    const dx = target.x - fx;
    const dy = target.y - fy;
    const dist = Math.hypot(dx, dy);
    const nx = dist >= 1 ? dx / dist : 1;
    const ny = dist >= 1 ? dy / dist : 0;
    p.kind = 'feather';
    p.x = fx;
    p.y = fy;
    p.startX = fx;
    p.startY = fy;
    p.targetX = target.x;
    p.targetY = target.y;
    p.speed = 580;
    p.vx = nx * p.speed;
    p.vy = ny * p.speed;
    p.damage = dmg;
    p.splashRadius = 0;
    p.ignoreArmor = false;
    p.pierceRemaining = pierce;
    p.piercedUid = 0;
    p.flightProgress = 0;
    p.flightDuration = 0.5;
    p.traveled = 0;
    p.maxTravel = 340;
    p.clusterOnImpact = false;
  }

  private fireMelon(
    fx: number,
    fy: number,
    target: SwarmInvader,
    dmg: number,
    splash: number,
    cluster: boolean,
  ): void {
    const p = this.projectiles.acquire();
    if (!p) return;
    p.kind = 'melon';
    p.x = fx;
    p.y = fy;
    p.startX = fx;
    p.startY = fy;
    p.targetX = target.x;
    p.targetY = target.y;
    p.vx = 0;
    p.vy = 0;
    p.speed = 320;
    p.damage = dmg;
    p.splashRadius = splash;
    p.ignoreArmor = true;
    p.pierceRemaining = 0;
    p.piercedUid = 0;
    p.flightProgress = 0;
    p.flightDuration = Math.max(0.28, Math.hypot(target.x - fx, target.y - fy) / 360);
    p.traveled = 0;
    p.maxTravel = 400;
    p.clusterOnImpact = cluster;
  }

  private updateProjectiles(dt: number): void {
    for (let i = 0; i < this.projectiles.items.length; i++) {
      const p = this.projectiles.items[i];
      if (!p.active) continue;

      if (p.kind === 'melon' || p.kind === 'cluster') {
        p.flightProgress += dt / Math.max(0.05, p.flightDuration);
        const t = Math.min(1, p.flightProgress);
        p.x = p.startX + (p.targetX - p.startX) * t;
        p.y = p.startY + (p.targetY - p.startY) * t;
        if (p.flightProgress >= 1) {
          p.active = false;
          this.detonateSplash(p.targetX, p.targetY, p.splashRadius, p.damage, p.clusterOnImpact);
        }
        continue;
      }

      const stepDist = p.speed * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.traveled += stepDist;
      if (p.traveled >= p.maxTravel) {
        p.active = false;
        continue;
      }

      for (let j = 0; j < this.invaders.length; j++) {
        const inv = this.invaders[j];
        if (!inv.alive || inv.uid === p.piercedUid) continue;
        const dx = inv.x - p.x;
        const dy = inv.y - p.y;
        const hitR = inv.radius + 9;
        if (dx * dx + dy * dy <= hitR * hitR) {
          this.damageInvader(inv, p.damage, p.ignoreArmor);
          if (p.pierceRemaining > 0) {
            p.pierceRemaining -= 1;
            p.piercedUid = inv.uid;
          } else {
            p.active = false;
            break;
          }
        }
      }
    }
  }

  private detonateSplash(
    x: number,
    y: number,
    radius: number,
    damage: number,
    spawnCluster: boolean,
  ): void {
    this.spawnRing(x, y, 10, radius, '#F97316', 0.28);
    for (let i = 0; i < this.invaders.length; i++) {
      const inv = this.invaders[i];
      if (!inv.alive || inv.flying) continue;
      if (Math.hypot(inv.x - x, inv.y - y) <= radius + inv.radius) {
        inv.slowTimer = Math.max(inv.slowTimer, STEGO_SLOW_DURATION);
        inv.slowFactor = Math.min(inv.slowFactor, STEGO_SLOW_FACTOR);
        this.damageInvader(inv, damage, true);
      }
    }
    if (spawnCluster) {
      for (let c = 0; c < 3; c++) {
        const a = (c / 3) * Math.PI * 2 + 0.3;
        const sub = this.projectiles.acquire();
        if (!sub) break;
        sub.kind = 'cluster';
        sub.x = x;
        sub.y = y;
        sub.startX = x;
        sub.startY = y;
        sub.targetX = x + Math.cos(a) * 44;
        sub.targetY = y + Math.sin(a) * 44;
        sub.vx = 0;
        sub.vy = 0;
        sub.speed = 240;
        sub.damage = Math.round(damage * 0.45);
        sub.splashRadius = 42;
        sub.ignoreArmor = true;
        sub.pierceRemaining = 0;
        sub.piercedUid = 0;
        sub.flightProgress = 0;
        sub.flightDuration = 0.24;
        sub.traveled = 0;
        sub.maxTravel = 100;
        sub.clusterOnImpact = false;
      }
    }
  }

  private spawnCoinArc(sx: number, sy: number, tx: number, ty: number): void {
    const arc = this.coinArcs.acquire();
    if (!arc) return;
    arc.startX = sx;
    arc.startY = sy;
    arc.targetX = tx;
    arc.targetY = ty;
    arc.progress = 0;
    arc.duration = 0.22;
  }

  private updateCoinArcs(dt: number): void {
    for (let i = 0; i < this.coinArcs.items.length; i++) {
      const arc = this.coinArcs.items[i];
      if (!arc.active) continue;
      arc.progress += dt;
      if (arc.progress >= arc.duration) arc.active = false;
    }
  }

  private spawnRing(x: number, y: number, r: number, maxR: number, color: string, life: number): void {
    const pt = this.particles.acquire();
    if (!pt) return;
    pt.kind = 'ring';
    pt.x = x;
    pt.y = y;
    pt.vx = 0;
    pt.vy = 0;
    pt.radius = r;
    pt.maxRadius = maxR;
    pt.color = color;
    pt.alpha = 0.85;
    pt.life = life;
    pt.maxLife = life;
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles.acquire();
      if (!pt) break;
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 45 + Math.random() * 90;
      pt.kind = 'dot';
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(a) * spd;
      pt.vy = Math.sin(a) * spd;
      pt.radius = 4 + Math.random() * 4;
      pt.maxRadius = pt.radius;
      pt.color = color;
      pt.alpha = 0.95;
      pt.life = 0.32;
      pt.maxLife = 0.32;
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < this.particles.items.length; i++) {
      const pt = this.particles.items[i];
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  private spawnPopStar(
    x: number,
    y: number,
    radius: number,
    fillColor: string,
    strokeColor: string,
    points: number,
    duration: number,
  ): void {
    const pt = this.particles.acquire();
    if (!pt) return;
    pt.kind = 'star';
    pt.x = x;
    pt.y = y;
    pt.vx = 0;
    pt.vy = 0;
    pt.radius = radius;
    pt.maxRadius = radius;
    pt.color = fillColor;
    pt.strokeColor = strokeColor;
    pt.points = points;
    pt.alpha = 1;
    pt.life = duration;
    pt.maxLife = duration;
  }

  private spawnDustPuffs(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles.acquire();
      if (!pt) break;
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = 45 + Math.random() * 85;
      pt.kind = 'dust';
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(ang) * spd;
      pt.vy = Math.sin(ang) * spd;
      pt.radius = 4 + Math.random() * 4;
      pt.maxRadius = pt.radius;
      pt.color = color;
      pt.strokeColor = undefined;
      pt.points = undefined;
      pt.alpha = 0.85;
      pt.life = 0.24 + Math.random() * 0.12;
      pt.maxLife = pt.life;
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    const ft = this.floatingTexts.acquire();
    if (!ft) return;
    ft.text = text;
    ft.x = x;
    ft.y = y;
    ft.vy = -34;
    ft.color = color;
    ft.life = 0.85;
    ft.maxLife = 0.85;
    ft.scale = scale;
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = 0; i < this.floatingTexts.items.length; i++) {
      const ft = this.floatingTexts.items[i];
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  private compactEntities(): void {
    let write = 0;
    for (let i = 0; i < this.invaders.length; i++) {
      if (this.invaders[i].alive) {
        this.invaders[write++] = this.invaders[i];
      }
    }
    this.invaders.length = write;

    write = 0;
    for (let i = 0; i < this.packUnits.length; i++) {
      if (this.packUnits[i].alive) {
        this.packUnits[write++] = this.packUnits[i];
      }
    }
    this.packUnits.length = write;
  }

  private renderFrame(ctx: CanvasRenderingContext2D): void {
    const nestPad = getNestPad(this.pads);
    this.renderer.render(ctx, {
      valley: this.valley,
      mode: this.mode,
      time: this.time,
      siegePhase: this.director.phase,
      sunsetBlend: this.director.sunsetBlend,
      paydayFlash: this.director.paydayFlash,
      shakeTimer: this.shakeTimer,
      amber: this.amber,
      nestLevel: (nestPad.level === 0 ? 1 : nestPad.level) as 1 | 2 | 3,
      equippedHat: this.save.equippedHat,
      hero: this.hero,
      pads: this.pads,
      packUnits: this.packUnits,
      invaders: this.invaders,
      coins: this.coins.items,
      coinArcs: this.coinArcs.items,
      projectiles: this.projectiles.items,
      particles: this.particles.items,
      floatingTexts: this.floatingTexts.items,
      dangerLanes: this.director.getDangerLanes(
        this.valley,
        this.director.phase === 'SIEGE'
          ? (this.currentEndlessWaveSpec?.wave ?? null)
          : (this.getUpcomingWaveSpec()?.wave ?? null),
      ),
      nextWaveLaneIds: this.director.getNextWaveLaneIds(
        this.valley,
        this.getUpcomingWaveSpec()?.wave ?? null,
      ),
      joystick: this.joystick,
      rallyStoneProgress: this.rallyStoneProgress,
    });
  }


  private outpostPickerPadId: string | null = null;

  /** Closes the Outpost picker when the Hero leaves, dashes, goes down, or a modal/pause takes over. */
  private syncOutpostPicker(): void {
    if (this.outpostPickerPadId === null) return;
    if (!this.isOutpostPickerStillValid()) {
      this.outpostPickerPadId = null;
      this.emitHud();
    }
  }

  private isOutpostPickerStillValid(): boolean {
    if (this.outpostPickerPadId === null) return false;
    if (this.gamePhase !== 'PLAYING' || this.pendingBoostChoices.length > 0) return false;
    const hero = this.hero;
    if (hero.respawnTimer > 0 || hero.dizzyTimer > 0 || hero.dashTimer > 0) return false;
    const pad = this.pads.find((p) => p.id === this.outpostPickerPadId);
    if (!pad || !isUnchosenOutpost(pad) || !pad.dwellLocked) return false;
    const triggerR = pad.radius + PAD_TRIGGER_BUFFER;
    const dx = hero.x - pad.x;
    const dy = hero.y - pad.y;
    return dx * dx + dy * dy <= triggerR * triggerR;
  }

  /** True when the current (Siege) or upcoming (Prep/Payday) wave includes flying Ash Bats. */
  hasFlyingInCurrentOrNextWave(): boolean {
    const endless = this.getUpcomingWaveSpec();
    const wave =
      this.director.phase === 'SIEGE' && this.currentEndlessWaveSpec
        ? this.currentEndlessWaveSpec.wave
        : endless
          ? endless.wave
          : (this.valley.waves[this.director.waveIndex] ?? null);
    if (wave && wave.groups.some((g) => g.invaderId === 'ash_bat' && g.count > 0)) return true;
    return this.invaders.some((inv) => inv.alive && inv.flying);
  }

  private getOutpostPickerSnapshot(): OutpostPickerSnapshot | null {
    if (!this.isOutpostPickerStillValid()) return null;
    const pad = this.pads.find((p) => p.id === this.outpostPickerPadId)!;
    const cam = this.renderer.camera;
    return {
      padId: pad.id,
      screenX: cam.offsetX + pad.x * cam.scale,
      screenY: cam.offsetY + pad.y * cam.scale,
      padScreenRadius: pad.radius * cam.scale,
      viewportW: cam.cssW,
      viewportH: cam.cssH,
      amber: this.amber,
      hasFlyingWarning: this.hasFlyingInCurrentOrNextWave(),
    };
  }

  /** Outpost picker tap: assigns the chosen tower and starts the 12/s Step-to-Build stream. */
  chooseOutpostKind(padId: string, kind: OutpostChoiceKind): boolean {
    if (!isOutpostChoiceKind(kind)) return false;
    if (this.outpostPickerPadId !== padId || !this.isOutpostPickerStillValid()) return false;
    const pad = this.pads.find((p) => p.id === padId);
    if (!pad || this.amber < PAD_COSTS[kind][0]) return false;
    assignOutpostChoice(pad, kind);
    this.outpostPickerPadId = null;
    this.audio.playBuildPop();
    this.spawnRing(pad.x, pad.y, 8, pad.radius + 14, '#38BDF8', 0.35);
    this.emitHud();
    return true;
  }

  getHudSnapshot(): PackRushHudSnapshot {
    const nestPad = getNestPad(this.pads);
    let bossHp = 0;
    let bossMaxHp = 0;
    let bossCount = 0;
    for (let i = 0; i < this.invaders.length; i++) {
      const inv = this.invaders[i];
      if (inv.alive && inv.boss) {
        bossHp += inv.hp;
        bossMaxHp += inv.maxHp;
        bossCount++;
      }
    }

    return {
      valleyId: this.valley.id,
      valleyName: this.valley.name,
      mode: this.mode,
      gamePhase: this.gamePhase,
      siegePhase: this.director.phase,
      amber: this.amber,
      amberBounce: this.amberBounce,
      waveIndex: this.isEndless
        ? this.director.waveIndex + 1
        : Math.min(this.valley.waves.length, this.director.waveIndex + 1),
      totalWaves: this.isEndless ? 0 : this.valley.waves.length,
      nestHp: Math.ceil(nestPad.hp),
      nestMaxHp: nestPad.maxHp,
      nestLevel: (nestPad.level === 0 ? 1 : nestPad.level) as 1 | 2 | 3,
      nestHitFlash: this.nestHitFlash,
      heroHp: Math.ceil(this.hero.hp),
      heroMaxHp: this.hero.maxHp,
      heroRespawnTimer: this.hero.respawnTimer,
      heroDizzyTimer: this.hero.dizzyTimer,
      dashCooldown: this.hero.dashCooldown,
      dashMaxCooldown: getHyperDashCooldown(this.boostStacks.hyper_dash),
      rallyCooldown: this.hero.rallyCooldown,
      rallyMaxCooldown: RALLY_COOLDOWN,
      bossBar: bossCount > 0 ? { hp: Math.ceil(bossHp), maxHp: bossMaxHp, count: bossCount } : null,
      speed: this.speed,
      muted: this.save.muted,
      rescueBannerTimer: this.rescueBannerTimer,
      paydayTimer: this.director.paydayTimer,
      starsEarned: this.starsEarned,
      equippedHat: this.save.equippedHat,
      campaignLevel: this.campaignLevel,
      newlyUnlockedHats: this.newlyUnlockedHats.slice(),
      isEndless: this.isEndless,
      isDailyValley: this.isDailyValley,
      valleySeed: this.valleySeed,
      bestEndlessWave: this.bestEndlessWave,
      beatBestWave: this.beatBestWave,
      pendingBoostChoices: this.pendingBoostChoices.slice(),
      outpostPicker: this.getOutpostPickerSnapshot(),
      boostStacks: { ...this.boostStacks },
      stats: {
        crittersPopped: this.stats.crittersPopped,
        coinsCollected: this.stats.coinsCollected,
        buildingsBuilt: this.stats.buildingsBuilt,
        nestHpPercent: nestPad.maxHp > 0 ? Math.round((nestPad.hp / nestPad.maxHp) * 100) : 0,
      },
    };
  }

  private emitHud(): void {
    if (this.hudListener) {
      this.hudListener(this.getHudSnapshot());
    }
  }
}

