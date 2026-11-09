import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const port = 5203;
const output = 'test-results/lantern-workshop';
await fs.mkdir(output, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto(`http://127.0.0.1:${port}/?map=village`);
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready && document.getElementById('loading').hidden);
  const state = () => page.evaluate(() => window.__seolwol.snapshot());
  assert.equal((await state()).lighting.workshopShadow, null);

  async function moveTo(x, run = false) {
    if (run) await page.keyboard.down('Shift');
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(x => window.__seolwol.snapshot().x >= x, x, { timeout: 32000 });
    await page.keyboard.up('ArrowRight');
    if (run) await page.keyboard.up('Shift');
    await page.waitForFunction(() => window.__seolwol.snapshot().vx === 0);
    await page.waitForTimeout(450);
    const snapshot = await state();
    assert.ok(snapshot.grounded && snapshot.y === 304, 'the porch has a continuous walking plane');
    return snapshot;
  }

  await moveTo(5191, true);
  await moveTo(5224);
  await page.screenshot({ path: `${output}/foreground-post.png` });
  assert.equal(await page.locator('#location-label').textContent(), '등롱 공방');

  const left = await moveTo(5321);
  assert.ok(left.lighting.workshopShadow.x < left.x, 'light on the right projects the shadow left');
  assert.ok(left.lighting.workshopShadow.alpha > .5);
  await page.screenshot({ path: `${output}/wall-shadow-left.png` });
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(y => {
    const shadow = window.__seolwol.snapshot().lighting.workshopShadow;
    return shadow?.y < y - 35;
  }, left.lighting.workshopShadow.y, { timeout: 3500 });
  await page.screenshot({ path: `${output}/wall-shadow-jump.png` });
  await page.keyboard.up('ArrowUp');
  await page.waitForFunction(() => window.__seolwol.snapshot().grounded);

  const right = await moveTo(5414);
  assert.ok(right.lighting.workshopShadow.x > right.x, 'the projection moves to the opposite side after crossing the lamp');
  await page.screenshot({ path: `${output}/wall-shadow-right.png` });
  await page.evaluate(() => window.__seolwol.setLighting(false));
  assert.equal((await state()).lighting.workshopShadow, null);
  await page.evaluate(() => window.__seolwol.setLighting(true));
  await page.waitForFunction(() => window.__seolwol.snapshot().lighting.workshopShadow !== null);

  const outside = await moveTo(5580, true);
  assert.equal(outside.lighting.workshopShadow, null);
  assert.deepEqual(errors, []);
  console.log('Workshop: both porch sides, ground continuity, wall projection, jump and lighting verified.');
} finally {
  await browser?.close();
  await server.close();
}
