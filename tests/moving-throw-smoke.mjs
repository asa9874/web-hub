import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5199, strictPort: true }, logLevel: 'error' });
await server.listen(); let browser;
const errors = [], results = {};
await fs.mkdir('test-results', { recursive: true });
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    if (response.url().includes('/seolwol-throw-variants-v1/')) errors.push('unused 2/3 throw motion loaded');
  });
  const visit = async map => {
    await page.goto(`http://127.0.0.1:5199/?map=${map}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  };
  const state = () => page.evaluate(() => window.__seolwol.snapshot());
  const reset = async () => {
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Shift']) await page.keyboard.up(key);
    await page.keyboard.press('r'); await page.waitForTimeout(100);
  };
  const trace = () => page.evaluate(() => {
    window.__movingThrowTrace = { active: true, frames: [], images: {} };
    function sample() {
      const t = window.__movingThrowTrace; if (!t.active) return;
      const s = window.__seolwol.snapshot(); t.frames.push(s);
      if (s.movingThrow?.throwFrame === 3 && !t.images[s.animation]) t.images[s.animation] = document.querySelector('#game canvas').toDataURL();
      requestAnimationFrame(sample);
    } requestAnimationFrame(sample);
  });
  const endTrace = () => page.evaluate(() => { window.__movingThrowTrace.active = false; return window.__movingThrowTrace; });
  const volley = async count => {
    const emitted = (await state()).shurikens.emitted; await page.keyboard.press('x');
    for (let i = 0; i < count - 1; i++) {
      await page.waitForFunction(() => { const s = window.__seolwol.snapshot(); return s.throwTime >= .1 && !s.queuedThrow; });
      await page.keyboard.press('x');
      await page.waitForFunction(() => { const s = window.__seolwol.snapshot(); return s.throwTime !== null && s.throwTime < .08; });
    }
    await page.waitForFunction(total => { const s = window.__seolwol.snapshot(); return s.throwTime === null && s.shurikens.emitted === total; }, emitted + count);
  };
  const saveImages = async images => { for (const [key, data] of Object.entries(images)) await fs.writeFile(`test-results/moving-${key}.png`, Buffer.from(data.split(',')[1], 'base64')); };
  await visit('village');
  for (const running of [false, true]) {
    await reset(); await page.keyboard.down('ArrowRight'); if (running) await page.keyboard.down('Shift');
    await page.waitForTimeout(300); await trace(); await volley(8); await page.waitForTimeout(60);
    const t = await endTrace(), active = t.frames.filter(s => s.throwTime !== null);
    assert.ok(active.length > 20);
    assert.ok(active.every(s => s.vx === (running ? 250 : 105) && s.hitStop === 0));
    assert.ok(active.every(s => s.animation === (running ? 'runThrow' : 'walkThrow')));
    assert.ok(active.every(s => s.movingThrow.motionFrame === Math.floor(s.stridePhase*8)%8));
    assert.equal(new Set(active.map(s => s.movingThrow.motionFrame)).size, 8);
    assert.ok(t.frames.some(s => s.queuedThrow));
    results[running ? 'run' : 'walk'] = { speed: active[0].vx, gaitFrames: 8, emitted: 8 };
    await saveImages(t.images);
  }

  await reset(); await trace(); await page.keyboard.down('ArrowUp'); await page.waitForTimeout(80);
  await page.keyboard.press('x'); await page.waitForTimeout(120); await page.keyboard.press('x');
  await page.waitForTimeout(100); await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(80); await page.keyboard.press('x'); await page.waitForTimeout(150); await page.keyboard.press('x');
  await page.waitForTimeout(650);
  const jumping = await endTrace(), air = jumping.frames.filter(s => !s.grounded && s.throwTime !== null);
  assert.ok(air.every(s => s.animation === 'jumpThrow' && s.movingThrow.motionFrame < 5 && s.hitStop === 0));
  for (const phase of [2, 3, 4]) assert.ok(air.some(s => s.movingThrow.motionFrame === phase), `air phase ${phase}`);
  const contact = jumping.frames.filter(s => s.grounded && s.landTimer > 0 && s.throwTime !== null);
  assert.ok(contact.every(s => s.animation === 'jumpThrow' && s.movingThrow.motionFrame === 6));
  results.jump = { phases: [...new Set(air.map(s => s.movingThrow.motionFrame))], landingFrames: contact.length };
  await saveImages(jumping.images);

  await reset(); await page.keyboard.down('ArrowRight'); await page.keyboard.down('Shift'); await page.waitForTimeout(300);
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(80); await page.keyboard.press('x');
  await page.waitForFunction(() => window.__seolwol.snapshot().animation === 'jumpThrow');
  assert.equal((await state()).vx, 250);
  await page.keyboard.press('Escape'); const paused = await state(); await page.waitForTimeout(150);
  assert.equal((await state()).y, paused.y); assert.equal((await state()).throwTime, paused.throwTime);
  await page.keyboard.up('ArrowRight'); await page.keyboard.up('Shift'); await page.keyboard.up('ArrowUp'); await page.keyboard.press('Escape');
  await page.keyboard.down('ArrowUp'); await page.waitForFunction(() => window.__seolwol.snapshot().airJumpsRemaining === 0);
  assert.equal((await state()).throwTime, null, 'double jump clears the old throw');
  await page.keyboard.press('x'); await page.waitForFunction(() => window.__seolwol.snapshot().animation === 'jumpThrow');
  await page.keyboard.up('ArrowUp');

  await reset(); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(300); await page.keyboard.press('x');
  await page.waitForFunction(() => window.__seolwol.snapshot().throwTime >= .025);
  await page.keyboard.up('ArrowRight'); await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().vx === -105);
  const reversed = await state();
  assert.equal(reversed.throwFacing, 1); assert.equal(reversed.movingThrow.reversed, true);
  await page.screenshot({ path: 'test-results/moving-throw-reverse.png' });

  results.originalFrames = await page.evaluate(async () => {
    const { CHARACTER } = await import('/src/game/assets.ts');
    const load = url => new Promise(resolve => { const i = new Image(); i.onload = () => resolve(i); i.src = url; });
    const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = 96; a.height = b.height = 96;
    const ac = a.getContext('2d'), bc = b.getContext('2d');
    for (const action of ['walk', 'run', 'jump']) {
      const asset = CHARACTER[`${action}Throw`], sheet = await load(asset.url), base = await load(CHARACTER[action].url);
      if (sheet.width !== 768 || sheet.height !== 576 || asset.data.frameCount !== 48) return false;
      for (const throwFrame of [0, 5]) for (let phase = 0; phase < 8; phase++) {
        ac.clearRect(0, 0, 96, 96); bc.clearRect(0, 0, 96, 96);
        ac.drawImage(sheet, phase*96, throwFrame*96, 96, 96, 0, 0, 96, 96); bc.drawImage(base, phase*64, 0, 64, 96, 16, 0, 64, 96);
        const pixels = ac.getImageData(0, 0, 96, 96).data, original = bc.getImageData(0, 0, 96, 96).data;
        if (!pixels.every((v, i) => v === original[i])) return false;
      }
    } return true;
  });
  assert.equal(results.originalFrames, true);
  await visit('training'); await page.keyboard.down('ArrowRight'); await page.keyboard.down('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().x >= 730);
  await trace(); await page.keyboard.press('x'); await page.waitForFunction(() => window.__seolwol.snapshot().hits > 0);
  await page.waitForTimeout(120); const hitTrace = await endTrace();
  assert.ok(hitTrace.frames.every(s => s.vx === 250 && s.hitStop === 0));
  results.movingHit = { speed: 250, hitStop: 0, health: (await state()).targets[0].health };

  await visit('village'); await page.getByRole('button', { name: '설정집', exact: true }).click();
  await page.getByRole('button', { name: '설월 상세 보기' }).click(); await page.getByRole('tab', { name: '동작 애니메이션' }).click();
  for (const [label, key] of [['걸으며 표창', 'walkThrow'], ['달리며 표창', 'runThrow'], ['점프 표창', 'jumpThrow']]) {
    await page.getByRole('button', { name: label, exact: true }).click(); await page.waitForTimeout(200);
    assert.ok((await page.locator('#codex-animation').getAttribute('data-frame')).startsWith(key));
  }
  await page.screenshot({ path: 'test-results/moving-throw-codex.png' }); await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.setViewportSize({ width: 1280, height: 720 }); await reset();

  await page.evaluate(() => {
    const source = document.querySelector('#game canvas'), canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720;
    const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
    const recorder = new MediaRecorder(canvas.captureStream(60), { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 6_000_000 });
    const r = { recorder, chunks: [], done: false, label: '걸으며 표창 · 발걸음과 속도 유지' }; window.__movingThrowRecording = r;
    recorder.ondataavailable = e => { if (e.data.size) r.chunks.push(e.data); };
    recorder.onstop = async () => { const blob = new Blob(r.chunks, { type: 'video/webm' });
      r.data = await new Promise(resolve => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsDataURL(blob); }); r.done = true; };
    function draw() {
      if (r.done) return; ctx.drawImage(source, 0, 0, 640, 360, 0, 0, 1280, 720);
      const s = window.__seolwol.snapshot(); ctx.fillStyle = '#161423e8'; ctx.fillRect(24, 20, 590, 76);
      ctx.fillStyle = '#eddee8'; ctx.font = '22px "Malgun Gothic",sans-serif'; ctx.fillText(r.label, 42, 52);
      ctx.fillStyle = '#c6b7cc'; ctx.font = '16px "Malgun Gothic",sans-serif'; ctx.fillText(`이동 ${Math.abs(s.vx).toFixed(0)} px/s · 기본 손목 투척 3배속`, 42, 79);
      requestAnimationFrame(draw);
    } recorder.start(); requestAnimationFrame(draw);
  });
  const label = text => page.evaluate(text => { window.__movingThrowRecording.label = text; }, text);
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(250); await volley(6); await page.waitForTimeout(300);
  await label('달리며 표창 · 전용 전신 애니메이션'); await page.keyboard.down('Shift'); await page.waitForTimeout(300);
  await volley(6); await page.waitForTimeout(200);
  await label('달리기 점프 표창 · 점프 궤적 유지'); await page.keyboard.down('ArrowUp'); await page.waitForTimeout(80);
  await page.keyboard.press('x'); await page.waitForTimeout(120); await page.keyboard.press('x');
  await page.waitForTimeout(100); await page.keyboard.up('ArrowUp'); await page.waitForTimeout(80); await page.keyboard.press('x');
  await page.waitForTimeout(550); await page.keyboard.up('ArrowRight'); await page.keyboard.up('Shift'); await page.waitForTimeout(250);
  await label('이단점프 후 표창 · 상승·낙하 자세 연결');
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(180); await page.keyboard.up('ArrowUp'); await page.waitForTimeout(50);
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(80); await page.keyboard.press('x');
  await page.waitForTimeout(120); await page.keyboard.press('x'); await page.waitForTimeout(100); await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(90); await page.keyboard.press('x'); await page.waitForTimeout(900);
  await page.evaluate(() => window.__movingThrowRecording.recorder.stop()); await page.waitForFunction(() => window.__movingThrowRecording.done);
  const data = await page.evaluate(() => window.__movingThrowRecording.data); await fs.mkdir('recordings', { recursive: true });
  await fs.writeFile('recordings/moving-throw-v1.webm', Buffer.from(data.split(',')[1], 'base64'));
  assert.deepEqual(errors, []); await fs.writeFile('test-results/moving-throw-results.json', JSON.stringify({ ...results, errors }, null, 2));
  console.log(JSON.stringify({ ...results, errors }));
} finally { await browser?.close(); await server.close(); }
