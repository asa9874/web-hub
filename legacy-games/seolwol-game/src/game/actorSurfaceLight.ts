import Phaser from 'phaser';
import type { ShadowActor } from './footProjection.ts';

const TEXTURE = 'light-test-actor-surface';
type LightSource = { x: number; y: number };

// The overlay follows the current pose, but its gradient stays in world orientation.
export class ActorSurfaceLight {
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly overlay: Phaser.GameObjects.Image;
  private drawnFrame = '';
  private tone = { directionX: 0, directionY: 0, strength: 0 };

  constructor(scene: Phaser.Scene) {
    this.texture = scene.textures.createCanvas(TEXTURE, 1, 1)!;
    this.overlay = scene.add.image(0, 0, this.texture).setDepth(10.1).setVisible(false);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.textures.remove(TEXTURE));
  }

  hide(): void {
    this.overlay.setVisible(false);
  }

  update(actor: ShadowActor, source: LightSource, strength: number, warm: boolean): void {
    if (strength < 0.025) {
      this.hide();
      return;
    }

    const { frame } = actor;
    const { cutWidth: width, cutHeight: height } = frame;
    const quantize = (value: number) => Math.round(value * 32) / 32;
    const directionX = quantize(Phaser.Math.Clamp((source.x - actor.x) / 64, -1, 1));
    const directionY = quantize(Phaser.Math.Clamp((source.y - (actor.y - height * 0.45)) / 64, -1, 1));
    const directionLength = Math.hypot(directionX, directionY);
    const response = quantize(strength * Math.min(1, directionLength / 0.35));
    if (response === 0) {
      this.hide();
      return;
    }
    this.tone = { directionX, directionY, strength: response };
    const key = [actor.texture.key, frame.name, actor.flipX, directionX, directionY, this.tone.strength, warm].join(':');
    if (key !== this.drawnFrame) {
      this.paint(actor, width, height, warm);
      this.drawnFrame = key;
    }

    this.overlay.setPosition(actor.x, actor.y).setOrigin(actor.originX, actor.originY)
      .setScale(actor.scaleX, actor.scaleY).setVisible(true);
  }

  private paint(actor: ShadowActor, width: number, height: number, warm: boolean): void {
    if (this.texture.width !== width || this.texture.height !== height) {
      this.texture.setSize(width, height);
      this.overlay.setSizeToFrame();
    }
    const ctx = this.texture.getContext();
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (actor.flipX) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    const { frame } = actor;
    ctx.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, width, height, 0, 0, width, height);
    ctx.restore();

    const { directionX, directionY, strength } = this.tone;
    const centerX = width / 2, centerY = height * 0.49;
    const length = Math.hypot(directionX, directionY);
    const dx = width * 0.32 * directionX / length, dy = height * 0.41 * directionY / length;
    const gradient = ctx.createLinearGradient(centerX - dx, centerY - dy, centerX + dx, centerY + dy);
    const shine = warm ? '255,218,163' : '169,239,220';
    gradient.addColorStop(0, `rgba(29,23,46,${0.48 * strength})`);
    gradient.addColorStop(0.35, `rgba(29,23,46,${0.23 * strength})`);
    gradient.addColorStop(0.60, `rgba(29,23,46,${0.035 * strength})`);
    gradient.addColorStop(0.72, `rgba(${shine},${0.05 * strength})`);
    gradient.addColorStop(1, `rgba(${shine},${0.20 * strength})`);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
    this.texture.refresh();
  }

  snapshot() {
    return this.overlay.visible ? { ...this.tone } : null;
  }
}
