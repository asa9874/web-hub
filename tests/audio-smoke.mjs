import { clickThrow } from './throw-input.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const origin = 'http://127.0.0.1:5200';
const server = await createServer({ server: { host: '127.0.0.1', port: 5200, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  await page.addInitScript(() => {
    window.audioCalls = [];
    window.audioStarts = [];
    const tracks = [];
    window.Audio = new Proxy(window.Audio, {
      construct(target, args) {
        const track = Reflect.construct(target, args);
        tracks.push(track);
        return track;
      },
    });
    window.musicTrack = () => tracks.find(track => track.src.includes('moonlit-village'));
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args);
      if (this.buffer) window.audioStarts.push({ duration: this.buffer.duration, state: this.context.state });
    };
  });

  const enter = async map => {
    await page.goto(`${origin}/?map=${map}`);
    await page.waitForFunction(() => window.__seolwol?.snapshot().ready && document.getElementById('loading').hidden);
    await page.evaluate(async () => {
      const { GameSfx } = await import('/src/game/gameSfx.ts');
      const play = GameSfx.prototype.play;
      GameSfx.prototype.play = function (cue, volume, rate) {
        window.effectsManager = this.scene.sound;
        const started = play.call(this, cue, volume, rate);
        window.audioCalls.push({ cue, volume, rate, started, channelVolume: this.scene.sound.volume });
        return started;
      };
    });
  };
  const calls = () => page.evaluate(() => window.audioCalls);
  const waitForCue = (cue, since = 0) => page.waitForFunction(({ cue, since }) =>
    window.audioCalls.slice(since).some(sound => sound.cue === cue), { cue, since });
  const leftTo = async x => {
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(x => window.__seolwol.snapshot().x < x, x);
    await page.keyboard.up('ArrowLeft');
    await page.waitForFunction(() => window.__seolwol.snapshot().vx === 0);
  };

  await enter('plain');
  await leftTo(1708);
  const walking = (await calls()).filter(sound => sound.cue === 'earth');
  assert.ok(walking.length >= 2 && walking.every(sound => sound.rate === 0.98), 'keyboard unlocks walking audio');
  assert.ok(walking.every(sound => Math.abs(sound.channelVolume - 0.3) < 0.001), 'fresh sessions use the quieter effects volume');
  await page.keyboard.down('Shift');
  await leftTo(1600);
  await page.keyboard.up('Shift');
  assert.ok((await calls()).some(sound => sound.cue === 'earth' && sound.rate === 1.08), 'running has a stronger footfall');
  const beforeJump = (await calls()).length;
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => !window.__seolwol.snapshot().grounded);
  await page.keyboard.up('ArrowUp');
  await page.waitForFunction(() => window.__seolwol.snapshot().grounded);
  assert.deepEqual((await calls()).slice(beforeJump).map(sound => [sound.cue, sound.rate]), [['earth', 0.84]]);

  const beforeClick = (await calls()).length;
  await page.getByRole('button', { name: '체력 −10' }).click();
  assert.deepEqual((await calls()).slice(beforeClick).map(sound => sound.cue), ['ui']);
  await page.keyboard.press('r');
  await page.waitForFunction(() => window.__seolwol.snapshot().x === 1780);
  const beforeMiss = (await calls()).length;
  await page.keyboard.press('z');
  await waitForCue('slash', beforeMiss);
  await page.waitForFunction(() => window.__seolwol.snapshot().attackId === null);
  assert.deepEqual((await calls()).slice(beforeMiss).map(sound => sound.cue), ['slash'], 'a missed swing plays once and has no impact');

  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().facing === -1);
  await page.keyboard.up('ArrowLeft');
  const beforeThrow = (await calls()).length;
  await clickThrow(page, { x: 1350, y: 260 });
  await waitForCue('shurikenHit', beforeThrow);
  assert.deepEqual((await calls()).slice(beforeThrow).map(sound => sound.cue), ['throw', 'shurikenHit']);

  await page.keyboard.press('r');
  await page.waitForFunction(() => window.__seolwol.snapshot().x === 1780);
  await page.keyboard.down('Shift');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1450);
  await page.keyboard.up('Shift');
  await leftTo(1402);
  const beforeCombo = (await calls()).length;
  await page.keyboard.press('z');
  await page.waitForFunction(() => window.__seolwol.snapshot().monsters[0].health === 48);
  await page.keyboard.press('z');
  await page.waitForFunction(() => window.__seolwol.snapshot().queuedAttacks > 0);
  await page.keyboard.press('z');
  await page.waitForFunction(() => window.__seolwol.snapshot().monsters[0].health === 8);
  assert.deepEqual((await calls()).slice(beforeCombo).map(sound => sound.cue),
    ['slash', 'hit', 'slash', 'hit', 'slash', 'finisher']);

  const beforeHurt = (await calls()).length;
  await leftTo(1353);
  await waitForCue('hurt', beforeHurt);
  assert.equal((await calls()).slice(beforeHurt).filter(sound => sound.cue === 'hurt').length, 1);
  const beforeChop = (await calls()).length;
  await leftTo(1149);
  await waitForCue('chop', beforeChop);
  assert.equal((await calls()).slice(beforeChop).filter(sound => sound.cue === 'chop').length, 1);
  const cues = await calls();
  const starts = await page.evaluate(() => window.audioStarts);
  assert.ok(cues.every(sound => sound.started), 'every effect is loaded and starts playback');
  assert.equal(starts.length, cues.length, 'one decoded Web Audio source per cue');
  assert.ok(starts.every(sound => sound.state === 'running' && sound.duration > 0));

  await enter('village');
  await page.keyboard.down('Shift');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 1470);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('Shift');
  const village = await calls();
  assert.ok(village.some(sound => sound.cue === 'stone' && sound.started));
  assert.ok(village.some(sound => sound.cue === 'wood' && sound.started));

  await page.waitForFunction(() => window.musicTrack()?.volume === 0.18 && !window.musicTrack().paused);
  await page.keyboard.press('Escape');
  const musicVolume = page.getByRole('slider', { name: '배경음' });
  const effectsVolume = page.getByRole('slider', { name: '효과음' });
  assert.equal(await musicVolume.inputValue(), '18');
  assert.equal(await effectsVolume.inputValue(), '30');
  await fs.mkdir('test-results/audio', { recursive: true });
  await page.locator('.game-shell').screenshot({ path: 'test-results/audio/pause-volume.png' });
  await musicVolume.press('ArrowLeft');
  assert.equal(await musicVolume.inputValue(), '17');
  assert.equal(await page.evaluate(() => window.musicTrack().volume), 0.17);
  await musicVolume.press('Home');
  assert.equal(await page.evaluate(() => window.musicTrack().volume), 0);
  assert.equal(await page.evaluate(() => window.musicTrack().paused), false, 'muting preserves the running track');
  for (let step = 0; step < 17; step++) await musicVolume.press('ArrowRight');
  const beforeVolume = (await calls()).length;
  await effectsVolume.press('ArrowLeft');
  assert.equal(await effectsVolume.inputValue(), '29');
  assert.equal(await effectsVolume.getAttribute('aria-valuetext'), '29%');
  await waitForCue('ui', beforeVolume);
  await page.waitForFunction(() => Math.abs(window.effectsManager.volume - 0.29) < 0.001);
  await effectsVolume.press('Escape');
  await page.waitForFunction(() => !window.__seolwol.snapshot().paused);

  await enter('plain');
  await page.keyboard.press('Escape');
  assert.equal(await musicVolume.inputValue(), '17', 'music preference survives a reload');
  assert.equal(await effectsVolume.inputValue(), '29', 'effects preference survives a reload');
  await page.setViewportSize({ width: 320, height: 640 });
  const bounds = await page.locator('.game-shell').boundingBox();
  for (const control of [musicVolume, effectsVolume, page.locator('#resume-button'), page.locator('#reset-button')]) {
    const box = await control.boundingBox();
    assert.ok(box && bounds && box.x >= bounds.x && box.x + box.width <= bounds.x + bounds.width &&
      box.y >= bounds.y && box.y + box.height <= bounds.y + bounds.height, 'pause controls fit on a narrow screen');
  }
  await page.locator('.game-shell').screenshot({ path: 'test-results/audio/pause-volume-mobile.png' });
  assert.deepEqual(errors, []);
  console.log(`Verified ${starts.length} sound starts, both live volume controls, reload persistence, and mobile fit.`);
} finally {
  await browser?.close();
  await server.close();
}
