import type Phaser from 'phaser';
import { keepInScreenSpace } from './cameraFraming.ts';
import { makeTextures } from './scenery.ts';
import { WALL_JUMP_SHAFT, WALL_PRACTICE } from './wallPractice.ts';

// The floor remains continuous under the suspended practice slab.
export function buildPlain(scene: Phaser.Scene, width: number, withPracticeFloor = true): { lights: Phaser.GameObjects.Image[] } {
  makeTextures(scene);
  const sky = scene.add.graphics().setDepth(-100);
  keepInScreenSpace(scene.cameras.main, sky);
  sky.fillGradientStyle(0x171c32, 0x25223d, 0x51435a, 0x353348, 1);
  sky.fillRect(0, 0, 640, 360);
  sky.fillStyle(0xd3c5d2, 0.4);
  for (let i = 0; i < 38; i++) sky.fillRect((i * 97 + 19) % 640, 12 + (i * 31) % 140, 1, 1);
  sky.fillStyle(0xe5d8c7); sky.fillCircle(513, 53, 20);
  sky.fillStyle(0x26233d); sky.fillCircle(520, 48, 18);
  for (const [parallax, baseline, amplitude, color] of [
    [0.12, 208, 21, 0x37384f], [0.28, 251, 12, 0x303749], [0.5, 286, 6, 0x2b3741],
  ]) {
    const hill = scene.add.graphics().setScrollFactor(parallax, 0.1).setDepth(-90 + parallax * 10);
    const bottom = 600;
    const ridge = [{ x: -100, y: bottom }];
    for (let x = -100; x <= width + 700; x += 16) ridge.push({ x, y: Math.round(baseline + Math.sin(x * 0.009 + parallax * 7) * amplitude) });
    ridge.push({ x: width + 700, y: bottom });
    hill.fillStyle(color); hill.fillPoints(ridge, true);
  }
  keepInScreenSpace(scene.cameras.main, scene.add.image(0, 0, 'vignette').setOrigin(0).setDepth(100));
  if (!withPracticeFloor) return { lights: [] };
  const ground = scene.add.graphics().setDepth(0);
  ground.fillStyle(0x292e38); ground.fillRect(0, 304, width, 200);
  ground.fillStyle(0x68736a); ground.fillRect(0, 304, width, 2);
  ground.fillStyle(0x465647); ground.fillRect(0, 306, width, 4);
  ground.fillStyle(0x363c3e); ground.fillRect(0, 310, width, 5);
  for (let x = 7; x < width; x += 13) {
    const seed = (x * 37) % 101;
    ground.fillStyle(seed % 2 ? 0x536459 : 0x798070, 0.75);
    ground.fillRect(x, 302 - seed % 3, 1, 3 + seed % 3);
    ground.fillRect(x + 2, 302, 2, 2);
    ground.fillStyle(0x59524d, 0.35); ground.fillRect(x + 5, 318 + seed % 32, 3, 1);
  }
  const { x, y, width: wallWidth, depth } = WALL_PRACTICE;
  const rig = scene.add.graphics().setDepth(1);
  rig.fillStyle(0x393143); rig.fillRect(x + 26, y + depth, 10, 304 - y - depth);
  rig.fillStyle(0x514459); rig.fillRect(x + 26, y + depth, 2, 304 - y - depth);
  rig.fillStyle(0x3f3748); rig.fillRect(x + 18, 298, 26, 6);
  rig.fillStyle(0x39394a); rig.fillRect(x, y, wallWidth, depth);
  rig.fillStyle(0x67637b); rig.fillRect(x + 2, y + 2, wallWidth - 4, depth - 6);
  for (let row = 0; row < 5; row++) {
    const top = y + 5 + row * 16;
    rig.fillStyle(row % 2 ? 0x514c62 : 0x585269); rig.fillRect(x + 4, top, wallWidth - 8, 15);
    rig.fillStyle(0x767086); rig.fillRect(x + 4, top, wallWidth - 8, 2);
    rig.fillStyle(0x423d53); rig.fillRect(x + (row % 2 ? 37 : 19), top + 2, 2, 13);
  }
  rig.fillStyle(0x9b91a3); rig.fillRect(x, y, wallWidth, 2);
  rig.fillStyle(0x93889e); rig.fillRect(x, y + 2, 2, depth - 4);
  rig.fillStyle(0x81778e); rig.fillRect(x + wallWidth - 2, y + 2, 2, depth - 4);
  for (const wall of WALL_JUMP_SHAFT) {
    const { x, y, width, depth } = wall;
    rig.fillStyle(0x3b394f); rig.fillRect(x, y, width, depth);
    for (let row = 0; row < depth - 8; row += 16) {
      rig.fillStyle(row % 32 ? 0x4e4a62 : 0x56536b); rig.fillRect(x + 3, y + row + 4, width - 6, 15);
      rig.fillStyle(0x6f6980); rig.fillRect(x + 3, y + row + 4, width - 6, 1);
      rig.fillStyle(0x3f3b51); rig.fillRect(x + (row % 32 ? 17 : 29), y + row + 5, 2, 14);
    }
    rig.fillStyle(0x81768e); rig.fillRect(x, y, width, 3);
    rig.fillStyle(0x888096); rig.fillRect(x, y + 3, 2, depth - 5);
    rig.fillStyle(0x777085); rig.fillRect(x + width - 2, y + 3, 2, depth - 5);
  }
  return { lights: [] };
}
