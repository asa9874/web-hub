import Phaser from 'phaser';
import type { KnightHome } from './EliseKnight';

export const ELISE_SAINT_TEXTURE = 'elise-paper-saint-prayer';
export const SAINT = {
  pray: 960, lock: 320, fall: 100, beam: 340, fade: 560,
  halfWidth: 64, activeStart: 20, activeEnd: 220,
} as const;
export const ROYAL_SAINT = { spacing: 360, halfWidth: 52, firstPray: 900, nextPray: 620, beam: 280, between: 180 } as const;
type SaintStage = 'idle' | 'pray' | 'fall' | 'beam' | 'fade';
/** Shift one uniform lattice by a third of its spacing for each simultaneous volley. */
export function saintWaveColumns(width: number, wave: number) {
  const spacing = ROYAL_SAINT.spacing, offset = (spacing * .5 + wave * spacing / 3) % spacing;
  const columns: number[] = [], margin = ROYAL_SAINT.halfWidth + 8;
  for (let x = offset; x < width; x += spacing) if (x >= margin && x <= width - margin) columns.push(x);
  return columns;
}
export type SaintPose = KnightHome & { frame: number; stretchX: number; stretchY: number; tension: number };
export type SaintCue = 'saintPray' | 'saintLock' | 'saintFall' | 'saintImpact';
type Bounds = { left: number; right: number; top: number; bottom: number };
const clamp = (n: number) => Phaser.Math.Clamp(n, 0, 1);
// Actual head, shoulders and wrists in the two normalized 192x156 poses.
export const SAINT_PRAYER_PINS: readonly (readonly (readonly [number, number])[])[] = [
  [[83, 84], [92, 89], [98, 51], [101, 90], [109, 85]],
  [[72, 80], [84, 85], [98, 51], [109, 94], [111, 84]],
];

/** Tracked single column in phase one; three shifted, simultaneous lattices in phase two. */
export class EliseSaint {
  royal = false;
  private state: SaintStage = 'idle';
  private since = 0;
  private locked = false;
  private spentHit = false;
  private direction = 1;
  private targetX = 0;
  private wave = 0;
  private columns: number[] = [];
  private readonly scars: { columns: number[]; since: number }[] = [];
  private readonly aura: Phaser.GameObjects.Graphics;
  private readonly light: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, private readonly width: number, private readonly floor: number,
    private readonly reducedMotion: boolean) {
    this.aura = scene.add.graphics().setDepth(6.2);
    this.light = scene.add.graphics().setDepth(10.2);
  }

  get attacking() { return this.state !== 'idle'; }
  get impactX() { return this.targetX; }
  get beamXs(): readonly number[] { return this.royal ? this.columns : [this.targetX]; }
  private get prayTime() { return this.royal ? this.wave === 0 ? ROYAL_SAINT.firstPray : ROYAL_SAINT.nextPray : SAINT.pray; }
  private get beamTime() { return this.royal ? ROYAL_SAINT.beam : SAINT.beam; }

  private beginPrayer(now: number, playerX: number) {
    this.state = 'pray'; this.since = now; this.locked = false; this.spentHit = false;
    if (this.royal) {
      this.columns = saintWaveColumns(this.width, this.wave);
      this.targetX = this.columns.reduce((nearest, x) => Math.abs(x - playerX) < Math.abs(nearest - playerX) ? x : nearest, this.columns[0]);
    } else this.targetX = Phaser.Math.Clamp(playerX, 10, this.width - 10);
  }

  update(now: number, player: { x: number }, home: KnightHome, canStart: boolean): SaintCue | undefined {
    if (this.state === 'idle') {
      if (!canStart || Math.abs(player.x - home.x) > 1700) return;
      this.wave = 0; this.scars.length = 0;
      this.direction = Math.sign(player.x - home.x) || home.direction;
      this.beginPrayer(now, player.x);
      return 'saintPray';
    }
    const age = now - this.since;
    if (this.state === 'pray') {
      if (age < this.prayTime - SAINT.lock) {
        if (!this.royal) this.targetX = Phaser.Math.Clamp(player.x, 10, this.width - 10);
      } else if (!this.locked) { this.locked = true; return 'saintLock'; }
      if (age >= this.prayTime) { this.state = 'fall'; this.since = now; return 'saintFall'; }
    } else if (this.state === 'fall' && age >= SAINT.fall) {
      this.state = 'beam'; this.since = now;
      return 'saintImpact';
    } else if (this.state === 'beam' && age >= this.beamTime) {
      this.state = 'fade'; this.since = now;
    } else if (this.state === 'fade') {
      if (this.royal && this.wave < 2 && age >= ROYAL_SAINT.between) {
        this.scars.push({ columns: this.columns.slice(), since: this.since });
        this.wave++; this.beginPrayer(now, player.x);
        return 'saintPray';
      }
      if (age >= SAINT.fade) this.state = 'idle';
    }
  }

  pose(now: number, home: KnightHome): SaintPose | undefined {
    if (this.state === 'idle') return;
    const age = now - this.since;
    const charge = this.state === 'pray' ? clamp(age / this.prayTime) : 1;
    const release = this.state === 'fall' ? clamp(age / SAINT.fall) : 1;
    const fade = this.state === 'fade' ? 1 - clamp(age / SAINT.fade) : 1;
    return { x: home.x, y: home.y - (this.state === 'pray' ? charge * 18 : (20 + Math.sin(release * Math.PI) * 8) * fade),
      direction: this.direction, angle: this.reducedMotion ? 0 : home.angle * .3 - this.direction * charge * .025 * fade,
      frame: this.state === 'pray' ? 0 : 1,
      stretchX: this.reducedMotion ? 1 : 1 - charge * .035 * fade,
      stretchY: this.reducedMotion ? 1 : 1 + charge * .04 * fade,
      tension: .2 + charge * .45 * fade };
  }

  hits(now: number, body: Bounds) {
    if (this.state !== 'beam' || this.spentHit) return false;
    const age = now - this.since;
    if (age < SAINT.activeStart || age > SAINT.activeEnd) return false;
    const half = (this.royal ? ROYAL_SAINT.halfWidth : SAINT.halfWidth) * (1 - (1 - clamp(age / 45)) ** 3);
    if (body.bottom < 0 || body.top > this.floor) return false;
    const column = this.beamXs.find(x => body.right >= x - half && body.left <= x + half);
    if (column === undefined) return false;
    this.targetX = column;
    this.spentHit = true;
    return true;
  }

  cancel() { this.state = 'idle'; this.columns = []; this.scars.length = 0; this.aura.clear(); this.light.clear(); }

  private star(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number, alpha: number, color = 0xfff4cc) {
    const points = [[0, -size], [size * .22, -size * .22], [size, 0], [size * .22, size * .22],
      [0, size], [-size * .22, size * .22], [-size, 0], [-size * .22, -size * .22]]
      .map(([dx, dy]) => new Phaser.Math.Vector2(x + dx, y + dy));
    g.fillStyle(color, alpha).fillPoints(points, true);
  }

  draw(now: number, home: KnightHome) {
    const aura = this.aura.clear(), g = this.light.clear(), pose = this.pose(now, home);
    if (!pose) return;
    const age = now - this.since;
    const fade = this.state === 'fade' ? (1 - clamp(age / SAINT.fade)) ** 1.5 : 1;
    const charge = this.state === 'pray' ? clamp(age / this.prayTime) : 1;
    const hx = pose.x, hy = pose.y - 150;
    // Light concentrates at the prayer book and the existing folded paper halo.
    aura.fillStyle(0xf0cd89, .1 * fade).fillEllipse(hx, hy, 195 + charge * 20, 250);
    aura.lineStyle(2.5, 0xb38b51, (.25 + charge * .45) * fade).strokeCircle(hx, hy - 15, 63 + charge * 10);
    aura.lineStyle(2, 0xffefc1, .85 * fade).strokeCircle(hx, hy - 15, 58 + charge * 10);
    for (let i = 0; i < (this.reducedMotion ? 4 : 9); i++) {
      const a = i * Math.PI * 2 / 9 + now / 1500, r = 91 - charge * 12;
      this.star(aura, hx + Math.cos(a) * r, hy - 15 + Math.sin(a) * r, 4 + i % 3, .7 * fade);
    }
    this.star(g, hx, pose.y - 83, 8 + charge * 8, .9 * fade);

    while (this.scars.length && now - this.scars[0].since >= SAINT.fade) this.scars.shift();
    for (const scar of this.scars) for (const x of scar.columns) this.drawColumn(g, now, x, now - scar.since, 'fade');
    for (const x of this.beamXs) this.drawColumn(g, now, x, age, this.state);
  }

  private drawColumn(g: Phaser.GameObjects.Graphics, now: number, x: number, age: number, phase: SaintStage) {
    const floor = this.floor, fade = phase === 'fade' ? (1 - clamp(age / SAINT.fade)) ** 1.5 : 1;
    const charge = phase === 'pray' ? clamp(age / this.prayTime) : 1;
    const scale = this.royal ? ROYAL_SAINT.halfWidth / SAINT.halfWidth : 1;
    if (phase === 'pray') {
      const pulse = this.reducedMotion ? 1 : .8 + Math.sin(age / 57) * .2;
      const half = this.royal ? ROYAL_SAINT.halfWidth : SAINT.halfWidth;
      g.fillStyle(0xd9b374, (.08 + charge * .08) * pulse).fillEllipse(x, floor - 2, half * 2, 24);
      g.lineStyle(4, 0x8d7046, .7).strokeEllipse(x, floor - 3, half * 2, 22);
      g.lineStyle(2.5, 0xffe8af, .9).strokeEllipse(x, floor - 4, half * 2 - 7, 18);
      g.lineStyle(2, 0xc59b59, .45 + charge * .35).lineBetween(x, 0, x, floor - 25);
      for (const side of [-1, 1]) {
        const edge = x + side * half;
        g.lineStyle(this.locked ? 3 : 1.5, 0xa27a42, this.locked ? .78 : .3).lineBetween(edge, floor - 145, edge, floor - 9);
        for (let i = 0; i < 7; i++) {
          const u = ((age / 650) + i / 7) % 1;
          this.star(g, edge + Math.sin(i * 2.4) * 10, floor - 15 - u * (100 + charge * 90),
            (2 + u * 4) * charge, (1 - u) * .8, 0xc9a365);
        }
      }
      const contract = this.locked ? 1 - clamp((age - (this.prayTime - SAINT.lock)) / SAINT.lock) : 1;
      g.lineStyle(2, 0xf0d096, .8).strokeEllipse(x, floor - 3, half * 2 + contract * 100, 24 + contract * 14);
      return;
    }

    const fall = phase === 'fall' ? clamp(age / SAINT.fall) : 1;
    const tipY = -80 + (floor + 80) * fall ** 2;
    const beamFade = phase === 'fade' ? (1 - clamp(age / 260)) ** 2 : 1;
    // Contact keeps the full pillar visible during hit-stop, with a short width recoil.
    const grow = phase === 'beam' ? 1 + .2 * Math.exp(-age / 60) * Math.cos(age / 55)
      : phase === 'fall' ? .45 + fall * .55 : 1;
    // The pillar is a tapered, fractured light shape rather than a rectangular overlay.
    for (const [width, color, alpha] of [[140, 0xc49d62, .13], [92, 0xd9b471, .5],
      [76, 0x9e7b43, .8], [69, 0xf1cd86, 1], [52, 0xffe8ad, 1], [27, 0xfff8e0, 1]]) {
      const w = width * grow * scale, points: Phaser.Math.Vector2[] = [];
      for (const side of [-1, 1]) {
        for (let i = 0; i <= 18; i++) {
          const t = (side < 0 ? i : 18 - i) / 18;
          const y = -80 + (tipY + 80) * t;
          const ripple = 1 + Math.sin(t * 31 - now / 33 + side) * (this.reducedMotion ? .01 : .055);
          const taper = .8 + Math.sin(t * Math.PI) * .15;
          points.push(new Phaser.Math.Vector2(x + side * w * ripple * taper, y));
        }
      }
      g.fillStyle(color, alpha * beamFade).fillPoints(points, true);
    }
    if (beamFade > 0) {
      const sky = 42;
      g.lineStyle(4, 0xd7b071, beamFade).strokeEllipse(x, sky, 210 * scale, 30);
      g.lineStyle(2, 0xfff0c1, beamFade).strokeEllipse(x, sky, 180 * scale, 23);
      this.star(g, x, sky, 32 * (phase === 'fall' ? 1 + fall : 1) * scale, beamFade);
      for (let i = -2; i <= 2; i++) {
        const dx = i * 28 * scale;
        g.lineStyle(1.5, 0xfff7dc, .6 * beamFade).lineBetween(x + dx, 85, x + dx * .8, tipY - 20);
      }
    }
    if (phase === 'fall') return;
    const impactAge = phase === 'fade' ? this.beamTime + age : age;
    const shock = clamp(impactAge / 220), shockAlpha = Math.max(0, 1 - impactAge / 350);
    g.lineStyle(6 * (1 - shock) + 1, 0xd1a96b, shockAlpha).strokeEllipse(x, floor - 3, 80 + shock * 450, 12 + shock * 58);
    g.lineStyle(2, 0xfff0c8, shockAlpha).strokeEllipse(x, floor - 5, 70 + shock * 400, 9 + shock * 48);
    const flash = this.reducedMotion ? 0 : Math.max(0, 1 - impactAge / 110);
    this.star(g, x, floor - 18, 150 * flash * scale, flash);
    for (let i = 0; i < (this.reducedMotion ? 8 : this.royal ? 14 : 25); i++) {
      const t = impactAge / 1000, a = i * 2.399, speed = 90 + i % 5 * 55;
      const px = x + Math.cos(a) * speed * t, py = floor - 12 - Math.abs(Math.sin(a)) * speed * t + 150 * t * t;
      const alpha = Math.max(0, 1 - impactAge / 800);
      this.star(g, px, py, (3 + i % 3 * 2) * alpha, alpha, i % 3 ? 0xffefbc : 0xb18e58);
    }
    if (phase === 'fade') {
      g.lineStyle(2, 0xe7c98d, fade * .65).strokeEllipse(x, floor - 3, 130 + age * .07, 20);
      for (let i = 0; i < 10; i++) {
        const px = x + Math.sin(i * 2.7) * (35 + i * 6), py = floor - 40 - age * .26 - i * 24;
        this.star(g, px, py, 3 + i % 3, fade * .75);
      }
    }
  }
}
