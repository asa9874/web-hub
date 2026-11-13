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
const CEILING_MARGIN = 270;
const CAST_INTERVAL = 6.2;
const FIRST_CAST = 2.8;
const COPY_FIRST_CAST = 3.4;
const TELEGRAPH_TIME = 0.76;
const BLUE_SHOT_COUNT = 3;
const BLUE_SHOT_GAP = 0.34;
const BLUE_FUSE = 0.18;
export const BLUE_BLAST_RADIUS = 44;
export const BLUE_BLAST_DAMAGE = 14;
const BLUE_BLAST_TIME = 0.5;
export const FOX_FIRE_BURST_TIME = 0.34;
export const FOX_FIRE_DAMAGE = 8;

function bounds(fire: FoxFire): HitBounds {
  return { x: fire.x - RADIUS, y: fire.y - RADIUS, width: RADIUS * 2, height: RADIUS * 2 };
}

export class FoxFirePattern {
  fires: FoxFire[] = [];
  blueTarget?: AimPoint;
  bolt?: { start: AimPoint; target: AimPoint; age: number; travel: number };
  private untilCast: number;
  private serial: number;
  private castOrigin?: AimPoint;
  private blueShots = 0;
  private nextPattern: 'homing' | 'blue' | 'clone' | 'advancedClone' = 'homing';
  private castAge = Infinity;
  private readonly copy: boolean;

  constructor(copy = false) {
    this.copy = copy;
    this.untilCast = copy ? COPY_FIRST_CAST : FIRST_CAST;
    this.serial = copy ? -1 : 0;
  }

  get blueBlast() {
    if (!this.bolt) return undefined;
    const age = this.bolt.age - this.bolt.travel - BLUE_FUSE;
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

  get charge(): number { return Math.max(0, 1 - this.untilCast / TELEGRAPH_TIME); }
  get holdingPosition(): boolean {
    return this.untilCast <= TELEGRAPH_TIME;
  }

  get burst(): (AimPoint & { age: number }) | undefined {
    if (this.castOrigin && this.castAge < FOX_FIRE_BURST_TIME) return { ...this.castOrigin, age: this.castAge };
  }

  clear(): void {
    this.fires = [];
    this.untilCast = this.copy ? COPY_FIRST_CAST : FIRST_CAST;
    this.castOrigin = undefined;
    this.castAge = Infinity;
    this.blueShots = 0;
    this.nextPattern = 'homing';
    this.blueTarget = undefined;
    this.bolt = undefined;
  }

  step(dt: number, origin: AimPoint, player: AimPoint, floorY: number, worldWidth: number,
    body: HitBounds, readyToCast: boolean) {
    // Let Kohaku finish landing before starting the full, stationary warning.
    this.untilCast = readyToCast ? this.untilCast - dt : Math.max(TELEGRAPH_TIME, this.untilCast - dt);
    this.castAge += dt;
    let blueHit = false;
    if (this.bolt) {
      const blastAt = this.bolt.travel + BLUE_FUSE;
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
    if (this.nextPattern === 'blue' && this.charge > 0 && !this.blueTarget) {
      this.blueTarget = { ...player };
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
    const ceiling = Math.min(floorY - CEILING_MARGIN, player.y - CEILING_MARGIN, origin.y - CEILING_MARGIN);
    this.fires = this.fires.filter(fire => fire.age < FOX_FIRE_LIFETIME && fire.x > -20 && fire.x < worldWidth + 20 && fire.y > ceiling);
    if (this.untilCast > 0) return { cast: false, blueHit };
    this.untilCast = CAST_INTERVAL;
    this.castOrigin = { ...origin };
    this.castAge = 0;
    if (this.blueShots > 0 && this.blueTarget) {
      const distance = Math.hypot(this.blueTarget.x - origin.x, this.blueTarget.y - origin.y);
      const travel = Math.max(0.42, Math.min(0.9, distance / 540));
      this.bolt = { start: { ...origin }, target: this.blueTarget, age: 0, travel };
      this.blueShots--;
      if (this.blueShots > 0) this.untilCast = travel + BLUE_FUSE + BLUE_BLAST_TIME + BLUE_SHOT_GAP + TELEGRAPH_TIME;
      else this.nextPattern = 'clone';
      return { cast: true, blueHit };
    }
    if (this.nextPattern === 'clone') {
      this.nextPattern = this.copy ? 'homing' : 'advancedClone';
      return { cast: true, blueHit, summon: true };
    }
    if (this.nextPattern === 'advancedClone') {
      this.nextPattern = 'homing';
      return { cast: true, blueHit, summonAdvanced: true };
    }
    this.nextPattern = 'blue';
    this.blueShots = BLUE_SHOT_COUNT;
    this.fires = Array.from({ length: COUNT }, (_, i) => {
      // Even IDs belong to Kohaku, odd IDs to her copy. Both share projectile collision.
      this.serial -= 2;
      return {
        ...origin, id: this.serial, heading: -Math.PI + 0.13 + (Math.PI - 0.26) * i / (COUNT - 1),
        age: 0, delay: 0.48 + (i % 5) * 0.075, boost: 0,
      };
    });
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
