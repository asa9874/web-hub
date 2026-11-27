export type Direction = 'north' | 'east' | 'south' | 'west';
export type MapRect = { x: number; y: number; width: number; height: number };
export const GAME_CELL_SIZE = { width: 1280, height: 720 } as const;
// Use the same aspect ratio and one uniform world-to-map scale on both axes.
export const MAP_CELL_SIZE = { width: 96, height: 96 * GAME_CELL_SIZE.height / GAME_CELL_SIZE.width } as const;
export const GROUND_DEPTH = 183;
export const START_REGION_ID = 'start-west';
export const NEKOTAMA_REGION_ID = 'nekotama-room';
export const DRAGON_REGION_ID = 'dragon-room';
export const ELISE_REGION_ID = 'elise-room';
export const SWORD_SAINT_REGION_ID = 'sword-saint-room';
// Keep existing physical door spans while compressing diagram height to 16:9.
export const MAP_EXIT_HALF_SIZE = { x: 17, y: 17 * MAP_CELL_SIZE.height / MAP_CELL_SIZE.width } as const;
// A camera view is separate from map size: wide rooms scroll at the usual actor scale.
export const GAME_VIEW = GAME_CELL_SIZE;
export type WorldRegion = {
  id: string; name: string; description: string; grid: MapRect; ground?: boolean; boss?: 'nekotama' | 'dragon-maiden' | 'elise' | 'sword-saint';
  links: Partial<Record<Direction, string>>;
};

export const DIRECTIONS: readonly Direction[] = ['north', 'east', 'south', 'west'];
export const DIRECTION_NAMES: Record<Direction, string> = { north: '북', east: '동', south: '남', west: '서' };
const OPPOSITE: Record<Direction, Direction> = { north: 'south', east: 'west', south: 'north', west: 'east' };

// Both the diagram and in-game level derive their bounds from the same grid counts.
// Omit a direction to keep that side closed. Connections are reciprocal and never inferred by proximity.
export const WORLD_REGIONS: readonly WorldRegion[] = [
  {
    id: START_REGION_ID, name: '도약의 길', description: '', ground: true,
    grid: { x: -2, y: 5, width: 1, height: 1 }, links: { east: 'path-west' },
  },
  {
    id: 'path-west', name: '바람의 길', description: '', ground: true,
    grid: { x: -1, y: 5, width: 1, height: 1 }, links: { west: START_REGION_ID, east: 'target-hall' },
  },
  {
    id: 'target-hall', name: '봉인의 뜰', description: '', ground: true,
    grid: { x: 0, y: 4, width: 2, height: 2 }, links: { west: 'path-west', east: 'shrine' },
  },
  {
    id: 'shrine', name: '신사 앞뜰', description: '달빛이 머무는 신사. 안쪽 길은 네코타마의 방으로 이어진다.', ground: true,
    grid: { x: 2, y: 5, width: 5, height: 1 }, links: { north: 'moonrise', south: DRAGON_REGION_ID, west: 'target-hall', east: NEKOTAMA_REGION_ID },
  },
  {
    id: NEKOTAMA_REGION_ID, name: '네코타마', description: '네코타마가 기다리는 봉인된 신전.', ground: true, boss: 'nekotama',
    grid: { x: 7, y: 4, width: 2, height: 2 }, links: { west: 'shrine' },
  },
  {
    id: DRAGON_REGION_ID, name: '용소녀', description: '', ground: true, boss: 'dragon-maiden',
    grid: { x: 4, y: 6, width: 2, height: 2 }, links: { north: 'shrine', east: ELISE_REGION_ID },
  },
  {
    id: ELISE_REGION_ID, name: '엘리스', description: '', ground: true, boss: 'elise',
    grid: { x: 6, y: 6, width: 2, height: 2 }, links: { west: DRAGON_REGION_ID },
  },
  {
    id: 'moonrise', name: '달오름', description: '안개 낀 산 사이로 높이 이어지는 등반 구역.',
    grid: { x: 4, y: 0, width: 1, height: 5 }, links: { south: 'shrine' },
  },
  {
    id:SWORD_SAINT_REGION_ID,name:'검성',description:'',ground:true,boss:'sword-saint',
    grid:{x:9,y:6,width:2,height:2},links:{},
  },
];

export function regionById(id: string, regions = WORLD_REGIONS) {
  const region = regions.find(region => region.id === id);
  if (!region) throw new Error(`Unknown map region: ${id}`);
  return region;
}

export function regionRect(region: WorldRegion): MapRect {
  return {
    x: region.grid.x * MAP_CELL_SIZE.width, y: region.grid.y * MAP_CELL_SIZE.height,
    width: region.grid.width * MAP_CELL_SIZE.width, height: region.grid.height * MAP_CELL_SIZE.height,
  };
}

export function levelForRegion(id: string, regions = WORLD_REGIONS) {
  const region = regionById(id, regions);
  return {
    id: region.id, name: region.name, ground: Boolean(region.ground), boss: region.boss,
    camera: region.grid.width === region.grid.height ? 'room' as const : 'follow' as const,
    scrollAxis: region.grid.width > region.grid.height ? 'x' as const
      : region.grid.height > region.grid.width ? 'y' as const : undefined,
    width: region.grid.width * GAME_CELL_SIZE.width, height: region.grid.height * GAME_CELL_SIZE.height,
    worldX: region.grid.x * GAME_CELL_SIZE.width, worldY: region.grid.y * GAME_CELL_SIZE.height,
  };
}

export type MapCrossing = {
  from: string; to: string; direction: Direction; entry: { x: number; y: number };
};

/** The same doorway drawn on the map, in gameplay units. Preserve the shared-world lateral coordinate. */
export function mapCrossing(id: string, direction: Direction, position: { x: number; y: number },
  halfSize: { x: number; y: number }, regions = WORLD_REGIONS): MapCrossing | undefined {
  const region = regionById(id, regions), target = region.links[direction];
  if (!target) return;
  const source = levelForRegion(id, regions), destination = levelForRegion(target, regions);
  if (regionById(target, regions).links[OPPOSITE[direction]] !== id) return;
  const atEdge = direction === 'north' ? position.y - halfSize.y <= 1
    : direction === 'south' ? position.y + halfSize.y >= source.height - 1
    : direction === 'east' ? position.x + halfSize.x >= source.width - 1 : position.x - halfSize.x <= 1;
  if (!atEdge) return;
  const vertical = direction === 'north' || direction === 'south';
  const port = regionPort(region, direction, regions);
  const scale = vertical ? GAME_CELL_SIZE.width / MAP_CELL_SIZE.width : GAME_CELL_SIZE.height / MAP_CELL_SIZE.height;
  const lateral = vertical ? position.x : position.y;
  const center = vertical ? port.x * scale - source.worldX : port.y * scale - source.worldY;
  if (Math.abs(lateral - center) + (vertical ? halfSize.x : halfSize.y) >
      (vertical ? MAP_EXIT_HALF_SIZE.x : MAP_EXIT_HALF_SIZE.y) * scale) return;
  const entry = { x: source.worldX + position.x - destination.worldX, y: source.worldY + position.y - destination.worldY };
  const inset = 64;
  // A ground room's southern entrance opens through its soil, not beneath the floor.
  if (direction === 'north') entry.y = destination.height - halfSize.y -
    (destination.ground ? GROUND_DEPTH + 96 : inset);
  if (direction === 'south') entry.y = halfSize.y + inset;
  if (direction === 'east') entry.x = halfSize.x + inset;
  if (direction === 'west') entry.x = destination.width - halfSize.x - inset;
  return { from: id, to: target, direction, entry };
}

export function mapPointForPosition(id: string, position: { x: number; y: number }) {
  const rect = regionRect(regionById(id)), level = levelForRegion(id);
  return {
    x: rect.x + Math.min(level.width, Math.max(0, position.x)) * MAP_CELL_SIZE.width / GAME_CELL_SIZE.width,
    y: rect.y + Math.min(level.height, Math.max(0, position.y)) * MAP_CELL_SIZE.height / GAME_CELL_SIZE.height,
  };
}

export function regionPort(region: WorldRegion, direction: Direction, regions = WORLD_REGIONS) {
  const { x, y, width, height } = regionRect(region);
  const neighbor = regions.find(candidate => candidate.id === region.links[direction]);
  const horizontal = direction === 'north' || direction === 'south';
  const axis = horizontal ? 'x' : 'y', span = horizontal ? 'width' : 'height';
  const start = Math.max(region.grid[axis], neighbor?.grid[axis] ?? region.grid[axis]);
  const end = Math.min(region.grid[axis] + region.grid[span], neighbor ? neighbor.grid[axis] + neighbor.grid[span] : Infinity);
  // Put the doorway in one shared cell, even if the rooms have different/even spans.
  const groundDoor = !horizontal && region.ground && neighbor?.ground;
  const cellSpan = horizontal ? MAP_CELL_SIZE.width : MAP_CELL_SIZE.height;
  const along = groundDoor ? (end - (GROUND_DEPTH + 64) / GAME_CELL_SIZE.height) * cellSpan
    : (start + Math.floor((end - start - 1) / 2) + .5) * cellSpan;
  switch (direction) {
    case 'north': return { x: along, y };
    case 'east': return { x: x + width, y: along };
    case 'south': return { x: along, y: y + height };
    case 'west': return { x, y: along };
  }
}

export function worldBounds(regions = WORLD_REGIONS): MapRect {
  const rectangles = regions.map(regionRect);
  const x = Math.min(...rectangles.map(rect => rect.x)) - 80;
  const y = Math.min(...rectangles.map(rect => rect.y)) - 74;
  return {
    x, y,
    width: Math.max(...rectangles.map(rect => rect.x + rect.width)) + 44 - x,
    height: Math.max(...rectangles.map(rect => rect.y + rect.height)) + 60 - y,
  };
}

export function worldConnections(regions = WORLD_REGIONS) {
  const ids = new Set(regions.map(region => region.id));
  if (ids.size !== regions.length) throw new Error('Duplicate map region ID');
  const connections: { from: string; to: string; path: string }[] = [];
  const seen = new Set<string>();
  for (const region of regions) {
    if (!Object.values(region.grid).every(Number.isInteger) || region.grid.width < 1 || region.grid.height < 1) {
      throw new Error(`Map bounds must use whole grid cells: ${region.id}`);
    }
    for (const other of regions) {
      if (region === other) continue;
      const a = region.grid, b = other.grid;
      if (a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y) {
        throw new Error(`Map regions overlap: ${region.id} / ${other.id}`);
      }
    }
  }
  for (const region of regions) {
    for (const direction of DIRECTIONS) {
      const target = region.links[direction];
      if (!target) continue;
      const neighbor = regionById(target, regions);
      if (target === region.id || neighbor.links[OPPOSITE[direction]] !== region.id) {
        throw new Error(`Map connection must have a reciprocal exit: ${region.id} / ${target}`);
      }
      const aGrid = region.grid, bGrid = neighbor.grid;
      const horizontal = direction === 'north' || direction === 'south';
      const overlap = horizontal
        ? Math.min(aGrid.x + aGrid.width, bGrid.x + bGrid.width) - Math.max(aGrid.x, bGrid.x)
        : Math.min(aGrid.y + aGrid.height, bGrid.y + bGrid.height) - Math.max(aGrid.y, bGrid.y);
      const touching = direction === 'north' ? aGrid.y === bGrid.y + bGrid.height
        : direction === 'south' ? aGrid.y + aGrid.height === bGrid.y
        : direction === 'east' ? aGrid.x + aGrid.width === bGrid.x : aGrid.x === bGrid.x + bGrid.width;
      if (!touching || overlap < 1) throw new Error(`Connected maps must share a cell edge: ${region.id} / ${target}`);
      const key = [region.id, target].sort().join(':');
      if (seen.has(key)) continue;
      seen.add(key);
      const a = regionPort(region, direction, regions), b = regionPort(neighbor, OPPOSITE[direction], regions);
      const path = direction === 'north' || direction === 'south'
        ? `M${a.x},${a.y} V${(a.y + b.y) / 2} H${b.x} V${b.y}`
        : `M${a.x},${a.y} H${(a.x + b.x) / 2} V${b.y} H${b.x}`;
      connections.push({ from: region.id, to: target, path });
    }
  }
  return connections;
}
