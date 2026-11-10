import type Phaser from 'phaser';

interface Point { x: number; y: number }
export interface CameraShot { zoom: number; focus?: Point }
interface CameraFrame extends Point { zoom: number }

export const FOLLOW_SHOT: CameraShot = { zoom: 1 };

export class CameraFraming {
  private shot = FOLLOW_SHOT;
  private frame?: CameraFrame;
  private from?: CameraFrame;
  private elapsed = 0;
  private duration = 0;
  private readonly reducedMotion: boolean;

  constructor(reducedMotion: boolean) { this.reducedMotion = reducedMotion; }

  setShot(shot: CameraShot, duration: number): void {
    if (!Number.isFinite(shot.zoom) || shot.zoom <= 0) throw new RangeError('Camera zoom must be positive');
    this.shot = shot;
    this.from = this.frame;
    this.elapsed = 0;
    this.duration = this.reducedMotion ? 0 : duration;
  }

  step(dt: number, follow: Point): CameraFrame {
    const target = { ...(this.shot.focus ?? follow), zoom: this.shot.zoom };
    this.elapsed += dt;
    if (!this.from || this.elapsed >= this.duration) return this.frame = target;
    const t = this.elapsed / this.duration;
    const ease = t * t * (3 - 2 * t);
    const blend = (a: number, b: number) => a + (b - a) * ease;
    return this.frame = { x: blend(this.from.x, target.x), y: blend(this.from.y, target.y), zoom: blend(this.from.zoom, target.zoom) };
  }
}

type Camera = Phaser.Cameras.Scene2D.Camera;
type ScreenLayer = Phaser.GameObjects.Graphics | Phaser.GameObjects.Image;
const screenLayers = new WeakMap<Camera, { layer: ScreenLayer; x: number; y: number; scaleX: number; scaleY: number }[]>();

// Sky and vignette use viewport coordinates even while the world zooms.
export function keepInScreenSpace(camera: Camera, layer: ScreenLayer): void {
  const layers = screenLayers.get(camera) ?? [];
  layers.push({ layer: layer.setScrollFactor(0), x: layer.x, y: layer.y, scaleX: layer.scaleX, scaleY: layer.scaleY });
  screenLayers.set(camera, layers);
}

export function applyCameraFrame(camera: Camera, frame: CameraFrame, worldWidth: number, shake: Point): void {
  const halfWidth = camera.width / 2, halfHeight = camera.height / 2;
  const edge = Math.min(worldWidth / 2, halfWidth / frame.zoom);
  const x = Math.max(edge, Math.min(worldWidth - edge, frame.x));
  camera.setZoom(frame.zoom).setScroll(x - halfWidth + shake.x, frame.y - halfHeight + shake.y);
  const scale = 1 / frame.zoom;
  for (const screen of screenLayers.get(camera) ?? []) {
    screen.layer.setPosition(halfWidth + (screen.x - halfWidth) * scale, halfHeight + (screen.y - halfHeight) * scale)
      .setScale(screen.scaleX * scale, screen.scaleY * scale);
  }
}

export function cameraView(camera: Pick<Camera, 'width' | 'height' | 'scrollX' | 'scrollY' | 'zoom' | 'roundPixels'>) {
  const width = camera.width / camera.zoom, height = camera.height / camera.zoom;
  const x = camera.roundPixels ? Math.floor(camera.scrollX) : camera.scrollX;
  const y = camera.roundPixels ? Math.floor(camera.scrollY) : camera.scrollY;
  return { x: x + (camera.width - width) / 2, y: y + (camera.height - height) / 2, width, height };
}
