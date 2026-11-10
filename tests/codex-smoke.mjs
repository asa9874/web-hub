import { clickSlash } from './melee-input.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5176, strictPort: true }, logLevel: 'error' });
await server.listen();
let browser;
const errors = [];
await fs.mkdir('test-results', { recursive: true });
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('http://127.0.0.1:5176/?map=training', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__seolwol?.snapshot().ready);
  const snapshot = () => page.evaluate(() => window.__seolwol.snapshot());
  const book = page.locator('.codex-dialog');
  await page.getByRole('button', { name: '일시정지', exact: true }).click();
  await page.getByRole('button', { name: '설정집 보기', exact: true }).click();
  assert.equal((await snapshot()).paused, true);
  await page.getByRole('button', { name: '설월 상세 보기' }).waitFor();
  await page.waitForFunction(() => document.querySelector('.codex-character img').complete && document.querySelector('.codex-character img').naturalWidth > 0);
  await page.screenshot({ path: 'test-results/codex-collection.png' });
  await page.getByRole('button', { name: '설월 상세 보기' }).click();
  assert.equal(await page.getByRole('tab', { name: '설정 텍스트' }).getAttribute('aria-selected'), 'true');
  assert.ok((await page.locator('#codex-profile').innerText()).includes('토끼귀를 제외한'));
  const portraitCentered = await page.locator('.codex-side-art').evaluate(container => {
    const parent = container.getBoundingClientRect();
    const image = container.querySelector('img').getBoundingClientRect();
    return Math.abs((parent.left + parent.right) / 2 - (image.left + image.right) / 2) < 1;
  });
  assert.equal(portraitCentered, true);
  await page.screenshot({ path: 'test-results/codex-profile.png' });
  const frozen = await snapshot();
  await page.locator('#codex-profile').focus();
  await page.keyboard.down('d');
  await clickSlash(page);
  await page.keyboard.press('r');
  await page.waitForTimeout(200);
  await page.keyboard.up('d');
  const stillFrozen = await snapshot();
  assert.equal(stillFrozen.x, frozen.x);
  assert.equal(stillFrozen.attackId, frozen.attackId);
  assert.equal(stillFrozen.paused, true);

  await page.getByRole('tab', { name: '설정화', exact: true }).click();
  await page.waitForFunction(() => {
    const image = document.querySelector('[data-art-image]');
    return image.complete && image.naturalWidth > 0;
  });
  await page.screenshot({ path: 'test-results/codex-art.png' });
  for (const label of ['전신 · 납도 자세', '초상화', '전신 원화', '캐릭터 설정화']) {
    await page.locator('[data-art]').filter({ hasText: label }).click();
    assert.equal(await page.locator('[data-art-name]').innerText(), label);
    await page.waitForFunction(() => document.querySelector('[data-art-image]').complete && document.querySelector('[data-art-image]').naturalWidth > 0);
  }
  await page.getByRole('button', { name: '크게 보기 ↗', exact: true }).click();
  assert.equal(await page.locator('.codex-lightbox').evaluate(dialog => dialog.open), true);
  await page.screenshot({ path: 'test-results/codex-art-expanded.png' });
  await page.keyboard.press('Escape');
  assert.equal(await book.evaluate(dialog => dialog.open), true);
  assert.equal(await page.locator('.codex-lightbox').evaluate(dialog => dialog.open), false);
  assert.equal((await snapshot()).paused, true);

  await page.getByRole('tab', { name: '동작 애니메이션' }).click();
  const canvas = page.locator('#codex-animation');
  const animationCount = await page.locator('button[data-clip]').count();
  await page.waitForTimeout(300);
  for (const [label, id] of [['대기','idle'],['걷기','walk'],['달리기','run'],['걸으며 베기','walkSlash'],['달리며 베기','runSlash'],['점프','jump'],['이단점프','double'],['점프 베기','jumpSlash'],['1격','strike1'],['2격','strike2'],['3격','strike3'],['3연격','combo'],['표창 투척','throw'],['걸으며 표창','walkThrow'],['달리며 표창','runThrow'],['점프 표창','jumpThrow']]) {
    await page.locator('[data-clip]').filter({ hasText: new RegExp(`^${label}$`) }).click();
    assert.equal(await canvas.getAttribute('data-clip'), id);
  }
  for (const [name, pattern] of [['지상 피격', /^hurt-[0-2]$/], ['공중 피격', /^hurt-[3-5]$/]]) {
    await page.getByRole('button', { name, exact: true }).click();
    await page.waitForFunction(expected => new RegExp(expected).test(document.querySelector('#codex-animation').dataset.frame), pattern.source);
  }
  await page.getByRole('button', { name: '벽 미끄러짐', exact: true }).click();
  assert.equal(await canvas.getAttribute('data-frame'), 'wallSlide-0');
  await page.screenshot({ path: 'test-results/codex-wall-slide.png' });
  await page.getByRole('button', { name: '달리기', exact: true }).click();
  await page.waitForTimeout(120);
  await page.getByRole('button', { name: '애니메이션 일시정지' }).click();
  await page.waitForTimeout(40);
  const pausedFrame = await canvas.getAttribute('data-frame');
  await page.waitForTimeout(150);
  assert.equal(await canvas.getAttribute('data-frame'), pausedFrame);
  await page.getByRole('button', { name: '한 장씩' }).click();
  assert.notEqual(await canvas.getAttribute('data-frame'), pausedFrame);
  await page.getByRole('button', { name: '방향 전환' }).click();
  assert.equal(await canvas.getAttribute('data-facing'), '-1');
  await page.getByLabel('애니메이션 재생 속도').selectOption('0.5');
  await page.screenshot({ path: 'test-results/codex-motion.png' });
  await page.getByRole('button', { name: '애니메이션 재생', exact: true }).click();
  await page.getByRole('button', { name: '3연격', exact: true }).click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'test-results/codex-combo.png' });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/codex-mobile-motion.png' });
  await page.getByRole('tab', { name: '설정 텍스트' }).click();
  await page.screenshot({ path: 'test-results/codex-mobile-profile.png' });
  const overflow = await book.evaluate(dialog => dialog.scrollWidth > dialog.clientWidth);
  assert.equal(overflow, false);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement?.id === 'codex-button');
  assert.equal((await snapshot()).paused, true);
  await page.locator('#resume-button').click();
  await page.keyboard.down('d');
  await page.waitForTimeout(140);
  await page.keyboard.up('d');
  assert.ok((await snapshot()).x > frozen.x);

  await page.keyboard.press('Escape');
  assert.equal((await snapshot()).paused, true);
  await page.getByRole('button', { name: '설정집 보기', exact: true }).click();
  await page.getByRole('button', { name: '설월 상세 보기' }).click();
  await page.getByRole('tab', { name: '설정 텍스트' }).focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.getByRole('tab', { name: '설정화', exact: true }).getAttribute('aria-selected'), 'true');
  await page.getByRole('button', { name: '설정집 닫기' }).click();
  await page.waitForTimeout(50);
  assert.equal((await snapshot()).paused, true, 'opening from pause preserves the pause state');
  await page.keyboard.press('Escape');
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ character: '설월', artworks: 4, animations: animationCount, pauseAndResume: true, keyboardNavigation: true, mobileOverflow: false, errors }, null, 2));
} finally {
  await browser?.close();
  await server.close();
}
