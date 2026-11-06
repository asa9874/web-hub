import type { Hazard, HazardSpec } from "./types";
import {
  pointSegment,
  segmentBox,
  segmentDistance,
  sweptOrb,
  sweptRing,
  sweptBox,
} from "../spells/geometry";
export { pointSegment, segmentBox };
/** One geometry record drives charge outlines, solid active silhouette and collision. */
export class HazardPool {
  readonly items: Hazard[] = Array.from({ length: 128 }, () => ({
    live: false,
    kind: "circle",
    x: 0,
    y: 0,
    x2: 0,
    y2: 0,
    width: 10,
    height: 10,
    radius: 10,
    warning: 1,
    active: 1,
    fade: 0.2,
    vx: 0,
    vy: 0,
    omega: 0,
    length: 0,
    angle: 0,
    color: 0x8cdaff,
    style: 20,
    age: 0,
    px: 0,
    py: 0,
    px2: 0,
    py2: 0,
    serial: 0,
    owner: 0,
  }));
  spawned = 0;
  dropped = 0;
  peak = 0;
  private before = new Float64Array(128);
  private step = 0;
  spawn(s: HazardSpec) {
    const h = this.items.find((h) => !h.live);
    if (!h) {
      this.dropped++;
      return;
    }
    Object.assign(h, {
      live: true,
      kind: s.kind,
      x: s.x,
      y: s.y,
      x2: s.x2 ?? s.x,
      y2: s.y2 ?? s.y,
      width: s.width ?? 12,
      height: s.height ?? 50,
      radius: s.radius ?? 30,
      warning: s.warning ?? 0.85,
      active: s.active ?? 0.3,
      fade: s.fade ?? 0.25,
      vx: s.vx ?? 0,
      vy: s.vy ?? 0,
      omega: 0,
      length: 0,
      angle: 0,
      color: s.color ?? 0x8cdaff,
      style: s.style ?? 20,
      age: 0,
      serial: ++this.spawned,
      owner: 0,
    });
    h.px = h.x;
    h.py = h.y;
    h.px2 = h.x2;
    h.py2 = h.y2;
    this.before[this.items.indexOf(h)] = 0;
    return h;
  }
  update(dt: number) {
    this.step = dt;
    let n = 0;
    for (let i = 0; i < this.items.length; i++) {
      const h = this.items[i];
      if (!h.live) continue;
      this.before[i] = h.age;
      h.px = h.x;
      h.py = h.y;
      h.px2 = h.x2;
      h.py2 = h.y2;
      h.age += dt;
      const travel = Math.max(
        0,
        Math.min(h.age, h.warning + h.active) -
          Math.max(this.before[i], h.warning),
      );
      h.x += h.vx * travel;
      h.y += h.vy * travel;
      h.x2 += h.vx * travel;
      h.y2 += h.vy * travel;
      // Keep an expiring record for collision in its final step; it is hidden on the next update.
      if (this.before[i] >= h.warning + h.active + h.fade) {
        h.live = false;
        continue;
      }
      n++;
    }
    this.peak = Math.max(this.peak, n);
  }
  active(h: Hazard) {
    return (
      h.live &&
      h.kind !== "platform" &&
      h.kind !== "sigil" &&
      h.age >= h.warning &&
      h.age < h.warning + h.active
    );
  }
  collision(h: Hazard, px: number, py: number, x: number, y: number, r = 5) {
    if (!h.live || h.kind === "platform" || h.kind === "sigil") return false;
    const old = this.before[this.items.indexOf(h)],
      span = h.age - old;
    if (h.age < h.warning || old >= h.warning + h.active) return false;
    // Clip a swept player's path to only the active portion of this fixed step.
    const a = span ? Math.max(0, (h.warning - old) / span) : 0,
      b = span ? Math.min(1, (h.warning + h.active - old) / span) : 1;
    if (a > b) return false;
    const sx = px + (x - px) * a - h.px,
      sy = py + (y - py) * a - h.py;
    const ex = px + (x - px) * b - (h.px + (h.x - h.px)),
      ey = py + (y - py) * b - (h.py + (h.y - h.py));
    if (h.kind === "circle") return sweptOrb(sx, sy, ex, ey, h.radius + r);
    if (h.kind === "ring")
      return sweptRing(sx, sy, ex, ey, h.radius, h.width / 2 + r);
    if (h.kind === "line")
      return (
        segmentDistance(sx, sy, ex, ey, 0, 0, h.x2 - h.x, h.y2 - h.y) <=
        h.width / 2 + r
      );
    return sweptBox(sx, sy, ex, ey, h.width / 2, h.height / 2, r);
  }
  clear() {
    for (const h of this.items) h.live = false;
  }
  get count() {
    let n = 0;
    for (const h of this.items) if (h.live) n++;
    return n;
  }
  snapshot() {
    return this.items
      .filter((h) => h.live)
      .map((h) => ({ ...h, danger: this.active(h) }));
  }
}
