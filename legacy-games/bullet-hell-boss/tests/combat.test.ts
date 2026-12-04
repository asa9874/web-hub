import { it, expect } from "vitest";
import { World } from "../src/core/world";
import { BulletPool } from "../src/core/bullets";
import { C } from "../src/core/config";
import { emptyInput } from "../src/core/types";
import { sweptHit } from "../src/core/math";
it("sustained homing fire damages and defeats the moving boss", () => {
  const w = new World();
  w.god = true;
  for (let i = 0; i < 120 * 110 && w.mode === "playing"; i++)
    w.update(C.step, { ...emptyInput(), shoot: true });
  expect(w.hits).toBeGreaterThan(100);
  expect(w.mode).toBe("victory");
});
it("hurt invulnerability prevents stacked damage and eventually expires", () => {
  const w = new World();
  w.damagePlayer();
  w.damagePlayer();
  expect(w.player.hp).toBe(4);
  for (let i = 0; i < 150; i++) w.update(C.step, emptyInput());
  w.damagePlayer();
  expect(w.player.hp).toBe(3);
});
it("sweeps high-speed bullets and uses a smaller hurtbox", () => {
  expect(sweptHit(-80, 0, 80, 0, 10)).toBe(true);
  expect(sweptHit(-80, 15, 80, 15, 10)).toBe(false);
});
it("reuses pooled bullets, bounds capacity and expires life", () => {
  const pool = new BulletPool(2);
  pool.spawn("enemy", 100, 100, 0, 1);
  pool.spawn("enemy", 100, 100, 0, 1);
  expect(pool.spawn("enemy", 100, 100, 0, 1)).toBeUndefined();
  const old = pool.items[0];
  pool.release(0);
  pool.spawn("shot", 100, 100, 0, 1, 3, 0.001);
  expect(pool.items[0]).toBe(old);
  pool.update(0.01, { x: 200, y: 200 });
  expect(pool.count).toBe(1);
});
it("stops combat simulation while paused or defeated", () => {
  const w = new World();
  w.mode = "paused";
  w.update(1, { ...emptyInput(), move: 1, shoot: true });
  expect(w.time).toBe(0);
  expect(w.bullets.count).toBe(0);
  w.mode = "playing";
  w.player.hp = 0;
  w.update(C.step, emptyInput());
  expect(w.mode).toBe("defeat");
});
it("limits homing rotation and lifetime", () => {
  const p = new BulletPool();
  const b = p.spawn("shot", 200, 300, 0, C.shot.speed, 3, C.shot.life)!;
  for (let i = 0; i < 100; i++) p.update(C.step, { x: 300, y: 350 });
  expect(b.turn).toBeGreaterThanOrEqual(-0.00001);
  expect(Math.abs(b.angle)).toBeLessThanOrEqual(C.shot.turnBudget);
  for (let i = 0; i < 150; i++) p.update(C.step, { x: 300, y: 350 });
  expect(p.count).toBe(0);
});
