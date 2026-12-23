import type { GameMode } from '../types';
import {
  BERRY_PAYDAY_BONUS,
  CAVE_RESPAWN_TIME,
  CAVE_SQUADS,
  COIN_DRAIN_RATE,
  HERO_TIER_STATS,
  PAD_COSTS,
  PAD_MAX_HP,
  PAD_RADIUS,
  PAD_TRIGGER_BUFFER,
  PTERO_STATS,
  STEGO_STATS,
} from './constants';
import type {
  BuildPadState,
  HeroState,
  PackDinoKind,
  PackUnit,
  SwarmInvader,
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
      respawnTimers: [],
    };
  });
}

export function getNextPadCost(pad: BuildPadState): number | null {
  if (pad.status === 'LOCKED' || pad.status === 'DESTROYED') return null;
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

export function getDesiredCaveSquadSize(level: 1 | 2 | 3, mode: GameMode): number {
  return CAVE_SQUADS[level].length + (mode === 'sunny' ? 1 : 0);
}

export function spawnPackUnitFromCave(
  cave: BuildPadState,
  slotIndex: number,
  uid: number,
  mode: GameMode,
): PackUnit {
  const level = (cave.level === 0 ? 1 : cave.level) as 1 | 2 | 3;
  const templates = CAVE_SQUADS[level];
  // Sunny Stampede adds +1 bonus Raptor per built cave.
  const tpl =
    slotIndex < templates.length
      ? templates[slotIndex]
      : { kind: 'raptor' as const, hp: 60, damage: 13, attackRate: 1.6, moveSpeed: 165, radius: 14 };

  const angle = (slotIndex / Math.max(1, getDesiredCaveSquadSize(level, mode))) * Math.PI * 2;
  const jitter = 18;
  return {
    uid,
    cavePadId: cave.id,
    kind: tpl.kind,
    x: cave.x + Math.cos(angle) * jitter,
    y: cave.y + Math.sin(angle) * jitter,
    vx: 0,
    vy: 0,
    facingLeft: false,
    hp: tpl.hp,
    maxHp: tpl.hp,
    damage: tpl.damage,
    attackRate: tpl.attackRate,
    attackCooldown: 0,
    moveSpeed: tpl.moveSpeed,
    radius: tpl.radius,
    rallyX: cave.rallyPos.x + Math.cos(angle) * 28,
    rallyY: cave.rallyPos.y + Math.sin(angle) * 24,
    rallyFollowTimer: 0,
    chargeReady: tpl.kind === 'trike',
    leapTimer: 0,
    hitFlashTimer: 0,
    walkPhase: slotIndex * 0.9,
    alive: true,
  };
}

export interface StepToBuildCallbacks {
  getAmber: () => number;
  spendOneAmber: () => boolean;
  onCoinDrain: (pad: BuildPadState, stepIndex: number) => void;
  onPadCompleted: (pad: BuildPadState) => void;
}

/** Handles Step-to-Build proximity coin-drain at 12 coins/sec with banked partial deposits. */
export function updateStepToBuild(
  hero: HeroState,
  pads: BuildPadState[],
  dt: number,
  callbacks: StepToBuildCallbacks,
): void {
  // Pad timers keep decaying even while the Hero is down; only coin drain is gated.
  const heroDown = hero.respawnTimer > 0 || hero.dizzyTimer > 0;

  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad.hitFlashTimer > 0) pad.hitFlashTimer = Math.max(0, pad.hitFlashTimer - dt);
    if (pad.popTimer > 0) {
      pad.popTimer = Math.max(0, pad.popTimer - dt);
      continue;
    }
    if (heroDown) continue;

    const nextCost = getNextPadCost(pad);
    if (nextCost === null) {
      pad.drainAccumulator = 0;
      continue;
    }

    const dx = hero.x - pad.x;
    const dy = hero.y - pad.y;
    const triggerR = pad.radius + PAD_TRIGGER_BUFFER;
    if (dx * dx + dy * dy > triggerR * triggerR) {
      pad.drainAccumulator = 0;
      pad.drainTickCount = 0;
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
        completePadUpgrade(pad, pads);
        callbacks.onPadCompleted(pad);
        break;
      }
    }
  }
}

function completePadUpgrade(pad: BuildPadState, allPads: BuildPadState[]): void {
  const nextLevel = Math.min(3, pad.level + 1) as 1 | 2 | 3;
  pad.level = nextLevel;
  pad.status = 'BUILT';
  pad.paidCoins = 0;
  pad.drainAccumulator = 0;
  pad.drainTickCount = 0;
  pad.popTimer = 0.24;

  const newMaxHp = PAD_MAX_HP[pad.kind][nextLevel - 1];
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

/**
 * Returns the first template slot this Cave is missing, comparing alive units per kind against
 * CAVE_SQUADS[level] (+1 bonus Raptor in Sunny Stampede). Front-line tanks (rex/trike) are
 * restored before raptors, so a fallen Rex never respawns as an extra Raptor.
 */
export function findMissingCaveSlot(
  cave: BuildPadState,
  packUnits: PackUnit[],
  mode: GameMode,
): number {
  const level = (cave.level === 0 ? 1 : cave.level) as 1 | 2 | 3;
  const templates = CAVE_SQUADS[level];
  const aliveByKind: Record<PackDinoKind, number> = { rex: 0, trike: 0, raptor: 0 };
  for (let i = 0; i < packUnits.length; i++) {
    const u = packUnits[i];
    if (u.cavePadId === cave.id && u.alive) aliveByKind[u.kind]++;
  }

  const priority: PackDinoKind[] = ['rex', 'trike', 'raptor'];
  for (let p = 0; p < priority.length; p++) {
    const kind = priority[p];
    const expected = templates.filter((t) => t.kind === kind).length + (kind === 'raptor' && mode === 'sunny' ? 1 : 0);
    if (aliveByKind[kind] >= expected) continue;
    let seen = 0;
    for (let s = 0; s < templates.length; s++) {
      if (templates[s].kind !== kind) continue;
      if (seen === aliveByKind[kind]) return s;
      seen++;
    }
    return templates.length;
  }
  return templates.length;
}

/** Synchronizes a Cave's squad immediately on build/upgrade or wave-clear heal. */
export function syncCaveSquad(
  cave: BuildPadState,
  packUnits: PackUnit[],
  mode: GameMode,
  nextUid: () => number,
  resetExisting = false,
): void {
  if (cave.kind !== 'cave' || cave.status !== 'BUILT' || cave.level === 0) return;

  if (resetExisting) {
    // Replace squad cleanly when upgrading cave tier so new Trikes/Rex deploy right away.
    for (let i = packUnits.length - 1; i >= 0; i--) {
      if (packUnits[i].cavePadId === cave.id) {
        packUnits.splice(i, 1);
      }
    }
    cave.respawnTimers.length = 0;
  }

  let aliveCount = 0;
  for (let i = 0; i < packUnits.length; i++) {
    if (packUnits[i].cavePadId === cave.id && packUnits[i].alive) aliveCount++;
  }

  const desired = getDesiredCaveSquadSize(cave.level as 1 | 2 | 3, mode);
  while (aliveCount + cave.respawnTimers.length < desired) {
    packUnits.push(spawnPackUnitFromCave(cave, findMissingCaveSlot(cave, packUnits, mode), nextUid(), mode));
    aliveCount++;
  }
}

/** Mid-wave 5s Cave respawn timer tick. */
export function updateCaveRespawns(
  pads: BuildPadState[],
  packUnits: PackUnit[],
  mode: GameMode,
  dt: number,
  nextUid: () => number,
): void {
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad.kind !== 'cave' || pad.status !== 'BUILT' || pad.respawnTimers.length === 0) continue;

    // Tick the front respawn timer so the cave pie fills smoothly over 5s.
    pad.respawnTimers[0] -= dt;
    if (pad.respawnTimers[0] <= 0) {
      pad.respawnTimers.shift();
      packUnits.push(spawnPackUnitFromCave(pad, findMissingCaveSlot(pad, packUnits, mode), nextUid(), mode));
    }
  }
}

export function queueCaveRespawn(pads: BuildPadState[], cavePadId: string): void {
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad.id === cavePadId && pad.status === 'BUILT') {
      pad.respawnTimers.push(CAVE_RESPAWN_TIME);
      return;
    }
  }
}

/** Wave-clear free Auto-Rebuild & 100% Pack Heal + Respawn + Berry Patch Payday. */
export function runWaveClearRebuildAndPayday(
  pads: BuildPadState[],
  packUnits: PackUnit[],
  mode: GameMode,
  nextUid: () => number,
  onBerryPayday: (pad: BuildPadState, bonusCoins: number) => void,
): void {
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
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

  // Heal all surviving pack dinos to 100% HP and respawn any knocked-out squad members immediately.
  for (let i = 0; i < packUnits.length; i++) {
    const u = packUnits[i];
    if (u.alive) {
      u.hp = u.maxHp;
    }
  }
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad.kind === 'cave' && pad.status === 'BUILT' && pad.level > 0) {
      pad.respawnTimers.length = 0;
      syncCaveSquad(pad, packUnits, mode, nextUid, false);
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
): void {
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
          pad.fireCooldown = 1 / stats.rate;
          callbacks.fireFeather(pad.x - 8, pad.y - 16, target, stats.dmg, stats.pierce);
        }
      }
      if (stats.shots >= 2 && pad.fireCooldown2 <= 0) {
        const target = findClosestInvader(pad.x, pad.y, stats.range, invaders, true, true);
        if (target) {
          pad.fireCooldown2 = 1 / stats.rate;
          callbacks.fireFeather(pad.x + 8, pad.y - 16, target, stats.dmg, stats.pierce);
        }
      }
    } else if (pad.kind === 'stego_slinger') {
      const stats = STEGO_STATS[pad.level - 1];
      if (pad.fireCooldown <= 0) {
        const target = findClosestInvader(pad.x, pad.y, stats.range, invaders, false, false);
        if (target) {
          pad.fireCooldown = 1 / stats.rate;
          callbacks.fireMelon(pad.x, pad.y - 12, target, stats.dmg, stats.splash, stats.cluster);
        }
      }
    } else if (pad.kind === 'nest') {
      const defenders = HERO_TIER_STATS[pad.level as 1 | 2 | 3].defenders;
      if (defenders >= 1 && pad.fireCooldown <= 0) {
        const target = findClosestInvader(pad.x, pad.y, 240, invaders, true, false);
        if (target) {
          pad.fireCooldown = 0.85;
          callbacks.fireFeather(pad.x - 16, pad.y - 18, target, 16, 0);
        }
      }
      if (defenders >= 2 && pad.fireCooldown2 <= 0) {
        const target = findClosestInvader(pad.x, pad.y, 240, invaders, true, false);
        if (target) {
          pad.fireCooldown2 = 0.85;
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
  preferAir: boolean,
): SwarmInvader | null {
  const rangeSq = range * range;
  let best: SwarmInvader | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < invaders.length; i++) {
    const inv = invaders[i];
    if (!inv.alive) continue;
    if (inv.flying && !canHitAir) continue;
    const dx = inv.x - x;
    const dy = inv.y - y;
    const dSq = dx * dx + dy * dy;
    if (dSq > rangeSq) continue;
    // Prioritize flying bats for Ptero Watchtowers so anti-air feels crisp.
    const score = preferAir && inv.flying ? dSq * 0.35 : dSq;
    if (score < bestScore) {
      bestScore = score;
      best = inv;
    }
  }
  return best;
}
