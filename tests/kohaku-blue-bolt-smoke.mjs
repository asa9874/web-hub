import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const port = 5212;
const server = await createServer({ server: { host: '127.0.0.1', port, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
try {
  await fs.mkdir('test-results', { recursive: true });
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  await page.goto('http://127.0.0.1:' + port + '/?map=boss');
  await page.waitForFunction(() => window.__seolwol?.snapshot().dialogueActive);
  await page.keyboard.press('Escape');
  const state = () => page.evaluate(() => window.__seolwol.snapshot());
  await page.waitForFunction(() => window.__seolwol.snapshot().foxFire.fires.length === 10);
  await page.waitForFunction(() => window.__seolwol.snapshot().foxFire.blueTarget);
  const before = await state();
  const target = before.foxFire.blueTarget;
  assert.equal(target.x, before.x);
  assert.equal(target.y, before.y - 36);
  await page.keyboard.down('a');
  await page.waitForFunction(x => window.__seolwol.snapshot().x < x - 82, target.x);
  await page.keyboard.up('a');
  const samples = await page.evaluate(async () => {
    const positions = [];
    while (true) {
      const s = window.__seolwol.snapshot();
      if (s.foxFire.blueBlast) return { positions, blast: s.foxFire.blueBlast, hp: s.playerHp };
      if (s.foxFire.blueFlight) positions.push(s.foxFire.blueFlight);
      await new Promise(requestAnimationFrame);
    }
  });
  assert.ok(samples.positions.some(point => point.braking) && samples.positions.some(point => !point.braking));
  const { x, y } = samples.blast;
  assert.deepEqual({ x, y }, target);
  assert.equal(samples.hp, before.playerHp);
  const start = samples.positions[0];
  const length = Math.hypot(x - start.x, y - start.y);
  for (const point of samples.positions) {
    const offset = (point.x - x) * Math.sin(start.angle) - (point.y - y) * Math.cos(start.angle);
    assert.ok(Math.abs(offset) < 0.01, 'the projectile stays on the locked line');
  }
  const speeds = samples.positions.slice(1).flatMap((point, i) => {
    const previous = samples.positions[i], dt = point.age - previous.age;
    return dt > 0 ? [Math.hypot(point.x - previous.x, point.y - previous.y) / dt] : [];
  });
  assert.ok(Math.max(...speeds) > length * 2, 'the bolt reaches a distinct acceleration peak');
  assert.ok(speeds.at(-1) < 10, 'the bolt stops at the marked spot before the blast');
  await page.screenshot({ path: 'test-results/kohaku-blue-bolt-blast.png' });
  let lastTarget = target;
  for (const side of [1, -1]) {
    await page.waitForFunction(() => !window.__seolwol.snapshot().foxFire.blueTarget);
    const clearedAt = (await state()).worldTime;
    await page.waitForFunction(() => window.__seolwol.snapshot().foxFire.blueTarget);
    const marked = await state();
    const nextTarget = marked.foxFire.blueTarget;
    assert.ok(marked.worldTime - clearedAt > 0.27, 'each new marker has a visible gap after the prior explosion');
    assert.equal(nextTarget.x, marked.x);
    assert.notEqual(nextTarget.x, lastTarget.x);
    lastTarget = nextTarget;
    const key = side > 0 ? 'd' : 'a';
    await page.keyboard.down(key);
    await page.waitForFunction(({ x, side }) => (window.__seolwol.snapshot().x - x) * side > 82, { x: nextTarget.x, side });
    await page.keyboard.up(key);
    await page.waitForFunction(() => window.__seolwol.snapshot().foxFire.blueBlast);
    const nextBlast = await state();
    assert.equal(nextBlast.foxFire.blueBlast.x, nextTarget.x);
    assert.equal(nextBlast.playerHp, before.playerHp);
  }
  await page.waitForFunction(() => !window.__seolwol.snapshot().foxFire.blueTarget);
  const next = await page.waitForFunction(() => {
    const fire = window.__seolwol.snapshot().foxFire;
    if (fire.blueTarget) return 'blue';
    if (fire.fires.length) return 'homing';
  });
  assert.equal(await next.jsonValue(), 'homing', 'the volley ends after exactly three shots');
  await page.keyboard.press('r');
  assert.equal((await state()).foxFire.blueTarget, undefined);
  assert.deepEqual(errors, []);
  console.log('Three timed straight bolts, new locked targets, acceleration, braking, dodges and return to homing passed.');
} finally {
  await browser?.close();
  await server.close();
}
