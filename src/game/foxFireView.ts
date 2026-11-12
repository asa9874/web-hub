import type Phaser from 'phaser';
import type { FoxFirePattern } from './foxFirePattern.ts';
import { FOX_FIRE_LIFETIME } from './foxFirePattern.ts';
import type { AimPoint } from './throwing.ts';
import fireUrl from '../../assets/effects/kohaku-fox-fire/kohaku-fox-fire.png?url';
import art from '../../assets/effects/kohaku-fox-fire/kohaku-fox-fire.json';

const KEY = 'kohaku-fox-fire';
const clip = art.meta.pixelfx;
const [width, height] = clip.frameSize;

export class FoxFireView {
  private readonly sprites = new Map<number, Phaser.GameObjects.Image>();
  private readonly sparks: Phaser.GameObjects.Graphics;

  static preload(scene: Phaser.Scene): void {
    if (!scene.textures.exists(KEY)) scene.load.spritesheet(KEY, fireUrl, { frameWidth: width, frameHeight: height });
  }

  constructor(private readonly scene: Phaser.Scene, private readonly reducedMotion: boolean) {
    this.sparks = scene.add.graphics().setDepth(12);
  }

  update(pattern: FoxFirePattern, origin: AimPoint): void {
    const live = new Set(pattern.fires.map(fire => fire.id));
    for (const [id, image] of this.sprites) {
      if (live.has(id)) continue;
      image.destroy();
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
      let image = this.sprites.get(fire.id);
      if (!image) {
        image = this.scene.add.image(fire.x, fire.y, KEY, 0).setDepth(13)
          .setOrigin(clip.pivot[0] / width, (clip.pivot[1] - 8) / height);
        this.sprites.set(fire.id, image);
      }
      const frame = Math.floor(fire.age * clip.fps - fire.id) % clip.frames;
      image.setPosition(Math.round(fire.x), Math.round(fire.y)).setFrame(this.reducedMotion ? 0 : frame)
        .setFlipX(Math.cos(fire.heading) < 0)
        .setScale(this.reducedMotion ? 1 : 0.55 + 0.45 * Math.min(1, fire.age / 0.16))
        .setAlpha(Math.min(1, (FOX_FIRE_LIFETIME - fire.age) / 0.2));
      if (this.reducedMotion) continue;
      for (let i = 1; i <= 4; i++) {
        const distance = Math.min(fire.age * 90, i * 5 + (fire.age * 48) % 4);
        this.sparks.fillStyle(i < 2 ? 0xb3bdf1 : 0x8076c3, (5 - i) * 0.12);
        this.sparks.fillRect(Math.round(fire.x - Math.cos(fire.heading) * distance),
          Math.round(fire.y - Math.sin(fire.heading) * distance), i < 3 ? 2 : 1, 1);
      }
    }
  }
}
