import type Phaser from 'phaser';
import bloodUrl from '../../assets/effects/shuriken-impact/shuriken-blood.png?url';
import dustUrl from '../../assets/effects/shuriken-impact/shuriken-dust.png?url';
import blood from '../../assets/effects/shuriken-impact/shuriken-blood.json';
import dust from '../../assets/effects/shuriken-impact/shuriken-dust.json';
import foxFireUrl from '../../assets/effects/kohaku-fox-fire/kohaku-fox-fire-pop.png?url';
import foxFire from '../../assets/effects/kohaku-fox-fire/kohaku-fox-fire-pop.json';

const clips = {
  blood: { key: 'shuriken-blood', url: bloodUrl, ...blood.meta.pixelfx },
  dust: { key: 'shuriken-dust', url: dustUrl, ...dust.meta.pixelfx },
  foxFire: { key: 'kohaku-fox-fire-pop', url: foxFireUrl, ...foxFire.meta.pixelfx },
};
type ImpactKind = keyof typeof clips;

export class ShurikenImpactEffects {
  private active: { kind: ImpactKind; image: Phaser.GameObjects.Image; age: number }[] = [];

  static preload(scene: Phaser.Scene): void {
    for (const clip of Object.values(clips)) {
      if (scene.textures.exists(clip.key)) continue;
      const [frameWidth, frameHeight] = clip.frameSize;
      scene.load.spritesheet(clip.key, clip.url, { frameWidth, frameHeight });
    }
  }

  constructor(private readonly scene: Phaser.Scene) {}

  emit(kind: ImpactKind, x: number, y: number, flip = false, rotation = 0): void {
    const clip = clips[kind];
    const [width, height] = clip.frameSize;
    const [pivotX, pivotY] = clip.pivot;
    const image = this.scene.add.image(Math.round(x), Math.round(y), clip.key, 0)
      .setDepth(17).setOrigin(pivotX / width, pivotY / height).setFlipX(flip).setRotation(rotation);
    this.active.push({ kind, image, age: 0 });
  }

  update(dt: number): void {
    this.active = this.active.filter(effect => {
      effect.age += dt;
      const clip = clips[effect.kind];
      const frame = Math.floor(effect.age * clip.fps);
      if (frame < clip.frames) {
        effect.image.setFrame(frame);
        return true;
      }
      effect.image.destroy();
      return false;
    });
  }

  clear(): void {
    for (const effect of this.active) effect.image.destroy();
    this.active = [];
  }

  snapshot() {
    return this.active.map(({ kind, image }) => ({ kind, x: image.x, y: image.y, frame: Number(image.frame.name) }));
  }
}
