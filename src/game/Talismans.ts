import Phaser from 'phaser';

const PAPER_KEY = 'throwing-talisman';
const INK = 0x282420;
const IVORY = 0xfffaf0;
const LAUNCH_SPEED = 1480;
const FLIGHT_SPEED = 2540;
const ACCELERATION_TIME = .032;
const TRAIL_TIME = .205;
const TIP_LENGTH = 25.8;

type Trace = { x: number; y: number; tilt: number; age: number };
type Surface = 'wall' | 'floor' | 'ceiling';
type Contact = { x: number; y: number; direction: number } & (
  { kind: Surface | 'target' } | { kind: 'training-target'; targetId: string }
);
export type TalismanCircle = { id: string; x: number; y: number; radius: number; active: boolean };
type Target = { image: Phaser.GameObjects.Sprite; x: number; y: number };
type Flight = {
  paper: Phaser.GameObjects.Image;
  trail: Trace[];
  direction: number;
  angle: number;
  x: number; y: number; dx: number; dy: number;
  lead: number; range: number; travelled: number; surface: Surface;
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

  launch(x: number, y: number, angle: number, direction: number, lead: number) {
    const { left, right, floor } = this.arena;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const wallDistance = dx === 0 ? Infinity : ((dx < 0 ? left : right) - x) / dx;
    const verticalDistance = dy === 0 ? Infinity : ((dy < 0 ? 0 : floor) - y) / dy;
    const surface = wallDistance <= verticalDistance ? 'wall' : dy < 0 ? 'ceiling' : 'floor';
    const range = Math.max(0, Math.min(wallDistance, verticalDistance));
    lead = Math.min(lead, range);
    const tilt = angle + Math.PI / 2;
    const paperX = x + dx * (lead - TIP_LENGTH);
    const paperY = y + dy * (lead - TIP_LENGTH);
    const paper = this.scene.add.image(paperX, paperY, PAPER_KEY).setDepth(13).setScale(.5, .56).setRotation(tilt);
    this.flights.push({
      paper, x, y, dx, dy, angle, direction, lead, range, surface, travelled: 0, age: 0, sampleTime: 0, active: true,
      trail: [{ x: paperX, y: paperY, tilt, age: 0 }],
    });

    const snap = this.scene.add.graphics().setPosition(paperX, paperY).setRotation(angle).setDepth(11);
    snap.fillStyle(IVORY, .94).fillTriangle(-43, 1, 18, -10, 55, 1);
    snap.fillStyle(INK, .9).fillTriangle(-41, 1, 14, -5, 53, 1);
    snap.lineStyle(2, INK, .73).lineBetween(-36, -9, 17, -15);
    snap.lineStyle(2, INK, .57).lineBetween(-26, 12, 19, 8);
    snap.fillStyle(INK, .68).fillTriangle(-31, -7, 6, -11, 27, -9);
    this.scene.tweens.add({
      targets: snap, x: paperX + dx * 62, y: paperY + dy * 62, alpha: 0, duration: 100,
      ease: 'Cubic.easeOut', onComplete: () => snap.destroy(),
    });
  }

  advance(
    delta: number,
    target: Target | undefined,
    onContact: (contact: Contact) => void,
    circles: readonly TalismanCircle[] = [],
  ) {
    const dt = delta / 1000;
    for (const flight of this.flights) {
      if (!flight.active) continue;
      const { paper, direction, angle, x, y, dx, dy } = flight;
      const from = { x: x + dx * flight.travelled, y: y + dy * flight.travelled };
      flight.age += dt;
      const ramp = 1 - Math.exp(-flight.age / ACCELERATION_TIME);
      const travel = flight.lead + FLIGHT_SPEED * flight.age - (FLIGHT_SPEED - LAUNCH_SPEED) * ACCELERATION_TIME * ramp;
      flight.travelled = Math.min(travel, flight.range);
      let tip = { x: x + dx * flight.travelled, y: y + dy * flight.travelled };
      const flutter = this.reducedMotion ? .89 : .61 + Math.abs(Math.cos(flight.age * 46)) * .39;
      const tilt = angle + Math.PI / 2 + Math.sin(flight.age * 33) * (this.reducedMotion ? .06 : .16);
      let contact: Contact | undefined;
      if (target) {
        const hit = this.targetContact(target, from, tip);
        if (hit) {
          tip = hit;
          contact = { ...tip, direction, kind: 'target' };
        }
      }
      for (const circle of circles) {
        if (!circle.active) continue;
        const hit = segmentCircleContact(from, tip, circle);
        if (hit) {
          tip = hit;
          contact = { ...hit, direction, kind: 'training-target', targetId: circle.id };
        }
      }
      if (!contact && travel >= flight.range) {
        contact = { ...tip, direction, kind: flight.surface };
      }

      const paperX = tip.x - Math.sin(tilt) * TIP_LENGTH;
      const paperY = tip.y + Math.cos(tilt) * TIP_LENGTH;
      paper.setPosition(paperX, paperY).setRotation(tilt).setScale(.50 * flutter, .56);
      if (contact || flight.age - flight.sampleTime >= .008) {
        flight.trail.push({ x: paperX, y: paperY, tilt, age: 0 });
        flight.sampleTime = flight.age;
      }
      if (contact) {
        this.retire(flight, contact);
        onContact(contact);
        if (contact.kind === 'target') return;
      }
    }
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
      if (mask.data[(v * mask.width + column) * 4 + 3] >= 128) return { x, y };
    }
  }

  draw(delta: number) {
    const ink = this.ink.clear();
    const dt = delta / 1000;
    const tailTime = this.reducedMotion ? .12 : TRAIL_TIME;
    for (let index = this.flights.length - 1; index >= 0; index--) {
      const flight = this.flights[index];
      const { trail, dx, dy } = flight;
      const nx = -dy;
      const ny = dx;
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
          .lineBetween(a.x + nx * curlA, a.y + ny * curlA, b.x + nx * curlB, b.y + ny * curlB);
        ink.lineStyle(1 + strength * 2.3, IVORY, strength * .86)
          .lineBetween(a.x + nx * (curlA - 1.7), a.y + ny * (curlA - 1.7),
            b.x + nx * (curlB - 1.7), b.y + ny * (curlB - 1.7));
        const bendA = 7 + Math.sin(a.x * .028) * (7 + a.age * 23);
        const bendB = 7 + Math.sin(b.x * .028) * (7 + b.age * 23);
        ink.lineStyle(2 + strength * 4.2, 0x675a4d, strength * .32)
          .lineBetween(a.x - nx * bendA, a.y - ny * bendA, b.x - nx * bendB, b.y - ny * bendB);
        ink.lineStyle(1.2 + strength * 3.1, IVORY, strength * .92)
          .lineBetween(a.x - nx * (bendA + 1), a.y - ny * (bendA + 1), b.x - nx * bendB, b.y - ny * bendB);

        if (!this.reducedMotion && (i === trail.length - 3 || i === trail.length - 6)) {
          ink.save().translateCanvas(a.x, a.y).rotateCanvas(a.tilt);
          ink.fillStyle(IVORY, strength * .30).fillRect(-8, -19, 16, 38);
          ink.lineStyle(1.5, INK, strength * .38).strokeRect(-8, -19, 16, 38);
          ink.restore();
        }
        if (i % 3 === 0 && !this.reducedMotion) {
          ink.lineStyle(1.6, INK, strength * .58)
            .lineBetween(a.x - dx * 24 + nx * 16, a.y - dy * 24 + ny * 16,
              b.x + dx * 8 + nx * 10, b.y + dy * 8 + ny * 10);
          const fleck = 3 + strength * 3.6;
          const offset = 12 + a.age * 28;
          ink.save().translateCanvas(a.x - nx * offset, a.y - ny * offset).rotateCanvas(a.tilt + a.age * 4);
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

/** First contact along the swept tip; fast shots cannot tunnel through a seal. */
export function segmentCircleContact(from: { x: number; y: number }, to: { x: number; y: number },
  circle: Pick<TalismanCircle, 'x' | 'y' | 'radius'>) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const ox = from.x - circle.x, oy = from.y - circle.y;
  const c = ox * ox + oy * oy - circle.radius * circle.radius;
  if (c <= 0) return { ...from };
  const a = dx * dx + dy * dy;
  if (a < .000001) return;
  const b = 2 * (ox * dx + oy * dy), discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return;
  const t = (-b - Math.sqrt(discriminant)) / (2 * a);
  if (t >= 0 && t <= 1) return { x: from.x + dx * t, y: from.y + dy * t };
}
