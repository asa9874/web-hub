import { hitBoxesOverlap } from './combat.ts';
import type { HitBounds } from './combat.ts';
import type { AimPoint } from './throwing.ts';

interface FoxFire extends AimPoint {
  id: number;
  heading: number;
  age: number;
  delay: number;
}

const COUNT = 10;
const RADIUS = 8;
export const FOX_FIRE_LIFETIME = 4.8;
const TURN_RATE = 1.8;
export const FOX_FIRE_DAMAGE = 8;

function bounds(fire: FoxFire): HitBounds {
  return { x: fire.x - RADIUS, y: fire.y - RADIUS, width: RADIUS * 2, height: RADIUS * 2 };
}

export class FoxFirePattern {
  fires: FoxFire[] = [];
  private untilCast = 2.8;
  private serial = 0;

  get charge(): number { return Math.max(0, 1 - this.untilCast / 0.55); }

  clear(): void {
    this.fires = [];
    this.untilCast = 2.8;
  }

  step(dt: number, origin: AimPoint, player: AimPoint, floorY: number, worldWidth: number): boolean {
    this.untilCast -= dt;
    for (const fire of this.fires) {
      fire.age += dt;
      const seeking = Math.max(0, fire.age - fire.delay);
      if (seeking > 0) {
        const target = Math.atan2(player.y - fire.y, player.x - fire.x);
        const delta = target - fire.heading;
        const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
        fire.heading += Math.max(-TURN_RATE * dt, Math.min(TURN_RATE * dt, turn));
      }
      const speed = seeking > 0 ? Math.min(152, 61 + seeking * 39) : 118 - 70 * fire.age;
      fire.x += Math.cos(fire.heading) * speed * dt;
      fire.y = Math.min(floorY - 11, fire.y + Math.sin(fire.heading) * speed * dt);
    }
    this.fires = this.fires.filter(fire => fire.age < FOX_FIRE_LIFETIME && fire.x > -20 && fire.x < worldWidth + 20 && fire.y > -115);
    if (this.untilCast > 0) return false;
    this.untilCast = 7.2;
    this.fires = Array.from({ length: COUNT }, (_, i) => ({
      ...origin, id: --this.serial, heading: -Math.PI + 0.13 + (Math.PI - 0.26) * i / (COUNT - 1),
      age: 0, delay: 0.48 + (i % 5) * 0.075,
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
