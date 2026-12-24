import type { GameMode } from '../types';
import { getBarricadeHpMultiplier, getBoostedSpawnInterval } from './boosts';
import {
  BERRY_PAYDAY_BONUS,
  CAVE_SPAWN_CONFIG,
  COIN_DRAIN_RATE,
  PAD_DWELL_MOVING,
  PAD_DWELL_STOPPED,
  PAD_STOPPED_SPEED_THRESHOLD,
  HERO_TIER_STATS,
  MAX_ACTIVE_PACK_UNITS,
  NEST_SPAWN_CONFIG,
  OUTPOST_MIN_COST,
  PAD_COSTS,
  PAD_MAX_HP,
  PAD_RADIUS,
  PAD_TRIGGER_BUFFER,
  POP_SOLDIER_STATS,
  PTERO_STATS,
  RALLY_DURATION,
  STEGO_STATS,
} from './constants';
import type {
  BuildPadState,
  HeroState,
  PackDinoKind,
  PackUnit,
  SiegePhase,
  SwarmInvader,
  OutpostChoiceKind,
  ValleyDef,
} from './types';

export function createInitialPads(valley: ValleyDef): BuildPadState[] {
  return valley.pads.map((def) => {
    const isNest = def.kind === 'nest';
    const level: 0 | 1 | 2 | 3 = isNest ? 1 : 0;
    const maxHp = isNest ? PAD_MAX_HP.nest[0] : 0;
    const status = isNest ? 'BUILT' : def.unlockNestLevel === 1 ? 'EMPTY' : 'LOCKED';
    return {
      id: def.id,
      kind: def.kind,
      x: def.x,
      y: def.y,
      radius: PAD_RADIUS[def.kind],
      unlockNestLevel: def.unlockNestLevel,
      laneIds: def.laneIds,
      rallyPos: def.rallyPos ? { x: def.rallyPos.x, y: def.rallyPos.y } : { x: def.x, y: def.y - 50 },
      angle: def.angle ?? 0,
      status,
      level,
      paidCoins: 0,
      drainAccumulator: 0,
      drainTickCount: 0,
      hp: maxHp,
      maxHp,
      fireCooldown: 0,
      fireCooldown2: 0.25,
      popTimer: 0,
      hitFlashTimer: 0,
      spawnTimer: 0,
      spawnInterval: isNest ? NEST_SPAWN_CONFIG[1].volcanoInterval : 0,
      spawnFlashTimer: 0,
      respawnTimers: [],
      dwellTimer: 0,
      dwellLocked: false,
      isFlexibleOutpost: isOutpostChoiceKind(def.kind),
      outpostChosen: !isOutpostChoiceKind(def.kind),
    };
  });
}

export function isOutpostChoiceKind(kind: string): kind is OutpostChoiceKind {
  return kind === 'ptero_tower' || kind === 'stego_slinger' || kind === 'berry_patch';
}

/** True for an unlocked flexible Outpost plot still waiting for the player's tower choice. */
export function isUnchosenOutpost(pad: BuildPadState): boolean {
  return pad.isFlexibleOutpost && !pad.outpostChosen && pad.level === 0 && pad.status === 'EMPTY';
}

export function getNextPadCost(pad: BuildPadState): number | null {
  if (pad.status === 'LOCKED' || pad.status === 'DESTROYED') return null;
  if (isUnchosenOutpost(pad)) return OUTPOST_MIN_COST;
  if (pad.level === 0) return PAD_COSTS[pad.kind][0];
  if (pad.level === 1) return PAD_COSTS[pad.kind][1];
  if (pad.level === 2) return PAD_COSTS[pad.kind][2];
  return null;
}

export function getRemainingPadCost(pad: BuildPadState): number | null {
  const next = getNextPadCost(pad);
  if (next === null) return null;
  return Math.max(0, next - pad.paidCoins);
}

export function getNestPad(pads: BuildPadState[]): BuildPadState {
  for (let i = 0; i < pads.length; i++) {
    if (pads[i].kind === 'nest') return pads[i];
  }
  return pads[0];
}

export function unlockPadsForNestLevel(pads: BuildPadState[], nestLevel: 1 | 2 | 3): void {
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad.status === 'LOCKED' && pad.unlockNestLevel <= nestLevel) {
      pad.status = 'EMPTY';
    }
  }
}

export function getNestSpawnInterval(level: 1 | 2 | 3, mode: GameMode): number {
  const cfg = NEST_SPAWN_CONFIG[level];
  return mode === 'sunny' ? cfg.sunnyInterval : cfg.volcanoInterval;
}

export function getCaveSpawnInterval(level: 1 | 2 | 3, mode: GameMode): number {
  const cfg = CAVE_SPAWN_CONFIG[level];
  return mode === 'sunny' ? cfg.sunnyInterval : cfg.volcanoInterval;
}

export function countAlivePackUnits(packUnits: PackUnit[]): number {
  let count = 0;
  for (let i = 0; i < packUnits.length; i++) {
    if (packUnits[i].alive) count++;
  }
  return count;
}

export function spawnRushingSoldier(
  pad: BuildPadState,
  kind: PackDinoKind,
  damageOverride: number | null,
  packUnits: PackUnit[],
  nextUid: () => number,
  slotOffset = 0,
  totalInBurst = 1,
  steerDuration = 0,
): PackUnit | null {
  if (countAlivePackUnits(packUnits) >= MAX_ACTIVE_PACK_UNITS) return null;

  const stats = POP_SOLDIER_STATS[kind];
  const spreadAngle =
    totalInBurst <= 1
      ? -Math.PI / 2
      : -Math.PI / 2 + ((slotOffset / (totalInBurst - 1)) - 0.5) * 1.1;
  const exitDist = pad.kind === 'nest' ? pad.radius + 8 : pad.radius + 4;
  const x = pad.x + Math.cos(spreadAngle) * exitDist;
  const y = pad.y + Math.sin(spreadAngle) * exitDist;

  const unit: PackUnit = {
    uid: nextUid(),
    cavePadId: pad.id,
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    facingLeft: false,
    hp: stats.hp,
    maxHp: stats.hp,
    damage: damageOverride ?? stats.damage,
    attackRate: 1,
    attackCooldown: 0,
    moveSpeed: stats.moveSpeed,
    radius: stats.radius,
    rallyX: pad.rallyPos.x,
    rallyY: pad.rallyPos.y,
    rallyFollowTimer: steerDuration,
    chargeReady: kind === 'trike',
    leapTimer: 0,
    hitFlashTimer: 0,
    walkPhase: slotOffset * 1.1,
    splashRadius: stats.splashRadius,
    knockback: stats.knockback,
    ignoreArmor: stats.ignoreArmor,
    recalling: false,
    alive: true,
  };
  packUnits.push(unit);
  return unit;
}

/** Launches a soldier burst from the Main Golden Egg Nest or a built Dino Cave. */
export function spawnSpawnerBurst(
  pad: BuildPadState,
  packUnits: PackUnit[],
  _mode: GameMode,
  nextUid: () => number,
  steerDuration = 0,
): number {
  if (pad.status !== 'BUILT' || pad.level === 0) return 0;
  const level = pad.level as 1 | 2 | 3;
  let spawned = 0;

  if (pad.kind === 'nest') {
    const cfg = NEST_SPAWN_CONFIG[level];
    for (let i = 0; i < cfg.count; i++) {
      if (spawnRushingSoldier(pad, 'raptor', cfg.damage, packUnits, nextUid, i, cfg.count, steerDuration)) {
        spawned++;
      }
    }
  } else if (pad.kind === 'cave') {
    const cfg = CAVE_SPAWN_CONFIG[level];
    const comp = cfg.composition;
    for (let i = 0; i < comp.length; i++) {
      if (spawnRushingSoldier(pad, comp[i], null, packUnits, nextUid, i, comp.length, steerDuration)) {
        spawned++;
      }
    }
  }

  if (spawned > 0) {
    pad.spawnFlashTimer = 0.14;
    pad.popTimer = Math.max(pad.popTimer, 0.14);
  }
  return spawned;
}

/** Ticks continuous Main Nest & Dino Cave spawn-progress rings during Siege waves. */
export function updateContinuousSpawners(
  pads: BuildPadState[],
  packUnits: PackUnit[],
  mode: GameMode,
  siegePhase: SiegePhase,
  dt: number,
  nextUid: () => number,
  onBurst?: (pad: BuildPadState, spawned: number) => void,
  turboSpawnsStacks = 0,
): void {
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad.spawnFlashTimer > 0) {
      pad.spawnFlashTimer = Math.max(0, pad.spawnFlashTimer - dt);
    }

    if (pad.kind !== 'nest' && pad.kind !== 'cave') continue;
    if (pad.status !== 'BUILT' || pad.level === 0) {
      pad.spawnTimer = 0;
      pad.spawnInterval = 0;
      continue;
    }

    const level = pad.level as 1 | 2 | 3;
    const baseInterval =
      pad.kind === 'nest'
        ? getNestSpawnInterval(level, mode)
        : getCaveSpawnInterval(level, mode);
    const interval = getBoostedSpawnInterval(baseInterval, turboSpawnsStacks);
    pad.spawnInterval = interval;

    if (siegePhase !== 'SIEGE') {
      pad.spawnTimer = 0;
      continue;
    }

    pad.spawnTimer += dt;
    if (pad.spawnTimer >= interval) {
      pad.spawnTimer = Math.max(0, pad.spawnTimer - interval);
      const spawned = spawnSpawnerBurst(pad, packUnits, mode, nextUid, 0);
      if (spawned > 0 && onBurst) {
        onBurst(pad, spawned);
      }
    }
  }
}

/** Rally Whistle: instant bonus burst from Nest + every built Cave, steering all soldiers for 5s. */
export function triggerBonusStampedeBurst(
  pads: BuildPadState[],
  packUnits: PackUnit[],
  mode: GameMode,
  nextUid: () => number,
): { spawned: number; steered: number } {
  let spawned = 0;
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if ((pad.kind === 'nest' || pad.kind === 'cave') && pad.status === 'BUILT' && pad.level > 0) {
      spawned += spawnSpawnerBurst(pad, packUnits, mode, nextUid, RALLY_DURATION);
    }
  }

  let steered = 0;
  for (let i = 0; i < packUnits.length; i++) {
    const u = packUnits[i];
    if (u.alive && !u.recalling) {
      u.rallyFollowTimer = RALLY_DURATION;
      steered++;
    }
  }
  return { spawned, steered };
}

export interface StepToBuildCallbacks {
  getAmber: () => number;
  spendOneAmber: () => boolean;
  onCoinDrain: (pad: BuildPadState, stepIndex: number) => void;
  onPadCompleted: (pad: BuildPadState) => void;
  /** Fired each tick a pad is dwell-locked (used to open the Outpost picker promptly). */
  onDwellLocked?: (pad: BuildPadState) => void;
}

function resetPadDwell(pad: BuildPadState): void {
  pad.dwellTimer = 0;
  pad.dwellLocked = false;
}

/** Handles Step-to-Build proximity coin-drain at 12 coins/sec with banked partial deposits. */
export function updateStepToBuild(
  hero: HeroState,
  pads: BuildPadState[],
  dt: number,
  callbacks: StepToBuildCallbacks,
  barricadeHpMult = 1,
): void {
  // Pad timers keep decaying even while the Hero is down; only coin drain is gated.
  const heroDown = hero.respawnTimer > 0 || hero.dizzyTimer > 0;
  const heroDashing = hero.dashTimer > 0;
  const heroSpeed = Math.hypot(hero.vx, hero.vy);
  const requiredDwell = heroSpeed < PAD_STOPPED_SPEED_THRESHOLD ? PAD_DWELL_STOPPED : PAD_DWELL_MOVING;

  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad.hitFlashTimer > 0) pad.hitFlashTimer = Math.max(0, pad.hitFlashTimer - dt);
    if (pad.popTimer > 0) {
      pad.popTimer = Math.max(0, pad.popTimer - dt);
      resetPadDwell(pad);
      continue;
    }
    if (heroDown || heroDashing) {
      resetPadDwell(pad);
      continue;
    }

    const nextCost = getNextPadCost(pad);
    if (nextCost === null) {
      pad.drainAccumulator = 0;
      resetPadDwell(pad);
      continue;
    }

    const dx = hero.x - pad.x;
    const dy = hero.y - pad.y;
    const triggerR = pad.radius + PAD_TRIGGER_BUFFER;
    if (dx * dx + dy * dy > triggerR * triggerR) {
      pad.drainAccumulator = 0;
      pad.drainTickCount = 0;
      resetPadDwell(pad);
      continue;
    }

    // Dwell gate: must linger (0.55s moving / 0.20s stopped) before coins start draining.
    if (!pad.dwellLocked) {
      pad.dwellTimer += dt;
      if (pad.dwellTimer + 1e-9 < requiredDwell) continue;
      pad.dwellLocked = true;
    }
    callbacks.onDwellLocked?.(pad);

    // Unchosen Outpost: dwell lock opens the 3-choice picker; no coins drain until a choice is made.
    if (isUnchosenOutpost(pad)) {
      pad.drainAccumulator = 0;
      continue;
    }

    if (callbacks.getAmber() <= 0) {
      pad.drainAccumulator = 0;
      continue;
    }

    pad.drainAccumulator += COIN_DRAIN_RATE * dt;
    while (pad.drainAccumulator >= 1 && pad.paidCoins < nextCost) {
      if (!callbacks.spendOneAmber()) {
        pad.drainAccumulator = 0;
        break;
      }
      pad.drainAccumulator -= 1;
      pad.paidCoins += 1;
      pad.drainTickCount += 1;
      callbacks.onCoinDrain(pad, pad.drainTickCount);

      if (pad.paidCoins >= nextCost) {
        completePadUpgrade(pad, pads, barricadeHpMult);
        resetPadDwell(pad);
        callbacks.onPadCompleted(pad);
        break;
      }
    }
  }
}

function completePadUpgrade(
  pad: BuildPadState,
  allPads: BuildPadState[],
  barricadeHpMult = 1,
): void {
  const nextLevel = Math.min(3, pad.level + 1) as 1 | 2 | 3;
  pad.level = nextLevel;
  pad.status = 'BUILT';
  pad.paidCoins = 0;
  pad.drainAccumulator = 0;
  pad.drainTickCount = 0;
  pad.popTimer = 0.24;

  const baseMaxHp = PAD_MAX_HP[pad.kind][nextLevel - 1];
  const newMaxHp =
    pad.kind === 'barricade' ? Math.round(baseMaxHp * barricadeHpMult) : baseMaxHp;
  if (pad.kind === 'nest') {
    const hpGain = newMaxHp - pad.maxHp;
    pad.maxHp = newMaxHp;
    pad.hp = Math.min(newMaxHp, pad.hp + Math.max(0, hpGain));
    unlockPadsForNestLevel(allPads, nextLevel);
  } else {
    pad.maxHp = newMaxHp;
    pad.hp = newMaxHp;
  }
}

/** Iron Barricades Boss Boost: raises max HP on all built barricades and instantly repairs them. */
export function applyIronBarricadesBoost(pads: BuildPadState[], stacks: number): void {
  const mult = getBarricadeHpMultiplier(stacks);
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad.kind !== 'barricade' || pad.level === 0) continue;
    const baseMaxHp = PAD_MAX_HP.barricade[pad.level - 1];
    pad.maxHp = Math.round(baseMaxHp * mult);
    pad.hp = pad.maxHp;
    if (pad.status === 'DESTROYED') {
      pad.status = 'BUILT';
    }
    pad.popTimer = Math.max(pad.popTimer, 0.2);
  }
}

/** Wave-clear free Auto-Rebuild, Berry Patch Payday, and clean soldier recall back to Nest/Caves. */
export function runWaveClearRebuildAndPayday(
  pads: BuildPadState[],
  packUnits: PackUnit[],
  onBerryPayday: (pad: BuildPadState, bonusCoins: number) => void,
): void {
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    pad.spawnTimer = 0;
    if (pad.kind !== 'nest' && (pad.status === 'DESTROYED' || pad.status === 'BUILT') && pad.level > 0) {
      if (pad.status === 'DESTROYED') {
        pad.status = 'BUILT';
        pad.popTimer = 0.24;
      }
      pad.hp = pad.maxHp;
    }

    if (pad.kind === 'berry_patch' && pad.status === 'BUILT' && pad.level > 0) {
      const bonus = BERRY_PAYDAY_BONUS[pad.level - 1];
      onBerryPayday(pad, bonus);
    }
  }

  // Cheer and dash remaining rushing soldiers cleanly back into their Nest/Caves.
  for (let i = 0; i < packUnits.length; i++) {
    const u = packUnits[i];
    if (u.alive) {
      u.recalling = true;
      u.rallyFollowTimer = 0;
    }
  }
}

export interface OutpostFireCallbacks {
  fireFeather: (
    fromX: number,
    fromY: number,
    target: SwarmInvader,
    dmg: number,
    pierce: number,
  ) => void;
  fireMelon: (
    fromX: number,
    fromY: number,
    target: SwarmInvader,
    dmg: number,
    splash: number,
    cluster: boolean,
  ) => void;
}

export function updateOutpostCombat(
  pads: BuildPadState[],
  invaders: SwarmInvader[],
  dt: number,
  callbacks: OutpostFireCallbacks,
  towerRateMult = 1,
): void {
  const safeRateMult = Math.max(0.1, towerRateMult);
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad.status !== 'BUILT' || pad.level === 0) continue;

    if (pad.fireCooldown > 0) pad.fireCooldown = Math.max(0, pad.fireCooldown - dt);
    if (pad.fireCooldown2 > 0) pad.fireCooldown2 = Math.max(0, pad.fireCooldown2 - dt);

    if (pad.kind === 'ptero_tower') {
      const stats = PTERO_STATS[pad.level - 1];
      if (pad.fireCooldown <= 0) {
        const target = findClosestInvader(pad.x, pad.y, stats.range, invaders, true, true);
        if (target) {
          pad.fireCooldown = 1 / (stats.rate * safeRateMult);
          callbacks.fireFeather(pad.x - 8, pad.y - 16, target, stats.dmg, stats.pierce);
        }
      }
      if (stats.shots >= 2 && pad.fireCooldown2 <= 0) {
        const target = findClosestInvader(pad.x, pad.y, stats.range, invaders, true, true);
        if (target) {
          pad.fireCooldown2 = 1 / (stats.rate * safeRateMult);
          callbacks.fireFeather(pad.x + 8, pad.y - 16, target, stats.dmg, stats.pierce);
        }
      }
    } else if (pad.kind === 'stego_slinger') {
      const stats = STEGO_STATS[pad.level - 1];
      if (pad.fireCooldown <= 0) {
        const target = findClosestInvader(pad.x, pad.y, stats.range, invaders, false, false);
        if (target) {
          pad.fireCooldown = 1 / (stats.rate * safeRateMult);
          callbacks.fireMelon(pad.x, pad.y - 12, target, stats.dmg, stats.splash, stats.cluster);
        }
      }
    } else if (pad.kind === 'nest') {
      const defenders = HERO_TIER_STATS[pad.level as 1 | 2 | 3].defenders;
      if (defenders >= 1 && pad.fireCooldown <= 0) {
        const target = findClosestInvader(pad.x, pad.y, 240, invaders, true, false);
        if (target) {
          pad.fireCooldown = 0.85 / safeRateMult;
          callbacks.fireFeather(pad.x - 16, pad.y - 18, target, 16, 0);
        }
      }
      if (defenders >= 2 && pad.fireCooldown2 <= 0) {
        const target = findClosestInvader(pad.x, pad.y, 240, invaders, true, false);
        if (target) {
          pad.fireCooldown2 = 0.85 / safeRateMult;
          callbacks.fireFeather(pad.x + 16, pad.y - 18, target, 16, 0);
        }
      }
    }
  }
}

function findClosestInvader(
  x: number,
  y: number,
  range: number,
  invaders: SwarmInvader[],
  canHitAir: boolean,
  prioritizeAir: boolean,
): SwarmInvader | null {
  const rSq = range * range;
  let bestAir: SwarmInvader | null = null;
  let bestAirDist = Infinity;
  let bestGround: SwarmInvader | null = null;
  let bestGroundDist = Infinity;

  for (let i = 0; i < invaders.length; i++) {
    const inv = invaders[i];
    if (!inv.alive) continue;
    if (inv.flying && !canHitAir) continue;
    const dx = inv.x - x;
    const dy = inv.y - y;
    const dSq = dx * dx + dy * dy;
    if (dSq > rSq) continue;

    if (inv.flying) {
      if (dSq < bestAirDist) {
        bestAirDist = dSq;
        bestAir = inv;
      }
    } else if (dSq < bestGroundDist) {
      bestGroundDist = dSq;
      bestGround = inv;
    }
  }

  if (prioritizeAir && bestAir) return bestAir;
  if (bestGround && bestAir) return bestGroundDist <= bestAirDist ? bestGround : bestAir;
  return bestAir ?? bestGround;
}

/** Assigns the picked tower to an unchosen Outpost plot and locks dwell so coins drain right away. */
export function assignOutpostChoice(pad: BuildPadState, kind: OutpostChoiceKind): void {
  pad.kind = kind;
  pad.outpostChosen = true;
  pad.radius = PAD_RADIUS[kind];
  pad.paidCoins = 0;
  pad.drainAccumulator = 0;
  pad.drainTickCount = 0;
  pad.dwellLocked = true;
}
