/** Continuous collision in relative coordinates. Shared by spell projectiles and fields. */
export const pointSegment = (
  x: number,
  y: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
) => {
  const dx = bx - ax,
    dy = by - ay,
    t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)),
    );
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
export function segmentDistance(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
) {
  const cross = (x: number, y: number, u: number, v: number) => x * v - y * u;
  const den = cross(bx - ax, by - ay, dx - cx, dy - cy);
  if (Math.abs(den) > 1e-10) {
    const t = cross(cx - ax, cy - ay, dx - cx, dy - cy) / den,
      u = cross(cx - ax, cy - ay, bx - ax, by - ay) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return 0;
  }
  return Math.min(
    pointSegment(ax, ay, cx, cy, dx, dy),
    pointSegment(bx, by, cx, cy, dx, dy),
    pointSegment(cx, cy, ax, ay, bx, by),
    pointSegment(dx, dy, ax, ay, bx, by),
  );
}
export function segmentBox(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  let lo = 0,
    hi = 1;
  for (const [a, d, min, max] of [
    [ax, bx - ax, x, x + width],
    [ay, by - ay, y, y + height],
  ]) {
    if (Math.abs(d) < 1e-10) {
      if (a < min || a > max) return false;
    } else {
      const t0 = (min - a) / d,
        t1 = (max - a) / d;
      lo = Math.max(lo, Math.min(t0, t1));
      hi = Math.min(hi, Math.max(t0, t1));
      if (lo > hi) return false;
    }
  }
  return true;
}
/** Rounded rectangle, not an inflated square: corner near misses stay near misses. */
export function sweptBox(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  hw: number,
  hh: number,
  r: number,
) {
  if (segmentBox(ax, ay, bx, by, -hw, -hh, hw * 2, hh * 2)) return true;
  return (
    Math.min(
      segmentDistance(ax, ay, bx, by, -hw, -hh, hw, -hh),
      segmentDistance(ax, ay, bx, by, hw, -hh, hw, hh),
      segmentDistance(ax, ay, bx, by, hw, hh, -hw, hh),
      segmentDistance(ax, ay, bx, by, -hw, hh, -hw, -hh),
    ) <= r
  );
}
export function sweptOrb(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  r: number,
) {
  return pointSegment(0, 0, ax, ay, bx, by) <= r;
}
export function sweptRing(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  radius: number,
  halfWidth: number,
) {
  const near = pointSegment(0, 0, ax, ay, bx, by),
    far = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by));
  return near <= radius + halfWidth && far >= Math.max(0, radius - halfWidth);
}
/** A spear's solid shaft is a capsule centred on its visible bright core. */
export function sweptSpear(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  angle: number,
  length: number,
  r: number,
) {
  const dx = (Math.cos(angle) * length) / 2,
    dy = (Math.sin(angle) * length) / 2;
  return segmentDistance(ax, ay, bx, by, -dx, -dy, dx, dy) <= r;
}
