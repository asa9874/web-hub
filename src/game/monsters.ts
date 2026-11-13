import type { MonsterStrike } from './monsterAttack.ts';
import { TEST_BOSS } from './bossEncounter.ts';

export const MONSTERS = {
  foxMiko: {
    maxHealth: TEST_BOSS.health, width: 26, height: 60,
    texture: TEST_BOSS.texture, tint: 0xffffff,
  },
  kohakuClone: {
    maxHealth: 16, width: 26, height: 60, texture: TEST_BOSS.texture, tint: 0xffffff,
  },
  kohakuAdvancedClone: {
    maxHealth: 48, width: 26, height: 60, texture: TEST_BOSS.texture, tint: 0xffffff,
  },
  woodenDummy: {
    maxHealth: 60, contactDamage: 10, width: 26, height: 60,
    texture: 'training-dummy', tint: 0xe4b1c8,
  },
  chopDummy: {
    maxHealth: 60, width: 28, height: 62, texture: 'chop-dummy', tint: 0xffffff,
    attack: {
      windup: 0.22, active: 0.08, recovery: 0.35, damage: 15,
      triggerRange: 72, near: 7, reach: 52, height: 44,
    } satisfies MonsterStrike,
  },
} as const;

export type MonsterKind = keyof typeof MONSTERS;
export type MonsterDefinition = (typeof MONSTERS)[MonsterKind];

export interface MonsterSpawn {
  kind: MonsterKind;
  x: number;
  y: number;
}
