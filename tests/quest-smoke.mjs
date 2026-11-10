import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const port = 5201;
const output = 'test-results/quest-floor';
const server = await createServer({ server: { host: '127.0.0.1', port, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
try {
  await fs.mkdir(output, { recursive: true });
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  await page.goto(`http://127.0.0.1:${port}/?map=plain`);
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready && document.getElementById('loading').hidden);
  const tracker = page.getByRole('complementary', { name: '현재 목표' });
  const count = page.locator('#objective-count');
  const hint = page.locator('#objective-hint');
  const objective = page.locator('#objective-name');
  const state = () => page.evaluate(() => window.__seolwol.snapshot());
  const walkTo = async (x, direction, run = false) => {
    if (!run) await page.keyboard.down('Control');
    await page.keyboard.down(direction);
    await page.waitForFunction(({ x, direction }) => {
      const at = window.__seolwol.snapshot().x;
      return direction === 'a' ? at <= x : at >= x;
    }, { x, direction }, { timeout: 5000 });
    await page.keyboard.up(direction);
    if (!run) await page.keyboard.up('Control');
    await page.waitForFunction(() => window.__seolwol.snapshot().vx === 0);
  };
  const landed = y => page.waitForFunction(y => {
    const s = window.__seolwol.snapshot();
    return s.grounded && s.y === y;
  }, y, { timeout: 3500 });
  const completed = () => objective.evaluate(el => getComputedStyle(el).textDecorationLine === 'line-through');

  await page.screenshot({ path: `${output}/01-before.png` });
  await walkTo(1455, 'a', true);
  await landed(304);
  assert.equal(await tracker.isVisible(), false, 'passing below all three plates does not start the quest');
  await walkTo(1795, 'd', true);
  await walkTo(1820, 'd');
  await page.keyboard.down('w');
  await landed(244);
  await page.keyboard.up('w');
  assert.equal(await tracker.isVisible(), false, 'the access step is a separate floor');
  const stepTime = (await state()).worldTime;
  await page.waitForFunction(time => window.__seolwol.snapshot().worldTime > time + 0.05, stepTime);

  await page.keyboard.down('Control');
  await page.keyboard.down('w');
  await page.keyboard.down('a');
  await landed(184);
  await page.keyboard.up('w');
  await page.waitForFunction(() => window.__seolwol.snapshot().x <= 1740);
  await page.keyboard.up('a');
  await page.keyboard.up('Control');
  assert.equal(await tracker.isVisible(), true);
  assert.equal(await count.textContent(), '0/1');
  assert.equal(await completed(), false);
  await page.waitForFunction(() => window.__seolwol.snapshot().cameraY < -100);
  await page.screenshot({ path: `${output}/02-accepted.png` });

  await walkTo(1644, 'a');
  await page.keyboard.press('Escape');
  const pausedAt = (await state()).x;
  await page.keyboard.down('a');
  await page.waitForTimeout(450);
  await page.keyboard.up('a');
  assert.equal((await state()).x, pausedAt);
  assert.equal(await count.textContent(), '0/1');
  await page.keyboard.press('Escape');
  await walkTo(1610, 'a');
  assert.equal(await count.textContent(), '1/1');
  assert.equal(await hint.isVisible(), true);
  assert.equal(await completed(), false);
  await page.screenshot({ path: `${output}/03-condition.png` });

  await walkTo(1480, 'a');
  assert.equal(await count.textContent(), '1/1');
  assert.equal(await hint.isVisible(), false);
  assert.equal(await completed(), true);
  assert.equal(await objective.evaluate(el => getComputedStyle(el).color), 'rgb(245, 220, 115)');
  await page.screenshot({ path: `${output}/04-complete.png` });

  await page.keyboard.down('d');
  await page.waitForFunction(() => {
    const s = window.__seolwol.snapshot();
    return s.mapId === 'village' && s.ready && !s.traveling;
  });
  await page.keyboard.up('d');
  assert.equal(await completed(), true, 'in-game map travel keeps session quest progress');
  await page.keyboard.down('a');
  await page.waitForFunction(() => {
    const s = window.__seolwol.snapshot();
    return s.mapId === 'plain' && s.ready && !s.traveling;
  });
  await page.keyboard.up('a');
  assert.equal(await completed(), true);
  await page.keyboard.press('r');
  assert.equal(await tracker.isVisible(), false);
  assert.equal((await state()).y, 304);
  assert.deepEqual(errors, []);
  console.log('Quest floor: real jumps, ordered steps, pause, map travel and reset verified.');
} finally {
  await browser?.close();
  await server.close();
}
