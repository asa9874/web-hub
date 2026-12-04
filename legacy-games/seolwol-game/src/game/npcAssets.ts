import idleUrl from '../../assets/characters/pink-rabbit-npc/idle-v1/idle-right-sheet.png?url';
import idle from '../../assets/characters/pink-rabbit-npc/idle-v1/idle-right.json';
import walkUrl from '../../assets/characters/pink-rabbit-npc/walk-v2/walk-right-sheet.png?url';
import walk from '../../assets/characters/pink-rabbit-npc/walk-v2/walk-right.json';

export const MOMO_IDLE = { key: 'village-pink-rabbit-child', url: idleUrl, data: idle };
export const MOMO_WALK = { key: 'village-momo-walk', url: walkUrl, data: walk };
export const MOMO_ANIMATIONS = { idle: MOMO_IDLE, walk: MOMO_WALK };
export type MomoClip = keyof typeof MOMO_ANIMATIONS;
