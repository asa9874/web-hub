import Phaser from 'phaser';

const CUTS = [
  [-81, 63, -.78, 74], [60, 90, .51, 82], [-14, 40, .24, 93],
  [88, 44, -.66, 71], [-99, 32, .66, 59], [-42, 98, -.46, 89],
  [33, 61, -.95, 86], [96, 72, .56, 62], [8, 34, .39, 108],
] as const;
const INTERVAL = 56;
const CUT_LIFE = 267;
const INK = 0x311724;
const RED = 0xa43544;
const PAPER = 0xffe2b6;

export const FLURRY = {
  move: 68, wind: 338, gap: 66, radius: 136, height: 105,
  interval: INTERVAL,
  active: CUTS.length * INTERVAL,
  end: (CUTS.length - 1) * INTERVAL + CUT_LIFE,
} as const;

export type FlurryView = { x: number; y: number; age: number; warning: boolean };

function cut(layer: Phaser.GameObjects.Graphics, x: number, y: number, angle: number, length: number,
  thickness: number, color: number, alpha: number) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const outline = [[-.51, 0], [-.32, -.6], [.06, -1], [.32, -.53], [.55, .02], [.22, -.15], [-.14, .27]];
  const points = outline.map(([along, across]) => {
    const a = along * length;
    const b = across * thickness;
    return new Phaser.Math.Vector2(x + a * c - b * s, y + a * s + b * c);
  });
  layer.fillStyle(color, alpha).fillPoints(points, true);
}

export function drawClawFlurry(layer: Phaser.GameObjects.Graphics, view: FlurryView, reducedMotion: boolean) {
  const { x, y, age, warning } = view;
  const floor = y - 7;
  if (warning) {
    const charge = reducedMotion ? .75 : age / FLURRY.wind;
    layer.fillStyle(RED, .08 + charge * .12).fillEllipse(x, floor, FLURRY.radius * 2, 23);
    layer.lineStyle(3.4, INK, .56 + charge * .24).strokeEllipse(x, floor, FLURRY.radius * 2, 23);
    layer.lineStyle(1.5, PAPER, .72).strokeEllipse(x, floor - 1, FLURRY.radius * 2 - 6, 21);
    layer.lineStyle(2.8, RED, .76).strokeEllipse(x, floor, FLURRY.radius * 2 * (.29 + charge * .71), 15);
    return;
  }

  if (age < FLURRY.active) {
    const alpha = .35 * (1 - age / FLURRY.active);
    layer.fillStyle(RED, alpha * .38).fillEllipse(x, floor, FLURRY.radius * 2, 27);
    layer.lineStyle(2.4, RED, alpha + .14).strokeEllipse(x, floor, FLURRY.radius * 2, 25);
  }

  for (const [index, [dx, height, angle, size]] of CUTS.entries()) {
    const elapsed = age - index * INTERVAL;
    if (elapsed < 0 || elapsed >= CUT_LIFE) continue;
    const extent = reducedMotion ? 1 : Phaser.Math.Clamp(elapsed / 42 + .44, .44, 1);
    const fade = 1 - Phaser.Math.Clamp((elapsed - 56) / (CUT_LIFE - 56), 0, 1);
    const length = size * extent;
    const thickness = 7.1 * (.43 + .57 * fade);
    cut(layer, x + dx, y - height, angle, length, thickness * 1.38, INK, fade * .88);
    cut(layer, x + dx, y - height, angle, length * .88, thickness, RED, fade);
    cut(layer, x + dx, y - height - 1, angle, length * .63, thickness * .38, PAPER, fade * .94);
    if (!reducedMotion) {
      const glintX = x + dx + Math.cos(angle) * length * .4;
      const glintY = y - height + Math.sin(angle) * length * .4;
      const spark = 3.8 * fade;
      layer.fillStyle(PAPER, fade * .83).fillTriangle(
        glintX - spark, glintY, glintX + spark, glintY - spark, glintX + spark, glintY + spark);
    }
  }
}
