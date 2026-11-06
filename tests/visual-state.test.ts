import { it, expect } from "vitest";
import { World } from "../src/core/world";
import { C } from "../src/core/config";
import { playerVisualState, bossVisualState } from "../src/visual-state";
it("derives all nine player animation states without mutating combat", () => {
  const w = new World(),
    p = w.player;
  expect(playerVisualState(w)).toBe("idle");
  p.vx = 100;
  expect(playerVisualState(w)).toBe("run");
  p.vx = 0;
  w.shotLeft = 0.1;
  expect(playerVisualState(w)).toBe("shoot");
  p.grounded = false;
  p.vy = -100;
  p.jumps = 1;
  expect(playerVisualState(w)).toBe("jump");
  p.jumps = 2;
  expect(playerVisualState(w)).toBe("double");
  p.vy = 100;
  expect(playerVisualState(w)).toBe("fall");
  p.dashLeft = 0.1;
  expect(playerVisualState(w)).toBe("dash");
  p.hurtLeft = C.player.hurtInvuln;
  expect(playerVisualState(w)).toBe("hurt");
  w.mode = "defeat";
  expect(playerVisualState(w)).toBe("defeat");
  const before = w.snapshot();
  playerVisualState(w);
  bossVisualState(w);
  expect(w.snapshot()).toEqual(before);
});
it("distinguishes boss normal preparation, release, special, phase and defeat", () => {
  const w = new World(),
    b = w.boss,
    d = w.director;
  expect(bossVisualState(w)).toBe("idle");
  b.state = "Telegraph";
  expect(bossVisualState(w)).toBe("prepare");
  d.current = { ...d.current, id: "P16" };
  expect(bossVisualState(w)).toBe("special");
  b.state = "Attack";
  d.volley = 1;
  d.releasedAt = 0;
  w.time = 0.05;
  expect(bossVisualState(w)).toBe("parryRelease");
  d.current = { ...d.current, id: "P01" };
  expect(bossVisualState(w)).toBe("release");
  w.time = 0.3;
  expect(bossVisualState(w)).toBe("hover");
  b.state = "Recovery";
  w.effects.push({ kind: "hit", x: 0, y: 0, life: 0.1, max: 0.14 });
  expect(bossVisualState(w)).toBe("hurt");
  b.state = "PhaseTransition";
  expect(bossVisualState(w)).toBe("phase");
  b.state = "Defeated";
  expect(bossVisualState(w)).toBe("defeat");
});
