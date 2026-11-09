import type Phaser from 'phaser';

export type ShadowActor = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

interface Projection {
  x: number; y: number; scale: number; spread: number; flatten: number; alpha: number;
}

export class FootProjection {
  private readonly masks = new Map<string, HTMLCanvasElement>();

  clear(): void {
    this.masks.clear();
  }

  private silhouette(actor: ShadowActor): HTMLCanvasElement {
    const frame = actor.frame;
    const key = `${actor.texture.key}:${frame.name}`;
    const cached = this.masks.get(key);
    if (cached) return cached;
    const mask = document.createElement('canvas');
    mask.width = frame.cutWidth;
    mask.height = frame.cutHeight;
    const ctx = mask.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight,
      0, 0, mask.width, mask.height);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#161225';
    ctx.fillRect(0, 0, mask.width, mask.height);
    this.masks.set(key, mask);
    return mask;
  }

  draw(ctx: CanvasRenderingContext2D, actor: ShadowActor, projection: Projection): void {
    const { x, y, scale, spread, flatten, alpha } = projection;
    const mask = this.silhouette(actor);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.transform(.88 * scale, 0, -spread * scale, -flatten * scale, 0, 0);
    if (actor.flipX) ctx.scale(-1, 1);
    ctx.drawImage(mask, -actor.displayOriginX, -actor.displayOriginY);
    ctx.restore();
  }

  drawOnWall(ctx: CanvasRenderingContext2D, actor: ShadowActor, { x, y, scale, alpha }: Omit<Projection, 'spread' | 'flatten'>): void {
    const mask = this.silhouette(actor);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(actor.flipX ? -scale : scale, scale);
    ctx.drawImage(mask, -actor.displayOriginX, -actor.displayOriginY);
    ctx.restore();
  }
}
