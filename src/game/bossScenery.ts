import type Phaser from 'phaser';
import { BOSS_TEST_PLATFORM, TEST_BOSS } from './bossEncounter.ts';
import type { MapPortal } from './maps.ts';
import { buildPlain } from './plainScenery.ts';

export function buildBossArena(scene: Phaser.Scene, width: number, withTrigger: boolean): { lights: Phaser.GameObjects.Image[] } {
  const view = buildPlain(scene, width, false);
  const floor = scene.add.graphics().setDepth(1);
  floor.fillStyle(0x262535); floor.fillRect(0, 304, width, 200);
  floor.fillStyle(0x706171); floor.fillRect(0, 304, width, 2);
  for (let row = 0; row < 13; row++) {
    for (let x = (row % 2) * 21 - 42; x < width; x += 42) {
      floor.fillStyle((x + row) % 3 === 0 ? 0x363244 : 0x302c3d);
      floor.fillRect(x + 1, 307 + row * 15, 41, 14);
    }
  }
  const arena = scene.add.graphics().setDepth(-2);
  for (const x of [136, 392, 912, width - 100]) {
    arena.fillStyle(0x343047); arena.fillRect(x - 7, 158, 14, 146);
    arena.fillStyle(0x574558); arena.fillRect(x - 5, 162, 3, 135);
    arena.fillStyle(0x413548); arena.fillRect(x - 11, 295, 22, 9);
    arena.fillRect(x - 10, 155, 20, 7);
    arena.fillStyle(0xc79676); arena.fillRect(x - 4, 171, 8, 5);
    scene.add.image(x, 174, 'lantern-glow').setDepth(-1).setAlpha(0.65);
  }
  const platform = BOSS_TEST_PLATFORM;
  const ledge = scene.add.graphics({ x: platform.x, y: platform.y }).setDepth(2);
  ledge.fillStyle(0x3b2938).fillRect(0, 0, platform.width, platform.depth);
  ledge.fillStyle(0x86605a).fillRect(0, 0, platform.width, 2);
  ledge.fillStyle(0x60434a).fillRect(2, 2, platform.width - 4, 4);
  for (let x = 10; x < platform.width - 8; x += 22) {
    ledge.fillStyle(0xc3987a).fillRect(x, 3, 3, 2);
    ledge.fillStyle(0x392b39).fillRect(x + 6, 6, 2, 3);
  }
  if (withTrigger) {
    const { x, y, width: plateWidth } = TEST_BOSS.trigger;
    floor.fillStyle(0x886459); floor.fillRect(x - plateWidth / 2, y - 2, plateWidth, 4);
    floor.fillStyle(0xf0c089); floor.fillRect(x - 8, y - 2, 16, 1);
  }
  return view;
}

export function drawPortal(scene: Phaser.Scene, { x, y }: MapPortal): void {
  const gate = scene.add.graphics({ x, y }).setDepth(2);
  gate.fillStyle(0x242033); gate.fillEllipse(0, -1, 42, 7);
  gate.fillStyle(0x69526b); gate.fillPoints([
    { x: -20, y: -4 }, { x: -20, y: -49 }, { x: -9, y: -61 }, { x: 9, y: -61 },
    { x: 20, y: -49 }, { x: 20, y: -4 },
  ], true);
  gate.fillStyle(0x252337); gate.fillPoints([
    { x: -15, y: -5 }, { x: -15, y: -47 }, { x: -7, y: -56 }, { x: 7, y: -56 },
    { x: 15, y: -47 }, { x: 15, y: -5 },
  ], true);
  gate.fillStyle(0x735988, 0.45); gate.fillRect(-12, -44, 24, 35);
  gate.fillStyle(0xd6a483); gate.fillRect(-4, -60, 8, 2); gate.fillRect(-11, -6, 22, 1);
  gate.fillStyle(0xc9a2cb); gate.fillRect(0, -32, 1, 12); gate.fillRect(-4, -27, 9, 1);
  gate.fillStyle(0x9c76af); gate.fillRect(-8, -43, 2, 2); gate.fillRect(7, -18, 2, 2);
}
