import { SPAWN, SURFACES, TRAINING_TARGETS, WORLD_WIDTH } from './world.ts';
import type { Surface } from './world.ts';

export interface GameMap {
  id: 'village' | 'training'; name: string; width: number;
  spawn: { x: number; y: number }; surfaces: readonly Surface[]; targets: readonly number[];
  zones: readonly { from: number; name: string }[];
}

export const TRAINING_MAP: GameMap = {
  id: 'training', name: '달빛의 연무장', width: WORLD_WIDTH, spawn: SPAWN,
  surfaces: SURFACES, targets: TRAINING_TARGETS, zones: [{ from: 0, name: '하현의 뜰' }],
};

export const VILLAGE_MAP: GameMap = {
  id: 'village', name: '달맞이 마을', width: 4640, spawn: { x: 190, y: 304 }, targets: [],
  surfaces: [
    { x: 0, y: 304, width: 1340, depth: 200, kind: 'ground', material: 'stone' },
    { x: 1340, y: 304, width: 400, depth: 14, kind: 'bridge', material: 'wood' },
    { x: 1740, y: 304, width: 1360, depth: 200, kind: 'ground', material: 'stone' },
    { x: 3100, y: 304, width: 400, depth: 14, kind: 'bridge', material: 'wood' },
    { x: 3500, y: 304, width: 1140, depth: 200, kind: 'ground', material: 'stone' },
  ],
  zones: [
    { from: 0, name: '등불 골목' }, { from: 880, name: '노점 거리' },
    { from: 1340, name: '달맞이 큰다리' }, { from: 1740, name: '강변 야시장' },
    { from: 3100, name: '반딧불 다리' }, { from: 3500, name: '달맞이 주택가' },
  ],
};

export function selectedMap(): GameMap {
  return new URLSearchParams(window.location.search).get('map') === 'training' ? TRAINING_MAP : VILLAGE_MAP;
}
