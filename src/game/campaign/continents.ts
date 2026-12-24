import type {
  BossTier,
  CampaignLevelMeta,
  CampaignMapId,
  CampaignMode,
  HatId,
  MapTheme,
  RegionBiome,
  StageTwistId,
  ValleyId,
} from '../types';

export const DEFAULT_CONTINENT_ID = 'pangaea-1';
export const VALID_CONTINENT_IDS: readonly string[] = [DEFAULT_CONTINENT_ID];
export const CAMPAIGN_LEVEL_COUNT = 100;

export interface RegionDef {
  index: 0 | 1 | 2 | 3 | 4;
  id: string;
  name: string;
  shortName: string;
  icon: string;
  biome: RegionBiome;
  classicTheme: MapTheme;
  startLevel: number;
  endLevel: number;
  accentColor: string;
  bgTint: string;
}

export interface ContinentDef {
  id: string;
  order: number;
  name: string;
  subtitle: string;
  icon: string;
  totalLevels: number;
  comingSoon?: boolean;
  regions: RegionDef[];
}

export interface StageTwistMeta {
  id: StageTwistId;
  icon: string;
  label: string;
  shortLabel: string;
  description: string;
  accentColor: string;
  bgColor: string;
}

export const STAGE_TWIST_META: Record<StageTwistId, StageTwistMeta> = {
  none: {
    id: 'none',
    icon: '',
    label: 'Standard',
    shortLabel: '',
    description: 'Balanced dino siege',
    accentColor: '#78716C',
    bgColor: '#F5F5F4',
  },
  sky_raid: {
    id: 'sky_raid',
    icon: '🦇',
    label: 'Sky Raid',
    shortLabel: 'Sky Raid',
    description: 'Extra flying Ash Bats — build Ptero anti-air!',
    accentColor: '#0284C7',
    bgColor: '#E0F2FE',
  },
  beetle_march: {
    id: 'beetle_march',
    icon: '🛡️',
    label: 'Beetle March',
    shortLabel: 'Beetles',
    description: 'Armored Rock Beetles — bring splash & armor crushers!',
    accentColor: '#475569',
    bgColor: '#E2E8F0',
  },
  imp_stampede: {
    id: 'imp_stampede',
    icon: '⚡',
    label: 'Imp Stampede',
    shortLabel: 'Imps',
    description: 'Fast Ember Imp rushes — slow & block early!',
    accentColor: '#EA580C',
    bgColor: '#FFEDD5',
  },
  amber_rush: {
    id: 'amber_rush',
    icon: '💰',
    label: 'Amber Rush',
    shortLabel: '+30% Amber',
    description: '+30% bonus Amber drops & rich waves!',
    accentColor: '#CA8A04',
    bgColor: '#FEF9C3',
  },
  boss_siege: {
    id: 'boss_siege',
    icon: '👑',
    label: 'Boss Siege',
    shortLabel: 'Boss',
    description: 'Magma Golem boss finale!',
    accentColor: '#DC2626',
    bgColor: '#FEE2E2',
  },
};

export const CAMPAIGN_MILESTONE_HATS: Record<number, HatId> = {
  10: 'explorer_pith',
  20: 'jungle_leaf',
  40: 'swamp_frog',
  60: 'glacier_beanie',
  80: 'volcano_visor',
  100: 'pangaea_crown',
};

export const PANGAEA_REGIONS: RegionDef[] = [
  {
    index: 0,
    id: 'sunny_meadows',
    name: 'Sunny Meadows',
    shortName: 'Sunny',
    icon: '🍀',
    biome: 'sunny',
    classicTheme: 'jungle',
    startLevel: 1,
    endLevel: 20,
    accentColor: '#16A34A',
    bgTint: '#DCFCE7',
  },
  {
    index: 1,
    id: 'jungle_rivers',
    name: 'Jungle Rivers',
    shortName: 'Jungle',
    icon: '🌉',
    biome: 'jungle',
    classicTheme: 'canyon',
    startLevel: 21,
    endLevel: 40,
    accentColor: '#0D9488',
    bgTint: '#CCFBF1',
  },
  {
    index: 2,
    id: 'misty_swamp',
    name: 'Misty Dino Swamp',
    shortName: 'Swamp',
    icon: '🍄',
    biome: 'swamp',
    classicTheme: 'dino_swamp',
    startLevel: 41,
    endLevel: 60,
    accentColor: '#65A30D',
    bgTint: '#ECFCCB',
  },
  {
    index: 3,
    id: 'ice_age_glacier',
    name: 'Ice Age Glacier',
    shortName: 'Glacier',
    icon: '❄️',
    biome: 'glacier',
    classicTheme: 'ice_age',
    startLevel: 61,
    endLevel: 80,
    accentColor: '#0284C7',
    bgTint: '#E0F2FE',
  },
  {
    index: 4,
    id: 'volcano_core',
    name: 'Volcano Core',
    shortName: 'Volcano',
    icon: '🌋',
    biome: 'volcano',
    classicTheme: 'volcano',
    startLevel: 81,
    endLevel: 100,
    accentColor: '#DC2626',
    bgTint: '#FEE2E2',
  },
];

export const CONTINENTS: ContinentDef[] = [
  {
    id: DEFAULT_CONTINENT_ID,
    order: 1,
    name: 'Pangaea Prime',
    subtitle: 'Levels 1–100',
    icon: '🌍',
    totalLevels: CAMPAIGN_LEVEL_COUNT,
    regions: PANGAEA_REGIONS,
  },
  {
    id: 'continent-2',
    order: 2,
    name: 'Coming Soon',
    subtitle: 'Levels 101–200',
    icon: '🏝️',
    totalLevels: 100,
    comingSoon: true,
    regions: [],
  },
];

export const CLASSIC_ANCHOR_MAPS: Record<number, CampaignMapId> = {
  1: 'jungle_river',
  21: 'tar_pit_canyon',
  81: 'volcano_peak',
};

export const PACK_RUSH_ANCHOR_VALLEYS: Record<number, ValleyId> = {
  1: 'clover_valley',
  21: 'twin_bridge_basin',
  81: 'crater_fortress',
};

const REGION_ADJECTIVES: Record<RegionBiome, readonly string[]> = {
  sunny: ['Clover', 'Sunlit', 'Fern', 'Pebble', 'Breezy', 'Amber', 'Dandelion', 'Willow', 'Golden', 'Blossom'],
  jungle: ['Emerald', 'Rapids', 'Canopy', 'Treetop', 'Vine', 'Waterfall', 'Bamboo', 'Monsoon', 'Jade', 'Orchid'],
  swamp: ['Mossy', 'Misty', 'Lantern', 'Cypress', 'Spore', 'Bog', 'Firefly', 'Reed', 'Toadstool', 'Murky'],
  glacier: ['Frost', 'Crystal', 'Icicle', 'Snowdrift', 'Aurora', 'Tundra', 'Hailstone', 'Glacial', 'Shiver', 'Polar'],
  volcano: ['Obsidian', 'Cinder', 'Magma', 'Basalt', 'Ashfall', 'Caldera', 'Brimstone', 'Pyro', 'Inferno', 'Titan'],
};

const REGION_NOUNS: Record<RegionBiome, readonly string[]> = {
  sunny: ['Meadow', 'Brook', 'Glade', 'Hollow', 'Crossing', 'Bluff', 'Ridge', 'Trail', 'Pasture', 'Bend'],
  jungle: ['Ford', 'Basin', 'Gorge', 'Bridge', 'Lagoon', 'Delta', 'Overlook', 'Creek', 'Canyon', 'Pass'],
  swamp: ['Marsh', 'Bayou', 'Fen', 'Hollow', 'Mire', 'Pool', 'Thicket', 'Crossing', 'Shallows', 'Grove'],
  glacier: ['Peak', 'Crevasse', 'Shelf', 'Pass', 'Chasm', 'Ridge', 'Spire', 'Flats', 'Arch', 'Summit'],
  volcano: ['Crater', 'Forge', 'Rift', 'Spire', 'Gate', 'Vault', 'Citadel', 'Throne', 'Core', 'Bastion'],
};

/** Non-zero unsigned 32-bit FNV-1a hash for deterministic per-level seeds. */
export function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) || 1;
}

export function clampCampaignLevel(levelNumber: number): number {
  if (!Number.isFinite(levelNumber)) return 1;
  return Math.max(1, Math.min(CAMPAIGN_LEVEL_COUNT, Math.floor(levelNumber)));
}

export function getContinentById(continentId: string): ContinentDef {
  return CONTINENTS.find((c) => c.id === continentId && !c.comingSoon) ?? CONTINENTS[0];
}

export function getRegionForLevel(levelNumber: number): RegionDef {
  const lv = clampCampaignLevel(levelNumber);
  const idx = Math.min(4, Math.floor((lv - 1) / 20));
  return PANGAEA_REGIONS[idx];
}

export function getWaveCountForLevel(levelNumber: number): number {
  const lv = clampCampaignLevel(levelNumber);
  if (lv <= 5) return 5;
  if (lv <= 15) return 6;
  if (lv <= 30) return 7;
  if (lv <= 55) return 8;
  if (lv <= 80) return 9;
  if (lv <= 99) return 10;
  return 12;
}

export function getBossTierForLevel(levelNumber: number): BossTier {
  const lv = clampCampaignLevel(levelNumber);
  if (lv === 100) return 'finale';
  if (lv % 20 === 0) return 'region';
  if (lv % 10 === 0) return 'mini';
  return 'none';
}

const NON_BOSS_TWISTS: readonly StageTwistId[] = [
  'sky_raid',
  'beetle_march',
  'imp_stampede',
  'amber_rush',
];

export function getTwistForLevel(levelNumber: number, seed: number): StageTwistId {
  const lv = clampCampaignLevel(levelNumber);
  if (getBossTierForLevel(lv) !== 'none') return 'boss_siege';
  if (lv <= 2) return 'none';
  // Curated ~38% twist cadence across non-boss levels, deterministic per level.
  const bucket = (lv * 7 + (seed % 13)) % 8;
  if (bucket >= 3) return 'none';
  const twistIdx = (lv + Math.floor(seed / 17)) % NON_BOSS_TWISTS.length;
  // Delay Sky Raid until level 4+ so new players meet ground basics first.
  const picked = NON_BOSS_TWISTS[twistIdx];
  if (lv === 3 && picked === 'sky_raid') return 'amber_rush';
  return picked;
}

function buildLevelName(
  lv: number,
  mode: CampaignMode,
  region: RegionDef,
  bossTier: BossTier,
  seed: number,
): string {
  if (lv === 1) return mode === 'classic' ? 'Sunny Valley' : 'Clover Valley';
  if (lv === 21) return mode === 'classic' ? 'Jungle River' : 'Twin-Bridge Basin';
  if (lv === 81) return mode === 'classic' ? 'Volcano Crater' : 'Crater Fortress';
  if (lv === 100) return 'Pangaea Finale';
  if (bossTier === 'region') return region.shortName + ' Boss Keep';
  if (bossTier === 'mini') return region.shortName + ' Outpost';

  const adjs = REGION_ADJECTIVES[region.biome];
  const nouns = REGION_NOUNS[region.biome];
  const adj = adjs[(lv * 3 + seed) % adjs.length];
  const noun = nouns[(lv * 5 + Math.floor(seed / 7)) % nouns.length];
  return adj + ' ' + noun;
}

export function getCampaignLevelMeta(
  continentId: string,
  mode: CampaignMode,
  levelNumber: number,
): CampaignLevelMeta {
  const continent = getContinentById(continentId);
  const lv = clampCampaignLevel(levelNumber);
  const region = getRegionForLevel(lv);
  const seed = fnv1a32('campaign:' + continent.id + ':' + mode + ':' + lv);
  const bossTier = getBossTierForLevel(lv);
  const twist = getTwistForLevel(lv, seed);
  const waveCount = getWaveCountForLevel(lv);
  const handcraftedMapId =
    mode === 'classic' ? CLASSIC_ANCHOR_MAPS[lv] : PACK_RUSH_ANCHOR_VALLEYS[lv];

  return {
    continentId: continent.id,
    mode,
    levelNumber: lv,
    name: buildLevelName(lv, mode, region, bossTier, seed),
    regionIndex: region.index,
    regionName: region.name,
    biome: region.biome,
    classicTheme: region.classicTheme,
    twist,
    bossTier,
    waveCount,
    handcraftedMapId,
    seed,
  };
}
