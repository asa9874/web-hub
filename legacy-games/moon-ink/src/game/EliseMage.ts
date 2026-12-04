import Phaser from 'phaser';
import type { KnightHome } from './EliseKnight';
import { PAPER_MAGE_STAFF } from './ElisePaperArt';
import { EliseIce } from './EliseIce';
import type { IceCue } from './EliseIce';

export const MAGE = {
  charge: 620, recoil: 180, recover: 350, speed: 2600, projectileRadius: 28,
  blastRadius: 155, blastGrow: 70, activeStart: 20, activeEnd: 145, blastLife: 680,
} as const;
type Point = { x: number; y: number };
type Bounds = { left: number; right: number; top: number; bottom: number };
export type MagePose = KnightHome & { stretchX: number; stretchY: number; tension: number; frame: number };
export type MageCue = 'mageCharge' | 'mageFire' | 'mageBlast' | IceCue;
type Fireball = Point & { dx: number; dy: number; born: number; trail: Point[] };
type Blast = Point & { at: number; spent: boolean };
const clamp = (n: number) => Phaser.Math.Clamp(n, 0, 1);

/** First intersection of the full moving segment with an expanded body: no fast-shot tunnelling. */
export function fireballContact(from: Point, to: Point, box: Bounds, radius = MAGE.projectileRadius) {
  let near = 0, far = 1;
  for (const [a, b, low, high] of [[from.x, to.x, box.left - radius, box.right + radius],
    [from.y, to.y, box.top - radius, box.bottom + radius]]) {
    const d = b - a;
    if (Math.abs(d) < 1e-9) { if (a < low || a > high) return; continue; }
    const t1 = (low - a) / d, t2 = (high - a) / d;
    near = Math.max(near, Math.min(t1, t2)); far = Math.min(far, Math.max(t1, t2));
    if (near > far) return;
  }
  return near;
}

export class EliseMage {
  royal = false;
  readonly ice: EliseIce;
  private state: 'idle' | 'charge' | 'fire' | 'recover' = 'idle';
  private since = 0;
  private direction = 1;
  private aim: Point = { x: 0, y: 0 };
  private fireball?: Fireball;
  private blast?: Blast;
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly fireInk: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, private readonly width: number, private readonly floor: number,
    private readonly scale: number, private readonly reducedMotion: boolean) {
    this.ink = scene.add.graphics().setDepth(8.2);
    this.fireInk = scene.add.graphics().setDepth(10);
    this.ice = new EliseIce(scene, width, floor, reducedMotion);
  }

  get attacking() { return this.state !== 'idle' || this.ice.attacking; }
  get impact() { return this.royal ? this.ice.impact : this.blast; }

  pose(now: number, home: KnightHome): MagePose | undefined {
    if (this.royal) return this.ice.pose(now, home);
    if (this.state === 'idle') return;
    const age = now - this.since, direction = this.direction;
    const charge = this.state === 'charge' ? clamp(age / MAGE.charge) : 0;
    const recoil = this.state === 'fire' ? Math.sin(clamp(age / MAGE.recoil) * Math.PI) : 0;
    const settle = this.state === 'recover' ? Math.sin(age / 38) * Math.exp(-age / 100) : 0;
    return { x: home.x - direction * (charge * 14 + recoil * 37 + settle * 4),
      y: home.y - (this.state === 'charge' ? charge * 18 : this.state === 'fire' ? (1 - age / MAGE.recoil) * 18 : 0),
      angle: this.reducedMotion ? home.angle : home.angle - direction * (charge * .13 - recoil * .2 + settle * .03),
      direction, stretchX: this.reducedMotion ? 1 : 1 - charge * .07 + recoil * .14,
      stretchY: this.reducedMotion ? 1 : 1 + charge * .1 - recoil * .1, tension: .3 + charge * .55 + recoil * .4,
      frame: this.state === 'charge' ? 1 : this.state === 'fire' ? 2 : 0 };
  }

  private muzzle(now: number, home: KnightHome) {
    const p = this.pose(now, home) ?? { ...home, stretchX: 1, stretchY: 1, frame: 0 };
    // The existing mage's star-tipped staff, transformed exactly with her body and ropes.
    const pin = PAPER_MAGE_STAFF[p.frame];
    const x = (this.royal ? pin[0] - 144 : 40) * this.scale * p.stretchX * p.direction;
    const y = (this.royal ? pin[1] - 187 : -74) * this.scale * p.stretchY;
    return { x: p.x + x * Math.cos(p.angle) - y * Math.sin(p.angle),
      y: p.y + x * Math.sin(p.angle) + y * Math.cos(p.angle) };
  }

  update(now: number, delta: number, player: Point & { body: Bounds }, home: KnightHome, canStart: boolean): MageCue | undefined {
    if (this.royal) {
      if (this.ice.attacking) return this.ice.update(now);
      if (!canStart || Math.abs(player.x - home.x) > 1700) return;
      this.ice.start(now, player, home);
      return 'iceCharge';
    }
    if (this.fireball) {
      const f = this.fireball, dt = delta / 1000, to = { x: f.x + f.dx * MAGE.speed * dt, y: f.y + f.dy * MAGE.speed * dt };
      let contact = fireballContact(f, to, player.body) ?? Infinity;
      const r = MAGE.projectileRadius;
      for (const [a, b, low, high] of [[f.x, to.x, r, this.width - r], [f.y, to.y, r, this.floor - r]]) {
        const d = b - a;
        if (d < 0 && b < low) contact = Math.min(contact, (low - a) / d);
        if (d > 0 && b > high) contact = Math.min(contact, (high - a) / d);
      }
      f.trail.unshift({ x: f.x, y: f.y }); if (f.trail.length > 9) f.trail.pop();
      if (contact <= 1) {
        this.blast = { x: f.x + (to.x - f.x) * Math.max(0, contact), y: f.y + (to.y - f.y) * Math.max(0, contact), at: now, spent: false };
        this.fireball = undefined;
        return 'mageBlast';
      }
      f.x = to.x; f.y = to.y;
    }
    if (this.blast && now - this.blast.at >= MAGE.blastLife) this.blast = undefined;
    if (this.state === 'idle') {
      if (!canStart || Math.abs(player.x - home.x) > 1500) return;
      this.direction = Math.sign(player.x - home.x) || home.direction;
      this.aim = { x: player.x, y: player.y - 40 };
      this.state = 'charge'; this.since = now;
      return 'mageCharge';
    }
    const age = now - this.since;
    if (this.state === 'charge') {
      if (age < MAGE.charge - 180) this.aim = { x: player.x, y: player.y - 40 };
      if (age >= MAGE.charge) {
        this.state = 'fire'; this.since = now;
        const source = this.muzzle(now, home), dx = this.aim.x - source.x, dy = this.aim.y - source.y;
        const length = Math.hypot(dx, dy) || 1;
        this.fireball = { ...source, dx: dx / length, dy: dy / length, born: now, trail: [] };
        return 'mageFire';
      }
    } else if (this.state === 'fire' && age >= MAGE.recoil) {
      this.state = 'recover'; this.since = now;
    } else if (this.state === 'recover' && age >= MAGE.recover && !this.fireball && !this.blast) {
      this.state = 'idle';
    }
  }

  hits(now: number, body: Bounds) {
    if (this.royal) return this.ice.hits(now, body);
    const b = this.blast;
    if (!b || b.spent) return false;
    const age = now - b.at;
    if (age < MAGE.activeStart || age > MAGE.activeEnd) return false;
    const radius = MAGE.blastRadius * (1 - (1 - clamp(age / MAGE.blastGrow)) ** 3);
    const dx = b.x - Phaser.Math.Clamp(b.x, body.left, body.right);
    const dy = b.y - Phaser.Math.Clamp(b.y, body.top, body.bottom);
    if (dx * dx + dy * dy > radius * radius) return false;
    b.spent = true;
    return true;
  }

  cancel() {
    this.ice.cancel();
    this.state = 'idle'; this.fireball = undefined; this.blast = undefined;
    this.ink.clear(); this.fireInk.clear();
  }

  private flame(g: Phaser.GameObjects.Graphics, x: number, y: number, angle: number, radius: number, clock: number, tail = 0) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const point = (px: number, py: number) => new Phaser.Math.Vector2(x + px * c - py * s, y + px * s + py * c);
    for (const [size, color] of [[1.12, 0x49302a], [1, 0xb84d2e], [.82, 0xef923b], [.55, 0xffd27a], [.28, 0xfff5d4]]) {
      const points: Phaser.Math.Vector2[] = [];
      for (let i = 0; i <= 32; i++) {
        const a = i / 32 * Math.PI * 2;
        const ripple = 1 + Math.sin(a * 5 - clock) * .08 + Math.sin(a * 9 + clock * .7) * .035;
        points.push(point(Math.cos(a) * radius * size * ripple - Math.max(0, -Math.cos(a)) ** 4 * tail * size,
          Math.sin(a) * radius * size * ripple));
      }
      g.fillStyle(color).fillPoints(points, true);
    }
  }

  draw(now: number, home: KnightHome) {
    const g = this.ink.clear(), fx = this.fireInk.clear(), source = this.muzzle(now, home);
    this.ice.draw(now, source);
    if (this.royal) return;
    if (this.state === 'charge') {
      const t = clamp((now - this.since) / MAGE.charge), radius = 8 + t * 24;
      const angle = Math.atan2(this.aim.y - source.y, this.aim.x - source.x);
      g.lineStyle(2, 0xb95737, .22 + t * .35).lineBetween(source.x, source.y, this.aim.x, this.aim.y);
      g.lineStyle(2, 0xebbb78, .6).strokeCircle(source.x, source.y, 67 * (1 - t) + 13);
      for (let i = 0; i < (this.reducedMotion ? 5 : 12); i++) {
        const u = ((now - this.since) / 400 + i * .173) % 1, a = i * 2.4 + now / 700, r = 82 * (1 - u) + 12;
        g.fillStyle(i % 2 ? 0xe38d3e : 0xffd597, u * .9).fillCircle(source.x + Math.cos(a) * r, source.y + Math.sin(a) * r, 2 + u * 3);
      }
      this.flame(g, source.x, source.y, angle, radius, now / 70);
    }
    if (this.state === 'fire') {
      const t = clamp((now - this.since) / MAGE.recoil), alpha = 1 - t;
      g.lineStyle(5 * alpha, 0xffdd98, alpha).strokeCircle(source.x, source.y, 24 + t * 75);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3, r = 30 + t * 85;
        g.lineStyle(3 * alpha, 0xb7773e, alpha).lineBetween(source.x + Math.cos(a) * r, source.y + Math.sin(a) * r,
          source.x + Math.cos(a) * (r + 24), source.y + Math.sin(a) * (r + 24));
      }
    }
    const f = this.fireball;
    if (f) {
      const angle = Math.atan2(f.dy, f.dx), age = now - f.born;
      f.trail.forEach((p, i) => {
        fx.fillStyle(i % 2 ? 0xc66030 : 0xf3b55e, (1 - i / 10) * .26)
          .fillCircle(p.x, p.y, Math.max(2, MAGE.projectileRadius - i * 2));
      });
      this.flame(fx, f.x, f.y, angle, MAGE.projectileRadius, now / 36, Math.min(210, age * .8));
      for (let i = 0; i < (this.reducedMotion ? 3 : 10); i++) {
        const t = ((age / 190) + i / 10) % 1, side = Math.sin(i * 3.7) * (16 + t * 24), length = 30 + t * 220;
        const x = f.x - f.dx * length - f.dy * side, y = f.y - f.dy * length + f.dx * side;
        fx.lineStyle(2.5 * (1 - t), i % 3 ? 0xffc66d : 0x8e4c32, 1 - t)
          .lineBetween(x, y, x - f.dx * 20, y - f.dy * 20);
      }
    }
    const b = this.blast;
    if (!b) return;
    const age = now - b.at, t = age / MAGE.blastLife, radius = MAGE.blastRadius;
    const grow = 1 - (1 - clamp(age / MAGE.blastGrow)) ** 3, alpha = (1 - t) ** 1.5;
    // Dark ink scallops, hot lobes, white contact core and a fast expanding shock ring.
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 + .2, r = radius * grow * (.55 + t * .25);
      const x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r - t * 35;
      fx.fillStyle(0x4b3931, alpha * .72).fillCircle(x, y, radius * (.33 - t * .16));
      fx.fillStyle(i % 2 ? 0xe78a35 : 0xc3572e, alpha).fillCircle(x, y, radius * (.27 - t * .16));
      fx.fillStyle(0xffce75, alpha).fillCircle(x - Math.cos(a) * 13, y - Math.sin(a) * 13, radius * (.17 - t * .12));
    }
    fx.fillStyle(0xf9bc63, alpha).fillCircle(b.x, b.y - t * 25, radius * grow * (1 - t) * .72);
    const flash = this.reducedMotion ? 0 : Math.max(0, 1 - age / 100);
    fx.fillStyle(0xfff6d7, Math.max(flash, alpha * .6)).fillCircle(b.x, b.y, radius * grow * .38 * (1 - t));
    fx.lineStyle(Math.max(.1, 6 * (1 - t)), 0xf4d29b, alpha * .85)
      .strokeCircle(b.x, b.y, radius * grow * (1 + t * .65));
    for (let i = 0; i < (this.reducedMotion ? 6 : 22); i++) {
      const a = i * 2.399, distance = (35 + i % 5 * 22) + t * (80 + i % 4 * 60);
      const x = b.x + Math.cos(a) * distance, y = b.y + Math.sin(a) * distance + t * t * 130;
      fx.fillStyle(i % 3 ? 0xffd18a : 0x6b4430, alpha).fillTriangle(x - 3, y - 6, x + 4, y + 1, x - 2, y + 7);
    }
  }
}
