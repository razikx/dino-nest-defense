import type { TowerDef, TowerId, TowerLevel, TowerLevelStats } from '../types';

export const TOWER_ORDER: TowerId[] = ['raptor', 'dilopho', 'ptero', 'ankylo', 'brachio', 'stego'];

export const TOWERS: Record<TowerId, TowerDef> = {
  raptor: {
    id: 'raptor',
    name: 'Raptor Ranger',
    role: 'Fast All-Rounder',
    color: '#FB923C',
    highlightColor: '#FFEDD5',
    outlineColor: '#9A3412',
    accentColor: '#22C55E',
    canTargetAir: true,
    canTargetGround: true,
    armorRule: 'reduced',
    levels: [
      { cost: 50, damage: 12, fireRate: 1.8, range: 150 },
      { cost: 45, damage: 18, fireRate: 2.2, range: 165 },
      { cost: 80, damage: 24, fireRate: 2.6, range: 180 },
    ],
    lv3Perk: 'double_shot',
  },
  dilopho: {
    id: 'dilopho',
    name: 'Dilopho Goo',
    role: 'Slow & Control',
    color: '#FACC15',
    highlightColor: '#FEF9C3',
    outlineColor: '#854D0E',
    accentColor: '#84CC16',
    canTargetAir: false,
    canTargetGround: true,
    armorRule: 'reduced',
    levels: [
      { cost: 70, damage: 8, fireRate: 0.9, range: 140, slowPercent: 0.35, slowDuration: 2.0 },
      { cost: 60, damage: 12, fireRate: 1.0, range: 155, slowPercent: 0.45, slowDuration: 2.5 },
      { cost: 100, damage: 16, fireRate: 1.1, range: 170, slowPercent: 0.5, slowDuration: 3.0 },
    ],
    lv3Perk: 'sticky_puddle',
  },
  ankylo: {
    id: 'ankylo',
    name: 'Ankylo Crusher',
    role: 'Heavy Splash',
    color: '#B45309',
    highlightColor: '#FDE68A',
    outlineColor: '#451A03',
    accentColor: '#F59E0B',
    canTargetAir: false,
    canTargetGround: true,
    armorRule: 'full',
    levels: [
      { cost: 90, damage: 28, fireRate: 0.7, range: 115, splashRadius: 65 },
      { cost: 75, damage: 42, fireRate: 0.8, range: 125, splashRadius: 75 },
      { cost: 120, damage: 60, fireRate: 0.9, range: 135, splashRadius: 85 },
    ],
    lv3Perk: 'dizzy_slam',
  },
  ptero: {
    id: 'ptero',
    name: 'Ptero Sniper',
    role: 'Anti-Air Sniper',
    color: '#38BDF8',
    highlightColor: '#E0F2FE',
    outlineColor: '#0369A1',
    accentColor: '#FDE047',
    canTargetAir: true,
    canTargetGround: true,
    armorRule: 'reduced',
    levels: [
      { cost: 85, damage: 30, fireRate: 0.8, range: 260, airBonus: 0.5 },
      { cost: 70, damage: 48, fireRate: 0.95, range: 295, airBonus: 0.5 },
      { cost: 115, damage: 72, fireRate: 1.1, range: 330, airBonus: 0.75 },
    ],
    lv3Perk: 'feather_pierce',
  },
  stego: {
    id: 'stego',
    name: 'Stego Mortar',
    role: 'Armor-Breaker',
    color: '#7C3AED',
    highlightColor: '#DDD6FE',
    outlineColor: '#3B0764',
    accentColor: '#F472B6',
    canTargetAir: false,
    canTargetGround: true,
    armorRule: 'full',
    levels: [
      { cost: 120, damage: 45, fireRate: 0.45, range: 230, splashRadius: 70 },
      { cost: 100, damage: 70, fireRate: 0.5, range: 250, splashRadius: 80 },
      { cost: 150, damage: 105, fireRate: 0.55, range: 270, splashRadius: 90 },
    ],
    lv3Perk: 'cluster_melon',
  },
  brachio: {
    id: 'brachio',
    name: 'Brachio Sun-Tree',
    role: 'Amber & Aura',
    color: '#059669',
    highlightColor: '#A7F3D0',
    outlineColor: '#064E3B',
    accentColor: '#F59E0B',
    canTargetAir: false,
    canTargetGround: false,
    armorRule: 'reduced',
    levels: [
      { cost: 100, damage: 0, fireRate: 0, range: 130, amberAmount: 20, amberInterval: 10, auraSpeedBonus: 0.1, auraRadius: 130 },
      { cost: 85, damage: 0, fireRate: 0, range: 150, amberAmount: 30, amberInterval: 9, auraSpeedBonus: 0.15, auraRadius: 150 },
      { cost: 130, damage: 0, fireRate: 0, range: 175, amberAmount: 45, amberInterval: 8, auraSpeedBonus: 0.2, auraRadius: 175 },
    ],
    lv3Perk: 'golden_harvest',
  },
};

export const CHEAPEST_TOWER_COST = Math.min(...Object.values(TOWERS).map((t) => t.levels[0].cost));

export function getNextLevelStats(def: TowerDef, level: TowerLevel): TowerLevelStats | null {
  if (level === 1) return def.levels[1];
  if (level === 2) return def.levels[2];
  return null;
}
