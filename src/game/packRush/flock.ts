import {
  BARRICADE_LEAP_DURATION,
  CELL_SIZE,
  GRID_COLS,
  GRID_ROWS,
  WORLD_H,
  WORLD_MARGIN,
  WORLD_W,
} from './constants';
import type {
  BuildPadState,
  HeroState,
  PackUnit,
  SwarmInvader,
  ValleyDef,
} from './types';

// Zero-allocation spatial hash grid using generation stamps for O(1) per-tick clear.
export class SpatialHashGrid {
  private readonly cells: number[][];
  private readonly stamps: Int32Array;
  private stamp = 1;

  constructor() {
    const total = GRID_COLS * GRID_ROWS;
    this.cells = Array.from({ length: total }, () => []);
    this.stamps = new Int32Array(total);
  }

  clear(): void {
    this.stamp++;
    if (this.stamp > 1_000_000_000) {
      this.stamps.fill(0);
      this.stamp = 1;
    }
  }

  private cellIndex(x: number, y: number): number {
    const cx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / CELL_SIZE)));
    const cy = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / CELL_SIZE)));
    return cy * GRID_COLS + cx;
  }

  insert(id: number, x: number, y: number): void {
    const idx = this.cellIndex(x, y);
    if (this.stamps[idx] !== this.stamp) {
      this.stamps[idx] = this.stamp;
      this.cells[idx].length = 0;
    }
    this.cells[idx].push(id);
  }

  queryNeighbors(x: number, y: number, out: number[]): void {
    out.length = 0;
    const cx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / CELL_SIZE)));
    const cy = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / CELL_SIZE)));
    const minX = Math.max(0, cx - 1);
    const maxX = Math.min(GRID_COLS - 1, cx + 1);
    const minY = Math.max(0, cy - 1);
    const maxY = Math.min(GRID_ROWS - 1, cy + 1);

    for (let gy = minY; gy <= maxY; gy++) {
      const rowOffset = gy * GRID_COLS;
      for (let gx = minX; gx <= maxX; gx++) {
        const idx = rowOffset + gx;
        if (this.stamps[idx] === this.stamp) {
          const bucket = this.cells[idx];
          for (let i = 0; i < bucket.length; i++) {
            out.push(bucket[i]);
          }
        }
      }
    }
  }
}

export function clampToWorld(entity: { x: number; y: number; radius: number }): void {
  const minX = WORLD_MARGIN + entity.radius * 0.5;
  const maxX = WORLD_W - WORLD_MARGIN - entity.radius * 0.5;
  const minY = WORLD_MARGIN + entity.radius * 0.5;
  const maxY = WORLD_H - WORLD_MARGIN - entity.radius * 0.5;
  if (entity.x < minX) entity.x = minX;
  else if (entity.x > maxX) entity.x = maxX;
  if (entity.y < minY) entity.y = minY;
  else if (entity.y > maxY) entity.y = maxY;
}

export function resolveValleyObstacles(
  entity: { x: number; y: number; radius: number },
  valley: ValleyDef,
  flying: boolean,
): void {
  if (flying) {
    clampToWorld(entity);
    return;
  }

  for (let i = 0; i < valley.obstacles.length; i++) {
    const obs = valley.obstacles[i];
    if (obs.kind === 'circle' && obs.r) {
      const dx = entity.x - obs.x;
      const dy = entity.y - obs.y;
      const minDist = obs.r + entity.radius;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDist * minDist) {
        const dist = Math.sqrt(dSq);
        if (dist >= 0.001) {
          const push = minDist - dist;
          entity.x += (dx / dist) * push;
          entity.y += (dy / dist) * push;
        } else {
          entity.y += minDist;
        }
      }
    } else if (obs.kind === 'rect' && obs.w && obs.h) {
      const closestX = Math.max(obs.x, Math.min(entity.x, obs.x + obs.w));
      const closestY = Math.max(obs.y, Math.min(entity.y, obs.y + obs.h));
      const dx = entity.x - closestX;
      const dy = entity.y - closestY;
      const dSq = dx * dx + dy * dy;
      if (dSq < entity.radius * entity.radius) {
        const dist = Math.sqrt(dSq);
        if (dist >= 0.001) {
          const push = entity.radius - dist;
          entity.x += (dx / dist) * push;
          entity.y += (dy / dist) * push;
        } else {
          // Center fell inside river rect: push out along nearest vertical bank.
          const topDist = Math.abs(entity.y - obs.y);
          const botDist = Math.abs(obs.y + obs.h - entity.y);
          entity.y = topDist < botDist ? obs.y - entity.radius : obs.y + obs.h + entity.radius;
        }
      }
    }
  }
  clampToWorld(entity);
}

/** Triggers a visual leap arc when a friendly dino or Hero crosses a built Barricade. */
export function checkFriendlyBarricadeLeap(
  unit: { x: number; y: number; radius: number; leapTimer: number },
  pads: BuildPadState[],
): void {
  if (unit.leapTimer > 0) return;
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad.kind !== 'barricade' || pad.status !== 'BUILT') continue;
    const dx = unit.x - pad.x;
    const dy = unit.y - pad.y;
    const thresh = pad.radius + unit.radius * 0.7;
    if (dx * dx + dy * dy < thresh * thresh) {
      unit.leapTimer = BARRICADE_LEAP_DURATION;
      return;
    }
  }
}

/** Soft O(n) circle separation across ground invaders, pack dinos, and flying bats. */
export function applyFlockSeparation(
  grid: SpatialHashGrid,
  invaders: SwarmInvader[],
  packUnits: PackUnit[],
  hero: HeroState,
  valley: ValleyDef,
): void {
  const scratch: number[] = [];

  // 1. Ground invaders + pack units share ground space.
  // Encode index: [0 .. invaders.length-1] = invaders, [invaders.length ..] = packUnits.
  const invCount = invaders.length;
  grid.clear();
  for (let i = 0; i < invCount; i++) {
    const e = invaders[i];
    if (e.alive && !e.flying) grid.insert(i, e.x, e.y);
  }
  for (let i = 0; i < packUnits.length; i++) {
    const p = packUnits[i];
    if (p.alive) grid.insert(invCount + i, p.x, p.y);
  }

  // Separate ground invaders against nearby ground units.
  for (let i = 0; i < invCount; i++) {
    const a = invaders[i];
    if (!a.alive || a.flying) continue;
    grid.queryNeighbors(a.x, a.y, scratch);
    let pushX = 0;
    let pushY = 0;
    for (let k = 0; k < scratch.length; k++) {
      const idx = scratch[k];
      if (idx === i) continue;
      const b = idx < invCount ? invaders[idx] : packUnits[idx - invCount];
      if (!b || !b.alive) continue;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const minDist = a.radius + b.radius;
      const dSq = dx * dx + dy * dy;
      if (dSq > 0.0001 && dSq < minDist * minDist) {
        const dist = Math.sqrt(dSq);
        const overlap = (minDist - dist) * 0.45;
        pushX += (dx / dist) * overlap;
        pushY += (dy / dist) * overlap;
      } else if (dSq <= 0.0001) {
        pushX += (i % 2 === 0 ? 1 : -1) * 1.5;
      }
    }
    a.x += pushX;
    a.y += pushY;
    resolveValleyObstacles(a, valley, false);
  }

  // Separate pack dinos against nearby ground units.
  for (let i = 0; i < packUnits.length; i++) {
    const a = packUnits[i];
    if (!a.alive) continue;
    grid.queryNeighbors(a.x, a.y, scratch);
    let pushX = 0;
    let pushY = 0;
    for (let k = 0; k < scratch.length; k++) {
      const idx = scratch[k];
      if (idx === invCount + i) continue;
      const b = idx < invCount ? invaders[idx] : packUnits[idx - invCount];
      if (!b || !b.alive) continue;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const minDist = a.radius + b.radius;
      const dSq = dx * dx + dy * dy;
      if (dSq > 0.0001 && dSq < minDist * minDist) {
        const dist = Math.sqrt(dSq);
        const overlap = (minDist - dist) * 0.42;
        pushX += (dx / dist) * overlap;
        pushY += (dy / dist) * overlap;
      }
    }
    a.x += pushX;
    a.y += pushY;
    resolveValleyObstacles(a, valley, false);
  }

  // 2. Flying Ash Bats separate only against other flyers.
  grid.clear();
  for (let i = 0; i < invCount; i++) {
    const e = invaders[i];
    if (e.alive && e.flying) grid.insert(i, e.x, e.y);
  }
  for (let i = 0; i < invCount; i++) {
    const a = invaders[i];
    if (!a.alive || !a.flying) continue;
    grid.queryNeighbors(a.x, a.y, scratch);
    for (let k = 0; k < scratch.length; k++) {
      const idx = scratch[k];
      if (idx === i) continue;
      const b = invaders[idx];
      if (!b || !b.alive) continue;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const minDist = a.radius + b.radius;
      const dSq = dx * dx + dy * dy;
      if (dSq > 0.0001 && dSq < minDist * minDist) {
        const dist = Math.sqrt(dSq);
        const overlap = (minDist - dist) * 0.4;
        a.x += (dx / dist) * overlap;
        a.y += (dy / dist) * overlap;
      }
    }
    clampToWorld(a);
  }

  // Keep Hero clear of valley obstacles too.
  resolveValleyObstacles(hero, valley, false);
}
