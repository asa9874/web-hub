import { test, expect } from "@playwright/test";
import { writeFileSync } from "node:fs";
test("all eighteen full real-time patterns and composite demo meet the desktop render target", async ({
  page,
  browser,
}) => {
  test.setTimeout(260000);
  await page.goto("/?lab=1");
  await page.waitForFunction(() => !!(window as any).__lab);
  await page.evaluate(() =>
    (window as any).__lab.configureVfx({ quality: "medium", adaptive: false }),
  );
  const renderer = await page.evaluate(() => {
    const gl = document.querySelector("canvas")!.getContext("webgl")!;
    const e = gl.getExtension("WEBGL_debug_renderer_info");
    return e
      ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
  });
  const results = [];
  for (let n = 1; n <= 19; n++) {
    const id = "P" + String(n === 19 ? 1 : n).padStart(2, "0"),
      demo = n === 19 ? "composite" : "single";
    await page.evaluate(
      ({ id, demo }) =>
        (window as any).__lab.start({
          id,
          demo,
          repeat: false,
          mode: "practice",
          difficulty: "normal",
          durationScale: 1,
        }),
      { id, demo },
    );
    const r = await page.evaluate(
      () =>
        new Promise<any>((resolve) => {
          const a = (window as any).__lab,
            frames: number[] = [];
          let previous = performance.now(),
            start = previous;
          const sample = (now: number) => {
            frames.push(now - previous);
            previous = now;
            if (a.status() === "running") {
              requestAnimationFrame(sample);
              return;
            }
            const sorted = [...frames].sort((a, b) => a - b),
              avg = frames.reduce((s, x) => s + x, 0) / frames.length;
            const s = a.snapshot();
            resolve({
              id: s.settings.id,
              demo: s.settings.demo,
              time: s.time,
              samples: frames.length,
              fps: 1000 / avg,
              p95: sorted[Math.floor(sorted.length * 0.95)],
              p99: sorted[Math.floor(sorted.length * 0.99)],
              max: sorted.at(-1),
              over33: frames.filter((t) => t > 33.34).length,
              over50: frames.filter((t) => t > 50).length,
              peakBullets: s.stats.maxBullets,
              peakHazards: s.stats.maxHazards,
              dropped: s.dropped,
              scene: a.perf(),
              elapsed: (now - start) / 1000,
            });
          };
          requestAnimationFrame(sample);
        }),
    );
    results.push(r);
    expect(r.fps, id + demo).toBeGreaterThan(45);
    expect(r.dropped).toBe(0);
  }
  writeFileSync(
    "artifacts/pattern-lab/performance.json",
    JSON.stringify(
      {
        browser: browser.version(),
        renderer,
        viewport: page.viewportSize(),
        method:
          "full real-time lifecycles; Medium80%, adaptive off; practice mode to ensure every mechanic plays; raw rAF intervals include outliers; 60FPS target/45FPS CI floor; one run each",
        results,
      },
      null,
      2,
    ),
  );
});
