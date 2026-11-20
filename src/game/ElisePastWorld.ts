import Phaser from 'phaser';
import { PAST_TRANSFORM, PAST_WORLD_TEXTURE, PRISON, prisonBottom } from './ElisePastArt';

const clamp = (v: number) => Phaser.Math.Clamp(v, 0, 1);
type Point = { x: number; y: number };
const FOG_TEXTURE = 'elise-memory-fog';

/** An old natural shrine replaces the paper diorama; soft edge haze leaves the centre readable. */
export class ElisePastWorld {
  private readonly backdrop: Phaser.GameObjects.Image;
  private readonly ground: Phaser.GameObjects.Graphics;
  private readonly fog: Phaser.GameObjects.Image;
  private readonly air: Phaser.GameObjects.Graphics;
  private readonly crystal: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, private readonly width: number, private readonly height: number,
    private readonly floor: number, private readonly reducedMotion: boolean) {
    if (!scene.textures.exists(FOG_TEXTURE)) {
      const texture = scene.textures.createCanvas(FOG_TEXTURE, 1024, 576)!;
      const ctx = texture.getContext();
      ctx.scale(1024, 576);
      const mist = ctx.createRadialGradient(.5, .5, .18, .5, .5, .72);
      mist.addColorStop(0, 'rgba(239,242,231,0)');
      mist.addColorStop(.44, 'rgba(239,242,231,0)');
      mist.addColorStop(.66, 'rgba(239,242,231,.19)');
      mist.addColorStop(.85, 'rgba(239,242,231,.64)');
      mist.addColorStop(1, 'rgba(239,242,231,.94)');
      ctx.fillStyle = mist; ctx.fillRect(0, 0, 1, 1);
      texture.refresh();
    }
    this.backdrop = scene.add.image(0, 0, PAST_WORLD_TEXTURE).setOrigin(0).setDisplaySize(width, height).setDepth(1.4).setVisible(false);
    this.ground = scene.add.graphics().setDepth(3).setVisible(false);
    this.fog = scene.add.image(0, 0, FOG_TEXTURE).setOrigin(0).setDisplaySize(width, height).setDepth(30).setVisible(false);
    this.air = scene.add.graphics().setDepth(11);
    this.crystal = scene.add.graphics().setDepth(8);
    const g = this.ground;
    g.fillStyle(0xa7aaa3).fillRect(0, floor, width, height - floor + 20);
    // Low, weathered stones replace the paper world's long triangular folds.
    for (let row = 0; row < 4; row++) for (let i = 0; i < Math.ceil(width / 130) + 1; i++) {
      const x = i * 130 - (row % 2 ? 55 : 20), y = floor + 15 + row * 49;
      const w = 112 + (i * 7 + row * 13) % 21, h = 35 + (i * 11 + row * 3) % 12;
      const points = [[x + 11, y], [x + w - 13, y + 3], [x + w, y + h * .48],
        [x + w - 9, y + h], [x + 8, y + h - 3], [x, y + h * .55]]
        .map(([px, py]) => new Phaser.Math.Vector2(px, py));
      g.fillStyle((i + row) % 3 ? 0xb9beb1 : 0xc9cab9).fillPoints(points, true);
      g.lineStyle(1.5, 0x78877e, .4).strokePoints(points, true);
      g.lineStyle(1.5, 0xe4e5d4, .5).lineBetween(x + 14, y + 4, x + w - 18, y + 7);
      if ((i + row) % 3 === 0) g.lineStyle(1.5, 0x6c8274, .4)
        .beginPath().moveTo(x + 44, y + 12).lineTo(x + 52, y + 20).lineTo(x + 47, y + 31).strokePath();
    }
    g.fillStyle(0xdfdfcf).fillRect(0, floor, width, 9);
    g.lineStyle(3, 0x53645e, .85).lineBetween(0, floor, width, floor);
  }

  draw(now: number, enabled: boolean, age: number | undefined, hurtAge: number, hpRatio: number,
    homes: readonly Point[], defeatAge?: number) {
    const g = this.air.clear(), c = this.crystal.clear();
    const reveal = enabled ? age === undefined ? 1 : clamp((age - 180) / 1250) : 0;
    this.backdrop.setVisible(reveal > 0).setAlpha(reveal);
    this.ground.setVisible(reveal > 0).setAlpha(reveal);
    this.fog.setVisible(reveal > 0).setAlpha(reveal * (this.reducedMotion ? .95 : .93 + Math.sin(now / 2400) * .025));
    if (!enabled) return;
    const x = this.width / 2, bottom = prisonBottom(this.floor), cy = bottom - PRISON.height / 2;
    const seal = age === undefined ? 1 : clamp((age - PAST_TRANSFORM.seal) / 450);
    const gone = defeatAge === undefined ? 1 : 1 - clamp(defeatAge / 1100);
    c.fillStyle(0xc4e9e7, .1 * seal * gone).fillEllipse(x, cy, 430, 660);
    c.fillStyle(0xa6c4c6, .12 * seal * gone).fillEllipse(x, this.floor - 2, 245, 18);
    // Damage opens progressively denser cracks inside the ice, with a brief cold contact glint.
    const damage = 1 - hpRatio;
    for (let i = 0; i < Math.floor(damage * 11); i++) {
      const ox = Math.sin(i * 2.4) * 77, oy = cy - 180 + i * 37;
      const a = reveal * gone * .85;
      c.lineStyle(3, 0x426d80, a * .5).beginPath().moveTo(x + ox - 3, oy)
        .lineTo(x + ox + 27, oy + 27).lineTo(x + ox + 12, oy + 55).strokePath();
      c.lineStyle(1.8, 0xe9fff7, a).beginPath().moveTo(x + ox - 4, oy - 2)
        .lineTo(x + ox + 25, oy + 25).lineTo(x + ox + 10, oy + 54).strokePath();
      c.lineStyle(1.5, 0xe9fff7, a).lineBetween(x + ox + 25, oy + 25, x + ox + 48, oy + 18);
    }
    const hit = this.reducedMotion ? 0 : Math.max(0, 1 - hurtAge / 160);
    c.lineStyle(4 * hit + .1, 0xe3fff4, hit).strokeEllipse(x, cy, 175 + (1 - hit) * 210, 260 + (1 - hit) * 300);
    const count = this.reducedMotion ? 8 : 26;
    for (let i = 0; i < count; i++) {
      const px = (i * 211 + now * (.01 + i % 4 * .004)) % (this.width + 80) - 40;
      const py = 90 + i * 113 % (this.floor - 180) + Math.sin(now / 1500 + i) * (this.reducedMotion ? 0 : 14);
      g.fillStyle(i % 4 ? 0xf8f5df : 0xc6dbd7, reveal * .38).fillCircle(px, py, 2 + i % 3);
    }
    if (age !== undefined) {
      const peak = Math.sin(clamp(age / PAST_TRANSFORM.duration) * Math.PI);
      for (let i = 0; i < (this.reducedMotion ? 8 : 36); i++) {
        const a = i * 2.399 + age / 800, r = 100 + i % 6 * 28 + peak * 240;
        const px = x + Math.cos(a) * r, py = cy + Math.sin(a) * r * .8;
        g.fillStyle(i % 3 ? 0xe7f4eb : 0x86afbb, peak * .65)
          .fillTriangle(px, py - 7, px + 5, py + 2, px - 4, py + 8);
      }
      homes.forEach((home, i) => {
        const local = age - PAST_TRANSFORM.humans[i], flash = 1 - clamp(local / 280);
        if (local >= 0 && local < 450) {
          g.fillStyle(0xf6f6df, flash * .7).fillEllipse(home.x, home.y - 125, 240 * flash, 320 * flash);
          g.lineStyle(3, 0xb9ceca, flash).strokeEllipse(home.x, home.y - 115, 180 + local * .7, 220 + local * .5);
        }
        const landing = local - PAST_TRANSFORM.land;
        if (landing >= 0 && landing < 320) {
          const t = landing / 320;
          g.lineStyle(3 * (1 - t) + .1, 0xe7edda, (1 - t) * .8).strokeEllipse(home.x, this.floor - 2, 90 + t * 230, 14 + t * 28);
        }
      });
    }
    if (defeatAge !== undefined) {
      const t = clamp(defeatAge / 1000);
      for (let i = 0; i < (this.reducedMotion ? 8 : 40); i++) {
        const a = i * 2.399, r = 40 + t * (120 + i % 5 * 65);
        const px = x + Math.cos(a) * r, py = cy + Math.sin(a) * r + t * t * 200;
        const size = (7 + i % 4 * 3) * (1 - t);
        g.fillStyle(i % 3 ? 0xccebe9 : 0x749aa9, 1 - t)
          .fillTriangle(px, py - size * 2, px + size, py, px - size, py + size);
      }
    }
  }
}
