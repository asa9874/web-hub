import type Phaser from 'phaser';

interface Point { x: number; y: number }
export interface CameraShot { zoom: number; focus?: Point }
interface CameraFrame extends Point { zoom: number; zooming: boolean }

export const FOLLOW_SHOT: CameraShot = { zoom: 1 };
export const LOGICAL_VIEW = { width: 640, height: 360 } as const;
const ZOOM_RASTER_SCALE = 4;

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
    const target = { ...(this.shot.focus ?? follow), zoom: this.shot.zoom, zooming: false };
    this.elapsed += dt;
    if (!this.from || this.elapsed >= this.duration) return this.frame = target;
    const t = this.elapsed / this.duration;
    const zooming = this.from.zoom !== target.zoom;
    const progress = zooming ? t : t * t * (3 - 2 * t);
    const blend = (a: number, b: number) => a + (b - a) * progress;
    return this.frame = { x: blend(this.from.x, target.x), y: blend(this.from.y, target.y), zoom: blend(this.from.zoom, target.zoom), zooming };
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
  // Render source pixels at high resolution throughout the shot. Only the final canvas
  // presentation is filtered during the transition, so pixel edges move as one image.
  const rasterScale = frame.zooming || frame.zoom !== 1 ? ZOOM_RASTER_SCALE : 1;
  const width = LOGICAL_VIEW.width * rasterScale, height = LOGICAL_VIEW.height * rasterScale;
  if (camera.width !== width || camera.height !== height) camera.scene.scale.setGameSize(width, height);
  const canvas = camera.scene.game.canvas;
  const imageRendering = frame.zooming ? 'auto' : '';
  if (canvas.style.imageRendering !== imageRendering) canvas.style.imageRendering = imageRendering;
  camera.roundPixels = rasterScale === 1;
  const zoom = frame.zoom * rasterScale;
  const halfWidth = width / (2 * zoom), halfHeight = height / (2 * zoom);
  const edge = Math.min(worldWidth / 2, halfWidth);
  const x = Math.max(edge, Math.min(worldWidth - edge, frame.x));
  camera.setOrigin(0).setZoom(zoom).setScroll(x - halfWidth + shake.x, frame.y - halfHeight + shake.y);
  const scale = 1 / frame.zoom;
  for (const screen of screenLayers.get(camera) ?? []) {
    screen.layer.setPosition(screen.x * scale, screen.y * scale)
      .setScale(screen.scaleX * scale, screen.scaleY * scale);
  }
}

export function cameraView(camera: Pick<Camera, 'width' | 'height' | 'scrollX' | 'scrollY' | 'zoom' | 'roundPixels' | 'originX' | 'originY'>) {
  const width = camera.width / camera.zoom, height = camera.height / camera.zoom;
  const x = camera.roundPixels ? Math.floor(camera.scrollX) : camera.scrollX;
  const y = camera.roundPixels ? Math.floor(camera.scrollY) : camera.scrollY;
  return { x: x + (camera.width - width) * camera.originX, y: y + (camera.height - height) * camera.originY, width, height };
}
