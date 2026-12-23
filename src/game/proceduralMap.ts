import { drawRoundRect } from './canvasPaths';
import { bakePath } from './path';
import type { BakedPath, BuildPadDef, MapDef, MapTheme, Vec2 } from './types';

export const BIOME_ORDER: readonly MapTheme[] = [
  'jungle',
  'canyon',
  'volcano',
  'ice_age',
  'dino_swamp',
];

export interface BiomeVisualMeta {
  id: MapTheme;
  name: string;
  icon: string;
  chipFill: string;
  chipBorder: string;
  previewBgTop: string;
  previewBgBottom: string;
  previewTrailBorder: string;
  previewTrailFill: string;
}

export const BIOME_META: Record<MapTheme, BiomeVisualMeta> = {
  jungle: {
    id: 'jungle',
    name: 'Jungle River',
    icon: '🌉',
    chipFill: '#DCFCE7',
    chipBorder: '#16A34A',
    previewBgTop: '#4ADE80',
    previewBgBottom: '#16A34A',
    previewTrailBorder: '#B48A5A',
    previewTrailFill: '#E7C891',
  },
  canyon: {
    id: 'canyon',
    name: 'Tar Pit Canyon',
    icon: '🫧',
    chipFill: '#FEF3C7',
    chipBorder: '#D97706',
    previewBgTop: '#F59E0B',
    previewBgBottom: '#B45309',
    previewTrailBorder: '#92400E',
    previewTrailFill: '#E5C185',
  },
  volcano: {
    id: 'volcano',
    name: 'Volcano Peak',
    icon: '🌋',
    chipFill: '#FEE2E2',
    chipBorder: '#DC2626',
    previewBgTop: '#475569',
    previewBgBottom: '#1E293B',
    previewTrailBorder: '#F97316',
    previewTrailFill: '#64748B',
  },
  ice_age: {
    id: 'ice_age',
    name: 'Ice Age Glacier',
    icon: '❄️',
    chipFill: '#E0F2FE',
    chipBorder: '#0284C7',
    previewBgTop: '#DCEBFF',
    previewBgBottom: '#9EC5F8',
    previewTrailBorder: '#0284C7',
    previewTrailFill: '#BAE6FD',
  },
  dino_swamp: {
    id: 'dino_swamp',
    name: 'Misty Dino Swamp',
    icon: '🍄',
    chipFill: '#ECFCCB',
    chipBorder: '#65A30D',
    previewBgTop: '#4D7C0F',
    previewBgBottom: '#2D4A0A',
    previewTrailBorder: '#713F12',
    previewTrailFill: '#B45309',
  },
};

const SAFE_PATH_MIN_X = 88;
const SAFE_PATH_MAX_X = 1180;
const SAFE_PATH_MIN_Y = 118;
const SAFE_PATH_MAX_Y = 616;

const MIN_NON_ADJACENT_CLEARANCE = 88;
// 60 samples x 4px = ~240px arc: compares distinct trail legs, not points across the same bend.
const NON_ADJACENT_INDEX_GAP = 60;
const MIN_PATH_LENGTH = 1250;
const MAX_PATH_LENGTH = 2150;

const MIN_PAD_PATH_DIST = 56;
const MIN_PAD_SPACING = 98;
const MIN_PAD_CAVE_DIST = 96;
const MIN_PAD_NEST_DIST = 108;

/** Deterministic 32-bit Mulberry32 PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function randRange(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

export function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)];
}

/** Local calendar date key YYYY-MM-DD (never UTC ISO slice). */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Deterministic non-zero 32-bit FNV-1a seed for a YYYY-MM-DD local date. */
export function getDailySeed(dateKey: string = getLocalDateKey()): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) || 1;
}

export function createRandomSeed(): number {
  return Math.floor(Math.random() * 999999999) + 1;
}

function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function segmentsIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const cross = (p: Vec2, q: Vec2, r: Vec2) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = cross(a, b, c);
  const d2 = cross(a, b, d);
  const d3 = cross(c, d, a);
  const d4 = cross(c, d, b);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

function isValidBakedPath(baked: BakedPath): boolean {
  if (baked.totalLength < MIN_PATH_LENGTH || baked.totalLength > MAX_PATH_LENGTH) {
    return false;
  }

  const samples = baked.samples;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (
      s.x < SAFE_PATH_MIN_X ||
      s.x > SAFE_PATH_MAX_X ||
      s.y < SAFE_PATH_MIN_Y ||
      s.y > SAFE_PATH_MAX_Y
    ) {
      return false;
    }
  }

  const minClearSq = MIN_NON_ADJACENT_CLEARANCE * MIN_NON_ADJACENT_CLEARANCE;
  for (let i = 0; i < samples.length; i += 2) {
    const a = samples[i];
    for (let j = i + NON_ADJACENT_INDEX_GAP; j < samples.length; j += 2) {
      const b = samples[j];
      if (distSq(a.x, a.y, b.x, b.y) < minClearSq) {
        return false;
      }
    }
  }

  // Coarse polyline self-intersection check
  const coarse: Vec2[] = [];
  for (let i = 0; i < samples.length; i += 6) {
    coarse.push({ x: samples[i].x, y: samples[i].y });
  }
  const last = samples[samples.length - 1];
  coarse.push({ x: last.x, y: last.y });
  for (let i = 0; i < coarse.length - 1; i++) {
    for (let j = i + 2; j < coarse.length - 1; j++) {
      if (segmentsIntersect(coarse[i], coarse[i + 1], coarse[j], coarse[j + 1])) {
        return false;
      }
    }
  }

  return true;
}

function buildCandidateControlPoints(rng: () => number): Vec2[] {
  const numCols = randInt(rng, 5, 6);
  const startX = 112;
  const endX = 1148;
  const stepX = (endX - startX) / (numCols - 1);

  const startHigh = rng() < 0.5;
  const caveY = startHigh ? randRange(rng, 195, 290) : randRange(rng, 395, 505);
  const pts: Vec2[] = [{ x: startX, y: Math.round(caveY) }];

  for (let c = 1; c < numCols - 1; c++) {
    const baseX = startX + c * stepX;
    const x = Math.round(baseX + randRange(rng, -20, 20));
    const isUpper = (c % 2 === 1) !== startHigh;
    const y = Math.round(isUpper ? randRange(rng, 158, 240) : randRange(rng, 475, 558));

    pts.push({ x, y });
  }

  const lastIsUpper = ((numCols - 2) % 2 === 1) !== startHigh;
  const nestY = lastIsUpper ? randRange(rng, 325, 455) : randRange(rng, 200, 325);
  pts.push({ x: endX, y: Math.round(nestY) });
  return pts;
}

function buildCanonicalFallbackPath(): Vec2[] {
  return [
    { x: 112, y: 210 },
    { x: 365, y: 515 },
    { x: 630, y: 195 },
    { x: 895, y: 515 },
    { x: 1148, y: 295 },
  ];
}

function isPadInsideSafeZone(x: number, y: number): boolean {
  if (x < 155 || x > 1105 || y < 145 || y > 585) return false;
  // Keep clear of bottom-right Active Power buttons
  if (x > 995 && y > 530) return false;
  return true;
}

function evaluatePadCandidate(
  x: number,
  y: number,
  baked: BakedPath,
  cave: Vec2,
  nest: Vec2,
): { valid: boolean; coverage: number } {
  if (!isPadInsideSafeZone(x, y)) return { valid: false, coverage: 0 };
  if (distSq(x, y, cave.x, cave.y) < MIN_PAD_CAVE_DIST * MIN_PAD_CAVE_DIST) {
    return { valid: false, coverage: 0 };
  }
  if (distSq(x, y, nest.x, nest.y) < MIN_PAD_NEST_DIST * MIN_PAD_NEST_DIST) {
    return { valid: false, coverage: 0 };
  }

  const minPathSq = MIN_PAD_PATH_DIST * MIN_PAD_PATH_DIST;
  const rangeSq = 165 * 165;
  let coverage = 0;

  for (let i = 0; i < baked.samples.length; i++) {
    const s = baked.samples[i];
    const d2 = distSq(x, y, s.x, s.y);
    if (d2 < minPathSq) return { valid: false, coverage: 0 };
    if (d2 <= rangeSq) coverage++;
  }

  return { valid: true, coverage };
}

function generatePads(rng: () => number, baked: BakedPath, cave: Vec2, nest: Vec2): BuildPadDef[] {
  const candidates: Array<{ x: number; y: number; coverage: number; tie: number }> = [];
  const offsets = [72, -72, 98, -98];

  // Normal-offset candidates along bends and pockets
  for (let i = 6; i < baked.samples.length - 6; i += 17) {
    const s = baked.samples[i];
    const nx = -Math.sin(s.angle);
    const ny = Math.cos(s.angle);
    for (const off of offsets) {
      const cx = Math.round(s.x + nx * off);
      const cy = Math.round(s.y + ny * off);
      const res = evaluatePadCandidate(cx, cy, baked, cave, nest);
      if (res.valid) {
        candidates.push({ x: cx, y: cy, coverage: res.coverage, tie: rng() });
      }
    }
  }

  // Coarse jittered grid across safe playfield
  for (let gx = 175; gx <= 1085; gx += 105) {
    for (let gy = 158; gy <= 568; gy += 105) {
      const cx = Math.round(gx + randRange(rng, -18, 18));
      const cy = Math.round(gy + randRange(rng, -18, 18));
      const res = evaluatePadCandidate(cx, cy, baked, cave, nest);
      if (res.valid) {
        candidates.push({ x: cx, y: cy, coverage: res.coverage, tie: rng() });
      }
    }
  }

  candidates.sort((a, b) => (b.coverage !== a.coverage ? b.coverage - a.coverage : b.tie - a.tie));

  const targetCount = randInt(rng, 10, 13);
  const minSpaceSq = MIN_PAD_SPACING * MIN_PAD_SPACING;
  const accepted: Array<{ x: number; y: number; coverage: number }> = [];

  const tryAccept = (cand: { x: number; y: number; coverage: number }) => {
    for (const p of accepted) {
      if (distSq(cand.x, cand.y, p.x, p.y) < minSpaceSq) return;
    }
    accepted.push(cand);
  };

  for (const c of candidates) {
    if (accepted.length >= targetCount) break;
    tryAccept(c);
  }

  // Fine deterministic sweep guarantee so we always reach at least 10 pads
  if (accepted.length < 10) {
    for (let gx = 165; gx <= 1095 && accepted.length < 10; gx += 46) {
      for (let gy = 152; gy <= 576 && accepted.length < 10; gy += 46) {
        const res = evaluatePadCandidate(gx, gy, baked, cave, nest);
        if (res.valid) {
          tryAccept({ x: gx, y: gy, coverage: res.coverage });
        }
      }
    }
  }

  // Pick 1 mid-map High Ground Pedestal (+25% range) with highest path coverage
  let hgIndex = 0;
  let bestMidCov = -1;
  for (let i = 0; i < accepted.length; i++) {
    const p = accepted[i];
    if (p.x >= 360 && p.x <= 920 && p.coverage > bestMidCov) {
      bestMidCov = p.coverage;
      hgIndex = i;
    }
  }
  if (bestMidCov < 0) {
    let bestAny = -1;
    for (let i = 0; i < accepted.length; i++) {
      if (accepted[i].coverage > bestAny) {
        bestAny = accepted[i].coverage;
        hgIndex = i;
      }
    }
  }

  return accepted.map((p, idx) => ({
    id: `ep${idx + 1}`,
    x: p.x,
    y: p.y,
    highGround: idx === hgIndex ? true : undefined,
  }));
}

export function generateProceduralMap(seed: number, themeOverride?: MapTheme): MapDef {
  const normalizedSeed = (seed >>> 0) || 1;
  const rng = mulberry32(normalizedSeed);
  const theme = themeOverride ?? pick(rng, BIOME_ORDER);

  let controlPoints: Vec2[] | null = null;
  let baked: BakedPath | null = null;

  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = buildCandidateControlPoints(rng);
    const candidateBaked = bakePath(candidate, 4);
    if (isValidBakedPath(candidateBaked)) {
      controlPoints = candidate;
      baked = candidateBaked;
      break;
    }
  }

  if (!controlPoints || !baked) {
    controlPoints = buildCanonicalFallbackPath();
    baked = bakePath(controlPoints, 4);
  }

  const cavePos = controlPoints[0];
  const nestPos = controlPoints[controlPoints.length - 1];
  const pads = generatePads(rng, baked, cavePos, nestPos);
  const meta = BIOME_META[theme];

  return {
    id: 'endless',
    name: `${meta.name} Expedition`,
    subtitle: `Endless • Seed #${normalizedSeed}`,
    theme,
    startingAmber: { sunny: 225, volcano: 180 },
    cavePositions: [{ x: cavePos.x, y: cavePos.y }],
    nestPos: { x: nestPos.x, y: nestPos.y },
    paths: [controlPoints],
    pads,
    waves: [],
  };
}

/** Renders a live scaled mini-map preview of a procedural MapDef (zero ctx.roundRect). */
export function drawMiniMapPreview(
  ctx: CanvasRenderingContext2D,
  mapDef: MapDef,
  w: number,
  h: number,
): void {
  const meta = BIOME_META[mapDef.theme];
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Rounded clip frame
  ctx.beginPath();
  drawRoundRect(ctx, 0, 0, w, h, 12);
  ctx.clip();

  // Biome gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, meta.previewBgTop);
  bg.addColorStop(1, meta.previewBgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const sx = w / 1280;
  const sy = h / 720;

  // Baked trail stroke
  for (const pts of mapDef.paths) {
    const bp = bakePath(pts, 8);
    if (bp.samples.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(bp.samples[0].x * sx, bp.samples[0].y * sy);
    for (let i = 1; i < bp.samples.length; i += 2) {
      ctx.lineTo(bp.samples[i].x * sx, bp.samples[i].y * sy);
    }
    const last = bp.samples[bp.samples.length - 1];
    ctx.lineTo(last.x * sx, last.y * sy);

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(5, 52 * sy);
    ctx.strokeStyle = meta.previewTrailBorder;
    ctx.stroke();

    ctx.lineWidth = Math.max(3.5, 42 * sy);
    ctx.strokeStyle = meta.previewTrailFill;
    ctx.stroke();
  }

  // Stone build pads + golden High Ground pedestal
  for (const pad of mapDef.pads) {
    const px = pad.x * sx;
    const py = pad.y * sy;
    if (pad.highGround) {
      ctx.beginPath();
      ctx.arc(px, py, Math.max(4, 28 * sy), 0, Math.PI * 2);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#92400E';
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2.4, 18 * sy), 0, Math.PI * 2);
      ctx.fillStyle = '#CBD5E1';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#475569';
      ctx.stroke();
    }
  }

  // Cave entrance (left)
  for (const cave of mapDef.cavePositions) {
    ctx.beginPath();
    ctx.arc(cave.x * sx, cave.y * sy, Math.max(4, 30 * sy), 0, Math.PI * 2);
    ctx.fillStyle = '#1C1917';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#F97316';
    ctx.stroke();
  }

  // Egg Nest (right)
  ctx.beginPath();
  ctx.arc(mapDef.nestPos.x * sx, mapDef.nestPos.y * sy, Math.max(4.5, 34 * sy), 0, Math.PI * 2);
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#92400E';
  ctx.stroke();

  ctx.restore();
}
