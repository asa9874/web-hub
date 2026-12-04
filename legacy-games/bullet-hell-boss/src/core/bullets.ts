import { C } from "./config";
import { angleDelta, clamp } from "./math";
export type BulletKind = "enemy" | "special" | "shot" | "counter";
export interface Bullet {
  active: boolean;
  kind: BulletKind;
  x: number;
  y: number;
  px: number;
  py: number;
  angle: number;
  speed: number;
  radius: number;
  life: number;
  turn: number;
  damage: number;
  length: number;
}
export class BulletPool {
  readonly items: Bullet[];
  private free: number[];
  count = 0;
  dropped = 0;
  constructor(readonly capacity = 1600) {
    this.items = Array.from({ length: capacity }, () => ({
      active: false,
      kind: "enemy",
      x: 0,
      y: 0,
      px: 0,
      py: 0,
      angle: 0,
      speed: 0,
      radius: 0,
      life: 0,
      turn: 0,
      damage: 0,
      length: 0,
    }));
    this.free = Array.from({ length: capacity }, (_, i) => capacity - 1 - i);
  }
  spawn(
    kind: BulletKind,
    x: number,
    y: number,
    angle: number,
    speed: number,
    radius = 5,
    life = 8,
    damage = 1,
  ) {
    const i = this.free.pop();
    if (i === undefined) {
      this.dropped++;
      return undefined;
    }
    const b = this.items[i];
    b.active = true;
    b.kind = kind;
    b.x = b.px = x;
    b.y = b.py = y;
    b.angle = angle;
    b.speed = speed;
    b.radius = radius;
    b.life = life;
    b.damage = damage;
    b.length = 0;
    b.turn = kind === "shot" ? C.shot.turnBudget : kind === "counter" ? 2 : 0;
    this.count++;
    return b;
  }
  release(index: number) {
    const b = this.items[index];
    if (!b.active) return;
    b.active = false;
    this.free.push(index);
    this.count--;
  }
  clear(enemiesOnly = false) {
    for (let i = 0; i < this.capacity; i++)
      if (
        this.items[i].active &&
        (!enemiesOnly || ["enemy", "special"].includes(this.items[i].kind))
      )
        this.release(i);
  }
  update(dt: number, target: { x: number; y: number }, bounce = false) {
    for (let i = 0; i < this.capacity; i++) {
      const b = this.items[i];
      if (!b.active) continue;
      b.px = b.x;
      b.py = b.y;
      if ((b.kind === "shot" || b.kind === "counter") && b.turn > 0) {
        const diff = angleDelta(
          b.angle,
          Math.atan2(target.y - b.y, target.x - b.x),
        );
        // A passed target cannot make a bullet orbit back indefinitely.
        if (Math.abs(diff) > Math.PI * 0.62) b.turn = 0;
        else {
          const rate = b.kind === "counter" ? 6 : C.shot.turnRate;
          const d = clamp(
            diff,
            -Math.min(rate * dt, b.turn),
            Math.min(rate * dt, b.turn),
          );
          b.angle += d;
          b.turn -= Math.abs(d);
        }
      }
      b.x += Math.cos(b.angle) * b.speed * dt;
      b.y += Math.sin(b.angle) * b.speed * dt;
      b.life -= dt;
      if (bounce && b.kind === "enemy") {
        if (b.x < 40 || b.x > 1240) {
          b.angle = Math.PI - b.angle;
          b.x = clamp(b.x, 40, 1240);
        }
        if (b.y < 125 || b.y > 625) {
          b.angle = -b.angle;
          b.y = clamp(b.y, 125, 625);
        }
        b.life = 60;
      }
      if (b.life <= 0 || b.x < -60 || b.x > 1340 || b.y < 70 || b.y > 760)
        this.release(i);
    }
  }
  get enemyCount() {
    let n = 0;
    for (const b of this.items)
      if (b.active && (b.kind === "enemy" || b.kind === "special")) n++;
    return n;
  }
}
