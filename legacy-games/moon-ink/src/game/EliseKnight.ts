import Phaser from 'phaser';
import { PAPER_ART } from './ElisePaperArt';
import { EliseRoyalSlash } from './EliseRoyalSlash';
import type { RoyalSlashCue } from './EliseRoyalSlash';

export const ELISE_KNIGHT_TEXTURE = 'elise-paper-knight-attack';
export const KNIGHT = {
  wind: 540, rush: 170, ready: 160, slash: 300, recover: 230, return: 650, rest: 1750,
  activeStart: 26, activeEnd: 112, radiusX: 205, radiusY: 145, thickness: 19,
} as const;
type Point = { x: number; y: number };
export type KnightHome = Point & { angle: number; direction: number };
export type KnightPose = KnightHome & { frame: number; stretchX?: number; stretchY?: number; tension?: number };
type State = 'idle' | 'wind' | 'rush' | 'ready' | 'slash' | 'recover' | 'return';
export type KnightCue = 'wind' | 'rush' | 'slash' | 'cut' | 'return' | RoyalSlashCue;
type Bounds = { left: number; right: number; top: number; bottom: number };
type Plan = { from: Point; to: Point; direction: number };
// Each frame has five actual attachment points, in 288x192 frame coordinates.
export const KNIGHT_ATTACK_PINS: readonly (readonly (readonly [number, number])[])[] = [
  [[104, 119], [124, 130], [145, 91], [158, 134], [167, 144]],
  [[107, 140], [134, 136], [160, 100], [173, 144], [184, 158]],
  [[125, 135], [137, 128], [156, 87], [156, 138], [174, 151]],
  [[116, 150], [124, 121], [145, 86], [160, 129], [169, 146]],
];
const clamp = (n: number) => Phaser.Math.Clamp(n, 0, 1);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

export function knightTip(x: number, y: number, direction: number, age: number) {
  const t = clamp((age - KNIGHT.activeStart) / (KNIGHT.activeEnd - KNIGHT.activeStart));
  const angle = -1.18 + t * 2.36;
  return { x: x + direction * (20 + Math.cos(angle) * KNIGHT.radiusX),
    y: y - 95 + Math.sin(angle) * KNIGHT.radiusY };
}

/** Only the moving sword crescent hurts; approach and return are harmless. */
export function knightSlashHits(x: number, y: number, direction: number, fromAge: number, toAge: number, body: Bounds) {
  const start = Math.max(KNIGHT.activeStart, fromAge), end = Math.min(KNIGHT.activeEnd, toAge);
  if (end < start) return false;
  const box = new Phaser.Geom.Rectangle(body.left - KNIGHT.thickness, body.top - KNIGHT.thickness,
    body.right - body.left + KNIGHT.thickness * 2, body.bottom - body.top + KNIGHT.thickness * 2);
  let previous = knightTip(x, y, direction, start);
  for (let i = 1, steps = Math.max(1, Math.ceil((end - start) / 8)); i <= steps; i++) {
    const p = knightTip(x, y, direction, mix(start, end, i / steps));
    if (Phaser.Geom.Rectangle.Contains(box, p.x, p.y) ||
      Phaser.Geom.Intersects.LineToRectangle(new Phaser.Geom.Line(previous.x, previous.y, p.x, p.y), box)) return true;
    previous = p;
  }
  return false;
}

export class EliseKnight {
  royal = false;
  readonly royalSlash: EliseRoyalSlash;
  private state: State = 'idle';
  private since = 0;
  private nextAttackAt = 1400;
  private plan?: Plan;
  private returning?: Point;
  private lastAge = 0;
  private spentHit = false;
  private cutShown = false;
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly echoes: Phaser.GameObjects.Sprite[];
  private readonly history: { pose: KnightPose; at: number }[] = [];
  private nextEchoAt = 0;

  constructor(scene: Phaser.Scene, private readonly width: number, private readonly floor: number,
    private readonly scale: number, private readonly reducedMotion: boolean) {
    this.ink = scene.add.graphics().setDepth(8);
    this.royalSlash = new EliseRoyalSlash(scene, width, floor, reducedMotion);
    this.echoes = Array.from({ length: 9 }, () => scene.add.sprite(0, 0, ELISE_KNIGHT_TEXTURE)
      .setOrigin(.5, 187 / 192).setScale(scale).setTint(0xa79376).setDepth(5.7).setVisible(false));
  }

  get attacking() { return this.state !== 'idle' || this.royalSlash.attacking; }
  get direction() { return this.royal ? this.royalSlash.direction : this.plan?.direction ?? 1; }

  update(now: number, player: Point, home: KnightHome, canStart = true): KnightCue | undefined {
    if (this.royal) {
      if (this.royalSlash.attacking) {
        const cue = this.royalSlash.update(now, player);
        if (!this.royalSlash.attacking) this.nextAttackAt = now + KNIGHT.rest;
        return cue;
      }
      if (!canStart || now < this.nextAttackAt || Math.abs(player.x - home.x) > 1700) return;
      this.royalSlash.start(now, player, home);
      return 'royalWind';
    }
    if (this.state === 'idle') {
      if (!canStart || now < this.nextAttackAt || Math.abs(player.x - home.x) > 1250) return;
      const direction = Math.sign(player.x - home.x) || home.direction;
      this.plan = { from: { x: home.x, y: home.y }, direction,
        to: { x: Phaser.Math.Clamp(player.x - direction * 180, 105, this.width - 105),
          y: Phaser.Math.Clamp(player.y, this.floor - 550, this.floor - 8) } };
      this.state = 'wind'; this.since = now; this.spentHit = false; this.cutShown = false;
      return 'wind';
    }
    const durations = { wind: KNIGHT.wind, rush: KNIGHT.rush, ready: KNIGHT.ready,
      slash: KNIGHT.slash, recover: KNIGHT.recover, return: KNIGHT.return };
    if (this.state === 'slash' && !this.cutShown && now - this.since >= KNIGHT.activeStart) {
      this.cutShown = true;
      return 'cut';
    }
    if (now - this.since < durations[this.state]) return;
    const previous = this.state;
    this.since = now; this.lastAge = 0;
    if (previous === 'wind') { this.state = 'rush'; return 'rush'; }
    if (previous === 'rush') { this.state = 'ready'; return; }
    if (previous === 'ready') { this.state = 'slash'; return 'slash'; }
    if (previous === 'slash') { this.state = 'recover'; return; }
    if (previous === 'recover') {
      this.returning = { ...this.plan!.to }; this.state = 'return'; return 'return';
    }
    this.state = 'idle'; this.plan = undefined; this.nextAttackAt = now + KNIGHT.rest;
  }

  hits(now: number, body: Bounds) {
    if (this.royal) return this.royalSlash.hits(now, body);
    if (this.state !== 'slash' || this.spentHit || !this.plan) return false;
    const age = now - this.since, from = this.lastAge;
    this.lastAge = age;
    const { to, direction } = this.plan;
    if (!knightSlashHits(to.x, to.y, direction, from, age, body)) return false;
    this.spentHit = true;
    return true;
  }

  pose(now: number, home: KnightHome): KnightPose | undefined {
    if (this.royal) return this.royalSlash.pose(now, home);
    const p = this.plan;
    if (!p || this.state === 'idle') return;
    const age = now - this.since, direction = p.direction;
    const from = { x: p.from.x - direction * 74, y: p.from.y - 42 };
    if (this.state === 'wind') {
      const t = smooth(clamp(age / (KNIGHT.wind * .78))), coil = clamp(age / KNIGHT.wind);
      const tremble = this.reducedMotion ? 0 : Math.sin(age * .12) * coil ** 5 * 2.5;
      return { x: mix(p.from.x, from.x, t) + tremble, y: mix(p.from.y, from.y, t),
        direction, angle: -direction * .21 * t, frame: 0,
        stretchX: 1 - coil * .13, stretchY: 1 + coil * .12, tension: coil * .7 };
    }
    if (this.state === 'rush') {
      const t = clamp(age / KNIGHT.rush);
      const travel = t < .2 ? .16 * (t / .2) ** 2 : .16 + .84 * (1 - (1 - (t - .2) / .8) ** 2);
      return { x: mix(from.x, p.to.x - direction * 32, travel),
        y: mix(from.y, p.to.y, travel) - Math.sin(t * Math.PI) * 38,
        direction, angle: direction * .2 * Math.sin(t * Math.PI), frame: 1,
        stretchX: 1 + .28 * Math.sin(t * Math.PI), stretchY: 1 - .18 * Math.sin(t * Math.PI), tension: 1 };
    }
    if (this.state === 'ready') {
      const t = clamp(age / KNIGHT.ready), brake = Math.cos(t * Math.PI * 2) * (1 - t) ** 2;
      return { ...p.to, x: p.to.x - direction * 32 * brake, direction, frame: 0,
        angle: -direction * (.12 + .14 * t), stretchX: 1 - .14 * (1 - t),
        stretchY: 1 + .09 * (1 - t), tension: 1 };
    }
    if (this.state === 'return') {
      const t = clamp(age / KNIGHT.return), r = this.returning!;
      const pull = t < .72 ? 1 - (1 - t / .72) ** 3 : 1;
      const settle = t < .72 ? 0 : Math.sin((t - .72) / .28 * Math.PI * 2) * (1 - t) * 60;
      return { x: mix(r.x, home.x, pull) + direction * settle,
        y: mix(r.y, home.y, pull) - Math.sin(pull * Math.PI) * 115 - settle * .4,
        direction: t < .5 ? Math.sign(home.x - r.x) || direction : home.direction,
        angle: mix(-direction * .22, home.angle, pull), frame: 3,
        stretchX: 1 - Math.sin(pull * Math.PI) * .1, stretchY: 1 + Math.sin(pull * Math.PI) * .15, tension: 1 - t };
    }
    const cut = clamp((age - KNIGHT.activeStart) / (KNIGHT.activeEnd - KNIGHT.activeStart));
    const recoil = this.state === 'recover' ? Math.exp(-age / 55) * Math.sin(age / 30) : 0;
    return { ...p.to, direction, frame: this.state === 'slash' ? 2 : 3,
      angle: this.state === 'slash' ? direction * mix(-.24, .22, 1 - (1 - cut) ** 3) : direction * recoil * .08,
      stretchX: this.state === 'slash' ? 1 + Math.sin(cut * Math.PI) * .2 : 1 + recoil * .08,
      stretchY: this.state === 'slash' ? 1 - Math.sin(cut * Math.PI) * .13 : 1 - recoil * .06,
      tension: this.state === 'slash' ? 1 - cut * .4 : .4 };
  }

  cancel(now: number) {
    this.royalSlash.cancel();
    this.state = 'idle'; this.plan = undefined; this.history.length = 0;
    this.nextAttackAt = now + 1400;
    this.ink.clear(); this.echoes.forEach(e => e.setVisible(false));
  }

  draw(now: number, home: KnightHome) {
    if (this.royal) {
      this.ink.clear(); this.echoes.forEach(e => e.setVisible(false));
      this.royalSlash.draw(now); return;
    }
    const g = this.ink.clear(), p = this.plan, pose = this.pose(now, home), age = now - this.since;
    while (this.history.length && now - this.history[0].at > 240) this.history.shift();
    if (pose && (this.state === 'rush' || this.state === 'return') && now >= this.nextEchoAt) {
      this.history.push({ pose, at: now });
      if (this.history.length > this.echoes.length) this.history.shift();
      this.nextEchoAt = now + (this.reducedMotion ? 100 : 18);
    }
    this.echoes.forEach((echo, i) => {
      const saved = this.history[i]; echo.setVisible(Boolean(saved));
      if (saved) echo.setPosition(saved.pose.x, saved.pose.y).setTexture(this.royal ? PAPER_ART.knight : ELISE_KNIGHT_TEXTURE,
        saved.pose.frame + (this.royal ? 1 : 0))
        .setFlipX(saved.pose.direction < 0).setRotation(saved.pose.angle)
        .setScale(this.scale * (this.reducedMotion ? 1 : saved.pose.stretchX ?? 1),
          this.scale * (this.reducedMotion ? 1 : saved.pose.stretchY ?? 1))
        .setAlpha((this.reducedMotion ? .06 : .4) * (1 - (now - saved.at) / 240) ** 1.4);
    });
    if (!p || !pose) return;
    if (this.state === 'wind') {
      const charge = clamp(age / KNIGHT.wind), tx = p.to.x + p.direction * 180;
      g.lineStyle(2.5, 0xa84e39, .35 + charge * .45).lineBetween(pose.x, pose.y - 95, tx, p.to.y - 70);
      g.lineStyle(2, 0xe6bc7a, .65).lineBetween(pose.x, pose.y - 97, tx, p.to.y - 72);
      g.lineStyle(3, 0xa84e39, .55 + charge * .35).strokeEllipse(tx, p.to.y - 3, 135, 20);
      const radius = 70 * (1 - charge) + 13;
      g.lineStyle(3, 0xa16b43, .4 + charge * .5).strokeCircle(pose.x, pose.y - 125, radius);
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4 + now / 700;
        const x = pose.x + Math.cos(angle) * radius, y = pose.y - 125 + Math.sin(angle) * radius;
        g.fillStyle(0xf4dfb0, .9).fillTriangle(x - 4, y, x + 4, y, x, y - 9);
        g.lineStyle(2, 0x8f7048, charge).lineBetween(x, y, x + Math.cos(angle) * 15, y + Math.sin(angle) * 15);
      }
    }
    if (this.state === 'rush') {
      const dx = p.to.x - p.from.x, dy = p.to.y - p.from.y, length = Math.hypot(dx, dy) || 1;
      const ux = dx / length, uy = dy / length, nx = -uy, ny = ux;
      const x = pose.x, y = pose.y - 90, tail = Math.min(350, length * .9);
      g.fillStyle(0x66513a, .35).fillTriangle(x + nx * 35, y + ny * 35, x - nx * 35, y - ny * 35,
        x - ux * tail, y - uy * tail);
      g.fillStyle(0xfff0cd, .8).fillTriangle(x + nx * 13, y + ny * 13, x - nx * 13, y - ny * 13,
        x - ux * tail * .85, y - uy * tail * .85);
      for (let i = -2; i <= 2; i++) {
        const offset = i * 26;
        g.lineStyle(i === 0 ? 5 : 2, i % 2 ? 0x6e5b46 : 0xf5e3b6, .8)
          .lineBetween(x - ux * tail + nx * offset, y - uy * tail + ny * offset,
            x - ux * 30 + nx * offset, y - uy * 30 + ny * offset);
      }
      const launch = clamp(age / KNIGHT.rush);
      g.lineStyle(5 * (1 - launch), 0xcfaa70, 1 - launch)
        .strokeEllipse(p.from.x, p.from.y - 105, 30 + launch * 150, 70 + launch * 110);
    }
    if (this.state === 'ready') {
      const t = clamp(age / KNIGHT.ready), alpha = 1 - t;
      g.lineStyle(4 * alpha, 0xc49a65, alpha).strokeEllipse(p.to.x, p.to.y - 4, 90 + t * 200, 12 + t * 24);
      for (let i = 0; i < 9; i++) {
        const spread = (i - 4) * .24, length = 20 + t * (40 + i % 3 * 24);
        const x = p.to.x - p.direction * Math.cos(spread) * length, y = p.to.y - Math.abs(Math.sin(spread)) * length - 5;
        g.fillStyle(i % 2 ? 0xb8a58b : 0xf3e5c8, alpha * .8)
          .fillTriangle(x, y, x - p.direction * 14, y - 7, x - p.direction * 25, y + 3);
      }
      const glint = Math.sin(t * Math.PI) ** 4;
      g.lineStyle(3, 0xfff1c4, glint).lineBetween(pose.x - 24, pose.y - 145, pose.x + 24, pose.y - 145);
      g.lineBetween(pose.x, pose.y - 169, pose.x, pose.y - 121);
    }
    if (this.state !== 'slash' && this.state !== 'recover') return;
    const slashAge = this.state === 'recover' ? KNIGHT.slash + age : age;
    if (slashAge < KNIGHT.activeStart) return;
    const progress = clamp((slashAge - KNIGHT.activeStart) / (KNIGHT.activeEnd - KNIGHT.activeStart));
    const head = -1.18 + progress * 2.36, fade = clamp((slashAge - KNIGHT.activeEnd - 45) / 230);
    const alpha = (1 - fade) ** 1.5;
    const ribbon = (width: number, color: number) => {
      const outer: Phaser.Math.Vector2[] = [], inner: Phaser.Math.Vector2[] = [];
      const arc = Math.min(2.36, .45 + progress * 2.1);
      for (let i = 0; i <= 32; i++) {
        const t = i / 32, angle = head - (1 - t) * arc, spread = Math.sin(t * Math.PI) ** .7 * width;
        outer.push(new Phaser.Math.Vector2(p.to.x + p.direction * (20 + Math.cos(angle) * (KNIGHT.radiusX + spread)),
          p.to.y - 95 + Math.sin(angle) * (KNIGHT.radiusY + spread)));
        inner.push(new Phaser.Math.Vector2(p.to.x + p.direction * (20 + Math.cos(angle) * (KNIGHT.radiusX - spread)),
          p.to.y - 95 + Math.sin(angle) * (KNIGHT.radiusY - spread)));
      }
      g.fillStyle(color, alpha).fillPoints(outer.concat(inner.reverse()), true);
    };
    ribbon(52, 0x3d3026); ribbon(42, 0xbc8e4e); ribbon(28, 0xf1c684); ribbon(13, 0xfff5da);
    const impactAge = slashAge - KNIGHT.activeStart, t = impactAge / 1000;
    const cx = p.to.x + p.direction * 165, cy = p.to.y - 58;
    // The first frames read as a sharp contact; then real-looking paper shards fall away.
    const flash = this.reducedMotion ? 0 : Math.max(0, 1 - impactAge / 105) ** 2;
    if (flash > 0) {
      const star = [[-150, 0], [-17, -9], [-30, -78], [8, -17], [142, -50],
        [20, 8], [55, 92], [-8, 20]].map(([x, y]) => new Phaser.Math.Vector2(cx + p.direction * x * flash, cy + y * flash));
      g.fillStyle(0xfff4d4, flash).fillPoints(star, true);
      g.lineStyle(6 * flash, 0x513b26, flash).lineBetween(cx - p.direction * 80, cy - 145, cx + p.direction * 80, cy + 88);
      g.lineStyle(3 * flash, 0xfff9e3, flash).lineBetween(cx - p.direction * 80, cy - 145, cx + p.direction * 80, cy + 88);
    }
    const count = this.reducedMotion ? 5 : 19, shardsAlpha = Math.max(0, 1 - impactAge / 430);
    for (let i = 0; i < count; i++) {
      const a = i * 2.399, speed = 150 + i % 5 * 55;
      const x = cx + (Math.cos(a) * speed + p.direction * 100) * t;
      const y = cy + Math.sin(a) * speed * t + 460 * t * t;
      const size = (4 + i % 3 * 2) * shardsAlpha, spin = a + t * (i % 2 ? 8 : -8);
      const vx = Math.cos(spin) * size, vy = Math.sin(spin) * size;
      g.fillStyle(i % 3 ? 0xf4dfb6 : 0x6c5038, shardsAlpha).fillTriangle(x + vx, y + vy,
        x - vy * .6, y + vx * .6, x - vx, y - vy);
    }
  }
}
