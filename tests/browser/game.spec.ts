import { test, expect } from "@playwright/test";
import { writeFileSync } from "node:fs";
const api = (page: import("@playwright/test").Page) => ({
  snapshot: () => page.evaluate(() => (window as any).__battle.snapshot()),
  scenario: (name: string) =>
    page.evaluate((name) => (window as any).__battle.scenario(name), name),
});
test.beforeEach(async ({ page }) => {
  await page.goto("/?battle=1");
  await page.waitForFunction(() => !!(window as any).__battle);
});
test("boots Phaser, accepts gameplay keys, renders without errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?battle=1");
  await expect(page.locator("canvas")).toBeVisible();
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(300);
  await page.keyboard.press("Space");
  await page.keyboard.down("KeyZ");
  await page.waitForTimeout(600);
  await page.keyboard.press("Shift");
  await page.keyboard.up("KeyD");
  await page.keyboard.up("KeyZ");
  await page.screenshot({ path: "artifacts/m2-smoke.png" });
  expect(errors).toEqual([]);
});
test("real keyboard movement, reversal, double jump, air dash, landing reset", async ({
  page,
}) => {
  await page.evaluate(() => (window as any).__battle.god(true));
  const a = api(page);
  const start = await a.snapshot();
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(300);
  await page.keyboard.up("KeyD");
  expect((await a.snapshot()).player.x).toBeGreaterThan(start.player.x + 65);
  await page.keyboard.down("KeyA");
  await page.waitForTimeout(130);
  expect((await a.snapshot()).player.vx).toBeLessThan(0);
  await page.keyboard.up("KeyA");
  await page.keyboard.down("Space");
  await page.waitForTimeout(150);
  await page.keyboard.up("Space");
  expect((await a.snapshot()).player.jumps).toBe(1);
  await page.keyboard.down("Space");
  await page.waitForTimeout(100);
  await page.keyboard.up("Space");
  expect((await a.snapshot()).player.jumps).toBe(2);
  await page.keyboard.press("Space");
  await page.waitForTimeout(30);
  expect((await a.snapshot()).player.jumps).toBe(2);
  await page.keyboard.press("Shift");
  await page.waitForTimeout(35);
  const dash = await a.snapshot();
  expect(dash.player.airDashUsed).toBe(true);
  expect(dash.player.invulnerable).toBe(true);
  await page.screenshot({ path: "artifacts/dash.png" });
  await page.waitForTimeout(1200);
  const landed = await a.snapshot();
  expect(landed.player.grounded).toBe(true);
  expect(landed.player.jumps).toBe(0);
  expect(landed.player.airDashUsed).toBe(false);
});
test("pause freezes simulation, buttons and Escape resume, retry resets", async ({
  page,
}) => {
  await page.keyboard.press("Escape");
  await expect(page.locator("#modal h1")).toHaveText("PAUSED");
  const before = await api(page).snapshot();
  await page.waitForTimeout(250);
  expect((await api(page).snapshot()).time).toBe(before.time);
  await page.screenshot({ path: "artifacts/pause.png" });
  await page.keyboard.press("Escape");
  await expect(page.locator("#modal")).toBeHidden();
  await page.waitForTimeout(100);
  expect((await api(page).snapshot()).time).toBeGreaterThan(before.time);
  await page.keyboard.press("Escape");
  await page.locator("#resume").click();
  await expect(page.locator("#modal")).toBeHidden();
  await page.keyboard.press("KeyR");
  expect((await api(page).snapshot()).player.hp).toBe(5);
});
test("real special collision: parry succeeds, ordinary round hurts, dash avoids", async ({
  page,
}) => {
  const a = api(page);
  await a.scenario("special");
  await page.keyboard.press("KeyX");
  await expect.poll(async () => (await a.snapshot()).parries).toBe(1);
  expect((await a.snapshot()).player.hp).toBe(5);
  await page.screenshot({ path: "artifacts/parry.png" });
  await a.scenario("ordinary");
  await page.keyboard.press("KeyX");
  await page.waitForTimeout(160);
  expect((await a.snapshot()).parries).toBe(0);
  expect((await a.snapshot()).player.hp).toBe(4);
  await a.scenario("special");
  await page.keyboard.press("Shift");
  await page.waitForTimeout(180);
  expect((await a.snapshot()).player.hp).toBe(5);
  await a.scenario("special");
  await page.waitForTimeout(180);
  expect((await a.snapshot()).player.hp).toBe(4);
});
test("new spell families run from debug controls; seeded replay; HP tools", async ({
  page,
}) => {
  await page.keyboard.press("F3");
  await expect(page.locator("#dev")).toBeVisible();
  await page.locator("#god").check();
  for (const id of ["P01", "P03", "P07", "P09", "P16"]) {
    await page.locator("#pattern").selectOption(id);
    await page.evaluate((id) => {
      const a = (window as any).__battle;
      a.manual(true);
      a.step(id === "P16" ? 330 : 400);
    }, id);
    expect((await api(page).snapshot()).boss.pattern).toBe(id);
    const s = await api(page).snapshot();
    expect(s.hazards.length + s.enemies).toBeGreaterThan(0);
    await page.screenshot({ path: `artifacts/pattern-${id}.png` });
  }
  await page.locator("#pattern").selectOption("P06");
  await page.evaluate(() => (window as any).__battle.step(400));
  const first = (await api(page).snapshot()).hazards;
  await page.locator("#apply").click();
  await page.evaluate(() => (window as any).__battle.step(400));
  expect((await api(page).snapshot()).hazards).toEqual(first);
  await page.locator("#heal").click();
  expect((await api(page).snapshot()).player.hp).toBe(5);
  await page.locator("#boss-reset").click();
  expect((await api(page).snapshot()).boss.hp).toBe(1000);
  await page.keyboard.press("F3");
  await expect(page.locator("#dev")).toBeHidden();
});
test("phase transition, victory and defeat have working retry buttons", async ({
  page,
}) => {
  const a = api(page);
  await page.evaluate(() => (window as any).__battle.manual(true));
  await a.scenario("phase");
  await page.evaluate(() => (window as any).__battle.step());
  expect((await a.snapshot()).boss.state).toBe("PhaseTransition");
  await expect(page.locator("#phase")).toHaveText("PHASE 02");
  await page.screenshot({ path: "artifacts/phase.png" });
  await a.scenario("victory");
  await page.evaluate(() => (window as any).__battle.step());
  await expect(page.locator("#modal h1")).toHaveText("VICTORY");
  await page.screenshot({ path: "artifacts/victory.png" });
  await page.locator("#retry").click();
  expect((await a.snapshot()).boss.hp).toBe(1000);
  await a.scenario("defeat");
  await page.evaluate(() => (window as any).__battle.step());
  await expect(page.locator("#modal h1")).toHaveText("DEFEAT");
  await page.screenshot({ path: "artifacts/defeat.png" });
  await page.locator("#retry").click();
  expect((await a.snapshot()).mode).toBe("playing");
  expect((await a.snapshot()).player.hp).toBe(5);
});
test("responsive canvas keeps fixed game coordinates and HUD alignment", async ({
  page,
}) => {
  await page.evaluate(() => (window as any).__battle.manual(true));
  const initial = (await api(page).snapshot()).player;
  for (const size of [
    { width: 960, height: 720 },
    { width: 390, height: 844 },
    { width: 1600, height: 900 },
  ]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(180);
    const box = await page.locator("canvas").boundingBox(),
      hud = await page.locator("#hud").boundingBox();
    expect(box).toBeTruthy();
    expect(Math.abs(box!.width / box!.height - 1280 / 720)).toBeLessThan(0.01);
    expect(Math.abs(hud!.x - box!.x)).toBeLessThan(2);
    expect(Math.abs(hud!.width - box!.width)).toBeLessThan(2);
    const p = (await api(page).snapshot()).player;
    expect(p.x).toBe(initial.x);
    expect(p.y).toBe(initial.y);
    await page.screenshot({ path: `artifacts/viewport-${size.width}.png` });
  }
});
test("sustained real-time fire defeats the boss without parrying (debug immunity)", async ({
  page,
}) => {
  test.setTimeout(100000);
  await page.evaluate(() => (window as any).__battle.god(true));
  await page.keyboard.down("KeyZ");
  await expect
    .poll(async () => (await api(page).snapshot()).mode, {
      timeout: 90000,
      intervals: [1000],
    })
    .toBe("victory");
  await page.keyboard.up("KeyZ");
  const s = await api(page).snapshot();
  expect(s.parries).toBe(0);
  expect(s.boss.phase).toBe(2);
  expect(s.shots).toBeGreaterThan(400);
  writeFileSync("artifacts/sustained-fire.json", JSON.stringify(s, null, 2));
});
test("300 on-screen moving hostile bullets: real render frame benchmark", async ({
  page,
  browser,
}) => {
  test.setTimeout(25000);
  await page.keyboard.press("F3");
  await page.locator("#benchmark").click();
  await page.waitForTimeout(11000);
  const s = await api(page).snapshot(),
    stats = await page.evaluate(() => (window as any).__battle.perf());
  expect(s.enemies).toBe(300);
  expect(stats.samples).toBeGreaterThan(200);
  const renderer = await page.evaluate(() => {
    const gl =
      document.querySelector("canvas")!.getContext("webgl2") ||
      document.querySelector("canvas")!.getContext("webgl");
    if (!gl) return "Canvas2D";
    const e = gl.getExtension("WEBGL_debug_renderer_info");
    return e
      ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
  });
  writeFileSync(
    "artifacts/performance.json",
    JSON.stringify(
      {
        browser: browser.version(),
        viewport: page.viewportSize(),
        renderer,
        enemyCount: s.enemies,
        ...stats,
      },
      null,
      2,
    ),
  );
  await page.screenshot({ path: "artifacts/benchmark-300.png" });
});

