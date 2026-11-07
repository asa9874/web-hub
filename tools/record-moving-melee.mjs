import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5194, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:5194/?map=village', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  await page.waitForTimeout(500);
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(300);
  await page.evaluate(() => {
    const source = document.querySelector('#game canvas');
    const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720;
    const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
    const recorder = new MediaRecorder(canvas.captureStream(60), { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 6_000_000 });
    const recording = { recorder, chunks: [], done: false, label: '걸으며 베기 · 전용 전신 애니메이션', samples: [] };
    window.__movingMeleeRecording = recording;
    recorder.ondataavailable = event => { if (event.data.size) recording.chunks.push(event.data); };
    recorder.onstop = async () => {
      const blob = new Blob(recording.chunks, { type: 'video/webm' });
      recording.data = await new Promise(resolve => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsDataURL(blob); });
      recording.done = true;
    };
    function draw() {
      if (recording.done) return;
      const state = window.__seolwol.snapshot();
      ctx.drawImage(source, 0, 0, 640, 360, 0, 0, 1280, 720);
      ctx.fillStyle = '#161423e8'; ctx.fillRect(24, 20, 525, 76);
      ctx.fillStyle = '#eddee8'; ctx.font = '22px "Malgun Gothic",sans-serif'; ctx.fillText(recording.label, 42, 51);
      ctx.fillStyle = '#c6b7cc'; ctx.font = '16px "Malgun Gothic",sans-serif';
      ctx.fillText(`이동 ${Math.abs(state.vx).toFixed(0)} px/s  ·  ${state.attackStage ? `${state.attackStage}격` : '이동 중'}`, 42, 79);
      recording.samples.push({ x: state.x, vx: state.vx, animation: state.animation, frame: state.frame });
      requestAnimationFrame(draw);
    }
    recorder.start(); requestAnimationFrame(draw);
  });
  const label = text => page.evaluate(text => { window.__movingMeleeRecording.label = text; }, text);
  const combo = async () => {
    await page.keyboard.press('z'); await page.waitForTimeout(70);
    await page.keyboard.press('z'); await page.waitForTimeout(70);
    await page.keyboard.press('z'); await page.waitForTimeout(1150);
  };
  await combo(); await page.waitForTimeout(250); await combo();
  await label('달리며 베기 · 전용 전신 애니메이션');
  await page.keyboard.down('Shift'); await page.waitForTimeout(300);
  await combo(); await page.waitForTimeout(250); await combo();
  await label('공격하면서 걷기 ↔ 달리기 전환');
  await page.keyboard.press('z'); await page.waitForTimeout(60);
  await page.keyboard.up('Shift'); await page.waitForTimeout(90); await page.keyboard.press('z');
  await page.waitForTimeout(90); await page.keyboard.down('Shift'); await page.keyboard.press('z');
  await page.waitForTimeout(1100);
  await label('이동 방향 전환 · 공격과 발걸음은 독립');
  await page.keyboard.press('z'); await page.waitForTimeout(50);
  await page.keyboard.up('ArrowRight'); await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(110); await page.keyboard.press('z');
  await page.waitForTimeout(90); await page.keyboard.press('z'); await page.waitForTimeout(1100);
  await combo();
  await page.keyboard.up('ArrowLeft'); await page.keyboard.up('Shift'); await page.waitForTimeout(300);
  await page.evaluate(() => window.__movingMeleeRecording.recorder.stop());
  await page.waitForFunction(() => window.__movingMeleeRecording.done);
  const recording = await page.evaluate(() => ({ data: window.__movingMeleeRecording.data, samples: window.__movingMeleeRecording.samples }));
  if (errors.length) throw new Error(errors.join('\n'));
  await fs.mkdir('recordings', { recursive: true });
  await fs.mkdir('test-results', { recursive: true });
  await fs.writeFile('recordings/moving-melee-v2.webm', Buffer.from(recording.data.split(',')[1], 'base64'));
  await fs.writeFile('test-results/moving-melee-recording.json', JSON.stringify({ frames: recording.samples.length, errors }));
  console.log(JSON.stringify({ path: 'recordings/moving-melee-v2.webm', frames: recording.samples.length, errors }));
} finally { await browser?.close(); await server.close(); }
