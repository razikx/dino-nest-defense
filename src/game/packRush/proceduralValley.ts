import { drawRoundRect } from '../canvasPaths';
import type { Vec2 } from '../types';
import { WORLD_H, WORLD_W } from './constants';
import { getEndlessSiegeWave } from './endlessSiege';
import type {
  PackRushBiome,
  PadKind,
  ValleyDef,
  ValleyLane,
  ValleyObstacle,
  ValleyPadDef,
  ValleyPalette,
} from './types';

export const PACK_RUSH_BIOME_ORDER: readonly PackRushBiome[] = [
  'sunny',
  'jungle',
  'volcano',
  'glacier',
  'swamp',
];

export interface PackRushBiomeMeta {
  id: PackRushBiome;
  name: string;
  icon: string;
  palette: ValleyPalette;
  previewTop: string;
  previewBottom: string;
  previewTrail: string;
  previewRock: string;
}

export const PACK_RUSH_BIOME_META: Record<PackRushBiome, PackRushBiomeMeta> = {
  sunny: {
    id: 'sunny',
    name: 'Sunny Meadow',
    icon: '🍀',
    palette: 'clover',
    previewTop: '#4ADE80',
    previewBottom: '#22C55E',
    previewTrail: '#E7C891',
    previewRock: '#78716C',
  },
  jungle: {
    id: 'jungle',
    name: 'Jungle River',
    icon: '🌉',
    palette: 'basin',
    previewTop: '#34D399',
    previewBottom: '#059669',
    previewTrail: '#D6B884',
    previewRock: '#57534E',
  },
  volcano: {
    id: 'volcano',
    name: 'Volcano Crater',
    icon: '🌋',
    palette: 'crater',
    previewTop: '#334155',
    previewBottom: '#1E293B',
    previewTrail: '#64748B',
    previewRock: '#0F172A',
  },
  glacier: {
    id: 'glacier',
    name: 'Ice Age Glacier',
    icon: '❄️',
    palette: 'glacier',
    previewTop: '#DCEBFF',
    previewBottom: '#BFD9FA',
    previewTrail: '#93C5FD',
    previewRock: '#0369A1',
  },
  swamp: {
    id: 'swamp',
    name: 'Misty Swamp',
    icon: '🍄',
    palette: 'swamp',
    previewTop: '#4D7C0F',
    previewBottom: '#3F6212',
    previewTrail: '#A16207',
    previewRock: '#44403C',
  },
};

export interface ProceduralValleyOptions {
  seed: number;
  biome?: PackRushBiome | 'random';
  laneCount?: 2 | 3 | 4 | 'random';
  isDaily?: boolean;
}

const PAD_MIN_X = 110;
const PAD_MAX_X = WORLD_W - 110;
const PAD_MIN_Y = 110;
const PAD_MAX_Y = WORLD_H - 110;

const MIN_PAD_TO_PAD = 98;
const MIN_PAD_TO_NEST = 130;
const MIN_PAD_TO_RALLY = 88;
const MIN_PAD_TO_LANE = 62;
const MIN_OBS_TO_LANE = 78;
const MIN_OBS_TO_PAD = 82;
const MAX_GENERATION_ATTEMPTS = 8;

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Local YYYY-MM-DD key so Daily Valley rolls over at the player's local midnight. */
export function getLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** FNV-1a salted hash distinct from Classic Daily Expedition. */
export function getDailyValleySeed(dateKey = getLocalDateKey()): number {
  const input = `pack-rush-valley:${dateKey}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) || 1;
}

export function createRandomValleySeed(): number {
  return Math.floor(Math.random() * 0x7fffffff) + 1;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pointToSegmentDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function minDistToLanes(x: number, y: number, lanes: ValleyLane[]): number {
  let best = Infinity;
  for (let i = 0; i < lanes.length; i++) {
    const lane = lanes[i];
    let prev = lane.entryPos;
    for (let j = 0; j < lane.waypoints.length; j++) {
      const next = lane.waypoints[j];
      const d = pointToSegmentDist(x, y, prev.x, prev.y, next.x, next.y);
      if (d < best) best = d;
      prev = next;
    }
  }
  return best;
}

function isPadSpotValid(
  x: number,
  y: number,
  existingPads: ValleyPadDef[],
  nestPos: Vec2,
  rallyStonePos: Vec2,
  lanes: ValleyLane[],
  isBarricade: boolean,
): boolean {
  if (x < PAD_MIN_X || x > PAD_MAX_X || y < PAD_MIN_Y || y > PAD_MAX_Y) return false;
  if (Math.hypot(x - nestPos.x, y - nestPos.y) < MIN_PAD_TO_NEST) return false;
  if (Math.hypot(x - rallyStonePos.x, y - rallyStonePos.y) < MIN_PAD_TO_RALLY) return false;

  for (let i = 0; i < existingPads.length; i++) {
    const p = existingPads[i];
    if (p.kind === 'nest') continue;
    if (Math.hypot(x - p.x, y - p.y) < MIN_PAD_TO_PAD) return false;
  }

  if (!isBarricade && minDistToLanes(x, y, lanes) < MIN_PAD_TO_LANE) {
    return false;
  }
  return true;
}

function buildApproachLanes(
  laneCount: 2 | 3 | 4,
  nestPos: Vec2,
  rand: () => number,
): ValleyLane[] {
  const entries: Vec2[] = [];

  if (laneCount === 2) {
    const flanking = rand() < 0.3;
    if (flanking) {
      entries.push({ x: 52, y: Math.round(180 + rand() * 260) });
      entries.push({ x: WORLD_W - 52, y: Math.round(180 + rand() * 260) });
    } else {
      entries.push({ x: Math.round(230 + rand() * 270), y: 52 });
      entries.push({ x: Math.round(900 + rand() * 270), y: 52 });
    }
  } else if (laneCount === 3) {
    const useSideFlanks = rand() < 0.4;
    if (useSideFlanks) {
      entries.push({ x: 52, y: Math.round(190 + rand() * 230) });
      entries.push({ x: Math.round(560 + rand() * 280), y: 52 });
      entries.push({ x: WORLD_W - 52, y: Math.round(190 + rand() * 230) });
    } else {
      entries.push({ x: Math.round(190 + rand() * 170), y: 52 });
      entries.push({ x: Math.round(590 + rand() * 220), y: 52 });
      entries.push({ x: Math.round(1040 + rand() * 170), y: 52 });
    }
  } else {
    // 4 compass passes: N, E, S, W with seeded edge jitter
    entries.push({ x: Math.round(540 + rand() * 320), y: 52 });
    entries.push({ x: WORLD_W - 52, y: Math.round(310 + rand() * 280) });
    entries.push({ x: Math.round(540 + rand() * 320), y: WORLD_H - 52 });
    entries.push({ x: 52, y: Math.round(310 + rand() * 280) });
  }

  return entries.map((entryPos, id) => {
    const dx = nestPos.x - entryPos.x;
    const dy = nestPos.y - entryPos.y;
    const totalDist = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / totalDist;
    const uy = dy / totalDist;
    const px = -uy;
    const py = ux;

    const dangerArrowPos: Vec2 = {
      x: Math.round(entryPos.x + ux * 36),
      y: Math.round(entryPos.y + uy * 36),
    };

    const chokeFrac = 0.44 + rand() * 0.08;
    const lateral = (rand() - 0.5) * 68;
    let chokeX = entryPos.x + dx * chokeFrac + px * lateral;
    let chokeY = entryPos.y + dy * chokeFrac + py * lateral;
    chokeX = clamp(chokeX, 200, WORLD_W - 200);
    chokeY = clamp(chokeY, 170, WORLD_H - 170);

    // Ensure choke stays at least 185px from Nest so Barricades have breathing room.
    const cdx = chokeX - nestPos.x;
    const cdy = chokeY - nestPos.y;
    const cDist = Math.hypot(cdx, cdy);
    if (cDist < 185 && cDist > 1) {
      chokeX = clamp(nestPos.x + (cdx / cDist) * 185, 180, WORLD_W - 180);
      chokeY = clamp(nestPos.y + (cdy / cDist) * 185, 150, WORLD_H - 150);
    }

    const chokePos: Vec2 = { x: Math.round(chokeX), y: Math.round(chokeY) };
    const approachPos: Vec2 = {
      x: Math.round(chokePos.x + (nestPos.x - chokePos.x) * 0.52),
      y: Math.round(chokePos.y + (nestPos.y - chokePos.y) * 0.52),
    };

    return {
      id,
      entryPos,
      dangerArrowPos,
      waypoints: [chokePos, approachPos, { x: nestPos.x, y: nestPos.y }],
    };
  });
}

function assignNestUnlockRings(pads: ValleyPadDef[], nestPos: Vec2): void {
  const nonBarricade: ValleyPadDef[] = [];
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    if (p.kind === 'nest' || p.kind === 'barricade') {
      p.unlockNestLevel = 1;
    } else {
      nonBarricade.push(p);
    }
  }

  nonBarricade.sort((a, b) => dist(a, nestPos) - dist(b, nestPos));

  const ring1Ids = new Set<string>();
  const requiredKinds: PadKind[] = ['cave', 'ptero_tower', 'berry_patch'];
  for (let k = 0; k < requiredKinds.length; k++) {
    const match = nonBarricade.find((p) => p.kind === requiredKinds[k]);
    if (match) ring1Ids.add(match.id);
  }

  const remaining = nonBarricade.filter((p) => !ring1Ids.has(p.id));
  const total = nonBarricade.length;
  const targetRing1 = Math.max(ring1Ids.size, Math.round(total * 0.45));
  const extraRing1 = Math.max(0, Math.min(remaining.length - 2, targetRing1 - ring1Ids.size));
  const afterRing1 = remaining.length - extraRing1;
  const ring3Count = Math.max(1, Math.round(total * 0.2));
  const ring2Count = Math.max(1, afterRing1 - ring3Count);

  for (let i = 0; i < nonBarricade.length; i++) {
    const p = nonBarricade[i];
    if (ring1Ids.has(p.id)) {
      p.unlockNestLevel = 1;
    }
  }
  for (let i = 0; i < remaining.length; i++) {
    if (i < extraRing1) {
      remaining[i].unlockNestLevel = 1;
    } else if (i < extraRing1 + ring2Count) {
      remaining[i].unlockNestLevel = 2;
    } else {
      remaining[i].unlockNestLevel = 3;
    }
  }
}

/** Checks all non-overlap, Nest clearance, and unlock ring invariants for a ValleyDef. */
export function validateValleyGeometry(valley: ValleyDef): boolean {
  const nonNestPads = valley.pads.filter((p) => p.kind !== 'nest');
  if (nonNestPads.length < 8) return false;

  let hasRing1 = false;
  let hasRing2 = false;
  let hasRing3 = false;

  for (let i = 0; i < nonNestPads.length; i++) {
    const a = nonNestPads[i];
    if (a.unlockNestLevel === 1) hasRing1 = true;
    if (a.unlockNestLevel === 2) hasRing2 = true;
    if (a.unlockNestLevel === 3) hasRing3 = true;

    if (a.x < PAD_MIN_X || a.x > PAD_MAX_X || a.y < PAD_MIN_Y || a.y > PAD_MAX_Y) return false;
    if (dist(a, valley.nestPos) < MIN_PAD_TO_NEST) return false;
    if (dist(a, valley.rallyStonePos) < MIN_PAD_TO_RALLY) return false;
    if (a.kind !== 'barricade' && minDistToLanes(a.x, a.y, valley.lanes) < MIN_PAD_TO_LANE) {
      return false;
    }

    for (let j = i + 1; j < nonNestPads.length; j++) {
      if (dist(a, nonNestPads[j]) < MIN_PAD_TO_PAD) return false;
    }
  }

  if (!hasRing1 || !hasRing2 || !hasRing3) return false;

  for (let i = 0; i < valley.obstacles.length; i++) {
    const obs = valley.obstacles[i];
    if (obs.kind !== 'circle' || !obs.r) continue;
    if (minDistToLanes(obs.x, obs.y, valley.lanes) < MIN_OBS_TO_LANE) return false;
    if (dist(obs, valley.nestPos) < MIN_OBS_TO_PAD) return false;
    if (dist(obs, valley.rallyStonePos) < MIN_OBS_TO_PAD) return false;
    for (let j = 0; j < nonNestPads.length; j++) {
      if (dist(obs, nonNestPads[j]) < MIN_OBS_TO_PAD) return false;
    }
  }

  return true;
}

function tryBuildValley(
  seed: number,
  biome: PackRushBiome,
  laneCount: 2 | 3 | 4,
  isDaily: boolean,
  attemptOffset: number,
): ValleyDef | null {
  const rand = mulberry32((seed ^ Math.imul(attemptOffset + 1, 0x9e3779b1)) >>> 0);
  const meta = PACK_RUSH_BIOME_META[biome];

  // 1. Nest & Rally Stone
  const nestPos: Vec2 =
    laneCount === 4
      ? {
          x: Math.round(660 + rand() * 80),
          y: Math.round(435 + rand() * 50),
        }
      : {
          x: Math.round(620 + rand() * 160),
          y: Math.round(520 + rand() * 110),
        };

  let rallyStonePos: Vec2;
  if (laneCount === 4) {
    const diagAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    const ang = diagAngles[Math.floor(rand() * diagAngles.length)] + (rand() - 0.5) * 0.18;
    rallyStonePos = {
      x: Math.round(nestPos.x + Math.cos(ang) * 124),
      y: Math.round(nestPos.y + Math.sin(ang) * 124),
    };
  } else {
    rallyStonePos = {
      x: Math.round(nestPos.x + (rand() - 0.5) * 44),
      y: Math.round(nestPos.y - 134),
    };
  }

  // 2. Approach lanes
  const lanes = buildApproachLanes(laneCount, nestPos, rand);
  const allLaneIds = lanes.map((l) => l.id);

  // 3. Pads: Nest -> Barricades -> Caves -> Outposts
  const pads: ValleyPadDef[] = [
    {
      id: 'pv_nest',
      kind: 'nest',
      x: nestPos.x,
      y: nestPos.y,
      unlockNestLevel: 1,
      laneIds: allLaneIds,
    },
  ];

  // 3a. Barricades (1 per lane at chokePos)
  for (let i = 0; i < lanes.length; i++) {
    const lane = lanes[i];
    const choke = lane.waypoints[0];
    const dx = nestPos.x - lane.entryPos.x;
    const dy = nestPos.y - lane.entryPos.y;
    const laneAngle = Math.atan2(dy, dx);
    const barAngle = laneAngle + Math.PI / 2;

    let placed = false;
    const shifts = [0, -0.07, 0.07, -0.14, 0.14];
    for (let s = 0; s < shifts.length; s++) {
      const candX = Math.round(choke.x + dx * shifts[s]);
      const candY = Math.round(choke.y + dy * shifts[s]);
      if (isPadSpotValid(candX, candY, pads, nestPos, rallyStonePos, lanes, true)) {
        pads.push({
          id: `pv_bar_${i}`,
          kind: 'barricade',
          x: candX,
          y: candY,
          unlockNestLevel: 1,
          laneIds: [lane.id],
          angle: Number(barAngle.toFixed(2)),
        });
        placed = true;
        break;
      }
    }
    if (!placed) return null;
  }

  // 3b. Dino Caves (2-3 for 2 lanes, 3 for 3 lanes, 4 for 4 lanes)
  const targetCaves = laneCount === 2 ? (rand() < 0.45 ? 3 : 2) : laneCount;
  let cavesPlaced = 0;
  for (let i = 0; i < targetCaves; i++) {
    const lane = lanes[i % lanes.length];
    const choke = lane.waypoints[0];
    const approach = lane.waypoints[1];
    const dx = nestPos.x - choke.x;
    const dy = nestPos.y - choke.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;

    let placed = false;
    const sideOrder = i % 2 === 0 ? [1, -1] : [-1, 1];
    for (let tries = 0; tries < 18 && !placed; tries++) {
      const side = sideOrder[tries % 2];
      const lat = 88 + (tries % 5) * 14 + rand() * 14;
      const along = 25 + Math.floor(tries / 2) * 16;
      const baseX = i >= lanes.length ? approach.x : choke.x;
      const baseY = i >= lanes.length ? approach.y : choke.y;
      const cx = Math.round(baseX + ux * along + px * side * lat);
      const cy = Math.round(baseY + uy * along + py * side * lat);
      if (isPadSpotValid(cx, cy, pads, nestPos, rallyStonePos, lanes, false)) {
        pads.push({
          id: `pv_cave_${i}`,
          kind: 'cave',
          x: cx,
          y: cy,
          unlockNestLevel: 1,
          laneIds: [lane.id],
          rallyPos: {
            x: Math.round(choke.x + ux * 42),
            y: Math.round(choke.y + uy * 42),
          },
        });
        cavesPlaced++;
        placed = true;
      }
    }
  }
  if (cavesPlaced < laneCount) return null;

  // 3c. Outpost Pads (Ptero Watchtower, Stego Rock-Slinger, Amber Berry Patch)
  const targetOutposts = laneCount === 2 ? (rand() < 0.5 ? 7 : 6) : laneCount === 3 ? 8 : rand() < 0.5 ? 10 : 9;
  const outpostPlan: PadKind[] = [];
  for (let i = 0; i < targetOutposts; i++) {
    const mod = i % 3;
    outpostPlan.push(mod === 0 ? 'ptero_tower' : mod === 1 ? 'berry_patch' : 'stego_slinger');
  }

  let outpostsPlaced = 0;
  for (let i = 0; i < outpostPlan.length; i++) {
    const kind = outpostPlan[i];
    const lane = lanes[i % lanes.length];
    let placed = false;

    for (let attempt = 0; attempt < 48; attempt++) {
      let cx: number;
      let cy: number;
      if (attempt < 24) {
        // Sample flanking positions near lanes or around Nest courtyard.
        if (kind === 'berry_patch' && attempt < 14) {
          const ang = rand() * Math.PI * 2;
          const r = 150 + rand() * 145;
          cx = Math.round(nestPos.x + Math.cos(ang) * r);
          cy = Math.round(nestPos.y + Math.sin(ang) * r);
        } else {
          const t = 0.25 + rand() * 0.6;
          const anchorX = lane.entryPos.x + (nestPos.x - lane.entryPos.x) * t;
          const anchorY = lane.entryPos.y + (nestPos.y - lane.entryPos.y) * t;
          const dx = nestPos.x - lane.entryPos.x;
          const dy = nestPos.y - lane.entryPos.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          const side = rand() < 0.5 ? 1 : -1;
          const offset = 88 + rand() * 115;
          cx = Math.round(anchorX + (-dy / len) * side * offset);
          cy = Math.round(anchorY + (dx / len) * side * offset);
        }
      } else {
        cx = Math.round(PAD_MIN_X + rand() * (PAD_MAX_X - PAD_MIN_X));
        cy = Math.round(PAD_MIN_Y + rand() * (PAD_MAX_Y - PAD_MIN_Y));
      }

      if (isPadSpotValid(cx, cy, pads, nestPos, rallyStonePos, lanes, false)) {
        // Tag pad with closest lane for Smart Prep-Phase Glow.
        let nearestLaneId = lane.id;
        let nearestLaneDist = Infinity;
        for (let l = 0; l < lanes.length; l++) {
          const dLane = minDistToLanes(cx, cy, [lanes[l]]);
          if (dLane < nearestLaneDist) {
            nearestLaneDist = dLane;
            nearestLaneId = lanes[l].id;
          }
        }
        pads.push({
          id: `pv_out_${i}`,
          kind,
          x: cx,
          y: cy,
          unlockNestLevel: 1,
          laneIds: [nearestLaneId],
        });
        outpostsPlaced++;
        placed = true;
        break;
      }
    }
    if (!placed) break;
  }

  const minOutposts = laneCount === 2 ? 6 : laneCount === 3 ? 8 : 9;
  if (outpostsPlaced < minOutposts) return null;

  assignNestUnlockRings(pads, nestPos);

  // 4. Non-blocking canyon obstacles (5-8 rocks / vents)
  const targetObstacles = 5 + Math.floor(rand() * 4);
  const obstacles: ValleyObstacle[] = [];
  for (let attempt = 0; attempt < 90 && obstacles.length < targetObstacles; attempt++) {
    const r = Math.round(38 + rand() * 18);
    const ox = Math.round(95 + rand() * (WORLD_W - 190));
    const oy = Math.round(95 + rand() * (WORLD_H - 190));

    if (minDistToLanes(ox, oy, lanes) < Math.max(MIN_OBS_TO_LANE, r + 42)) continue;
    if (Math.hypot(ox - nestPos.x, oy - nestPos.y) < Math.max(MIN_OBS_TO_PAD, r + 88)) continue;
    if (Math.hypot(ox - rallyStonePos.x, oy - rallyStonePos.y) < Math.max(MIN_OBS_TO_PAD, r + 52)) continue;

    let clear = true;
    for (let i = 0; i < pads.length; i++) {
      if (Math.hypot(ox - pads[i].x, oy - pads[i].y) < Math.max(MIN_OBS_TO_PAD, r + 48)) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;

    for (let i = 0; i < obstacles.length; i++) {
      const other = obstacles[i];
      if (other.r && Math.hypot(ox - other.x, oy - other.y) < r + other.r + 24) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;

    obstacles.push({
      kind: 'circle',
      x: ox,
      y: oy,
      r,
      visual: biome === 'volcano' && obstacles.length < 3 ? 'vent' : 'rock',
    });
  }

  const wave1 = getEndlessSiegeWave(1, allLaneIds, 'volcano', seed).wave;

  const valley: ValleyDef = {
    id: 'endless_valley',
    name: isDaily ? `Daily ${meta.name}` : `${meta.name} ∞`,
    subtitle: `${laneCount} Passes • Endless Siege`,
    icon: meta.icon,
    palette: meta.palette,
    biome,
    seed,
    isDaily,
    startingAmber: { sunny: 65, volcano: 55 },
    nestPos,
    rallyStonePos,
    obstacles,
    bridges: [],
    lanes,
    pads,
    waves: [wave1],
  };

  return validateValleyGeometry(valley) ? valley : null;
}

function buildSafeFallbackValley(
  seed: number,
  biome: PackRushBiome,
  laneCount: 2 | 3 | 4,
  isDaily: boolean,
): ValleyDef {
  const meta = PACK_RUSH_BIOME_META[biome];
  const nestPos: Vec2 = laneCount === 4 ? { x: 700, y: 460 } : { x: 700, y: 630 };
  const rallyStonePos: Vec2 = laneCount === 4 ? { x: 810, y: 365 } : { x: 700, y: 495 };

  const entries: Vec2[] =
    laneCount === 2
      ? [
          { x: 350, y: 52 },
          { x: 1050, y: 52 },
        ]
      : laneCount === 3
        ? [
            { x: 260, y: 52 },
            { x: 700, y: 52 },
            { x: 1140, y: 52 },
          ]
        : [
            { x: 700, y: 52 },
            { x: 1348, y: 460 },
            { x: 700, y: 848 },
            { x: 52, y: 460 },
          ];

  const lanes: ValleyLane[] = entries.map((entryPos, id) => {
    const dx = nestPos.x - entryPos.x;
    const dy = nestPos.y - entryPos.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const choke = { x: Math.round(entryPos.x + dx * 0.46), y: Math.round(entryPos.y + dy * 0.46) };
    const approach = { x: Math.round(entryPos.x + dx * 0.74), y: Math.round(entryPos.y + dy * 0.74) };
    return {
      id,
      entryPos,
      dangerArrowPos: {
        x: Math.round(entryPos.x + (dx / len) * 36),
        y: Math.round(entryPos.y + (dy / len) * 36),
      },
      waypoints: [choke, approach, { x: nestPos.x, y: nestPos.y }],
    };
  });

  const allLaneIds = lanes.map((l) => l.id);
  const pads: ValleyPadDef[] = [
    { id: 'fb_nest', kind: 'nest', x: nestPos.x, y: nestPos.y, unlockNestLevel: 1, laneIds: allLaneIds },
    ...lanes.map((lane, i) => ({
      id: `fb_bar_${i}`,
      kind: 'barricade' as PadKind,
      x: lane.waypoints[0].x,
      y: lane.waypoints[0].y,
      unlockNestLevel: 1 as const,
      laneIds: [lane.id],
      angle: Number((Math.atan2(nestPos.y - lane.entryPos.y, nestPos.x - lane.entryPos.x) + Math.PI / 2).toFixed(2)),
    })),
    { id: 'fb_cave_0', kind: 'cave', x: 470, y: 470, unlockNestLevel: 1, laneIds: [0], rallyPos: { x: 430, y: 390 } },
    { id: 'fb_cave_1', kind: 'cave', x: 930, y: 470, unlockNestLevel: 1, laneIds: [1], rallyPos: { x: 970, y: 390 } },
    { id: 'fb_ptero_0', kind: 'ptero_tower', x: 260, y: 390, unlockNestLevel: 1, laneIds: [0] },
    { id: 'fb_ptero_1', kind: 'ptero_tower', x: 1140, y: 390, unlockNestLevel: 1, laneIds: [1] },
    { id: 'fb_berry_0', kind: 'berry_patch', x: 520, y: 740, unlockNestLevel: 1, laneIds: [0] },
    { id: 'fb_berry_1', kind: 'berry_patch', x: 880, y: 740, unlockNestLevel: 2, laneIds: [1] },
    { id: 'fb_stego_0', kind: 'stego_slinger', x: 350, y: 630, unlockNestLevel: 2, laneIds: [0] },
    { id: 'fb_stego_1', kind: 'stego_slinger', x: 1050, y: 630, unlockNestLevel: 3, laneIds: [1] },
  ];

  return {
    id: 'endless_valley',
    name: isDaily ? `Daily ${meta.name}` : `${meta.name} ∞`,
    subtitle: `${laneCount} Passes • Endless Siege`,
    icon: meta.icon,
    palette: meta.palette,
    biome,
    seed,
    isDaily,
    startingAmber: { sunny: 65, volcano: 55 },
    nestPos,
    rallyStonePos,
    obstacles: [
      { kind: 'circle', x: 150, y: 170, r: 46, visual: 'rock' },
      { kind: 'circle', x: 1250, y: 170, r: 46, visual: 'rock' },
      { kind: 'circle', x: 150, y: 750, r: 46, visual: 'rock' },
      { kind: 'circle', x: 1250, y: 750, r: 46, visual: 'rock' },
    ],
    bridges: [],
    lanes,
    pads,
    waves: [getEndlessSiegeWave(1, allLaneIds, 'volcano', seed).wave],
  };
}

/** Deterministic procedural 1400×900 Pack Rush valley generator with finite attempts + safe fallback. */
export function generateProceduralValley(opts: ProceduralValleyOptions): ValleyDef {
  const seed = (Math.floor(opts.seed) >>> 0) || 1;
  const isDaily = Boolean(opts.isDaily);
  const pickRand = mulberry32(seed);

  const biome: PackRushBiome =
    opts.biome && opts.biome !== 'random'
      ? opts.biome
      : PACK_RUSH_BIOME_ORDER[Math.floor(pickRand() * PACK_RUSH_BIOME_ORDER.length)];

  const laneChoices: readonly (2 | 3 | 4)[] = [2, 3, 4];
  const laneCount: 2 | 3 | 4 =
    opts.laneCount && opts.laneCount !== 'random'
      ? opts.laneCount
      : laneChoices[Math.floor(pickRand() * laneChoices.length)];

  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt++) {
    const valley = tryBuildValley(seed, biome, laneCount, isDaily, attempt);
    if (valley) return valley;
  }

  return buildSafeFallbackValley(seed, biome, laneCount, isDaily);
}

/** Renders a crisp mini-map preview of a procedural valley using drawRoundRect (Safari 13+ safe). */
export function drawMiniValleyPreview(
  ctx: CanvasRenderingContext2D,
  valley: ValleyDef,
  w: number,
  h: number,
): void {
  const biome: PackRushBiome = valley.biome ?? 'sunny';
  const meta = PACK_RUSH_BIOME_META[biome];
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Rounded backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, meta.previewTop);
  grad.addColorStop(1, meta.previewBottom);
  drawRoundRect(ctx, 0, 0, w, h, 10);
  ctx.fillStyle = grad;
  ctx.fill();

  // Approach lanes
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = meta.previewTrail;
  ctx.lineWidth = Math.max(4, 52 * Math.min(sx, sy));
  for (let i = 0; i < valley.lanes.length; i++) {
    const lane = valley.lanes[i];
    ctx.beginPath();
    ctx.moveTo(lane.entryPos.x * sx, lane.entryPos.y * sy);
    for (let j = 0; j < lane.waypoints.length; j++) {
      ctx.lineTo(lane.waypoints[j].x * sx, lane.waypoints[j].y * sy);
    }
    ctx.stroke();
  }

  // Obstacles
  for (let i = 0; i < valley.obstacles.length; i++) {
    const obs = valley.obstacles[i];
    if (obs.kind !== 'circle' || !obs.r) continue;
    ctx.beginPath();
    ctx.arc(obs.x * sx, obs.y * sy, Math.max(2.5, obs.r * Math.min(sx, sy)), 0, Math.PI * 2);
    ctx.fillStyle = obs.visual === 'vent' ? '#F97316' : meta.previewRock;
    ctx.fill();
  }

  // Pads (Barricades, Caves, Outposts)
  for (let i = 0; i < valley.pads.length; i++) {
    const pad = valley.pads[i];
    if (pad.kind === 'nest') continue;
    const px = pad.x * sx;
    const py = pad.y * sy;
    if (pad.kind === 'barricade') {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(pad.angle ?? 0);
      drawRoundRect(ctx, -5, -2.5, 10, 5, 2);
      ctx.fillStyle = '#92400E';
      ctx.fill();
      ctx.strokeStyle = '#FEF3C7';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(px, py, pad.kind === 'cave' ? 3.8 : 3, 0, Math.PI * 2);
      ctx.fillStyle =
        pad.kind === 'cave'
          ? '#F97316'
          : pad.kind === 'ptero_tower'
            ? '#38BDF8'
            : pad.kind === 'berry_patch'
              ? '#FACC15'
              : '#A855F7';
      ctx.fill();
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Golden Egg Nest
  ctx.beginPath();
  ctx.arc(valley.nestPos.x * sx, valley.nestPos.y * sy, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Pass Danger Arrows
  for (let i = 0; i < valley.lanes.length; i++) {
    const lane = valley.lanes[i];
    const ax = lane.dangerArrowPos.x * sx;
    const ay = lane.dangerArrowPos.y * sy;
    ctx.beginPath();
    ctx.arc(ax, ay, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#EF4444';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Crisp inner border
  drawRoundRect(ctx, 1, 1, w - 2, h - 2, 10);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}
