import { levelForRegion } from './world';

// World coordinates remain independent from the preview viewport and camera zoom.
// Future platforms, enemies and props belong in objects; the first layout is empty.
export const CLIMB_MAP = {
  ...levelForRegion('moonrise'),
  objects: [] as readonly never[],
} as const;
