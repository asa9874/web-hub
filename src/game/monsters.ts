export const MONSTERS = {
  woodenDummy: {
    maxHealth: 60, contactDamage: 10, width: 26, height: 60,
    texture: 'training-dummy', tint: 0xe4b1c8,
  },
} as const;

export type MonsterKind = keyof typeof MONSTERS;
export type MonsterDefinition = (typeof MONSTERS)[MonsterKind];

export interface MonsterSpawn {
  kind: MonsterKind;
  x: number;
  y: number;
}
