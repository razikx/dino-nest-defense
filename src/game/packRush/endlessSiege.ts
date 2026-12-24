import type { GameMode } from '../types';
import type { ValleyWaveDef, ValleyWaveGroup } from './types';

export const MAX_ENDLESS_WAVE_INVADERS = 95;

export interface EndlessSiegeWaveSpec {
  waveNumber: number;
  wave: ValleyWaveDef;
  hpMultiplier: number;
  speedMultiplier: number;
  amberMultiplier: number;
  isBossWave: boolean;
}

function createWaveRng(seed: number, waveNumber: number): () => number {
  let s = ((seed >>> 0) ^ Math.imul(waveNumber, 2654435761)) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generates an infinite, performance-capped Pack Rush siege wave for any valley lane set. */
export function getEndlessSiegeWave(
  waveNumber: number,
  laneIds: number[],
  mode: GameMode,
  seed = 1337,
): EndlessSiegeWaveSpec {
  const w = Math.max(1, Math.floor(waveNumber));
  const lanes = laneIds.length > 0 ? laneIds.slice() : [0];
  const rand = createWaveRng(seed, w);

  const hpMultiplier =
    w <= 4 ? 1 : Number((1 + 0.13 * (w - 4) + 0.011 * Math.pow(w - 4, 1.5)).toFixed(2));
  const speedMultiplier = Math.min(1.2, Number((1 + Math.max(0, w - 8) * 0.007).toFixed(3)));
  const amberMultiplier = Number((1 + Math.min(0.6, Math.max(0, w - 5) * 0.025)).toFixed(2));
  const isBossWave = w % 5 === 0;

  // Deterministic lane rotation so different passes light up across waves.
  const offset = Math.floor(rand() * lanes.length);
  const pickLane = (idx: number): number => lanes[(offset + idx) % lanes.length];
  const modeScale = mode === 'sunny' ? 0.88 : 1.0;

  const groups: ValleyWaveGroup[] = [];

  if (w === 1) {
    const activeLanes = Math.min(lanes.length, 2);
    groups.push({
      invaderId: 'tar_blob',
      count: Math.max(8, Math.round(12 * modeScale)),
      interval: 0.72,
      delay: 0.2,
      laneId: pickLane(0),
    });
    if (activeLanes > 1) {
      groups.push({
        invaderId: 'ember_imp',
        count: Math.max(4, Math.round(6 * modeScale)),
        interval: 0.62,
        delay: 1.8,
        laneId: pickLane(1),
      });
    }
  } else if (w === 2) {
    groups.push({
      invaderId: 'tar_blob',
      count: Math.max(10, Math.round(14 * modeScale)),
      interval: 0.64,
      delay: 0.2,
      laneId: pickLane(0),
    });
    groups.push({
      invaderId: 'rock_beetle',
      count: Math.max(3, Math.round(4 * modeScale)),
      interval: 1.35,
      delay: 1.0,
      laneId: pickLane(1 % lanes.length),
    });
    groups.push({
      invaderId: 'ember_imp',
      count: Math.max(6, Math.round(8 * modeScale)),
      interval: 0.56,
      delay: 2.2,
      laneId: pickLane(1 % lanes.length),
    });
  } else if (w === 3) {
    groups.push({
      invaderId: 'tar_blob',
      count: Math.max(10, Math.round(14 * modeScale)),
      interval: 0.58,
      delay: 0.2,
      laneId: pickLane(0),
    });
    groups.push({
      invaderId: 'ash_bat',
      count: Math.max(5, Math.round(7 * modeScale)),
      interval: 0.8,
      delay: 1.4,
      laneId: pickLane(1 % lanes.length),
    });
    groups.push({
      invaderId: 'ember_imp',
      count: Math.max(7, Math.round(9 * modeScale)),
      interval: 0.52,
      delay: 2.0,
      laneId: pickLane(2 % lanes.length),
    });
  } else if (w === 4) {
    const activeLanes = Math.min(lanes.length, 3);
    for (let i = 0; i < activeLanes; i++) {
      groups.push({
        invaderId: i % 2 === 0 ? 'tar_blob' : 'ember_imp',
        count: Math.max(8, Math.round(10 * modeScale)),
        interval: 0.5,
        delay: 0.2 + i * 0.8,
        laneId: pickLane(i),
      });
    }
    groups.push({
      invaderId: 'rock_beetle',
      count: Math.max(4, Math.round(6 * modeScale)),
      interval: 1.2,
      delay: 1.1,
      laneId: pickLane(0),
    });
    groups.push({
      invaderId: 'ash_bat',
      count: Math.max(6, Math.round(8 * modeScale)),
      interval: 0.72,
      delay: 2.0,
      laneId: pickLane(1 % lanes.length),
    });
  } else {
    // Wave 5+: all valley lanes active, scaling cadence + every-5th-wave Magma Golem Boss Siege.
    const bossCount = isBossWave ? Math.min(4, 1 + Math.floor((w - 5) / 10)) : 0;
    const baseInterval = Math.max(0.26, Number((0.46 - Math.min(0.18, (w - 5) * 0.008)).toFixed(2)));
    const perLaneSwarm = Math.round((8 + Math.min(12, Math.floor((w - 4) * 0.65))) * modeScale);
    const beetleTotal = Math.round((5 + Math.min(13, Math.floor((w - 4) * 0.55))) * modeScale);
    const batTotal = Math.round((6 + Math.min(14, Math.floor((w - 4) * 0.6))) * modeScale);

    // Bosses lead across distinct lanes on every 5th wave.
    for (let b = 0; b < bossCount; b++) {
      groups.push({
        invaderId: 'magma_golem',
        count: 1,
        interval: 1.5,
        delay: 0.4 + b * 1.4,
        laneId: pickLane(b),
      });
    }

    for (let i = 0; i < lanes.length; i++) {
      const laneId = pickLane(i);
      groups.push({
        invaderId: i % 2 === 0 ? 'tar_blob' : 'ember_imp',
        count: Math.max(5, perLaneSwarm),
        interval: baseInterval,
        delay: 0.25 + i * 0.55,
        laneId,
      });
    }

    const beetleLanes = Math.min(lanes.length, 2);
    for (let i = 0; i < beetleLanes; i++) {
      const count = Math.max(2, Math.ceil(beetleTotal / beetleLanes));
      groups.push({
        invaderId: 'rock_beetle',
        count,
        interval: Math.max(0.55, Number((1.05 - Math.min(0.45, (w - 5) * 0.015)).toFixed(2))),
        delay: 1.1 + i * 0.9,
        laneId: pickLane(i + 1),
      });
    }

    const batLanes = Math.min(lanes.length, 2);
    for (let i = 0; i < batLanes; i++) {
      const count = Math.max(3, Math.ceil(batTotal / batLanes));
      groups.push({
        invaderId: 'ash_bat',
        count,
        interval: Math.max(0.32, Number((0.68 - Math.min(0.32, (w - 5) * 0.012)).toFixed(2))),
        delay: 1.8 + i * 0.85,
        laneId: pickLane(i),
      });
    }
  }

  // Enforce strict <= 95 invader ceiling per wave while preserving all Magma Golem bosses.
  let bossTotal = 0;
  let escortTotal = 0;
  for (let i = 0; i < groups.length; i++) {
    if (groups[i].invaderId === 'magma_golem') bossTotal += groups[i].count;
    else escortTotal += groups[i].count;
  }

  if (bossTotal + escortTotal > MAX_ENDLESS_WAVE_INVADERS) {
    const budget = Math.max(0, MAX_ENDLESS_WAVE_INVADERS - bossTotal);
    const scale = escortTotal > 0 ? budget / escortTotal : 0;
    let remaining = budget;
    for (let i = 0; i < groups.length; i++) {
      if (groups[i].invaderId === 'magma_golem') continue;
      const nextCount = Math.max(1, Math.floor(groups[i].count * scale));
      groups[i].count = Math.min(remaining, nextCount);
      remaining -= groups[i].count;
    }
    // Trim any rounding overflow from the largest escort group.
    let overflow = groups.reduce((sum, g) => sum + g.count, 0) - MAX_ENDLESS_WAVE_INVADERS;
    for (let i = groups.length - 1; i >= 0 && overflow > 0; i--) {
      if (groups[i].invaderId === 'magma_golem') continue;
      const cut = Math.min(overflow, Math.max(0, groups[i].count - 1));
      groups[i].count -= cut;
      overflow -= cut;
    }
  }

  // Filter any 0-count groups and enforce >= 0.25s spawn interval floor.
  const cleanGroups = groups
    .filter((g) => g.count > 0)
    .map((g) => ({
      ...g,
      interval: Math.max(0.25, g.interval),
    }));

  return {
    waveNumber: w,
    wave: { groups: cleanGroups },
    hpMultiplier,
    speedMultiplier,
    amberMultiplier,
    isBossWave,
  };
}
