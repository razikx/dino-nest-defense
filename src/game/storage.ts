import { HATS, HAT_ORDER } from './data/hats';
import { MAP_ORDER } from './data/maps';
import type { CampaignMapId, GameMode, HatId, SaveData, ValleyId } from './types';

export const STORAGE_KEY = 'dino-nest-defense:v1:save';
export const VALLEY_ORDER: ValleyId[] = ['clover_valley', 'twin_bridge_basin', 'crater_fortress'];

const VALID_MAP_IDS = new Set<string>(MAP_ORDER);
const VALID_VALLEY_IDS = new Set<string>(VALLEY_ORDER);
const VALID_HAT_IDS = new Set<string>(HAT_ORDER);
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

let memoryFallback: SaveData | null = null;

function sanitizeWaveCount(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.floor(val));
}

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    stars: {
      jungle_river: 0,
      tar_pit_canyon: 0,
      volcano_peak: 0,
    },
    sunnyCleared: [],
    unlockedHats: [],
    equippedHat: null,
    muted: false,
    bestEndlessWave: { sunny: 0, volcano: 0 },
    dailyBestWave: { date: '', sunny: 0, volcano: 0 },
    packRushStars: {
      clover_valley: 0,
      twin_bridge_basin: 0,
      crater_fortress: 0,
    },
    packRushSunnyCleared: [],
    packRushBestEndlessWave: 0,
    packRushDailyBest: null,
  };
}

export function sanitizeSaveData(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;

  if (obj.stars && typeof obj.stars === 'object') {
    const rawStars = obj.stars as Record<string, unknown>;
    for (const mapId of MAP_ORDER) {
      const val = rawStars[mapId];
      if (typeof val === 'number' && Number.isFinite(val)) {
        base.stars[mapId] = Math.max(0, Math.min(3, Math.floor(val)));
      }
    }
  }

  if (Array.isArray(obj.sunnyCleared)) {
    const seen = new Set<CampaignMapId>();
    for (const entry of obj.sunnyCleared) {
      if (typeof entry === 'string' && VALID_MAP_IDS.has(entry)) {
        seen.add(entry as CampaignMapId);
      }
    }
    base.sunnyCleared = Array.from(seen);
  }

  if (obj.packRushStars && typeof obj.packRushStars === 'object') {
    const rawPrStars = obj.packRushStars as Record<string, unknown>;
    for (const valleyId of VALLEY_ORDER) {
      const val = rawPrStars[valleyId];
      if (typeof val === 'number' && Number.isFinite(val)) {
        base.packRushStars[valleyId] = Math.max(0, Math.min(3, Math.floor(val)));
      }
    }
  }

  if (Array.isArray(obj.packRushSunnyCleared)) {
    const seen = new Set<ValleyId>();
    for (const entry of obj.packRushSunnyCleared) {
      if (typeof entry === 'string' && VALID_VALLEY_IDS.has(entry)) {
        seen.add(entry as ValleyId);
      }
    }
    base.packRushSunnyCleared = Array.from(seen);
  }

  const hatSet = new Set<HatId>();
  if (Array.isArray(obj.unlockedHats)) {
    for (const entry of obj.unlockedHats) {
      if (typeof entry === 'string' && VALID_HAT_IDS.has(entry)) {
        hatSet.add(entry as HatId);
      }
    }
  }

  // Re-derive earned hats from stars and Sunny Valley clears so unlocks never drift.
  const totalStars = getTotalStars(base);
  for (const hatId of HAT_ORDER) {
    const def = HATS[hatId];
    if (totalStars >= def.starThreshold) {
      hatSet.add(hatId);
    }
    if (def.sunnyMapUnlock && base.sunnyCleared.includes(def.sunnyMapUnlock)) {
      hatSet.add(hatId);
    }
  }
  base.unlockedHats = HAT_ORDER.filter((h) => hatSet.has(h));

  if (
    typeof obj.equippedHat === 'string' &&
    VALID_HAT_IDS.has(obj.equippedHat) &&
    base.unlockedHats.includes(obj.equippedHat as HatId)
  ) {
    base.equippedHat = obj.equippedHat as HatId;
  }

  if (typeof obj.muted === 'boolean') {
    base.muted = obj.muted;
  }

  if (obj.bestEndlessWave && typeof obj.bestEndlessWave === 'object') {
    const bew = obj.bestEndlessWave as Record<string, unknown>;
    base.bestEndlessWave = {
      sunny: sanitizeWaveCount(bew.sunny),
      volcano: sanitizeWaveCount(bew.volcano),
    };
  }

  if (obj.dailyBestWave && typeof obj.dailyBestWave === 'object') {
    const dbw = obj.dailyBestWave as Record<string, unknown>;
    const date = typeof dbw.date === 'string' && DATE_KEY_RE.test(dbw.date) ? dbw.date : '';
    base.dailyBestWave = {
      date,
      sunny: date ? sanitizeWaveCount(dbw.sunny) : 0,
      volcano: date ? sanitizeWaveCount(dbw.volcano) : 0,
    };
  }

  base.packRushBestEndlessWave = sanitizeWaveCount(obj.packRushBestEndlessWave);

  if (obj.packRushDailyBest && typeof obj.packRushDailyBest === 'object') {
    const pdb = obj.packRushDailyBest as Record<string, unknown>;
    if (typeof pdb.date === 'string' && DATE_KEY_RE.test(pdb.date)) {
      base.packRushDailyBest = {
        date: pdb.date,
        wave: sanitizeWaveCount(pdb.wave),
      };
    }
  }

  return base;
}

export function recordEndlessWave(
  save: SaveData,
  mode: GameMode,
  waveCleared: number,
  isDaily: boolean,
  todayKey: string,
): SaveData {
  const cleared = sanitizeWaveCount(waveCleared);
  const bestEndlessWave = {
    ...save.bestEndlessWave,
    [mode]: Math.max(save.bestEndlessWave[mode], cleared),
  };

  let dailyBestWave = { ...save.dailyBestWave };
  if (isDaily && DATE_KEY_RE.test(todayKey)) {
    if (dailyBestWave.date !== todayKey) {
      dailyBestWave = { date: todayKey, sunny: 0, volcano: 0 };
    }
    dailyBestWave[mode] = Math.max(dailyBestWave[mode], cleared);
  }

  return sanitizeSaveData({
    ...save,
    bestEndlessWave,
    dailyBestWave,
  });
}

export function recordPackRushResult(
  save: SaveData,
  valleyId: ValleyId,
  mode: GameMode,
  stars: number,
): SaveData {
  const packRushStars = { ...save.packRushStars };
  const packRushSunnyCleared = [...save.packRushSunnyCleared];

  if (mode === 'volcano') {
    const clamped = Math.max(0, Math.min(3, Math.floor(stars)));
    packRushStars[valleyId] = Math.max(packRushStars[valleyId] ?? 0, clamped);
  } else if (!packRushSunnyCleared.includes(valleyId)) {
    packRushSunnyCleared.push(valleyId);
  }

  return sanitizeSaveData({
    ...save,
    packRushStars,
    packRushSunnyCleared,
  });
}

export function recordPackRushEndlessWave(
  save: SaveData,
  waveCleared: number,
  isDaily: boolean,
  todayKey: string,
): SaveData {
  const cleared = sanitizeWaveCount(waveCleared);
  const packRushBestEndlessWave = Math.max(save.packRushBestEndlessWave, cleared);

  let packRushDailyBest = save.packRushDailyBest ? { ...save.packRushDailyBest } : null;
  if (isDaily && DATE_KEY_RE.test(todayKey)) {
    if (!packRushDailyBest || packRushDailyBest.date !== todayKey) {
      packRushDailyBest = { date: todayKey, wave: cleared };
    } else {
      packRushDailyBest = {
        date: todayKey,
        wave: Math.max(packRushDailyBest.wave, cleared),
      };
    }
  }

  return sanitizeSaveData({
    ...save,
    packRushBestEndlessWave,
    packRushDailyBest,
  });
}

export function getTotalStars(save: SaveData): number {
  return MAP_ORDER.reduce((sum, mapId) => sum + (save.stars[mapId] ?? 0), 0);
}

export function getPackRushTotalStars(save: SaveData): number {
  return VALLEY_ORDER.reduce((sum, valleyId) => sum + (save.packRushStars[valleyId] ?? 0), 0);
}

export function computeUnlockedHats(save: SaveData): HatId[] {
  const totalStars = getTotalStars(save);
  const unlocked = new Set<HatId>(save.unlockedHats);
  for (const hatId of HAT_ORDER) {
    const def = HATS[hatId];
    if (totalStars >= def.starThreshold) unlocked.add(hatId);
    if (def.sunnyMapUnlock && save.sunnyCleared.includes(def.sunnyMapUnlock)) {
      unlocked.add(hatId);
    }
  }
  return HAT_ORDER.filter((h) => unlocked.has(h));
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadSaveData(): SaveData {
  const storage = getSafeStorage();
  if (!storage) {
    return memoryFallback ? sanitizeSaveData(memoryFallback) : createDefaultSave();
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed: unknown = JSON.parse(raw);
    const sanitized = sanitizeSaveData(parsed);
    memoryFallback = sanitized;
    return sanitized;
  } catch {
    return memoryFallback ? sanitizeSaveData(memoryFallback) : createDefaultSave();
  }
}

export function persistSaveData(data: SaveData): SaveData {
  const sanitized = sanitizeSaveData(data);
  memoryFallback = sanitized;
  const storage = getSafeStorage();
  if (!storage) return sanitized;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Private Browsing or QuotaExceededError falls back silently to memoryFallback.
  }
  return sanitized;
}
