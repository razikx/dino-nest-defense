import type { GameMode } from '../types';
import {
  DINO_DASH_COOLDOWN,
  DINO_DASH_DURATION,
  DINO_DASH_KNOCKBACK,
  DINO_DASH_SLAM_DMG,
  DINO_DASH_SLAM_RADIUS,
  DINO_DASH_SPEED,
  HERO_ATTACK_INTERVAL,
  HERO_ATTACK_RANGE,
  HERO_BASE_DMG,
  HERO_BASE_SPEED,
  HERO_DIZZY_TIME,
  HERO_MAGNET_SUNNY,
  HERO_MAGNET_VOLCANO,
  HERO_MAX_HP,
  HERO_RESPAWN_TIME,
  HERO_TIER_STATS,
  RALLY_COOLDOWN,
  RALLY_DURATION,
  RALLY_MAX_UNITS,
  RALLY_RADIUS,
} from './constants';
import { checkFriendlyBarricadeLeap, resolveValleyObstacles } from './flock';
import type {
  BuildPadState,
  HeroState,
  PackUnit,
  SwarmInvader,
  ValleyDef,
} from './types';

export function createHero(nestX: number, nestY: number): HeroState {
  return {
    x: nestX,
    y: nestY - 65,
    vx: 0,
    vy: 0,
    facingX: 0,
    facingY: -1,
    radius: HERO_TIER_STATS[1].radius,
    hp: HERO_MAX_HP,
    maxHp: HERO_MAX_HP,
    outOfCombatTimer: 0,
    dizzyTimer: 0,
    respawnTimer: 0,
    attackCooldown: 0,
    attackFlashTimer: 0,
    dashCooldown: 0,
    dashTimer: 0,
    dashDirX: 0,
    dashDirY: -1,
    rallyCooldown: 0,
    rallyRingTimer: 0,
    paydayMagnetTimer: 0,
    leapTimer: 0,
    walkPhase: 0,
    hitFlashTimer: 0,
    tapTarget: null,
    tapRingTimer: 0,
    holdOnHeroTimer: 0,
  };
}

export function getHeroMagnetRadius(hero: HeroState, mode: GameMode): number {
  const base = mode === 'sunny' ? HERO_MAGNET_SUNNY : HERO_MAGNET_VOLCANO;
  return hero.paydayMagnetTimer > 0 ? base * 2 : base;
}

export function triggerDinoDash(
  hero: HeroState,
  moveVecX: number,
  moveVecY: number,
  invaders: SwarmInvader[],
  onHitInvader: (inv: SwarmInvader, dmg: number, knockX: number, knockY: number) => void,
  onDashFx: (x: number, y: number) => void,
  dashCooldown = DINO_DASH_COOLDOWN,
  dashDmgMult = 1,
): boolean {
  if (hero.dashCooldown > 0 || hero.respawnTimer > 0 || hero.dizzyTimer > 0) return false;

  let dx = moveVecX;
  let dy = moveVecY;
  const moveMag = Math.hypot(dx, dy);
  if (moveMag >= 0.1) {
    dx /= moveMag;
    dy /= moveMag;
  } else {
    const faceMag = Math.hypot(hero.facingX, hero.facingY);
    if (faceMag >= 0.1) {
      dx = hero.facingX / faceMag;
      dy = hero.facingY / faceMag;
    } else {
      dx = 0;
      dy = -1;
    }
  }

  hero.dashDirX = dx;
  hero.dashDirY = dy;
  hero.facingX = dx;
  hero.facingY = dy;
  hero.dashTimer = DINO_DASH_DURATION;
  hero.dashCooldown = dashCooldown;
  hero.tapTarget = null;

  onDashFx(hero.x, hero.y);

  // Tail-slam shockwave knocks back and damages nearby critters on launch.
  for (let i = 0; i < invaders.length; i++) {
    const inv = invaders[i];
    if (!inv.alive || inv.flying) continue;
    const ix = inv.x - hero.x;
    const iy = inv.y - hero.y;
    const dist = Math.hypot(ix, iy);
    if (dist <= DINO_DASH_SLAM_RADIUS + inv.radius) {
      const nx = dist >= 1 ? ix / dist : dx;
      const ny = dist >= 1 ? iy / dist : dy;
      onHitInvader(
        inv,
        Math.round(DINO_DASH_SLAM_DMG * dashDmgMult),
        nx * DINO_DASH_KNOCKBACK,
        ny * DINO_DASH_KNOCKBACK,
      );
    }
  }

  return true;
}

export function triggerRallyWhistle(
  hero: HeroState,
  packUnits: PackUnit[],
  onRallyFx: (x: number, y: number, count: number) => void,
): number {
  if (hero.rallyCooldown > 0 || hero.respawnTimer > 0) return 0;

  hero.rallyCooldown = RALLY_COOLDOWN;
  hero.rallyRingTimer = 0.7;

  // Sort alive pack units by distance to Hero and rally up to 6 closest within radius.
  const candidates: { unit: PackUnit; distSq: number }[] = [];
  const maxRSq = RALLY_RADIUS * RALLY_RADIUS;
  for (let i = 0; i < packUnits.length; i++) {
    const u = packUnits[i];
    if (!u.alive) continue;
    const dx = u.x - hero.x;
    const dy = u.y - hero.y;
    const dSq = dx * dx + dy * dy;
    if (dSq <= maxRSq) {
      candidates.push({ unit: u, distSq: dSq });
    }
  }
  candidates.sort((a, b) => a.distSq - b.distSq);

  const count = Math.min(RALLY_MAX_UNITS, candidates.length);
  for (let i = 0; i < count; i++) {
    candidates[i].unit.rallyFollowTimer = RALLY_DURATION;
  }

  onRallyFx(hero.x, hero.y, count);
  return count;
}

export function damageHero(
  hero: HeroState,
  amount: number,
  mode: GameMode,
  nestPos: { x: number; y: number },
): void {
  if (hero.respawnTimer > 0 || hero.dashTimer > 0 || hero.dizzyTimer > 0) return;

  hero.hp -= amount;
  hero.hitFlashTimer = 0.08;
  hero.outOfCombatTimer = 0;

  if (hero.hp <= 0) {
    if (mode === 'sunny') {
      // Kid Mode: silly 2s dizzy-stars hop, never dies.
      hero.hp = hero.maxHp;
      hero.dizzyTimer = HERO_DIZZY_TIME;
      hero.tapTarget = null;
    } else {
      hero.hp = 0;
      hero.respawnTimer = HERO_RESPAWN_TIME;
      hero.tapTarget = null;
      hero.x = nestPos.x;
      hero.y = nestPos.y - 55;
    }
  }
}

export interface HeroStepCallbacks {
  onAutoAttack: (target: SwarmInvader, damage: number) => void;
}

export function updateHero(
  hero: HeroState,
  dt: number,
  nestLevel: 1 | 2 | 3,
  moveVecX: number,
  moveVecY: number,
  valley: ValleyDef,
  pads: BuildPadState[],
  invaders: SwarmInvader[],
  callbacks: HeroStepCallbacks,
): void {
  const tier = HERO_TIER_STATS[nestLevel];
  hero.radius = tier.radius;

  if (hero.dashCooldown > 0) hero.dashCooldown = Math.max(0, hero.dashCooldown - dt);
  if (hero.rallyCooldown > 0) hero.rallyCooldown = Math.max(0, hero.rallyCooldown - dt);
  if (hero.rallyRingTimer > 0) hero.rallyRingTimer = Math.max(0, hero.rallyRingTimer - dt);
  if (hero.paydayMagnetTimer > 0) hero.paydayMagnetTimer = Math.max(0, hero.paydayMagnetTimer - dt);
  if (hero.leapTimer > 0) hero.leapTimer = Math.max(0, hero.leapTimer - dt);
  if (hero.hitFlashTimer > 0) hero.hitFlashTimer = Math.max(0, hero.hitFlashTimer - dt);
  if (hero.attackFlashTimer > 0) hero.attackFlashTimer = Math.max(0, hero.attackFlashTimer - dt);
  if (hero.tapRingTimer > 0) hero.tapRingTimer = Math.max(0, hero.tapRingTimer - dt);
  if (hero.attackCooldown > 0) hero.attackCooldown = Math.max(0, hero.attackCooldown - dt);

  if (hero.respawnTimer > 0) {
    hero.respawnTimer = Math.max(0, hero.respawnTimer - dt);
    hero.vx = 0;
    hero.vy = 0;
    if (hero.respawnTimer === 0) {
      hero.hp = hero.maxHp;
      hero.x = valley.nestPos.x;
      hero.y = valley.nestPos.y - 60;
    }
    return;
  }

  if (hero.dizzyTimer > 0) {
    hero.dizzyTimer = Math.max(0, hero.dizzyTimer - dt);
    hero.vx = 0;
    hero.vy = 0;
    return;
  }

  // Out-of-combat HP regeneration (Volcano Siege)
  hero.outOfCombatTimer += dt;
  if (hero.outOfCombatTimer >= 3.0 && hero.hp < hero.maxHp) {
    hero.hp = Math.min(hero.maxHp, hero.hp + 14 * dt);
  }

  // Movement: Dino Dash > Joystick/Keyboard > Tap-to-Run
  if (hero.dashTimer > 0) {
    hero.dashTimer = Math.max(0, hero.dashTimer - dt);
    hero.vx = hero.dashDirX * DINO_DASH_SPEED;
    hero.vy = hero.dashDirY * DINO_DASH_SPEED;
  } else {
    const inputMag = Math.hypot(moveVecX, moveVecY);
    if (inputMag >= 0.08) {
      hero.tapTarget = null;
      const clamped = Math.min(1, inputMag);
      const nx = moveVecX / inputMag;
      const ny = moveVecY / inputMag;
      hero.vx = nx * HERO_BASE_SPEED * clamped;
      hero.vy = ny * HERO_BASE_SPEED * clamped;
      hero.facingX = nx;
      hero.facingY = ny;
    } else if (hero.tapTarget) {
      const dx = hero.tapTarget.x - hero.x;
      const dy = hero.tapTarget.y - hero.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 10) {
        hero.tapTarget = null;
        hero.vx = 0;
        hero.vy = 0;
      } else {
        const nx = dx / dist;
        const ny = dy / dist;
        hero.vx = nx * HERO_BASE_SPEED;
        hero.vy = ny * HERO_BASE_SPEED;
        hero.facingX = nx;
        hero.facingY = ny;
      }
    } else {
      hero.vx = 0;
      hero.vy = 0;
    }
  }

  hero.x += hero.vx * dt;
  hero.y += hero.vy * dt;

  const speed = Math.hypot(hero.vx, hero.vy);
  if (speed > 10) {
    hero.walkPhase += dt * (speed * 0.06);
  }

  resolveValleyObstacles(hero, valley, false);
  checkFriendlyBarricadeLeap(hero, pads);

  // Auto-attack nearest invader within HERO_ATTACK_RANGE
  if (hero.attackCooldown <= 0) {
    let best: SwarmInvader | null = null;
    let bestDistSq = HERO_ATTACK_RANGE * HERO_ATTACK_RANGE;
    for (let i = 0; i < invaders.length; i++) {
      const inv = invaders[i];
      if (!inv.alive) continue;
      const dx = inv.x - hero.x;
      const dy = inv.y - hero.y;
      const dSq = dx * dx + dy * dy;
      const reach = HERO_ATTACK_RANGE + inv.radius;
      if (dSq <= reach * reach && dSq < bestDistSq + inv.radius * inv.radius) {
        bestDistSq = dSq;
        best = inv;
      }
    }
    if (best) {
      const dmg = Math.round(HERO_BASE_DMG * tier.dmgMult);
      hero.attackCooldown = HERO_ATTACK_INTERVAL;
      hero.attackFlashTimer = 0.14;
      const dx = best.x - hero.x;
      const dy = best.y - hero.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= 1) {
        hero.facingX = dx / dist;
        hero.facingY = dy / dist;
      }
      callbacks.onAutoAttack(best, dmg);
    }
  }
}
