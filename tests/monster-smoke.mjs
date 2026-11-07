import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5197, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
try {
  await fs.mkdir('test-results/monster', { recursive: true });
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  await page.goto('http://127.0.0.1:5197/?map=plain');
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready && document.getElementById('loading').hidden);

  const snapshot = () => page.evaluate(() => window.__seolwol.snapshot());
  const waitForMonsterHp = health => page.waitForFunction(expected => window.__seolwol.snapshot().monsters[0].health === expected, health);
  const hp = page.getByRole('progressbar', { name: '플레이어 체력' });
  const reset = async () => {
    await page.keyboard.press('r');
    await page.waitForFunction(() => {
      const state = window.__seolwol.snapshot();
      return state.x === 1780 && state.playerHp === 100 && state.monsters[0].health === 60;
    });
  };

  const start = await snapshot();
  assert.equal(start.monsters.length, 1);
  assert.equal(start.monsters[0].maxHealth, 60);
  await waitForMonsterHp(60);
  await page.screenshot({ path: 'test-results/monster/full-health.png' });

  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().facing === -1);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.press('x');
  await waitForMonsterHp(52);
  assert.equal((await snapshot()).playerHp, 100, 'a ranged hit does not require touching the monster');
  await reset();

  await page.keyboard.down('Shift');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1450);
  await page.keyboard.up('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1402);
  await page.keyboard.up('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().vx === 0);
  const swordRange = await snapshot();
  assert.ok(swordRange.x > 1373 && swordRange.x < 1419);
  assert.equal(swordRange.playerHp, 100);
  await page.keyboard.press('z');
  await waitForMonsterHp(48);
  await page.keyboard.press('z');
  await page.waitForFunction(() => window.__seolwol.snapshot().queuedAttacks > 0);
  await page.keyboard.press('z');
  await waitForMonsterHp(32);
  await waitForMonsterHp(8);
  assert.equal((await snapshot()).hits, 3, 'each melee swing damages the monster once');
  await page.waitForFunction(() => document.getElementById('action').textContent === '3격');
  await page.screenshot({ path: 'test-results/monster/low-health.png' });
  await page.waitForFunction(() => window.__seolwol.snapshot().attackId === null);
  await page.keyboard.press('x');
  await waitForMonsterHp(0);
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1354);
  await page.keyboard.up('ArrowLeft');
  await page.waitForTimeout(300);
  assert.equal(await hp.getAttribute('aria-valuenow'), '100', 'defeated monsters stop causing contact damage');
  assert.equal((await snapshot()).monsters[0].health, 0);
  await reset();

  await page.keyboard.down('Shift');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1450);
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1315);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.up('Shift');
  assert.equal((await snapshot()).playerHp, 100, 'jumping above the monster avoids contact damage');
  await reset();

  await page.keyboard.down('Shift');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1362);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.up('Shift');
  assert.equal(await hp.getAttribute('aria-valuenow'), '90');
  await page.waitForTimeout(250);
  assert.equal(await hp.getAttribute('aria-valuenow'), '90', 'continuous overlap respects the damage cooldown');
  await page.waitForFunction(() => window.__seolwol.snapshot().playerHp === 80);
  await page.keyboard.press('Escape');
  const pausedHp = (await snapshot()).playerHp;
  await page.waitForTimeout(800);
  assert.equal((await snapshot()).playerHp, pausedHp, 'contact does not tick during pause');
  await reset();
  assert.equal(await hp.getAttribute('aria-valuenow'), '100');
  assert.deepEqual(errors, []);
  console.log('Verified shuriken 8, combo 12/16/24, death, contact damage 10, cooldown, pause and reset.');
} finally {
  await browser?.close();
  await server.close();
}
