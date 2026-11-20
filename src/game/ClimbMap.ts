import Phaser from 'phaser';
import { CLIMB_MAP } from './maps/climb';

/** Empty climbing region. Scenery is decorative; no gameplay objects or colliders. */
export class ClimbMap extends Phaser.Scene {
  private targetY: number = CLIMB_MAP.height;
  private keys = new Set<string>();
  private drag?: { y: number; cameraY: number; pointerId: number };
  private landscape!: Phaser.GameObjects.Image;
  private reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private readonly altitude: (progress: number) => void) {
    super('moonrise');
  }

  preload() {
    this.load.image('moonrise-background', import.meta.env.BASE_URL + 'art/moonrise-background.webp');
  }

  create() {
    if (!this.textures.exists('moonrise-background')) {
      document.getElementById('map-loading')!.textContent = '배경을 불러오지 못했습니다. 새로고침해 주세요.';
      return;
    }
    this.cameras.main.setBackgroundColor('#f2eee8').setBounds(0, 0, CLIMB_MAP.width, CLIMB_MAP.height);
    this.drawLandscape();
    this.resize();
    this.scale.on('resize', this.resize, this);

    const canvas = this.game.canvas;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const pixels = event.deltaY * (event.deltaMode === 1 ? 28 : event.deltaMode === 2 ? canvas.clientHeight : 1);
      this.pan(pixels / this.cameras.main.zoom);
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(event.pointerId);
      this.drag = { y: event.clientY, cameraY: this.targetY, pointerId: event.pointerId };
      canvas.classList.add('dragging');
    };
    const move = (event: PointerEvent) => {
      if (!this.drag) return;
      this.targetY = this.limit(this.drag.cameraY + (this.drag.y - event.clientY) / this.cameras.main.zoom);
    };
    const up = () => { this.drag = undefined; canvas.classList.remove('dragging'); };
    const supported = ['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'PageUp', 'PageDown', 'Home', 'End'];
    const keydown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey || !supported.includes(event.code)) return;
      if (event.target instanceof HTMLElement && event.target.closest('a, button')) return;
      event.preventDefault();
      this.keys.add(event.code);
      if (event.repeat) return;
      if (event.code === 'Home') this.targetY = 0;
      if (event.code === 'End') this.targetY = this.limit(CLIMB_MAP.height);
      if (event.code === 'PageUp') this.pan(-this.cameras.main.displayHeight * .82);
      if (event.code === 'PageDown') this.pan(this.cameras.main.displayHeight * .82);
    };
    const keyup = (event: KeyboardEvent) => this.keys.delete(event.code);
    const blur = () => { this.keys.clear(); up(); };
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', '빈 등반 맵. 위아래 방향키, 휠 또는 드래그로 둘러보기');
    canvas.addEventListener('wheel', wheel, { passive: false });
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('lostpointercapture', up);
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', blur);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.resize, this);
      canvas.removeEventListener('wheel', wheel);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('lostpointercapture', up);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', blur);
    });
    document.getElementById('map-loading')!.hidden = true;
  }

  private limit(y: number) {
    return Phaser.Math.Clamp(y, 0, Math.max(0, CLIMB_MAP.height - this.cameras.main.displayHeight));
  }

  clearInput() {
    this.keys.clear();
    if (this.drag && this.game.canvas.hasPointerCapture(this.drag.pointerId)) {
      this.game.canvas.releasePointerCapture(this.drag.pointerId);
    }
    this.drag = undefined;
    this.game.canvas.classList.remove('dragging');
  }

  private pan(distance: number) { this.targetY = this.limit(this.targetY + distance); }

  private resize() {
    const camera = this.cameras.main;
    const previousHeight = camera.displayHeight;
    const previousCenter = this.targetY + previousHeight / 2;
    const atBottom = this.targetY >= CLIMB_MAP.height - previousHeight - 2;
    // Fit the grid-defined room width; map height never determines zoom.
    camera.setZoom(Math.max(camera.width / CLIMB_MAP.width, camera.height / CLIMB_MAP.height));
    this.targetY = atBottom ? this.limit(CLIMB_MAP.height) : this.limit(previousCenter - camera.displayHeight / 2);
    camera.centerOn(CLIMB_MAP.width / 2, this.targetY + camera.displayHeight / 2);
    this.frameLandscape(this.targetY);
    this.altitude(1 - this.targetY / Math.max(1, CLIMB_MAP.height - camera.displayHeight));
  }

  update(_time: number, delta: number) {
    if (!this.landscape) return;
    const camera = this.cameras.main;
    const direction = Number(this.keys.has('ArrowDown') || this.keys.has('KeyS')) -
      Number(this.keys.has('ArrowUp') || this.keys.has('KeyW'));
    this.pan(direction * Math.min(delta, 50) * 1.4 / camera.zoom);
    const currentY = camera.midPoint.y - camera.displayHeight / 2;
    const next = this.reducedMotion || this.drag ? this.targetY : Phaser.Math.Linear(
      currentY, this.targetY, 1 - Math.exp(-Math.min(delta, 50) / 85),
    );
    camera.centerOn(CLIMB_MAP.width / 2, next + camera.displayHeight / 2);
    this.frameLandscape(this.limit(next));
    this.altitude(1 - this.limit(next) / Math.max(1, CLIMB_MAP.height - camera.displayHeight));
  }

  private drawLandscape() {
    this.landscape = this.add.image(CLIMB_MAP.width / 2, 0, 'moonrise-background').setOrigin(.5, 0);
    this.landscape.setScale(CLIMB_MAP.width / this.landscape.width);
  }

  private frameLandscape(top: number) {
    // A slower background scroll preserves the artwork's aspect ratio across the taller world.
    // Its top and bottom align with the world ends; the moon stays round on every viewport.
    const travel = CLIMB_MAP.height - this.cameras.main.displayHeight;
    this.landscape.y = top / Math.max(1, travel) * (CLIMB_MAP.height - this.landscape.displayHeight);
  }
}
