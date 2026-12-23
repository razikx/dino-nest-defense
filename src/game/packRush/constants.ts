import type { PadKind, PackDinoKind, SwarmInvaderId } from './types';

export const WORLD_W = 1400;
export const WORLD_H = 900;
export const WORLD_MARGIN = 28;
export const FIXED_DT = 1 / 60;

// Spatial hash grid: 30 x 19 = 570 cells across 1400 x 900.
export const CELL_SIZE = 48;
export const GRID_COLS = Math.ceil(WORLD_W / CELL_SIZE);
export const GRID_ROWS = Math.ceil(WORLD_H / CELL_SIZE);

export const COIN_DRAIN_RATE = 12; // coins/sec while standing on an affordable pad
export const PAD_TRIGGER_BUFFER = 22;

export const HERO_BASE_SPEED = 210;
export const HERO_BASE_DMG = 18;
export const HERO_ATTACK_INTERVAL = 0.45;
export const HERO_ATTACK_RANGE = 95;
export const HERO_MAX_HP = 120;
export const HERO_RESPAWN_TIME = 5.0;
export const HERO_DIZZY_TIME = 2.0;
export const HERO_MAGNET_VOLCANO = 110;
export const HERO_MAGNET_SUNNY = 165;

export const DINO_DASH_COOLDOWN = 5.0;
export const DINO_DASH_DURATION = 0.26;
export const DINO_DASH_SPEED = 540;
export const DINO_DASH_SLAM_RADIUS = 95;
export const DINO_DASH_SLAM_DMG = 28;
export const DINO_DASH_KNOCKBACK = 110;

export const RALLY_COOLDOWN = 8.0;
export const RALLY_DURATION = 8.0;
export const RALLY_MAX_UNITS = 6;
export const RALLY_RADIUS = 320;
export const HERO_HOLD_RALLY_TIME = 0.8;

export const PAYDAY_MAGNET_DURATION = 4.0;
export const CAVE_RESPAWN_TIME = 5.0;
export const BARRICADE_LEAP_DURATION = 0.35;

export const MAX_ACTIVE_INVADERS = 88;
export const MAX_ACTIVE_COINS = 160;

export const HERO_TIER_STATS: Record<1 | 2 | 3, { radius: number; dmgMult: number; nestHp: number; defenders: number }> = {
  1: { radius: 24, dmgMult: 1.0, nestHp: 500, defenders: 0 },
  2: { radius: 27, dmgMult: 1.25, nestHp: 900, defenders: 1 },
  3: { radius: 30, dmgMult: 1.5, nestHp: 1400, defenders: 2 },
};

// Costs indexed by target level: [lv1Cost, lv2Cost, lv3Cost]. Nest starts at Lv.1.
export const PAD_COSTS: Record<PadKind, [number, number, number]> = {
  nest: [0, 40, 70],
  cave: [20, 35, 55],
  ptero_tower: [15, 25, 40],
  stego_slinger: [25, 35, 55],
  barricade: [12, 20, 35],
  berry_patch: [15, 25, 40],
};

export const PAD_RADIUS: Record<PadKind, number> = {
  nest: 44,
  cave: 34,
  ptero_tower: 26,
  stego_slinger: 26,
  barricade: 28,
  berry_patch: 26,
};

export const PAD_MAX_HP: Record<PadKind, [number, number, number]> = {
  nest: [500, 900, 1400],
  cave: [240, 340, 460],
  ptero_tower: [140, 200, 280],
  stego_slinger: [160, 230, 320],
  barricade: [220, 450, 700],
  berry_patch: [110, 150, 200],
};

export const BERRY_PAYDAY_BONUS: [number, number, number] = [8, 15, 25];

export const PTERO_STATS: [
  { dmg: number; rate: number; range: number; shots: number; pierce: number },
  { dmg: number; rate: number; range: number; shots: number; pierce: number },
  { dmg: number; rate: number; range: number; shots: number; pierce: number },
] = [
  { dmg: 14, rate: 1.4, range: 220, shots: 1, pierce: 0 },
  { dmg: 14, rate: 1.4, range: 235, shots: 2, pierce: 0 },
  { dmg: 16, rate: 1.5, range: 250, shots: 2, pierce: 2 },
];

export const STEGO_STATS: [
  { dmg: number; rate: number; range: number; splash: number; cluster: boolean },
  { dmg: number; rate: number; range: number; splash: number; cluster: boolean },
  { dmg: number; rate: number; range: number; splash: number; cluster: boolean },
] = [
  { dmg: 35, rate: 0.55, range: 260, splash: 65, cluster: false },
  { dmg: 55, rate: 0.58, range: 275, splash: 80, cluster: false },
  { dmg: 65, rate: 0.62, range: 290, splash: 85, cluster: true },
];

export interface PackDinoTemplate {
  kind: PackDinoKind;
  hp: number;
  damage: number;
  attackRate: number;
  moveSpeed: number;
  radius: number;
  aoeRadius?: number;
}

export const CAVE_SQUADS: Record<1 | 2 | 3, PackDinoTemplate[]> = {
  1: [
    { kind: 'raptor', hp: 55, damage: 12, attackRate: 1.6, moveSpeed: 165, radius: 14 },
    { kind: 'raptor', hp: 55, damage: 12, attackRate: 1.6, moveSpeed: 165, radius: 14 },
    { kind: 'raptor', hp: 55, damage: 12, attackRate: 1.6, moveSpeed: 165, radius: 14 },
    { kind: 'raptor', hp: 55, damage: 12, attackRate: 1.6, moveSpeed: 165, radius: 14 },
  ],
  2: [
    { kind: 'trike', hp: 160, damage: 18, attackRate: 0.9, moveSpeed: 115, radius: 19 },
    { kind: 'trike', hp: 160, damage: 18, attackRate: 0.9, moveSpeed: 115, radius: 19 },
    { kind: 'trike', hp: 160, damage: 18, attackRate: 0.9, moveSpeed: 115, radius: 19 },
    { kind: 'raptor', hp: 65, damage: 14, attackRate: 1.6, moveSpeed: 165, radius: 14 },
    { kind: 'raptor', hp: 65, damage: 14, attackRate: 1.6, moveSpeed: 165, radius: 14 },
  ],
  3: [
    { kind: 'rex', hp: 340, damage: 45, attackRate: 0.75, moveSpeed: 105, radius: 25, aoeRadius: 55 },
    { kind: 'raptor', hp: 80, damage: 16, attackRate: 1.8, moveSpeed: 175, radius: 14 },
    { kind: 'raptor', hp: 80, damage: 16, attackRate: 1.8, moveSpeed: 175, radius: 14 },
    { kind: 'raptor', hp: 80, damage: 16, attackRate: 1.8, moveSpeed: 175, radius: 14 },
    { kind: 'raptor', hp: 80, damage: 16, attackRate: 1.8, moveSpeed: 175, radius: 14 },
  ],
};

export interface SwarmInvaderTemplate {
  id: SwarmInvaderId;
  name: string;
  hp: number;
  speed: number;
  damage: number;
  attackRate: number;
  radius: number;
  flying: boolean;
  armor: boolean;
  boss: boolean;
  coinDrop: number;
}

export const SWARM_INVADERS: Record<SwarmInvaderId, SwarmInvaderTemplate> = {
  tar_blob: {
    id: 'tar_blob',
    name: 'Tar Blob',
    hp: 35,
    speed: 62,
    damage: 9,
    attackRate: 1.0,
    radius: 13,
    flying: false,
    armor: false,
    boss: false,
    coinDrop: 2,
  },
  ember_imp: {
    id: 'ember_imp',
    name: 'Ember Imp',
    hp: 20,
    speed: 115,
    damage: 8,
    attackRate: 1.3,
    radius: 11,
    flying: false,
    armor: false,
    boss: false,
    coinDrop: 2,
  },
  rock_beetle: {
    id: 'rock_beetle',
    name: 'Rock Beetle',
    hp: 110,
    speed: 45,
    damage: 16,
    attackRate: 0.75,
    radius: 17,
    flying: false,
    armor: true,
    boss: false,
    coinDrop: 5,
  },
  ash_bat: {
    id: 'ash_bat',
    name: 'Ash Bat',
    hp: 45,
    speed: 85,
    damage: 11,
    attackRate: 1.1,
    radius: 13,
    flying: true,
    armor: false,
    boss: false,
    coinDrop: 4,
  },
  magma_golem: {
    id: 'magma_golem',
    name: 'Magma Golem',
    hp: 850,
    speed: 32,
    damage: 42,
    attackRate: 0.55,
    radius: 30,
    flying: false,
    armor: true,
    boss: true,
    coinDrop: 30,
  },
};
