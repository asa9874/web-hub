import type { PatternContext as C } from "../library/types";
import { column, orb, spear, SPELL_COLORS } from "./kit";
export function comb(c: C) {
  if (!c.pulse(0, 1.55)) return;
  c.release();
  const n = ++c.memory[90],
    gap = n % 2 ? 2 : 4;
  for (let i = 0; i < 7; i++)
    if (i !== gap && i !== gap + 1) column(c, 110 + i * 170, 0, 0.95, 66, 132);
}
export function mirrors(c: C) {
  if (!c.pulse(0, 1.3)) return;
  c.release();
  const n = ++c.memory[90],
    left = n % 2 === 0;
  for (let j = 0; j < 5; j++) {
    if (j === (n % 3) + 1) continue;
    orb(c, left ? 60 : 1220, 260 + j * 84, left ? 0 : Math.PI, 225, 0, 7);
  }
}
export function lances(c: C) {
  for (let i = 0; i < 3; i++)
    spear(c, i, ([0.05, 1.8, 3.55][i] * c.duration) / 6.5);
}
export function sanctuary(c: C) {
  if (!c.pulse(0, 1.8)) return;
  c.release();
  const x = ++c.memory[90] % 2 ? 380 : 880;
  for (const r of [65, 145])
    c.hazard({
      kind: "ring",
      x,
      y: 560,
      radius: r,
      width: 17,
      warning: 1.05,
      active: 0.25,
      fade: 0.35,
      style: 20,
      color: SPELL_COLORS[0],
    });
}
