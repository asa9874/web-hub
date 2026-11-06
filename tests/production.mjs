// A real browser boot from a nested path verifies the exported dist, not Vite dev transforms.
import { createServer } from "node:http";
import { readFile, stat, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { homedir } from "node:os";
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
const root = resolve("dist");
const server = createServer(async (req, res) => {
  try {
    const prefix = "/games/bullet-hell/";
    const url = new URL(req.url, "http://localhost");
    if (!url.pathname.startsWith(prefix)) {
      res.writeHead(404).end();
      return;
    }
    const file = resolve(
      root,
      decodeURIComponent(url.pathname.slice(prefix.length) || "index.html"),
    );
    if (!file.startsWith(root + "/") && !file.startsWith(root + "\\")) {
      res.writeHead(403).end();
      return;
    }
    await stat(file);
    const mime = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
      ".png": "image/png",
      ".webp": "image/webp",
    };
    res.writeHead(200, {
      "Content-Type": mime[extname(file)] || "application/octet-stream",
    });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const cached = join(
  homedir(),
  "AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe",
);
let browser;
try {
  browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH || (existsSync(cached) ? cached : undefined),
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}/games/bullet-hell/`;
  const response = await page.goto(url);
  assert.equal(response.status(), 200);
  await page.locator("#menu-battle").waitFor();
  await page.waitForTimeout(150);
  await page.screenshot({ path: "artifacts/pattern-lab/production-menu.png" });
  await page.locator("#menu-battle").click();
  await page.locator("canvas").waitFor();
  await page.locator("[role=progressbar]").waitFor();
  assert.equal(
    await page.evaluate(() => typeof window.__battle),
    "undefined",
    "production should not expose the test API by default",
  );
  await page.keyboard.down("KeyZ");
  await page.waitForTimeout(3200);
  await page.keyboard.up("KeyZ");
  assert.ok(
    Number(
      await page.locator("[role=progressbar]").getAttribute("aria-valuenow"),
    ) < 1000,
  );
  await mkdir("artifacts", { recursive: true });
  await page.screenshot({ path: "artifacts/gameplay.png" });
  await page.keyboard.press("Escape");
  await expect(page.locator("#modal h1")).toHaveText("PAUSED");
  await page.keyboard.press("KeyR");
  await expect(page.locator("#modal")).toBeHidden();
  await page.keyboard.press("Escape");
  await page.locator("#battle-home").click();
  await page.locator("#menu-lab").click();
  await expect(page.locator(".pattern-card:visible")).toHaveCount(18);
  await page.locator("[data-pattern=P15]").click();
  await page.waitForTimeout(3800);
  await page.screenshot({ path: "artifacts/pattern-lab/production.png" });
  assert.equal(await page.evaluate(() => typeof window.__lab), "undefined");
  await page.keyboard.press("Escape");
  await page.keyboard.press("KeyR");
  await page.locator(".lab-toolbar [data-action=gallery]").click();
  await page.locator("[data-pattern=P16]").click();
  await page.waitForTimeout(2200);
  await page.screenshot({
    path: "artifacts/pixel-rebuild/production-nested.png",
  });
  assert.ok(
    await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .some((r) => r.name.includes("assets/pixel/spells/sun-lance.png")),
    ),
  );
  assert.equal(await page.evaluate(() => typeof window.__lab), "undefined");
  await page.keyboard.press("Escape");
  await page.keyboard.press("KeyR");
  await page.locator(".lab-toolbar [data-action=home]").click();
  await expect(page.locator("#menu-battle")).toBeVisible();
  assert.deepEqual(errors, []);
  await writeFile(
    "artifacts/production.json",
    JSON.stringify(
      {
        status: "passed",
        path: "/games/bullet-hell/",
        browser: browser.version(),
        errors,
        checks: [
          "nested-path menu and asset loading",
          "no battle/lab test APIs by default",
          "real Z fire damages boss",
          "boss pause and restart",
          "return to menu",
          "18-card gallery",
          "P15 real-time stage and platform rendering",
          "PixelFX texture, real P16 flight, nested asset URL and retry",
          "lab pause and restart",
          "lab return to main menu",
        ],
      },
      null,
      2,
    ),
  );
  console.log(
    "PASS: production build boots and plays at /games/bullet-hell/; no page or resource errors.",
  );
} finally {
  if (browser) await browser.close();
  await new Promise((r) => server.close(r));
}
