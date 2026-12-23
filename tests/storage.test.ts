import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  createDefaultSave,
  loadSaveData,
  persistSaveData,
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
});
