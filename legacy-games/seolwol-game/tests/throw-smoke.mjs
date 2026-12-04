import { clickThrow, pointAtThrowTarget } from './throw-input.mjs';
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
  const unusedMotions = [];
  page.on('response', response => { if (response.url().includes('/seolwol-throw-variants-v1/')) unusedMotions.push(response.url()); });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('http://127.0.0.1:5177/?map=training', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  const snapshot = () => page.evaluate(() => window.__seolwol.snapshot());
  const reset = async () => { await page.keyboard.press('r'); await page.waitForTimeout(100); };
  const captureImpact = async kind => {
    const frame = await page.waitForFunction(kind => {
      const state = window.__seolwol.snapshot();
      const impact = state.shurikenImpacts.find(effect => effect.kind === kind && effect.frame >= 6);
      if (!impact) return false;
      const canvas = document.createElement('canvas');
      canvas.width = 896;
      canvas.height = 504;
      const context = canvas.getContext('2d');
      context.imageSmoothingEnabled = false;
      const x = Math.max(0, Math.min(416, Math.round(impact.x - state.cameraX) - 124));
      const y = Math.max(0, Math.min(234, Math.round(impact.y - state.cameraY) - 88));
      context.drawImage(document.querySelector('#game canvas'), x, y, 224, 126, 0, 0, canvas.width, canvas.height);
      return { impact, image: canvas.toDataURL() };
    }, kind, { timeout: 3000 });
    const { impact, image } = await frame.jsonValue();
    await fs.writeFile(`test-results/seolwol-shuriken-${kind}.png`, Buffer.from(image.split(',')[1], 'base64'));
    return impact;
  };

  await page.evaluate(() => {
    window.__throwTrace = { frames: [], started: 0, active: true };
    document.querySelector('#game').addEventListener('contextmenu', event => {
      window.__throwContextMenuBlocked = event.defaultPrevented;
    }, { once: true });
    document.querySelector('#game').addEventListener('pointerdown', () => { window.__throwTrace.started = performance.now(); }, { once: true });
    const sample = () => {
      if (!window.__throwTrace.active) return;
      const state = window.__seolwol.snapshot();
      window.__throwTrace.frames.push({ ...state, elapsed: performance.now() - window.__throwTrace.started });
      if (state.shurikens.emitted === 1 && !window.__throwTrace.releaseImage) window.__throwTrace.releaseImage = document.querySelector('#game canvas').toDataURL();
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await pointAtThrowTarget(page);
  await page.mouse.down({ button: 'right' });
  await page.mouse.up({ button: 'right' });
  await page.waitForFunction(() => { const s = window.__seolwol.snapshot(); return s.shurikens.emitted === 1 && s.throwTime === null; });
  const trace = await page.evaluate(() => { window.__throwTrace.active = false; return window.__throwTrace; });
  const retrieval = trace.frames.find(s => s.animation === 'throw' && s.frame === 1 && s.shurikens.emitted === 0);
  assert.ok(retrieval, 'retrieval still animates before the faster release');
  const release = trace.frames.find(s => s.shurikens.emitted === 1);
  assert.equal(release.frame, 3);
  assert.equal(release.shurikens.active[0].y, 260);
  assert.ok(release.elapsed < 120, `release delay ${release.elapsed}ms`);
  const recovery = trace.frames.find(s => s.shurikens.emitted === 1 && s.throwTime === null);
  assert.ok(recovery.elapsed < 230, `complete motion ${recovery.elapsed}ms`);
  await fs.writeFile('test-results/seolwol-throw-release.png', Buffer.from(trace.releaseImage.split(',')[1], 'base64'));
  assert.equal(await page.evaluate(() => window.__throwContextMenuBlocked), true);

  await reset();
  await page.setViewportSize({ width: 1000, height: 720 });
  await pointAtThrowTarget(page, { dx: 166, dy: -125 });
  await page.mouse.down({ button: 'right' });
  await page.waitForFunction(() => window.__seolwol.snapshot().shurikens.emitted === 1);
  assert.ok((await snapshot()).shurikens.active[0].directionX > 0);
  await pointAtThrowTarget(page, { dx: -150, dy: -125 });
  await page.waitForFunction(() => {
    const { shurikens } = window.__seolwol.snapshot();
    return shurikens.emitted >= 3 && shurikens.active.some(star => star.directionX < 0);
  });
  await page.mouse.move(5, 5);
  await page.mouse.up({ button: 'right' });
  await page.waitForFunction(() => !window.__seolwol.snapshot().aim);
  const emittedAtRelease = (await snapshot()).shurikens.emitted;
  await pointAtThrowTarget(page);
  await page.waitForFunction(() => window.__seolwol.snapshot().throwTime === null);
  const emittedAfterRecovery = (await snapshot()).shurikens.emitted;
  assert.ok(emittedAfterRecovery <= emittedAtRelease + 1, 'only a throw already in progress can release after mouseup');
  await page.waitForTimeout(400);
  assert.equal((await snapshot()).shurikens.emitted, emittedAfterRecovery, 'mouse release outside the game stops the volley');

  await reset();
  const groundStart = await snapshot();
  await pointAtThrowTarget(page, { dx: -125, dy: -25 });
  await page.keyboard.down('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().dash?.directionX > 0);
  await page.waitForFunction(() => {
    const { dashEffects } = window.__seolwol.snapshot();
    return dashEffects.echoes >= 3 && dashEffects.bursts >= 1;
  });
  await page.screenshot({ path: 'test-results/seolwol-dash-effects.png' });
  await page.waitForFunction(() => !window.__seolwol.snapshot().dash);
  await page.keyboard.up('Shift');
  const groundEnd = await snapshot();
  assert.equal(groundEnd.x - groundStart.x, 144);
  assert.equal(groundEnd.y, groundStart.y);
  assert.equal(groundEnd.shurikens.emitted, 0);
  assert.equal(groundEnd.groundParticles.bursts.run, 2, 'dash launch and stop kick up dust at the feet');
  assert.ok(groundEnd.dashCooldown > 0);
  await page.keyboard.press('Escape');
  const pausedCooldown = (await snapshot()).dashCooldown;
  await page.waitForTimeout(180);
  assert.equal((await snapshot()).dashCooldown, pausedCooldown);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().dashCooldown === 0);
  assert.equal((await snapshot()).x, groundEnd.x, 'early Shift does not dash or buffer');
  await page.keyboard.press('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().dash?.directionX > 0);
  await page.waitForFunction(() => !window.__seolwol.snapshot().dash);
  assert.equal((await snapshot()).x - groundEnd.x, 144);

  await reset();
  const airStart = await snapshot();
  await page.keyboard.down('d');
  await page.keyboard.down('w');
  await page.keyboard.press('Shift');
  await page.keyboard.up('w');
  await page.keyboard.up('d');
  await page.waitForFunction(() => {
    const { dash } = window.__seolwol.snapshot();
    return dash && dash.directionX > 0.7 && dash.directionY < -0.7;
  });
  await page.waitForFunction(() => !window.__seolwol.snapshot().dash);
  const airEnd = await snapshot();
  assert.ok(airEnd.dashEffects.echoes >= 3);
  assert.ok(airEnd.x > airStart.x + 100 && airEnd.y < airStart.y - 100);
  assert.equal(airEnd.airJumpsRemaining, airStart.airJumpsRemaining);
  await page.waitForFunction(() => {
    const { dashEffects } = window.__seolwol.snapshot();
    return dashEffects.echoes === 0 && dashEffects.bursts === 0;
  });

  await reset();
  await page.keyboard.down('Space');
  await page.waitForFunction(() => window.__seolwol.snapshot().y < 235);
  await page.keyboard.up('Space');
  await page.keyboard.down('s');
  await page.keyboard.press('Shift');
  await page.keyboard.up('s');
  await page.waitForFunction(() => window.__seolwol.snapshot().dash?.directionY === 1);
  await page.waitForFunction(() => {
    const state = window.__seolwol.snapshot();
    return state.grounded && !state.dash;
  });
  assert.equal((await snapshot()).x, groundStart.x);

  await reset();
  await pointAtThrowTarget(page, { dx: 166, dy: -138 });
  await page.waitForFunction(() => {
    const state = window.__seolwol.snapshot();
    return state.aim && Math.abs(state.aim.x - state.x - 166) < 2 && Math.abs(state.aim.y - state.y + 138) < 2;
  });
  const aiming = await snapshot();
  assert.ok(Math.abs(aiming.aim.x - (aiming.x + 166)) < 2);
  assert.ok(Math.abs(aiming.aim.y - (aiming.y - 138)) < 2);
  assert.equal(await page.locator('#game canvas').evaluate(canvas => getComputedStyle(canvas).cursor), 'none');
  await page.screenshot({ path: 'test-results/seolwol-shuriken-aim.png' });
  await page.keyboard.press('x');
  await page.waitForTimeout(100);
  assert.equal((await snapshot()).shurikens.emitted, 0);
  await page.mouse.down({ button: 'right' });
  await page.mouse.up({ button: 'right' });
  await pointAtThrowTarget(page, { dx: -100, dy: 30 });
  await page.waitForFunction(() => window.__seolwol.snapshot().shurikens.active.length > 0);
  const { directionX, directionY } = (await snapshot()).shurikens.active[0];
  const dx = aiming.aim.x - aiming.aim.origin.x;
  const dy = aiming.aim.y - aiming.aim.origin.y;
  assert.ok(Math.abs(directionY / directionX - dy / dx) < 0.02, 'moving the pointer cannot redirect a click already in progress');
  assert.ok(directionX > 0 && directionY < 0);
  await page.mouse.move(10, 10);
  await page.waitForFunction(() => !window.__seolwol.snapshot().aim);
  await page.setViewportSize({ width: 1280, height: 720 });

  await reset();
  await clickThrow(page, { dx: 66, dy: 7 });
  const dust = await captureImpact('dust');
  assert.equal(dust.y, 304, 'dust starts at the floor, below the projectile collision radius');
  assert.equal((await snapshot()).hits, 0);
  await page.waitForFunction(() => !window.__seolwol.snapshot().shurikenImpacts.length);

  await reset();
  for (let shot = 1; shot <= 3; shot++) {
    await clickThrow(page);
    await page.waitForFunction(() => window.__seolwol.snapshot().throwTime >= 0.02);
    assert.equal((await snapshot()).animation, 'throw', 'every repeated shot uses only the original motion');
    await page.waitForFunction(count => {
      const s = window.__seolwol.snapshot();
      return s.shurikens.emitted === count && s.throwTime === null;
    }, shot);
  }
  assert.equal((await snapshot()).shurikens.emitted, 3, 'each new press starts another throw as soon as recovery ends');

  await reset();
  await clickThrow(page);
  await page.waitForTimeout(25);
  await page.keyboard.down('w');
  await page.waitForTimeout(100);
  await page.keyboard.up('w');
  await page.waitForTimeout(400);
  assert.equal((await snapshot()).shurikens.emitted, 0, 'jump cancels the uncommitted throw');

  await reset();
  await page.keyboard.down('a');
  await page.waitForTimeout(60);
  await page.keyboard.up('a');
  await page.waitForTimeout(80);
  await clickThrow(page);
  await page.waitForTimeout(260);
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
  const pausedPlayerX = (await snapshot()).x;
  await clickThrow(page);
  await page.keyboard.press('Shift');
  await page.waitForTimeout(100);
  assert.equal((await snapshot()).shurikens.active[0].x, pausedX);
  assert.equal((await snapshot()).aim, null);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1300);
  assert.equal((await snapshot()).shurikens.active.length, 0);
  assert.equal((await snapshot()).shurikens.emitted, 1);
  assert.equal((await snapshot()).x, pausedPlayerX);

  await reset();
  await page.keyboard.down('d');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 690);
  await page.keyboard.up('d');
  await page.waitForTimeout(150);
  await clickThrow(page);
  await page.waitForFunction(() => window.__seolwol.snapshot().shurikens.emitted === 1);
  await page.screenshot({ path: 'test-results/seolwol-shuriken-flight.png' });
  const blood = await captureImpact('blood');
  assert.ok(blood.x >= 795 && blood.x <= 820);
  assert.equal(blood.y, 260);
  await page.waitForFunction(() => window.__seolwol.snapshot().hits === 1);
  assert.equal((await snapshot()).targets[0].health, 3);
  assert.equal((await snapshot()).shurikens.active.length, 0);
  await page.waitForTimeout(300);
  await page.keyboard.down('d');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 875);
  await page.keyboard.up('d');
  await page.waitForTimeout(130);
  await page.keyboard.down('a');
  await page.waitForTimeout(25);
  await page.keyboard.up('a');
  await clickThrow(page);
  await page.waitForFunction(() => window.__seolwol.snapshot().shurikens.emitted === 2);
  await page.screenshot({ path: 'test-results/seolwol-shuriken-left.png' });
  await page.waitForFunction(() => window.__seolwol.snapshot().hits === 2);
  assert.equal((await snapshot()).targets[0].health, 2);
  await page.waitForTimeout(350);

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '설정집 보기', exact: true }).click();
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
  assert.deepEqual(unusedMotions, [], 'unused motions are not loaded in the game or codex');
  console.log(JSON.stringify({ releaseFrame: release.frame, releaseDelayMs: release.elapsed, motionDurationMs: recovery.elapsed, releaseY: release.shurikens.active[0].y, rapidThrows: 3, rightAndLeftHits: 2, independentProjectile: true, cancelBeforeRelease: true, codexClip: '표창 투척', errors }, null, 2));
} finally {
  await browser?.close();
  await server.close();
}
