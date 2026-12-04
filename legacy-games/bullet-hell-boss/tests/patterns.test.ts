import { it, expect } from "vitest";
import { World } from "../src/core/world";
import { patterns } from "../src/core/patterns";
import { C } from "../src/core/config";
import { emptyInput } from "../src/core/types";
import { HazardPool } from "../src/library/hazards";
import {
  sweptSpear,
  sweptRing,
  sweptBox,
  segmentDistance,
} from "../src/spells/geometry";
it.each(patterns.map((p) => p.id))(
  "battle can lock new spell %s and drains its geometry before recovery",
  (id) => {
    const w = new World({ pattern: id });
    w.god = true;
    const states = new Set<string>();
    let threats = 0;
    for (let i = 0; i < 2200; i++) {
      w.update(C.step, emptyInput());
      states.add(w.boss.state);
      threats = Math.max(
        threats,
        w.bullets.enemyCount + w.director.hazardPool.count,
      );
    }
    expect([...states]).toEqual(
      expect.arrayContaining(["Telegraph", "Attack", "Recovery"]),
    );
    expect(threats).toBeGreaterThan(0);
    expect(w.bullets.dropped).toBe(0);
  },
);
it("retired five IDs cannot select a hidden old attack", () => {
  for (const pattern of ["fan", "aim", "spiral", "ground", "parry"])
    expect(() => {
      const w = new World({ pattern });
      w.director.start(w);
    }).toThrow("Unknown spell");
});
it("spear shaft, ring hole and rounded rectangle are geometric, continuous, and do not add invisible corner hits", () => {
  expect(sweptSpear(-100, 0, 100, 0, 0, 32, 7)).toBe(true);
  expect(sweptSpear(0, 13, 0, 13, 0, 32, 7)).toBe(false);
  expect(sweptSpear(20, 0, 20, 0, 0, 32, 7)).toBe(true);
  expect(sweptRing(0, 0, 0, 0, 80, 10)).toBe(false);
  expect(sweptRing(-130, 0, 130, 0, 80, 10)).toBe(true);
  expect(sweptRing(0, 55, 0, 55, 80, 10)).toBe(false);
  expect(sweptBox(14, 14, 14, 14, 10, 10, 5)).toBe(false);
  expect(sweptBox(-100, 0, 100, 0, 10, 10, 5)).toBe(true);
  expect(segmentDistance(0, 0, 10, 10, 0, 10, 10, 0)).toBe(0);
});
it("warning and fade are harmless; an active translating field cannot tunnel through a player", () => {
  const p = new HazardPool(),
    h = p.spawn({
      kind: "rect",
      x: 0,
      y: 600,
      width: 20,
      height: 40,
      warning: 0.5,
      active: 0.2,
      vx: 2000,
      fade: 0.3,
    })!;
  p.update(0.49);
  expect(p.collision(h, 120, 600, 120, 600)).toBe(false);
  p.update(0.11);
  expect(p.collision(h, 120, 600, 120, 600)).toBe(true);
  p.update(0.4);
  expect(p.active(h)).toBe(false);
  expect(p.collision(h, 1000, 600, 1000, 600)).toBe(false);
});
it("activation clips away the pre-warning part of a fast player sweep", () => {
  const p = new HazardPool(),
    h = p.spawn({
      kind: "circle",
      x: 50,
      y: 500,
      radius: 10,
      warning: 0.9,
      active: 0.4,
    })!;
  p.update(1);
  expect(p.collision(h, 0, 500, 200, 500)).toBe(false);
});
it("phase change, terminal state and explicit cancellation discard every owned spell object", () => {
  const w = new World({ pattern: "P01" });
  w.god = true;
  for (let i = 0; i < 330; i++) w.update(C.step, emptyInput());
  expect(w.director.hazardPool.count).toBeGreaterThan(0);
  w.boss.hp = 500;
  w.update(C.step, emptyInput());
  expect(w.boss.state).toBe("PhaseTransition");
  expect(w.director.hazardPool.count + w.bullets.enemyCount).toBe(0);
  for (let i = 0; i < 140; i++) w.update(C.step, emptyInput());
  expect(w.director.hazardPool.count + w.bullets.enemyCount).toBe(0);
  w.boss.hp = 0;
  w.update(C.step, emptyInput());
  expect(w.mode).toBe("victory");
  expect(w.director.hazardPool.count + w.bullets.count).toBe(0);
});
