import Phaser from 'phaser';
import { DRAGON_INK_TAIL_TEXTURE } from './DragonAwakening';

export const DRAGON_TAIL_TEXTURE = 'dragon-maiden-tail';
export const TAIL = {
  wind: 480, flight: 640, height: 148, activeStart: 170, activeEnd: 610,
  recover: 640, rest: 850, maxDistance: 640, radiusX: 172, radiusY: 94, thickness: 17,
} as const;
export type TailPlan = { fromX: number; toX: number; floor: number; direction: number; ink?: boolean };
export type TailView = { phase: 'tailWind' | 'tailAir' | 'tailLand'; age: number; plan: TailPlan };
type Bounds = { left: number; right: number; top: number; bottom: number };

export function tailPosition(plan: TailPlan, age: number) {
  const t = Phaser.Math.Clamp(age / TAIL.flight, 0, 1);
  return { x: Phaser.Math.Linear(plan.fromX, plan.toX, t * (2 - t)), y: plan.floor - 4 * TAIL.height * (plan.ink ? 1.1 : 1) * t * (1 - t) };
}

export function tailAngle(age: number) {
  return Math.PI + Phaser.Math.Clamp((age - TAIL.activeStart) / (TAIL.activeEnd - TAIL.activeStart), 0, 1) * Math.PI * 2;
}

export function tailTip(plan: TailPlan, age: number) {
  const p = tailPosition(plan, age), angle = tailAngle(age);
  const power = plan.ink ? 1.1 : 1;
  return { x: p.x + plan.direction * Math.cos(angle) * TAIL.radiusX * power, y: p.y - 46 + Math.sin(angle) * TAIL.radiusY * power };
}

export function tailFrame(age: number) { return age < 100 ? 1 : age < 250 ? 2 : age < 430 ? 3 : 4; }

/** Sweep the moving tail tip, rather than damaging a large static box around her. */
export function tailHits(plan: TailPlan, fromAge: number, toAge: number, body: Bounds) {
  const start = Math.max(TAIL.activeStart, fromAge), end = Math.min(TAIL.activeEnd, toAge);
  if (end < start) return false;
  const box = new Phaser.Geom.Rectangle(body.left - TAIL.thickness, body.top - TAIL.thickness,
    body.right - body.left + TAIL.thickness * 2, body.bottom - body.top + TAIL.thickness * 2);
  let previous = tailTip(plan, start);
  const steps = Math.max(1, Math.ceil((end - start) / 8));
  for (let i = 1; i <= steps; i++) {
    const point = tailTip(plan, Phaser.Math.Linear(start, end, i / steps));
    const line = new Phaser.Geom.Line(previous.x, previous.y, point.x, point.y);
    if (Phaser.Geom.Rectangle.Contains(box, point.x, point.y) || Phaser.Geom.Intersects.LineToRectangle(line, box)) return true;
    previous = point;
  }
  return false;
}

export class DragonTail {
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly echoes: Phaser.GameObjects.Sprite[];
  private readonly history: { x: number; y: number; at: number; frame: number; direction: number; ink: boolean }[] = [];
  private nextEchoAt = 0;

  constructor(scene: Phaser.Scene, private readonly reducedMotion: boolean) {
    this.ink = scene.add.graphics().setDepth(9);
    this.echoes = Array.from({ length: 7 }, () => scene.add.sprite(0, 0, DRAGON_TAIL_TEXTURE)
      .setOrigin(.5, 151 / 156).setScale(1.17).setTint(0xb99465).setDepth(5).setVisible(false));
  }

  clear() {
    this.ink.clear(); this.history.length = 0;
    this.echoes.forEach(echo => echo.setVisible(false));
  }

  draw(view: TailView | undefined, now: number) {
    const g = this.ink.clear();
    while (this.history.length && now - this.history[0].at > 250) this.history.shift();
    if (view?.phase === 'tailAir' && now >= this.nextEchoAt) {
      const p = tailPosition(view.plan, view.age);
      this.history.push({ ...p, at: now, frame: tailFrame(view.age), direction: view.plan.direction, ink: Boolean(view.plan.ink) });
      if (this.history.length > this.echoes.length) this.history.shift();
      this.nextEchoAt = now + (this.reducedMotion ? 110 : 38);
    }
    this.echoes.forEach((echo, i) => {
      const saved = this.history[i]; echo.setVisible(Boolean(saved));
      if (saved) echo.setPosition(saved.x, saved.y).setTexture(saved.ink ? DRAGON_INK_TAIL_TEXTURE : DRAGON_TAIL_TEXTURE, saved.frame)
        .setTint(saved.ink ? 0x677d92 : 0xb99465).setFlipX(saved.direction < 0)
        .setAlpha((this.reducedMotion ? .12 : .23) * (1 - (now - saved.at) / 250));
    });
    if (!view) return;
    const { phase, age, plan } = view;
    if (phase === 'tailWind') {
      const charge = Math.min(1, age / TAIL.wind);
      g.lineStyle(2, 0x976d42, .24 + charge * .3);
      for (let i = 0; i < 15; i++) {
        const p = tailPosition(plan, i / 14 * TAIL.flight);
        g.fillStyle(0xc79b60, .25 + charge * .35).fillCircle(p.x, p.y - 38, 2.3);
      }
      g.strokeEllipse(plan.toX, plan.floor - 2, 116 + charge * 12, 16);
      g.lineBetween(plan.fromX - 32, plan.floor - 2, plan.fromX + 32, plan.floor - 2);
      return;
    }
    if (phase !== 'tailAir' || age < TAIL.activeStart || age > TAIL.activeEnd) return;
    const p = tailPosition(plan, age), head = tailAngle(age), cy = p.y - 46, power = plan.ink ? 1.1 : 1;
    // A short, pointed moving crescent follows the exact damaging tail tip.
    const ribbon = (width: number, color: number, alpha: number) => {
      const outer: Phaser.Math.Vector2[] = [], inner: Phaser.Math.Vector2[] = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24, angle = head - (1 - u) * 1.28;
        const thickness = width * Math.sin(u * Math.PI) ** .65;
        outer.push(new Phaser.Math.Vector2(p.x + plan.direction * Math.cos(angle) * (TAIL.radiusX * power + thickness),
          cy + Math.sin(angle) * (TAIL.radiusY * power + thickness * .65)));
        inner.push(new Phaser.Math.Vector2(p.x + plan.direction * Math.cos(angle) * (TAIL.radiusX * power - thickness),
          cy + Math.sin(angle) * (TAIL.radiusY * power - thickness * .65)));
      }
      g.fillStyle(color, alpha).fillPoints(outer.concat(inner.reverse()), true);
    };
    ribbon(21, plan.ink ? 0x222b38 : 0x3d332c, .85);
    ribbon(16, plan.ink ? 0x8794a1 : 0xd5a457, .9); ribbon(7, 0xffefbf, 1);
    const tip = tailTip(plan, age);
    g.lineStyle(2, 0xffefd0, .8).lineBetween(tip.x - plan.direction * 13, tip.y - 3, tip.x + plan.direction * 7, tip.y + 2);
  }
}
