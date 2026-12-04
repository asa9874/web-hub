import Phaser from 'phaser';
import { cameraView } from './cameraFraming.ts';
import { CANALS } from './villageData.ts';
import type { VillageLight } from './villageData.ts';

type Reflector = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

// The water extends behind the bridge art. Its visible reflection plane is below the deck.
const SURFACE_Y = 328;
const REFLECTION_DEPTH = 112;
const VERTICAL_SCALE = .43;
const BAND_HEIGHT = 2;
const MAX_SHIFT = 4;

function mirroredDepth(y: number): number {
  return Math.round((SURFACE_Y - y) * VERTICAL_SCALE);
}

export function waterRippleShift(time: number, x: number, depth: number): number {
  return Math.round(Math.sin(time * 2.1 + depth * .29 + x * .014) * (1.3 + Math.min(depth * .055, 2.6)));
}

export class WaterReflections {
  private readonly source = document.createElement('canvas');
  private readonly context = this.source.getContext('2d')!;
  private readonly layers: { x: number; width: number; texture: Phaser.Textures.CanvasTexture; image: Phaser.GameObjects.Image }[];
  private readonly lanterns: VillageLight[];
  private enabled = true;

  constructor(private readonly scene: Phaser.Scene, private readonly scenery: readonly Reflector[],
    private readonly residents: readonly { sprite: Reflector }[], lights: readonly VillageLight[], private readonly reducedMotion: boolean) {
    this.source.width = Math.max(...CANALS.map(canal => canal.width)) + MAX_SHIFT * 2;
    this.source.height = REFLECTION_DEPTH;
    this.context.imageSmoothingEnabled = false;
    this.lanterns = lights.filter(light => light.type === 'lantern' || light.type === 'window');
    this.layers = CANALS.map(canal => {
      const texture = scene.textures.createCanvas(`village-reflection-${canal.x}`, canal.width, REFLECTION_DEPTH)!;
      texture.getContext().imageSmoothingEnabled = false;
      const image = scene.add.image(canal.x, SURFACE_Y, texture).setOrigin(0).setDepth(-12).setTint(0xd0d6ed).setVisible(false);
      return { ...canal, texture, image };
    });
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const { texture } of this.layers) scene.textures.remove(texture.key);
    });
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) for (const { image } of this.layers) image.setVisible(false);
  }

  private drawSprite(sprite: Reflector, canalX: number, width: number, opacity: number): void {
    const camera = this.scene.cameras.main;
    // Parallax scenery is reflected under its displayed position, on the world's water grid.
    const x = Math.round(sprite.x + camera.scrollX * (1 - sprite.scrollFactorX) - canalX) + MAX_SHIFT;
    const y = mirroredDepth(sprite.y + camera.scrollY * (1 - sprite.scrollFactorY));
    const frame = sprite.frame;
    const source = frame.source.image;
    if (!sprite.visible || x < -sprite.displayWidth || x > width + MAX_SHIFT * 2 + sprite.displayWidth
      || y < -sprite.displayHeight || y > REFLECTION_DEPTH + sprite.displayHeight || source instanceof Uint8Array) return;

    const ctx = this.context;
    const left = Math.round((frame.x - sprite.displayOriginX) * sprite.scaleX);
    const top = Math.round((frame.y - sprite.displayOriginY) * sprite.scaleY * VERTICAL_SCALE);
    ctx.save();
    ctx.globalAlpha = opacity * sprite.alpha;
    ctx.translate(x, y);
    ctx.scale(sprite.flipX ? -1 : 1, -1);
    ctx.drawImage(source, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight,
      left, top, Math.max(1, Math.round(frame.width * sprite.scaleX)), Math.max(1, Math.round(frame.height * sprite.scaleY * VERTICAL_SCALE)));
    ctx.restore();
  }

  private drawLanterns(canalX: number, width: number, time: number): void {
    const ctx = this.context;
    for (const light of this.lanterns) {
      const x = Math.round(light.x - canalX) + MAX_SHIFT;
      const y = Math.round(mirroredDepth(light.y) * .76);
      if (x < -12 || x > width + MAX_SHIFT * 2 + 12 || y < 0 || y >= REFLECTION_DEPTH) continue;
      ctx.fillStyle = `#${light.color.toString(16).padStart(6, '0')}`;
      const strength = light.intensity * (.9 + .1 * Math.sin(time * 1.9 + x));
      for (let band = 0; band < 5; band++) {
        const span = 7 + band * 4;
        ctx.globalAlpha = strength * (.9 - band * .115);
        ctx.fillRect(x - Math.floor(span / 2), y + band * 3, span, band === 0 ? 2 : 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  update(time: number, player: Phaser.GameObjects.Sprite): void {
    if (!this.enabled) return;
    const view = cameraView(this.scene.cameras.main);
    const rippleTime = this.reducedMotion ? 0 : time;
    for (const { x, width, texture, image } of this.layers) {
      const visible = x + width > view.x && x < view.x + view.width && SURFACE_Y < view.y + view.height;
      image.setVisible(visible);
      if (!visible) continue;

      this.context.clearRect(0, 0, this.source.width, REFLECTION_DEPTH);
      for (const sprite of this.scenery) this.drawSprite(sprite, x, width, .25);
      this.drawLanterns(x, width, rippleTime);
      for (const { sprite } of this.residents) this.drawSprite(sprite, x, width, .69);
      this.drawSprite(player, x, width, .94);

      // Integer offsets on two-pixel bands keep the break-up sharp on the world grid.
      const ctx = texture.getContext();
      ctx.clearRect(0, 0, width, REFLECTION_DEPTH);
      for (let row = 0; row < REFLECTION_DEPTH; row += BAND_HEIGHT) {
        const shift = waterRippleShift(rippleTime, x, row);
        const depthFade = 1 - (row / REFLECTION_DEPTH) ** 1.25;
        ctx.globalAlpha = depthFade * (row % 10 === 0 ? .81 : 1);
        ctx.drawImage(this.source, 0, row, width + MAX_SHIFT * 2, BAND_HEIGHT,
          shift - MAX_SHIFT, row, width + MAX_SHIFT * 2, BAND_HEIGHT);
      }
      ctx.globalAlpha = 1;
      texture.refresh();
    }
  }
}
