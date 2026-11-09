export interface Surface {
  x: number;
  y: number;
  width: number;
  depth: number;
  kind: 'ground' | 'platform' | 'bridge' | 'solid';
  material?: 'stone' | 'wood' | 'earth';
}

export const WORLD_WIDTH = 3520;
export const SPAWN = { x: 190, y: 304 };
export const SURFACES: readonly Surface[] = [
  { x: 0, y: 304, width: 940, depth: 200, kind: 'ground' },
  { x: 1030, y: 304, width: 1050, depth: 200, kind: 'ground' },
  { x: 2170, y: 304, width: 1350, depth: 200, kind: 'ground' },
  { x: 360, y: 254, width: 130, depth: 16, kind: 'platform' },
  { x: 535, y: 205, width: 140, depth: 18, kind: 'platform' },
  { x: 1140, y: 250, width: 125, depth: 16, kind: 'platform' },
  { x: 1310, y: 200, width: 145, depth: 18, kind: 'platform' },
  { x: 1520, y: 250, width: 120, depth: 16, kind: 'platform' },
  { x: 2320, y: 254, width: 125, depth: 16, kind: 'platform' },
  { x: 2490, y: 205, width: 145, depth: 18, kind: 'platform' },
];

export const TRAINING_TARGETS = [810, 1760, 2860];

export function surfaceAtFeet(surfaces: readonly Surface[], x: number, y: number): Surface | undefined {
  return surfaces.find(surface => Math.abs(surface.y - y) < 0.5 && x + 10 > surface.x && x - 10 < surface.x + surface.width);
}

export function groundBelow(x: number, y: number, surfaces: readonly Surface[] = SURFACES): number {
  let result = 500;
  for (const surface of surfaces) {
    if (x >= surface.x && x <= surface.x + surface.width && surface.y >= y - 1) {
      result = Math.min(result, surface.y);
    }
  }
  return result;
}
