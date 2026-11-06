import { test, expect } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";

test("replays a complete normal battle in Chromium without immunity or parry", async ({
  page,
}) => {
  const witness = JSON.parse(
    readFileSync("tests/fixtures/normal-playthrough.json", "utf8"),
  );
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?battle=1");
  await page.waitForFunction(() => !!(window as any).__battle);
  await page.evaluate(() => {
    const a = (window as any).__battle;
    a.manual(true);
    a.restart({ seed: 9874 });
  });
  const phases = new Set<number>();
  for (const action of witness.replay) {
    const s = await page.evaluate(
      (action) => (window as any).__battle.step(8, action.input),
      action,
    );
    expect(s.god).toBe(false);
    expect(s.benchmark).toBe(false);
    phases.add(s.boss.phase);
  }
  const result = await page.evaluate(() => (window as any).__battle.snapshot());
  expect(result.mode).toBe("victory");
  expect(result.player.hp).toBe(witness.result.player.hp);
  expect(result.parries).toBe(0);
  expect(result.time).toBeCloseTo(witness.result.time, 6);
  expect([...phases]).toEqual([1, 2]);
  expect(errors).toEqual([]);
  await expect(page.locator("#modal h1")).toHaveText("VICTORY");
  await page.screenshot({ path: "artifacts/normal-victory.png" });
  writeFileSync(
    "artifacts/normal-browser-playthrough.json",
    JSON.stringify(
      {
        status: "passed",
        input: "deterministic ordinary-input replay",
        realTime: false,
        result,
        errors,
      },
      null,
      2,
    ),
  );
});

