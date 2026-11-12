import type Phaser from 'phaser';
import type { FoxFirePattern } from './foxFirePattern.ts';
import { BLUE_BLAST_RADIUS, BLUE_BLAST_TIME, FOX_FIRE_BURST_TIME, FOX_FIRE_LIFETIME } from './foxFirePattern.ts';
import type { AimPoint } from './throwing.ts';
import fireUrl from '../../assets/effects/kohaku-fox-fire/kohaku-fox-fire.png?url';
import art from '../../assets/effects/kohaku-fox-fire/kohaku-fox-fire.json';
import boltUrl from '../../assets/effects/kohaku-blue-bolt/kohaku-blue-bolt.png?url';
import boltArt from '../../assets/effects/kohaku-blue-bolt/kohaku-blue-bolt.json';

const KEY = 'kohaku-fox-fire';
const clip = art.meta.pixelfx;
const [width, height] = clip.frameSize;
const BOLT_KEY = 'kohaku-blue-bolt';
const boltClip = boltArt.meta.pixelfx;

interface FireSprite {
  image: Phaser.GameObjects.Image;
  trail: (AimPoint & { age: number })[];
}

export class FoxFireView {
  private readonly sprites = new Map<number, FireSprite>();
  private readonly sparks: Phaser.GameObjects.Graphics;
  private readonly sigil: Phaser.GameObjects.Graphics;
  private readonly blueBolt: Phaser.GameObjects.Image;

  static preload(scene: Phaser.Scene): void {
    if (!scene.textures.exists(KEY)) scene.load.spritesheet(KEY, fireUrl, { frameWidth: width, frameHeight: height });
    const [frameWidth, frameHeight] = boltClip.frameSize;
    if (!scene.textures.exists(BOLT_KEY)) scene.load.spritesheet(BOLT_KEY, boltUrl, { frameWidth, frameHeight });
  }

  constructor(private readonly scene: Phaser.Scene, private readonly reducedMotion: boolean) {
    this.sparks = scene.add.graphics().setDepth(12);
    this.sigil = scene.add.graphics().setDepth(4);
    this.blueBolt = scene.add.image(0, 0, BOLT_KEY, 0).setDepth(13).setVisible(false)
      .setOrigin(boltClip.pivot[0] / boltClip.frameSize[0], boltClip.pivot[1] / boltClip.frameSize[1]);
  }

  private drawBlueBolt(pattern: FoxFirePattern, floorY: number): void {
    const flight = pattern.blueFlight;
    const target = pattern.blueTarget;
    const blast = pattern.blueBlast;
    this.blueBolt.setVisible(Boolean(flight));
    if (flight) {
      const left = Math.cos(flight.angle) < 0;
      this.blueBolt.setPosition(Math.round(flight.x), Math.round(flight.y)).setFlipX(left)
        .setRotation(left ? Math.atan2(-Math.sin(flight.angle), -Math.cos(flight.angle)) : flight.angle)
        .setFrame(this.reducedMotion ? 0 : Math.floor(flight.age * boltClip.fps) % boltClip.frames)
        .setScale(flight.braking && !this.reducedMotion ? 0.83 : 1, 1);
    }
    if (!target) return;
    const x = Math.round(target.x);
    const y = floorY - 2;
    if (!blast) {
      this.sigil.fillStyle(0x306ce2, 0.65).fillRect(x - BLUE_BLAST_RADIUS, y, BLUE_BLAST_RADIUS * 2, 3);
      this.sparks.fillStyle(0x9fe0ff, 0.9);
      for (const side of [-1, 1]) this.sparks.fillRect(x + side * BLUE_BLAST_RADIUS - 1, y - 8, 2, 10);
      this.sparks.fillRect(x - 5, y - 8, 11, 2).fillRect(x, y - 12, 2, 10);
      return;
    }
    const progress = blast.age / BLUE_BLAST_TIME;
    const fade = 1 - progress;
    const radius = this.reducedMotion ? BLUE_BLAST_RADIUS : BLUE_BLAST_RADIUS * Math.min(1, 0.28 + progress * 3.3);
    const groundRadius = progress < 0.24 ? BLUE_BLAST_RADIUS : radius;
    this.sparks.fillStyle(0x63bcff, fade * 0.9).fillRect(Math.round(x - groundRadius), y - 3, Math.round(groundRadius * 2), 5);
    this.sparks.fillStyle(0xb9e9ff, fade * 0.85);
    for (let i = 0; i < 19; i++) {
      const angle = Math.PI + Math.PI * i / 18;
      const height = this.reducedMotion ? radius * 0.56 : radius * (0.56 + (i % 3) * 0.19);
      const px = Math.round(x + Math.cos(angle) * radius);
      const py = Math.round(blast.y + Math.sin(angle) * height);
      this.sparks.fillRect(px - 1, py, 3, i % 2 ? 5 : 3);
    }
    this.sparks.fillStyle(0xf2fcff, fade * fade * 0.95)
      .fillRect(x - Math.round(radius * 0.24), Math.round(blast.y - radius * 0.4), Math.round(radius * 0.48), Math.round(radius * 0.6));
  }

  private drawCast(pattern: FoxFirePattern, origin: AimPoint, floorY: number): void {
    this.sigil.clear();
    const charge = pattern.charge;
    const burst = pattern.burst;
    if (charge > 0) {
      const progress = this.reducedMotion ? 1 : charge;
      // The ring closes progressively as a countdown around Kohaku's feet.
      const segments = Math.max(1, Math.ceil(progress * 32));
      for (let i = 0; i < 32; i++) {
        const angle = i * Math.PI / 16;
        const lit = i < segments;
        this.sigil.fillStyle(lit ? 0xe2d9ff : 0x8076c3, lit ? 0.94 : 0.35);
        this.sigil.fillRect(Math.round(origin.x + Math.cos(angle) * 37) - 2,
          Math.round(floorY - 2 + Math.sin(angle) * 8) - 1, 4, 2);
      }
      this.sparks.fillStyle(0xb8a8fa, 0.55 + progress * 0.4);
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6 + (this.reducedMotion ? 0 : progress * 1.2);
        const distance = 44 - progress * 27;
        const x = Math.round(origin.x + Math.cos(angle) * distance);
        const y = Math.round(origin.y + Math.sin(angle) * distance);
        this.sparks.fillRect(x - 1, y - 1, 3, 3);
      }
      // Vertical ticks give the preparatory seal a readable silhouette above the floor.
      this.sparks.fillStyle(0xe9dfff, 0.65 + progress * 0.25);
      for (const side of [-1, 1]) {
        const x = Math.round(origin.x + side * 37);
        const rise = Math.round(5 + progress * 15);
        this.sparks.fillRect(x, floorY - rise, 2, rise);
        this.sparks.fillRect(x - 2, floorY - rise - 2, 6, 2);
      }
    }
    if (!burst) return;
    const progress = burst.age / FOX_FIRE_BURST_TIME;
    const fade = 1 - progress;
    const radius = this.reducedMotion ? 38 : 16 + 65 * (1 - fade * fade);
    for (let i = 0; i < 36; i++) {
      const angle = i * Math.PI / 18;
      const x = Math.round(burst.x + Math.cos(angle) * radius);
      const y = Math.round(floorY - 2 + Math.sin(angle) * radius * 0.18);
      this.sigil.fillStyle(i % 3 === 0 ? 0xf8f1ff : 0xb3a1fb, fade * 0.9);
      this.sigil.fillRect(x - 2, y - 1, 5, 3);
    }
    if (this.reducedMotion) return;
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const x = Math.round(burst.x + Math.cos(angle) * radius * 0.78);
      const y = Math.round(burst.y + Math.sin(angle) * radius * 0.52);
      this.sparks.fillStyle(0xc7b9ff, fade * 0.9);
      this.sparks.fillRect(x - 1, y - 1, 3, 3);
    }
    if (progress < 0.29) {
      const flash = 1 - progress / 0.29;
      this.sparks.fillStyle(0xf9f2ff, flash * 0.9);
      this.sparks.fillRect(Math.round(burst.x) - 3, Math.round(burst.y) - 17, 7, 35);
      this.sparks.fillRect(Math.round(burst.x) - 14, Math.round(burst.y) - 2, 29, 5);
    }
  }

  update(pattern: FoxFirePattern, origin: AimPoint, floorY: number): void {
    const live = new Set(pattern.fires.map(fire => fire.id));
    for (const [id, sprite] of this.sprites) {
      if (live.has(id)) continue;
      sprite.image.destroy();
      this.sprites.delete(id);
    }
    this.sparks.clear();
    this.drawCast(pattern, origin, floorY);
    this.drawBlueBolt(pattern, floorY);
    for (const fire of pattern.fires) {
      let sprite = this.sprites.get(fire.id);
      if (!sprite) {
        const image = this.scene.add.image(fire.x, fire.y, KEY, 0).setDepth(13)
          .setOrigin(clip.pivot[0] / width, (clip.pivot[1] - 8) / height);
        sprite = { image, trail: [] };
        this.sprites.set(fire.id, sprite);
      }
      const frame = Math.floor(fire.age * clip.fps - fire.id) % clip.frames;
      const scale = this.reducedMotion ? 1 : 0.55 + 0.45 * Math.min(1, fire.age / 0.16);
      sprite.image.setPosition(Math.round(fire.x), Math.round(fire.y)).setFrame(this.reducedMotion ? 0 : frame)
        .setFlipX(Math.cos(fire.heading) < 0)
        .setScale(scale, scale * (this.reducedMotion ? 1 : 1 + fire.boost * 0.12))
        .setAlpha(Math.min(1, (FOX_FIRE_LIFETIME - fire.age) / 0.2));
      if (this.reducedMotion) continue;
      const last = sprite.trail.at(-1);
      if (!last || fire.age - last.age >= 0.024) sprite.trail.push({ x: fire.x, y: fire.y, age: fire.age });
      sprite.trail = sprite.trail.filter(point => fire.age - point.age < 0.21);
      for (const point of sprite.trail) {
        const intensity = 1 - (fire.age - point.age) / 0.21;
        const size = intensity > 0.7 ? 3 : intensity > 0.36 ? 2 : 1;
        this.sparks.fillStyle(intensity > 0.65 ? 0xc6d4ff : 0x8076c3, intensity * (0.45 + fire.boost * 0.4));
        this.sparks.fillRect(Math.round(point.x), Math.round(point.y), size, size);
      }
    }
  }
}
