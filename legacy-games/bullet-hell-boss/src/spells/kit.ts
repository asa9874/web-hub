import type { PatternContext as Context } from "../library/types";
export const SPELL_COLORS = [
  0x8cdaff, 0xff9867, 0xb8c0ff, 0xc593fa, 0xffdb80, 0xd1b89a,
];
export const aim = (c: Context, x = c.source.x, y = c.source.y) =>
  Math.atan2(c.target.y - y, c.target.x - x);
export function column(
  c: Context,
  x: number,
  family = 2,
  delay = 0.85,
  width = 52,
  height = 420,
) {
  return c.hazard({
    kind: "rect",
    x,
    y: c.bounds.floor - height / 2,
    width,
    height,
    warning: delay,
    active: 0.22,
    fade: 0.28,
    style: 20 + family,
    color: SPELL_COLORS[family],
  });
}
export function seal(
  c: Context,
  x: number,
  y: number,
  radius = 52,
  family = 3,
  warning = 0.9,
) {
  return c.hazard({
    kind: "circle",
    x,
    y,
    radius,
    warning,
    active: 0.32,
    fade: 0.32,
    style: 20 + family,
    color: SPELL_COLORS[family],
  });
}
export function cut(
  c: Context,
  x: number,
  y: number,
  x2: number,
  y2: number,
  family = 3,
  width = 18,
  warning = 0.85,
) {
  return c.hazard({
    kind: "line",
    x,
    y,
    x2,
    y2,
    width,
    warning,
    active: 0.16,
    fade: 0.28,
    color: SPELL_COLORS[family],
    style: 20 + family,
  });
}
export function orb(
  c: Context,
  x: number,
  y: number,
  angle: number,
  speed: number,
  family = 1,
  radius = 7,
) {
  c.shot({
    x,
    y,
    angle,
    speed,
    radius,
    style: 20 + family,
    color: SPELL_COLORS[family],
    life: 3.1,
  });
}
/** Charge anchors and aim are captured together. A signal never becomes a hit by itself. */
export function spear(
  c: Context,
  slot: number,
  at: number,
  { gold = false, portal = false, speed = 600, windup = 0.78 } = {},
) {
  const k = slot * 6;
  if (
    c.memory[k] < 0 &&
    c.time >= at &&
    c.remaining > windup * c.warning + 0.7
  ) {
    const x = portal ? (slot % 2 ? 1120 : 160) : c.source.x,
      y = portal ? 300 + (slot % 2) * 90 : c.source.y;
    const a = aim(c, x, y);
    c.memory[k] = 0;
    c.memory[k + 1] = x;
    c.memory[k + 2] = y;
    c.memory[k + 3] = a;
    c.hazard({
      kind: "sigil",
      x,
      y,
      radius: 30,
      warning: windup,
      active: 0.06,
      fade: 0.1,
      color: SPELL_COLORS[gold ? 4 : 0],
      style: gold ? 9 : 20,
    });
    // Warning is exactly the locked projectile path, not a later retarget.
    c.hazard({
      kind: "sigil",
      x,
      y,
      x2: x + Math.cos(a) * 1300,
      y2: y + Math.sin(a) * 1300,
      radius: 0,
      warning: windup,
      active: 0.06,
      fade: 0.1,
      color: SPELL_COLORS[gold ? 4 : 0],
      style: gold ? 34 : 30,
    });
  }
  if (c.memory[k] === 0 && c.time >= at + windup * c.warning) {
    c.memory[k] = 1;
    c.release();
    c.shot({
      x: c.memory[k + 1],
      y: c.memory[k + 2],
      angle: c.memory[k + 3],
      speed,
      radius: gold ? 7 : 5,
      length: gold ? 32 : 24,
      life: 2.1,
      special: gold,
      style: gold ? 24 : 20,
      color: SPELL_COLORS[gold ? 4 : 0],
    });
  }
}
