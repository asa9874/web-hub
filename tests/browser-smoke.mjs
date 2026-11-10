import { clickSlash, holdSlash } from './melee-input.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5174, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
const errors = [];
const results = {};
await fs.mkdir('test-results', { recursive: true });

try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('http://127.0.0.1:5174/?map=training', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  await page.waitForTimeout(500);
  const snapshot = () => page.evaluate(() => window.__seolwol.snapshot());
  const reset = async () => { await page.keyboard.press('r'); await page.waitForTimeout(150); };
  await page.screenshot({ path: 'test-results/seolwol-start.png' });
  await clickSlash(page);
  await page.waitForTimeout(75);
  const firstArc = (await snapshot()).swingArc;
  assert.equal(firstArc.stage, 1);
  await page.screenshot({ path: 'test-results/seolwol-swing-1.png' });
  await clickSlash(page);
  await page.waitForTimeout(30);
  await clickSlash(page);
  await page.waitForFunction(() => {
    const state = window.__seolwol.snapshot();
    return state.attackStage === 2 && state.attackTime > 0.09 && state.swingArc;
  });
  const secondArc = (await snapshot()).swingArc;
  assert.notEqual(firstArc.shape, secondArc.shape);
  assert.ok(secondArc.height > firstArc.height);
  await page.screenshot({ path: 'test-results/seolwol-swing-2.png' });
  await page.waitForFunction(() => {
    const state = window.__seolwol.snapshot();
    return state.attackStage === 3 && state.attackTime > 0.09 && state.swingArc;
  });
  const thirdArc = (await snapshot()).swingArc;
  assert.notEqual(secondArc.shape, thirdArc.shape);
  assert.ok(thirdArc.width > secondArc.width);
  await page.screenshot({ path: 'test-results/seolwol-swing-3.png' });
  await page.waitForTimeout(650);
  assert.equal((await snapshot()).swingArc, null, 'the sword trail expires after the swing');
  assert.equal((await snapshot()).impactSlashes.emitted, 0, 'a missed swing produces no body slash');
  await reset();
  await page.keyboard.down('a');
  await page.waitForTimeout(35);
  await page.keyboard.up('a');
  await clickSlash(page);
  await page.waitForTimeout(70);
  assert.equal((await snapshot()).swingArc.facing, -1);
  await page.screenshot({ path: 'test-results/seolwol-swing-left.png' });
  await page.keyboard.down('w');
  await page.waitForTimeout(40);
  assert.equal((await snapshot()).swingArc, null, 'canceling into a jump clears the sword trail');
  await page.keyboard.up('w');
  await reset();

  await page.keyboard.down('d');
  await page.waitForTimeout(450);
  results.run = await snapshot();
  assert.equal(results.run.vx, 250);
  assert.equal(results.run.animation, 'run');
  assert.ok(results.run.groundParticles.bursts.run > 0);
  assert.ok(results.run.groundParticles.active > 0);
  await page.screenshot({ path: 'test-results/seolwol-run-dust.png' });
  await page.keyboard.down('Control');
  await page.waitForFunction(() => window.__seolwol.snapshot().vx === 105);
  results.walk = await snapshot();
  assert.equal(results.walk.animation, 'walk');
  await page.keyboard.up('Control');
  await page.waitForFunction(() => window.__seolwol.snapshot().vx === 250);
  await page.keyboard.up('d');
  await page.waitForTimeout(160);
  assert.equal((await snapshot()).vx, 0);

  async function jump(hold, screenshotPath, key = 'w') {
    await reset();
    await page.evaluate(() => {
      window.__jumpTrace = { frames: [], complete: false };
      let airborne = false;
      function sample() {
        const state = window.__seolwol.snapshot();
        if (!state.grounded) airborne = true;
        if (airborne) window.__jumpTrace.frames.push(state);
        if (airborne && state.grounded && state.animation === 'idle') {
          window.__jumpTrace.complete = true;
          return;
        }
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    await page.keyboard.down(key);
    await page.waitForTimeout(hold);
    await page.keyboard.up(key);
    await page.waitForFunction(() => {
      const state = window.__seolwol.snapshot();
      return !state.grounded && state.vy > -30 && state.vy < 45;
    });
    const apex = await snapshot();
    if (screenshotPath) await page.screenshot({ path: screenshotPath });
    await page.waitForFunction(() => window.__seolwol.snapshot().grounded);
    if (screenshotPath) await page.screenshot({ path: 'test-results/seolwol-landing-dust.png' });
    await page.waitForFunction(() => window.__jumpTrace.complete);
    const frames = await page.evaluate(() => window.__jumpTrace.frames);
    const falling = frames.filter(state => !state.grounded && state.vy >= 50 && state.airTime >= 0.065);
    assert.ok(falling.some(state => 304 - state.y < 25), 'sample descent close to the floor');
    assert.ok(falling.every(state => state.animation === 'jump' && state.frame === 4), 'hold falling pose until actual contact');
    assert.ok(frames.filter(state => !state.grounded).every(state => state.frame < 5), 'never play contact or recovery poses in the air');
    assert.ok(frames.filter(state => !state.grounded).every(state => state.groundParticles.bursts.jump === 1 && state.groundParticles.bursts.land === 0), 'takeoff emits once and landing dust waits for actual contact');
    const landing = frames.filter(state => state.grounded && state.animation === 'jump');
    assert.ok(landing.length > 0, 'play landing after contact');
    assert.ok(landing.every(state => state.frame === 6 && state.renderY === state.y && state.y === 304), 'landing pose stays on the collision surface');
    assert.ok(landing.every(state => state.groundParticles.bursts.land === 1), 'emit landing dust on contact');
    results[hold > 100 ? 'heldJumpLanding' : 'tapJumpLanding'] = { fallingFrames: falling.length, landingFrames: landing.length, returnedToIdle: frames.at(-1).animation === 'idle' };
    return 304 - apex.y;
  }
  results.shortJumpHeight = await jump(50);
  results.highJumpHeight = await jump(300, 'test-results/seolwol-jump.png', 'Space');
  assert.ok(results.highJumpHeight > results.shortJumpHeight * 1.8);

  await reset();
  await page.keyboard.down('w');
  await page.waitForTimeout(300);
  await page.keyboard.up('w');
  await page.waitForFunction(() => {
    const state = window.__seolwol.snapshot();
    return !state.grounded && Math.abs(state.vy) < 30;
  });
  assert.equal((await snapshot()).airJumpsRemaining, 1);
  assert.equal((await snapshot()).groundParticles.bursts.jump, 1);
  assert.deepEqual((await snapshot()).airJumpEffects, []);
  await page.keyboard.down('Space');
  await page.waitForFunction(() => {
    const state = window.__seolwol.snapshot();
    return state.airJumpsRemaining === 0 && state.vy < -200;
  });
  await page.waitForFunction(() => window.__seolwol.snapshot().airJumpEffects[0]?.frame >= 3);
  const launch = await snapshot();
  assert.equal(launch.airJumpEffects.length, 1);
  assert.equal(launch.airJumpEffects[0].x, Math.round(launch.x));
  assert.ok(launch.airJumpEffects[0].y > launch.y, 'air impact stays below the rising player at the takeoff point');
  await page.screenshot({ path: 'test-results/seolwol-air-step.png' });
  await page.waitForFunction(() => {
    const state = window.__seolwol.snapshot();
    return !state.grounded && Math.abs(state.vy) < 30;
  });
  await page.keyboard.up('Space');
  results.doubleJumpHeight = 304 - (await snapshot()).y;
  assert.equal((await snapshot()).groundParticles.bursts.jump, 1, 'air jump must not emit stone dust');
  assert.deepEqual((await snapshot()).airJumpEffects, [], 'air impact is cleaned up while the player is still in the air');
  assert.equal((await snapshot()).groundParticles.bursts.land, 0);
  assert.ok(results.doubleJumpHeight > results.highJumpHeight * 1.8);
  await page.screenshot({ path: 'test-results/seolwol-double-jump.png' });
  await page.waitForFunction(() => window.__seolwol.snapshot().vy > 50);
  await page.keyboard.down('w');
  await page.waitForTimeout(40);
  const thirdPress = await snapshot();
  assert.equal(thirdPress.airJumpsRemaining, 0);
  assert.ok(thirdPress.vy > 50, 'third press cannot reverse the fall');
  await page.keyboard.up('w');
  await page.waitForFunction(() => window.__seolwol.snapshot().grounded);
  assert.equal((await snapshot()).airJumpsRemaining, 1);

  await reset();
  await page.keyboard.down('a');
  await page.waitForTimeout(180);
  results.left = await snapshot();
  assert.equal(results.left.facing, -1);
  assert.ok(results.left.vx < 0 && results.left.x < 190);
  await page.keyboard.up('a');
  await page.keyboard.press('Escape');
  assert.equal((await snapshot()).paused, true);
  const frozenX = (await snapshot()).x;
  await page.keyboard.down('d');
  await page.waitForTimeout(160);
  assert.equal((await snapshot()).x, frozenX);
  await page.keyboard.up('d');
  await page.keyboard.press('Escape');
  assert.equal((await snapshot()).paused, false);

  await reset();
  await page.keyboard.down('d');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 765, undefined, { timeout: 10000 });
  await page.keyboard.up('d');
  await page.waitForTimeout(150);
  await holdSlash(page);
  await page.waitForFunction(() => window.__seolwol.snapshot().hits === 1);
  await page.waitForTimeout(130);
  const rightSlash = await snapshot();
  assert.equal(rightSlash.impactSlashes.emitted, 1);
  assert.deepEqual(rightSlash.impactSlashes.active, [{ targetX: 810, direction: 1, stage: 1 }]);
  await page.screenshot({ path: 'test-results/seolwol-attack.png' });
  await page.waitForTimeout(400);
  results.attack = await snapshot();
  assert.equal(results.attack.hits, 1);
  assert.equal(results.attack.targets[0].health, 3);
  assert.equal(results.attack.attackTime, null);
  assert.deepEqual(results.attack.impactSlashes.active, [], 'impact afterglow expires');
  assert.equal(results.attack.impactSlashes.emitted, 1, 'one slash per struck body per attack');
  await page.mouse.up();

  await page.keyboard.down('Control');
  await page.keyboard.down('d');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 849);
  await page.keyboard.up('d');
  await page.waitForTimeout(100);
  await page.keyboard.down('a');
  await page.waitForTimeout(20);
  await page.keyboard.up('a');
  await page.keyboard.up('Control');
  await clickSlash(page);
  await page.waitForFunction(() => window.__seolwol.snapshot().hits === 2);
  await page.waitForTimeout(90);
  results.leftImpact = await snapshot();
  assert.equal(results.leftImpact.impactSlashes.emitted, 2);
  assert.deepEqual(results.leftImpact.impactSlashes.active, [{ targetX: 810, direction: -1, stage: 1 }]);
  await page.screenshot({ path: 'test-results/seolwol-left-hit.png' });
  await page.waitForTimeout(400);

  await page.keyboard.down('d');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 904, undefined, { timeout: 10000 });
  await page.keyboard.down('w');
  await page.waitForTimeout(300);
  await page.keyboard.up('w');
  await page.waitForFunction(() => {
    const state = window.__seolwol.snapshot();
    return state.x > 1090 && state.grounded;
  }, undefined, { timeout: 10000 });
  await page.keyboard.up('d');
  await page.waitForTimeout(150);
  results.gapCrossing = await snapshot();
  assert.ok(results.gapCrossing.x > 1090);
  await page.screenshot({ path: 'test-results/seolwol-courtyard.png' });

  await reset();
  await page.keyboard.down('d');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 765);
  await page.keyboard.up('d');
  await page.waitForTimeout(150);
  await clickSlash(page);
  await page.waitForTimeout(50);
  assert.equal((await snapshot()).attackStage, 1);
  await clickSlash(page);
  await page.waitForTimeout(50);
  await clickSlash(page);
  await page.waitForFunction(() => {
    const state = window.__seolwol.snapshot();
    return state.attackStage === 2 && state.hits === 2;
  });
  const secondHit = await snapshot();
  assert.ok(secondHit.impactSlashes.active.some(slash => slash.stage === 2));
  await page.screenshot({ path: 'test-results/seolwol-combo-2.png' });
  await page.waitForFunction(() => {
    const state = window.__seolwol.snapshot();
    return state.attackStage === 3 && state.hits === 3;
  });
  const thirdHit = await snapshot();
  assert.ok(thirdHit.impactSlashes.active.some(slash => slash.stage === 3));
  await page.screenshot({ path: 'test-results/seolwol-combo-3.png' });
  await page.waitForTimeout(750);
  results.combo = await snapshot();
  assert.equal(results.combo.hits, 3);
  assert.equal(results.combo.targets[0].health, 1);
  assert.equal(results.combo.impactSlashes.emitted, 3);
  assert.equal(results.combo.attackStage, null);
  assert.equal(results.combo.comboStep, 0);
  await holdSlash(page);
  await page.waitForTimeout(60);
  assert.equal((await snapshot()).attackStage, 1, 'after the finisher the next combo starts at one');
  await page.waitForTimeout(800);
  assert.equal((await snapshot()).hits, 4, 'holding left click does not automatically repeat the combo');
  assert.equal((await snapshot()).attackStage, null);
  await page.mouse.up();

  await page.setViewportSize({ width: 900, height: 900 });
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'test-results/seolwol-responsive.png' });
  assert.equal(await page.locator('#error').isVisible(), false);
  assert.deepEqual(errors, []);
  await fs.writeFile('test-results/smoke.json', JSON.stringify({ ...results, errors }, null, 2));
  console.log(JSON.stringify({ walkSpeed: results.walk.vx, runSpeed: results.run.vx, shortJumpHeight: results.shortJumpHeight, highJumpHeight: results.highJumpHeight, doubleJumpHeight: results.doubleJumpHeight, hits: results.attack.hits, comboHits: results.combo.hits, gapCrossed: results.gapCrossing.x, errors }, null, 2));
} finally {
  await browser?.close();
  await server.close();
}
