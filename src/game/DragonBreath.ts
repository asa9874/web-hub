import Phaser from 'phaser';

export const DRAGON_BREATH_TEXTURE = 'dragon-maiden-breath';
export const DRAGON_HP = 12;
export const BREATH = { range: 620, wind: 700, fire: 1100, recover: 650, rest: 850, grow: 110, fade: 180 } as const;
export type BreathView = {
  phase: 'wind' | 'fire' | 'recover'; age: number; x: number; y: number; direction: number; length: number; ink?: boolean;
};
type Bounds = { left: number; right: number; top: number; bottom: number };

export function breathLength(age: number, maximum: number) {
  const grow = 1 - (1 - Phaser.Math.Clamp(age / BREATH.grow, 0, 1)) ** 3;
  const fade = Phaser.Math.Clamp((BREATH.fire - age) / BREATH.fade, 0, 1);
  return maximum * grow * fade;
}

function halfWidth(t: number) {
  // Wide flame body, rounded tip. The damage envelope stays inside its ink contour.
  return (10 + 35 * Math.sin(Math.min(1, t / .8) * Math.PI / 2)) *
    (t > .8 ? Math.sqrt(Math.max(0, 1 - ((t - .8) / .2) ** 2)) : 1);
}

export function breathHits(view: BreathView, body: Bounds) {
  if (view.phase !== 'fire' || view.age < 55 || view.age >= BREATH.fire - 80) return false;
  const length = breathLength(view.age, view.length);
  const near = view.direction > 0 ? body.left - view.x : view.x - body.right;
  const far = view.direction > 0 ? body.right - view.x : view.x - body.left;
  if (far < 0 || near > length || length < 1) return false;
  const t = Phaser.Math.Clamp(.8, Math.max(0, near) / length, Math.min(length, far) / length);
  const height = Math.max(0, halfWidth(t) * (view.ink ? 1.12 : 1) - 4);
  return body.bottom >= view.y - height && body.top <= view.y + height;
}

/** Hand-inked fire, drawn from the same finite envelope used by the hit test. */
export class DragonBreath {
  private readonly ink: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, private readonly floor: number, private readonly reducedMotion: boolean) {
    this.ink = scene.add.graphics().setDepth(10);
  }

  draw(view: BreathView | undefined, now: number) {
    const g = this.ink.clear();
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
    if (view.phase === 'recover') {
      const alpha = Math.max(0, 1 - age / 300);
      for (let i = 0; i < 6; i++) {
        g.fillStyle(0xae7441, alpha * .65).fillEllipse(14 + i * 17 + age * .1, -i * 6 - age * .025, 6, 3);
      }
      return;
    }
    const length = breathLength(age, view.length), fade = Math.min(1, (BREATH.fire - age) / BREATH.fade);
    if (length <= 0) return;
    const clock = this.reducedMotion ? age * .012 : now * .028;
    g.fillStyle(0xe6a051, .11 * fade).fillEllipse(length * .5, this.floor - y - 3, length, 24);
    const ribbon = (scale: number, color: number, alpha: number, inset = 0) => {
      const points: Phaser.Math.Vector2[] = [];
      for (const side of [-1, 1]) {
        for (let n = 0; n <= 36; n++) {
          const t = (side < 0 ? n : 36 - n) / 36;
          const ripple = 1 + .075 * Math.sin(t * 43 - clock + side) + .035 * Math.sin(t * 89 - clock * 1.6);
          points.push(new Phaser.Math.Vector2(t * (length - inset), side * halfWidth(t) * scale * ripple * (view.ink ? 1.12 : 1)));
        }
      }
      g.fillStyle(color, alpha * fade).fillPoints(points, true);
    };
    ribbon(1.09, view.ink ? 0x191f29 : 0x49302b, .9);
    ribbon(1, view.ink ? 0x303b49 : 0xb65a32, 1);
    ribbon(.81, view.ink ? 0x596777 : 0xe99a45, 1, 5);
    ribbon(.51, view.ink ? 0xbca575 : 0xffcf75, 1, 18);
    ribbon(.23, view.ink ? 0xf2e3bc : 0xfff8d6, .96, 42);
    // Moving pointed tongues and embers make flow readable without extending the range.
    for (let i = 0; i < (this.reducedMotion ? 7 : 17); i++) {
      const t = (i * .137 + age / 330) % 1, px = t * length;
      const py = Math.sin(i * 4.3 + clock * .28) * halfWidth(t) * .73;
      const tail = Math.max(0, px - 18 - i % 4 * 5), tip = Math.min(length, px + 15);
      g.fillStyle(i % 3 ? 0xffedac : view.ink ? 0x202a37 : 0x9e4931, (1 - t * .6) * fade)
        .fillTriangle(tail, py - 2, tip, py, tail + 6, py + 3);
    }
    g.fillStyle(0xfff9dd, .9 * fade).fillEllipse(4, 0, 23, 21);
  }
}
