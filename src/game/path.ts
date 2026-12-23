import type { BakedPath, PathSample, Vec2 } from './types';

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

// Centripetal Catmull-Rom (alpha = 0.5) prevents cusps and self-intersections on tight turns.
function catmullRomPoint(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const alpha = 0.5;
  const d01 = Math.max(1e-4, Math.pow(dist(p0, p1), alpha));
  const d12 = Math.max(1e-4, Math.pow(dist(p1, p2), alpha));
  const d23 = Math.max(1e-4, Math.pow(dist(p2, p3), alpha));

  const t0 = 0;
  const t1 = t0 + d01;
  const t2 = t1 + d12;
  const t3 = t2 + d23;

  const u = t1 + t * (t2 - t1);

  const lerp = (a: Vec2, b: Vec2, ta: number, tb: number): Vec2 => {
    const f = (u - ta) / (tb - ta);
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  };

  const a1 = lerp(p0, p1, t0, t1);
  const a2 = lerp(p1, p2, t1, t2);
  const a3 = lerp(p2, p3, t2, t3);
  const b1 = lerp(a1, a2, t0, t2);
  const b2 = lerp(a2, a3, t1, t3);
  return lerp(b1, b2, t1, t2);
}

export function bakePath(controlPoints: Vec2[], stepPx = 4): BakedPath {
  if (controlPoints.length < 2) {
    const pt = controlPoints[0] ?? { x: 0, y: 0 };
    return { samples: [{ x: pt.x, y: pt.y, angle: 0 }], stepPx, totalLength: 0 };
  }

  // Dense micro-sampling to measure true cumulative arc length.
  const dense: Vec2[] = [controlPoints[0]];
  const cumulative: number[] = [0];
  const subSteps = 32;

  for (let i = 0; i < controlPoints.length - 1; i++) {
    const p0 = controlPoints[Math.max(0, i - 1)];
    const p1 = controlPoints[i];
    const p2 = controlPoints[i + 1];
    const p3 = controlPoints[Math.min(controlPoints.length - 1, i + 2)];

    for (let s = 1; s <= subSteps; s++) {
      const pt = catmullRomPoint(p0, p1, p2, p3, s / subSteps);
      const prev = dense[dense.length - 1];
      const segLen = dist(prev, pt);
      if (segLen > 1e-5) {
        dense.push(pt);
        cumulative.push(cumulative[cumulative.length - 1] + segLen);
      }
    }
  }

  const totalLength = cumulative[cumulative.length - 1];
  const samples: PathSample[] = [];
  let cursor = 0;

  const sampleDenseAt = (targetDist: number): Vec2 => {
    while (cursor < cumulative.length - 2 && cumulative[cursor + 1] < targetDist) {
      cursor++;
    }
    const d0 = cumulative[cursor];
    const d1 = cumulative[cursor + 1];
    const span = Math.max(1e-5, d1 - d0);
    const f = Math.max(0, Math.min(1, (targetDist - d0) / span));
    const a = dense[cursor];
    const b = dense[cursor + 1];
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  };

  for (let d = 0; d < totalLength; d += stepPx) {
    const pt = sampleDenseAt(d);
    samples.push({ x: pt.x, y: pt.y, angle: 0 });
  }
  const endPt = dense[dense.length - 1];
  samples.push({ x: endPt.x, y: endPt.y, angle: 0 });

  for (let i = 0; i < samples.length; i++) {
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(samples.length - 1, i + 1)];
    samples[i].angle = Math.atan2(next.y - prev.y, next.x - prev.x);
  }

  return { samples, stepPx, totalLength };
}

export function samplePath(baked: BakedPath, distance: number): PathSample {
  const { samples, stepPx, totalLength } = baked;
  if (samples.length === 0) return { x: 0, y: 0, angle: 0 };
  if (distance <= 0) return { ...samples[0] };
  if (distance >= totalLength) return { ...samples[samples.length - 1] };

  const exactIdx = distance / stepPx;
  const i = Math.min(samples.length - 2, Math.floor(exactIdx));
  const f = Math.max(0, Math.min(1, exactIdx - i));
  const a = samples[i];
  const b = samples[i + 1];

  // Shortest-arc angle interpolation avoids wraparound jumps at +/- PI.
  let da = b.angle - a.angle;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;

  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    angle: a.angle + da * f,
  };
}
