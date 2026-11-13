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
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const state = () => page.evaluate(() => window.__seolwol.snapshot());
  const throwAt = async (x, y) => {
    const { cameraView } = await state();
    const canvas = await page.locator('#game canvas').boundingBox();
    await page.mouse.click(canvas.x + (x - cameraView.x) / cameraView.width * canvas.width,
      canvas.y + (y - cameraView.y) / cameraView.height * canvas.height, { button: 'right' });
  };
  const talk = () => page.evaluate(() => window.__dialogue.snapshot());
  const press = key => page.keyboard.press(key);
  const load = async query => {
    await page.goto(`http://127.0.0.1:${port}/?${query}`);
    await page.waitForFunction(() => window.__seolwol?.snapshot().ready && document.getElementById('loading').hidden);
  };
  const walkTo = async (x, direction, run = false) => {
    if (!run) await page.keyboard.down('Control');
    await page.keyboard.down(direction);
    await page.waitForFunction(({ x, direction }) => {
      const at = window.__seolwol.snapshot().x;
      return direction === 'a' ? at <= x : at >= x;
    }, { x, direction }, { timeout: 5000 });
    await page.keyboard.up(direction);
    if (!run) await page.keyboard.up('Control');
  };
  const arrived = map => page.waitForFunction(map => {
    const state = window.__seolwol.snapshot();
    return state.mapId === map && !state.traveling;
  }, map);

  const panel = page.getByRole('dialog', { name: '코하쿠와 대화' });
  const bar = page.getByRole('progressbar', { name: '코하쿠' });
  const healthValue = page.locator('#boss-health-value');
  const profile = page.locator('.boss-portrait');
  const bossName = page.locator('#boss-name');
  const checkBossHud = async () => {
    const [canvas, track, circle, name] = await Promise.all([
      page.locator('#game canvas').boundingBox(), bar.boundingBox(), profile.boundingBox(), bossName.boundingBox(),
    ]);
    assert.ok(track.y >= canvas.y + canvas.height * .8, 'boss track is at the bottom of the playfield');
    assert.ok(track.x >= circle.x + circle.width && name.y >= circle.y + circle.height);
    assert.ok(Math.abs(circle.width - circle.height) <= 1);
    assert.ok(canvas.y + canvas.height - name.y - name.height <= 20);
    assert.equal(await profile.evaluate(element => getComputedStyle(element).borderRadius), '50%');
    assert.equal(await profile.locator('img').evaluate(image => image.naturalWidth), 1254);
    assert.equal(await bar.evaluate(element => getComputedStyle(element).opacity), '0.78');
    const value = await healthValue.boundingBox();
    assert.ok(value.y >= track.y && value.y + value.height <= track.y + track.height);
    assert.ok(Math.abs(value.x + value.width / 2 - track.x - track.width / 2) <= 1);
    assert.equal(await healthValue.textContent(), '100/100');
  };
  const sampling = () => page.locator('#game canvas').evaluate(canvas => getComputedStyle(canvas).imageRendering);
  await load('map=plain&dialogue=floating');
  await press('e');
  assert.equal((await state()).mapId, 'plain', 'the portal requires proximity');
  await walkTo(1860, 'd');
  await page.screenshot({ path: `${output}/01-portal.png` });
  await press('e');
  await arrived('boss');
  await panel.waitFor();
  assert.equal((await talk()).mode, 'bottom');
  assert.equal((await state()).cameraZoom, 1);
  assert.equal(await bar.isVisible(), false);
  const startingX = (await state()).x;
  await press('d');
  await press('2');
  assert.equal((await state()).x, startingX);
  assert.equal((await talk()).mode, 'bottom');
  await page.waitForFunction(() => window.__dialogue.snapshot().complete);
  await page.locator('.map-arrival').waitFor({ state: 'hidden' });
  assert.equal(await panel.locator('[data-participant="boss"] img').evaluate(img => img.naturalWidth), 1254);
  const talkingFox = (await state()).foxMikoPreview;
  await page.waitForTimeout(300);
  assert.equal((await state()).foxMikoPreview.x, talkingFox.x);
  assert.equal((await state()).foxMikoPreview.motion, 'idle');
  assert.equal((await state()).foxMikoPreview.facing, -1);
  await page.screenshot({ path: `${output}/02-dialogue.png` });
  for (const speaker of ['boss', 'seolwol', 'boss']) {
    assert.equal((await talk()).speaker, speaker);
    if (!(await talk()).complete) await press('Enter');
    await press('Enter');
  }
  await panel.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => {
    const { boss, cameraZoom } = window.__seolwol.snapshot();
    return boss.fill > 0 && boss.fill < 0.9 && cameraZoom < 0.99 && cameraZoom > 0.5;
  });
  await press('Escape');
  const pausedFill = (await state()).boss.fill;
  const pausedZoom = (await state()).cameraZoom;
  assert.ok(pausedFill > 0 && pausedFill < 1);
  assert.equal(await sampling(), 'auto');
  await page.waitForTimeout(180);
  assert.equal((await state()).boss.fill, pausedFill);
  assert.equal((await state()).cameraZoom, pausedZoom);
  const pausedFox = (await state()).foxMikoPreview;
  await page.waitForTimeout(180);
  assert.deepEqual((await state()).foxMikoPreview, pausedFox);
  await press('Escape');
  await page.waitForFunction(() => window.__seolwol.snapshot().boss.fill === 1);
  const wide = await state();
  assert.equal(wide.cameraZoom, 0.5);
  assert.equal(await sampling(), 'pixelated');
  assert.equal(wide.cameraView.width, 1280);
  assert.equal(wide.cameraView.x, 0);
  const raster = await page.locator('#game canvas').evaluate(canvas => [canvas.width, canvas.height]);
  assert.deepEqual(raster, [2560, 1440]);
  assert.equal(await bar.getAttribute('aria-valuenow'), '100');
  await checkBossHud();
  assert.equal(await page.evaluate(() => localStorage.getItem('seolwol-dialogue-mode')), 'floating');
  await page.screenshot({ path: `${output}/03-health.png` });
  const combat = await page.evaluate(async () => {
    const samples = [], end = performance.now() + 23500;
    while (performance.now() < end) {
      const state = window.__seolwol.snapshot();
      const { charge, fires, blueTarget, blueBlast, blueFlight } = state.foxFire;
      samples.push({ fox: state.foxMikoPreview, target: state.monsters.find(monster => monster.kind === 'foxMiko'),
        charge, fireCount: fires.length, blueTarget, blueBlast, blueFlight, spirit: state.kohakuSpirit });
      await new Promise(requestAnimationFrame);
    }
    return samples;
  });
  assert.deepEqual(new Set(combat.map(sample => sample.fox.motion)), new Set(['idle', 'run', 'air']));
  assert.ok(combat.some(({ fox }) => fox.landing && fox.feetY === 242));
  assert.ok(combat.some(({ fox }) => fox.landing && fox.feetY === 304));
  const destinations = new Set(combat.filter(({ fox }) => fox.destination).map(({ fox }) => JSON.stringify(fox.destination)));
  assert.ok(destinations.size >= 3, 'Kohaku picks different destinations while Seolwol stands still');
  assert.ok(combat.some(({ fireCount }) => fireCount === 10));
  let blasts = 0, blasting = false;
  let repositionedDuringBlueShot = false;
  for (const { fox, target, charge, blueTarget, blueBlast, blueFlight } of combat) {
    assert.ok(fox.x >= 28 && fox.x <= 1252);
    assert.ok(fox.shadowY >= fox.feetY - 1);
    assert.equal(fox.x, fox.shadowX); assert.equal(fox.x, target.x);
    assert.equal(fox.bounds.x + fox.bounds.width / 2, fox.x);
    assert.ok(Math.abs(fox.bounds.y + fox.bounds.height - fox.feetY) < 0.001);
    if (charge > 0) assert.equal(fox.motion, 'idle', 'telegraph waits for contact and braking');
    if (blueBlast && !blasting) blasts++;
    blasting = Boolean(blueBlast);
    if (blueTarget && charge > 0) assert.equal(fox.motion, 'idle');
    if ((blueBlast || blueFlight) && (fox.motion === 'run' || fox.motion === 'air')) repositionedDuringBlueShot = true;
  }
  assert.equal(blasts, 3);
  assert.ok(repositionedDuringBlueShot);
  const summoned = combat.find(({ spirit }) => spirit);
  assert.ok(summoned);
  assert.equal(summoned.spirit.health, 16);
  assert.ok(Math.abs(summoned.spirit.y - summoned.fox.feetY) < 8);
  assert.ok(Math.abs(summoned.spirit.x - summoned.fox.x) < 20);
  assert.ok(combat.some(({ spirit, fox }) => spirit && Math.abs(spirit.x - fox.x) > 32 && spirit.texture.endsWith('-spirit')));
  await page.screenshot({ path: `${output}/04-combat.png` });
  const canvas = await page.locator('#game canvas').boundingBox();
  const portal = await page.locator('.test-zone-title', { hasText: '테스트 맵' }).boundingBox();
  assert.ok(Math.abs(portal.x + portal.width / 2 - canvas.x - (56 - wide.cameraView.x) / wide.cameraView.width * canvas.width) < 2);
  const target = { x: 1160, y: 230 };
  await page.mouse.move(canvas.x + (target.x - wide.cameraView.x) / wide.cameraView.width * canvas.width,
    canvas.y + (target.y - wide.cameraView.y) / wide.cameraView.height * canvas.height);
  await page.waitForFunction(({ x, y }) => {
    const aim = window.__seolwol.snapshot().aim;
    return aim && Math.abs(aim.x - x) < 2 && Math.abs(aim.y - y) < 2;
  }, target);
  // Keep the first cast on the ground for a clear shot at the boss's health bar test.
  await page.evaluate(async () => {
    const { KohakuMovement } = await import('/src/game/kohakuMovement.ts');
    const choose = KohakuMovement.prototype.chooseWaypoint;
    KohakuMovement.prototype.chooseWaypoint = function (...args) {
      const random = Math.random;
      Math.random = () => 0;
      try { return choose.apply(this, args); }
      finally { Math.random = random; }
    };
  });
  await press('r');
  await panel.waitFor();
  await press('Escape');
  await bar.waitFor();
  await page.waitForFunction(() => {
    const s = window.__seolwol.snapshot();
    return s.foxFire.charge > 0 && s.foxFire.charge < 0.4 && s.foxMikoPreview.feetY === s.y;
  });
  const casting = (await state()).foxMikoPreview;
  await throwAt(casting.x, casting.feetY - 32);
  await page.waitForFunction(() => {
    const s = window.__seolwol.snapshot();
    return s.boss.health === 92 && s.boss.trailHealth > 92 && s.shurikenImpacts.some(impact => impact.kind === 'blood');
  });
  assert.equal(await bar.getAttribute('aria-valuenow'), '92');
  assert.equal(await healthValue.textContent(), '92/100');
  await page.waitForFunction(() => window.__seolwol.snapshot().boss.trailHealth === 92);
  await page.screenshot({ path: `${output}/05-damaged-health.png` });
  await walkTo(69, 'a', true);
  await press('e');
  await arrived('plain');
  assert.equal(await bar.isVisible(), false);
  assert.equal((await state()).cameraZoom, 1);
  assert.equal(await page.locator('#game canvas').evaluate(canvas => canvas.width), 640);
  await walkTo(1860, 'd');
  await press('e');
  await arrived('boss');
  await panel.waitFor();
  await press('Escape');
  await bar.waitFor();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load('map=boss&bossStart=trigger');
  assert.equal(await panel.isVisible(), false);
  assert.equal(await bar.isVisible(), false);
  await throwAt((await state()).foxMikoPreview.x, 272);
  await page.waitForFunction(() => window.__seolwol.snapshot().shurikens.emitted > 0 && window.__seolwol.snapshot().shurikens.active.length === 0);
  assert.equal((await state()).boss.health, 100, 'shots before the fight do not damage the boss');
  await walkTo(607, 'd');
  await page.keyboard.down('w');
  await walkTo(633, 'd');
  assert.equal((await state()).grounded, false);
  assert.equal(await bar.isVisible(), false);
  await page.waitForFunction(() => window.__seolwol.snapshot().y < 242);
  await page.keyboard.up('w');
  await page.waitForFunction(() => {
    const s = window.__seolwol.snapshot();
    return s.grounded && s.y === 242;
  });
  assert.equal(await bar.isVisible(), false, 'landing on the platform above the trigger does not start the fight');
  await press('s');
  await bar.waitFor();
  assert.equal((await state()).boss.fill, 1, 'reduced motion fills immediately after the ground trigger');
  assert.equal((await state()).cameraZoom, 0.5);
  await checkBossHud();
  const bounds = await bar.boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 1280);
  const identity = await page.locator('.identity').boundingBox();
  assert.ok(bounds.y >= identity.y + identity.height, 'boss and player health displays do not overlap');
  await page.screenshot({ path: `${output}/04-trigger-desktop.png` });
  await press('r');
  assert.equal(await bar.isVisible(), false);
  assert.equal((await state()).cameraZoom, 1);
  assert.equal((await state()).boss.health, 100);
  assert.equal((await state()).foxMikoPreview.motion, 'idle');
  assert.ok(Math.abs((await state()).foxMikoPreview.x - 758) < 1);
  await load('map=boss&bossPreview=fox');
  await page.waitForFunction(() => window.__seolwol.snapshot().foxMikoPreview.motion === 'walk');
  const preview = (await state()).foxMikoPreview;
  assert.ok(preview.x >= 686 && preview.x <= 830);
  assert.equal(preview.feetY, 304);
  assert.equal(await bar.isVisible(), false);
  assert.deepEqual(errors, []);
  console.log('Desktop boss portal, movement, three patterns, moving hitbox, dialogue, pause/reset, HUD, zoom and ground trigger passed.');
} finally {
  await browser?.close();
  await server.close();
}
