import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5196, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
const errors = [], results = {};
await fs.mkdir('test-results', { recursive: true });
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  const visit = async map => {
    await page.goto(`http://127.0.0.1:5196/?map=${map}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  };
  const state = () => page.evaluate(() => window.__seolwol.snapshot());
  const reset = async () => {
    for (const key of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'Shift']) await page.keyboard.up(key);
    await page.keyboard.press('r'); await page.waitForTimeout(150);
  };
  const trace = () => page.evaluate(() => {
    window.__jumpMeleeTrace = { active: true, frames: [] };
    function sample() {
      if (!window.__jumpMeleeTrace.active) return;
      window.__jumpMeleeTrace.frames.push(window.__seolwol.snapshot()); requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  const endTrace = () => page.evaluate(() => { window.__jumpMeleeTrace.active = false; return window.__jumpMeleeTrace.frames; });
  await visit('training');
  await trace();
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(90);
  await page.keyboard.press('z'); await page.waitForTimeout(180);
  await page.screenshot({ path: 'test-results/jump-melee-rising.png' });
  await page.waitForTimeout(30); await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(650);
  const single = await endTrace();
  const air = single.filter(s => !s.grounded && s.attackId !== null);
  assert.ok(air.length > 10);
  assert.ok(air.every(s => s.animation === 'jumpSlash' && s.jumpMelee.jumpFrame < 5 && s.hitStop === 0));
  for (const phase of [2, 3, 4]) assert.ok(air.some(s => s.jumpMelee.jumpFrame === phase), `jump phase ${phase}`);
  assert.ok(single.some(s => !s.grounded && s.animation === 'jump' && s.attackId === null && s.airTime > 0.5), 'recover to the current jump pose before landing');
  assert.ok(single.some(s => s.grounded && s.animation === 'jump' && s.frame === 6), 'landing waits for real contact');
  results.single = { airFrames: air.length, phases: [...new Set(air.map(s => s.jumpMelee.jumpFrame))], recovery: true };

  await reset(); await trace();
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(90);
  await page.keyboard.press('z'); await page.waitForTimeout(60); await page.keyboard.press('z');
  await page.waitForTimeout(60); await page.keyboard.press('z');
  await page.waitForTimeout(90); await page.keyboard.up('ArrowUp'); await page.waitForTimeout(1100);
  const combo = await endTrace();
  assert.deepEqual([...new Set(combo.filter(s => s.attackStage !== null).map(s => s.attackStage))], [1, 2, 3]);
  const contacts = combo.filter(s => s.grounded && s.landTimer > 0 && s.attackId !== null);
  assert.ok(contacts.length > 0 && contacts.every(s => s.animation === 'jumpSlash' && s.jumpMelee.jumpFrame === 6));
  results.combo = { stages: [1, 2, 3], landingFrames: contacts.length };

  await reset(); await page.keyboard.down('ArrowUp'); await page.waitForTimeout(80); await page.keyboard.press('z');
  await page.waitForFunction(() => window.__seolwol.snapshot().animation === 'jumpSlash');
  await page.keyboard.press('Escape'); const paused = await state(); await page.waitForTimeout(200);
  const frozen = await state();
  assert.equal(frozen.y, paused.y); assert.equal(frozen.attackTime, paused.attackTime);
  await page.keyboard.up('ArrowUp'); await page.keyboard.press('Escape');
  await page.waitForTimeout(50); await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.__seolwol.snapshot().airJumpsRemaining === 0);
  assert.equal((await state()).attackId, null, 'double jump still cancels the previous swing');
  await page.keyboard.press('z'); await page.waitForFunction(() => window.__seolwol.snapshot().animation === 'jumpSlash');
  assert.equal((await state()).jumpMelee.jumpFrame, 2);
  await page.screenshot({ path: 'test-results/jump-melee-double.png' });
  await page.keyboard.up('ArrowUp');

  // A stationary airborne hit must not freeze gravity.
  await reset(); await page.keyboard.down('ArrowRight'); await page.keyboard.down('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().x >= 753);
  await page.keyboard.up('ArrowRight'); await page.keyboard.up('Shift'); await page.waitForTimeout(180);
  assert.equal((await state()).vx, 0);
  await trace(); await page.keyboard.down('ArrowUp'); await page.waitForTimeout(30); await page.keyboard.press('z');
  await page.waitForFunction(() => window.__seolwol.snapshot().hits > 0);
  const hit = await state();
  assert.equal(hit.grounded, false); assert.equal(hit.hitStop, 0); assert.equal(hit.vx, 0);
  await page.screenshot({ path: 'test-results/jump-melee-hit.png' });
  await page.waitForTimeout(100); await page.keyboard.up('ArrowUp');
  const hitFrames = await endTrace();
  assert.ok(hitFrames.filter(s => !s.grounded).every(s => s.hitStop === 0));
  results.hit = { grounded: hit.grounded, hitStop: hit.hitStop, vx: hit.vx, health: hit.targets[0].health };

  const exactRecovery = await page.evaluate(async () => {
    const { CHARACTER } = await import('/src/game/assets.ts');
    const load = url => new Promise(resolve => { const image = new Image(); image.onload = () => resolve(image); image.src = url; });
    const attack = await load(CHARACTER.jumpSlash.url), jump = await load(CHARACTER.jump.url);
    if (attack.width !== 768 || attack.height !== 384 || CHARACTER.jumpSlash.data.frameCount !== 32) return false;
    const a = document.createElement('canvas'), b = document.createElement('canvas');
    a.width = b.width = 96; a.height = b.height = 96;
    const ac = a.getContext('2d'), bc = b.getContext('2d');
    for (let frame = 0; frame < 8; frame++) {
      ac.clearRect(0, 0, 96, 96); bc.clearRect(0, 0, 96, 96);
      ac.drawImage(attack, frame*96, 288, 96, 96, 0, 0, 96, 96);
      bc.drawImage(jump, frame*64, 0, 64, 96, 16, 0, 64, 96);
      const pixels = ac.getImageData(0, 0, 96, 96).data, original = bc.getImageData(0, 0, 96, 96).data;
      if (!pixels.every((value, index) => value === original[index])) return false;
    }
    return true;
  });
  assert.equal(exactRecovery, true); results.exactRecovery = true;

  await visit('village');
  await page.keyboard.down('ArrowRight'); await page.keyboard.down('Shift'); await page.waitForTimeout(300);
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(90); await page.keyboard.press('z');
  await page.waitForTimeout(100); const moving = await state();
  assert.equal(moving.animation, 'jumpSlash'); assert.equal(moving.vx, 250);
  assert.ok(moving.lighting.renderedShadows > 0);
  await page.screenshot({ path: 'test-results/jump-melee-village.png' });
  await reset(); await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(50);
  await page.keyboard.up('ArrowLeft'); await page.waitForTimeout(200);
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(80); await page.keyboard.press('z');
  await page.waitForFunction(() => window.__seolwol.snapshot().animation === 'jumpSlash');
  assert.equal((await state()).attackFacing, -1);
  await page.screenshot({ path: 'test-results/jump-melee-left.png' }); await reset();
  await page.getByRole('button', { name: '설정집', exact: true }).click();
  await page.getByRole('button', { name: '설월 상세 보기' }).click();
  await page.getByRole('tab', { name: '동작 애니메이션' }).click();
  await page.getByRole('button', { name: '점프 베기', exact: true }).click(); await page.waitForTimeout(230);
  assert.equal(await page.locator('#codex-animation').getAttribute('data-clip'), 'jumpSlash');
  assert.ok((await page.locator('#codex-animation').getAttribute('data-frame')).startsWith('jumpSlash-'));
  await page.screenshot({ path: 'test-results/jump-melee-codex.png' }); await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.setViewportSize({ width: 1280, height: 720 }); await reset();

  // Record real keyboard play, preserving full jump height and ground in the view.
  await page.evaluate(() => {
    const source = document.querySelector('#game canvas'), canvas = document.createElement('canvas');
    canvas.width = 1280; canvas.height = 720; const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
    const recorder = new MediaRecorder(canvas.captureStream(60), { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 6_000_000 });
    const r = { recorder, chunks: [], done: false, label: '점프 베기 · 전용 전신 도트', frames: 0 }; window.__jumpRecording = r;
    recorder.ondataavailable = e => { if (e.data.size) r.chunks.push(e.data); };
    recorder.onstop = async () => {
      const blob = new Blob(r.chunks, { type: 'video/webm' });
      r.data = await new Promise(resolve => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsDataURL(blob); }); r.done = true;
    };
    function draw() {
      if (r.done) return;
      ctx.drawImage(source, 0, 0, 640, 360, 0, 0, 1280, 720);
      ctx.fillStyle = '#161423e8'; ctx.fillRect(24, 20, 540, 56);
      ctx.fillStyle = '#eddee8'; ctx.font = '22px "Malgun Gothic",sans-serif'; ctx.fillText(r.label, 42, 56);
      r.frames++; requestAnimationFrame(draw);
    }
    recorder.start(); requestAnimationFrame(draw);
  });
  const label = text => page.evaluate(text => { window.__jumpRecording.label = text; }, text);
  const jumpStrike = async () => {
    await page.keyboard.down('ArrowUp'); await page.waitForTimeout(90); await page.keyboard.press('z');
    await page.waitForTimeout(210); await page.keyboard.up('ArrowUp'); await page.waitForTimeout(850);
  };
  await jumpStrike(); await jumpStrike();
  await label('달리다가 점프 베기 · 속도와 궤적 유지');
  await page.keyboard.down('ArrowRight'); await page.keyboard.down('Shift'); await page.waitForTimeout(300);
  await jumpStrike(); await page.keyboard.up('ArrowRight'); await page.keyboard.up('Shift'); await page.waitForTimeout(200);
  await label('이단점프 후 공중 3연격');
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(200); await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(60); await page.keyboard.down('ArrowUp'); await page.waitForTimeout(80);
  await page.keyboard.press('z'); await page.waitForTimeout(60); await page.keyboard.press('z');
  await page.waitForTimeout(60); await page.keyboard.press('z'); await page.waitForTimeout(90); await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(1100);
  await label('낙하 중 베기 → 지면에 닿은 뒤 착지');
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(300); await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(110); await page.keyboard.press('z'); await page.waitForTimeout(1000);
  await page.evaluate(() => window.__jumpRecording.recorder.stop());
  await page.waitForFunction(() => window.__jumpRecording.done);
  const recording = await page.evaluate(() => ({ data: window.__jumpRecording.data, frames: window.__jumpRecording.frames }));
  await fs.mkdir('recordings', { recursive: true });
  await fs.writeFile('recordings/jump-melee-v1.webm', Buffer.from(recording.data.split(',')[1], 'base64'));
  results.recordingFrames = recording.frames; assert.deepEqual(errors, []);
  await fs.writeFile('test-results/jump-melee-results.json', JSON.stringify({ ...results, errors }, null, 2));
  console.log(JSON.stringify({ ...results, errors }));
} finally { await browser?.close(); await server.close(); }
