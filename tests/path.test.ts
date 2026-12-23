import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/game/data/maps';
import { bakePath, samplePath } from '../src/game/path';

describe('Arc-length spline path baking', () => {
  it('bakes evenly spaced 4px samples along curved paths', () => {
    const baked = bakePath(MAPS.jungle_river.paths[0], 4);
    expect(baked.totalLength).toBeGreaterThan(1000);
    expect(baked.samples.length).toBeGreaterThan(250);

    // Every interior sample pair is spaced ~4px apart for constant-speed marching
    for (let i = 1; i < baked.samples.length - 2; i++) {
      const a = baked.samples[i];
      const b = baked.samples[i + 1];
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      expect(seg).toBeGreaterThan(3.5);
      expect(seg).toBeLessThan(4.15);
    }
  });

  it('clamps out-of-bounds distances cleanly to start and end points', () => {
    const pts = MAPS.volcano_peak.paths[0];
    const baked = bakePath(pts, 4);

    const start = samplePath(baked, -25);
    expect(start.x).toBeCloseTo(pts[0].x, 2);
    expect(start.y).toBeCloseTo(pts[0].y, 2);

    const end = samplePath(baked, baked.totalLength + 999);
    const last = pts[pts.length - 1];
    expect(end.x).toBeCloseTo(last.x, 2);
    expect(end.y).toBeCloseTo(last.y, 2);
  });

  it('merges Tar Pit Canyon twin paths into the exact same nest destination', () => {
    const upper = bakePath(MAPS.tar_pit_canyon.paths[0], 4);
    const lower = bakePath(MAPS.tar_pit_canyon.paths[1], 4);

    const uEnd = samplePath(upper, upper.totalLength);
    const lEnd = samplePath(lower, lower.totalLength);
    expect(uEnd.x).toBeCloseTo(lEnd.x, 2);
    expect(uEnd.y).toBeCloseTo(lEnd.y, 2);
  });
});
