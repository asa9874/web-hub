import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const port = 5205;
const output = 'test-results/wall-slide';
const pose = JSON.parse(await fs.readFile(new URL('../assets/characters/seolwol-wall-slide-v3/wall-slide-right.json', import.meta.url), 'utf-8'));
await fs.mkdir(output, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  await page.goto(`http://127.0.0.1:${port}/?map=plain`);
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready && document.getElementById('loading').hidden);
  const state = () => page.evaluate(() => window.__seolwol.snapshot());
  const key = page.keyboard;
  const stopped = () => page.waitForFunction(() => window.__seolwol.snapshot().vx === 0);
  await key.down('Shift');
  await key.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 957, null, { timeout: 12000 });
  await key.up('ArrowLeft');
  await key.up('Shift');
  await stopped();
  assert.equal((await state()).y, 304);
  assert.equal((await state()).wallSlide, null);

  async function grab(side = 1) {
    const toward = side === 1 ? 'ArrowRight' : 'ArrowLeft';
    await key.down('ArrowUp');
    await key.down(toward);
    await page.waitForFunction(side => {
      const snapshot = window.__seolwol.snapshot();
      return snapshot.wallSlide?.side === side && snapshot.renderTexture === 'wallSlide';
    }, side, { timeout: 4500 });
    await key.up(toward);
    await key.up('ArrowUp');
    const snapshot = await state();
    const surface = snapshot.wallSlide.surface;
    const face = side === 1 ? surface.x : surface.x + surface.width;
    assert.equal(snapshot.x, face - side * 10);
    assert.equal(snapshot.facing, side);
    assert.equal(snapshot.grounded, false);
    assert.equal(snapshot.frame, 0);
    assert.equal(snapshot.renderFacing, -side, 'Seolwol looks away from the wall');
    assert.equal(snapshot.renderX + snapshot.renderFacing * (pose.contact.x - pose.anchor.x), face, 'the palm stays on the wall face');
    return snapshot;
  }

  const attached = await grab();
  await page.waitForFunction(y => {
    const snapshot = window.__seolwol.snapshot();
    return snapshot.wallSlide && snapshot.wallDust >= 3 && snapshot.y > y + 4 && snapshot.vy > 20;
  }, attached.y, { timeout: 3500 });
  const sliding = await state();
  assert.equal(sliding.x, attached.x);
  assert.ok(sliding.vy <= 24);
  assert.equal(sliding.renderTexture, 'wallSlide');
  await page.screenshot({ path: `${output}/sliding-wall-on-right.png` });

  await key.press('Escape');
  const paused = await state();
  await page.waitForTimeout(240);
  assert.equal((await state()).y, paused.y);
  assert.equal((await state()).wallDust, paused.wallDust);
  await key.press('Escape');
  await page.waitForFunction(() => window.__seolwol.snapshot().grounded, null, { timeout: 4000 });
  assert.equal((await state()).wallSlide, null);
  assert.equal((await state()).y, 304);

  await key.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 945);
  await key.up('ArrowLeft');
  await stopped();
  await grab();
  await key.down('ArrowLeft');
  await page.waitForFunction(() => !window.__seolwol.snapshot().wallSlide && window.__seolwol.snapshot().x < 980);
  await key.up('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().grounded);
  await key.down('ArrowRight');
  await page.waitForFunction(() => window.__seolwol.snapshot().x >= 1086);
  await key.up('ArrowRight');
  await stopped();
  await grab(-1);
  await page.screenshot({ path: `${output}/sliding-wall-on-left.png` });
  await key.press('r');
  assert.equal((await state()).wallSlide, null);
  assert.equal((await state()).wallDust, 0);
  assert.deepEqual(errors, []);
  console.log('Wall slide: looking away and palm alignment in both directions, slow fall, dust and release verified.');
} finally {
  await browser?.close();
  await server.close();
}
