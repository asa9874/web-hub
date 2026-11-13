import type Phaser from 'phaser';
import type { FoxFirePattern } from './foxFirePattern.ts';
import { BLUE_BLAST_RADIUS, FOX_FIRE_BURST_TIME, FOX_FIRE_LIFETIME } from './foxFirePattern.ts';
import type { AimPoint } from './throwing.ts';
import type { KohakuMovement } from './kohakuMovement.ts';
import fireUrl from '../../assets/effects/kohaku-fox-fire/kohaku-fox-fire.png?url';
import art from '../../assets/effects/kohaku-fox-fire/kohaku-fox-fire.json';
import boltUrl from '../../assets/effects/kohaku-blue-bolt/kohaku-blue-bolt.png?url';
import boltArt from '../../assets/effects/kohaku-blue-bolt/kohaku-blue-bolt.json';
import soulBurstUrl from '../../assets/effects/kohaku-blue-bolt/kohaku-soul-burst.png?url';
import soulBurstArt from '../../assets/effects/kohaku-blue-bolt/kohaku-soul-burst.json';

const KEY = 'kohaku-fox-fire';
const clip = art.meta.pixelfx;
const [width, height] = clip.frameSize;
const BOLT_KEY = 'kohaku-blue-bolt';
const boltClip = boltArt.meta.pixelfx;
const SOUL_BURST_KEY = 'kohaku-soul-burst';
const soulBurstClip = soulBurstArt.meta.pixelfx;

interface FireSprite {
  image: Phaser.GameObjects.Image;
  trail: (AimPoint & { age: number })[];
}

export class FoxFireView {
  private readonly sprites = new Map<number, FireSprite>();
  private readonly sparks: Phaser.GameObjects.Graphics;
  private readonly sigil: Phaser.GameObjects.Graphics;
  private readonly blueBolt: Phaser.GameObjects.Image;
  private readonly soulBurst: Phaser.GameObjects.Image;
  private readonly dashFlame: Phaser.GameObjects.Image;

  static preload(scene: Phaser.Scene): void {
    if (!scene.textures.exists(KEY)) scene.load.spritesheet(KEY, fireUrl, { frameWidth: width, frameHeight: height });
    const [frameWidth, frameHeight] = boltClip.frameSize;
    if (!scene.textures.exists(BOLT_KEY)) scene.load.spritesheet(BOLT_KEY, boltUrl, { frameWidth, frameHeight });
    if (!scene.textures.exists(SOUL_BURST_KEY)) scene.load.spritesheet(SOUL_BURST_KEY, soulBurstUrl,
      { frameWidth: soulBurstClip.frameSize[0], frameHeight: soulBurstClip.frameSize[1] });
  }

  constructor(private readonly scene: Phaser.Scene, private readonly reducedMotion: boolean, private readonly copied = false) {
    this.sparks = scene.add.graphics().setDepth(12);
    this.sigil = scene.add.graphics().setDepth(4);
    this.blueBolt = scene.add.image(0, 0, BOLT_KEY, 0).setDepth(13).setVisible(false)
      .setOrigin(boltClip.pivot[0] / boltClip.frameSize[0], boltClip.pivot[1] / boltClip.frameSize[1]);
    this.soulBurst = scene.add.image(0, 0, SOUL_BURST_KEY, 0).setDepth(14).setVisible(false)
      .setOrigin(soulBurstClip.pivot[0] / soulBurstClip.frameSize[0], soulBurstClip.pivot[1] / soulBurstClip.frameSize[1]);
    this.dashFlame = scene.add.image(0, 0, BOLT_KEY, 0).setDepth(12).setVisible(false)
      .setOrigin(0.5, 0.5).setScale(2.1, 2.65).setTint(this.copied ? 0xe5bdff : 0xffffff);
  }

  drawDash(actor?: KohakuMovement): void {
    const dash = actor?.dash;
    this.dashFlame.setVisible(Boolean(dash));
    if (!dash || !actor) return;
    this.dashFlame.setPosition(Math.round(actor.x - actor.facing * 23), Math.round(actor.y - 33))
      .setFlipX(actor.facing < 0)
      .setFrame(this.reducedMotion ? 0 : Math.floor(dash.elapsed * 42) % boltClip.frames);
    if (this.reducedMotion) return;
    const distance = Math.abs(actor.x - dash.start);
    for (let i = 1; i <= 8; i++) {
      const x = actor.x - actor.facing * (31 + Math.min(distance, 74) * i / 8);
      const y = actor.y - 32 + Math.sin(i * 2 + dash.elapsed * 38) * (4 + i);
      this.sparks.fillStyle(i < 4 ? 0xb4eaff : 0x6862d9, 0.84 - i * 0.085);
      this.sparks.fillRect(Math.round(x), Math.round(y), 11 - i, i < 4 ? 3 : 2);
    }
  }

  private drawBlueBolt(pattern: FoxFirePattern): void {
    const flight = pattern.blueFlight;
    const target = pattern.blueTarget;
    const blast = pattern.blueBlast;
    this.blueBolt.setVisible(Boolean(flight));
    this.soulBurst.setVisible(Boolean(blast));
    if (flight) {
      const left = Math.cos(flight.angle) < 0;
      this.blueBolt.setPosition(Math.round(flight.x), Math.round(flight.y)).setFlipX(left)
        .setRotation(left ? Math.atan2(-Math.sin(flight.angle), -Math.cos(flight.angle)) : flight.angle)
        .setFrame(this.reducedMotion ? 0 : Math.floor(flight.age * boltClip.fps) % boltClip.frames)
        .setScale(flight.braking && !this.reducedMotion ? 0.83 : 1, 1);
    }
    if (blast) {
      const frame = Math.min(soulBurstClip.frames - 1, Math.floor(blast.age * soulBurstClip.fps));
      this.soulBurst.setPosition(Math.round(blast.x), Math.round(blast.y))
        .setFrame(this.reducedMotion ? 4 : frame)
        .setAlpha(this.reducedMotion ? Math.max(0, 0.65 - blast.age * 1.3) : 1);
      return;
    }
    if (!target) return;
    this.sparks.fillStyle(this.copied ? 0xe49cff : 0xff656f, 0.92);
    for (let i = 0; i < 24; i++) {
      const start = i * Math.PI / 12;
      for (let pixel = 0; pixel < 6; pixel++) {
        const angle = start + pixel / BLUE_BLAST_RADIUS;
        this.sparks.fillRect(Math.round(target.x + Math.cos(angle) * BLUE_BLAST_RADIUS) - 1,
          Math.round(target.y + Math.sin(angle) * BLUE_BLAST_RADIUS) - 1, 2, 2);
      }
    }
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
        const color = this.copied ? (lit ? 0xf0c3ff : 0x9863b5) : (lit ? 0xe2d9ff : 0x8076c3);
        this.sigil.fillStyle(color, lit ? 0.94 : 0.35);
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
    this.drawBlueBolt(pattern);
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
