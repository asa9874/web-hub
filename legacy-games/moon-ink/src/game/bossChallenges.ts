import { DRAGON_REGION_ID, ELISE_REGION_ID, SWORD_SAINT_REGION_ID } from './maps/world';

// Retain the connected-world implementation while the main game uses boss battles.
export const BOSS_BATTLE_MODE = true;
export const BOSS_CHALLENGES = [
  { id: 'nekotama', name: '네코타마', regionId: 'nekotama-room', art: 'nekotama.png', columns: 4, rows: 3 },
  { id: 'dragon', name: '용소녀', regionId: DRAGON_REGION_ID, art: 'dragon-maiden-idle-v2.png', columns: 1, rows: 1 },
  { id: 'elise', name: '엘리스', regionId: ELISE_REGION_ID, art: 'elise-marionette.png', columns: 1, rows: 1 },
  { id: 'sword-saint', name: '검성', regionId: SWORD_SAINT_REGION_ID, art: 'sword-saint-idle.png', columns: 1, rows: 1 },
] as const;
export type BossChallengeId = typeof BOSS_CHALLENGES[number]['id'];
export const bossChallenge = (id: BossChallengeId) => BOSS_CHALLENGES.find(boss => boss.id === id)!;
