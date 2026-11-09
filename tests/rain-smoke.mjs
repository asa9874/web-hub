import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const port = 5204;
const output = 'test-results/village-rain';
const origin = `http://127.0.0.1:${port}`;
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
  const state = () => page.evaluate(() => window.__seolwol.snapshot());
  const ready = () => page.waitForFunction(() => window.__seolwol?.snapshot().ready && document.getElementById('loading').hidden);
  await page.goto(`${origin}/?map=village`);
  await ready();
  assert.equal((await state()).rain, null);
  await page.keyboard.press('Escape');
  await page.getByLabel('맵 선택').selectOption('village-rain');
  await page.waitForURL(url => url.searchParams.get('weather') === 'rain');
  await ready();
  assert.equal(await page.locator('#map-title').textContent(), '비 오는 달맞이 마을');
  assert.equal(await page.locator('#map-select').inputValue(), 'village-rain');
  await page.waitForFunction(() => window.__seolwol.snapshot().rain.groundSplashes >= 4);
  const openRain = (await state()).rain;
  assert.ok(openRain.streaks > 55);
  await page.screenshot({ path: `${output}/street.png` });

  async function crossTo(id, key) {
    await page.keyboard.down('Shift');
    await page.keyboard.down(key);
    await page.waitForFunction(id => {
      const scene = window.__seolwol?.snapshot();
      return scene?.mapId === id && scene.ready && !scene.traveling;
    }, id);
    await page.keyboard.up(key);
    await page.keyboard.up('Shift');
  }
  await crossTo('plain', 'ArrowLeft');
  assert.equal((await state()).rain, null);
  await crossTo('village', 'ArrowRight');
  assert.ok((await state()).rain);
  assert.equal(await page.locator('#map-select').inputValue(), 'village-rain');

  async function runTo(x) {
    await page.keyboard.down('Shift');
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(x => window.__seolwol.snapshot().x >= x, x, { timeout: 36000 });
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('Shift');
    await page.waitForFunction(() => window.__seolwol.snapshot().vx === 0);
    await page.waitForTimeout(420);
    assert.equal((await state()).y, 304);
  }

  await runTo(1515);
  await page.screenshot({ path: `${output}/bridge.png` });
  await runTo(5319);
  await page.waitForFunction(() => {
    const { rain } = window.__seolwol.snapshot();
    return rain.roofSplashes > 1 && rain.groundSplashes > 1;
  }, null, { timeout: 5000 });
  const workshopRain = (await state()).rain;
  await page.screenshot({ path: `${output}/workshop.png` });
  assert.equal(await page.locator('#location-label').textContent(), '등롱 공방');
  await page.keyboard.press('Escape');
  const pausedAt = (await state()).rain.time;
  await page.waitForTimeout(250);
  assert.equal((await state()).rain.time, pausedAt);
  await page.getByLabel('맵 선택').selectOption('village');
  await page.waitForURL(url => url.searchParams.get('map') === 'village' && !url.searchParams.has('weather'));
  await ready();
  assert.equal((await state()).rain, null);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${origin}/?map=village&weather=rain`);
  await ready();
  const reduced = await state();
  assert.equal(reduced.rain.reducedMotion, true);
  assert.ok(reduced.rain.streaks < openRain.streaks * .7);
  assert.ok(Math.abs(reduced.rain.time - reduced.worldTime * .45) < .01);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ openRain, workshopRain, reduced: reduced.rain, pause: true, travel: true }, null, 2));
} finally {
  await browser?.close();
  await server.close();
}
