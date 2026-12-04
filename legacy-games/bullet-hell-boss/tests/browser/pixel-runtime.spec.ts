import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
test("new Sunlance real-time P16 parry sequence records a playable full cycle", async ({
  browser,
}) => {
  test.setTimeout(25000);
  mkdirSync("artifacts/spell-rebuild/video", { recursive: true });
  const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      recordVideo: {
        dir: "artifacts/spell-rebuild/video",
        size: { width: 1152, height: 800 },
      },
    }),
    page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?lab=1");
  await page.waitForFunction(() => !!(window as any).__lab);
  await page.evaluate(() => {
    const a = (window as any).__lab;
    a.configureVfx({ quality: "medium", adaptive: false });
    a.start({ id: "P16", mode: "challenge", repeat: false });
  });
  const result = await page.evaluate(
    () =>
      new Promise<any>((resolve) => {
        const a = (window as any).__lab;
        let last = -10,
          attempts = 0,
          peak = 0;
        const loop = () => {
          const s = a.snapshot();
          peak = Math.max(peak, a.visuals().polish.active);
          if (s.stats.parryAttempts > attempts) {
            last = s.time;
            attempts = s.stats.parryAttempts;
          }
          window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyX" }));
          const b = s.projectileStates.find((b: any) => b.kind === "special");
          if (
            b &&
            s.time - last > 0.5 &&
            Math.hypot(b.x - s.player.x, b.y - s.player.y) / b.speed < 0.085
          )
            window.dispatchEvent(
              new KeyboardEvent("keydown", { code: "KeyX", cancelable: true }),
            );
          if (s.status === "running") requestAnimationFrame(loop);
          else resolve({ final: s, peak });
        };
        requestAnimationFrame(loop);
      }),
  );
  expect(result.final.parries).toBe(2);
  expect(result.final.player.hp).toBe(5);
  expect(result.final.status).toBe("success");
  expect(result.peak).toBeGreaterThan(0);
  const video = page.video();
  await context.close();
  await video!.saveAs("artifacts/spell-rebuild/pixelfx-p16.webm");
  expect(errors).toEqual([]);
  writeFileSync(
    "artifacts/spell-rebuild/realtime.json",
    JSON.stringify({ result, errors }, null, 2),
  );
});
test("new pixel textures report loading failures and reduced motion removes optional ghosts", async ({
  page,
}) => {
  await page.route("**/assets/pixel/spells/sun-lance.png", (r) => r.abort("failed"));
  await page.goto("/?battle=1");
  await expect(page.locator("#asset-error")).toContainText("spell-sun-lance");
  await page.unroute("**/assets/pixel/spells/sun-lance.png");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?battle=1");
  await page.waitForFunction(() => !!(window as any).__battle);
  const v = await page.evaluate(() => {
    const a = (window as any).__battle;
    a.manual(true);
    a.freezePresentation(true);
    a.step(12, { dash: true, move: 1 }, true);
    return a.visuals();
  });
  expect(v.polish.settings.reducedMotion).toBe(true);
  expect(v.polish.visibleGhosts).toBe(0);
  expect(v.player.x).toBeGreaterThan(244);
  await page.screenshot({ path: "artifacts/spell-rebuild/reduced-motion.png" });
});
