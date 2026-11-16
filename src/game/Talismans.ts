import Phaser from 'phaser';

const PAPER_KEY = 'throwing-talisman';
const INK = 0x282420;
const IVORY = 0xfffaf0;
const LAUNCH_SPEED = 1480;
const FLIGHT_SPEED = 2540;
const ACCELERATION_TIME = .032;
const TRAIL_TIME = .205;
const WALL_PAD = 26;
const FLOOR_PAD = 16;
const TIP_LENGTH = 25.8;

type Trace = { x: number; y: number; tilt: number; age: number };
type Surface = 'wall' | 'floor';
type Contact = { x: number; y: number; direction: number; kind: Surface | 'target' };
type Target = { image: Phaser.GameObjects.Sprite; x: number; y: number };
type Flight = {
  paper: Phaser.GameObjects.Image;
  trail: Trace[];
  direction: number;
  startY: number;
  age: number;
  sampleTime: number;
  active: boolean;
};

function makePaperTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(PAPER_KEY)) return;
  const texture = scene.textures.createCanvas(PAPER_KEY, 64, 100);
  if (!texture) throw new Error('Unable to create talisman texture');
  const ctx = texture.getContext();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#fffbef';
  ctx.strokeStyle = '#24201d';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(12, 5);
  ctx.bezierCurveTo(26, 8, 41, 2, 54, 5);
  ctx.bezierCurveTo(50, 30, 57, 69, 52, 93);
  ctx.lineTo(43, 97);
  ctx.lineTo(36, 93);
  ctx.lineTo(26, 97);
  ctx.lineTo(12, 94);
  ctx.bezierCurveTo(9, 69, 13, 31, 12, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#b6a99a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 13, 28, 72);
  ctx.strokeStyle = '#302724';
  ctx.lineWidth = 3.7;
  ctx.beginPath();
  ctx.moveTo(31, 21);
  ctx.lineTo(40, 29);
  ctx.lineTo(23, 36);
  ctx.lineTo(39, 37);
  ctx.lineTo(24, 54);
  ctx.lineTo(40, 49);
  ctx.lineTo(31, 65);
  ctx.moveTo(30, 29);
  ctx.bezierCurveTo(34, 38, 29, 49, 35, 58);
  ctx.stroke();
  ctx.fillStyle = '#584740';
  ctx.fillRect(29, 71, 11, 9);
  ctx.fillStyle = '#fffbef';
  ctx.fillRect(33, 74, 3, 3);
  texture.refresh();
}

export class Talismans {
  private readonly flights: Flight[] = [];
  private readonly silhouettes = new Map<Phaser.Textures.Frame, ImageData>();
  private readonly ink: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly arena: { floor: number; left: number; right: number },
    private readonly reducedMotion: boolean,
  ) {
    makePaperTexture(scene);
    this.ink = scene.add.graphics().setDepth(10);
  }

  launch(x: number, y: number, direction: number) {
    x = Phaser.Math.Clamp(x, this.arena.left + WALL_PAD, this.arena.right - WALL_PAD);
    const tilt = direction * 1.32;
    const paper = this.scene.add.image(x, y, PAPER_KEY).setDepth(13).setScale(.5, .56).setRotation(tilt);
    this.flights.push({
      paper, startY: y, direction, age: 0, sampleTime: 0, active: true,
      trail: [{ x, y, tilt, age: 0 }],
    });

    const snap = this.scene.add.graphics().setPosition(x, y).setScale(direction, 1).setDepth(11);
    snap.fillStyle(IVORY, .94).fillTriangle(-43, 1, 18, -10, 55, 1);
    snap.fillStyle(INK, .9).fillTriangle(-41, 1, 14, -5, 53, 1);
    snap.lineStyle(2, INK, .73).lineBetween(-36, -9, 17, -15);
    snap.lineStyle(2, INK, .57).lineBetween(-26, 12, 19, 8);
    snap.fillStyle(INK, .68).fillTriangle(-31, -7, 6, -11, 27, -9);
    this.scene.tweens.add({
      targets: snap, x: x + direction * 62, alpha: 0, duration: 100,
      ease: 'Cubic.easeOut', onComplete: () => snap.destroy(),
    });
  }

  advance(
    delta: number,
    target: Target | undefined,
    onContact: (contact: Contact) => void,
  ) {
    const dt = delta / 1000;
    const { left, right, floor } = this.arena;
    for (const flight of this.flights) {
      if (!flight.active) continue;
      const { paper, direction } = flight;
      const oldX = paper.x;
      const oldY = paper.y;
      const oldTilt = paper.rotation;
      const previousAcceleration = Math.exp(-flight.age / ACCELERATION_TIME);
      flight.age += dt;
      // Integrate the short acceleration ramp over the frame so fast shots travel consistently.
      const distance = FLIGHT_SPEED * dt - (FLIGHT_SPEED - LAUNCH_SPEED) * ACCELERATION_TIME *
        (previousAcceleration - Math.exp(-flight.age / ACCELERATION_TIME));
      const nextX = oldX + direction * distance;
      const arch = flight.age * 7.2;
      const nextY = flight.startY - 7 * arch * Math.exp(1 - arch) + 4 * (1 - Math.exp(-flight.age / .55));
      const flutter = this.reducedMotion ? .89 : .61 + Math.abs(Math.cos(flight.age * 46)) * .39;
      const nextTilt = direction * (1.31 + Math.sin(flight.age * 33) * (this.reducedMotion ? .06 : .16));
      const wall = direction > 0 ? right - WALL_PAD : left + WALL_PAD;
      const floorY = floor - FLOOR_PAD;
      let fraction = 1;
      let surface: Surface | undefined;
      if (distance > 0 && (nextX - wall) * direction >= 0) {
        fraction = Phaser.Math.Clamp((wall - oldX) / (nextX - oldX), 0, 1);
        surface = 'wall';
      }
      if (oldY >= floorY || nextY >= floorY) {
        const floorFraction = oldY >= floorY ? 0 : (floorY - oldY) / (nextY - oldY);
        if (floorFraction <= fraction) {
          fraction = floorFraction;
          surface = 'floor';
        }
      }

      let x = Phaser.Math.Linear(oldX, nextX, fraction);
      let y = surface === 'floor' ? floorY : Phaser.Math.Linear(oldY, nextY, fraction);
      let tilt = Phaser.Math.Linear(oldTilt, nextTilt, fraction);
      let contact: Contact | undefined;
      if (target) {
        const hit = this.targetContact(
          target, this.tip(oldX, oldY, oldTilt), this.tip(x, y, tilt),
        );
        if (hit) {
          tilt = Phaser.Math.Linear(oldTilt, tilt, hit.fraction);
          x = hit.x - Math.sin(tilt) * TIP_LENGTH;
          y = hit.y + Math.cos(tilt) * TIP_LENGTH;
          contact = { x: hit.x, y: hit.y, direction, kind: 'target' };
        }
      }
      if (!contact && surface) {
        contact = { x: surface === 'wall' ? wall + direction * WALL_PAD : x,
          y: surface === 'floor' ? floor - 1 : this.tip(x, y, tilt).y, direction, kind: surface };
      }

      paper.setPosition(x, y).setRotation(tilt).setScale(.50 * flutter, .56);
      if (contact || flight.age - flight.sampleTime >= .008) {
        flight.trail.push({ x, y, tilt, age: 0 });
        flight.sampleTime = flight.age;
      }
      if (contact) {
        this.retire(flight, contact);
        onContact(contact);
        if (contact.kind === 'target') return;
      }
    }
  }

  private tip(x: number, y: number, tilt: number) {
    return { x: x + Math.sin(tilt) * TIP_LENGTH, y: y - Math.cos(tilt) * TIP_LENGTH };
  }

  private targetContact(
    target: Target, from: { x: number; y: number }, to: { x: number; y: number },
  ) {
    const { image } = target;
    const frame = image.frame;
    const left = target.x - image.displayOriginX * image.scaleX;
    const top = target.y - image.displayOriginY * image.scaleY;
    if (Math.max(from.x, to.x) < left || Math.min(from.x, to.x) >= left + frame.width * image.scaleX ||
        Math.max(from.y, to.y) < top || Math.min(from.y, to.y) >= top + frame.height * image.scaleY) return;

    let mask = this.silhouettes.get(frame);
    if (!mask) {
      const source = frame.source.image;
      if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement || source instanceof ImageBitmap)) return;
      const canvas = document.createElement('canvas');
      canvas.width = frame.cutWidth;
      canvas.height = frame.cutHeight;
      const context = canvas.getContext('2d')!;
      context.drawImage(source, frame.cutX, frame.cutY, canvas.width, canvas.height,
        0, 0, canvas.width, canvas.height);
      mask = context.getImageData(0, 0, canvas.width, canvas.height);
      this.silhouettes.set(frame, mask);
    }

    // Sweep the visible tip across the current sprite silhouette, including fast frames.
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y)));
    for (let i = 0; i <= steps; i++) {
      const fraction = i / steps;
      const x = Phaser.Math.Linear(from.x, to.x, fraction);
      const y = Phaser.Math.Linear(from.y, to.y, fraction);
      const u = Math.floor((x - left) / image.scaleX);
      const v = Math.floor((y - top) / image.scaleY);
      if (u < 0 || u >= mask.width || v < 0 || v >= mask.height) continue;
      const column = image.flipX ? mask.width - 1 - u : u;
      if (mask.data[(v * mask.width + column) * 4 + 3] >= 128) return { x, y, fraction };
    }
  }

  draw(delta: number) {
    const ink = this.ink.clear();
    const dt = delta / 1000;
    const tailTime = this.reducedMotion ? .12 : TRAIL_TIME;
    for (let index = this.flights.length - 1; index >= 0; index--) {
      const flight = this.flights[index];
      const { trail, direction } = flight;
      for (const trace of trail) trace.age += dt;
      while (trail.length && trail[0].age >= tailTime) trail.shift();
      if (!flight.active && !trail.length) {
        this.flights.splice(index, 1);
        continue;
      }

      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const strength = 1 - a.age / tailTime;
        const curlA = 3 + Math.sin(a.x * .036 + a.age * 15) * (3 + a.age * 23);
        const curlB = 3 + Math.sin(b.x * .036 + b.age * 15) * (3 + b.age * 23);
        ink.lineStyle(1 + strength ** 1.25 * 8, INK, strength * .82)
          .lineBetween(a.x, a.y + curlA, b.x, b.y + curlB);
        ink.lineStyle(1 + strength * 2.3, IVORY, strength * .86)
          .lineBetween(a.x, a.y + curlA - 1.7, b.x, b.y + curlB - 1.7);
        const bendA = 7 + Math.sin(a.x * .028) * (7 + a.age * 23);
        const bendB = 7 + Math.sin(b.x * .028) * (7 + b.age * 23);
        ink.lineStyle(2 + strength * 4.2, 0x675a4d, strength * .32)
          .lineBetween(a.x, a.y - bendA, b.x, b.y - bendB);
        ink.lineStyle(1.2 + strength * 3.1, IVORY, strength * .92)
          .lineBetween(a.x, a.y - bendA, b.x, b.y - bendB);

        if (!this.reducedMotion && (i === trail.length - 3 || i === trail.length - 6)) {
          ink.save().translateCanvas(a.x, a.y).rotateCanvas(a.tilt);
          ink.fillStyle(IVORY, strength * .30).fillRect(-8, -19, 16, 38);
          ink.lineStyle(1.5, INK, strength * .38).strokeRect(-8, -19, 16, 38);
          ink.restore();
        }
        if (i % 3 === 0 && !this.reducedMotion) {
          ink.lineStyle(1.6, INK, strength * .58)
            .lineBetween(a.x - direction * 24, a.y + 16, b.x + direction * 8, b.y + 10);
          const fleck = 3 + strength * 3.6;
          ink.save().translateCanvas(a.x, a.y - 12 - a.age * 28).rotateCanvas(a.tilt + a.age * 4 * direction);
          ink.fillStyle(INK, strength * .59).fillRect(-fleck / 2, -fleck / 2, fleck, fleck);
          ink.restore();
        }
      }
    }
  }

  private retire(flight: Flight, contact: Contact) {
    flight.active = false;
    const paper = flight.paper.setDepth(15);
    this.scene.tweens.add({
      targets: paper,
      delay: contact.kind === 'target' ? 80 : 49,
      duration: 122,
      x: Phaser.Math.Linear(paper.x, contact.x, .55),
      y: Phaser.Math.Linear(paper.y, contact.y, .55),
      scaleY: paper.scaleY * .4,
      alpha: 0,
      ease: 'Quad.easeOut',
      onComplete: () => paper.destroy(),
    });
  }
}
