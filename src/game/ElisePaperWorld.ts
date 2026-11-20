import Phaser from 'phaser';
import { PAPER_TRANSFORM, PAPER_WORLD_TEXTURE } from './ElisePaperArt';

const clamp = (v: number) => Phaser.Math.Clamp(v, 0, 1);
type Point = { x: number; y: number };

/** The existing arena unfolds into a physical-looking paper diorama; collision bounds never change. */
export class ElisePaperWorld {
  private readonly backdrop: Phaser.GameObjects.Image;
  private readonly ground: Phaser.GameObjects.Graphics;
  private readonly maskShape: Phaser.GameObjects.Graphics;
  private readonly atmosphere: Phaser.GameObjects.Graphics;
  private readonly front: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, private readonly width: number, private readonly height: number,
    private readonly floor: number, private readonly reducedMotion: boolean) {
    this.backdrop = scene.add.image(0, 0, PAPER_WORLD_TEXTURE).setOrigin(0).setDisplaySize(width, height).setDepth(.9).setVisible(false);
    this.ground = scene.add.graphics().setDepth(2.5).setVisible(false);
    this.maskShape = scene.add.graphics().setVisible(false);
    const mask = this.maskShape.createGeometryMask();
    this.backdrop.setMask(mask); this.ground.setMask(mask);
    this.atmosphere = scene.add.graphics().setDepth(1.2);
    this.front = scene.add.graphics().setDepth(11);
    this.drawGround();
  }

  private drawGround() {
    const g = this.ground;
    g.fillStyle(0xded4bd).fillRect(0, this.floor, this.width, this.height - this.floor + 40);
    for (let x = -80, i = 0; x < this.width; x += 100, i++) {
      const bottom = this.height + 20, mid = this.floor + 60 + i % 3 * 18;
      g.fillStyle(i % 2 ? 0xf5ecd6 : 0xc8bba2).fillTriangle(x, this.floor, x + 100, this.floor, x + 50, bottom);
      g.fillStyle(i % 2 ? 0xdfd2b7 : 0xece2c9).fillTriangle(x + 100, this.floor, x + 50, bottom, x + 140, bottom);
      g.lineStyle(1.5, 0x97896e, .65).lineBetween(x, this.floor + 2, x + 50, bottom);
      g.lineStyle(1, 0xfff7df, .8).lineBetween(x + 2, this.floor + 3, x + 50, mid);
    }
    g.fillStyle(0xfff5df).fillRect(0, this.floor, this.width, 8);
    g.lineStyle(3, 0x51473b, 1).lineBetween(0, this.floor, this.width, this.floor);
    g.lineStyle(2, 0xb79b6a, .8).lineBetween(0, this.floor + 10, this.width, this.floor + 10);
  }

  private paper(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number, angle: number, alpha: number, color: number) {
    const p = (dx: number, dy: number) => new Phaser.Math.Vector2(x + dx * Math.cos(angle) - dy * Math.sin(angle),
      y + dx * Math.sin(angle) + dy * Math.cos(angle));
    g.fillStyle(color, alpha).fillPoints([p(-size, -size * .45), p(size * .8, -size * .65), p(size, size * .5), p(-size * .7, size * .6)], true);
    g.fillStyle(0x8e7a59, alpha * .35).fillPoints([p(-size, -size * .45), p(0, 0), p(size, size * .5), p(-size * .7, size * .6)], true);
    g.lineStyle(1, 0xfff5d9, alpha * .7).lineBetween(x, y, p(size * .8, -size * .65).x, p(size * .8, -size * .65).y);
  }

  draw(now: number, enabled: boolean, age: number | undefined, centerX: number, homes: readonly Point[]) {
    const back = this.atmosphere.clear(), front = this.front.clear();
    if (!enabled) { this.backdrop.setVisible(false); this.ground.setVisible(false); return; }
    const waking = age !== undefined;
    const reveal = waking ? clamp((age - PAPER_TRANSFORM.reveal) / (PAPER_TRANSFORM.unfold - PAPER_TRANSFORM.reveal)) : 1;
    this.backdrop.setVisible(reveal > 0); this.ground.setVisible(reveal > 0);
    const mask = this.maskShape.clear().fillStyle(0xffffff);
    if (reveal >= 1) mask.fillRect(-30, -30, this.width + 60, this.height + 60);
    else if (reveal > 0) {
      const reach = reveal * (this.width + 300), points: Phaser.Math.Vector2[] = [];
      for (const side of [-1, 1]) for (let i = 0; i <= 14; i++) {
        const n = side < 0 ? i : 14 - i, y = -20 + n / 14 * (this.height + 40);
        points.push(new Phaser.Math.Vector2(centerX + side * (reach + (n % 2 ? 35 : -30)), y));
      }
      mask.fillPoints(points, true);
      for (const side of [-1, 1]) {
        const edge = centerX + side * reach;
        front.fillStyle(0xd4c2a0, .9).fillTriangle(edge, -30, edge + side * 140, this.height * .5, edge, this.height + 30);
        front.lineStyle(3, 0xfff4d8, .9).lineBetween(edge, -30, edge + side * 90, this.height * .5);
      }
    }
    const ambience = waking ? reveal : 1;
    for (let i = 0; i < (this.reducedMotion ? 6 : 20); i++) {
      const x = (i * 191 + now * (.014 + i % 3 * .005)) % (this.width + 100) - 50;
      const y = 80 + i * 101 % (this.floor - 180) + Math.sin(now / 1400 + i) * (this.reducedMotion ? 0 : 22);
      this.paper(back, x, y, 7 + i % 4 * 3, Math.sin(now / 1700 + i) * .7, ambience * .32, i % 5 ? 0xffeed0 : 0x9c6f63);
    }
    if (!waking) return;
    const t = clamp(age / PAPER_TRANSFORM.duration), peak = Math.sin(t * Math.PI);
    back.fillStyle(0x453b39, peak * .12).fillRect(0, 0, this.width, this.floor);
    const count = this.reducedMotion ? 18 : 84;
    for (let i = 0; i < count; i++) {
      const a = i * 2.399 + age / 430, r = 110 + (1 - peak) * 700 + i % 7 * 25;
      const x = centerX + Math.cos(a) * r * 1.5, y = this.floor - 260 + Math.sin(a) * r * .7 - t * 140;
      this.paper(front, x, y, 8 + i % 5 * 5, a + now / 170, peak * (.35 + i % 3 * .15), i % 7 ? 0xffefd2 : 0x965a58);
    }
    for (let i = 0; i < 3; i++) {
      const local = age - PAPER_TRANSFORM.swaps[i], home = homes[i];
      if (!home || local < -150 || local > 650) continue;
      const before = clamp((local + 150) / 150), after = clamp(local / 650);
      const radius = local < 0 ? 125 * (1 - before) + 30 : 35 + (1 - (1 - after) ** 3) * 230;
      const alpha = local < 0 ? before : (1 - after) ** 1.4;
      const cy = home.y - 140;
      front.lineStyle(5 * (1 - after) + 1, 0xd4af6b, alpha).strokeEllipse(home.x, cy, radius * 2, radius * 1.65);
      front.lineStyle(2, 0xfff3cc, alpha).strokeCircle(home.x, cy, radius * .84);
      if (local >= 0 && local < 120 && !this.reducedMotion) {
        const flash = 1 - local / 120;
        front.fillStyle(0xfff4d7, flash).fillEllipse(home.x, cy, 240 * flash, 310 * flash);
      }
      for (let n = 0; n < 12; n++) {
        const a = n * Math.PI / 6 + i, rr = radius * (.8 + n % 3 * .12);
        this.paper(front, home.x + Math.cos(a) * rr, cy + Math.sin(a) * rr, 11 + n % 3 * 4, a + after * 4, alpha, n % 3 ? 0xffe8b7 : 0x8f5360);
      }
    }
  }
}
