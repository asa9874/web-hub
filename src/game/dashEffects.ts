import type Phaser from 'phaser';
import { MOVEMENT } from './controller.ts';
import type { PlayerEvent } from './controller.ts';
import burstUrl from '../../assets/effects/dash/seolwol-dash-burst.png?url';
import burstData from '../../assets/effects/dash/seolwol-dash-burst.json';

const BURST = burstData.meta.pixelfx;
const BURST_KEY = 'seolwol-dash-burst';
const STAMP_INTERVAL = 32;
const ECHO_LIFE = 0.16;
const BODY_CENTER = 40;
type DashStart = Extract<PlayerEvent, { type: 'dashStart' }>;
type DashEnd = Extract<PlayerEvent, { type: 'dashEnd' }>;

interface Echo {
  image: Phaser.GameObjects.Image;
  age: number;
  dx: number;
  dy: number;
  length: number;
}

export class DashEffects {
  private readonly lines: Phaser.GameObjects.Graphics;
  private echoes: Echo[] = [];
  private bursts: { image: Phaser.GameObjects.Image; age: number }[] = [];
  private path?: { x: number; y: number; dx: number; dy: number; distance: number; nextStamp: number };
  readonly kick = { x: 0, y: 0 };

  static preload(scene: Phaser.Scene): void {
    if (scene.textures.exists(BURST_KEY)) return;
    const [frameWidth, frameHeight] = BURST.frameSize;
    scene.load.spritesheet(BURST_KEY, burstUrl, { frameWidth, frameHeight });
  }

  constructor(private readonly scene: Phaser.Scene, private readonly reducedMotion: boolean) {
    this.lines = scene.add.graphics().setDepth(9.2);
  }

  start(event: DashStart, actor: Phaser.GameObjects.Sprite): void {
    if (this.reducedMotion) return;
    const { x, y, directionX: dx, directionY: dy } = event;
    this.path = { x, y, dx, dy, distance: 0, nextStamp: STAMP_INTERVAL };
    this.stamp(actor, x, y, dx, dy, 0);
    this.burst(x, y - BODY_CENTER, Math.atan2(dy, dx), 1);
    this.kick.x = dx * 2.5;
    this.kick.y = dy * 1.8;
  }

  advance(x: number, y: number, actor: Phaser.GameObjects.Sprite): void {
    const path = this.path;
    if (!path) return;
    const distance = Math.hypot(x - path.x, y - path.y);
    const total = path.distance + distance;
    while (path.nextStamp <= total && distance > 0) {
      const t = (path.nextStamp - path.distance) / distance;
      this.stamp(actor, path.x + (x - path.x) * t, path.y + (y - path.y) * t,
        path.dx, path.dy, Math.min(58, path.nextStamp));
      path.nextStamp += STAMP_INTERVAL;
    }
    path.x = x; path.y = y; path.distance = total;
  }

  end(event: DashEnd, actor: Phaser.GameObjects.Sprite): void {
    if (this.reducedMotion) return;
    this.advance(event.x, event.y, actor);
    this.path = undefined;
    const { x, y, directionX: dx, directionY: dy } = event;
    if (event.contact === 'wall') {
      this.burst(x + Math.sign(dx) * MOVEMENT.bodyHalfWidth, y - BODY_CENTER, dx > 0 ? 0 : Math.PI, 0.72);
    } else if (event.contact === 'floor' || event.contact === 'ceiling') {
      const floor = event.contact === 'floor';
      this.burst(x, floor ? y : y - MOVEMENT.bodyHeight, floor ? Math.PI / 2 : -Math.PI / 2, 0.63);
    } else {
      this.burst(x, y - BODY_CENTER, Math.atan2(dy, dx), 0.52);
    }
  }

  private stamp(actor: Phaser.GameObjects.Sprite, x: number, y: number, dx: number, dy: number, length: number): void {
    const image = this.scene.add.image(Math.round(x), Math.round(y), actor.texture.key, actor.frame.name)
      .setOrigin(actor.originX, actor.originY).setFlipX(dx === 0 ? actor.flipX : dx < 0)
      .setDepth(9.4).setTintFill(length === 0 ? 0x9b73b4 : 0xc2a2df).setAlpha(0.42);
    this.echoes.push({ image, age: 0, dx, dy, length });
  }

  private burst(x: number, y: number, angle: number, scale: number): void {
    const [width, height] = BURST.frameSize;
    const [px, py] = BURST.pivot;
    const image = this.scene.add.image(Math.round(x), Math.round(y), BURST_KEY, 0)
      .setOrigin(px / width, py / height).setRotation(angle).setScale(scale).setDepth(9.6);
    this.bursts.push({ image, age: 0 });
  }

  update(dt: number): void {
    const decay = Math.exp(-dt * 18);
    this.kick.x *= decay; this.kick.y *= decay;
    this.lines.clear();
    this.echoes = this.echoes.filter(echo => {
      echo.age += dt;
      if (echo.age >= ECHO_LIFE) { echo.image.destroy(); return false; }
      const remaining = 1 - echo.age / ECHO_LIFE;
      echo.image.setAlpha(0.42 * remaining ** 1.6);
      this.drawLines(echo, remaining);
      return true;
    });
    this.bursts = this.bursts.filter(burst => {
      burst.age += dt;
      const frame = Math.floor(burst.age * BURST.fps);
      if (frame >= BURST.frames) { burst.image.destroy(); return false; }
      burst.image.setFrame(frame);
      return true;
    });
  }

  private drawLines({ image, dx, dy, length }: Echo, fade: number): void {
    for (const [offset, fraction, color] of [[-12, 0.6, 0xbea5e0], [2, 1, 0xf3def3], [15, 0.77, 0xb076a6]]) {
      const tail = length * fraction * fade;
      const x = image.x - dy * offset;
      const y = image.y - BODY_CENTER + dx * offset;
      this.lines.fillStyle(color, 0.64 * fade);
      for (let d = 8; d <= tail; d++) this.lines.fillRect(Math.round(x - dx * d), Math.round(y - dy * d), 1, 1);
    }
  }

  clear(): void {
    for (const { image } of [...this.echoes, ...this.bursts]) image.destroy();
    this.echoes = []; this.bursts = []; this.path = undefined;
    this.kick.x = 0; this.kick.y = 0;
    this.lines.clear();
  }

  snapshot() {
    return { echoes: this.echoes.length, bursts: this.bursts.length };
  }
}
