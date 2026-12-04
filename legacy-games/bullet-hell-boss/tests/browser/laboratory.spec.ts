import { test, expect, type Page } from "@playwright/test";
import { writeFileSync, readFileSync } from "node:fs";
async function boot(page: Page) {
  await page.goto("/?lab=1");
  await page.waitForFunction(() => !!(window as any).__lab);
}
test("main menu, settings, gallery filters, normal combat and lab keep isolated states", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator("#menu-battle")).toBeVisible();
  await page.screenshot({ path: "artifacts/pattern-lab/menu.png" });
  await page.locator("#menu-settings").click();
  await expect(page.locator("#menu-quality")).toBeVisible();
  await page.locator("#menu-back").click();
  await page.locator("#menu-lab").click();
  await page.waitForFunction(() => !!(window as any).__lab);
  await expect(page.locator(".pattern-card:visible")).toHaveCount(18);
  await page.screenshot({ path: "artifacts/pattern-lab/gallery.png" });
  await page.locator("#filter-category").selectOption("parry");
  await expect(page.locator(".pattern-card:visible")).toHaveCount(2);
  await page.locator("#filter-category").selectOption("all");
  await page.locator("#filter-stars").selectOption("5");
  await expect(page.locator(".pattern-card:visible")).toHaveCount(1);
  await page.locator("#filter-stars").selectOption("all");
  await page.locator("[data-pattern=P08]").click();
  await page.waitForTimeout(300);
  await page.keyboard.press("Escape");
  await page.locator(".lab-toolbar [data-action=home]").click();
  expect(errors).toEqual([]);
  await expect(page.locator("#menu-battle")).toBeVisible();
  expect(await page.evaluate(() => typeof (window as any).__lab)).toBe(
    "undefined",
  );
  await page.locator("#menu-battle").click();
  await page.waitForFunction(() => !!(window as any).__battle);
  expect(
    (await page.evaluate(() => (window as any).__battle.snapshot())).player.hp,
  ).toBe(5);
  await page.keyboard.press("Escape");
  await page.locator("#battle-home").click();
  await expect(page.locator("#menu-lab")).toBeVisible();
  expect(errors).toEqual([]);
});
test("all eighteen patterns play, render distinct hazards and finish without leftovers", async ({
  page,
}) => {
  test.setTimeout(45000);
  await boot(page);
  await page.evaluate(() => (window as any).__lab.manual(true));
  const records = [];
  for (let n = 1; n <= 18; n++) {
    const id = "P" + String(n).padStart(2, "0");
    const s = await page.evaluate((id) => {
      const a = (window as any).__lab;
      a.start({
        id,
        mode: "practice",
        repeat: false,
        demo: "single",
        difficulty: "normal",
        durationScale: 1,
      });
      const t = a.snapshot().patterns[0].total;
      const captureTimes: Record<string, number> = {
        P11: 2.24,
        P14: 4.07,
        P16: 1.7,
        P17: 3.6,
        P18: 12.6,
      };
      a.step(Math.round((captureTimes[id] ?? 4.4) * 120));
      return { capture: a.snapshot(), total: t };
    }, id);
    await page.screenshot({ path: `artifacts/pattern-lab/${id}.png` });
    const result = await page.evaluate(() => (window as any).__lab.step(2600));
    expect(result.status, id).toBe("success");
    expect(result.bullets, id).toBe(0);
    expect(result.hazardObjects, id).toHaveLength(0);
    expect(result.time).toBeCloseTo(s.total, 1);
    records.push({
      id,
      total: result.time,
      peakBullets: result.stats.maxBullets,
      peakHazards: result.stats.maxHazards,
      emitted: result.projectiles.emitted,
      splits: result.projectiles.splits,
      landings: result.projectiles.landings,
      captureKinds: s.capture.hazardObjects.map((h: any) => h.kind),
    });
  }
  writeFileSync(
    "artifacts/pattern-lab/browser-patterns.json",
    JSON.stringify(records, null, 2),
  );
});
test("real keyboard, pause, frame step, run controls and terrain restoration work", async ({
  page,
}) => {
  await boot(page);
  await page.locator("[data-pattern=P15]").click();
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(220);
  await page.keyboard.up("KeyD");
  await page.keyboard.down("Space");
  await page.waitForTimeout(100);
  await page.keyboard.up("Space");
  await page.keyboard.press("Space");
  await page.keyboard.press("Shift");
  await expect
    .poll(
      async () =>
        (await page.evaluate(() => (window as any).__lab.snapshot())).stats
          .dashes,
    )
    .toBeGreaterThan(0);
  const before = await page.evaluate(() => (window as any).__lab.snapshot());
  expect(before.stats.dashes).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  const paused = await page.evaluate(() => (window as any).__lab.snapshot());
  await page.waitForTimeout(150);
  expect(
    (await page.evaluate(() => (window as any).__lab.snapshot())).time,
  ).toBe(paused.time);
  await page.keyboard.press("F3");
  await page.locator("#lab-tools [data-action=frame]").click();
  expect(
    (await page.evaluate(() => (window as any).__lab.snapshot())).time,
  ).toBeGreaterThan(paused.time);
  await page.locator("#lab-level").selectOption("hard");
  expect(
    (await page.evaluate(() => (window as any).__lab.snapshot())).settings
      .difficulty,
  ).toBe("hard");
  await page.locator("#lab-duration").selectOption("1.25");
  await page.locator("#lab-speed").selectOption(".5");
  await page.locator("#lab-seed").fill("42");
  await page.locator("#lab-tools [data-action=apply]").click();
  expect(
    (await page.evaluate(() => (window as any).__lab.snapshot())).settings,
  ).toMatchObject({ seed: 42, durationScale: 1.25 });
  await page.screenshot({ path: "artifacts/pattern-lab/tools.png" });
  await page.locator(".lab-toolbar [data-action=gallery]").click();
  await expect(page.locator(".lab-gallery")).toBeVisible();
  const stopped = await page.evaluate(() => (window as any).__lab.snapshot());
  expect(stopped.platforms).toBe(0);
  expect(stopped.bullets).toBe(0);
  expect(
    (await page.evaluate(() => (window as any).__lab.visuals()))
      .activeBulletImages,
  ).toBe(0);
  await page.waitForTimeout(150);
  expect(
    (await page.evaluate(() => (window as any).__lab.snapshot())).time,
  ).toBe(stopped.time);
});
test("actual P16 and P17 shots accept collision-timed parries and counters", async ({
  page,
}) => {
  await boot(page);
  const results = await page.evaluate(() => {
    const a = (window as any).__lab;
    a.manual(true);
    return ["P16", "P17"].map((id) => {
      a.start({ id, repeat: false, mode: "practice" });
      let attempt = -100;
      for (let i = 0; i < 2000 && a.snapshot().status === "running"; i++) {
        const s = a.snapshot(),
          p = s.player,
          parry =
            i - attempt > 50 &&
            s.projectileStates.some(
              (b: any) =>
                b.kind === "special" &&
                Math.hypot(b.x - p.x, b.y - p.y) / b.speed < 0.105,
            );
        if (parry) attempt = i;
        a.step(1, { parry });
      }
      return a.snapshot();
    });
  });
  expect(results[0].parries).toBe(2);
  expect(results[1].parries).toBe(3);
  for (const s of results) {
    expect(s.status).toBe("success");
    expect(s.stats.parryAttempts).toBe(s.parries);
  }
  writeFileSync(
    "artifacts/pattern-lab/parries.json",
    JSON.stringify(
      results.map((s) => ({
        id: s.settings.id,
        parries: s.parries,
        attempts: s.stats.parryAttempts,
        time: s.time,
      })),
      null,
      2,
    ),
  );
});
test("all eighteen challenge survival witnesses replay in Chromium without immunity or parry", async ({
  page,
}) => {
  test.setTimeout(45000);
  await boot(page);
  const witnesses = JSON.parse(
    readFileSync("tests/fixtures/survival-replays.json", "utf8"),
  );
  const results = await page.evaluate((witnesses) => {
    const a = (window as any).__lab;
    a.manual(true);
    return witnesses.map((r: any) => {
      a.start({
        id: r.id,
        mode: "challenge",
        repeat: false,
        difficulty: "normal",
        durationScale: 1,
        demo: "single",
      });
      a.position(r.start);
      for (const action of r.actions) a.step(12, action.input);
      const s = a.snapshot();
      return {
        id: r.id,
        status: s.status,
        god: s.god,
        hp: s.player.hp,
        parries: s.parries,
        time: s.time,
      };
    });
  }, witnesses);
  for (let i = 0; i < results.length; i++) {
    expect(results[i].status, results[i].id).toBe("success");
    expect(results[i].god).toBe(false);
    expect(results[i].parries).toBe(0);
    expect(results[i].hp).toBe(witnesses[i].hp);
    expect(results[i].time).toBeCloseTo(witnesses[i].time, 6);
  }
  await page.screenshot({ path: "artifacts/pattern-lab/challenge-clear.png" });
  writeFileSync(
    "artifacts/pattern-lab/browser-survival.json",
    JSON.stringify(results, null, 2),
  );
});
test("real-time practice repeats, sequence and composite demos complete independently", async ({
  page,
}) => {
  test.setTimeout(25000);
  await boot(page);
  await page.evaluate(() =>
    (window as any).__lab.start({
      id: "P02",
      durationScale: 0.75,
      repeat: true,
    }),
  );
  await page.waitForFunction(
    () => (window as any).__lab.snapshot().status === "success",
    {},
    { timeout: 10000 },
  );
  await page.waitForFunction(
    () => (window as any).__lab.snapshot().status === "running",
  );
  const next = await page.evaluate(() => (window as any).__lab.snapshot());
  expect(next.time).toBeLessThan(1);
  expect(next.settings.seed).toBe(9874);
  const results = await page.evaluate(() => {
    const a = (window as any).__lab;
    a.manual(true);
    a.start({ demo: "sequence", durationScale: 1, repeat: false });
    a.step(1200);
    const middle = a.snapshot();
    a.step(6000);
    const sequence = a.snapshot();
    a.start({ demo: "composite", repeat: false });
    a.step(530);
    return { middle, sequence, composite: a.snapshot() };
  });
  expect(results.middle.sequenceIndex).toBe(1);
  expect(results.sequence.status).toBe("success");
  expect(results.sequence.sequenceIndex).toBe(2);
  expect(results.composite.patterns.map((p: any) => p.id)).toEqual([
    "P01",
    "P03",
  ]);
  await page.screenshot({ path: "artifacts/pattern-lab/composite.png" });
  const done = await page.evaluate(() => (window as any).__lab.step(3000));
  expect(done.status).toBe("success");
  expect(done.bullets).toBe(0);
  expect(done.hazardObjects).toHaveLength(0);
});
test("each pattern survives ten browser restarts; resources remain bounded and menus stop time", async ({
  page,
}) => {
  test.setTimeout(45000);
  await boot(page);
  const c = await page.context().newCDPSession(page);
  await c.send("Performance.enable");
  const metrics = async () => {
    await c.send("HeapProfiler.collectGarbage");
    const r = await c.send("Performance.getMetrics");
    return Object.fromEntries(r.metrics.map((x) => [x.name, x.value]));
  };
  await page.evaluate(() => {
    const a = (window as any).__lab;
    a.manual(true);
    for (let n = 1; n <= 18; n++) {
      a.start({ id: "P" + String(n).padStart(2, "0"), repeat: false });
      a.step(500);
    }
    a.gallery();
  });
  const before = await metrics();
  const results = await page.evaluate(() => {
    const a = (window as any).__lab;
    const errors = [];
    for (let n = 1; n <= 18; n++)
      for (let k = 0; k < 10; k++) {
        const id = "P" + String(n).padStart(2, "0");
        a.start({ id, repeat: false });
        a.step(500);
        a.gallery();
        const s = a.snapshot();
        if (
          s.bullets ||
          s.platforms ||
          s.hazardObjects.length ||
          a.visuals().activeBulletImages
        )
          errors.push(id + ":" + k);
      }
    return { errors, visuals: a.visuals() };
  });
  const after = await metrics();
  expect(results.errors).toEqual([]);
  expect(results.visuals.polish.objects).toEqual({
    effectImages: 48,
    ghosts: 4,
    charges: 4,
    ambient: 2,
  });
  expect(after.Nodes).toBeLessThanOrEqual(before.Nodes + 3);
  expect(after.JSEventListeners).toBe(before.JSEventListeners);
  expect(after.JSHeapUsedSize - before.JSHeapUsedSize).toBeLessThan(
    12 * 1024 * 1024,
  );
  writeFileSync(
    "artifacts/pattern-lab/memory.json",
    JSON.stringify(
      {
        warmupRuns: 18,
        restarts: 180,
        before,
        after,
        deltaBytes: after.JSHeapUsedSize - before.JSHeapUsedSize,
        objects: results.visuals.polish.objects,
      },
      null,
      2,
    ),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(120);
  await expect(page.locator(".lab-gallery")).toBeVisible();
  await page.screenshot({ path: "artifacts/pattern-lab/mobile-gallery.png" });
  await page.setViewportSize({ width: 960, height: 720 });
  await page.evaluate(() =>
    (window as any).__lab.start({ id: "P13", repeat: false }),
  );
  await page.evaluate(() => (window as any).__lab.step(500));
  const canvas = await page.locator("canvas").boundingBox(),
    ui = await page.locator("#lab-ui").boundingBox();
  expect(Math.abs(canvas!.width - ui!.width)).toBeLessThan(2);
  await page.screenshot({ path: "artifacts/pattern-lab/responsive.png" });
});
test("challenge defeat clears hazards and retry restores HP, while Canvas retains critical hazards with VFX off", async ({
  page,
}) => {
  await boot(page);
  await page.evaluate(() => {
    const a = (window as any).__lab;
    a.manual(true);
    a.start({ id: "P12", mode: "challenge", repeat: false });
    a.position({ hp: 1, x: 95 });
    a.step(1500);
  });
  await expect(page.locator("#lab-result h2")).toHaveText("TRY AGAIN");
  const dead = await page.evaluate(() => (window as any).__lab.snapshot());
  expect(dead.bullets).toBe(0);
  expect(dead.hazardObjects).toHaveLength(0);
  await page.locator("#lab-result [data-action=restart]").click();
  expect(
    (await page.evaluate(() => (window as any).__lab.snapshot())).player.hp,
  ).toBe(5);
  await page.goto("/?lab=1&renderer=canvas");
  await page.waitForFunction(() => !!(window as any).__lab);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const state = await page.evaluate(() => {
    const a = (window as any).__lab;
    a.manual(true);
    a.configureVfx({ enabled: false, intensity: 0 });
    a.start({ id: "P13", repeat: false });
    a.step(600);
    return { w: a.snapshot(), v: a.visuals() };
  });
  expect(state.v.polish.backend).toBe("canvas-atlas");
  expect(state.v.hazardsDrawn).toBeGreaterThan(0);
  expect(state.v.player.x).toBe(state.w.player.x);
  expect(state.v.player.y).toBe(state.w.player.y + 17);
  expect(errors).toEqual([]);
  await page.screenshot({ path: "artifacts/pattern-lab/canvas-vfx-off.png" });
  await page.locator(".lab-toolbar [data-action=home]").click();
  await expect(page.locator("#menu-battle")).toBeVisible();
});
