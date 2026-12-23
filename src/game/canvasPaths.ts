type CornerRadius = number | readonly number[];

function radiiOf(r: CornerRadius): [number, number, number, number] {
  if (typeof r === 'number') return [r, r, r, r];
  switch (r.length) {
    case 0:
      return [0, 0, 0, 0];
    case 1:
      return [r[0], r[0], r[0], r[0]];
    case 2:
      return [r[0], r[1], r[0], r[1]];
    case 3:
      return [r[0], r[1], r[2], r[1]];
    default:
      return [r[0], r[1], r[2], r[3]];
  }
}

/** roundRect() path for Safari < 15.4; appends to the current path like the native call. */
export function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: CornerRadius = 0,
): void {
  let [tl, tr, br, bl] = radiiOf(radius).map((v) => Math.max(0, v)) as [number, number, number, number];
  // Normalize negative sizes like the native API.
  if (w < 0) {
    x += w;
    w = -w;
    [tl, tr, br, bl] = [tr, tl, bl, br];
  }
  if (h < 0) {
    y += h;
    h = -h;
    [tl, tr, br, bl] = [bl, br, tr, tl];
  }
  const scale = Math.min(1, w / Math.max(1e-6, tl + tr), w / Math.max(1e-6, bl + br), h / Math.max(1e-6, tl + bl), h / Math.max(1e-6, tr + br));
  tl *= scale;
  tr *= scale;
  br *= scale;
  bl *= scale;

  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.arcTo(x + w, y, x + w, y + tr, tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
  ctx.lineTo(x + bl, y + h);
  ctx.arcTo(x, y + h, x, y + h - bl, bl);
  ctx.lineTo(x, y + tl);
  ctx.arcTo(x, y, x + tl, y, tl);
  ctx.closePath();
}
