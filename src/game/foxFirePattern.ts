import { hitBoxesOverlap } from './combat.ts';
import type { HitBounds } from './combat.ts';
import type { AimPoint } from './throwing.ts';

interface FoxFire extends AimPoint {
  id: number;
  heading: number;
  age: number;
  delay: number;
  boost: number;
}

const COUNT = 10;
const RADIUS = 8;
export const FOX_FIRE_LIFETIME = 4.8;
const TOP_SPEED = 206;
const CAST_INTERVAL = 7.2;
export const BLUE_BLAST_RADIUS = 44;
export const BLUE_BLAST_DAMAGE = 14;
export const BLUE_BLAST_TIME = 0.42;
export const FOX_FIRE_BURST_TIME = 0.34;
export const FOX_FIRE_DAMAGE = 8;

function bounds(fire: FoxFire): HitBounds {
  return { x: fire.x - RADIUS, y: fire.y - RADIUS, width: RADIUS * 2, height: RADIUS * 2 };
}

export class FoxFirePattern {
  fires: FoxFire[] = [];
  blueTarget?: AimPoint;
  bolt?: { start: AimPoint; target: AimPoint; age: number; travel: number };
  private untilCast = 2.8;
  private serial = 0;
  private castOrigin?: AimPoint;
  private nextBlue = false;

  get blueBlast() {
    if (!this.bolt) return undefined;
    const age = this.bolt.age - this.bolt.travel - 0.18;
    if (age >= 0 && age < BLUE_BLAST_TIME) return { ...this.bolt.target, age };
  }

  get blueFlight() {
    const bolt = this.bolt;
    if (!bolt || this.blueBlast) return undefined;
    const t = Math.min(1, bolt.age / bolt.travel);
    const progress = t < 0.6 ? 0.82 * (t / 0.6) ** 2 : 1 - 0.18 * ((1 - t) / 0.4) ** 6;
    const dx = bolt.target.x - bolt.start.x;
    const dy = bolt.target.y - bolt.start.y;
    return { x: bolt.start.x + dx * progress, y: bolt.start.y + dy * progress,
      angle: Math.atan2(dy, dx), age: bolt.age, braking: t >= 0.6 };
  }

  get charge(): number { return Math.max(0, 1 - this.untilCast / 0.76); }

  get burst(): (AimPoint & { age: number }) | undefined {
    const age = CAST_INTERVAL - this.untilCast;
    if (this.castOrigin && age < FOX_FIRE_BURST_TIME) return { ...this.castOrigin, age };
  }

  clear(): void {
    this.fires = [];
    this.untilCast = 2.8;
    this.castOrigin = undefined;
    this.nextBlue = false;
    this.blueTarget = undefined;
    this.bolt = undefined;
  }

  step(dt: number, origin: AimPoint, player: AimPoint, floorY: number, worldWidth: number, body?: HitBounds) {
    this.untilCast -= dt;
    let blueHit = false;
    if (this.bolt) {
      const blastAt = this.bolt.travel + 0.18;
      const previousAge = this.bolt.age;
      this.bolt.age += dt;
      if (body && previousAge < blastAt && this.bolt.age >= blastAt) {
        const { x, y } = this.bolt.target;
        const dx = x - Math.max(body.x, Math.min(body.x + body.width, x));
        const dy = y - Math.max(body.y, Math.min(body.y + body.height, y));
        blueHit = dx * dx + dy * dy <= BLUE_BLAST_RADIUS ** 2;
      }
      if (this.bolt.age >= blastAt + BLUE_BLAST_TIME) {
        this.bolt = undefined;
        this.blueTarget = undefined;
      }
    }
    if (this.nextBlue && this.charge > 0 && !this.blueTarget) {
      this.blueTarget = { x: Math.max(BLUE_BLAST_RADIUS, Math.min(worldWidth - BLUE_BLAST_RADIUS, player.x)), y: floorY - 13 };
    }
    for (const fire of this.fires) {
      fire.age += dt;
      const seeking = Math.max(0, fire.age - fire.delay);
      const ramp = Math.max(0, Math.min(1, (seeking - 0.16) / 0.95));
      fire.boost = ramp * ramp * (3 - 2 * ramp);
      if (seeking > 0) {
        const target = Math.atan2(player.y - fire.y, player.x - fire.x);
        const delta = target - fire.heading;
        const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
        // Turn into the pursuit before accelerating. Fast flames carry their momentum past a dodge.
        const turnRate = 2.7 - 1.35 * fire.boost;
        fire.heading += Math.max(-turnRate, Math.min(turnRate, turn * 3.4)) * dt;
      }
      const launchSpeed = 118 - 70 * Math.min(fire.age, fire.delay);
      const speed = launchSpeed + (TOP_SPEED - launchSpeed) * fire.boost;
      fire.x += Math.cos(fire.heading) * speed * dt;
      fire.y = Math.min(floorY - 11, fire.y + Math.sin(fire.heading) * speed * dt);
    }
    this.fires = this.fires.filter(fire => fire.age < FOX_FIRE_LIFETIME && fire.x > -20 && fire.x < worldWidth + 20 && fire.y > -115);
    if (this.untilCast > 0) return { cast: false, blueHit };
    this.untilCast = CAST_INTERVAL;
    this.castOrigin = { ...origin };
    if (this.nextBlue && this.blueTarget) {
      const distance = Math.hypot(this.blueTarget.x - origin.x, this.blueTarget.y - origin.y);
      this.bolt = { start: { ...origin }, target: this.blueTarget, age: 0, travel: Math.max(0.42, Math.min(0.9, distance / 540)) };
      this.nextBlue = false;
      return { cast: true, blueHit };
    }
    this.nextBlue = true;
    this.fires = Array.from({ length: COUNT }, (_, i) => ({
      ...origin, id: --this.serial, heading: -Math.PI + 0.13 + (Math.PI - 0.26) * i / (COUNT - 1),
      age: 0, delay: 0.48 + (i % 5) * 0.075, boost: 0,
    }));
    return { cast: true, blueHit };
  }

  targets() {
    return this.fires.map(fire => ({ id: fire.id, ...bounds(fire), singleHit: true }));
  }

  remove(id: number): FoxFire | undefined {
    const index = this.fires.findIndex(fire => fire.id === id);
    if (index >= 0) return this.fires.splice(index, 1)[0];
  }

  touch(body: HitBounds): FoxFire | undefined {
    const fire = this.fires.find(fire => fire.age > 0.28 && hitBoxesOverlap(body, bounds(fire)));
    if (fire) return this.remove(fire.id);
  }
}
