import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5177, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
const errors = [];
await fs.mkdir('test-results', { recursive: true });
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('http://127.0.0.1:5177/?map=training', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  const snapshot = () => page.evaluate(() => window.__seolwol.snapshot());
  const reset = async () => { await page.keyboard.press('r'); await page.waitForTimeout(100); };

  await page.keyboard.down('x');
  await page.waitForTimeout(130);
  const retrieval = await snapshot();
  assert.equal(retrieval.animation, 'throw');
  assert.equal(retrieval.shurikens.emitted, 0);
  await page.screenshot({ path: 'test-results/seolwol-throw-retrieve.png' });
  await page.waitForFunction(() => window.__seolwol.snapshot().shurikens.emitted === 1);
  const release = await snapshot();
  assert.equal(release.frame, 3);
  assert.equal(release.shurikens.active[0].y, 260);
  await page.screenshot({ path: 'test-results/seolwol-throw-release.png' });
  await page.waitForTimeout(800);
  assert.equal((await snapshot()).shurikens.emitted, 1, 'holding X never throws repeatedly');
  await page.keyboard.up('x');

  await reset();
  await page.keyboard.press('x');
  await page.waitForTimeout(100);
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(100);
  await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(400);
  assert.equal((await snapshot()).shurikens.emitted, 0, 'jump cancels the uncommitted throw');

  await reset();
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(60);
  await page.keyboard.up('ArrowLeft');
  await page.waitForTimeout(80);
  await page.keyboard.press('x');
  await page.waitForTimeout(600);
  const independent = await snapshot();
  assert.equal(independent.throwTime, null);
  assert.equal(independent.shurikens.active.length, 1, 'projectile survives the character animation');
  assert.equal(independent.shurikens.active[0].facing, -1);
  const y = independent.shurikens.active[0].y;
  const x = independent.shurikens.active[0].x;
  await page.waitForTimeout(60);
  assert.ok((await snapshot()).shurikens.active[0].x < x);
  assert.equal((await snapshot()).shurikens.active[0].y, y);
  await page.keyboard.press('Escape');
  const pausedX = (await snapshot()).shurikens.active[0].x;
  await page.waitForTimeout(100);
  assert.equal((await snapshot()).shurikens.active[0].x, pausedX);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1300);
  assert.equal((await snapshot()).shurikens.active.length, 0);

  await reset();
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 690);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(150);
  await page.keyboard.press('x');
  await page.waitForFunction(() => window.__seolwol.snapshot().shurikens.emitted === 1);
  await page.screenshot({ path: 'test-results/seolwol-shuriken-flight.png' });
  await page.waitForFunction(() => window.__seolwol.snapshot().hits === 1);
  assert.equal((await snapshot()).targets[0].health, 3);
  assert.equal((await snapshot()).shurikens.active.length, 0);
  await page.waitForTimeout(300);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 875);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(130);
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(25);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.press('x');
  await page.waitForFunction(() => window.__seolwol.snapshot().shurikens.emitted === 2);
  await page.screenshot({ path: 'test-results/seolwol-shuriken-left.png' });
  await page.waitForFunction(() => window.__seolwol.snapshot().hits === 2);
  assert.equal((await snapshot()).targets[0].health, 2);
  await page.waitForTimeout(350);

  await page.getByRole('button', { name: '설정집', exact: true }).click();
  await page.getByRole('button', { name: '설월 상세 보기' }).click();
  await page.getByRole('tab', { name: '동작 애니메이션' }).click();
  await page.getByRole('button', { name: '표창 투척', exact: true }).click();
  await page.getByRole('button', { name: '애니메이션 일시정지' }).click();
  for (let step = 0; step < 8 && await page.locator('#codex-animation').getAttribute('data-frame') !== 'throw-3'; step++) {
    await page.getByRole('button', { name: '한 장씩' }).click();
  }
  assert.equal(await page.locator('#codex-animation').getAttribute('data-frame'), 'throw-3');
  await page.screenshot({ path: 'test-results/codex-throw-motion.png' });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ releaseFrame: release.frame, releaseY: release.shurikens.active[0].y, rightAndLeftHits: 2, independentProjectile: true, cancelBeforeRelease: true, codexClip: '표창 투척', errors }, null, 2));
} finally {
  await browser?.close();
  await server.close();
}
