import { it, expect } from "vitest";
import { World } from "../src/core/world";
import { C } from "../src/core/config";
import { emptyInput } from "../src/core/types";
import { PolishModel } from "../src/polish/model";
import { defaultSettings } from "../src/polish/settings";
import { sanitizeSettings } from "../src/polish/settings";
import { HudMotion } from "../src/polish/hud-motion";
import { patterns } from "../src/core/patterns";
function setup() {
  const w = new World(),
    m = new PolishModel(defaultSettings());
  m.observe(w);
  return { w, m };
}
it("observes jump/dash/shoot/landing and keeps all simulation values identical", () => {
  const { w, m } = setup(),
    control = new World();
  for (let i = 0; i < 200; i++) {
    const input = {
      ...emptyInput(),
      move: i < 60 ? 1 : 0,
      jump: i === 3 || i === 30,
      jumpHeld: true,
      dash: i === 45,
      shoot: true,
    };
    w.update(C.step, input);
    m.observe(w);
    m.tick(C.step, w);
    control.update(C.step, input);
  }
  expect(w.snapshot()).toEqual(control.snapshot());
  expect(m.events.jump).toBe(1);
  expect(m.events.double).toBe(1);
  expect(m.events.dash).toBe(1);
  expect(m.events.land).toBe(1);
  expect(m.events.shoot).toBeGreaterThan(10);
});
it("bounds effect storage and preempts low-priority decoration for important impacts", () => {
  const { m } = setup();
  m.configure({ quality: "high", intensity: 1 });
  const particles = [...m.particles];
  for (let i = 0; i < 100; i++) m.emit("bossHit", 200, 200);
  m.emit("parry", 220, 200);
  expect(m.particles.filter((p) => p.active).length).toBeLessThanOrEqual(192);
  expect(m.particles.some((p) => p.active && p.priority === 5)).toBe(true);
  expect(m.particles.every((p, i) => p === particles[i])).toBe(true);
});
it("pause freezes effects, restart clears them and restores camera exactly", () => {
  const { m, w } = setup();
  m.emit("parry", 200, 200);
  m.tick(0.03, w);
  expect(Math.abs(m.cameraX) + Math.abs(m.cameraY)).toBeGreaterThan(0);
  w.mode = "paused";
  const before = m.snapshot();
  m.tick(0.05, w);
  expect(m.snapshot()).toEqual(before);
  const fresh = new World();
  m.observe(fresh);
  expect(m.snapshot().particles).toBe(0);
  expect(m.zoom).toBe(1);
  expect(m.cameraX).toBe(0);
});
it("temporary visual stretch cannot change player position or collision radius", () => {
  const { m, w } = setup();
  const before = w.snapshot();
  m.emit("jump", w.player.x, w.player.y);
  expect(m.playerScale.y).toBeGreaterThan(1);
  m.tick(0.1, w);
  m.tick(0.1, w);
  expect(m.playerScale).toEqual({ x: 1, y: 1 });
  expect(w.snapshot()).toEqual(before);
  expect(C.player.radius).toBe(5);
});
it("real collision emits one parry; presentation advances while the existing 65ms hitstop freezes physics", () => {
  const { w, m } = setup();
  w.bullets.spawn("special", w.player.x + 25, w.player.y, Math.PI, 990, 10, 3);
  w.update(C.step, { ...emptyInput(), parry: true });
  m.observe(w);
  w.update(C.step, emptyInput());
  m.observe(w);
  expect(w.parries).toBe(1);
  expect(w.hitstop).toBeCloseTo(0.065);
  expect(m.events.parry).toBe(1);
  const before = w.snapshot(),
    positions = w.bullets.items.filter((b) => b.active).map((b) => [b.x, b.y]);
  w.update(C.step, emptyInput());
  m.observe(w);
  m.tick(0.03, w);
  expect(w.snapshot()).toEqual(before);
  expect(
    w.bullets.items.filter((b) => b.active).map((b) => [b.x, b.y]),
  ).toEqual(positions);
  expect(m.time).toBe(0.03);
  expect(m.events.parry).toBe(1);
  for (let i = 0; i < 150; i++) {
    w.update(C.step, emptyInput());
    m.observe(w);
    m.tick(C.step, w);
  }
  expect(m.events.counterHit).toBe(1);
  expect(w.boss.hp).toBe(935);
});
it("ordinary bullets cannot acquire parry feedback or hitstop", () => {
  const { w, m } = setup();
  w.bullets.spawn("enemy", w.player.x, w.player.y, 0, 1, 5, 3);
  w.update(C.step, { ...emptyInput(), parry: true });
  m.observe(w);
  expect(w.player.hp).toBe(4);
  expect(m.events.playerHit).toBe(1);
  expect(m.events.parry).toBeUndefined();
  expect(w.hitstop).toBe(0);
});
it("each real spell sigil emits one contact-independent cue before an actual volley", () => {
  const { w, m } = setup();
  w.director.locked = "P16";
  w.director.start(w);
  for (let i = 0; i < 720; i++) {
    w.update(C.step, emptyInput());
    m.observe(w);
    m.observe(w);
  }
  expect(m.events.parryCue).toBe(2);
  expect(m.events.release).toBe(2);
  expect(w.parries).toBe(0);
});
it("camera impulses never add up, return exactly, and phase zoom ends inside the safe transition", () => {
  const { m, w } = setup();
  for (let i = 0; i < 20; i++) m.emit("parry", 200, 200);
  m.tick(0.03, w);
  expect(Math.abs(m.cameraX)).toBeLessThanOrEqual(2.8);
  expect(m.zoom).toBe(1);
  for (let i = 0; i < 5; i++) m.tick(0.1, w);
  expect([m.cameraX, m.cameraY, m.zoom]).toEqual([0, 0, 1]);
  m.emit("phase", w.boss.x, w.boss.y);
  for (let i = 0; i < 12; i++) {
    m.tick(0.1, w);
    expect(m.zoom).toBeLessThanOrEqual(1.018);
  }
  expect(m.zoom).toBe(1);
});
it("terminal mode stops gameplay immediately but lets presentation complete before the result UI", () => {
  const { w, m } = setup();
  w.boss.hp = 0;
  w.update(C.step, emptyInput());
  m.observe(w);
  expect(w.mode).toBe("victory");
  expect(m.resultReady).toBe(false);
  const before = w.snapshot();
  for (let i = 0; i < 9; i++) {
    w.update(C.step, { ...emptyInput(), shoot: true, dash: true });
    m.observe(w);
    m.tick(0.1, w);
  }
  expect(w.snapshot()).toEqual(before);
  expect(m.resultReady).toBe(true);
  expect(m.events.victory).toBe(1);
  expect(m.particles.some((p) => p.active)).toBe(false);
});
it("reduced motion overrides saved shake/flash settings and off clears all optional effects", () => {
  const s = sanitizeSettings(
    {
      shake: true,
      reduceFlashes: false,
      intensity: 20,
      quality: "broken" as any,
    },
    true,
  );
  expect(s).toMatchObject({
    shake: false,
    reduceFlashes: true,
    intensity: 1,
    quality: "medium",
  });
  const { m, w } = setup();
  m.emit("parry", 200, 200);
  m.configure({ enabled: false });
  m.tick(0.02, w);
  expect(m.snapshot().particles).toBe(0);
  expect(m.snapshot().rings).toBe(0);
  expect(m.snapshot().camera).toEqual({ x: 0, y: 0, zoom: 1 });
});
it("adaptive quality lowers only decoration, recovers and resets without touching the world", () => {
  const { m, w } = setup();
  m.configure({ quality: "high" });
  const before = w.snapshot();
  for (let i = 0; i < 120; i++) m.sampleFrame(28, w);
  expect(m.effectiveQuality).toBe("medium");
  for (let i = 0; i < 600; i++) m.sampleFrame(16.67, w);
  expect(m.effectiveQuality).toBe("high");
  expect(w.snapshot()).toEqual(before);
});
it("trailing HP does not stay full under continuous shots and preserves a brief heavy-hit trail", () => {
  const h = new HudMotion();
  h.reset(1000, 0);
  for (let i = 1; i < 80; i++) h.update(1000 - i * 2, i * 0.105);
  expect(h.lagHp).toBeLessThan(860);
  expect(h.lagHp).toBeGreaterThanOrEqual(842);
  h.reset(1000, 0);
  expect(h.update(935, 0.1)).toBe(1000);
  expect(h.update(935, 0.2)).toBe(1000);
  expect(h.update(935, 0.4)).toBeLessThan(1000);
  expect(h.update(935, 0.4)).toBe(h.lagHp);
});
