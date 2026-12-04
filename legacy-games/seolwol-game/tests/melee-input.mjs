export async function holdSlash(page) {
  const canvas = await page.locator('#game canvas').boundingBox();
  await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2);
  await page.mouse.down();
}

export async function clickSlash(page) {
  await holdSlash(page);
  await page.mouse.up();
}
