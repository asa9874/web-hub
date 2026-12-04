import type { Arena } from '../game/Arena';
import type { Direction } from '../game/maps/world';
import './room-slide.css';

type Frame = {
  room: HTMLImageElement; screen: { x: number; y: number }; scale: { x: number; y: number };
  actor?: HTMLCanvasElement; left: number; top: number;
};
const AXIS: Record<Direction, { x: number; y: number }> = {
  north: { x: 0, y: -1 }, south: { x: 0, y: 1 }, east: { x: 1, y: 0 }, west: { x: -1, y: 0 },
};

/** Frozen room frames share one moving track; a single actor crosses the seam. No opacity animation. */
export class RoomSlide {
  private readonly root = document.createElement('div');
  private track = document.createElement('div');
  private from?: Frame;
  private animations: Animation[] = [];

  constructor(parent: HTMLElement) {
    this.root.className = 'room-slide';
    this.root.hidden = true;
    this.root.setAttribute('aria-hidden', 'true');
    parent.append(this.root);
  }

  async capture(scene: Arena, actor = false): Promise<Frame> {
    const pose = scene.travelActor, shadow = scene.travelShadow, camera = scene.cameras.main;
    const screen = camera.matrixCombined.transformPoint(pose.x, pose.y);
    const scale = { x: Math.abs(pose.scaleX) * camera.zoomX, y: Math.abs(pose.scaleY) * camera.zoomY };
    let cutout: HTMLCanvasElement | undefined;
    let left = 0, top = 0;
    if (actor) {
      const frame = pose.frame, sx = scale.x, sy = scale.y;
      // Preserve source detail when a zoomed-out room slides back to a closer camera.
      const resolution = Math.max(1, 1 / Math.min(camera.zoomX, camera.zoomY));
      cutout = document.createElement('canvas');
      cutout.width = Math.ceil((frame.realWidth * sx + 64) * resolution);
      cutout.height = Math.ceil((frame.realHeight * sy + 64) * resolution);
      cutout.style.width = `${cutout.width / resolution}px`;
      cutout.style.height = `${cutout.height / resolution}px`;
      const anchorX = 32 + frame.realWidth * sx * pose.originX;
      const anchorY = 32 + frame.realHeight * sy * pose.originY;
      const ctx = cutout.getContext('2d')!;
      ctx.scale(resolution, resolution);
      ctx.translate(anchorX, anchorY);
      ctx.scale(camera.zoomX, camera.zoomY);
      ctx.rotate(pose.rotation);
      ctx.scale(pose.flipX ? -Math.abs(pose.scaleX) : Math.abs(pose.scaleX), Math.abs(pose.scaleY));
      ctx.globalAlpha = pose.alpha;
      ctx.drawImage(pose.texture.getSourceImage() as CanvasImageSource, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight,
        -frame.realWidth * pose.originX, -frame.realHeight * pose.originY, frame.realWidth, frame.realHeight);
      cutout.className = 'room-slide-actor';
      left = screen.x - anchorX; top = screen.y - anchorY;
      cutout.style.left = `${left}px`; cutout.style.top = `${top}px`;
      cutout.style.transformOrigin = `${anchorX}px ${anchorY}px`;
      // Keep the actor visible while the renderer captures a player-free room frame.
      this.root.replaceChildren(cutout);
      this.root.style.background = 'transparent';
      this.root.dataset.phase = 'hold';
      this.root.hidden = false;
    }
    const visible = pose.visible, shadowVisible = shadow.visible;
    pose.setVisible(false); shadow.setVisible(false);
    try {
      const room = await new Promise<HTMLImageElement>((resolve, reject) => {
        const timer = window.setTimeout(() => reject(new Error('Room frame timeout')), 1500);
        scene.game.renderer.snapshot(result => {
          clearTimeout(timer);
          if (result instanceof HTMLImageElement) resolve(result); else reject(new Error('Room frame unavailable'));
        });
      });
      room.className = 'room-slide-frame'; room.draggable = false;
      if (!actor) {
        // A newly created/woken camera can still have its previous render matrix.
        // Project the destination after the captured render has prepared that matrix.
        camera.matrixCombined.transformPoint(pose.x, pose.y, screen);
      }
      return { room, actor: cutout, screen, scale, left, top };
    } finally { pose.setVisible(visible); shadow.setVisible(shadowVisible); }
  }

  begin(frame: Frame, direction: Direction) {
    this.clear();
    this.from = frame;
    this.track = document.createElement('div');
    this.track.className = 'room-slide-track';
    this.track.append(frame.room);
    this.root.append(this.track);
    if (frame.actor) this.root.append(frame.actor);
    this.root.dataset.direction = direction;
    this.root.dataset.phase = 'hold';
    this.root.hidden = false;
  }

  async play(next: Frame, direction: Direction) {
    const axis = AXIS[direction];
    next.room.style.transform = `translate3d(${axis.x * 100}%,${axis.y * 100}%,0)`;
    this.track.append(next.room);
    this.root.dataset.phase = 'slide';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timing: KeyframeAnimationOptions = { duration: 420, easing: 'cubic-bezier(.25,.6,.3,1)', fill: 'forwards' };
    this.animations.push(this.track.animate([
      { transform: 'translate3d(0,0,0)' }, { transform: `translate3d(${-axis.x * 100}%,${-axis.y * 100}%,0)` },
    ], timing));
    if (this.from?.actor) {
      this.animations.push(this.from.actor.animate([
        { transform: 'translate3d(0,0,0) scale(1,1)' },
        { transform: `translate3d(${next.screen.x - this.from.screen.x}px,${next.screen.y - this.from.screen.y}px,0) scale(${next.scale.x / this.from.scale.x},${next.scale.y / this.from.scale.y})` },
      ], timing));
    }
    const start = document.timeline.currentTime;
    if (typeof start === 'number') for (const animation of this.animations) animation.startTime = start;
    await Promise.all(this.animations.map(animation => animation.finished.catch(() => {})));
  }

  clear() {
    for (const animation of this.animations) animation.cancel();
    this.animations = [];
    this.root.hidden = true;
    this.root.replaceChildren();
    this.root.style.removeProperty('background');
    delete this.root.dataset.phase;
    this.from = undefined;
  }
}
