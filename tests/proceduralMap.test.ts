import { describe, expect, it } from 'vitest';
import { bakePath } from '../src/game/path';
import {
  BIOME_ORDER,
  generateProceduralMap,
  getDailySeed,
  getLocalDateKey,
  mulberry32,
} from '../src/game/proceduralMap';
import type { Vec2 } from '../src/game/types';

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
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

describe('Procedural Map Generator & PRNG', () => {
  it('mulberry32 is deterministic for identical seeds and distinct for different seeds', () => {
    const a = mulberry32(424242);
    const b = mulberry32(424242);
    const c = mulberry32(999999);

    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    const seqC = Array.from({ length: 10 }, () => c());

    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('formats local date keys as YYYY-MM-DD and produces stable non-zero daily seeds', () => {
    const dateKey = getLocalDateKey(new Date(2026, 11, 23, 14, 30, 0));
    expect(dateKey).toBe('2026-12-23');

    const s1 = getDailySeed('2026-12-23');
    const s2 = getDailySeed('2026-12-23');
    const s3 = getDailySeed('2026-12-24');
    expect(s1).toBe(s2);
    expect(s1).toBeGreaterThan(0);
    expect(s1).not.toBe(s3);
  });

  it('generates identical maps for the same seed and covers all 5 themes', () => {
    const m1 = generateProceduralMap(77777);
    const m2 = generateProceduralMap(77777);
    expect(m1).toEqual(m2);

    const seenThemes = new Set<string>();
    for (let s = 1; s <= 40; s++) {
      seenThemes.add(generateProceduralMap(s * 12345).theme);
    }
    for (const theme of BIOME_ORDER) {
      expect(seenThemes.has(theme)).toBe(true);
    }
  });

  it('satisfies all path, clearance, and build-pad invariants across 30 seeds', () => {
    const seeds = Array.from({ length: 30 }, (_, i) => (i + 1) * 7919 + 101);

    for (const seed of seeds) {
      const map = generateProceduralMap(seed);
      expect(map.id).toBe('endless');
      expect(map.paths.length).toBe(1);
      expect(map.cavePositions.length).toBe(1);

      const baked = bakePath(map.paths[0], 4);
      expect(baked.totalLength).toBeGreaterThanOrEqual(1250);
      expect(baked.totalLength).toBeLessThanOrEqual(2150);

      // Path samples strictly inside HUD-safe bounds
      for (const s of baked.samples) {
        expect(s.x).toBeGreaterThanOrEqual(88);
        expect(s.x).toBeLessThanOrEqual(1180);
        expect(s.y).toBeGreaterThanOrEqual(118);
        expect(s.y).toBeLessThanOrEqual(616);
      }

      // Distinct trail legs (>= 60 samples / ~240px apart along the arc) keep >= 88px clearance
      let minNonAdjClearance = Infinity;
      for (let i = 0; i < baked.samples.length; i += 2) {
        for (let j = i + 60; j < baked.samples.length; j += 2) {
          const d = dist(baked.samples[i], baked.samples[j]);
          if (d < minNonAdjClearance) minNonAdjClearance = d;
        }
      }
      expect(minNonAdjClearance).toBeGreaterThanOrEqual(88);

      // Zero coarse self-intersection
      const coarse: Vec2[] = [];
      for (let i = 0; i < baked.samples.length; i += 6) {
        coarse.push({ x: baked.samples[i].x, y: baked.samples[i].y });
      }
      const last = baked.samples[baked.samples.length - 1];
      coarse.push({ x: last.x, y: last.y });
      let selfIntersects = false;
      for (let i = 0; i < coarse.length - 1 && !selfIntersects; i++) {
        for (let j = i + 2; j < coarse.length - 1; j++) {
          if (segmentsIntersect(coarse[i], coarse[i + 1], coarse[j], coarse[j + 1])) {
            selfIntersects = true;
            break;
          }
        }
      }
      expect(selfIntersects).toBe(false);

      // 10-13 pads + exactly 1 High Ground Pedestal
      expect(map.pads.length).toBeGreaterThanOrEqual(10);
      expect(map.pads.length).toBeLessThanOrEqual(13);
      const hgPads = map.pads.filter((p) => p.highGround === true);
      expect(hgPads.length).toBe(1);

      const cave = map.cavePositions[0];
      const nest = map.nestPos;

      for (let i = 0; i < map.pads.length; i++) {
        const p = map.pads[i];
        expect(p.x).toBeGreaterThanOrEqual(155);
        expect(p.x).toBeLessThanOrEqual(1105);
        expect(p.y).toBeGreaterThanOrEqual(145);
        expect(p.y).toBeLessThanOrEqual(585);
        expect(p.x > 995 && p.y > 530).toBe(false);
        expect(dist(p, cave)).toBeGreaterThanOrEqual(96);
        expect(dist(p, nest)).toBeGreaterThanOrEqual(108);

        let minPathDist = Infinity;
        for (const s of baked.samples) {
          const d = dist(p, s);
          if (d < minPathDist) minPathDist = d;
        }
        expect(minPathDist).toBeGreaterThanOrEqual(56);
        for (let j = i + 1; j < map.pads.length; j++) {
          expect(dist(p, map.pads[j])).toBeGreaterThanOrEqual(98);
        }
      }
    }
  });
it('produces diverse genuine procedural paths instead of the canonical fallback across 50 seeds', () => {
    const canonicalFallback = JSON.stringify([
      { x: 112, y: 210 },
      { x: 365, y: 515 },
      { x: 630, y: 195 },
      { x: 895, y: 515 },
      { x: 1148, y: 295 },
    ]);
    const seeds = Array.from({ length: 50 }, (_, i) => (i + 1) * 7919 + 101);
    const distinct = new Set<string>();
    let fallbackCount = 0;

    for (const seed of seeds) {
      const map = generateProceduralMap(seed);
      const key = JSON.stringify(map.paths[0]);
      if (key === canonicalFallback) fallbackCount++;
      distinct.add(key);

      const baked = bakePath(map.paths[0], 4);
      for (const s of baked.samples) {
        expect(s.x).toBeGreaterThanOrEqual(88);
        expect(s.x).toBeLessThanOrEqual(1180);
        expect(s.y).toBeGreaterThanOrEqual(118);
        expect(s.y).toBeLessThanOrEqual(616);
      }

      const coarse: Vec2[] = [];
      for (let i = 0; i < baked.samples.length; i += 6) {
        coarse.push({ x: baked.samples[i].x, y: baked.samples[i].y });
      }
      coarse.push(baked.samples[baked.samples.length - 1]);
      let selfIntersects = false;
      for (let i = 0; i < coarse.length - 1 && !selfIntersects; i++) {
        for (let j = i + 2; j < coarse.length - 1; j++) {
          if (segmentsIntersect(coarse[i], coarse[i + 1], coarse[j], coarse[j + 1])) {
            selfIntersects = true;
            break;
          }
        }
      }
      expect(selfIntersects).toBe(false);

      expect(map.pads.length).toBeGreaterThanOrEqual(10);
      expect(map.pads.length).toBeLessThanOrEqual(13);
      expect(map.pads.filter((p) => p.highGround === true).length).toBe(1);
    }

    expect(fallbackCount / seeds.length).toBeLessThanOrEqual(0.1);
    expect(distinct.size / seeds.length).toBeGreaterThanOrEqual(0.9);
  });
});
