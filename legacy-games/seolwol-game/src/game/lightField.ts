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

const clamp = (n: number) => Math.max(0, Math.min(1, n));

function smooth(a: number, b: number, n: number): number {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function beamShade(cone: ConeLight, blocker: LightBlocker, x: number, y: number): number {
  if (y <= blocker.top || blocker.top <= cone.y) return 0;
  // The paper shade is a wide source. Its penumbra grows away from the prop.
  const growth = (y - blocker.top) / (blocker.top - cone.y);
  const left = blocker.left + (blocker.left - cone.x) * growth;
  const right = blocker.right + (blocker.right - cone.x) * growth;
  const feather = 2 + growth * 18;
  return smooth(left - feather, left + feather, x) * (1 - smooth(right - feather, right + feather, x))
    * smooth(blocker.top, blocker.top + 10, y);
}

function floorShade(cone: ConeLight, blocker: LightBlocker, x: number, depth: number): number {
  const center = (blocker.left + blocker.right) * 0.5;
  const height = blocker.bottom - blocker.top;
  // Compress the footprint into the thin visible ground plane of the side view.
  const length = height * 0.22 + 4;
  const along = clamp(depth / length);
  const reach = (center - cone.x) / (cone.floor - cone.y) * height * 1.35;
  const lateral = Math.abs(x - (center + reach * (0.18 + along * 0.82)));
  const halfWidth = (blocker.right - blocker.left) * (0.5 + along * 0.12);
  return (1 - smooth(halfWidth * 0.58, halfWidth + 4 + along * 5, lateral))
    * (1 - smooth(0, length, depth));
}

export function sampleLightField(field: LocalLightField, x: number, y: number) {
  const { ambient, fullShadowUntil, baselineFrom, cone, point, blockers } = field;
  const baseline = smooth(fullShadowUntil, baselineFrom, x);
  const dy = y - cone.y;
  const onFloor = y >= cone.floor;
  const spread = Math.abs(x - cone.x) / Math.max(1, Math.min(dy, cone.floor - cone.y));
  const shape = smooth(0, 14, dy)
    * (1 - smooth(cone.slope - cone.softness, cone.slope + cone.softness, spread))
    * (1 - smooth(cone.floor + 1, cone.floor + 24, y));
  let coverage = 0;
  if (shape > 0) {
    for (const blocker of blockers) {
      const shade = onFloor ? floorShade(cone, blocker, x, y - cone.floor) : beamShade(cone, blocker, x, y);
      coverage = Math.max(coverage, shade);
    }
  }
  const beam = shape * (1 - coverage * (onFloor ? 0.58 : 0.76));
  const airBeam = shape * (1 - coverage * 0.28);
  const pool = (1 - smooth(0, 1, Math.hypot(x - point.x, (y - point.y) * 0.94) / point.radius)) ** 1.3;
  const warm = beam * (1 - 0.11 * clamp(dy / (cone.floor - cone.y)));
  const cool = clamp(pool * 1.13);
  const rgb = ambient.map((base, channel) => {
    const neutral = base + (255 - base) * baseline;
    const lit = (cone.color[channel] - base) * warm + (point.color[channel] - base) * cool;
    return Math.round(Math.min(255, neutral + (1 - baseline) * lit));
  });
  return { rgb, beam, airBeam, pool };
}
