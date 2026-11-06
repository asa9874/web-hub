import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const dir = `artifacts/spell-rebuild/round-${process.env.SPELL_ROUND || 2}`;
async function lab(page: any) {
  await page.goto("/?lab=1");
  await page.waitForFunction(() => !!(window as any).__lab);
  await page.evaluate(() => {
    (window as any).__lab.manual(true);
    (window as any).__lab.configureVfx({
      quality: "medium",
      intensity: 0.8,
      adaptive: false,
    });
  });
}
test("18 replacement spells display their actual new fields and missiles, then drain cleanly", async ({
  page,
}) => {
  test.setTimeout(45000);
  mkdirSync(dir, { recursive: true });
  const errors: string[] = [];
  page.on("console", (m) => {
    if (/Texture key.*not found/.test(m.text())) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await lab(page);
  await page.screenshot({ path: `${dir}/gallery.png` });
  const records = [];
  for (let n = 1; n <= 18; n++) {
    const id = "P" + String(n).padStart(2, "0");
    const s = await page.evaluate((id) => {
      const a = (window as any).__lab;
      a.start({ id, mode: "practice", repeat: false });
      for (let i = 0; i < 1500; i++) {
        a.step(1);
        const s = a.snapshot();
        if (s.hazardObjects.some((h: any) => h.danger) || s.enemies > 0)
          return s;
      }
      return a.snapshot();
    }, id);
    expect(s.status, id).toBe("running");
    expect(s.attackSystem).toBe("pixelfx-spells-v2");
    expect(
      s.enemies + s.hazardObjects.filter((h: any) => h.danger).length,
      id,
    ).toBeGreaterThan(0);
    await page.screenshot({ path: `${dir}/${id}.png` });
    const v = await page.evaluate(() => (window as any).__lab.visuals());
    expect(v.assets.every((a: any) => a.loaded)).toBe(true);
    expect(v.polish.missingChargeTextures).toBe(0);
    const end = await page.evaluate(() => (window as any).__lab.step(2600));
    expect(end.status, id).toBe("success");
    expect(end.hazardObjects).toHaveLength(0);
    expect(end.bullets).toBe(0);
    records.push({ id, s, v });
  }
  expect(errors).toEqual([]);
  writeFileSync(
    `${dir}/spells.json`,
    JSON.stringify({ records, errors }, null, 2),
  );
});
test("locked Sunlance produces a real contact parry and new effect; early input and dash stay distinct", async ({
  page,
}) => {
  await lab(page);
  const result = await page.evaluate(() => {
    const a = (window as any).__lab;
    a.start({ id: "P16", mode: "challenge", repeat: false });
    for (let i = 0; i < 900; i++) {
      const s = a.snapshot(),
        b = s.projectileStates.find((b: any) => b.kind === "special");
      if (
        b &&
        Math.hypot(b.x - s.player.x, b.y - s.player.y) / b.speed < 0.085
      ) {
        a.step(1, { parry: true });
        a.step(14);
        return { s: a.snapshot(), v: a.visuals() };
      }
      a.step(1);
    }
    return { s: a.snapshot(), v: a.visuals() };
  });
  expect(result.s.parries).toBe(1);
  expect(result.s.player.hp).toBe(5);
  expect(
    result.v.polish.instances.some((i: any) => i.key === "sun-parry"),
  ).toBe(true);
  await page.screenshot({ path: `${dir}/parry.png` });
  await page.goto("/?battle=1");
  await page.waitForFunction(() => !!(window as any).__battle);
  const checks = await page.evaluate(() => {
    const a = (window as any).__battle;
    a.manual(true);
    a.scenario("special");
    a.step(30);
    const failed = a.snapshot();
    a.scenario("special");
    a.step(30, { dash: true, move: 1 });
    const dash = a.snapshot();
    a.scenario("ordinary");
    a.step(30, { parry: true });
    return { failed, dash, ordinary: a.snapshot() };
  });
  expect(checks.failed.player.hp).toBe(4);
  expect(checks.failed.parries).toBe(0);
  expect(checks.dash.player.hp).toBe(5);
  expect(checks.dash.parries).toBe(0);
  expect(checks.ordinary.player.hp).toBe(4);
  expect(checks.ordinary.parries).toBe(0);
  writeFileSync(
    `${dir}/contact.json`,
    JSON.stringify({ result, checks }, null, 2),
  );
});
test("Canvas and VFX OFF preserve new active fields through resizing and full scene reentry", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (/Texture key.*not found/.test(m.text())) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?lab=1&renderer=canvas");
  await page.waitForFunction(() => !!(window as any).__lab);
  const before = await page.evaluate(() => {
    const a = (window as any).__lab;
    a.manual(true);
    a.configureVfx({ enabled: false, intensity: 0 });
    a.start({ id: "P07", repeat: false });
    a.step(245);
    return { s: a.snapshot(), v: a.visuals() };
  });
  expect(before.v.danger.activeGeometry).toBeGreaterThan(0);
  expect(before.v.danger.fieldImages).toBe(0);
  expect(before.v.polish.backend).toBe("canvas-atlas");
  await page.setViewportSize({ width: 720, height: 600 });
  await page.waitForTimeout(120);
  const after = await page.evaluate(() => (window as any).__lab.snapshot());
  expect(after.player).toEqual(before.s.player);
  expect(after.hazardObjects).toEqual(before.s.hazardObjects);
  await page.screenshot({ path: `${dir}/canvas-off.png` });
  await page.locator(".lab-toolbar [data-action=home]").click();
  await page.locator("#menu-battle").click();
  await page.waitForFunction(() => !!(window as any).__battle);
  await page.keyboard.press("Escape");
  await page.locator("#battle-home").click();
  await page.locator("#menu-lab").click();
  await page.waitForFunction(() => !!(window as any).__lab);
  const v = await page.evaluate(() => (window as any).__lab.visuals());
  expect(v.danger.fieldImagePool).toBe(128);
  expect(errors).toEqual([]);
});
test("quarter-speed keyboard edges wait for a simulation tick instead of disappearing", async ({
  page,
}) => {
  await page.goto("/?lab=1");
  await page.waitForFunction(() => !!(window as any).__lab);
  await page.evaluate(() => {
    const a = (window as any).__lab;
    a.start({ id: "P16", repeat: false, mode: "practice" });
    a.speed(0.25);
  });
  await page.keyboard.press("KeyX", { delay: 10 });
  await expect
    .poll(
      async () =>
        (await page.evaluate(() => (window as any).__lab.snapshot())).stats
          .parryAttempts,
    )
    .toBe(1);
});
