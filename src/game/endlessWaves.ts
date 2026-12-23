import { mulberry32 } from './proceduralMap';
import type { WaveDef, WaveGroup } from './types';

export const MAX_ENDLESS_WAVE_SPAWNS = 48;

export interface EndlessWaveSpec {
  waveNumber: number;
  wave: WaveDef;
  hpMultiplier: number;
  speedMultiplier: number;
  rewardMultiplier: number;
}

function clampWaveGroups(groups: WaveGroup[], cap: number): WaveGroup[] {
  let total = groups.reduce((sum, g) => sum + g.count, 0);
  if (total <= cap) return groups;

  const trimmed = groups.map((g) => ({ ...g }));
  // Reduce non-boss groups from the back while keeping at least 1 enemy per group
  let guard = 0;
  while (total > cap && guard < 200) {
    guard++;
    let reduced = false;
    for (let i = trimmed.length - 1; i >= 0 && total > cap; i--) {
      if (trimmed[i].enemyId === 'magma_golem') continue;
      if (trimmed[i].count > 1) {
        trimmed[i].count -= 1;
        total -= 1;
        reduced = true;
      }
    }
    if (!reduced) break;
  }
  return trimmed;
}

export function generateEndlessWave(
  waveNumber: number,
  pathCount: number,
  seed: number = 1337,
): EndlessWaveSpec {
  const w = Math.max(1, Math.floor(waveNumber));
  const paths = Math.max(1, Math.floor(pathCount));

  const hpMultiplier =
    w <= 5 ? 1 : Number((1 + 0.14 * (w - 5) + 0.012 * Math.pow(w - 5, 1.55)).toFixed(2));
  const speedMultiplier = Math.min(1.22, Number((1 + Math.max(0, w - 10) * 0.008).toFixed(3)));
  const rewardMultiplier = Math.max(0.45, Number((1 / (1 + Math.max(0, w - 12) * 0.025)).toFixed(2)));

  let groups: WaveGroup[] = [];

  if (w === 1) {
    groups = [{ enemyId: 'tar_blob', count: 7, interval: 1.05, delay: 0 }];
  } else if (w === 2) {
    groups = [
      { enemyId: 'tar_blob', count: 6, interval: 0.95, delay: 0 },
      { enemyId: 'ember_imp', count: 5, interval: 0.65, delay: 2.4 },
    ];
  } else if (w === 3) {
    groups = [
      { enemyId: 'pebble_swarm', count: 12, interval: 0.28, delay: 0 },
      { enemyId: 'tar_blob', count: 6, interval: 0.9, delay: 2.6 },
    ];
  } else if (w === 4) {
    groups = [
      { enemyId: 'ash_bat', count: 7, interval: 0.9, delay: 0 },
      { enemyId: 'tar_blob', count: 6, interval: 0.9, delay: 2.2 },
    ];
  } else if (w % 5 === 0) {
    // Boss wave every 5th wave (W5, W10, W15, ...)
    const bossCount = Math.min(3, 1 + Math.floor((w - 5) / 15));
    const escortScale = Math.min(10, 4 + Math.floor(w / 5));
    groups = [
      { enemyId: 'magma_golem', count: bossCount, interval: 3.4, delay: 0 },
      {
        enemyId: w >= 10 ? 'rock_beetle' : 'tar_blob',
        count: escortScale,
        interval: 1.2,
        delay: 2.2,
      },
    ];
    if (w >= 10 && w % 10 === 0) {
      groups.push({
        enemyId: 'ash_bat',
        count: Math.min(12, 6 + Math.floor(w / 10) * 2),
        interval: 0.78,
        delay: 3.6,
      });
    } else if (w >= 15) {
      groups.push({
        enemyId: 'ember_imp',
        count: Math.min(12, 6 + Math.floor(w / 10) * 2),
        interval: 0.55,
        delay: 3.4,
      });
    }
  } else {
    // Rotating tactical archetypes for waves 6+
    const rng = mulberry32(((seed >>> 0) ^ Math.imul(w, 2654435761)) >>> 0);
    const tier = Math.min(12, Math.floor((w - 5) / 2));
    const pattern = (w - 6) % 4;
    const cadence = Math.max(0.32, 0.85 - tier * 0.035);

    if (pattern === 0) {
      // Armored push
      groups = [
        { enemyId: 'rock_beetle', count: 5 + Math.floor(tier * 0.8), interval: Math.max(0.85, 1.45 - tier * 0.04), delay: 0 },
        { enemyId: 'tar_blob', count: 6 + Math.floor(tier * 0.7), interval: cadence, delay: 2.0 },
      ];
      if (w >= 12) {
        groups.push({ enemyId: 'ember_imp', count: 6 + Math.floor(tier * 0.5), interval: 0.48, delay: 3.6 });
      }
    } else if (pattern === 1) {
      // Fast imp & swarm rush
      groups = [
        { enemyId: 'pebble_swarm', count: Math.min(22, 12 + tier), interval: 0.22, delay: 0 },
        { enemyId: 'ember_imp', count: Math.min(16, 7 + tier), interval: Math.max(0.38, 0.62 - tier * 0.02), delay: 2.2 },
      ];
      if (w >= 12 && rng() < 0.65) {
        groups.push({ enemyId: 'rock_beetle', count: 4 + Math.floor(tier * 0.4), interval: 1.1, delay: 3.8 });
      }
    } else if (pattern === 2) {
      // Air + ground assault (triggers anti-air HUD & BuildWheel hints)
      groups = [
        { enemyId: 'ash_bat', count: Math.min(16, 8 + tier), interval: Math.max(0.5, 0.85 - tier * 0.025), delay: 0 },
        { enemyId: 'rock_beetle', count: Math.min(10, 4 + Math.floor(tier * 0.6)), interval: 1.25, delay: 2.0 },
        { enemyId: 'tar_blob', count: Math.min(12, 5 + Math.floor(tier * 0.6)), interval: 0.75, delay: 3.8 },
      ];
    } else {
      // Dense mixed wave (also carries Ash Bats past wave 12)
      groups = [
        { enemyId: 'rock_beetle', count: Math.min(12, 5 + Math.floor(tier * 0.7)), interval: 1.15, delay: 0 },
        { enemyId: 'ember_imp', count: Math.min(16, 8 + tier), interval: 0.46, delay: 1.8 },
        {
          enemyId: w >= 9 ? 'ash_bat' : 'pebble_swarm',
          count: Math.min(14, 7 + Math.floor(tier * 0.7)),
          interval: w >= 9 ? 0.68 : 0.25,
          delay: 3.4,
        },
      ];
    }
  }

  const cappedGroups = clampWaveGroups(groups, MAX_ENDLESS_WAVE_SPAWNS).map((g, idx) => ({
    ...g,
    pathIndex: idx % paths,
  }));

  return {
    waveNumber: w,
    wave: { groups: cappedGroups },
    hpMultiplier,
    speedMultiplier,
    rewardMultiplier,
  };
}
