import type Phaser from 'phaser';
import type { LocalLightField } from './lightField.ts';

const FLOOR = 304;
const LIT_CRATE_X = 403;
const CRATE_HALF_WIDTH = 15;
const CRATE_HEIGHT = 23;

export const LIGHT_TEST: LocalLightField = {
  ambient: [78, 87, 126],
  fullShadowUntil: 690,
  baselineFrom: 940,
  cone: { x: 455, y: 111, slope: 0.65, softness: 0.085, floor: FLOOR, color: [255, 236, 202] },
  point: { x: 172, y: 258, radius: 121, color: [152, 240, 236] },
  blockers: [
    { left: 502, right: 520, top: 243, bottom: FLOOR },
    {
      left: LIT_CRATE_X - CRATE_HALF_WIDTH, right: LIT_CRATE_X + CRATE_HALF_WIDTH,
      top: FLOOR - CRATE_HEIGHT, bottom: FLOOR,
    },
  ],
};

export function buildLightTestScenery(scene: Phaser.Scene) {
  const { cone, point, blockers: [screen] } = LIGHT_TEST;
  const { floor } = cone;
  const art = scene.add.graphics().setDepth(1);
  const glow = scene.add.graphics().setDepth(10.5);
  const rect = (color: number, x: number, y: number, w: number, h: number) =>
    art.fillStyle(color).fillRect(x, y, w, h);
  const shadow = (x: number, w: number) =>
    art.fillStyle(0x161824, 0.62).fillEllipse(x, floor + 1, w, 6);

  // A narrow tiled canopy leaves the beam and the night sky visible.
  for (const x of [327, 583]) {
    shadow(x, 40);
    rect(0x4a4148, x - 12, 292, 24, 12);
    rect(0x76635a, x - 13, 289, 26, 4);
    rect(0x4a323a, x - 6, 87, 12, 202);
    rect(0x81574a, x - 5, 91, 3, 194);
    rect(0x2d2838, x + 3, 92, 4, 197);
    for (const y of [110, 264, 273]) {
      rect(0x363142, x - 8, y, 16, 5);
      rect(0x9c7758, x - 8, y, 16, 1);
    }
    rect(0x594552, x - 14, 86, 28, 13);
    rect(0x986952, x - 11, 90, 22, 4);
  }
  rect(0x63404a, 319, 78, 272, 10);
  rect(0x9d6a57, 319, 78, 272, 2);
  art.fillStyle(0x29283e).fillPoints([
    { x: 305, y: 68 }, { x: 328, y: 74 }, { x: 353, y: 69 },
    { x: 376, y: 61 }, { x: 534, y: 61 }, { x: 557, y: 69 },
    { x: 582, y: 74 }, { x: 605, y: 68 }, { x: 600, y: 77 },
    { x: 580, y: 82 }, { x: 330, y: 82 }, { x: 310, y: 77 },
  ], true);
  rect(0x756278, 376, 61, 158, 2);
  for (let x = 352; x < 563; x += 8) {
    const y = 65 + Math.floor(Math.max(0, Math.abs(x - cone.x) - 68) / 8);
    rect(0x51435c, x, y, 4, 9);
    rect(0x786074, x, y, 3, 1);
  }
  rect(0x9e785c, cone.x - 1, 86, 2, 10);
  rect(0x67434a, cone.x - 15, 96, 30, 5);
  rect(0x8a5650, cone.x - 13, 101, 26, 14);
  rect(0x4f3742, cone.x - 16, 114, 32, 4);
  rect(0xa67556, cone.x - 12, 117, 24, 2);
  for (let x = cone.x - 9; x < cone.x + 11; x += 6) {
    glow.fillStyle(0xe4a568).fillRect(x, 102, 5, 11);
    glow.fillStyle(0xffdda1).fillRect(x + 1, 104, 3, 9);
    glow.fillStyle(0xfff1c3).fillRect(x + 1, 109, 2, 4);
  }
  glow.fillStyle(0xf5c686).fillRect(cone.x - 11, 114, 22, 2);

  shadow(point.x, 38);
  rect(0x454855, point.x - 13, 294, 26, 10);
  rect(0x758087, point.x - 15, 290, 30, 5);
  rect(0x4d555e, point.x - 5, 268, 10, 23);
  rect(0x87979b, point.x - 4, 268, 2, 22);
  rect(0x54646b, point.x - 12, 265, 24, 4);
  rect(0x444956, point.x - 11, 250, 22, 15);
  rect(0x718484, point.x - 13, 248, 26, 3);
  rect(0x546572, point.x - 7, 244, 14, 4);
  glow.fillStyle(0x73bfb1).fillRect(point.x - 7, 252, 14, 11);
  glow.fillStyle(0xa9e8cc).fillRect(point.x - 5, 253, 3, 8);
  glow.fillStyle(0xc8f2d3).fillRect(point.x, 253, 4, 8);

  // The tablet is an optical blocker. It leaves the walking surface flat.
  shadow((screen.left + screen.right) / 2, 32);
  const width = screen.right - screen.left;
  rect(0x56545b, screen.left, screen.top + 3, width, floor - screen.top - 3);
  rect(0x847979, screen.left + 2, screen.top, width - 4, 5);
  rect(0x827474, screen.left, screen.top + 4, 3, 52);
  rect(0x3a3c49, screen.right - 3, screen.top + 6, 3, 49);
  rect(0x68606a, screen.left - 3, floor - 6, width + 6, 6);
  rect(0xb3a489, screen.left + 7, screen.top + 12, 4, 2);
  rect(0x918174, screen.left + 8, screen.top + 14, 2, 22);
  for (let y = screen.top + 17; y < screen.top + 35; y += 5) {
    rect(0x9e8a78, screen.left + 5, y, 8, 1);
  }

  // Identical props let the same pigments be compared across the light fields.
  for (const x of [107, LIT_CRATE_X, 634, 956]) {
    shadow(x, 39);
    rect(0x6c4a46, x - CRATE_HALF_WIDTH, floor - CRATE_HEIGHT, CRATE_HALF_WIDTH * 2, CRATE_HEIGHT);
    rect(0xaf7d62, x - 14, floor - 22, 28, 3);
    rect(0x49373e, x - 13, floor - 16, 26, 2);
    rect(0x49373e, x - 13, floor - 8, 26, 2);
    rect(0x9f765f, x - 12, floor - 20, 3, 19);
    rect(0x9f765f, x + 9, floor - 20, 3, 19);
    rect(0xd8a479, x - 11, floor - 17, 1, 1);
    rect(0xd8a479, x + 10, floor - 17, 1, 1);
  }
  return glow;
}
