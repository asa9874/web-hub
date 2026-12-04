import Phaser from 'phaser';
import { MOON_SEAL } from './MoonSeal';
import type { SealCharge, SealFlight, SealPulse } from './MoonSeal';
import { MoonSealVFX } from './vfx/MoonSealVFX';

type Surface = 'wall' | 'floor' | 'ceiling';
type Contact = { x: number; y: number; direction: number } & (
  { kind: Surface | 'target' } | { kind: 'training-target'; targetId: string }
);
export type TalismanCircle = { id: string; x: number; y: number; radius: number; active: boolean };
type Target = { image: Phaser.GameObjects.Sprite; x: number; y: number };
type Point = { x: number; y: number };

/** A committed, non-piercing moon seal. Each visible tip is swept against actual sprite alpha. */
export class Talismans {
  private readonly flights: SealFlight[] = [];
  private readonly pulses: SealPulse[] = [];
  private readonly silhouettes = new Map<Phaser.Textures.Frame, ImageData>();
  private readonly vfx: MoonSealVFX;
  private gathering?: SealCharge;
  private now = 0;
  private serial = 0;

  constructor(scene: Phaser.Scene, private readonly arena: { floor: number; left: number; right: number }, reducedMotion: boolean) {
    this.vfx = new MoonSealVFX(scene, arena.floor, reducedMotion);
  }
  charge(x?: number, y = 0, angle = 0, progress = 0) {
    this.gathering = x === undefined ? undefined : { x, y, angle, progress };
  }
  private pulse(pulse: SealPulse) {
    if (this.pulses.length >= MOON_SEAL.maxPulses) this.pulses.shift();
    this.pulses.push(pulse);
  }
  launch(x: number, y: number, angle: number, direction: number, lead: number, now = this.now) {
    this.now = now; this.gathering = undefined;
    if (this.flights.length >= MOON_SEAL.maxFlights) {
      const old = this.flights.findIndex(f => !f.active);
      if (old < 0) return;
      this.flights.splice(old, 1);
    }
    const { left, right, floor } = this.arena, dx = Math.cos(angle), dy = Math.sin(angle);
    const wallDistance = Math.abs(dx) < 1e-8 ? Infinity : ((dx < 0 ? left : right) - x) / dx;
    const verticalDistance = Math.abs(dy) < 1e-8 ? Infinity : ((dy < 0 ? 0 : floor) - y) / dy;
    const surface: Surface = wallDistance <= verticalDistance ? 'wall' : dy < 0 ? 'ceiling' : 'floor';
    const range = Math.max(0, Math.min(wallDistance, verticalDistance)), id = ++this.serial;
    this.flights.push({ id, x, y, dx, dy, angle, direction, lead: Math.min(lead, range), range, surface,
      travelled: 0, age: 0, active: true, trail: [{ x, y, born: now }] });
    this.pulse({ x, y, angle, born: now, id, kind: 'launch', power: 1 });
  }
  advance(delta: number, target: Target | undefined, onContact: (contact: Contact) => void,
    circles: readonly TalismanCircle[] = [], now = this.now + delta) {
    this.now = now;
    for (const flight of this.flights) {
      if (!flight.active) continue;
      const { x, y, dx, dy, direction } = flight;
      const from = { x: x + dx * flight.travelled, y: y + dy * flight.travelled };
      flight.age += delta / 1000;
      const ramp = 1 - Math.exp(-flight.age / MOON_SEAL.acceleration);
      const travel = flight.lead + MOON_SEAL.speed * flight.age
        - (MOON_SEAL.speed - MOON_SEAL.launchSpeed) * MOON_SEAL.acceleration * ramp;
      flight.travelled = Math.min(travel, flight.range);
      let tip = { x: x + dx * flight.travelled, y: y + dy * flight.travelled };
      let contact: Contact | undefined;
      if (target) {
        const hit = this.targetContact(target, from, tip);
        if (hit) { tip = hit; contact = { ...hit, direction, kind: 'target' }; }
      }
      for (const circle of circles) {
        if (!circle.active) continue;
        const hit = segmentCircleContact(from, tip, circle);
        if (hit) { tip = hit; contact = { ...hit, direction, kind: 'training-target', targetId: circle.id }; }
      }
      if (!contact && travel >= flight.range) contact = { ...tip, direction, kind: flight.surface };
      const steps = Math.max(1, Math.ceil(Math.hypot(tip.x - from.x, tip.y - from.y) / 18));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        flight.trail.push({ x: Phaser.Math.Linear(from.x, tip.x, t), y: Phaser.Math.Linear(from.y, tip.y, t), born: now - delta * (1-t) });
      }
      if (flight.trail.length > 36) flight.trail.splice(0, flight.trail.length - 36);
      if (contact) {
        flight.active = false;
        this.pulse({ x: tip.x, y: tip.y, angle: flight.angle, born: now, id: flight.id, kind: 'impact', power: contact.kind === 'target' ? 1 : .62 });
        onContact(contact);
        // The damage callback can enter hit-stop or a phase transition.
        if (contact.kind === 'target') return;
      }
    }
  }
  private targetContact(target: Target, from: Point, to: Point) {
    const { image } = target, frame = image.frame;
    const left = target.x - image.displayOriginX * image.scaleX;
    const top = target.y - image.displayOriginY * image.scaleY;
    const radius = 4;
    if (Math.max(from.x,to.x) < left-radius || Math.min(from.x,to.x) >= left+frame.width*image.scaleX+radius ||
        Math.max(from.y,to.y) < top-radius || Math.min(from.y,to.y) >= top+frame.height*image.scaleY+radius) return;
    let mask = this.silhouettes.get(frame);
    if (!mask) {
      const source = frame.source.image;
      if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement || source instanceof ImageBitmap)) return;
      const canvas = document.createElement('canvas'); canvas.width = frame.cutWidth; canvas.height = frame.cutHeight;
      const context = canvas.getContext('2d')!;
      context.drawImage(source,frame.cutX,frame.cutY,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
      mask = context.getImageData(0,0,canvas.width,canvas.height); this.silhouettes.set(frame,mask);
    }
    const distance = Math.hypot(to.x-from.x,to.y-from.y), steps = Math.max(1,Math.ceil(distance));
    const nx = distance ? -(to.y-from.y)/distance : 0, ny = distance ? (to.x-from.x)/distance : 1;
    for (let i=0;i<=steps;i++) {
      const t=i/steps,x=Phaser.Math.Linear(from.x,to.x,t),y=Phaser.Math.Linear(from.y,to.y,t);
      for (const offset of [-radius,0,radius]) {
        const u=Math.floor((x+nx*offset-left)/image.scaleX),v=Math.floor((y+ny*offset-top)/image.scaleY);
        if(u<0||u>=mask.width||v<0||v>=mask.height)continue;
        const column=image.flipX?mask.width-1-u:u;
        if(mask.data[(v*mask.width+column)*4+3]>=128)return {x,y};
      }
    }
  }
  draw(now: number) {
    this.now = now;
    for (let i=this.flights.length-1;i>=0;i--) {
      const f=this.flights[i];
      while(f.trail.length&&now-f.trail[0].born>=MOON_SEAL.trailLife)f.trail.shift();
      if(!f.active&&!f.trail.length)this.flights.splice(i,1);
    }
    for(let i=this.pulses.length-1;i>=0;i--) {
      const p=this.pulses[i],life=p.kind==='impact'?MOON_SEAL.impactLife:MOON_SEAL.launchLife;
      if(now-p.born>=life)this.pulses.splice(i,1);
    }
    this.vfx.draw(now,this.flights,this.pulses,this.gathering);
  }
  clear() { this.flights.length=0;this.pulses.length=0;this.gathering=undefined;this.vfx.clear(); }
}

/** First contact along the swept tip; fast shots cannot tunnel through a seal. */
export function segmentCircleContact(from: Point, to: Point,
  circle: Pick<TalismanCircle, 'x' | 'y' | 'radius'>) {
  const dx=to.x-from.x,dy=to.y-from.y,ox=from.x-circle.x,oy=from.y-circle.y;
  const c=ox*ox+oy*oy-circle.radius*circle.radius;
  if(c<=0)return {...from};
  const a=dx*dx+dy*dy;if(a<.000001)return;
  const b=2*(ox*dx+oy*dy),discriminant=b*b-4*a*c;if(discriminant<0)return;
  const t=(-b-Math.sqrt(discriminant))/(2*a);
  if(t>=0&&t<=1)return {x:from.x+dx*t,y:from.y+dy*t};
}
