import Phaser from 'phaser';
import type { KnightHome } from './EliseKnight';
import type { MagePose } from './EliseMage';

export const ICE = { charge: 800, reverseCharge: 650, warning: 550, spacing: 180, step: 100,
  grow: 90, activeStart: 20, hold: 440, shatter: 420, halfWidth: 54 } as const;
type Point = { x: number; y: number };
type Bounds = { left: number; right: number; top: number; bottom: number };
type Spike = { x: number; at: number; height: number; lean: number; index: number; released: boolean };
export type IceCue = 'iceCharge' | 'iceRise';
const clamp = (n: number) => Phaser.Math.Clamp(n, 0, 1);
const life = ICE.hold + ICE.shatter;

/** An evenly spaced row leaves physical gaps, and reverses its emergence order on the second pass. */
export function iceRow(width: number, direction: number) {
  const count = Math.max(2, Math.floor((width - 200) / ICE.spacing) + 1);
  const xs = Array.from({ length: count }, (_, i) => 100 + (width - 200) * i / (count - 1));
  return direction < 0 ? xs.reverse() : xs;
}

/** The same faceted outline drives the visible spear and its growing collision shape. */
export function iceSpearShape(spike: Pick<Spike, 'x' | 'height' | 'lean'>, floor: number, age: number) {
  const grow = 1 - (1 - clamp(age / ICE.grow)) ** 3;
  const h = spike.height * grow, w = ICE.halfWidth * (.35 + grow * .65), tip = spike.lean * h;
  return [{ x: spike.x - w, y: floor }, { x: spike.x - w * .78, y: floor - h * .55 },
    { x: spike.x + tip, y: floor - h }, { x: spike.x + w * .72, y: floor - h * .69 },
    { x: spike.x + w, y: floor }];
}

export function iceSpearHits(spike: Pick<Spike, 'x' | 'height' | 'lean'>, floor: number, age: number, body: Bounds) {
  if (age < ICE.activeStart || age >= ICE.hold) return false;
  const points = iceSpearShape(spike, floor, age), polygon = new Phaser.Geom.Polygon(points);
  const box = new Phaser.Geom.Rectangle(body.left, body.top, body.right - body.left, body.bottom - body.top);
  if (points.some(p => Phaser.Geom.Rectangle.Contains(box, p.x, p.y))) return true;
  if ([[body.left, body.top], [body.right, body.top], [body.left, body.bottom], [body.right, body.bottom]]
    .some(([x, y]) => Phaser.Geom.Polygon.Contains(polygon, x, y))) return true;
  return points.some((p, i) => {
    const q = points[(i + 1) % points.length];
    return Phaser.Geom.Intersects.LineToRectangle(new Phaser.Geom.Line(p.x, p.y, q.x, q.y), box);
  });
}

/** Two ground-born ice fronts: every spear has its own immutable warning and emergence time. */
export class EliseIce {
  private state: 'idle' | 'charge' | 'wave' = 'idle';
  private since = 0;
  private wave = 0;
  private direction = 1;
  private facing = 1;
  private spikes: Spike[] = [];
  private spentHit = false;
  private impactPoint = { x: 0, y: 0, accent: false, bookend: false };
  private readonly ink: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, private readonly width: number, private readonly floor: number,
    private readonly reducedMotion: boolean) {
    this.ink = scene.add.graphics().setDepth(10);
  }
  get attacking() { return this.state !== 'idle'; }
  get impact() { return this.impactPoint; }
  private get chargeTime() { return this.wave === 0 ? ICE.charge : ICE.reverseCharge; }

  start(now: number, player: Point, home: KnightHome) {
    this.wave = 0; this.facing = Math.sign(player.x - home.x) || home.direction;
    this.direction = this.facing; this.plan(now);
  }
  private plan(now: number) {
    this.state = 'charge'; this.since = now; this.spentHit = false;
    this.spikes = iceRow(this.width, this.direction).map((x, index, xs) => ({ x,
      at: now + this.chargeTime + index * ICE.step, height: index === xs.length - 1 ? 365 : 235 + index % 3 * 35,
      lean: this.direction * (.05 + index % 2 * .035), index, released: false }));
  }
  update(now: number): IceCue | undefined {
    if (!this.attacking) return;
    if (this.state === 'charge' && now - this.since >= this.chargeTime) this.state = 'wave';
    let cue: IceCue | undefined;
    for (const s of this.spikes) if (!s.released && now >= s.at) {
      s.released = true;
      this.impactPoint = { x: s.x, y: this.floor, accent: s.index % 4 === 0 || s.index === this.spikes.length - 1,
        bookend: s.index === 0 || s.index === this.spikes.length - 1 };
      cue = 'iceRise';
    }
    if (now >= this.spikes[this.spikes.length - 1].at + life) {
      if (this.wave === 0) { this.wave = 1; this.direction *= -1; this.plan(now); return 'iceCharge'; }
      this.state = 'idle'; this.spikes = [];
    }
    return cue;
  }
  hits(now: number, body: Bounds) {
    if (!this.attacking || this.spentHit) return false;
    const s = this.spikes.find(s => iceSpearHits(s, this.floor, now - s.at, body));
    if (!s) return false;
    this.impactPoint.x = s.x; this.spentHit = true;
    return true;
  }
  pose(now: number, home: KnightHome): MagePose | undefined {
    if (!this.attacking) return;
    const charge = this.state === 'charge' ? clamp((now - this.since) / this.chargeTime) : 1;
    const newest = this.spikes.filter(s => s.released).at(-1);
    const snap = newest ? Math.exp(-(now - newest.at) / 65) : 0;
    return { ...home, direction: this.facing, x: home.x - this.facing * (charge * 13 - snap * 14),
      y: home.y - charge * 19 + snap * 8, frame: this.state === 'charge' ? 1 : 2,
      angle: this.reducedMotion ? home.angle : home.angle - this.facing * (.1 * charge - .07 * snap),
      stretchX: this.reducedMotion ? 1 : 1 - charge * .04 + snap * .09,
      stretchY: this.reducedMotion ? 1 : 1 + charge * .05 - snap * .07, tension: .65 + snap * .25 };
  }
  cancel() { this.state = 'idle'; this.spikes = []; this.spentHit = false; this.ink.clear(); }

  private crystal(g: Phaser.GameObjects.Graphics, points: Point[], alpha: number) {
    const [a, b, tip, c, d] = points, root = { x: (a.x + d.x) / 2, y: a.y - 4 };
    g.fillStyle(0x345568, alpha).fillPoints(points.map(p => new Phaser.Math.Vector2(p.x, p.y)), true);
    g.fillStyle(0x79b5c4, alpha).fillTriangle(a.x, a.y, b.x, b.y, tip.x, tip.y);
    g.fillStyle(0xc9eced, alpha).fillTriangle(a.x, a.y, tip.x, tip.y, root.x, root.y);
    g.fillStyle(0x9ad9df, alpha).fillTriangle(root.x, root.y, tip.x, tip.y, c.x, c.y);
    g.fillStyle(0x527e96, alpha).fillTriangle(root.x, root.y, c.x, c.y, d.x, d.y);
    g.lineStyle(2, 0xe9f9f1, alpha * .9).lineBetween(root.x, root.y, tip.x, tip.y);
    g.lineStyle(2.5, 0xe2f2e9, alpha * .85).lineBetween(a.x, a.y, tip.x, tip.y);
  }
  draw(now: number, source: Point) {
    const g = this.ink.clear();
    if (!this.attacking) return;
    const charge = this.state === 'charge' ? clamp((now - this.since) / this.chargeTime) : 1;
    g.fillStyle(0x80c8d4, .13).fillCircle(source.x, source.y, 55 + charge * 14);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + now / 1100, r = 47 + (1 - charge) * 28;
      const x = source.x + Math.cos(a) * r, y = source.y + Math.sin(a) * r;
      this.crystal(g, [{ x: x - 5, y: y + 7 }, { x: x - 5, y }, { x, y: y - 16 },
        { x: x + 5, y }, { x: x + 5, y: y + 7 }], .8);
      g.lineStyle(1.5, 0x72aebc, .5).lineBetween(source.x, source.y, x, y);
    }
    for (const s of this.spikes) {
      const age = now - s.at;
      if (age < -ICE.warning || age >= life) continue;
      if (age < 0) {
        const t = 1 + age / ICE.warning, w = ICE.halfWidth;
        // Branching frost is a ground hazard marker, with a small spear silhouette showing its height.
        g.fillStyle(0x629ba9, .12 + t * .15).fillEllipse(s.x, this.floor - 2, w * 2 + 16, 22);
        g.lineStyle(4, 0x426779, .35 + t * .4).lineBetween(s.x - w, this.floor - 4, s.x + w, this.floor - 4);
        g.lineStyle(2, 0xc5e9e9, .8).lineBetween(s.x - w, this.floor - 6, s.x + w, this.floor - 6);
        for (let i = -2; i <= 2; i++) {
          const x = s.x + i * 22;
          g.lineStyle(2, 0x73aebb, .5 + t * .4).lineBetween(x, this.floor - 4, x + (i % 2 ? -11 : 11), this.floor - 18 - t * 18);
        }
        const tip = s.x + s.lean * s.height;
        g.lineStyle(age > -150 ? 2.5 : 1.5, 0x4b8398, .18 + t * .35)
          .lineBetween(s.x, this.floor - 12, tip, this.floor - s.height);
        g.lineStyle(2, 0x98c9d2, .4 + t * .4).strokeEllipse(s.x, this.floor - 4, w * 2 + (1 - t) * 75, 24);
        continue;
      }
      const shatter = clamp((age - ICE.hold) / ICE.shatter), alpha = 1 - shatter;
      const points = iceSpearShape(s, this.floor, age);
      if (age < ICE.hold) {
        this.crystal(g, points, 1);
        // Smaller splinters share the root, so they never suggest a separate invisible hit area.
        for (const side of [-1, 1]) this.crystal(g, [
          { x: s.x + side * 10, y: this.floor }, { x: s.x + side * 24, y: this.floor - 30 },
          { x: s.x + side * 43, y: this.floor - s.height * .37 * clamp(age / 70) },
          { x: s.x + side * 40, y: this.floor - 19 }, { x: s.x + side * 46, y: this.floor }], .8);
        if (age > ICE.hold - 130) {
          g.lineStyle(2, 0xf3fff5, .8).lineBetween(s.x - 17, this.floor - 35, s.x + 12, this.floor - s.height * .55);
          g.lineStyle(2, 0xf3fff5, .8).lineBetween(s.x + 12, this.floor - s.height * .55, s.x - 4, this.floor - s.height * .8);
        }
      }
      // A short contact burst, then airborne chips and low frost mist; both are harmless.
      const burst = Math.max(0, 1 - age / 150);
      g.lineStyle(4 * burst + .1, 0xd4f3ed, burst).strokeEllipse(s.x, this.floor - 3, 40 + age * .95, 10 + age * .16);
      if (!this.reducedMotion) g.fillStyle(0xe7fff1, burst * .65).fillEllipse(s.x, this.floor - 8, 108, 25);
      const count = this.reducedMotion ? 4 : 12;
      for (let i = 0; i < count; i++) {
        const breaking = age >= ICE.hold, t = (breaking ? age - ICE.hold : age) / 1000;
        const a = i * 2.399, vx = Math.cos(a) * (70 + i % 4 * 40);
        const x = s.x + vx * t, y = this.floor - (breaking ? s.height * (i % 5 + 1) / 6 : 12)
          - (90 + i % 4 * 50) * t + 260 * t * t;
        const opacity = breaking ? alpha : Math.max(0, 1 - age / 400);
        const size = (breaking ? 8 : 4) * opacity;
        g.fillStyle(i % 3 ? 0xc5e9e9 : 0x527e96, opacity).fillTriangle(x, y - size * 2, x + size, y, x - size, y + size);
      }
      g.fillStyle(0x9ecbd0, alpha * .17).fillEllipse(s.x, this.floor - 8 - shatter * 20, 130 + shatter * 70, 22 + shatter * 20);
    }
  }
}
