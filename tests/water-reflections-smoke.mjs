import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const port = 5202;
const output = 'test-results/water-reflections';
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
  await page.goto(`http://127.0.0.1:${port}/?map=village`);
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready && document.getElementById('loading').hidden);
  const state = () => page.evaluate(() => window.__seolwol.snapshot());
  const reflections = enabled => page.evaluate(enabled => window.__seolwol.setWaterReflections(enabled), enabled);
  const runTo = async x => {
    await page.keyboard.down('Shift');
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(x => window.__seolwol.snapshot().x >= x, x, { timeout: 20000 });
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('Shift');
    await page.waitForFunction(() => window.__seolwol.snapshot().vx === 0);
    await page.waitForTimeout(450);
  };
  const compare = async (withReflections, withoutReflections, water, bank) => page.evaluate(async ({ a, b, water, bank }) => {
    const decode = async encoded => {
      const image = new Image();
      image.src = `data:image/png;base64,${encoded}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      return ctx;
    };
    const [first, second] = await Promise.all([decode(a), decode(b)]);
    const changes = area => {
      const pixelsA = first.getImageData(...area).data;
      const pixelsB = second.getImageData(...area).data;
      let count = 0;
      for (let index = 0; index < pixelsA.length; index += 4) {
        if (Math.abs(pixelsA[index] - pixelsB[index]) + Math.abs(pixelsA[index + 1] - pixelsB[index + 1])
          + Math.abs(pixelsA[index + 2] - pixelsB[index + 2]) > 22) count++;
      }
      return count;
    };
    return { water: changes(water), bank: changes(bank) };
  }, { a: withReflections.toString('base64'), b: withoutReflections.toString('base64'), water, bank });

  await runTo(1515);
  // Freeze the camera and animated scenery for a pixel-exact A/B comparison.
  await page.addStyleTag({ content: '#pause-overlay { display: none !important; }' });
  await page.keyboard.press('Escape');
  const bridge = await state();
  assert.equal(bridge.y, 304);
  assert.equal(bridge.grounded, true);
  const first = await page.screenshot({ path: `${output}/bridge.png` });
  await reflections(false);
  await page.waitForTimeout(90);
  const plain = await page.screenshot({ path: `${output}/bridge-without-reflections.png` });
  const screen = (x, y) => [Math.round((x - bridge.cameraX) * 2), Math.round((y - bridge.cameraY) * 2)];
  const changes = await compare(first, plain, [...screen(1470, 340), 270, 78], [...screen(1745, 333), 100, 50]);
  assert.ok(changes.water > 1100, `visible reflection pixels: ${changes.water}`);
  assert.equal(changes.bank, 0, 'reflections stay inside the canal');

  await reflections(true);
  await page.keyboard.press('Escape');
  await page.waitForFunction(time => window.__seolwol.snapshot().worldTime > time + .05, bridge.worldTime);
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.__seolwol.snapshot().y < 278, null, { timeout: 3500 });
  await page.screenshot({ path: `${output}/jump.png` });
  await page.keyboard.up('ArrowUp');
  await page.waitForFunction(() => window.__seolwol.snapshot().grounded);
  assert.equal((await state()).y, 304);

  await page.keyboard.press('Escape');
  const paused = await state();
  await page.waitForTimeout(300);
  assert.equal((await state()).worldTime, paused.worldTime, 'pause freezes the ripple clock');
  await page.keyboard.press('Escape');
  await runTo(3275);
  await page.screenshot({ path: `${output}/second-bridge.png` });
  assert.equal((await state()).y, 304);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ bridgeReflection: changes, jumpedAndLanded: true, secondBridge: true, pauseClock: true }, null, 2));
} finally {
  await browser?.close();
  await server.close();
}
