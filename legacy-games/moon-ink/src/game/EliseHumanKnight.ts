import Phaser from 'phaser';
import { HUMAN_KNIGHT_TEXTURE } from './ElisePastArt';

export const HUMAN_FLURRY = { wind: 1100, count: 24, batch: 3, step: 100, grow: 42,
  activeStart: 10, activeEnd: 100, recover: 550, afterglow: 540, halfWidth: 13, safeHalf: 125, safeHeight: 210 } as const;
type Point = { x: number; y: number };
type Bounds = { left: number; right: number; top: number; bottom: number };
export type HumanKnightPose = { frame: number; direction: number; stretchX: number; stretchY: number };
export type HumanKnightCue = 'humanWind' | 'humanCut';
export type MemoryCut = { from: Point; to: Point; halfWidth: number; index: number; at: number };
const clamp = (n: number) => Phaser.Math.Clamp(n, 0, 1);

/** Clip an infinite straight sword line at the room's four actual edges. */
export function memoryLine(point: Point, angle: number, width: number, floor: number) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let low = -Infinity, high = Infinity;
  for (const [p, d, min, max] of [[point.x, dx, 0, width], [point.y, dy, 0, floor]]) {
    if (Math.abs(d) < 1e-8) { if (p < min || p > max) return; continue; }
    const a = (min - p) / d, b = (max - p) / d;
    low = Math.max(low, Math.min(a, b)); high = Math.min(high, Math.max(a, b));
  }
  if (high - low < 180) return;
  return { from: { x: point.x + dx * low, y: point.y + dy * low },
    to: { x: point.x + dx * high, y: point.y + dy * high } };
}

function touches(ray: { from: Point; to: Point }, body: Bounds, half: number) {
  const box = new Phaser.Geom.Rectangle(body.left - half, body.top - half,
    body.right - body.left + half * 2, body.bottom - body.top + half * 2);
  return Phaser.Geom.Rectangle.Contains(box, ray.from.x, ray.from.y) ||
    Phaser.Geom.Intersects.LineToRectangle(new Phaser.Geom.Line(ray.from.x, ray.from.y, ray.to.x, ray.to.y), box);
}

/** Damage follows the advertised ray as it opens; old scars and warning lines never hurt. */
export function memoryCutHits(ray: MemoryCut, now: number, body: Bounds) {
  const age = now - ray.at;
  if (age < HUMAN_FLURRY.activeStart || age > HUMAN_FLURRY.activeEnd) return false;
  const progress = 1 - (1 - clamp(age / HUMAN_FLURRY.grow)) ** 3;
  return touches({ from: ray.from, to: { x: ray.from.x + (ray.to.x - ray.from.x) * progress,
    y: ray.from.y + (ray.to.y - ray.from.y) * progress } }, body, ray.halfWidth);
}

/** A seeded field is immutable once shown. Its reachable ground gap is protected from every blade. */
export function memoryField(width: number, floor: number, playerX: number, seed: number) {
  let state = seed | 0;
  const random = () => { state = Math.imul(state ^ state >>> 16, 0x45d9f3b); state = Math.imul(state ^ state >>> 16, 0x45d9f3b);
    return ((state ^= state >>> 16) >>> 0) / 4294967296; };
  const side = random() < .5 ? -1 : 1, offset = 210 + random() * 110;
  const preferred = playerX + side * offset;
  const safeX = Phaser.Math.Clamp(preferred < 175 || preferred > width - 175 ? playerX - side * offset : preferred, 175, width - 175);
  const safe = { left: safeX - HUMAN_FLURRY.safeHalf, right: safeX + HUMAN_FLURRY.safeHalf,
    top: floor - HUMAN_FLURRY.safeHeight, bottom: floor + 10 };
  const lines: Omit<MemoryCut, 'at'>[] = [];
  for (let tries = 0; tries < 1200 && lines.length < HUMAN_FLURRY.count; tries++) {
    const groundThreat = lines.length < 6;
    const point = { x: groundThreat ? Phaser.Math.Clamp(playerX + (random() - .5) * 260, 30, width - 30) : 40 + random() * (width - 80),
      y: groundThreat ? floor - 40 - random() * 110 : 50 + random() * (floor - 100) };
    const angle = (random() - .5) * Math.PI;
    const ray = memoryLine(point, angle, width, floor);
    if (!ray || touches(ray, safe, HUMAN_FLURRY.halfWidth + 20)) continue;
    if (lines.some(old => Math.abs(old.from.x - ray.from.x) + Math.abs(old.from.y - ray.from.y) < 65 &&
      Math.abs(old.to.x - ray.to.x) + Math.abs(old.to.y - ray.to.y) < 65)) continue;
    // Alternate blade direction while keeping exactly the same segment and warning endpoints.
    lines.push({ from: lines.length % 2 ? ray.to : ray.from, to: lines.length % 2 ? ray.from : ray.to,
      halfWidth: HUMAN_FLURRY.halfWidth, index: lines.length });
  }
  return { lines, safeX };
}

/** A grounded human swordsman conducts eight rapid triplets across the room. */
export class EliseHumanKnight {
  private state: 'idle' | 'wind' | 'cut' | 'recover' = 'idle';
  private since = 0;
  private cycle = 0;
  private group = -1;
  private facing = 1;
  private rays: MemoryCut[] = [];
  private readonly spentGroups = new Set<number>();
  private safeX = 0;
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly ghosts: Phaser.GameObjects.Sprite[];
  private readonly echoes: { frame: number; at: number }[] = [];

  constructor(scene: Phaser.Scene, private readonly width: number, private readonly floor: number,
    private readonly scale: number, private readonly reducedMotion: boolean) {
    this.ink = scene.add.graphics().setDepth(14);
    this.ghosts = Array.from({ length: 4 }, () => scene.add.sprite(0, 0, HUMAN_KNIGHT_TEXTURE)
      .setOrigin(.5, 187 / 192).setScale(scale).setDepth(6.1).setTint(0xa66a67).setVisible(false));
  }
  get attacking() { return this.state !== 'idle'; }
  get direction() { return this.facing; }
  get impactGroup() { return this.group; }

  update(now: number, playerX: number, canStart: boolean): HumanKnightCue | undefined {
    if (this.state === 'idle') {
      if (!canStart) return;
      const field = memoryField(this.width, this.floor, playerX, 0x534f + ++this.cycle * 7919);
      this.rays = field.lines.map(line => ({ ...line, at: now + HUMAN_FLURRY.wind + Math.floor(line.index / HUMAN_FLURRY.batch) * HUMAN_FLURRY.step }));
      this.safeX = field.safeX; this.spentGroups.clear(); this.echoes.length = 0;
      this.since = now; this.group = -1; this.state = 'wind';
      this.facing = Math.sign(playerX - this.width * .27) || 1;
      return 'humanWind';
    }
    if (this.state === 'wind' || this.state === 'cut') {
      const age = now - this.rays[0].at;
      if (age >= 0) {
        const group = Math.min(Math.floor(age / HUMAN_FLURRY.step), Math.ceil(this.rays.length / HUMAN_FLURRY.batch) - 1);
        if (group > this.group) {
          this.group = group; this.state = 'cut';
          this.echoes.unshift({ frame: 2 + group % 3, at: now }); this.echoes.length = Math.min(this.echoes.length, 4);
          return 'humanCut';
        }
      }
      if (now >= this.rays[this.rays.length - 1].at + HUMAN_FLURRY.activeEnd) { this.state = 'recover'; this.since = now; }
    } else if (now - this.since >= HUMAN_FLURRY.recover) { this.state = 'idle'; this.rays = []; this.echoes.length = 0; }
  }

  hits(now: number, body: Bounds) {
    if (this.state !== 'cut') return false;
    const ray = this.rays.find(ray => !this.spentGroups.has(Math.floor(ray.index / HUMAN_FLURRY.batch)) && memoryCutHits(ray, now, body));
    if (!ray) return false;
    this.spentGroups.add(Math.floor(ray.index / HUMAN_FLURRY.batch));
    return true;
  }
  pose(now: number): HumanKnightPose | undefined {
    if (!this.attacking) return;
    const t = this.state === 'wind' ? clamp((now - this.since) / HUMAN_FLURRY.wind) : 1;
    const snap = this.state === 'cut' ? Math.max(0, 1 - (now - this.rays[this.group * HUMAN_FLURRY.batch].at) / HUMAN_FLURRY.step) : 0;
    return { frame: this.state === 'wind' ? t < .55 ? 0 : 1 : this.state === 'cut' ? 2 + this.group % 3 : 5,
      direction: this.facing, stretchX: this.reducedMotion ? 1 : 1 - t * .035 + snap * .1,
      stretchY: this.reducedMotion ? 1 : 1 + t * .025 - snap * .065 };
  }
  cancel() { this.state = 'idle'; this.rays = []; this.echoes.length = 0; this.spentGroups.clear(); this.ink.clear(); this.ghosts.forEach(g => g.setVisible(false)); }

  draw(now: number) {
    const g = this.ink.clear();
    this.ghosts.forEach((ghost, i) => {
      const echo = this.echoes[i], age = echo ? now - echo.at : Infinity;
      ghost.setVisible(!this.reducedMotion && age > 12 && age < 230 && this.attacking);
      if (echo) ghost.setFrame(echo.frame).setPosition(this.width * .27 - this.facing * (age * .08 + i * 6), this.floor)
        .setAlpha(Math.max(0, 1 - age / 230) * .2).setFlipX(this.facing < 0);
    });
    if (!this.attacking) return;
    for (const ray of this.rays) {
      const age = now - ray.at, dx = ray.to.x - ray.from.x, dy = ray.to.y - ray.from.y;
      const length = Math.hypot(dx, dy), nx = -dy / length, ny = dx / length;
      if (age < 0) {
        const t = clamp((now - this.since) / HUMAN_FLURRY.wind), locked = t > .8;
        g.lineStyle(ray.halfWidth * 2, 0x98413e, .035 + t * .035).lineBetween(ray.from.x, ray.from.y, ray.to.x, ray.to.y);
        g.lineStyle(locked ? 3.5 : 2.5, 0xb9333b, .6 + t * .35).lineBetween(ray.from.x, ray.from.y, ray.to.x, ray.to.y);
        for (const end of [ray.from, ray.to]) {
          g.lineStyle(2, 0xcc544c, .75).lineBetween(end.x - nx * 11, end.y - ny * 11, end.x + nx * 11, end.y + ny * 11);
        }
        continue;
      }
      if (age > HUMAN_FLURRY.afterglow) continue;
      const front = .08 + .92 * (1 - (1 - clamp(age / HUMAN_FLURRY.grow)) ** 3);
      const fade = 1 - clamp((age - HUMAN_FLURRY.activeEnd) / (HUMAN_FLURRY.afterglow - HUMAN_FLURRY.activeEnd));
      for (const [size, color] of [[1.6, 0x502c36], [1.18, 0x923b45], [.82, 0xe19b87], [.27, 0xfff2d5]]) {
        const w = ray.halfWidth * size * (age < 80 ? 1.2 : fade), tipX = ray.from.x + dx * front, tipY = ray.from.y + dy * front;
        const p = [[ray.from.x, ray.from.y], [ray.from.x + dx * front * .12 + nx * w, ray.from.y + dy * front * .12 + ny * w],
          [ray.from.x + dx * front * .88 + nx * w * .7, ray.from.y + dy * front * .88 + ny * w * .7], [tipX, tipY],
          [ray.from.x + dx * front * .88 - nx * w * .7, ray.from.y + dy * front * .88 - ny * w * .7],
          [ray.from.x + dx * front * .12 - nx * w, ray.from.y + dy * front * .12 - ny * w]]
          .map(([x, y]) => new Phaser.Math.Vector2(x, y));
        g.fillStyle(color, fade).fillPoints(p, true);
      }
      for (let i = 0; i < (this.reducedMotion ? 3 : 7); i++) {
        const u = (i + .5) / 7 * front, scatter = Math.sin(i * 2.4 + ray.index) * age * .14;
        const x = ray.from.x + dx * u + nx * scatter, y = ray.from.y + dy * u + ny * scatter + age * age * .0002;
        const s = (2 + i % 3) * fade;
        g.fillStyle(i % 2 ? 0xf0d8b1 : 0xa45555, fade * .8).fillTriangle(x, y - s * 2, x + s, y, x - s, y + s);
      }
    }
    // A local sword arc ties the remote cuts to a grounded, physical swing.
    if (this.state === 'cut') {
      const p = clamp((now - this.rays[this.group * HUMAN_FLURRY.batch].at) / HUMAN_FLURRY.step), alpha = Math.sin(p * Math.PI);
      const x = this.width * .27, y = this.floor - 140, angle = -.9 + p * 1.8;
      g.lineStyle(9 * alpha + .1, 0xe0bd95, alpha * .7).beginPath();
      for (let i = 0; i < 12; i++) {
        const a = angle - i * .08, px = x + this.facing * Math.cos(a) * 155, py = y + Math.sin(a) * 140;
        if (i) g.lineTo(px, py); else g.moveTo(px, py);
      }
      g.strokePath();
    }
  }
}
