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

  await page.goto('http://127.0.0.1:5181/?map=plain');
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready && document.getElementById('loading').hidden);
  const baseline = await snapshot();
  assert.deepEqual(baseline.lightTest.feet, [255, 255, 255], 'baseline keeps the original brightness');
  assert.equal(baseline.lightTest.surface, null, 'baseline adds no directional shading');
  const walkLeft = async (x, sprint = false) => {
    if (sprint) await page.keyboard.down('Shift');
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(limit => window.__seolwol.snapshot().x < limit, x);
    await page.keyboard.up('ArrowLeft');
    if (sprint) await page.keyboard.up('Shift');
    await page.waitForTimeout(430);
    return snapshot();
  };
  const shade = await walkLeft(650, true);
  assert.ok(shade.lightTest.head[0] < 100, 'the whole actor is in cool ambient shade outside the beam');
  const split = await walkLeft(535);
  assert.ok(split.lightTest.head[0] > 180 && split.lightTest.feet[0] < 140,
    'the stone blocks the lower beam while the upper beam still reaches the player');
  await page.screenshot({ path: 'test-results/lighting-test-occlusion.png' });
  const lampRight = await walkLeft(485);
  assert.ok(lampRight.lightTest.shadow.direction > 0.08, 'the lamp projects the current pose to its right');
  assert.equal(lampRight.facing, -1);
  assert.ok(lampRight.lightTest.surface.directionX < -0.25 && lampRight.lightTest.surface.directionY < 0,
    'above-left light shades the current pose');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__seolwol.snapshot().facing === 1);
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(200);
  const turned = await snapshot();
  assert.ok(Math.abs(turned.x - lampRight.x) < 10, 'the player turns on the same side of the lamp');
  assert.ok(turned.lightTest.surface.directionX < -0.25 && turned.lightTest.surface.directionY < 0,
    'mirroring the sprite keeps its lit side in world orientation');
  await page.screenshot({ path: 'test-results/lighting-test-directional.png' });
  const amber = await walkLeft(455);
  assert.ok(amber.lightTest.beam > 0.95 && amber.lightTest.head[0] > 225);
  await page.screenshot({ path: 'test-results/lighting-test-prop-shadows.png' });
  const canvas = page.locator('#game canvas');
  const amberOn = await canvas.screenshot();
  await page.evaluate(() => window.__seolwol.setLighting(false));
  assert.equal((await snapshot()).lightTest.enabled, false);
  assert.equal((await snapshot()).lightTest.surface, null);
  const amberOff = await canvas.screenshot();
  await page.evaluate(() => window.__seolwol.setLighting(true));
  const props = await page.evaluate(async ({ on, off, cameraX }) => {
    const sample = async encoded => {
      const img = new Image();
      img.src = `data:image/png;base64,${encoded}`;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 640; canvas.height = 360;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, 640, 360);
      const red = (x, y) => ctx.getImageData(x - Math.floor(cameraX), y, 1, 1).data[0];
      return {
        crates: [red(403, 284), red(634, 284)],
        crateFloor: [red(391, 309), red(424, 309)],
        stoneFloor: [red(525, 309), red(552, 309)],
        belowFloor: [red(525, 327), red(552, 327)],
      };
    };
    return { on: await sample(on), off: await sample(off) };
  }, { on: amberOn.toString('base64'), off: amberOff.toString('base64'), cameraX: amber.cameraX });
  assert.ok(props.on.crates[0] >= props.off.crates[0] * 0.85, 'the cone illuminates the crate under it');
  assert.ok(props.on.crates[1] < props.off.crates[1] * 0.6, 'the same crate in shadow is rendered darker');
  assert.ok(props.on.crateFloor[0] < props.on.crateFloor[1] * 0.88, 'the crate casts away from the lamp');
  assert.ok(props.on.stoneFloor[0] < props.on.stoneFloor[1] * 0.82, 'the tablet has a dark grounded shadow');
  assert.ok(Math.abs(props.on.belowFloor[0] - props.on.belowFloor[1]) < 5, 'the tablet shadow fades at the surface');
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.__seolwol.snapshot().y < 245);
  const coneJump = await snapshot();
  assert.ok(coneJump.lightTest.shadow.alpha < amber.lightTest.shadow.alpha * 0.65,
    'jumping through the cone fades the grounded projection');
  await page.keyboard.up('ArrowUp');
  await page.waitForFunction(() => window.__seolwol.snapshot().grounded);
  const lampLeft = await walkLeft(420);
  assert.ok(lampLeft.lightTest.shadow.direction < -0.1, 'the projection changes direction across the lamp');
  assert.ok(lampLeft.lightTest.surface.directionX > 0.35, 'the opposite side of the lamp lights the right of the sprite');
  const jade = await walkLeft(174, true);
  assert.ok(jade.lightTest.feet[1] > jade.lightTest.feet[0] + 35, 'the low lantern casts jade-colored light');
  await page.screenshot({ path: 'test-results/lighting-test-jade.png' });

  assert.deepEqual(errors, []);
  const result = { difference, ground: start.lighting.heroShadow, opposite: otherSide.lighting.heroShadow,
    airborne: airborne.lighting.heroShadow, renderMs: { median: costs[40], p95: costs[76] },
    lightTest: { shade: shade.lightTest, split: split.lightTest, amber: amber.lightTest, jade: jade.lightTest, props }, errors };
  await fs.writeFile('test-results/lighting.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally { await browser?.close(); await server.close(); }
