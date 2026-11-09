import { clickThrow } from './throw-input.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5190, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
const errors = [];
await fs.mkdir('test-results/map-travel', { recursive: true });
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 },
    recordVideo: { dir: 'test-results/map-travel', size: { width: 1280, height: 720 } } });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const tracks = [];
    window.Audio = new Proxy(window.Audio, {
      construct(target, args) {
        const track = Reflect.construct(target, args);
        tracks.push(track);
        return track;
      },
    });
    window.villageTracks = () => tracks.filter(track => track.src.includes('moonlit-village'));
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' || /already exists/i.test(message.text())) errors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('http://127.0.0.1:5190/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  const healthTest = page.getByRole('group', { name: '체력 테스트' });
  const hp = page.getByRole('progressbar', { name: '플레이어 체력' });
  assert.equal(await healthTest.isVisible(), false);
  assert.equal(await hp.getAttribute('aria-valuenow'), '100');
  const snapshot = () => page.evaluate(() => window.__seolwol.snapshot());
  await page.evaluate(() => {
    window.__travelDocument = 'same-document';
    window.__walkSamples = [];
    const sample = () => {
      const s = window.__seolwol.snapshot();
      if (s.travelWalk) window.__walkSamples.push({ map: s.mapId, phase: s.travelWalk, x: s.x,
        renderX: s.renderX, y: s.renderY, frame: s.frame, action: s.animation, cameraX: s.cameraX });
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.waitForTimeout(500);
  assert.equal((await snapshot()).nearbyExit, null);
  assert.deepEqual(await page.evaluate(() => window.villageTracks().map(track => [track.paused, track.currentTime])),
    [[true, 0]], 'the village theme waits for a browser gesture');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 106);
  await page.keyboard.up('ArrowLeft');
  await page.waitForTimeout(450);
  await page.waitForFunction(() => window.villageTracks().some(track => !track.paused && track.currentTime > 0 && track.volume === 0.18));
  assert.equal((await snapshot()).nearbyExit, 'plain');
  assert.equal(await page.locator('#map-exit-hint').textContent(), '← 테스트 맵으로 이동');
  const hintStyle = await page.locator('#map-exit-hint').evaluate(node => ({ opacity: Number(getComputedStyle(node).opacity), top: node.style.top }));
  assert.ok(hintStyle.opacity > 0.4 && hintStyle.opacity <= 0.55);
  assert.ok(parseFloat(hintStyle.top) < 38);
  await page.screenshot({ path: 'test-results/map-travel/village-exit.png' });

  const arrived = async id => {
    await page.waitForFunction(map => {
      const state = window.__seolwol.snapshot();
      return state.ready && state.mapId === map && !state.traveling;
    }, id);
    assert.equal(await page.evaluate(() => window.__travelDocument), 'same-document', 'travel does not reload the document');
    assert.equal((await snapshot()).y, 304);
    assert.equal((await snapshot()).grounded, true);
    assert.equal(await page.locator('#map-select').inputValue(), id);
    assert.equal(new URL(page.url()).searchParams.get('map'), id);
  };
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.villageTracks().some(track => !track.paused && track.volume > 0 && track.volume < 0.17));
  await page.waitForFunction(() => window.__seolwol.snapshot().travelWalk === 'out' && window.__seolwol.snapshot().x < 0);
  await page.screenshot({ path: 'test-results/map-travel/walking-out.png' });
  await page.waitForFunction(() => document.getElementById('map-transition').dataset.phase === 'leaving');
  await page.waitForTimeout(130);
  await page.screenshot({ path: 'test-results/map-travel/fade-out.png' });
  // Inputs during the fade must not leak into the new scene.
  await clickThrow(page);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('r');
  await page.waitForFunction(() => document.getElementById('map-transition').dataset.phase === 'entering');
  await page.screenshot({ path: 'test-results/map-travel/arrival-title.png' });
  await page.waitForFunction(() => {
    const s = window.__seolwol.snapshot(); return s.mapId === 'plain' && s.travelWalk === 'in' && s.x < 1910;
  });
  await page.screenshot({ path: 'test-results/map-travel/walking-in.png' });
  await arrived('plain');
  await page.keyboard.up('ArrowLeft');
  const stoppedAt = await page.evaluate(() => {
    const [track] = window.villageTracks();
    return { paused: track.paused, volume: track.volume, time: track.currentTime };
  });
  assert.ok(stoppedAt.paused && stoppedAt.volume === 0 && stoppedAt.time > 0);
  const firstArrival = await snapshot();
  assert.equal(firstArrival.x, 1848);
  assert.equal(firstArrival.facing, -1);
  assert.equal(firstArrival.shurikens.emitted, 0);
  assert.equal(firstArrival.attackId, null);
  assert.equal(firstArrival.cameraX, 1280);
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'test-results/map-travel/plain-arrival.png' });
  await page.waitForTimeout(1000);
  assert.equal((await snapshot()).mapId, 'plain', 'arrival cannot immediately bounce back');
  assert.equal(await page.locator('#map-title').textContent(), '테스트 맵');
  const damage = healthTest.getByRole('button', { name: '체력 −10' });
  const heal = healthTest.getByRole('button', { name: '체력 +10' });
  assert.equal(await healthTest.locator('.test-zone-title').textContent(), '체력 테스트');
  const arrivalStandX = (await damage.boundingBox()).x;
  await damage.click();
  assert.equal(await hp.getAttribute('aria-valuenow'), '90');
  await heal.focus();
  await page.keyboard.press('Enter');
  assert.equal(await hp.getAttribute('aria-valuenow'), '100');
  await damage.click();
  await page.keyboard.down('ArrowLeft'); await page.keyboard.down('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1410);
  await page.keyboard.up('ArrowLeft'); await page.keyboard.up('Shift');
  await page.waitForTimeout(450);
  assert.ok((await damage.boundingBox()).x > arrivalStandX + 40, 'the stand follows the world as the camera scrolls left');
  await page.keyboard.down('ArrowLeft'); await page.keyboard.down('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 950);
  await page.keyboard.up('ArrowLeft'); await page.keyboard.up('Shift');
  await healthTest.waitFor({ state: 'hidden' });
  await page.screenshot({ path: 'test-results/map-travel/plain.png' });
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(200); await page.keyboard.up('ArrowUp');
  await page.waitForFunction(() => window.__seolwol.snapshot().grounded);
  await page.keyboard.down('ArrowRight'); await page.keyboard.down('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 1820);
  await page.keyboard.up('ArrowRight'); await page.keyboard.up('Shift');
  await page.waitForTimeout(450);
  assert.equal((await snapshot()).nearbyExit, 'village');
  assert.equal(await page.locator('#map-exit-hint').textContent(), '달맞이 마을로 이동 →');
  const hpBeforeReturn = await hp.getAttribute('aria-valuenow');
  await page.screenshot({ path: 'test-results/map-travel/plain-exit.png' });
  await page.keyboard.down('ArrowRight');
  await arrived('village');
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(time => {
    const tracks = window.villageTracks();
    return tracks.length === 1 && !tracks[0].paused && tracks[0].volume === 0.18 && tracks[0].currentTime > time;
  }, stoppedAt.time);
  assert.equal(await healthTest.isVisible(), false);
  assert.equal(await hp.getAttribute('aria-valuenow'), hpBeforeReturn, 'current HP carries over to the village');
  const returned = await snapshot();
  assert.equal(returned.x, 72); assert.equal(returned.facing, 1);
  assert.equal(returned.namedResidents.length, 1);
  assert.equal(returned.lighting.dynamicShadows, true);
  const walkSamples = await page.evaluate(() => window.__walkSamples);
  for (const [map, phase, start, end] of [
    ['village', 'out', 20, -25], ['plain', 'in', 1945, 1852],
    ['plain', 'out', 1900, 1945], ['village', 'in', -25, 68],
  ]) {
    const samples = walkSamples.filter(s => s.map === map && s.phase === phase);
    assert.ok(samples.length >= 8, `${map} ${phase} has a visible walk`);
    const increasing = end > start;
    assert.ok(increasing ? samples[0].x <= start + 4 : samples[0].x >= start - 4);
    assert.ok(increasing ? samples.at(-1).x >= end : samples.at(-1).x <= end);
    assert.ok(samples.every(s => s.action === 'walk' && s.y === 304 && Math.abs(s.x - s.renderX) < 0.01));
    assert.ok(new Set(samples.map(s => s.frame)).size >= 4, 'walking animation advances');
    assert.equal(new Set(samples.map(s => s.cameraX)).size, 1, 'camera stays at the boundary');
  }
  await page.waitForTimeout(850);
  await page.evaluate(() => {
    const [track] = window.villageTracks();
    track.currentTime = track.duration - 0.25;
  });
  await page.waitForFunction(() => window.villageTracks().some(track => track.loop && !track.paused && track.currentTime < 2));
  await page.screenshot({ path: 'test-results/map-travel/village-return.png' });
  // Check scene/texture cleanup by repeating the trip, with pause and codex between trips.
  await page.keyboard.press('Escape');
  const pausedX = (await snapshot()).x;
  await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(500); await page.keyboard.up('ArrowLeft');
  assert.equal((await snapshot()).x, pausedX);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '설정집', exact: true }).click();
  assert.equal((await snapshot()).paused, true);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.__seolwol.snapshot().paused);
  assert.equal((await snapshot()).paused, false);
  for (let trip = 0; trip < 2; trip++) {
    await page.keyboard.down('ArrowLeft'); await page.keyboard.down('Shift');
    await arrived('plain');
    assert.equal(await healthTest.count(), 1, 'the test zone is mounted once after every arrival');
    await page.keyboard.up('ArrowLeft'); await page.keyboard.up('Shift');
    await page.keyboard.down('ArrowRight'); await page.keyboard.down('Shift');
    await arrived('village');
    await page.keyboard.up('ArrowRight'); await page.keyboard.up('Shift');
    assert.equal((await snapshot()).lighting.dynamicShadows, true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(250);
  await page.keyboard.up('ArrowLeft');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/map-travel/mobile-exit.png' });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.keyboard.down('ArrowLeft');
  await arrived('plain');
  await page.keyboard.up('ArrowLeft');
  await page.screenshot({ path: 'test-results/map-travel/mobile-arrival.png' });
  assert.equal(await healthTest.isVisible(), true);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await context.close();
  const video = await page.video().path();
  await fs.copyFile(video, 'test-results/map-travel/travel-demo.webm');

  const reduced = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true, reducedMotion: 'reduce' });
  reduced.on('pageerror', error => errors.push(error.message));
  await reduced.goto('http://127.0.0.1:5190/?map=plain', { waitUntil: 'networkidle' });
  await reduced.waitForFunction(() => window.__seolwol?.snapshot().ready);
  const touchDamage = reduced.getByRole('button', { name: '체력 −10' });
  const touchHeal = reduced.getByRole('button', { name: '체력 +10' });
  const touchBounds = await touchDamage.boundingBox();
  const healBounds = await touchHeal.boundingBox();
  assert.ok(touchBounds.width >= 44 && touchBounds.height >= 44);
  assert.ok(healBounds.x + healBounds.width <= touchBounds.x, 'touch targets do not overlap');
  await touchDamage.tap();
  assert.equal(await reduced.locator('#hp-track').getAttribute('aria-valuenow'), '90');
  assert.equal(await reduced.locator('#hp-track').evaluate(track => track.getAnimations({ subtree: true }).length), 0);
  await reduced.keyboard.down('ArrowRight'); await reduced.keyboard.down('Shift');
  await reduced.waitForFunction(() => window.__seolwol.snapshot().mapId === 'village' && !window.__seolwol.snapshot().traveling);
  await reduced.keyboard.up('ArrowRight'); await reduced.keyboard.up('Shift');
  assert.equal(await reduced.locator('#error').isVisible(), false);
  assert.deepEqual(errors, []);
  const result = { roundTrips: 3, walkingOutAndIn: true, elevatedTranslucentHint: true, sameDocument: true, inputIsolation: true, groundedArrival: true,
    pauseAndCodex: true, lightingRestored: true, villageMusic: true, mobileTravel: true, reducedMotion: true, healthTestButtons: true, errors };
  await fs.writeFile('test-results/map-travel/result.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  for (const context of browser?.contexts() ?? []) for (const page of context.pages()) {
    await page.screenshot({ path: 'test-results/map-travel/failure.png' }).catch(() => {});
    console.error(await page.locator('#error').textContent().catch(() => 'no page'));
    console.error(await page.locator('#map-transition').getAttribute('data-phase').catch(() => 'no phase'));
  }
  console.error(JSON.stringify(errors));
  throw error;
} finally { await browser?.close(); await server.close(); }
