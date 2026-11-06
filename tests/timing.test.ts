import { it, expect } from "vitest";
import { World } from "../src/core/world";
import { C } from "../src/core/config";
import { emptyInput } from "../src/core/types";
import { Player } from "../src/core/player";
import { Arena } from "../src/core/arena";
it("maintains 300 on-screen hostile bullets without spawning new objects", () => {
  const w = new World();
  w.startBenchmark();
  const items = [...w.bullets.items];
  for (let i = 0; i < 120 * 12; i++) w.update(C.step, emptyInput());
  expect(w.bullets.enemyCount).toBe(300);
  expect(w.bullets.dropped).toBe(0);
  expect(w.bullets.items.every((b, i) => b === items[i])).toBe(true);
  for (const b of w.bullets.items)
    if (b.active) {
      expect(b.x).toBeGreaterThanOrEqual(40);
      expect(b.x).toBeLessThanOrEqual(1240);
      expect(b.y).toBeGreaterThanOrEqual(125);
      expect(b.y).toBeLessThanOrEqual(625);
    }
});
it("buffers a jump shortly before landing after double jump is exhausted", () => {
  const p = new Player();
  p.grounded = false;
  p.jumps = 2;
  p.y = 615;
  p.vy = 100;
  const arena = new Arena();
  p.update(
    C.step,
    { ...emptyInput(), jump: true, jumpHeld: true },
    arena,
    () => {},
  );
  for (let i = 0; i < 15 && p.jumps === 2; i++)
    p.update(C.step, { ...emptyInput(), jumpHeld: true }, arena, () => {});
  p.update(C.step, { ...emptyInput(), jumpHeld: true }, arena, () => {});
  expect(p.vy).toBeLessThan(0);
  expect(p.jumps).toBe(1);
});
it("locks dash direction, enforces cooldown and resumes normal control", () => {
  const w = new World();
  w.update(C.step, { ...emptyInput(), dash: true, move: 1 });
  const start = w.player.x;
  for (let i = 0; i < 10; i++) w.update(C.step, { ...emptyInput(), move: -1 });
  expect(w.player.x).toBeGreaterThan(start);
  expect(w.player.vx).toBe(C.player.dashSpeed);
  for (let i = 0; i < 15; i++) w.update(C.step, { ...emptyInput(), move: -1 });
  expect(w.player.vx).toBeLessThan(0);
  expect(w.player.dashReady).toBe(false);
  for (let i = 0; i < 65; i++) w.update(C.step, emptyInput());
  expect(w.player.dashReady).toBe(true);
});
it("same fixed steps remain deterministic across render-frame groupings", () => {
  const a = new World({ seed: 12 }),
    b = new World({ seed: 12 });
  a.god = b.god = true;
  for (let i = 0; i < 2400; i++)
    a.update(C.step, { ...emptyInput(), shoot: true });
  for (let frame = 0; frame < 600; frame++)
    for (let step = 0; step < 4; step++)
      b.update(C.step, { ...emptyInput(), shoot: true });
  expect(a.snapshot()).toEqual(b.snapshot());
});
