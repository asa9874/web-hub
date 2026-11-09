import type { Surface } from './world.ts';

// Stand under the suspended slab or approach its sides in the air.
export const WALL_PRACTICE = { x: 992, y: 132, width: 62, depth: 89, kind: 'solid', material: 'stone' } as const satisfies Surface;
