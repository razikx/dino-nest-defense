import type { HatDef, HatId } from '../types';

export const HAT_ORDER: HatId[] = [
  'party_hat',
  'pixel_shades',
  'viking_helmet',
  'pirate_bandana',
  'golden_crown',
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
};
