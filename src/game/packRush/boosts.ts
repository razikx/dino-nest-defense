import { DINO_DASH_COOLDOWN } from './constants';
import type { BoostStacks, BossBoostId } from './types';

export const BOSS_BOOST_ORDER: readonly BossBoostId[] = [
  'turbo_spawns',
  'mega_pop',
  'iron_barricades',
  'hyper_dash',
  'super_towers',
  'amber_fever',
];

export interface BossBoostMeta {
  id: BossBoostId;
  icon: string;
  title: string;
  statPill: string;
  borderColor: string;
  lipColor: string;
  pillBg: string;
  pillText: string;
}

export const BOSS_BOOST_META: Record<BossBoostId, BossBoostMeta> = {
  turbo_spawns: {
    id: 'turbo_spawns',
    icon: '⚡',
    title: 'Turbo Spawns',
    statPill: '-18% Spawn Time',
    borderColor: '#22C55E',
    lipColor: '#15803D',
    pillBg: '#DCFCE7',
    pillText: '#14532D',
  },
  mega_pop: {
    id: 'mega_pop',
    icon: '💥',
    title: 'Mega Pop',
    statPill: '+25% Pop Blast',
    borderColor: '#EF4444',
    lipColor: '#991B1B',
    pillBg: '#FEE2E2',
    pillText: '#7F1D1D',
  },
  iron_barricades: {
    id: 'iron_barricades',
    icon: '🛡️',
    title: 'Iron Walls',
    statPill: '+35% Wall HP',
    borderColor: '#64748B',
    lipColor: '#334155',
    pillBg: '#E2E8F0',
    pillText: '#1E293B',
  },
  hyper_dash: {
    id: 'hyper_dash',
    icon: '💨',
    title: 'Hyper Dash',
    statPill: '-1.2s Dash CD',
    borderColor: '#F97316',
    lipColor: '#9A3412',
    pillBg: '#FFEDD5',
    pillText: '#7C2D12',
  },
  super_towers: {
    id: 'super_towers',
    icon: '🏹',
    title: 'Super Towers',
    statPill: '+25% Tower Rate',
    borderColor: '#38BDF8',
    lipColor: '#0369A1',
    pillBg: '#E0F2FE',
    pillText: '#0C4A6E',
  },
  amber_fever: {
    id: 'amber_fever',
    icon: '🔶',
    title: 'Amber Fever',
    statPill: '+30% Bonus Coins',
    borderColor: '#F59E0B',
    lipColor: '#92400E',
    pillBg: '#FEF3C7',
    pillText: '#78350F',
  },
};

export function createEmptyBoostStacks(): BoostStacks {
  return {
    turbo_spawns: 0,
    mega_pop: 0,
    iron_barricades: 0,
    hyper_dash: 0,
    super_towers: 0,
    amber_fever: 0,
  };
}

/** Deterministic Mulberry32 roll returning 3 distinct boosts for a boss-clear wave. */
export function rollBossBoostChoices(waveCleared: number, seed: number): BossBoostId[] {
  let state = ((seed >>> 0) ^ Math.imul(Math.max(1, Math.floor(waveCleared)), 0x9e3779b1)) >>> 0;
  const nextRand = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const pool: BossBoostId[] = BOSS_BOOST_ORDER.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, 3);
}

/** Turbo Spawns: -18% spawn interval per stack, floored at 0.35s for 48-unit pool crispness. */
export function getBoostedSpawnInterval(baseInterval: number, stacks: number): number {
  const s = Math.max(0, Math.floor(stacks));
  if (s === 0) return baseInterval;
  return Math.max(0.35, Number((baseInterval * Math.pow(0.82, s)).toFixed(4)));
}

/** Mega Pop: +25% soldier pop-on-contact burst damage per stack. */
export function getMegaPopMultiplier(stacks: number): number {
  return 1 + 0.25 * Math.max(0, Math.floor(stacks));
}

/** Iron Barricades: +35% max HP per stack. */
export function getBarricadeHpMultiplier(stacks: number): number {
  return 1 + 0.35 * Math.max(0, Math.floor(stacks));
}

/** Hyper Dash: -1.2s cooldown per stack, floored at 1.8s. */
export function getHyperDashCooldown(stacks: number): number {
  const s = Math.max(0, Math.floor(stacks));
  return Math.max(1.8, Number((DINO_DASH_COOLDOWN - 1.2 * s).toFixed(3)));
}

/** Hyper Dash: +35% Dash tail-slam knockback damage per stack. */
export function getHyperDashDamageMultiplier(stacks: number): number {
  return 1 + 0.35 * Math.max(0, Math.floor(stacks));
}

/** Super Towers: +25% attack rate per stack on Watchtowers, Rock-Slingers, and Nest Defenders. */
export function getSuperTowersRateMultiplier(stacks: number): number {
  return 1 + 0.25 * Math.max(0, Math.floor(stacks));
}

/** Amber Fever: +30% bonus Amber on Berry Patch payouts and invader coin drops per stack. */
export function getAmberFeverMultiplier(stacks: number): number {
  return 1 + 0.3 * Math.max(0, Math.floor(stacks));
}
