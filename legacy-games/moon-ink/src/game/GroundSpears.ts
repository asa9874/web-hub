import Phaser from 'phaser';
import type { Actor } from './Arena';

export const SPEAR_TEXTURE = 'nekotama-crimson-spear';
export const SPEAR_ATTACK = { jump: 520, dive: 96, lift: 221, end: 550 } as const;

const HEIGHT = 118;
const SPACING = 39;
const RISE = 86;
const HOLD = 163;
const FALL = 134;
const DANGER = RISE + HOLD + 49;
const INK = 0x883040;
const LIGHT = 0xf9c7a4;

type Field = { left: number; right: number; floor: number };
type Spear = { x: number; lean: number; delay: number; sprite: Phaser.GameObjects.Image };

function raisedFraction(age: number) {
  if (age < RISE) return Phaser.Math.Easing.Cubic.Out(age / RISE);
  return 1 - Phaser.Math.Clamp((age - RISE - HOLD) / FALL, 0, 1) ** 1.25;
}

export class GroundSpears {
  private readonly spears: Spear[];
  private started = Infinity;
  private spent = false;

  constructor(scene: Phaser.Scene, private readonly field: Field) {
    const count = Math.ceil((field.right - field.left) / SPACING);
    this.spears = Array.from({ length: count }, (_, index) => {
      const x = Phaser.Math.Linear(field.left, field.right, (index + .5) / count);
      const rotation = Math.sin(index * 2.23 + .4) * .20;
      const sprite = scene.add.image(x, field.floor, SPEAR_TEXTURE).setOrigin(.5, 1)
        .setRotation(rotation).setDepth(1.85).setVisible(false);
      // Keep the vertical reach consistent even when the shaft is tilted.
      sprite.setDisplaySize(Math.max(26, HEIGHT * sprite.width / sprite.height), HEIGHT / Math.cos(rotation));
      return { x, lean: Math.tan(rotation), delay: 0, sprite };
    });
  }

  erupt(now: number, x: number) {
    this.started = now;
    this.spent = false;
    for (const [index, spear] of this.spears.entries()) {
      spear.delay = Math.min(92, Math.abs(spear.x - x) * .08) + (index % 3) * 6;
    }
  }

  clear() {
    this.started = Infinity;
    for (const spear of this.spears) spear.sprite.setVisible(false);
  }

  update(now: number, target?: Actor) {
    if (!Number.isFinite(this.started)) return false;
    const age = now - this.started;
    const { floor } = this.field;
    let anyLeft = false;
    let hit = false;

    for (const spear of this.spears) {
      const local = age - spear.delay;
      const visible = local >= 0 && local < RISE + HOLD + FALL;
      anyLeft ||= local < RISE + HOLD + FALL;
      spear.sprite.setVisible(visible);
      if (!visible) continue;

      const height = HEIGHT * raisedFraction(local);
      const foot = floor + HEIGHT - height;
      spear.sprite.y = foot;
      if (!target || this.spent || hit || height < 6 || local >= DANGER) continue;

      const top = Math.max(target.body.top, floor - height);
      const bottom = Math.min(target.body.bottom, floor);
      if (bottom <= top) continue;

      const x0 = spear.x + (foot - top) * spear.lean;
      const x1 = spear.x + (foot - bottom) * spear.lean;
      const radius = spear.sprite.displayWidth * .47;
      if (target.body.right > Math.min(x0, x1) - radius && target.body.left < Math.max(x0, x1) + radius) {
        hit = true;
      }
    }

    if (!anyLeft) this.started = Infinity;
    if (hit) this.spent = true;
    return hit;
  }

  drawWarning(layer: Phaser.GameObjects.Graphics, charge: number) {
    const { left, right, floor } = this.field;
    layer.fillStyle(INK, .11 + charge * .17).fillRect(left - 10, floor - 10, right - left + 20, 10);
    layer.lineStyle(2, LIGHT, .46 + charge * .48).lineBetween(left - 10, floor - 8, right + 10, floor - 8);
    layer.fillStyle(INK, .51 + charge * .36);
    for (const { x, lean } of this.spears) {
      layer.fillTriangle(x - 5, floor - 3, x + 5, floor - 3, x + lean * 19, floor - 10 - charge * 6);
    }
  }
}
