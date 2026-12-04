import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import fs from 'node:fs/promises';

const server = await createServer({ server: { host: '127.0.0.1', port: 5211, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
try {
  await fs.mkdir('test-results', { recursive: true });
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  await page.goto('http://127.0.0.1:5211/?map=boss');
  await page.waitForFunction(() => window.__seolwol?.snapshot().dialogueActive);
  const state = () => page.evaluate(() => window.__seolwol.snapshot());
  assert.equal((await state()).foxFire.fires.length, 0);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__seolwol.snapshot().foxFire.charge > 0.2);
  await page.waitForFunction(() => window.__seolwol.snapshot().foxFire.fires.length === 10);
  await page.waitForFunction(() => window.__seolwol.snapshot().foxFire.fires[0].age > 0.22);
  const early = await state();
  const left = early.foxFire.fires[0];
  const far = early.foxFire.fires.at(-1);
  assert.ok(far.x - left.x > 35);
  const canvas = await page.locator('#game canvas').boundingBox();
  const { cameraView: view } = early;
  const aimX = left.x + Math.cos(left.heading) * 22;
  const aimY = left.y + Math.sin(left.heading) * 22;
  await page.mouse.click(canvas.x + (aimX - view.x) / view.width * canvas.width,
    canvas.y + (aimY - view.y) / view.height * canvas.height, { button: 'right' });
  const pop = await page.waitForFunction(id => {
    const s = window.__seolwol.snapshot();
    return s.foxFire.fires.length === 9 && !s.foxFire.fires.some(fire => fire.id === id)
      && s.shurikenImpacts.some(effect => effect.kind === 'foxFire');
  }, left.id, { timeout: 2500 });
  assert.ok(pop);
  await page.screenshot({ path: 'test-results/kohaku-fox-fire-pop.png' });
  await page.waitForFunction(({ id, heading }) => {
    const fire = window.__seolwol.snapshot().foxFire.fires.find(fire => fire.id === id);
    return fire && Math.abs(fire.heading - heading) > 0.25;
  }, far);
  await page.screenshot({ path: 'test-results/kohaku-fox-fire-homing.png' });
  await page.keyboard.press('Escape');
  const paused = (await state()).foxFire;
  await page.waitForTimeout(220);
  assert.deepEqual((await state()).foxFire, paused);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__seolwol.snapshot().playerHp < 100);
  await page.keyboard.press('r');
  assert.equal((await state()).foxFire.fires.length, 0);
  assert.equal((await state()).playerHp, 100);
  assert.deepEqual(errors, []);
  console.log('Ten flames, fan spread, homing, actual shuriken extinguish, player damage, pause and reset passed.');
} finally {
  await browser?.close();
  await server.close();
}
