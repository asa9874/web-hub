export async function pointAtThrowTarget(page, { x, y, dx, dy = -44 } = {}) {
  const bounds = await page.locator('#game canvas').boundingBox();
  const state = await page.evaluate(() => window.__seolwol.snapshot());
  const screenX = Math.max(4, Math.min(636, (x ?? state.x + (dx ?? state.facing * 150)) - state.cameraX));
  const screenY = Math.max(4, Math.min(356, (y ?? state.y + dy) - state.cameraY));
  await page.mouse.move(bounds.x + screenX * bounds.width / 640, bounds.y + screenY * bounds.height / 360);
}

export async function clickThrow(page, target) {
  await pointAtThrowTarget(page, target);
  await page.mouse.down({ button: 'right' });
  await page.mouse.up({ button: 'right' });
}
