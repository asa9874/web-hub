import { BulletPool, type BulletKind } from "../core/bullets";
import type { ProjectileSpec } from "./types";
/** Fixed spell missile pool. Spawn metadata is reset on every reuse. */
export class LibraryProjectiles extends BulletPool {
  private ownerCursor = 0;
  allocateOwner() {
    return ++this.ownerCursor;
  }
  readonly extra = Array.from({ length: 1600 }, () => ({
    curve: 0,
    style: 21,
    color: 0xffffff,
    age: 0,
    split: 0,
    meteor: false,
    owner: 0,
  }));
  private indices = new WeakMap<object, number>();
  onMeteor: (x: number, y: number) => void = () => {};
  emitted = 0;
  splits = 0;
  landings = 0;
  constructor() {
    super();
    this.items.forEach((b, i) => this.indices.set(b, i));
  }
  override spawn(
    kind: BulletKind,
    x: number,
    y: number,
    angle: number,
    speed: number,
    radius = 5,
    life = 8,
    damage = 1,
  ) {
    const b = super.spawn(kind, x, y, angle, speed, radius, life, damage);
    if (b)
      Object.assign(this.extra[this.indices.get(b)!], {
        curve: 0,
        style: kind === "special" ? 24 : 21,
        color: 0xffffff,
        age: 0,
        split: 0,
        meteor: false,
        owner: 0,
      });
    return b;
  }
  fire(s: ProjectileSpec, owner = 0) {
    const b = this.spawn(
      s.special ? "special" : "enemy",
      s.x,
      s.y,
      s.angle,
      s.speed,
      s.radius ?? 6,
      s.life ?? 3.1,
    );
    if (b) {
      b.length = s.length ?? 0;
      Object.assign(this.extra[this.indices.get(b)!], {
        style: s.style ?? 21,
        color: s.color ?? 0xffffff,
        owner,
      });
      this.emitted++;
    }
    return b;
  }
  override update(
    dt: number,
    target: { x: number; y: number },
    bounce = false,
  ) {
    for (let i = 0; i < this.capacity; i++)
      if (this.items[i].active) this.extra[i].age += dt;
    super.update(dt, target, bounce);
    if (!bounce)
      for (let i = 0; i < this.capacity; i++) {
        const b = this.items[i];
        if (
          b.active &&
          (b.kind === "enemy" || b.kind === "special") &&
          (b.x < 24 || b.x > 1256 || b.y < 130 || b.y > 654)
        )
          this.release(i);
      }
  }
}
