type RGB = readonly [number, number, number];

export interface ConeLight {
  x: number; y: number; slope: number; softness: number; floor: number; color: RGB;
}

export interface PointLight {
  x: number; y: number; radius: number; color: RGB;
}

export interface LightBlocker {
  left: number; right: number; top: number; bottom: number;
}

export interface LocalLightField {
  ambient: RGB;
  fullShadowUntil: number;
  baselineFrom: number;
  cone: ConeLight;
  point: PointLight;
  blockers: readonly LightBlocker[];
}

const EMITTER_SAMPLES = [-6, -3, 0, 3, 6];
const clamp = (n: number) => Math.max(0, Math.min(1, n));

function smooth(a: number, b: number, n: number): number {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function rayBlocked(sourceX: number, sourceY: number, x: number, y: number, blocker: LightBlocker): boolean {
  if (y <= blocker.top || blocker.bottom <= sourceY) return false;
  const slope = (x - sourceX) / (y - sourceY);
  const nearX = sourceX + (Math.max(sourceY, blocker.top) - sourceY) * slope;
  const farX = sourceX + (Math.min(y, blocker.bottom) - sourceY) * slope;
  return Math.min(nearX, farX) < blocker.right && Math.max(nearX, farX) > blocker.left;
}

export function sampleLightField(field: LocalLightField, x: number, y: number) {
  const { ambient, fullShadowUntil, baselineFrom, cone, point, blockers } = field;
  const baseline = smooth(fullShadowUntil, baselineFrom, x);
  const dy = y - cone.y;
  const spread = Math.abs(x - cone.x) / Math.max(1, dy);
  const shape = smooth(0, 14, dy)
    * (1 - smooth(cone.slope - cone.softness, cone.slope + cone.softness, spread))
    * (1 - smooth(cone.floor + 1, cone.floor + 38, y));
  let visibility = 1;
  if (shape > 0 && blockers.some(blocker => blocker.top < y)) {
    visibility = EMITTER_SAMPLES.filter(offset => !blockers.some(blocker =>
      rayBlocked(cone.x + offset, cone.y, x, y, blocker))).length / EMITTER_SAMPLES.length;
  }
  const beam = shape * visibility;
  const pool = (1 - smooth(0, 1, Math.hypot(x - point.x, (y - point.y) * 0.94) / point.radius)) ** 1.3;
  const warm = beam * (1 - 0.11 * clamp(dy / (cone.floor - cone.y)));
  const cool = clamp(pool * 1.13);
  const rgb = ambient.map((base, channel) => {
    const neutral = base + (255 - base) * baseline;
    const lit = (cone.color[channel] - base) * warm + (point.color[channel] - base) * cool;
    return Math.round(Math.min(255, neutral + (1 - baseline) * lit));
  });
  return { rgb, beam, pool };
}
