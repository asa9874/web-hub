import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const port = 5206;
const output = 'test-results/boss';
const server = await createServer({ server: { host: '127.0.0.1', port, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
try {
  await fs.mkdir(output, { recursive: true });
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const state = () => page.evaluate(() => window.__seolwol.snapshot());
  const talk = () => page.evaluate(() => window.__dialogue.snapshot());
  const press = key => page.keyboard.press(key);
  const load = async query => {
    await page.goto(`http://127.0.0.1:${port}/?${query}`);
    await page.waitForFunction(() => window.__seolwol?.snapshot().ready && document.getElementById('loading').hidden);
  };
  const walkTo = async (x, direction) => {
    await page.keyboard.down(direction);
    await page.waitForFunction(({ x, direction }) => {
      const at = window.__seolwol.snapshot().x;
      return direction === 'ArrowLeft' ? at <= x : at >= x;
    }, { x, direction }, { timeout: 5000 });
    await page.keyboard.up(direction);
  };
  const arrived = map => page.waitForFunction(map => {
    const state = window.__seolwol.snapshot();
    return state.mapId === map && !state.traveling;
  }, map);

  const panel = page.getByRole('dialog', { name: '달그늘 목인과 대화' });
  const bar = page.getByRole('progressbar', { name: '달그늘 목인' });
  await load('map=plain&dialogue=floating');
  await press('e');
  assert.equal((await state()).mapId, 'plain', 'the portal requires proximity');
  await walkTo(1860, 'ArrowRight');
  await page.screenshot({ path: `${output}/01-portal.png` });
  await press('e');
  await arrived('boss');
  await panel.waitFor();
  assert.equal((await talk()).mode, 'bottom');
  assert.equal(await bar.isVisible(), false);
  const startingX = (await state()).x;
  await press('ArrowRight');
  await press('2');
  assert.equal((await state()).x, startingX);
  assert.equal((await talk()).mode, 'bottom');
  await page.waitForFunction(() => window.__dialogue.snapshot().complete);
  await page.locator('.map-arrival').waitFor({ state: 'hidden' });
  assert.equal(await panel.locator('[data-participant="boss"] img').evaluate(img => img.naturalWidth), 36);
  await page.screenshot({ path: `${output}/02-dialogue.png` });
  for (const speaker of ['boss', 'seolwol', 'boss']) {
    assert.equal((await talk()).speaker, speaker);
    if (!(await talk()).complete) await press('Enter');
    await press('Enter');
  }
  await panel.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => {
    const fill = window.__seolwol.snapshot().boss.fill;
    return fill > 0 && fill < 0.9;
  });
  await press('Escape');
  const pausedFill = (await state()).boss.fill;
  assert.ok(pausedFill > 0 && pausedFill < 1);
  await page.waitForTimeout(180);
  assert.equal((await state()).boss.fill, pausedFill);
  await press('Escape');
  await page.waitForFunction(() => window.__seolwol.snapshot().boss.fill === 1);
  assert.equal(await bar.getAttribute('aria-valuenow'), '100');
  assert.equal(await page.evaluate(() => localStorage.getItem('seolwol-dialogue-mode')), 'floating');
  await page.screenshot({ path: `${output}/03-health.png` });
  await walkTo(69, 'ArrowLeft');
  await press('e');
  await arrived('plain');
  assert.equal(await bar.isVisible(), false);
  await walkTo(1860, 'ArrowRight');
  await press('e');
  await arrived('boss');
  await panel.waitFor();
  await press('Escape');
  await bar.waitFor();

  await page.setViewportSize({ width: 390, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load('map=boss&bossStart=trigger');
  assert.equal(await panel.isVisible(), false);
  assert.equal(await bar.isVisible(), false);
  await walkTo(251, 'ArrowRight');
  await page.keyboard.down('ArrowUp');
  await walkTo(313, 'ArrowRight');
  assert.equal((await state()).grounded, false);
  assert.equal(await bar.isVisible(), false);
  await page.keyboard.up('ArrowUp');
  await bar.waitFor();
  assert.equal((await state()).boss.fill, 1, 'reduced motion fills immediately after the ground trigger');
  const bounds = await bar.boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390);
  const identity = await page.locator('.identity').boundingBox();
  assert.ok(bounds.y >= identity.y + identity.height, 'boss and player health displays do not overlap');
  await page.screenshot({ path: `${output}/04-trigger-mobile.png` });
  await press('r');
  assert.equal(await bar.isVisible(), false);
  assert.deepEqual(errors, []);
  console.log('Boss portal round trip, automatic dialogue and skip, animated bar and pause, ground trigger, mobile reduced motion passed.');
} finally {
  await browser?.close();
  await server.close();
}
