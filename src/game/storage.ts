import {
  CAMPAIGN_LEVEL_COUNT,
  CLASSIC_ANCHOR_MAPS,
  DEFAULT_CONTINENT_ID,
  PACK_RUSH_ANCHOR_VALLEYS,
  VALID_CONTINENT_IDS,
} from './campaign/continents';
import { HATS, HAT_ORDER } from './data/hats';
import { MAP_ORDER } from './data/maps';
import type {
  CampaignMapId,
  CampaignMode,
  CampaignProgressMap,
  ContinentProgress,
  GameMode,
  HatId,
  SaveData,
  ValleyId,
} from './types';

export const STORAGE_KEY = 'dino-nest-defense:v1:save';
export const VALLEY_ORDER: ValleyId[] = ['clover_valley', 'twin_bridge_basin', 'crater_fortress'];

const VALID_MAP_IDS = new Set<string>(MAP_ORDER);
const VALID_VALLEY_IDS = new Set<string>(VALLEY_ORDER);
const VALID_HAT_IDS = new Set<string>(HAT_ORDER);
const VALID_CONTINENT_SET = new Set<string>(VALID_CONTINENT_IDS);
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const LEVEL_KEY_RE = /^(?:[1-9]|[1-9]\d|100)$/;

let memoryFallback: SaveData | null = null;

function sanitizeWaveCount(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.floor(val));
}

export function createDefaultContinentProgress(): ContinentProgress {
  return {
    highestUnlocked: 1,
    stars: {},
    cleared: {},
  };
}

export function createDefaultCampaignProgress(): CampaignProgressMap {
  return {
    classic: {
      [DEFAULT_CONTINENT_ID]: createDefaultContinentProgress(),
    },
    packRush: {
      [DEFAULT_CONTINENT_ID]: createDefaultContinentProgress(),
    },
  };
}

function sanitizeContinentProgress(raw: unknown): ContinentProgress {
  const out = createDefaultContinentProgress();
  if (!raw || typeof raw !== 'object') return out;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.highestUnlocked === 'number' && Number.isFinite(obj.highestUnlocked)) {
    out.highestUnlocked = Math.max(1, Math.min(CAMPAIGN_LEVEL_COUNT, Math.floor(obj.highestUnlocked)));
  }

  if (obj.stars && typeof obj.stars === 'object') {
    const rawStars = obj.stars as Record<string, unknown>;
    for (const key of Object.keys(rawStars)) {
      if (!LEVEL_KEY_RE.test(key)) continue;
      const val = rawStars[key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        const clamped = Math.max(0, Math.min(3, Math.floor(val)));
        if (clamped > 0) out.stars[key] = clamped;
      }
    }
  }

  if (obj.cleared && typeof obj.cleared === 'object') {
    const rawCleared = obj.cleared as Record<string, unknown>;
    for (const key of Object.keys(rawCleared)) {
      if (!LEVEL_KEY_RE.test(key)) continue;
      if (rawCleared[key] === true) {
        out.cleared[key] = true;
      }
    }
  }

  return out;
}

function migrateLegacyAnchors(base: SaveData): void {
  const classicProg = base.campaignProgress.classic[DEFAULT_CONTINENT_ID];
  let classicAll3 = true;
  for (const levelStr of Object.keys(CLASSIC_ANCHOR_MAPS)) {
    const mapId = CLASSIC_ANCHOR_MAPS[Number(levelStr)];
    const legacyStars = base.stars[mapId] ?? 0;
    const legacySunny = base.sunnyCleared.includes(mapId);
    if (legacyStars > 0) {
      classicProg.stars[levelStr] = Math.max(classicProg.stars[levelStr] ?? 0, legacyStars);
      classicProg.cleared[levelStr] = true;
    } else if (legacySunny) {
      classicProg.cleared[levelStr] = true;
    } else {
      classicAll3 = false;
    }
  }
  if (classicProg.cleared['1']) {
    classicProg.highestUnlocked = Math.max(classicProg.highestUnlocked, 2);
  }
  if (classicAll3) {
    classicProg.highestUnlocked = Math.max(classicProg.highestUnlocked, 5);
  }

  const prProg = base.campaignProgress.packRush[DEFAULT_CONTINENT_ID];
  let prAll3 = true;
  for (const levelStr of Object.keys(PACK_RUSH_ANCHOR_VALLEYS)) {
    const valleyId = PACK_RUSH_ANCHOR_VALLEYS[Number(levelStr)];
    const legacyStars = base.packRushStars[valleyId] ?? 0;
    const legacySunny = base.packRushSunnyCleared.includes(valleyId);
    if (legacyStars > 0) {
      prProg.stars[levelStr] = Math.max(prProg.stars[levelStr] ?? 0, legacyStars);
      prProg.cleared[levelStr] = true;
    } else if (legacySunny) {
      prProg.cleared[levelStr] = true;
    } else {
      prAll3 = false;
    }
  }
  if (prProg.cleared['1']) {
    prProg.highestUnlocked = Math.max(prProg.highestUnlocked, 2);
  }
  if (prAll3) {
    prProg.highestUnlocked = Math.max(prProg.highestUnlocked, 5);
  }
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
    campaignProgress: createDefaultCampaignProgress(),
  };
}

export function getContinentProgress(
  save: SaveData,
  mode: CampaignMode,
  continentId = DEFAULT_CONTINENT_ID,
): ContinentProgress {
  const safeId = VALID_CONTINENT_SET.has(continentId) ? continentId : DEFAULT_CONTINENT_ID;
  const bucket = save.campaignProgress?.[mode];
  return bucket?.[safeId] ?? createDefaultContinentProgress();
}

export function hasReachedCampaignMilestone(
  save: SaveData,
  milestoneLevel: number,
  continentId = DEFAULT_CONTINENT_ID,
): boolean {
  const key = String(milestoneLevel);
  for (const mode of ['classic', 'packRush'] as const) {
    const prog = getContinentProgress(save, mode, continentId);
    if (prog.cleared[key] === true || prog.highestUnlocked > milestoneLevel) {
      return true;
    }
  }
  return false;
}

export function getRegionStarCount(
  progress: ContinentProgress,
  startLevel: number,
  endLevel: number,
): number {
  let sum = 0;
  for (let lv = startLevel; lv <= endLevel; lv++) {
    sum += progress.stars[String(lv)] ?? 0;
  }
  return sum;
}

export function getContinentClearedCount(progress: ContinentProgress): number {
  let count = 0;
  for (let lv = 1; lv <= CAMPAIGN_LEVEL_COUNT; lv++) {
    if (progress.cleared[String(lv)] === true) count++;
  }
  return count;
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

  // Sanitize campaignProgress (strictly whitelisted continentIds + level keys '1'..'100')
  const hasCampaignProgress =
    obj.campaignProgress !== null && typeof obj.campaignProgress === 'object';
  if (hasCampaignProgress) {
    const rawCp = obj.campaignProgress as Record<string, unknown>;
    for (const mode of ['classic', 'packRush'] as const) {
      const rawModeMap = rawCp[mode];
      if (rawModeMap && typeof rawModeMap === 'object') {
        const modeObj = rawModeMap as Record<string, unknown>;
        for (const cid of VALID_CONTINENT_IDS) {
          if (modeObj[cid] !== undefined) {
            base.campaignProgress[mode][cid] = sanitizeContinentProgress(modeObj[cid]);
          }
        }
      }
    }
  } else {
    // One-time idempotent migration from v1-v3.3 saves onto Lv.1 / Lv.21 / Lv.81 anchors.
    migrateLegacyAnchors(base);
  }

  const hatSet = new Set<HatId>();
  if (Array.isArray(obj.unlockedHats)) {
    for (const entry of obj.unlockedHats) {
      if (typeof entry === 'string' && VALID_HAT_IDS.has(entry)) {
        hatSet.add(entry as HatId);
      }
    }
  }

  // Re-derive earned hats from stars, Sunny clears, and Campaign milestones so unlocks never drift.
  const totalStars = getTotalStars(base);
  for (const hatId of HAT_ORDER) {
    const def = HATS[hatId];
    if (def.starThreshold !== undefined && totalStars >= def.starThreshold) {
      hatSet.add(hatId);
    }
    if (def.sunnyMapUnlock && base.sunnyCleared.includes(def.sunnyMapUnlock)) {
      hatSet.add(hatId);
    }
    if (
      def.campaignMilestoneLevel !== undefined &&
      hasReachedCampaignMilestone(base, def.campaignMilestoneLevel, DEFAULT_CONTINENT_ID)
    ) {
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

export function recordCampaignLevelClear(
  save: SaveData,
  mode: CampaignMode,
  continentId: string,
  levelNumber: number,
  starsEarned: number,
): { save: SaveData; newlyUnlockedHats: HatId[] } {
  const safeContinentId = VALID_CONTINENT_SET.has(continentId)
    ? continentId
    : DEFAULT_CONTINENT_ID;
  const lv = Math.max(1, Math.min(CAMPAIGN_LEVEL_COUNT, Math.floor(levelNumber)));
  const key = String(lv);
  const clampedStars = Math.max(0, Math.min(3, Math.floor(starsEarned)));
  const beforeHats = new Set<HatId>(save.unlockedHats);

  const prevProg = getContinentProgress(save, mode, safeContinentId);
  const nextStars = { ...prevProg.stars };
  if (clampedStars > 0) {
    nextStars[key] = Math.max(nextStars[key] ?? 0, clampedStars);
  }
  const nextCleared = { ...prevProg.cleared, [key]: true };
  const nextHighest = Math.min(CAMPAIGN_LEVEL_COUNT, Math.max(prevProg.highestUnlocked, lv + 1));

  const nextCampaignProgress: CampaignProgressMap = {
    classic: { ...save.campaignProgress.classic },
    packRush: { ...save.campaignProgress.packRush },
  };
  nextCampaignProgress[mode][safeContinentId] = {
    highestUnlocked: nextHighest,
    stars: nextStars,
    cleared: nextCleared,
  };

  const nextClassicStars = { ...save.stars };
  const nextClassicSunny = [...save.sunnyCleared];
  const nextPrStars = { ...save.packRushStars };
  const nextPrSunny = [...save.packRushSunnyCleared];

  if (mode === 'classic' && CLASSIC_ANCHOR_MAPS[lv]) {
    const anchor = CLASSIC_ANCHOR_MAPS[lv];
    if (clampedStars > 0) {
      nextClassicStars[anchor] = Math.max(nextClassicStars[anchor] ?? 0, clampedStars);
    } else if (!nextClassicSunny.includes(anchor)) {
      nextClassicSunny.push(anchor);
    }
  } else if (mode === 'packRush' && PACK_RUSH_ANCHOR_VALLEYS[lv]) {
    const anchor = PACK_RUSH_ANCHOR_VALLEYS[lv];
    if (clampedStars > 0) {
      nextPrStars[anchor] = Math.max(nextPrStars[anchor] ?? 0, clampedStars);
    } else if (!nextPrSunny.includes(anchor)) {
      nextPrSunny.push(anchor);
    }
  }

  const nextSave = sanitizeSaveData({
    ...save,
    stars: nextClassicStars,
    sunnyCleared: nextClassicSunny,
    packRushStars: nextPrStars,
    packRushSunnyCleared: nextPrSunny,
    campaignProgress: nextCampaignProgress,
  });

  const newlyUnlockedHats = nextSave.unlockedHats.filter((h) => !beforeHats.has(h));
  return { save: nextSave, newlyUnlockedHats };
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
    if (def.starThreshold !== undefined && totalStars >= def.starThreshold) unlocked.add(hatId);
    if (def.sunnyMapUnlock && save.sunnyCleared.includes(def.sunnyMapUnlock)) {
      unlocked.add(hatId);
    }
    if (
      def.campaignMilestoneLevel !== undefined &&
      hasReachedCampaignMilestone(save, def.campaignMilestoneLevel, DEFAULT_CONTINENT_ID)
    ) {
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
