import type { PatternContext as C } from "../library/types";
import { column, seal, cut, orb } from "./kit";
export function furnace(c: C) {
  if (!c.pulse(0, 1.8)) return;
  c.release();
  const n = ++c.memory[90],
    gap = n % 2 ? 445 : 170;
  for (let j = 0; j < 5; j++) {
    const y = 240 + j * 85;
    if (Math.abs(y - gap) < 74) continue;
    c.hazard({
      kind: "rect",
      x: 1190,
      y,
      width: 40,
      height: 48,
      warning: 0.9,
      active: 2.6,
      vx: -310,
      fade: 0.2,
      style: 21,
      color: 0xff9867,
    });
  }
}
export function cinders(c: C) {
  if (!c.pulse(0, 1.35)) return;
  c.release();
  seal(c, Math.max(95, Math.min(1185, c.target.x)), 607, 54, 1, 1.02);
  const x = 170 + c.rng.next() * 940;
  seal(c, x, 510, 42, 1, 1.02);
}
export function thunder(c: C) {
  if (!c.pulse(0, 1.55)) return;
  c.release();
  const n = ++c.memory[90];
  for (let i = 0; i < 4; i++)
    column(c, 120 + i * 300 + (n % 2) * 100, 2, 0.85 + i * 0.12, 38, 468);
}
export function fork(c: C) {
  if (!c.pulse(0, 1.6)) return;
  c.release();
  const x = Math.max(130, Math.min(1150, c.target.x));
  cut(c, x - 220, 190, x, 638, 2, 15, 1);
  cut(c, x + 220, 190, x, 638, 2, 15, 1);
}
export function tide(c: C) {
  if (!c.pulse(0, 1.4)) return;
  c.release();
  const n = ++c.memory[90],
    left = n % 2 === 0;
  c.hazard({
    kind: "wave",
    x: left ? 70 : 1210,
    y: n % 3 === 0 ? 498 : 615,
    width: 56,
    height: n % 3 === 0 ? 90 : 44,
    warning: 0.8,
    active: 2.7,
    fade: 0.18,
    vx: left ? 350 : -350,
    color: 0xff9867,
    style: 21,
  });
}
export function echoes(c: C) {
  if (!c.pulse(0, 0.9)) return;
  c.release();
  seal(c, c.target.x, c.target.y, 47, 3, 1.15);
}
export function gates(c: C) {
  if (!c.pulse(0, 1.65)) return;
  c.release();
  const high = ++c.memory[90] % 2 === 0;
  const gap = high ? 450 : 595;
  cut(c, 220, 140, 220, gap - 65, 3, 22, 1);
  cut(c, 220, gap + 65, 220, 638, 3, 22, 1);
  cut(c, 1040, 140, 1040, gap - 65, 3, 22, 1);
  cut(c, 1040, gap + 65, 1040, 638, 3, 22, 1);
  for (const y of [300, 385, 555]) orb(c, 1100, y, Math.PI, 170, 3, 6);
}
export function tiles(c: C) {
  if (!c.pulse(0, 1.55)) return;
  c.release();
  const offset = ++c.memory[90] % 2;
  for (let i = 0; i < 8; i++)
    if (i % 2 === offset)
      c.hazard({
        kind: "rect",
        x: 95 + i * 155,
        y: 611,
        width: 103,
        height: 54,
        warning: 0.95,
        active: 0.4,
        fade: 0.28,
        style: 23,
        color: 0xc593fa,
      });
}
export function seals(c: C) {
  if (!c.pulse(0, 1.65)) return;
  c.release();
  const offset = ++c.memory[90] % 2;
  for (let i = 0; i < 5; i++)
    seal(c, 160 + i * 240, offset ? 600 : 480, 53, 4, 1.05);
}
export function crosscut(c: C) {
  if (!c.pulse(0, 1.7)) return;
  c.release();
  const x = c.target.x,
    y = c.target.y;
  cut(c, x - 190, y - 135, x + 190, y + 135, 3, 18, 1.05);
  cut(c, x - 190, y + 135, x + 190, y - 135, 3, 18, 1.05);
}
export function teeth(c: C) {
  if (c.memory[95] < 0) {
    c.memory[95] = 1;
    for (const x of [380, 900])
      c.hazard({
        kind: "platform",
        x,
        y: 516,
        width: 160,
        height: 10,
        warning: 0,
        active: c.remaining - 0.4,
        style: 25,
        color: 0xa2f0df,
      });
  }
  if (!c.pulse(0, 1.65)) return;
  c.release();
  const n = ++c.memory[90];
  for (let i = 0; i < 6; i++)
    if (i % 3 !== n % 3) column(c, 140 + i * 200, 5, 1, 96, 83);
}
