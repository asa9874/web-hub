import { it, expect } from "vitest";
import { World } from "../src/core/world";
import { C } from "../src/core/config";
import { emptyInput } from "../src/core/types";
function incoming(w: World, kind: "special" | "enemy" = "special") {
  w.bullets.spawn(
    kind,
    w.player.x + 20,
    w.player.y,
    Math.PI,
    1000,
    kind === "special" ? 10 : 5,
    3,
  );
}
it("parries only at actual special-bullet contact and launches a damaging counter", () => {
  const w = new World();
  incoming(w);
  w.update(C.step, { ...emptyInput(), parry: true });
  expect(w.parries).toBe(1);
  expect(w.player.hp).toBe(5);
  expect(w.hitstop).toBeGreaterThan(0);
  expect(w.bullets.items.some((b) => b.active && b.kind === "counter")).toBe(
    true,
  );
  for (let i = 0; i < 120; i++) w.update(C.step, emptyInput());
  expect(w.boss.hp).toBeLessThanOrEqual(C.boss.hp - 65);
});
it("early parry expires, ordinary rounds cannot be parried", () => {
  const w = new World();
  w.update(C.step, { ...emptyInput(), parry: true });
  for (let i = 0; i < 25; i++) w.update(C.step, emptyInput());
  incoming(w);
  w.update(C.step, emptyInput());
  expect(w.parries).toBe(0);
  expect(w.player.hp).toBe(4);
  const n = new World();
  incoming(n, "enemy");
  n.update(C.step, { ...emptyInput(), parry: true });
  n.update(C.step, emptyInput());
  expect(n.player.hp).toBe(4);
  expect(n.parries).toBe(0);
});
it("dash invulnerability safely avoids a special round without a parry", () => {
  const w = new World();
  incoming(w);
  w.update(C.step, { ...emptyInput(), dash: true, parry: true });
  expect(w.player.hp).toBe(5);
  expect(w.parries).toBe(0);
});
it("provides a safe, single phase transition and clears enemy hazards", () => {
  const w = new World();
  incoming(w);
  w.boss.hp = 500;
  w.director.hazardPool.spawn({
    kind: "rect",
    y: w.player.y,
    height: 40,
    x: w.player.x,
    width: 100,
    warning: 0.8,
    active: 0.4,
  });
  w.update(C.step, emptyInput());
  expect(w.boss.phase).toBe(2);
  expect(w.boss.state).toBe("PhaseTransition");
  expect(w.bullets.enemyCount).toBe(0);
  expect(w.director.hazardPool.count).toBe(0);
  for (let i = 0; i < 200; i++) w.update(C.step, emptyInput());
  expect(w.boss.state).toBe("Telegraph");
  expect(w.phaseChanges).toBe(1);
  expect(w.player.hp).toBe(5);
});
it("hitstop freezes gameplay timers, pause freezes hitstop too", () => {
  const w = new World();
  w.hitstop = 0.06;
  w.update(C.step, emptyInput());
  expect(w.time).toBe(0);
  const t = w.hitstop;
  w.mode = "paused";
  w.update(C.step, emptyInput());
  expect(w.hitstop).toBe(t);
});
