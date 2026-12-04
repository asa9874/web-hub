import type { RainRoof } from './rainMotion.ts';

export interface VillageLight {
  id: string; x: number; y: number; radius: number; color: number; intensity: number;
  layer: 'buildings' | 'street' | 'bridge'; type: 'window' | 'lantern' | 'sakura';
  castsShadow?: boolean;
}
export interface VillageOccluder {
  id: string; asset: string; mask: string; x: number; y: number; scale: number;
  layer: 'buildings' | 'street' | 'bridge';
}

export const HOUSES = [
  { x: 25, asset: 'house-home' }, { x: 362, asset: 'house-tea' },
  { x: 600, asset: 'house-merchant' }, { x: 949, asset: 'house-home' },
  { x: 1760, asset: 'house-gabled' }, { x: 2026, asset: 'house-home' },
  { x: 2370, asset: 'house-tea' }, { x: 2605, asset: 'house-merchant' },
  { x: 2830, asset: 'house-gabled' },
  { x: 3520, asset: 'house-home' }, { x: 3870, asset: 'house-tea' }, { x: 4110, asset: 'house-merchant' },
] as const;

export const STALLS = [
  { x: 455, asset: 'stall-tea', sign: '찻집' },
  { x: 790, asset: 'stall-food', sign: '꼬치' },
  { x: 1120, asset: 'stall-produce', sign: '꽃 · 채소' },
  { x: 1840, asset: 'stall-food', sign: '꼬치' },
  { x: 2140, asset: 'stall-produce', sign: '꽃 · 채소' },
  { x: 2480, asset: 'stall-tea', sign: '찻집' },
  { x: 2780, asset: 'stall-food', sign: '꼬치' },
  { x: 3660, asset: 'stall-produce', sign: '꽃 · 채소' },
  { x: 4210, asset: 'stall-tea', sign: '찻집' },
] as const;

export const RESIDENTS = [
  { x: 315, asset: 'npc-rabbit', flip: false }, { x: 530, asset: 'npc-rabbit', flip: true },
  { x: 853, asset: 'npc-fox', flip: false }, { x: 1070, asset: 'npc-tanuki', flip: false },
  { x: 1190, asset: 'npc-cat', flip: false }, { x: 1808, asset: 'npc-tanuki', flip: true },
  { x: 1909, asset: 'npc-fox', flip: false }, { x: 2204, asset: 'npc-cat', flip: true },
  { x: 2430, asset: 'npc-tanuki', flip: true }, { x: 2553, asset: 'npc-rabbit', flip: false },
  { x: 2850, asset: 'npc-fox', flip: true }, { x: 3718, asset: 'npc-cat', flip: false },
  { x: 4040, asset: 'npc-rabbit', flip: true }, { x: 4277, asset: 'npc-rabbit', flip: true },
] as const;

export const CANALS = [{ x: 1340, width: 400 }, { x: 3100, width: 400 }] as const;
export const SACRED_SAKURA = { x: 4820, rootY: 324, soilY: 304, width: 560, height: 340, plazaFrom: 4480 } as const;

export const VILLAGE_LAYERS = {
  background: { plane: 1, depth: -20 },
  play: { plane: 0, depth: 10 },
  foreground: { plane: -4, depth: 24 },
} as const;

const workshopX = 5182;
export const LANTERN_WORKSHOP = {
  zoneFrom: 5140,
  rear: { x: workshopX, y: 300 },
  floor: { x: workshopX + 33, y: 304, width: 300 },
  porch: { x: workshopX + 15, y: 307 },
  wall: { x: workshopX + 79, y: 185, width: 208, height: 101, projectionOffsetY: -42 },
  lamp: { x: workshopX + 183, y: 209 },
} as const;

export const VILLAGE_RAIN_ROOFS = [
  { layer: 'background', x: workshopX + 22, y: 148, width: 322 },
  { layer: 'play', x: LANTERN_WORKSHOP.porch.x + 3, y: 178, width: 330 },
] as const satisfies readonly RainRoof[];
// Named character preview: retain the approved v1 native scale and a fixed walking-plane root.
export const NAMED_RESIDENTS = [
  { id: 'pink-rabbit-child', x: 405, asset: 'pink-rabbit-child', flip: false, roam: { radius: 30, idleMin: 1.5, idleMax: 3.2 } },
] as const;
export const BRIDGE_DECK_Y = 63;

// Lighting inputs stay separate; background silhouettes are reserved for future wall/roof occlusion.
export const LIGHTING_PLAN = {
  baseColor: 'PNG with material shading; no baked cast shadows or bloom',
  emission: 'separate *-emission.png masks for windows and lamps',
  occlusion: 'separate *-occlusion.png silhouettes, instantiated in world coordinates',
  dynamicShadowsImplemented: true,
  lighting: 'world-aligned 2px multiply lightmap, seven warm brightness steps, separate emission pass',
  shadows: 'current-frame silhouettes of player and NPCs projected onto the walking plane; no building ray occlusion yet',
} as const;
