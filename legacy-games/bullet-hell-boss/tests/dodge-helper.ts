import { Player } from "../src/core/player";
import { Arena } from "../src/core/arena";
import { C } from "../src/core/config";
import type { Input } from "../src/core/types";
import type { World } from "../src/core/world";
import { pointSegment } from "../src/library/hazards";
/** Test-only reactive player: current visible threats, ordinary input, no world mutation. */
export function dodgeInput(w: World): Input {
  const player = w.player,
    arena = new Arena(),
    bullets = w.bullets.items.filter(
      (b) => b.active && (b.kind === "enemy" || b.kind === "special"),
    ),
    hazards = w.director.hazardPool.items.filter(
      (h) => h.live && h.kind !== "sigil" && h.kind !== "platform",
    );
  const choices: Input[] = [];
  for (const move of [-1, 0, 1]) {
    choices.push({
      move,
      jump: false,
      jumpHeld: true,
      dash: false,
      shoot: false,
      parry: false,
    });
    if (player.jumps < 2)
      choices.push({
        move,
        jump: true,
        jumpHeld: true,
        dash: false,
        shoot: false,
        parry: false,
      });
    if (move && player.dashReady)
      choices.push({
        move,
        jump: false,
        jumpHeld: true,
        dash: true,
        shoot: false,
        parry: false,
      });
  }
  let best = choices[0],
    bestScore = Infinity;
  for (const input of choices) {
    const p = Object.assign(new Player(), player);
    let risk = 0;
    for (let step = 0; step < 96; step++) {
      p.update(
        C.step,
        {
          ...input,
          jump: step === 0 && input.jump,
          dash: step === 0 && input.dash,
        },
        arena,
        () => {},
      );
      if (step % 12 !== 11) continue;
      const t = (step + 1) * C.step;
      let clearance = Infinity;
      if (!p.invulnerable) {
        for (const b of bullets) {
          const angle = b.angle;
          const x = b.x + Math.cos(angle) * b.speed * t,
            y = b.y + Math.sin(angle) * b.speed * t;
          if (b.life < t) continue;
          clearance = Math.min(
            clearance,
            Math.hypot(p.x - x, p.y - y) - b.radius - 5 - b.length / 2,
          );
        }
        for (const h of hazards) {
          const age = h.age + t;
          if (age < h.warning || age >= h.warning + h.active) continue;
          const travel = Math.max(0, t - Math.max(0, h.warning - h.age)),
            x = h.x + h.vx * travel,
            y = h.y + h.vy * travel;
          let d = Infinity;
          if (h.kind === "circle")
            d = Math.hypot(p.x - x, p.y - y) - h.radius - 5;
          else if (h.kind === "ring")
            d =
              Math.abs(Math.hypot(p.x - x, p.y - y) - h.radius) -
              h.width / 2 -
              5;
          else if (h.kind === "line") {
            const a = h.angle + h.omega * travel,
              x2 = h.length ? x + Math.cos(a) * h.length : h.x2 + h.vx * travel,
              y2 = h.length ? y + Math.sin(a) * h.length : h.y2 + h.vy * travel;
            d = pointSegment(p.x, p.y, x, y, x2, y2) - h.width / 2 - 5;
          } else {
            const dx = Math.abs(p.x - x) - h.width / 2,
              dy = Math.abs(p.y - y) - h.height / 2;
            d =
              Math.hypot(Math.max(0, dx), Math.max(0, dy)) +
              Math.min(0, Math.max(dx, dy)) -
              5;
          }
          clearance = Math.min(clearance, d);
        }
      }
      risk +=
        (clearance < 0
          ? 3000 + Math.min(200, -clearance) * 20
          : clearance < 36
            ? (36 - clearance) * 3
            : 0) *
        (1 - t * 0.4);
      risk += Math.abs(p.x - 640) * 0.0009;
    }
    risk +=
      (input.jump ? 1.2 : 0) + (input.dash ? 3 : 0) + (input.move ? 0.15 : 0);
    if (risk < bestScore) {
      bestScore = risk;
      best = input;
    }
  }
  return best;
}
