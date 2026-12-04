import type Phaser from 'phaser';
import { BOSS_PLATFORMS, TEST_BOSS } from './bossEncounter.ts';
import type { MapPortal } from './maps.ts';
import { buildPlain } from './plainScenery.ts';
import sanctuary from '../../assets/environment/fox-shrine/sanctuary.png?url';
import torii from '../../assets/environment/fox-shrine/torii.png?url';
import guardian from '../../assets/environment/fox-shrine/guardian.png?url';
import lantern from '../../assets/environment/fox-shrine/stone-lantern.png?url';
import basin from '../../assets/environment/fox-shrine/purification.png?url';
import ema from '../../assets/environment/fox-shrine/ema-rack.png?url';

const shrineTextures = { sanctuary, torii, guardian, lantern, basin, ema };
type ShrineProp = keyof typeof shrineTextures;

export function preloadFoxShrine(scene: Phaser.Scene): void {
  for (const [name, url] of Object.entries(shrineTextures)) {
    const key = 'fox-shrine-' + name;
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  }
}

function addFoxShrine(scene: Phaser.Scene): void {
  const place = (prop: ShrineProp, x: number, y: number, depth: number, tint: number, flip = false) => {
    scene.add.image(x, y, 'fox-shrine-' + prop).setOrigin(0.5, 1)
      .setDepth(depth).setTint(tint).setFlipX(flip);
  };
  place('torii', 218, 300, -4, 0x9c8d9e);
  place('sanctuary', 781, 302, -5, 0x9992a7);
  place('basin', 385, 302, -3, 0xada6b5);
  place('ema', 1095, 302, -3, 0xaaa0b0);
  place('guardian', 609, 303, -2, 0xb4adbf);
  place('guardian', 953, 303, -2, 0xb4adbf, true);
  for (const x of [116, 470, 1012, 1224]) {
    place('lantern', x, 303, -2, 0xada6bb);
  }
}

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
  addFoxShrine(scene);
  const ledges = scene.add.graphics().setDepth(2);
  for (const { x, y, width, depth } of BOSS_PLATFORMS) {
    ledges.fillStyle(0x3b2938).fillRect(x, y, width, depth);
    ledges.fillStyle(0xa5796b).fillRect(x, y, width, 2);
    ledges.fillStyle(0x60434a).fillRect(x + 2, y + 2, width - 4, 4);
    for (let offset = 10; offset < width - 8; offset += 22) {
      ledges.fillStyle(0xc3987a).fillRect(x + offset, y + 3, 3, 2);
      ledges.fillStyle(0x392b39).fillRect(x + offset + 6, y + 6, 2, 3);
    }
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
