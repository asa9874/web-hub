import { it, expect } from "vitest";
import { LaboratoryWorld } from "../src/lab/world";
import { patternLibrary } from "../src/library/registry";
import { emptyInput } from "../src/core/types";
import { C } from "../src/core/config";
import { HazardPool, segmentBox } from "../src/library/hazards";
import { PatternProgram } from "../src/library/program";
it("registry contains 18 unique mechanics and explicit three-stage timing", () => {
  expect(patternLibrary).toHaveLength(18);
  expect(new Set(patternLibrary.map((p) => p.mechanic)).size).toBe(18);
  expect(new Set(patternLibrary.map((p) => p.id)).size).toBe(18);
  for (const p of patternLibrary) {
    expect(p.telegraph).toBeGreaterThanOrEqual(0.7);
    expect(p.active).toBeGreaterThanOrEqual(5);
    expect(p.recovery).toBeGreaterThanOrEqual(1);
  }
});
it.each(patternLibrary.map((p) => [p.id]))(
  "%s starts, emits, drains, recovers and stops cleanly",
  (id) => {
    const w = new LaboratoryWorld({ id });
    for (let i = 0; i < 2600 && w.status === "running"; i++)
      w.update(C.step, emptyInput());
    expect(w.status).toBe("success");
    expect(w.bullets.emitted + w.director.hazardPool.spawned).toBeGreaterThan(
      0,
    );
    expect(w.bullets.count).toBe(0);
    expect(w.director.hazardPool.count).toBe(0);
    const s = w.labSnapshot();
    w.stop();
    w.update(C.step, emptyInput());
    expect(w.bullets.count).toBe(0);
    expect(w.time).toBe(s.time);
  },
);
it("non-projectile lines, rectangles and circles use visible geometry, telegraphs are harmless", () => {
  const p = new HazardPool();
  const h = p.spawn({
    kind: "line",
    x: 100,
    y: 600,
    x2: 1100,
    y2: 600,
    width: 12,
    warning: 1,
    active: 1,
  })!;
  expect(p.collision(h, 300, 600, 300, 600)).toBe(false);
  p.update(1.1);
  expect(p.collision(h, 300, 600, 300, 600)).toBe(true);
  expect(p.collision(h, 300, 570, 300, 570)).toBe(false);
  expect(segmentBox(0, 0, 100, 0, 40, -10, 10, 20)).toBe(true);
  p.clear();
  expect(p.count).toBe(0);
});
it("fixed seed and input reproduce bullet and hazard state", () => {
  const a = new LaboratoryWorld({ id: "P06", seed: 15 }),
    b = new LaboratoryWorld({ id: "P06", seed: 15 });
  for (let i = 0; i < 560; i++) {
    a.update(C.step, emptyInput());
    b.update(C.step, emptyInput());
  }
  expect(a.labSnapshot()).toEqual(b.labSnapshot());
  expect(a.bullets.items).toEqual(b.bullets.items);
});
it("all patterns tolerate ten mid-attack restarts without any surviving emitter or hazard", () => {
  for (const p of patternLibrary)
    for (let n = 0; n < 10; n++) {
      const w = new LaboratoryWorld({ id: p.id });
      for (let i = 0; i < 550; i++) w.update(C.step, emptyInput());
      w.stop();
      const before = w.labSnapshot();
      for (let i = 0; i < 120; i++) w.update(C.step, emptyInput());
      expect(w.labSnapshot()).toEqual(before);
      expect(w.bullets.count).toBe(0);
      expect(w.director.hazardPool.count).toBe(0);
    }
}, 15000);
it("all 18 difficulty/length variants finish with bounded pools and no skipped final mechanic", () => {
  for (const p of patternLibrary)
    for (const difficulty of ["easy", "hard", "expert"] as const)
      for (const durationScale of [0.75, 1.5]) {
        const w = new LaboratoryWorld({ id: p.id, difficulty, durationScale });
        for (let i = 0; i < 5000 && w.status === "running"; i++)
          w.update(C.step, emptyInput());
        expect(w.status, p.id + difficulty + durationScale).toBe("success");
        expect(w.bullets.dropped).toBe(0);
        expect(w.director.hazardPool.dropped).toBe(0);
        if (p.id === "P18")
          expect(w.director.hazardPool.spawned).toBeGreaterThanOrEqual(6);
      }
}, 20000);
it("one-way temporary platforms reset jump/air dash on landing and vanish on stop", () => {
  const w = new LaboratoryWorld({ id: "P15" });
  for (let i = 0; i < 260; i++) w.update(C.step, emptyInput());
  expect(w.labSnapshot().platforms).toBe(2);
  Object.assign(w.player, {
    x: 380,
    y: 470,
    vy: 220,
    grounded: false,
    jumps: 2,
    airDashUsed: true,
  });
  for (let i = 0; i < 25; i++) w.update(C.step, emptyInput());
  expect(w.player.y).toBe(499);
  expect(w.player.grounded).toBe(true);
  expect(w.player.jumps).toBe(0);
  expect(w.player.airDashUsed).toBe(false);
  w.stop();
  expect(w.labSnapshot().platforms).toBe(0);
  expect(new LaboratoryWorld().arena.floor).toBe(638);
});
it("hazards respect existing dash invulnerability and death cancels the pattern immediately", () => {
  const w = new LaboratoryWorld({ mode: "challenge" });
  w.director.hazardPool.spawn({
    kind: "rect",
    x: 244,
    y: 621,
    width: 70,
    height: 40,
    warning: 0,
    active: 1,
  });
  for (let i = 0; i < 30; i++)
    w.update(C.step, { ...emptyInput(), dash: i === 0, move: 1 });
  expect(w.player.hp).toBe(5);
  const dead = new LaboratoryWorld({ mode: "challenge" });
  dead.player.hp = 1;
  dead.director.hazardPool.spawn({
    kind: "circle",
    x: 244,
    y: 621,
    radius: 25,
    warning: 0,
    active: 1,
  });
  dead.update(C.step, emptyInput());
  expect(dead.status).toBe("defeat");
  expect(dead.director.hazardPool.count).toBe(0);
  expect(dead.bullets.count).toBe(0);
});
it("pause freezes every library clock and attack", () => {
  const w = new LaboratoryWorld({ id: "P13" });
  for (let i = 0; i < 600; i++) w.update(C.step, emptyInput());
  w.mode = "paused";
  const before = w.labSnapshot();
  for (let i = 0; i < 120; i++) w.update(C.step, emptyInput());
  expect(w.labSnapshot()).toEqual(before);
});
it("sequential/composite demos finish; individual ownership and boss-death interrupt are reusable", () => {
  for (const demo of ["sequence", "composite"] as const) {
    const w = new LaboratoryWorld({ demo });
    for (let i = 0; i < 6000 && w.status === "running"; i++)
      w.update(C.step, emptyInput());
    expect(w.status).toBe("success");
    expect(w.bullets.count).toBe(0);
    expect(w.director.hazardPool.count).toBe(0);
  }
  const w = new LaboratoryWorld({ demo: "composite" });
  for (let i = 0; i < 450; i++) w.update(C.step, emptyInput());
  const [a, b] = w.director.runners,
    remaining = b.ownedCount();
  expect(remaining).toBeGreaterThan(0);
  a.stop();
  expect(a.ownedCount()).toBe(0);
  expect(b.ownedCount()).toBe(remaining);
  const foreign=w.bullets.spawn('enemy',100,200,0,10)!;
  a.stop();expect(foreign.active).toBe(true);
  const p = new PatternProgram(b.host, [{ ids: ["P08", "P01"], phase: 2 }], 42);
  p.update(0.01, { hp: 1000, phase: 1 });
  expect(p.instances).toHaveLength(0);
  expect(p.finished).toBe(false);
  p.update(0.01, { hp: 1000, phase: 2 });
  p.update(2, { hp: 1000, phase: 2 });
  expect(p.instances).toHaveLength(2);
  p.update(0.01, { hp: 0, phase: 2 });
  expect(p.finished).toBe(true);
  expect(
    p.instances.every((x) => x.stage === "Stopped" && x.ownedCount() === 0),
  ).toBe(true);
});
