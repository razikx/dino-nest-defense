import type { HatDef, HatId } from '../types';

export const HAT_ORDER: HatId[] = [
  'party_hat',
  'pixel_shades',
  'viking_helmet',
  'pirate_bandana',
  'golden_crown',
  'explorer_pith',
  'jungle_leaf',
  'swamp_frog',
  'glacier_beanie',
  'volcano_visor',
  'pangaea_crown',
];

export const HATS: Record<HatId, HatDef> = {
  party_hat: {
    id: 'party_hat',
    name: 'Party Hat',
    sunnyMapUnlock: 'jungle_river',
    starThreshold: 1,
    unlockHint: 'Sunny Map 1 or 1★',
  },
  pixel_shades: {
    id: 'pixel_shades',
    name: 'Pixel Shades',
    sunnyMapUnlock: 'tar_pit_canyon',
    starThreshold: 3,
    unlockHint: 'Sunny Map 2 or 3★',
  },
  viking_helmet: {
    id: 'viking_helmet',
    name: 'Viking Helmet',
    starThreshold: 5,
    unlockHint: '5★ Volcano',
  },
  pirate_bandana: {
    id: 'pirate_bandana',
    name: 'Pirate Bandana',
    sunnyMapUnlock: 'volcano_peak',
    starThreshold: 7,
    unlockHint: 'Sunny Map 3 or 7★',
  },
  golden_crown: {
    id: 'golden_crown',
    name: 'Golden Crown',
    starThreshold: 9,
    unlockHint: '9★ Master',
  },
  explorer_pith: {
    id: 'explorer_pith',
    name: 'Dino Explorer Helmet',
    campaignMilestoneLevel: 10,
    unlockHint: 'Campaign Lv. 10',
  },
  jungle_leaf: {
    id: 'jungle_leaf',
    name: 'Jungle Leaf Crown',
    campaignMilestoneLevel: 20,
    unlockHint: 'Campaign Lv. 20',
  },
  swamp_frog: {
    id: 'swamp_frog',
    name: 'Swamp Frog Hat',
    campaignMilestoneLevel: 40,
    unlockHint: 'Campaign Lv. 40',
  },
  glacier_beanie: {
    id: 'glacier_beanie',
    name: 'Ice Age Beanie',
    campaignMilestoneLevel: 60,
    unlockHint: 'Campaign Lv. 60',
  },
  volcano_visor: {
    id: 'volcano_visor',
    name: 'Lava Knight Visor',
    campaignMilestoneLevel: 80,
    unlockHint: 'Campaign Lv. 80',
  },
  pangaea_crown: {
    id: 'pangaea_crown',
    name: 'Pangaea Golden Crown',
    campaignMilestoneLevel: 100,
    unlockHint: 'Campaign Lv. 100',
  },
};
