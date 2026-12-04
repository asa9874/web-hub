import type { PatternContext as C } from "../library/types";
import { spear, column, seal, orb } from "./kit";
export function oath(c: C) {
  spear(c, 0, 0.1, { gold: true, speed: 880, windup: 0.95 });
  spear(c, 1, c.duration * 0.48, { gold: true, speed: 920, windup: 0.95 });
}
export function portals(c: C) {
  for (let i = 0; i < 3; i++)
    spear(c, i, ([0.1, 2.15, 4.15][i] * c.duration) / 7.5, {
      gold: true,
      portal: true,
      speed: 820 + i * 60,
      windup: 0.85,
    });
}
export function coronation(c: C) {
  const t = c.time / c.duration;
  if (t < 0.25 && c.pulse(0, 1.2, 0, 1)) {
    c.release();
    for (let i = 0; i < 6; i++)
      if (i !== 2 && i !== 3) column(c, 130 + i * 200, 0, 0.95, 68, 134);
  }
  if (t >= 0.28 && t < 0.52 && c.pulse(1, 1.3, c.duration * 0.28, 1)) {
    c.release();
    for (const dx of [-180, 180])
      column(
        c,
        Math.max(75, Math.min(1205, c.target.x + dx)),
        2,
        0.95,
        40,
        470,
      );
  }
  if (t >= 0.56 && t < 0.73 && c.pulse(2, 1.25, c.duration * 0.56, 1)) {
    c.release();
    seal(c, c.target.x, 600, 65, 1, 0.95);
    for (const a of [2.5, 2.85, 3.2, 3.55])
      orb(c, c.source.x, c.source.y, a, 190, 1, 8);
  }
  spear(c, 0, c.duration * 0.76, {
    gold: true,
    portal: true,
    speed: 900,
    windup: 1,
  });
}
