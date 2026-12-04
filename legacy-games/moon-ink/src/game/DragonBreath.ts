import Phaser from 'phaser';
import { DragonBreathVFX } from './vfx/DragonBreathVFX';
import { dragonFlameHits, dragonFlamePuffs } from './vfx/DragonFlameFlow';

export const DRAGON_BREATH_TEXTURE = 'dragon-maiden-breath';
export const DRAGON_HP = 12;
export const BREATH = { range: 620, wind: 700, fire: 1100, recover: 650, rest: 850, grow: 110, fade: 180 } as const;
export type BreathView = {
  phase: 'wind' | 'fire' | 'recover'; age: number; x: number; y: number; direction: number; length: number; ink?: boolean;
};
type Bounds = { left: number; right: number; top: number; bottom: number };

export function breathLength(age: number, maximum: number) {
  return Math.min(maximum, Math.max(0, ...dragonFlamePuffs(age, maximum, false, BREATH.fire)
    .filter(p => p.hot > .25).map(p => p.x + p.radius * .65)));
}

export function breathHits(view: BreathView, body: Bounds) {
  if (view.phase !== 'fire' || view.age < 55 || view.age >= BREATH.fire - 80) return false;
  const local = { left: view.direction > 0 ? body.left - view.x : view.x - body.right,
    right: view.direction > 0 ? body.right - view.x : view.x - body.left,
    top: body.top - view.y, bottom: body.bottom - view.y };
  return dragonFlameHits(dragonFlamePuffs(view.age, view.length, Boolean(view.ink), BREATH.fire), view.length, local);
}

/** Finite attack geometry with procedural GPU fire and a hand-inked Canvas fallback. */
export class DragonBreath {
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly vfx?: DragonBreathVFX;

  constructor(scene: Phaser.Scene, private readonly floor: number, private readonly reducedMotion: boolean) {
    this.ink = scene.add.graphics().setDepth(10);
    if (scene.game.renderer.type === Phaser.WEBGL) this.vfx = new DragonBreathVFX(scene, floor, reducedMotion, BREATH);
  }

  draw(view: BreathView | undefined, now: number) {
    const g = this.ink.clear();
    if (this.vfx) {
      this.vfx.draw(view, now);
      return;
    }
    if (!view) return;
    const { x, y, direction, age } = view;
    g.setPosition(x, y).setScale(direction, 1);
    if (view.phase === 'wind') {
      const charge = Math.min(1, age / BREATH.wind), ground = this.floor - y - 2;
      g.lineStyle(2, 0xb2733d, .3 + charge * .35).lineBetween(0, ground, view.length, ground);
      for (let d = 0; d < view.length; d += 52) {
        g.lineStyle(2, 0xf0bc72, .55).lineBetween(d, ground - 4, Math.min(view.length, d + 22), ground - 4);
      }
      g.lineStyle(2, 0xad6537, charge * .4).lineBetween(view.length - 9, ground - 12, view.length, ground);
      for (let i = 0; i < (this.reducedMotion ? 4 : 9); i++) {
        const phase = (age / 440 + i / 9) % 1, angle = i * 2.4 + phase;
        const radius = (1 - phase) * (38 + i % 3 * 10) + 5;
        g.fillStyle(i % 2 ? 0xe4a45b : 0xffd790, charge * phase)
          .fillCircle(-19 + Math.cos(angle) * radius, -15 + Math.sin(angle) * radius, 2 + phase * 2);
      }
      g.lineStyle(2, 0xd19950, charge * .8).strokeCircle(-19, -15, 5 + Math.sin(age / 45) * 1.5);
      return;
    }
    const puffs = dragonFlamePuffs(view.phase === 'fire' ? age : BREATH.fire + age, view.length, Boolean(view.ink), BREATH.fire);
    // Canvas uses the same moving parcels and hot geometry, without a GPU shader.
    for (const p of puffs.reverse()) for (const [scale, color] of [[1, view.ink ? 0x354454 : 0xc64a17],
      [.72, view.ink ? 0xa6965c : 0xf18c20], [.38, 0xffd16b]]) {
      const points = Array.from({ length: 20 }, (_, i) => {
        const a = i * Math.PI / 10, ripple = 1 + Math.sin(a * 4 + p.born + now / 65) * .12;
        return new Phaser.Math.Vector2(p.x + Math.cos(a) * p.radius * scale * ripple,
          Math.min(this.floor - y, p.y + Math.sin(a) * p.radius * scale * ripple * .8));
      });
      g.fillStyle(color, Math.max(0, 1 - p.life) * .6).fillPoints(points, true);
    }
  }
}
