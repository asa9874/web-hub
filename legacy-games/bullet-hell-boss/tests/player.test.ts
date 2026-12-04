import { describe, it, expect } from "vitest";
import { World } from "../src/core/world";
import { emptyInput } from "../src/core/types";
import { C } from "../src/core/config";
function tick(w: World, n: number, patch = {}) {
  for (let i = 0; i < n; i++) w.update(C.step, { ...emptyInput(), ...patch });
}
describe("M1 movement", () => {
  it("moves, reverses promptly and clamps to arena", () => {
    const w = new World();
    tick(w, 60, { move: 1 });
    expect(w.player.x).toBeGreaterThan(370);
    tick(w, 12, { move: -1 });
    expect(w.player.vx).toBeLessThan(0);
    tick(w, 1000, { move: -1 });
    expect(w.player.x).toBe(w.arena.left);
  });
  it("allows exactly two jumps and resets on landing", () => {
    const w = new World();
    tick(w, 1, { jump: true, jumpHeld: true });
    tick(w, 15, { jumpHeld: true });
    tick(w, 1, { jump: true, jumpHeld: true });
    expect(w.player.jumps).toBe(2);
    tick(w, 1, { jump: true, jumpHeld: true });
    expect(w.player.jumps).toBe(2);
    tick(w, 200);
    expect(w.player.grounded).toBe(true);
    expect(w.player.jumps).toBe(0);
  });
  it("has variable jump height", () => {
    const a = new World(),
      b = new World();
    tick(a, 1, { jump: true, jumpHeld: true });
    tick(b, 1, { jump: true, jumpHeld: true });
    tick(a, 20, { jumpHeld: true });
    tick(b, 20);
    expect(a.player.y).toBeLessThan(b.player.y - 30);
  });
  it("limits air dash until landing, with timed invulnerability", () => {
    const w = new World();
    tick(w, 1, { jump: true, jumpHeld: true });
    tick(w, 1, { dash: true });
    expect(w.player.invulnerable).toBe(true);
    expect(w.player.airDashUsed).toBe(true);
    tick(w, 19);
    expect(w.player.invulnerable).toBe(false);
    tick(w, 6);
    expect(w.player.dashLeft).toBe(0);
    tick(w, 170);
    expect(w.player.airDashUsed).toBe(false);
  });
});
