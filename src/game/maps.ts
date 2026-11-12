import { SPAWN, SURFACES, TRAINING_TARGETS, WORLD_WIDTH } from './world.ts';
import type { Surface } from './world.ts';
import type { MonsterSpawn } from './monsters.ts';
import { QUEST_TEST_FLOOR } from './questTestFloor.ts';
import { LANTERN_WORKSHOP } from './villageData.ts';
import { WALL_JUMP_SHAFT, WALL_PRACTICE } from './wallPractice.ts';
import { BOSS_ARENA_SPAWN, BOSS_ARENA_WIDTH, BOSS_TEST_PLATFORM } from './bossEncounter.ts';

export type MapId = 'village' | 'training' | 'plain' | 'boss';

interface MapTransfer {
  destination: MapId;
  arrival: { x: number; y: number; facing: 1 | -1 };
}

export interface MapExit extends MapTransfer { side: 'left' | 'right' }
export interface MapPortal extends MapTransfer { x: number; y: number; label: string }
export type MapConnection = MapExit | MapPortal;

export interface GameMap {
  id: MapId; name: string; width: number;
  spawn: { x: number; y: number }; surfaces: readonly Surface[]; targets: readonly number[];
  monsters?: readonly MonsterSpawn[];
  zones: readonly { from: number; name: string }[];
  exits: readonly MapExit[];
  portal?: MapPortal;
}

export const TRAINING_MAP: GameMap = {
  id: 'training', name: '달빛의 연무장', width: WORLD_WIDTH, spawn: SPAWN,
  surfaces: SURFACES, targets: TRAINING_TARGETS, zones: [{ from: 0, name: '하현의 뜰' }],
  exits: [],
};

const VILLAGE_WIDTH = 5632;
export const VILLAGE_MAP: GameMap = {
  id: 'village', name: '달맞이 마을', width: VILLAGE_WIDTH, spawn: { x: 190, y: 304 }, targets: [],
  surfaces: [
    { x: 0, y: 304, width: 1340, depth: 200, kind: 'ground', material: 'stone' },
    { x: 1340, y: 304, width: 400, depth: 14, kind: 'bridge', material: 'wood' },
    { x: 1740, y: 304, width: 1360, depth: 200, kind: 'ground', material: 'stone' },
    { x: 3100, y: 304, width: 400, depth: 14, kind: 'bridge', material: 'wood' },
    { x: 3500, y: 304, width: VILLAGE_WIDTH - 3500, depth: 200, kind: 'ground', material: 'stone' },
  ],
  zones: [
    { from: 0, name: '등불 골목' }, { from: 880, name: '노점 거리' },
    { from: 1340, name: '달맞이 큰다리' }, { from: 1740, name: '강변 야시장' },
    { from: 3100, name: '반딧불 다리' }, { from: 3500, name: '달맞이 주택가' },
    { from: 4480, name: '수호 벚나무 광장' }, { from: LANTERN_WORKSHOP.zoneFrom, name: '등롱 공방' },
  ],
  exits: [{ side: 'left', destination: 'plain', arrival: { x: 1848, y: 304, facing: -1 } }],
};

export const PLAIN_MAP: GameMap = {
  id: 'plain', name: '테스트 맵', width: 1920, spawn: { x: 1780, y: 304 }, targets: [],
  monsters: [
    { kind: 'woodenDummy', x: 1350, y: 304 },
    { kind: 'chopDummy', x: 1110, y: 304 },
  ],
  surfaces: [
    { x: 0, y: 304, width: 1920, depth: 200, kind: 'ground', material: 'earth' },
    WALL_PRACTICE,
    ...WALL_JUMP_SHAFT,
    QUEST_TEST_FLOOR.step,
    QUEST_TEST_FLOOR.deck,
  ],
  zones: [
    { from: 0, name: '조명 테스트 · 그늘' },
    { from: 75, name: '조명 테스트 · 청옥등' },
    { from: 280, name: '조명 테스트 · 금빛 종이등' },
    { from: 630, name: '조명 테스트 · 그늘' },
    { from: 940, name: '조명 테스트 · 기준광' },
    { from: 970, name: '벽 미끄러짐 테스트' },
    { from: 1030, name: '전투 테스트' },
    { from: 1240, name: '테스트 맵' },
  ],
  exits: [{ side: 'right', destination: 'village', arrival: { x: 72, y: 304, facing: 1 } }],
  portal: { x: 1872, y: 304, label: '보스존', destination: 'boss', arrival: { ...BOSS_ARENA_SPAWN, facing: 1 } },
};

const BOSS_MAP: GameMap = {
  id: 'boss', name: '테스트보스', width: BOSS_ARENA_WIDTH, spawn: BOSS_ARENA_SPAWN, targets: [],
  surfaces: [{ x: 0, y: 304, width: BOSS_ARENA_WIDTH, depth: 200, kind: 'ground', material: 'stone' }, BOSS_TEST_PLATFORM],
  zones: [{ from: 0, name: '달그늘 뜰' }], exits: [],
  portal: { x: 56, y: 304, label: '테스트 맵', destination: 'plain', arrival: { x: 1840, y: 304, facing: -1 } },
};

export const MAPS: Record<MapId, GameMap> = { village: VILLAGE_MAP, training: TRAINING_MAP, plain: PLAIN_MAP, boss: BOSS_MAP };

export function isRainyVillage(): boolean {
  return new URLSearchParams(window.location.search).get('weather') === 'rain';
}

export function selectedMap(): GameMap {
  const id = new URLSearchParams(window.location.search).get('map');
  return id === 'training' || id === 'plain' || id === 'boss' ? MAPS[id] : VILLAGE_MAP;
}
