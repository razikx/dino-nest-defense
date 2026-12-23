import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  createDefaultSave,
  loadSaveData,
  persistSaveData,
  recordEndlessWave,
  recordPackRushResult,
  sanitizeSaveData,
} from '../src/game/storage';

describe('Storage sanitization and fail-safe persistence', () => {
  it('uses versioned storage key per DEVOPS_PLAN', () => {
    expect(STORAGE_KEY).toBe('dino-nest-defense:v1:save');
  });

  it('sanitizes malformed, out-of-range, and unknown fields safely', () => {
    const dirty = {
      version: 999,
      stars: {
        jungle_river: 99,
        tar_pit_canyon: -4,
        volcano_peak: 2.8,
        fake_map: 3,
      },
      sunnyCleared: ['jungle_river', 'jungle_river', 'not_a_map', 123],
      unlockedHats: ['bogus_hat'],
      equippedHat: 'golden_crown', // Not yet earned -> must reset to null
      muted: 'yes',
    };

    const clean = sanitizeSaveData(dirty);
    expect(clean.stars.jungle_river).toBe(3);
    expect(clean.stars.tar_pit_canyon).toBe(0);
    expect(clean.stars.volcano_peak).toBe(2);
    expect(clean.sunnyCleared).toEqual(['jungle_river']);
    // 5 total stars -> unlocks party_hat (1★), pixel_shades (3★), viking_helmet (5★)
    expect(clean.unlockedHats).toEqual(['party_hat', 'pixel_shades', 'viking_helmet']);
    expect(clean.equippedHat).toBeNull();
    expect(clean.muted).toBe(false);
  });

  it('unlocks Sunny Valley starter Silly Hats immediately without Volcano stars', () => {
    const clean = sanitizeSaveData({
      stars: { jungle_river: 0, tar_pit_canyon: 0, volcano_peak: 0 },
      sunnyCleared: ['jungle_river', 'tar_pit_canyon'],
      equippedHat: 'pixel_shades',
      muted: true,
    });

    expect(clean.unlockedHats).toEqual(['party_hat', 'pixel_shades']);
    expect(clean.equippedHat).toBe('pixel_shades');
    expect(clean.muted).toBe(true);
  });

  it('falls back gracefully to in-memory storage when window.localStorage is absent', () => {
    const base = createDefaultSave();
    base.stars.jungle_river = 3;
    const saved = persistSaveData(base);
    expect(saved.stars.jungle_river).toBe(3);
    expect(saved.unlockedHats).toContain('party_hat');
    expect(saved.unlockedHats).toContain('pixel_shades');

    const loaded = loadSaveData();
    expect(loaded.stars.jungle_river).toBe(3);
  });

  it('migrates legacy v1 save payloads without losing stars, clears, hats, or mute', () => {
    const legacyV1 = {
      version: 1,
      stars: { jungle_river: 3, tar_pit_canyon: 2, volcano_peak: 1 },
      sunnyCleared: ['jungle_river'],
      unlockedHats: ['party_hat', 'pixel_shades', 'viking_helmet'],
      equippedHat: 'viking_helmet',
      muted: true,
    };

    const migrated = sanitizeSaveData(legacyV1);
    expect(migrated.stars).toEqual({ jungle_river: 3, tar_pit_canyon: 2, volcano_peak: 1 });
    expect(migrated.sunnyCleared).toEqual(['jungle_river']);
    expect(migrated.equippedHat).toBe('viking_helmet');
    expect(migrated.muted).toBe(true);
    expect(migrated.bestEndlessWave).toEqual({ sunny: 0, volcano: 0 });
    expect(migrated.dailyBestWave).toEqual({ date: '', sunny: 0, volcano: 0 });
  });

  it('tracks bestEndlessWave and rolls over dailyBestWave cleanly on a new date', () => {
    let save = createDefaultSave();
    save = recordEndlessWave(save, 'volcano', 12, true, '2026-12-23');
    expect(save.bestEndlessWave.volcano).toBe(12);
    expect(save.dailyBestWave).toEqual({ date: '2026-12-23', sunny: 0, volcano: 12 });

    // Lower wave does not overwrite best
    save = recordEndlessWave(save, 'volcano', 8, true, '2026-12-23');
    expect(save.bestEndlessWave.volcano).toBe(12);
    expect(save.dailyBestWave.volcano).toBe(12);

    // Same day in sunny mode keeps volcano daily best
    save = recordEndlessWave(save, 'sunny', 16, true, '2026-12-23');
    expect(save.bestEndlessWave).toEqual({ sunny: 16, volcano: 12 });
    expect(save.dailyBestWave).toEqual({ date: '2026-12-23', sunny: 16, volcano: 12 });

    // New calendar date resets dailyBestWave while keeping all-time bestEndlessWave
    save = recordEndlessWave(save, 'volcano', 7, true, '2026-12-24');
    expect(save.bestEndlessWave).toEqual({ sunny: 16, volcano: 12 });
    expect(save.dailyBestWave).toEqual({ date: '2026-12-24', sunny: 0, volcano: 7 });
  });

  it('sanitizes corrupt endless wave fields safely', () => {
    const clean = sanitizeSaveData({
      bestEndlessWave: { sunny: -5, volcano: 14.9 },
      dailyBestWave: { date: 'not-a-date', sunny: 99, volcano: Number.NaN },
    });
    expect(clean.bestEndlessWave).toEqual({ sunny: 0, volcano: 14 });
    expect(clean.dailyBestWave).toEqual({ date: '', sunny: 0, volcano: 0 });
  });

  it('sanitizes v3 Pack Rush stars and Sunny Stampede clears while preserving v1/v2 saves', () => {
    const clean = sanitizeSaveData({
      stars: { jungle_river: 2 },
      packRushStars: { clover_valley: 5, twin_bridge_basin: -2, crater_fortress: 1.9, fake_valley: 3 },
      packRushSunnyCleared: ['clover_valley', 'clover_valley', 'unknown_valley'],
    });
    expect(clean.stars.jungle_river).toBe(2);
    expect(clean.packRushStars).toEqual({
      clover_valley: 3,
      twin_bridge_basin: 0,
      crater_fortress: 1,
    });
    expect(clean.packRushSunnyCleared).toEqual(['clover_valley']);

    const updated = recordPackRushResult(clean, 'twin_bridge_basin', 'volcano', 2);
    expect(updated.packRushStars.twin_bridge_basin).toBe(2);
    const updatedSunny = recordPackRushResult(updated, 'twin_bridge_basin', 'sunny', 3);
    expect(updatedSunny.packRushSunnyCleared).toEqual(['clover_valley', 'twin_bridge_basin']);
  });
});
