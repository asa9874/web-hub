export const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
export const angleDelta = (a: number, b: number) =>
  Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** Relative segment / circle test: catches high-speed rounds and player dashes. */
export function sweptHit(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  radius: number,
) {
  const dx = bx - ax,
    dy = by - ay,
    den = dx * dx + dy * dy;
  const t = den ? clamp(-(ax * dx + ay * dy) / den, 0, 1) : 0;
  return (ax + dx * t) ** 2 + (ay + dy * t) ** 2 <= radius * radius;
}
export class Rng {
  constructor(public seed = 9874) {
    if (!seed) this.seed = 1;
  }
  next() {
    let x = this.seed;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.seed = x >>> 0;
    return this.seed / 4294967296;
  }
}
