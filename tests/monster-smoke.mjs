import { clickThrow } from './throw-input.mjs';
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
  const throwAtDummy = () => clickThrow(page, { x: 1350, y: 260 });
  const lastDamage = async () => (await snapshot()).damageNumbers.at(-1);
  const expectDamage = async (amount, style) => {
    const hit = await lastDamage();
    assert.equal(hit.amount, amount);
    assert.equal(hit.style, style);
    return hit;
  };
  const waitForMonsterHp = health => page.waitForFunction(expected => window.__seolwol.snapshot().monsters[0].health === expected, health);
  const waitForPlayerHurt = async () => {
    const hit = await page.waitForFunction(() => {
      const state = window.__seolwol.snapshot();
      return state.playerHp === 90 && state.hurt && state;
    });
    return hit.jsonValue();
  };
  const hp = page.getByRole('progressbar', { name: '플레이어 체력' });
  const revive = page.getByRole('button', { name: '허수아비 부활' });
  const reset = async () => {
    await page.keyboard.press('r');
    await page.waitForFunction(() => {
      const state = window.__seolwol.snapshot();
      return state.x === 1780 && state.playerHp === 100 && state.monsters[0].health === 60;
    });
  };

  const start = await snapshot();
  assert.equal(start.monsters.length, 2);
  assert.equal(start.monsters[0].maxHealth, 60);
  assert.equal(await revive.isDisabled(), true);
  await waitForMonsterHp(60);
  await page.screenshot({ path: 'test-results/monster/full-health.png' });

  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().facing === -1);
  await page.keyboard.up('ArrowLeft');
  await throwAtDummy();
  await waitForMonsterHp(52);
  const initialPopup = await expectDamage(8, 'shuriken');
  await page.waitForFunction(origin => {
    const popup = window.__seolwol.snapshot().damageNumbers[0];
    return popup && popup.x < origin.x - 4 && popup.y < origin.y - 4;
  }, initialPopup);
  await page.keyboard.press('Escape');
  const pausedPopup = await lastDamage();
  await page.waitForTimeout(140);
  assert.deepEqual(await lastDamage(), pausedPopup, 'damage numbers freeze during pause');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__seolwol.snapshot().damageNumbers.length === 0);
  assert.equal(await revive.isDisabled(), true, 'a wounded monster cannot be refilled by the revive stand');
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
  await expectDamage(12, 'melee');
  await page.keyboard.press('z');
  await page.waitForFunction(() => window.__seolwol.snapshot().queuedAttacks > 0);
  await page.keyboard.press('z');
  await waitForMonsterHp(32);
  await expectDamage(16, 'melee');
  await waitForMonsterHp(8);
  await expectDamage(24, 'finisher');
  const comboPopups = (await snapshot()).damageNumbers;
  assert.ok(comboPopups.length > 1, 'overlapping combo hits can be displayed together');
  assert.ok(new Set(comboPopups.map(hit => Math.round(hit.x))).size > 1, 'combo hits fan out');
  assert.equal((await snapshot()).hits, 3, 'each melee swing damages the monster once');
  await page.waitForFunction(() => document.getElementById('action').textContent === '3격');
  await page.waitForFunction(() => window.__seolwol.snapshot().damageNumbers.at(-1)?.age >= 0.1);
  await page.screenshot({ path: 'test-results/monster/low-health.png' });
  await page.waitForFunction(() => window.__seolwol.snapshot().attackId === null);
  await throwAtDummy();
  await waitForMonsterHp(0);
  assert.equal(await revive.isEnabled(), true);
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1354);
  await page.keyboard.up('ArrowLeft');
  await page.waitForTimeout(300);
  assert.equal(await hp.getAttribute('aria-valuenow'), '100', 'defeated monsters stop causing contact damage');
  assert.equal((await snapshot()).monsters[0].health, 0);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__seolwol.snapshot().x > 1415);
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => window.__seolwol.snapshot().vx === 0);
  await page.getByRole('button', { name: '체력 −10' }).click();
  const beforeRevive = await snapshot();
  await page.screenshot({ path: 'test-results/monster/revive-ready.png' });
  await page.setViewportSize({ width: 320, height: 640 });
  const standLabel = button => button.evaluate(node => {
    const { left, right } = node.previousElementSibling.getBoundingClientRect();
    return { left, right };
  });
  const reviveLabel = await standLabel(revive);
  const healLabel = await standLabel(page.getByRole('button', { name: '체력 +10' }));
  await page.locator('.game-shell').screenshot({ path: 'test-results/monster/revive-mobile.png' });
  assert.ok(reviveLabel.left >= 0 && reviveLabel.right <= healLabel.left,
    `stand labels fit at 320px (${JSON.stringify({ reviveLabel, healLabel })})`);
  await revive.click();
  await waitForMonsterHp(60);
  const afterRevive = await snapshot();
  assert.equal(afterRevive.monsters.length, 2);
  assert.equal(afterRevive.monsters[0].x, beforeRevive.monsters[0].x);
  assert.equal(afterRevive.monsters[0].y, beforeRevive.monsters[0].y);
  assert.equal(afterRevive.x, beforeRevive.x);
  assert.equal(afterRevive.playerHp, 90);
  assert.equal(await revive.isDisabled(), true);
  await page.setViewportSize({ width: 1280, height: 720 });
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
  const groundHurt = await waitForPlayerHurt();
  assert.equal(groundHurt.grounded, true);
  assert.equal(groundHurt.vx, -250, 'contact preserves sprint speed');
  assert.equal(groundHurt.renderTexture, 'hurt');
  assert.ok(groundHurt.hurt.frame <= 2 && groundHurt.hurt.offsetX > 0 && groundHurt.hurt.offsetX <= 5);
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1362);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.up('Shift');
  assert.equal(await hp.getAttribute('aria-valuenow'), '90');
  await page.waitForFunction(() => {
    const { hurt, playerHp, renderTexture } = window.__seolwol.snapshot();
    return playerHp === 90 && renderTexture === 'hurt'
      && hurt?.frame === 1 && hurt.ageMs >= 64 && hurt.flash === 0 && hurt.offsetX === 5;
  });
  await page.waitForFunction(() => {
    const { hurt } = window.__seolwol.snapshot();
    return hurt?.frame === 2 && hurt.offsetX < 5;
  });
  await page.waitForFunction(() => window.__seolwol.snapshot().hurt === null);
  assert.equal(await hp.getAttribute('aria-valuenow'), '90', 'continuous overlap respects the damage cooldown');
  await page.waitForFunction(() => window.__seolwol.snapshot().playerHp === 80);
  await page.keyboard.press('Escape');
  const pausedHp = (await snapshot()).playerHp;
  await page.waitForTimeout(800);
  assert.equal((await snapshot()).playerHp, pausedHp, 'contact does not tick during pause');
  await reset();
  assert.equal(await hp.getAttribute('aria-valuenow'), '100');
  assert.equal((await snapshot()).hurt, null);
  assert.equal((await snapshot()).damageNumbers.length, 0);

  await page.keyboard.down('Shift');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1410);
  await page.keyboard.down('ArrowUp');
  const airHurt = await waitForPlayerHurt();
  assert.equal(airHurt.grounded, false);
  assert.equal(airHurt.vx, -250);
  assert.ok(airHurt.vy < 0, 'the jump continues rising through contact');
  assert.equal(airHurt.renderTexture, 'hurt');
  assert.ok(airHurt.hurt.frame >= 3 && airHurt.hurt.frame <= 5);
  await clickThrow(page);
  await page.waitForFunction(() => window.__seolwol.snapshot().shurikens.emitted === 1);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.up('Shift');
  await reset();

  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().facing === -1);
  await page.keyboard.up('ArrowLeft');
  for (let count = 1; count <= 8; count++) {
    await throwAtDummy();
    await page.waitForFunction(emitted => {
      const state = window.__seolwol.snapshot();
      return state.shurikens.emitted === emitted && state.throwTime === null;
    }, count);
  }
  await waitForMonsterHp(0);
  await expectDamage(4, 'shuriken');

  const chop = () => page.evaluate(() => window.__seolwol.snapshot().monsters.find(monster => monster.kind === 'chopDummy'));
  const waitForChop = phase => page.waitForFunction(expected =>
    window.__seolwol.snapshot().monsters.some(monster => monster.kind === 'chopDummy' && monster.phase === expected), phase);
  const approachChop = async () => {
    await reset();
    await page.keyboard.down('Shift');
    await page.keyboard.down('ArrowLeft');
    await waitForChop('windup');
    assert.equal((await chop()).facing, 1);
    assert.equal((await snapshot()).playerHp, 90, 'the contact tester is the only damage before the chop');
  };
  await approachChop();
  assert.equal((await chop()).frame, 1);
  await page.keyboard.up('Shift');
  await page.waitForFunction(() => window.__seolwol.snapshot().x < 1155);
  await page.keyboard.up('ArrowLeft');
  await page.screenshot({ path: 'test-results/monster/chop-windup.png' });
  await page.waitForFunction(() => window.__seolwol.snapshot().playerHp === 75);
  await waitForChop('recovery');
  assert.equal((await chop()).frame, 3);
  await page.screenshot({ path: 'test-results/monster/chop-recovery.png' });
  assert.equal((await snapshot()).playerHp, 75, 'one chop only deals 15 damage');
  await page.keyboard.press('z');
  await page.waitForFunction(() =>
    window.__seolwol.snapshot().monsters.some(monster => monster.kind === 'chopDummy' && monster.health === 48 && monster.phase === 'recovery'));

  await approachChop();
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.down('ArrowRight');
  await waitForChop('strike');
  assert.equal((await chop()).frame, 2);
  await page.screenshot({ path: 'test-results/monster/chop-evade.png' });
  await waitForChop('recovery');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('Shift');
  assert.equal((await snapshot()).playerHp, 90, 'running out of the warned area avoids the chop');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__seolwol.snapshot().facing === -1);
  await page.keyboard.up('ArrowLeft');
  await throwAtDummy();
  await waitForMonsterHp(52);
  const still = await expectDamage(8, 'shuriken');
  await page.waitForTimeout(120);
  const later = await lastDamage();
  assert.deepEqual([later.x, later.y, later.scale], [still.x, still.y, 1]);
  await reset();
  await page.keyboard.down('Shift');
  await page.keyboard.down('ArrowLeft');
  const reducedHurt = await waitForPlayerHurt();
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.up('Shift');
  assert.equal(reducedHurt.hurt.frame, 1);
  assert.equal(reducedHurt.hurt.flash, 0);
  assert.equal(reducedHurt.hurt.offsetX, 0);
  assert.deepEqual(errors, []);
  console.log('Verified monster controls, player hurt, chop phases, damage, and dodging outside its reach.');
} finally {
  await browser?.close();
  await server.close();
}
