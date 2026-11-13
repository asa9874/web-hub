import type Phaser from 'phaser';
import { monsterAttackPhase, monsterStrikeBounds } from './monsterAttack.ts';
import type { MonsterAttack, MonsterStrike } from './monsterAttack.ts';

const FRAMES = { idle: 0, windup: 1, strike: 2, recovery: 3 };

export function renderMonsterAttack(
  sprite: Phaser.GameObjects.Image, effects: Phaser.GameObjects.Graphics,
  attack: MonsterAttack | null, strike: MonsterStrike, reducedMotion: boolean,
  spirit = false,
): void {
  const phase = monsterAttackPhase(attack, strike);
  if (!spirit) sprite.setFrame(FRAMES[phase]);
  if (!attack) return;
  const { facing, elapsed } = attack;
  sprite.setFlipX(facing < 0);
  if (phase === 'windup') {
    const bounds = monsterStrikeBounds(sprite.x, sprite.y, facing, strike);
    const strength = reducedMotion ? 0.55 : 0.28 + (elapsed / strike.windup) ** 2 * 0.58;
    const edge = facing === 1 ? bounds.x + bounds.width : bounds.x;
    effects.fillStyle(spirit ? 0x60b8ff : 0xd66f77, strength);
    effects.fillRect(bounds.x, sprite.y + 1, bounds.width, 2);
    effects.fillStyle(spirit ? 0xd0f9ff : 0xffb38e, strength);
    effects.fillRect(edge - 1, sprite.y - 2, 2, 5);
  } else if (phase === 'strike' && (spirit || !reducedMotion)) {
    const progress = (elapsed - strike.windup) / strike.active;
    const tip = -0.95 + progress * 1.95;
    const start = tip - 0.75;
    const outer = [], inner = [];
    for (let index = 0; index <= 8; index++) {
      const t = index / 8;
      const angle = start + (tip - start) * t;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const thickness = Math.sin(Math.PI * t) * 5;
      outer.push({ x: sprite.x + facing * strike.reach * cosine, y: sprite.y - 45 + 34 * sine });
      inner.push({ x: sprite.x + facing * (strike.reach - thickness) * cosine,
        y: sprite.y - 45 + (34 - thickness) * sine });
    }
    effects.fillStyle(spirit ? 0xa2ecff : 0xf7ad94, 0.85 - progress * 0.54);
    effects.fillPoints(outer.concat(inner.reverse()), true);
  }
}
