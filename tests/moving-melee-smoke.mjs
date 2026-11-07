import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5189, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
const errors = [];
const results = {};
await fs.mkdir('test-results', { recursive: true });
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('http://127.0.0.1:5189/?map=training', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  const snapshot = () => page.evaluate(() => window.__seolwol.snapshot());
  const reset = async () => {
    for (const key of ['ArrowRight', 'ArrowLeft', 'Shift', 'ArrowUp']) await page.keyboard.up(key);
    await page.keyboard.press('r'); await page.waitForTimeout(150);
  };
  const trace = () => page.evaluate(() => {
    window.__meleeTrace = { frames: [], active: true };
    const sample = () => {
      if (!window.__meleeTrace.active) return;
      window.__meleeTrace.frames.push({ ...window.__seolwol.snapshot(), now: performance.now() });
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  const endTrace = () => page.evaluate(() => { window.__meleeTrace.active = false; return window.__meleeTrace.frames; });
  const combo = async () => {
    await page.keyboard.press('z'); await page.waitForTimeout(60);
    await page.keyboard.press('z'); await page.waitForTimeout(60);
    await page.keyboard.press('z');
  };
  for (const running of [false, true]) {
    await reset();
    await page.keyboard.down('ArrowRight');
    if (running) await page.keyboard.down('Shift');
    await page.waitForTimeout(300);
    await trace(); await combo();
    await page.waitForTimeout(1150);
    const frames = await endTrace();
    const attacks = frames.filter(s => s.attackId !== null);
    assert.ok(attacks.length > 20);
    assert.deepEqual([...new Set(attacks.map(s => s.attackStage))], [1, 2, 3]);
    assert.ok(attacks.every(s => s.vx === (running ? 250 : 105)));
    assert.ok(attacks.every(s => s.animation === (running ? 'runSlash' : 'walkSlash')));
    assert.ok(attacks.every(s => s.movingMelee.gaitFrame === Math.floor(s.stridePhase * 8) % 8));
    assert.equal(new Set(attacks.map(s => s.movingMelee.gaitFrame)).size, 8);
    const sameUpper = attacks.filter(s => s.movingMelee.slashFrame === 2);
    assert.ok(new Set(sameUpper.map(s => s.movingMelee.gaitFrame)).size >= 5, 'feet keep cycling while the upper attack pose holds');
    assert.ok(frames.every(s => s.hitStop === 0));
    results[running ? 'run' : 'walk'] = { samples: attacks.length, speed: attacks[0].vx, gaitFrames: 8, stages: [1, 2, 3] };
    await page.screenshot({ path: `test-results/melee-${running ? 'run' : 'walk'}-recovery.png` });
  }

  // Reach and hit the first dummy entirely through keyboard movement.
  await reset(); await page.keyboard.down('ArrowRight'); await page.keyboard.down('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().x >= 752);
  await trace(); await page.keyboard.press('z');
  await page.waitForFunction(() => window.__seolwol.snapshot().hits > 0);
  await page.screenshot({ path: 'test-results/melee-run-hit.png' });
  await page.waitForTimeout(180);
  const hitFrames = await endTrace();
  assert.ok(hitFrames.every(s => s.vx === 250 && s.hitStop === 0));
  for (let i = 1; i < hitFrames.length; i++) {
    const a = hitFrames[i - 1], b = hitFrames[i];
    assert.ok(Math.abs((b.x - a.x) - (b.strideDistance - a.strideDistance)) < 1e-6);
    assert.ok(Math.abs((b.x - a.x) - (b.stridePhase - a.stridePhase) * 104) < 1e-6);
  }
  assert.equal((await snapshot()).targets[0].health, 3, 'each moving swing damages a target once');
  results.hit = { speed: 250, hitStop: 0, health: 3, frames: hitFrames.length };

  await reset(); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(300);
  await page.keyboard.press('z');
  await page.waitForFunction(() => window.__seolwol.snapshot().attackId !== null);
  await page.keyboard.up('ArrowRight'); await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(180);
  const reverse = await snapshot();
  assert.equal(reverse.vx, -105); assert.equal(reverse.facing, -1);
  assert.equal(reverse.attackFacing, 1); assert.equal(reverse.movingMelee.reversed, true);
  await page.screenshot({ path: 'test-results/melee-reverse.png' });
  await page.keyboard.up('ArrowLeft'); await page.waitForTimeout(80);
  assert.equal((await snapshot()).animation, 'slash', 'stopping retains the standing attack');
  await page.keyboard.press('ArrowUp'); await page.waitForTimeout(30);
  assert.equal((await snapshot()).attackId, null, 'jump still cancels the combo');
  results.reverse = { vx: reverse.vx, upperFacing: reverse.attackFacing, reversed: true };

  await reset(); await page.keyboard.down('ArrowRight'); await page.keyboard.down('Shift'); await page.waitForTimeout(300);
  await page.keyboard.press('z'); await page.keyboard.press('Escape');
  const paused = await snapshot(); await page.waitForTimeout(180);
  assert.equal((await snapshot()).x, paused.x); assert.equal((await snapshot()).attackTime, paused.attackTime);
  assert.equal((await snapshot()).stridePhase, paused.stridePhase);
  await page.keyboard.up('ArrowRight'); await page.keyboard.up('Shift'); await page.keyboard.press('Escape');
  await page.waitForTimeout(250); assert.equal((await snapshot()).vx, 0);

  await page.getByRole('button', { name: '설정집', exact: true }).click();
  await page.getByRole('button', { name: '설월 상세 보기' }).click();
  await page.getByRole('tab', { name: '동작 애니메이션' }).click();
  for (const [label, id] of [['걸으며 베기', 'walkSlash'], ['달리며 베기', 'runSlash']]) {
    await page.getByRole('button', { name: label, exact: true }).click();
    await page.waitForTimeout(180);
    assert.equal(await page.locator('#codex-animation').getAttribute('data-clip'), id);
    assert.ok((await page.locator('#codex-animation').getAttribute('data-frame')).startsWith(id));
  }
  await page.screenshot({ path: 'test-results/melee-codex.png' });
  await page.keyboard.press('Escape');

  // Inspect the dedicated full-body PNGs and their exact whole-frame recovery bank.
  const contacts = await page.evaluate(async () => {
    const { CHARACTER } = await import('/src/game/assets.ts');
    const load = url => new Promise(resolve => { const image = new Image(); image.onload = () => resolve(image); image.src = url; });
    const outputs = {};
    for (const gait of ['walk', 'run']) {
      const asset = CHARACTER[`${gait}Slash`];
      if (asset.data.frameCount !== 32 || asset.data.columns !== 8) throw new Error('wrong dedicated sheet layout');
      const atlas = await load(asset.url), base = await load(CHARACTER[gait].url);
      if (atlas.width !== 768 || atlas.height !== 384) throw new Error('wrong full-body sheet size');
      const actual = document.createElement('canvas'), expected = document.createElement('canvas');
      actual.width = expected.width = 96; actual.height = expected.height = 96;
      const a = actual.getContext('2d'), b = expected.getContext('2d');
      for (let foot = 0; foot < 8; foot++) {
        a.clearRect(0, 0, 96, 96); b.clearRect(0, 0, 96, 96);
        a.drawImage(atlas, foot*96, 288, 96, 96, 0, 0, 96, 96);
        b.drawImage(base, foot*64, 0, 64, 96, 16, 0, 64, 96);
        const pixels = a.getImageData(0, 0, 96, 96).data, original = b.getImageData(0, 0, 96, 96).data;
        if (!pixels.every((value, index) => value === original[index])) throw new Error(`${gait} recovery changed original pixels`);
      }
      const canvas = document.createElement('canvas'); canvas.width = 1152; canvas.height = 2304;
      const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#252938'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (let foot = 0; foot < 8; foot++) for (let upper = 0; upper < 4; upper++) {
        ctx.drawImage(atlas, foot * 96, upper * 96, 96, 96, upper * 288, foot * 288, 288, 288);
      }
      outputs[gait] = canvas.toDataURL('image/png');
    }
    return outputs;
  });
  for (const [gait, data] of Object.entries(contacts)) await fs.writeFile(`test-results/melee-${gait}-contact.png`, Buffer.from(data.split(',')[1], 'base64'));

  await page.goto('http://127.0.0.1:5189/?map=village', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  await page.keyboard.down('ArrowRight'); await page.keyboard.down('Shift'); await page.waitForTimeout(350);
  await page.keyboard.press('z'); await page.waitForTimeout(140);
  const village = await snapshot();
  assert.equal(village.animation, 'runSlash'); assert.equal(village.vx, 250);
  assert.ok(village.lighting.renderedShadows > 0);
  await page.screenshot({ path: 'test-results/melee-village.png' });
  await page.keyboard.up('ArrowRight'); await page.keyboard.up('Shift');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  results.village = { animation: village.animation, shadows: village.lighting.renderedShadows };
  assert.deepEqual(errors, []);
  await fs.writeFile('test-results/moving-melee-results.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results));
} finally {
  await browser?.close(); await server.close();
}
