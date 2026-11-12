import type Phaser from 'phaser';
import type { FoxFirePattern } from './foxFirePattern.ts';
import { FOX_FIRE_LIFETIME } from './foxFirePattern.ts';
import type { AimPoint } from './throwing.ts';
import fireUrl from '../../assets/effects/kohaku-fox-fire/kohaku-fox-fire.png?url';
import art from '../../assets/effects/kohaku-fox-fire/kohaku-fox-fire.json';

const KEY = 'kohaku-fox-fire';
const clip = art.meta.pixelfx;
const [width, height] = clip.frameSize;

interface FireSprite {
  image: Phaser.GameObjects.Image;
  trail: (AimPoint & { age: number })[];
}

export class FoxFireView {
  private readonly sprites = new Map<number, FireSprite>();
  private readonly sparks: Phaser.GameObjects.Graphics;

  static preload(scene: Phaser.Scene): void {
    if (!scene.textures.exists(KEY)) scene.load.spritesheet(KEY, fireUrl, { frameWidth: width, frameHeight: height });
  }

  constructor(private readonly scene: Phaser.Scene, private readonly reducedMotion: boolean) {
    this.sparks = scene.add.graphics().setDepth(12);
  }

  update(pattern: FoxFirePattern, origin: AimPoint): void {
    const live = new Set(pattern.fires.map(fire => fire.id));
    for (const [id, sprite] of this.sprites) {
      if (live.has(id)) continue;
      sprite.image.destroy();
      this.sprites.delete(id);
    }
    this.sparks.clear();
    const charge = pattern.charge;
    if (charge > 0) {
      this.sparks.fillStyle(0xb3bdf1, 0.35 + charge * 0.5);
      for (let i = 0; i < 10; i++) {
        const angle = i * Math.PI / 5 + (this.reducedMotion ? 0 : charge * 2);
        const distance = 32 - charge * 23;
        this.sparks.fillRect(Math.round(origin.x + Math.cos(angle) * distance), Math.round(origin.y + Math.sin(angle) * distance), 2, 2);
      }
    }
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
