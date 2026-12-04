import Phaser from 'phaser';
import type { KnightHome, KnightPose } from './EliseKnight';

export const ROYAL_SLASH = {
  firstWind: 560, chainWind: 380, lock: 130, cut: 150, activeStart: 8, activeEnd: 92,
  travel: 44, recover: 330, afterglow: 570, width: 15, finalWidth: 23,
} as const;
type Point = { x: number; y: number };
type Bounds = { left: number; right: number; top: number; bottom: number };
type Ray = { from: Point; to: Point; direction: number; width: number; at: number; index: number };
export type RoyalSlashCue = 'royalWind' | 'royalCut';
const clamp = (v: number) => Phaser.Math.Clamp(v, 0, 1);

/** Stop a straight cut at the first arena surface, rather than bending it onto the floor. */
export function royalSlashRay(origin: Point, aim: Point, width: number, floor: number) {
  const dx = aim.x - origin.x, dy = aim.y - origin.y, distance = Math.hypot(dx, dy) || 1;
  const ux = dx / distance, uy = dy / distance;
  const wall = Math.abs(ux) < 1e-8 ? Infinity : ((ux < 0 ? 0 : width) - origin.x) / ux;
  const horizontal = Math.abs(uy) < 1e-8 ? Infinity : ((uy < 0 ? 0 : floor) - origin.y) / uy;
  const range = Math.max(0, Math.min(distance + 210, wall, horizontal));
  return { x: origin.x + ux * range, y: origin.y + uy * range };
}

/** The active blade grows along the exact telegraphed ray; later scars have no damage. */
export function royalSlashHits(ray: Pick<Ray, 'from' | 'to' | 'width'>, age: number, body: Bounds) {
  if (age < ROYAL_SLASH.activeStart || age > ROYAL_SLASH.activeEnd) return false;
  const front = 1 - (1 - clamp((age - ROYAL_SLASH.activeStart) / ROYAL_SLASH.travel)) ** 3;
  const tip = { x: ray.from.x + (ray.to.x - ray.from.x) * front, y: ray.from.y + (ray.to.y - ray.from.y) * front };
  const box = new Phaser.Geom.Rectangle(body.left - ray.width, body.top - ray.width,
    body.right - body.left + ray.width * 2, body.bottom - body.top + ray.width * 2);
  return Phaser.Geom.Rectangle.Contains(box, ray.from.x, ray.from.y) ||
    Phaser.Geom.Intersects.LineToRectangle(new Phaser.Geom.Line(ray.from.x, ray.from.y, tip.x, tip.y), box);
}

/** Royal knight stays at one airborne anchor and casts three independently aimed sword rays. */
export class EliseRoyalSlash {
  private state: 'idle' | 'aim' | 'cut' | 'recover' = 'idle';
  private since = 0;
  private anchor: Point = { x: 0, y: 0 };
  private aim: Point = { x: 0, y: 0 };
  private ray?: Ray;
  private readonly traces: Ray[] = [];
  private spentHit = false;
  private index = 0;
  private facing = 1;
  private readonly ink: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, private readonly width: number, private readonly floor: number,
    private readonly reducedMotion: boolean) {
    this.ink = scene.add.graphics().setDepth(9.5);
  }

  get attacking() { return this.state !== 'idle'; }
  get direction() { return this.facing; }
  private get windTime() { return this.index === 0 ? ROYAL_SLASH.firstWind : ROYAL_SLASH.chainWind; }
  private get origin() { return { x: this.anchor.x, y: this.anchor.y - 105 }; }

  start(now: number, player: Point, home: KnightHome) {
    this.anchor = { x: home.x, y: home.y }; this.index = 0; this.traces.length = 0;
    this.beginAim(now, player);
  }

  private beginAim(now: number, player: Point) {
    this.state = 'aim'; this.since = now; this.spentHit = false;
    this.aim = { x: player.x, y: player.y - 40 };
    this.facing = Math.sign(player.x - this.anchor.x) || this.facing;
  }

  update(now: number, player: Point): RoyalSlashCue | undefined {
    const age = now - this.since;
    if (this.state === 'aim') {
      if (age < this.windTime - ROYAL_SLASH.lock) {
        this.aim = { x: player.x, y: player.y - 40 };
        this.facing = Math.sign(player.x - this.anchor.x) || this.facing;
      }
      if (age >= this.windTime) {
        this.ray = { from: this.origin, to: royalSlashRay(this.origin, this.aim, this.width, this.floor),
          width: this.index === 2 ? ROYAL_SLASH.finalWidth : ROYAL_SLASH.width, direction: this.facing, at: now, index: this.index };
        this.traces.push(this.ray); this.state = 'cut'; this.since = now;
        return 'royalCut';
      }
    } else if (this.state === 'cut' && age >= ROYAL_SLASH.cut) {
      if (this.index < 2) { this.index++; this.beginAim(now, player); return 'royalWind'; }
      this.state = 'recover'; this.since = now;
    } else if (this.state === 'recover' && age >= ROYAL_SLASH.recover) this.state = 'idle';
  }

  hits(now: number, body: Bounds) {
    if (this.state !== 'cut' || !this.ray || this.spentHit || !royalSlashHits(this.ray, now - this.since, body)) return false;
    this.spentHit = true;
    return true;
  }

  pose(now: number, home: KnightHome): KnightPose | undefined {
    if (!this.attacking) return;
    const age = now - this.since, direction = this.facing;
    const angle = Math.atan2(this.aim.y - this.origin.y, Math.abs(this.aim.x - this.origin.x));
    if (this.state === 'aim') {
      const t = clamp(age / this.windTime), coil = 1 - (1 - t) ** 3;
      return { ...this.anchor, direction, frame: 0, angle: -direction * (.18 + coil * .1) + direction * angle * .12,
        stretchX: 1 - coil * .1, stretchY: 1 + coil * .08, tension: .7 + t * .3 };
    }
    if (this.state === 'cut') {
      const t = clamp(age / 90), whip = 1 - (1 - t) ** 3;
      return { ...this.anchor, direction, frame: 2, angle: direction * (-.28 + whip * .54 + angle * .12),
        stretchX: 1 + Math.sin(t * Math.PI) * .18, stretchY: 1 - Math.sin(t * Math.PI) * .12, tension: 1 };
    }
    const t = clamp(age / ROYAL_SLASH.recover), settle = t * t * (3 - 2 * t);
    return { x: this.anchor.x + (home.x - this.anchor.x) * settle, y: this.anchor.y + (home.y - this.anchor.y) * settle,
      direction: t < .7 ? direction : home.direction, frame: 3, angle: home.angle * settle,
      tension: 1 - t, stretchX: 1, stretchY: 1 };
  }

  cancel() { this.state = 'idle'; this.ray = undefined; this.traces.length = 0; this.ink.clear(); }

  draw(now: number) {
    const g = this.ink.clear();
    while (this.traces.length && now - this.traces[0].at > ROYAL_SLASH.afterglow) this.traces.shift();
    if (this.state === 'aim') {
      const from = this.origin, to = royalSlashRay(from, this.aim, this.width, this.floor);
      const age = now - this.since, charge = clamp(age / this.windTime), locked = age >= this.windTime - ROYAL_SLASH.lock;
      const dx = to.x - from.x, dy = to.y - from.y, length = Math.hypot(dx, dy) || 1, nx = -dy / length, ny = dx / length;
      g.lineStyle(locked ? 3 : 2, 0x8e4f49, locked ? .8 : .42).lineBetween(from.x, from.y, to.x, to.y);
      const half = this.index === 2 ? ROYAL_SLASH.finalWidth : ROYAL_SLASH.width;
      for (const side of [-1, 1]) {
        g.lineStyle(1.5, 0xc6a56a, .3 + charge * .3).lineBetween(from.x + nx * half * side, from.y + ny * half * side,
          to.x + nx * half * side, to.y + ny * half * side);
      }
      const radius = 64 * (1 - charge) + 12;
      g.lineStyle(3, 0xe0bc7c, .8).strokeCircle(from.x, from.y, radius);
      for (let i = 0; i < 7; i++) {
        const a = i * Math.PI * 2 / 7 + now / 500, x = from.x + Math.cos(a) * radius, y = from.y + Math.sin(a) * radius;
        g.fillStyle(i % 3 ? 0xffe8b1 : 0x9b5659, .8).fillTriangle(x - 4, y - 4, x + 6, y, x - 3, y + 5);
      }
    }
    for (const ray of this.traces) {
      const age = now - ray.at, progress = 1 - (1 - clamp((age - ROYAL_SLASH.activeStart) / ROYAL_SLASH.travel)) ** 3;
      if (progress <= 0) continue;
      const dx = ray.to.x - ray.from.x, dy = ray.to.y - ray.from.y, length = Math.hypot(dx, dy) || 1;
      const ux = dx / length, uy = dy / length, nx = -uy, ny = ux;
      const fade = 1 - clamp((age - ROYAL_SLASH.activeEnd) / (ROYAL_SLASH.afterglow - ROYAL_SLASH.activeEnd));
      const tip = { x: ray.from.x + dx * progress, y: ray.from.y + dy * progress };
      for (const [size, color] of [[1.6, 0x443029], [1.25, 0xab7350], [1, 0xe2bd7c], [.45, 0xfff4d4]]) {
        const w = ray.width * size * (age < 70 ? 1.15 : fade), points = [
          { x: ray.from.x - ux * 18, y: ray.from.y - uy * 18 },
          { x: ray.from.x + dx * .18 * progress + nx * w, y: ray.from.y + dy * .18 * progress + ny * w },
          { x: ray.from.x + dx * .85 * progress + nx * w * .8, y: ray.from.y + dy * .85 * progress + ny * w * .8 },
          { x: tip.x, y: tip.y },
          { x: ray.from.x + dx * .85 * progress - nx * w * .8, y: ray.from.y + dy * .85 * progress - ny * w * .8 },
          { x: ray.from.x + dx * .18 * progress - nx * w, y: ray.from.y + dy * .18 * progress - ny * w },
        ].map(p => new Phaser.Math.Vector2(p.x, p.y));
        g.fillStyle(color, fade).fillPoints(points, true);
      }
      // Short parallel fractures, clipped to the same straight trajectory.
      for (let i = 1; i < 7; i++) {
        const t = i / 7 * progress, offset = (i % 2 ? 1 : -1) * ray.width * 1.7;
        const x = ray.from.x + dx * t + nx * offset, y = ray.from.y + dy * t + ny * offset;
        g.lineStyle(2 * fade, i % 2 ? 0xffedc0 : 0x9e6a50, fade * .7)
          .lineBetween(x - ux * 19, y - uy * 19, x + ux * 27, y + uy * 27);
      }
      const flash = this.reducedMotion ? 0 : Math.max(0, 1 - age / 100);
      const cx = ray.from.x + dx * Math.min(.7, progress), cy = ray.from.y + dy * Math.min(.7, progress);
      g.lineStyle(4 * flash, 0xfff5d8, flash).lineBetween(cx - nx * 48, cy - ny * 48, cx + nx * 48, cy + ny * 48);
      const count = this.reducedMotion ? 4 : 12, t = age / 1000;
      for (let i = 0; i < count; i++) {
        const along = (i + 1) / (count + 1) * progress, scatter = Math.sin(i * 2.4) * t * 120;
        const x = ray.from.x + dx * along + nx * scatter, y = ray.from.y + dy * along + ny * scatter + t * t * 180;
        const s = (3 + i % 3) * fade;
        g.fillStyle(i % 3 ? 0xf7dda8 : 0x9a5a58, fade).fillTriangle(x - s, y - s, x + s, y, x, y + s);
      }
    }
  }
}
