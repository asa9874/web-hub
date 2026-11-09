import dimensions from '../../assets/environment/moon-market/atlas.json';
import pinkRabbitIdle from '../../assets/characters/pink-rabbit-npc/idle-right-v1.json';
import { WORKSHOP_TEXTURES } from './lanternWorkshop.ts';
const files = import.meta.glob('../../assets/environment/moon-market/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const VILLAGE_TEXTURES = [
  ...Object.entries(files).map(([path, url]) => ({ key: `village-${path.split('/').at(-1)!.slice(0,-4)}`, url })),
  ...WORKSHOP_TEXTURES,
];
export const VILLAGE_DIMENSIONS: Record<string, { width: number; height: number; footY?: number; visibleHeight?: number }> = {
  ...dimensions,
  'pink-rabbit-child': {
    width: pinkRabbitIdle.frameWidth, height: pinkRabbitIdle.frameHeight,
    footY: pinkRabbitIdle.anchor.y, visibleHeight: pinkRabbitIdle.visibleHeight,
  },
};
