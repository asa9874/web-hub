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
export const FOX_FIRE_BURST_TIME = 0.34;
export const FOX_FIRE_DAMAGE = 8;

function bounds(fire: FoxFire): HitBounds {
  return { x: fire.x - RADIUS, y: fire.y - RADIUS, width: RADIUS * 2, height: RADIUS * 2 };
}

export class FoxFirePattern {
  fires: FoxFire[] = [];
  private untilCast = 2.8;
  private serial = 0;
  private castOrigin?: AimPoint;

  get charge(): number { return Math.max(0, 1 - this.untilCast / 0.76); }

  get burst(): (AimPoint & { age: number }) | undefined {
    const age = CAST_INTERVAL - this.untilCast;
    if (this.castOrigin && age < FOX_FIRE_BURST_TIME) return { ...this.castOrigin, age };
  }

  clear(): void {
    this.fires = [];
    this.untilCast = 2.8;
    this.castOrigin = undefined;
  }

  step(dt: number, origin: AimPoint, player: AimPoint, floorY: number, worldWidth: number): boolean {
    this.untilCast -= dt;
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
    if (this.untilCast > 0) return false;
    this.untilCast = CAST_INTERVAL;
    this.castOrigin = { ...origin };
    this.fires = Array.from({ length: COUNT }, (_, i) => ({
      ...origin, id: --this.serial, heading: -Math.PI + 0.13 + (Math.PI - 0.26) * i / (COUNT - 1),
      age: 0, delay: 0.48 + (i % 5) * 0.075, boost: 0,
    }));
    return true;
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
