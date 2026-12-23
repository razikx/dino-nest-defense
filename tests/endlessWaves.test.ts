import { describe, expect, it } from 'vitest';
import { MAX_ENDLESS_WAVE_SPAWNS, generateEndlessWave } from '../src/game/endlessWaves';

describe('Endless Wave Generator', () => {
  it('scales HP smoothly past wave 5 and respects speed/reward caps across waves 1-40', () => {
    let prevHp = 1;
    for (let w = 1; w <= 40; w++) {
      const spec = generateEndlessWave(w, 1, 1337);
      expect(spec.waveNumber).toBe(w);

      if (w <= 5) {
        expect(spec.hpMultiplier).toBe(1);
      } else {
        expect(spec.hpMultiplier).toBeGreaterThan(prevHp);
      }
      prevHp = spec.hpMultiplier;

      expect(spec.speedMultiplier).toBeGreaterThanOrEqual(1);
      expect(spec.speedMultiplier).toBeLessThanOrEqual(1.22);
      expect(spec.rewardMultiplier).toBeGreaterThanOrEqual(0.45);
      expect(spec.rewardMultiplier).toBeLessThanOrEqual(1);

      const totalSpawns = spec.wave.groups.reduce((sum, g) => sum + g.count, 0);
      expect(totalSpawns).toBeGreaterThan(0);
      expect(totalSpawns).toBeLessThanOrEqual(MAX_ENDLESS_WAVE_SPAWNS);
    }
  });

  it('spawns scaling Magma Golem bosses every 5th wave', () => {
    for (let w = 5; w <= 40; w += 5) {
      const spec = generateEndlessWave(w, 1, 555);
      const bossGroup = spec.wave.groups.find((g) => g.enemyId === 'magma_golem');
      expect(bossGroup).toBeDefined();
      const expectedBosses = Math.min(3, 1 + Math.floor((w - 5) / 15));
      expect(bossGroup!.count).toBe(expectedBosses);
    }

    // Non-5th waves do not spawn bosses
    for (const w of [1, 2, 3, 4, 6, 7, 11, 14, 19]) {
      const spec = generateEndlessWave(w, 1, 555);
      expect(spec.wave.groups.some((g) => g.enemyId === 'magma_golem')).toBe(false);
    }
  });

  it('maintains Ash Bat air-wave cadence and alternates multi-path indices', () => {
    const w4 = generateEndlessWave(4, 1, 100);
    expect(w4.wave.groups.some((g) => g.enemyId === 'ash_bat')).toBe(true);

    let airWaves = 0;
    for (let w = 1; w <= 25; w++) {
      const spec = generateEndlessWave(w, 2, 100);
      if (spec.wave.groups.some((g) => g.enemyId === 'ash_bat')) {
        airWaves++;
      }
      if (spec.wave.groups.length >= 2) {
        expect(spec.wave.groups[0].pathIndex).toBe(0);
        expect(spec.wave.groups[1].pathIndex).toBe(1);
      }
    }
    expect(airWaves).toBeGreaterThanOrEqual(8);
  });
});
