import type { GameMode } from '../types';
import { PAYDAY_MAGNET_DURATION, SWARM_INVADERS } from './constants';
import type {
  BuildPadState,
  DangerLaneSummary,
  SiegePhase,
  SwarmInvader,
  SwarmInvaderId,
  ValleyDef,
  ValleyWaveDef,
  ValleyWaveGroup,
} from './types';

export interface ActiveSpawnQueue {
  group: ValleyWaveGroup;
  spawned: number;
  timer: number;
}

export class SiegeDirector {
  phase: SiegePhase = 'PREP';
  waveIndex = 0; // 0-based index of the upcoming or currently active wave
  spawnQueues: ActiveSpawnQueue[] = [];
  paydayTimer = 0;
  sunsetBlend = 0; // 0 = bright daylight, 1 = volcano sunset
  paydayFlash = 0;

  reset(): void {
    this.phase = 'PREP';
    this.waveIndex = 0;
    this.spawnQueues = [];
    this.paydayTimer = 0;
    this.sunsetBlend = 0;
    this.paydayFlash = 0;
  }

  /** Returns active cliff Danger Arrow summaries for the upcoming (or current) wave. */
  getDangerLanes(valley: ValleyDef, waveOverride?: ValleyWaveDef | null): DangerLaneSummary[] {
    const wave = waveOverride ?? (this.waveIndex < valley.waves.length ? valley.waves[this.waveIndex] : null);
    if (!wave) return [];
    const byLane = new Map<
      number,
      { count: number; primary: SwarmInvaderId; hasAir: boolean; hasBoss: boolean }
    >();

    for (let i = 0; i < wave.groups.length; i++) {
      const g = wave.groups[i];
      const existing = byLane.get(g.laneId);
      const isBoss = g.invaderId === 'magma_golem';
      const isAir = g.invaderId === 'ash_bat';
      if (!existing) {
        byLane.set(g.laneId, {
          count: g.count,
          primary: g.invaderId,
          hasAir: isAir,
          hasBoss: isBoss,
        });
      } else {
        existing.count += g.count;
        if (isBoss) existing.primary = 'magma_golem';
        existing.hasAir = existing.hasAir || isAir;
        existing.hasBoss = existing.hasBoss || isBoss;
      }
    }

    const result: DangerLaneSummary[] = [];
    for (let i = 0; i < valley.lanes.length; i++) {
      const lane = valley.lanes[i];
      const summary = byLane.get(lane.id);
      if (!summary) continue;
      result.push({
        laneId: lane.id,
        x: lane.dangerArrowPos.x,
        y: lane.dangerArrowPos.y,
        count: summary.count,
        primaryInvader: summary.primary,
        hasAir: summary.hasAir,
        hasBoss: summary.hasBoss,
      });
    }
    return result;
  }

  /** Lane IDs targeted by the next wave (used for Smart Prep-Phase Pad Glow). */
  getNextWaveLaneIds(valley: ValleyDef, waveOverride?: ValleyWaveDef | null): number[] {
    const wave = waveOverride ?? (this.waveIndex < valley.waves.length ? valley.waves[this.waveIndex] : null);
    if (!wave) return [];
    const seen = new Set<number>();
    for (let i = 0; i < wave.groups.length; i++) {
      seen.add(wave.groups[i].laneId);
    }
    return Array.from(seen);
  }

  /** Starts the next Siege wave from PREP or PAYDAY. */
  startSiege(valley: ValleyDef, waveOverride?: ValleyWaveDef | null): boolean {
    if (this.phase === 'SIEGE') return false;
    const wave = waveOverride ?? (this.waveIndex < valley.waves.length ? valley.waves[this.waveIndex] : null);
    if (!wave) return false;
    this.phase = 'SIEGE';
    this.paydayTimer = 0;
    this.spawnQueues = wave.groups.map((group) => ({
      group,
      spawned: 0,
      timer: group.delay,
    }));
    return true;
  }

  updateAtmosphere(dt: number): void {
    const targetSunset = this.phase === 'SIEGE' ? 1 : 0;
    const rate = targetSunset > this.sunsetBlend ? 1 / 1.2 : 1 / 0.8;
    if (this.sunsetBlend < targetSunset) {
      this.sunsetBlend = Math.min(targetSunset, this.sunsetBlend + dt * rate);
    } else if (this.sunsetBlend > targetSunset) {
      this.sunsetBlend = Math.max(targetSunset, this.sunsetBlend - dt * rate);
    }
    if (this.paydayFlash > 0) {
      this.paydayFlash = Math.max(0, this.paydayFlash - dt * 1.4);
    }
  }

  /** Advances spawn queues and detects Siege -> Payday -> Prep transitions. */
  update(
    dt: number,
    valley: ValleyDef,
    aliveInvaders: number,
    spawnInvader: (id: SwarmInvaderId, laneId: number) => void,
    onWaveCleared: (isFinalWave: boolean, completedWave: number) => void,
    isEndless = false,
  ): void {
    this.updateAtmosphere(dt);

    if (this.phase === 'SIEGE') {
      let pendingSpawns = 0;
      for (let i = 0; i < this.spawnQueues.length; i++) {
        const q = this.spawnQueues[i];
        if (q.spawned >= q.group.count) continue;
        pendingSpawns += q.group.count - q.spawned;
        q.timer -= dt;
        if (q.timer <= 0) {
          spawnInvader(q.group.invaderId, q.group.laneId);
          q.spawned += 1;
          q.timer += q.group.interval;
        }
      }

      if (pendingSpawns === 0 && aliveInvaders === 0) {
        const completedWave = this.waveIndex + 1;
        this.waveIndex = completedWave;
        const isFinal = !isEndless && completedWave >= valley.waves.length;
        this.phase = 'PAYDAY';
        this.paydayTimer = PAYDAY_MAGNET_DURATION;
        this.paydayFlash = 1.0;
        onWaveCleared(isFinal, completedWave);
      }
    } else if (this.phase === 'PAYDAY') {
      this.paydayTimer = Math.max(0, this.paydayTimer - dt);
      if (this.paydayTimer === 0) {
        this.phase = 'PREP';
      }
    }
  }
}

export function createSwarmInvader(
  id: SwarmInvaderId,
  laneId: number,
  valley: ValleyDef,
  uid: number,
  mode: GameMode,
  spawnX?: number,
  spawnY?: number,
): SwarmInvader {
  const tpl = SWARM_INVADERS[id];
  const lane = valley.lanes.find((l) => l.id === laneId) ?? valley.lanes[0];
  // Slightly gentler HP in Sunny Stampede Kid Mode.
  const hpMult = mode === 'sunny' ? 0.85 : 1.0;
  const maxHp = Math.max(10, Math.round(tpl.hp * hpMult));
  const jitterX = (Math.random() - 0.5) * 34;
  const jitterY = (Math.random() - 0.5) * 26;

  return {
    uid,
    id,
    laneId: lane.id,
    waypointIndex: 0,
    x: spawnX ?? lane.entryPos.x + jitterX,
    y: spawnY ?? lane.entryPos.y + jitterY,
    vx: 0,
    vy: 0,
    hp: maxHp,
    maxHp,
    damage: tpl.damage,
    attackRate: tpl.attackRate,
    attackCooldown: 0,
    moveSpeed: tpl.speed,
    radius: tpl.radius,
    flying: tpl.flying,
    armor: tpl.armor,
    boss: tpl.boss,
    coinDrop: tpl.coinDrop,
    knockbackVx: 0,
    knockbackVy: 0,
    slowTimer: 0,
    slowFactor: 1,
    hitFlashTimer: 0,
    wobblePhase: Math.random() * Math.PI * 2,
    splitMask: 0,
    alive: true,
  };
}

export function computeVolcanoStars(nestPad: BuildPadState): number {
  const ratio = nestPad.maxHp > 0 ? nestPad.hp / nestPad.maxHp : 0;
  if (ratio >= 0.75) return 3;
  if (ratio >= 0.4) return 2;
  return 1;
}
