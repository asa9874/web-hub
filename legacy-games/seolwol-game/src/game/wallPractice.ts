import type { Surface } from './world.ts';

// Stand under the suspended slab or approach its sides in the air.
export const WALL_PRACTICE = { x: 992, y: 132, width: 62, depth: 89, kind: 'solid', material: 'stone' } as const satisfies Surface;

const SHAFT_WALL = { y: 24, width: 46, depth: 196, kind: 'solid', material: 'stone' } as const;
export const WALL_JUMP_SHAFT = [
  { ...SHAFT_WALL, x: 1170 },
  { ...SHAFT_WALL, x: 1280 },
] as const satisfies readonly Surface[];
