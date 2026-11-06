import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5181, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
const errors = [];
await fs.mkdir('test-results', { recursive: true });
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:5181/?map=village', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  const snapshot = () => page.evaluate(() => window.__seolwol.snapshot());
  await page.waitForTimeout(200);
  const start = await snapshot();
  assert.equal(start.lighting.enabled, true);
  assert.ok(start.lighting.heroShadow.direction > .1, 'shadow points away from the key lantern on the left');
  const on = await page.locator('#game canvas').screenshot({ path: 'test-results/lighting-on.png' });
  await page.evaluate(() => window.__seolwol.setLighting(false));
  await page.waitForTimeout(100);
  const off = await page.locator('#game canvas').screenshot({ path: 'test-results/lighting-off.png' });
  const difference = await page.evaluate(async ({ on, off }) => {
    const read = async data => {
      const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 360;
      const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.drawImage(image, 0, 0, 640, 360);
      return ctx.getImageData(0, 0, 640, 360).data;
    };
    const a = await read(on), b = await read(off);
    let changed = 0, darkened = 0;
    for (let y = 90; y < 330; y++) for (let x = 10; x < 630; x++) {
      const p = (y * 640 + x) * 4;
      const delta = b[p] + b[p+1] + b[p+2] - a[p] - a[p+1] - a[p+2];
      if (Math.abs(delta) > 8) changed++;
      if (delta > 8) darkened++;
    }
    return { changed, darkened };
  }, { on: on.toString('base64'), off: off.toString('base64') });
  assert.ok(difference.changed > 25_000, 'lighting visibly changes the actual game canvas');
  assert.ok(difference.darkened > 20_000, 'cool ambient shadows affect the scenery');
  await page.evaluate(() => window.__seolwol.setLighting(true));
  // Cross the same key lamp: its cast shadow must turn to the opposite side without moving the sole.
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 260);
  await page.keyboard.up('ArrowRight'); await page.waitForTimeout(180);
  const otherSide = await snapshot();
  assert.ok(otherSide.lighting.heroShadow.direction < -.1);
  assert.equal(otherSide.lighting.heroShadow.groundY, 304);
  const groundAlpha = otherSide.lighting.heroShadow.alpha;
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.__seolwol.snapshot().lighting.heroShadow.elevation > 60);
  const airborne = await snapshot();
  assert.equal(airborne.lighting.heroShadow.groundY, 304);
  assert.ok(airborne.lighting.heroShadow.alpha < groundAlpha * .65, 'airborne shadow fades while staying on the floor');
  await page.screenshot({ path: 'test-results/lighting-jump.png' });
  await page.keyboard.up('ArrowUp');
  await page.waitForFunction(() => window.__seolwol.snapshot().grounded);
  const landed = await snapshot();
  assert.equal(landed.lighting.heroShadow.elevation, 0);
  assert.ok(landed.residentFeet.every(item => item.feetY === item.groundY));
  const costs = await page.evaluate(async () => {
    const values = [];
    for (let i = 0; i < 80; i++) {
      await new Promise(requestAnimationFrame); values.push(window.__seolwol.snapshot().lighting.renderMs);
    }
    return values.sort((a,b) => a-b);
  });
  await page.getByRole('button', { name: '설정집', exact: true }).click();
  const paused = await snapshot(); await page.waitForTimeout(150);
  assert.equal((await snapshot()).lighting.heroShadow.direction, paused.lighting.heroShadow.direction);
  await page.keyboard.press('Escape');
  assert.deepEqual(errors, []);
  const result = { difference, ground: start.lighting.heroShadow, opposite: otherSide.lighting.heroShadow,
    airborne: airborne.lighting.heroShadow, renderMs: { median: costs[40], p95: costs[76] }, errors };
  await fs.writeFile('test-results/lighting.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally { await browser?.close(); await server.close(); }
