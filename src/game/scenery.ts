import Phaser from 'phaser';
import { keepInScreenSpace } from './cameraFraming.ts';
import { SURFACES, WORLD_WIDTH } from './world.ts';

function randomSequence(seed: number): () => number {
  let value = seed;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function pine(graphics: Phaser.GameObjects.Graphics, x: number, y: number, height: number, color: number): void {
  graphics.fillStyle(color);
  graphics.fillRect(x - 2, y - height, 4, height);
  for (let tier = 0; tier < 6; tier++) {
    const top = y - height + tier * height * 0.13;
    const half = 5 + tier * height * 0.045;
    graphics.fillPoints([
      { x: x - 2, y: top - 6 }, { x: x + half, y: top + 9 },
      { x: x + half - 4, y: top + 9 }, { x: x + half + 4, y: top + 14 },
      { x: x - half - 4, y: top + 14 }, { x: x - half + 1, y: top + 9 },
      { x: x - half, y: top + 9 },
    ], true);
  }
}

export function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('stone')) return;
  const random = randomSequence(42);
  const stone = scene.textures.createCanvas('stone', 40, 24)!;
  const context = stone.getContext();
  context.fillStyle = '#242b3d';
  context.fillRect(0, 0, 40, 24);
  for (let row = 0; row < 2; row++) {
    for (let column = -1; column < 3; column++) {
      const x = column * 20 + row * 10;
      const y = row * 12;
      context.fillStyle = row === 0 ? '#343c51' : '#2f374b';
      context.fillRect(x + 1, y + 1, 18, 10);
      context.fillStyle = '#4b5367';
      context.fillRect(x + 2, y + 1, 15, 1);
      context.fillStyle = '#1c2435';
      context.fillRect(x + 1, y + 10, 18, 1);
      context.fillStyle = '#3e475c';
      for (let spot = 0; spot < 3; spot++) context.fillRect(x + 2 + Math.floor(random() * 15), y + 3 + Math.floor(random() * 6), 3, 2);
    }
  }
  stone.refresh();

  const glow = scene.textures.createCanvas('lantern-glow', 96, 96)!;
  const light = glow.getContext();
  const gradient = light.createRadialGradient(48, 48, 1, 48, 48, 48);
  gradient.addColorStop(0, 'rgba(255,190,112,0.22)');
  gradient.addColorStop(0.3, 'rgba(232,142,103,0.08)');
  gradient.addColorStop(1, 'rgba(232,142,103,0)');
  light.fillStyle = gradient;
  light.fillRect(0, 0, 96, 96);
  glow.refresh();

  const dummy = scene.textures.createCanvas('training-dummy', 36, 66)!;
  const wood = dummy.getContext();
  wood.fillStyle = '#352c39'; wood.fillRect(14, 13, 9, 53);
  wood.fillStyle = '#95786b'; wood.fillRect(15, 17, 6, 47);
  wood.fillStyle = '#b8997d'; wood.fillRect(15, 21, 2, 41);
  wood.fillStyle = '#4d3943'; wood.fillRect(2, 24, 32, 7);
  wood.fillStyle = '#a98a73'; wood.fillRect(3, 24, 30, 3);
  wood.fillStyle = '#4d3943'; wood.fillRect(10, 26, 16, 24);
  wood.fillStyle = '#9c7767'; wood.fillRect(11, 27, 14, 22);
  wood.fillStyle = '#b39a7b'; wood.fillRect(12, 28, 3, 19);
  wood.fillStyle = '#805760';
  for (const y of [31, 36, 43]) wood.fillRect(10, y, 16, 2);
  for (let y = -8; y <= 8; y++) {
    for (let x = -8; x <= 8; x++) {
      const distance = x * x + y * y;
      if (distance > 64) continue;
      wood.fillStyle = distance > 44 ? '#55414a' : distance > 24 ? '#d2b99b' : distance > 7 ? '#a15f69' : '#e7d7b7';
      wood.fillRect(18 + x, 12 + y, 1, 1);
    }
  }
  dummy.refresh();

  const vignette = scene.textures.createCanvas('vignette', 640, 360)!;
  const shade = vignette.getContext();
  const edge = shade.createRadialGradient(320, 170, 110, 320, 170, 390);
  edge.addColorStop(0, 'rgba(8,11,23,0)');
  edge.addColorStop(1, 'rgba(8,11,23,0.56)');
  shade.fillStyle = edge;
  shade.fillRect(0, 0, 640, 360);
  vignette.refresh();
}

function torii(scene: Phaser.Scene, x: number, y: number): void {
  const gate = scene.add.graphics({ x, y }).setDepth(-4);
  gate.fillStyle(0x4b2d40);
  gate.fillRect(-79, -181, 21, 181); gate.fillRect(58, -181, 21, 181);
  gate.fillStyle(0x81505d);
  gate.fillRect(-77, -180, 13, 180); gate.fillRect(60, -180, 13, 180);
  gate.fillStyle(0x9b636b);
  gate.fillRect(-77, -170, 2, 161); gate.fillRect(60, -170, 2, 161);
  gate.fillStyle(0x503447);
  gate.fillRect(-82, -9, 29, 9); gate.fillRect(53, -9, 29, 9);
  gate.fillStyle(0x87515f);
  gate.fillRect(-95, -144, 190, 12);
  gate.fillStyle(0x4b3042);
  gate.fillRect(-95, -134, 190, 3);
  gate.fillStyle(0x8b5461);
  gate.fillPoints([{ x: -117, y: -192 }, { x: -79, y: -185 }, { x: 80, y: -185 }, { x: 117, y: -192 }, { x: 113, y: -177 }, { x: 72, y: -169 }, { x: -72, y: -169 }, { x: -113, y: -177 }], true);
  gate.fillStyle(0x24273b);
  gate.fillPoints([{ x: -124, y: -201 }, { x: -112, y: -200 }, { x: -109, y: -194 }, { x: -69, y: -189 }, { x: 69, y: -189 }, { x: 109, y: -194 }, { x: 112, y: -200 }, { x: 124, y: -201 }, { x: 120, y: -186 }, { x: 75, y: -180 }, { x: -75, y: -180 }, { x: -120, y: -186 }], true);
  gate.lineStyle(1, 0xb08f7c, 0.7);
  gate.beginPath(); gate.moveTo(-57, -139); gate.lineTo(-25, -133); gate.lineTo(25, -133); gate.lineTo(57, -139); gate.strokePath();
  gate.fillStyle(0xd4c6b7, 0.72);
  for (const offset of [-40, -19, 20, 41]) {
    gate.fillRect(offset, -132, 3, 8); gate.fillRect(offset + 2, -125, 3, 6);
  }
  gate.fillStyle(0x392c3c); gate.fillRect(-10, -179, 20, 29);
  gate.fillStyle(0xbaa18e); gate.fillRect(-7, -176, 14, 23);
  gate.fillStyle(0x8c4d5c); gate.fillCircle(0, -165, 4);
  gate.fillStyle(0xbaa18e); gate.fillCircle(2, -166, 3);
}

function lantern(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Image {
  const stone = scene.add.graphics().setDepth(1);
  stone.fillStyle(0x4d5061); stone.fillRect(x - 10, y - 4, 20, 4);
  stone.fillStyle(0x616274); stone.fillRect(x - 7, y - 8, 14, 4);
  stone.fillStyle(0x4c5063); stone.fillRect(x - 3, y - 32, 6, 24);
  stone.fillStyle(0x767183); stone.fillRect(x - 10, y - 34, 20, 4);
  stone.fillStyle(0x50495e); stone.fillRect(x - 8, y - 51, 16, 18);
  stone.fillStyle(0xe7bc86); stone.fillRect(x - 6, y - 48, 12, 12);
  stone.fillStyle(0xffdfaa); stone.fillRect(x - 4, y - 47, 8, 9);
  stone.fillStyle(0x776374); stone.fillRect(x - 1, y - 49, 2, 14); stone.fillRect(x - 7, y - 43, 14, 2);
  stone.fillStyle(0x6a6477); stone.fillRect(x - 12, y - 53, 24, 3);
  stone.fillPoints([{ x: x - 10, y: y - 54 }, { x, y: y - 62 }, { x: x + 10, y: y - 54 }], true);
  stone.fillStyle(0x8a7b86); stone.fillRect(x - 2, y - 63, 4, 3);
  return scene.add.image(x, y - 42, 'lantern-glow').setDepth(2).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.8);
}

export function buildScenery(scene: Phaser.Scene): { lights: Phaser.GameObjects.Image[] } {
  makeTextures(scene);
  const random = randomSequence(9874);
  const sky = scene.add.graphics().setDepth(-100);
  keepInScreenSpace(scene.cameras.main, sky);
  sky.fillGradientStyle(0x171d30, 0x20243a, 0x3b3a51, 0x2b334b, 1);
  sky.fillRect(0, 0, 640, 360);
  sky.fillStyle(0xc8bbbc, 0.28);
  for (let index = 0; index < 36; index++) sky.fillRect(Math.floor(random() * 640), 12 + Math.floor(random() * 155), 1, 1);
  sky.fillStyle(0xe8d8b6); sky.fillCircle(487, 67, 26);
  sky.fillStyle(0xf1e2c3); sky.fillCircle(482, 61, 19);
  sky.fillStyle(0xcfc3ad, 0.25); sky.fillRect(496, 50, 7, 3); sky.fillRect(475, 77, 5, 2);
  sky.fillStyle(0x45445e, 0.9);
  sky.fillRect(409, 80, 136, 5); sky.fillRect(434, 76, 62, 4); sky.fillRect(496, 85, 85, 3);
  sky.fillStyle(0x4e4c65, 0.55); sky.fillRect(36, 63, 126, 4); sky.fillRect(69, 59, 48, 4);

  const mountains = scene.add.graphics().setScrollFactor(0.12, 0.07).setDepth(-90);
  mountains.fillStyle(0x42445f);
  const ridge = [{ x: -100, y: 360 }];
  for (let x = -100; x < 1500; x += 22) ridge.push({ x, y: Math.round(169 + Math.sin(x * 0.011) * 29 + Math.sin(x * 0.028) * 13) });
  ridge.push({ x: 1500, y: 360 }); mountains.fillPoints(ridge, true);
  mountains.fillStyle(0x353c56);
  const nearRidge = [{ x: -100, y: 400 }];
  for (let x = -100; x < 1800; x += 18) nearRidge.push({ x, y: Math.round(218 + Math.sin(x * 0.009 + 2) * 24 + Math.sin(x * 0.022) * 11) });
  nearRidge.push({ x: 1800, y: 400 }); mountains.fillPoints(nearRidge, true);

  const distant = scene.add.graphics().setScrollFactor(0.3, 0.12).setDepth(-80);
  for (let x = -30; x < 1900; x += 22 + random() * 25) pine(distant, x, 324, 63 + random() * 87, 0x2c354f);
  const forest = scene.add.graphics().setScrollFactor(0.52, 0.25).setDepth(-70);
  for (let x = -60; x < 2600; x += 41 + random() * 40) pine(forest, x, 335, 70 + random() * 112, 0x222e45);
  forest.fillStyle(0x26324a); forest.fillRect(-100, 309, 2800, 70);

  const backWall = scene.add.graphics().setDepth(-8);
  backWall.fillStyle(0x202b40);
  for (const surface of SURFACES.filter(surface => surface.kind === 'ground')) {
    backWall.fillRect(surface.x, surface.y - 15, surface.width, 16);
    backWall.fillStyle(0x3c4257);
    for (let x = surface.x + 12; x < surface.x + surface.width; x += 54) {
      backWall.fillRect(x, surface.y - 23, 6, 23);
      backWall.fillRect(x - 2, surface.y - 25, 10, 3);
    }
    backWall.fillStyle(0x202b40);
  }
  torii(scene, 190, 304); torii(scene, 1410, 304); torii(scene, 3185, 304);

  const detail = scene.add.graphics().setDepth(0);
  for (const surface of SURFACES) {
    scene.add.tileSprite(surface.x, surface.y, surface.width, surface.depth, 'stone').setOrigin(0).setDepth(0);
    detail.fillStyle(0x747487); detail.fillRect(surface.x, surface.y, surface.width, 2);
    detail.fillStyle(0x515b70); detail.fillRect(surface.x, surface.y + 2, surface.width, 3);
    detail.fillStyle(0x171f32); detail.fillRect(surface.x, surface.y + 7, surface.width, 2);
    for (let x = surface.x + 4; x < surface.x + surface.width - 3; x += 11 + Math.floor(random() * 21)) {
      detail.fillStyle(0x3e5a5b);
      detail.fillRect(x, surface.y - 2, 6, 2);
      detail.fillRect(x + 2, surface.y - 5, 1, 4);
      detail.fillRect(x + 5, surface.y - 3, 1, 3);
    }
    if (surface.kind === 'platform') {
      detail.fillStyle(0x20283c); detail.fillRect(surface.x + 4, surface.y + surface.depth, surface.width - 8, 3);
      detail.fillStyle(0x35434e); detail.fillRect(surface.x + 10, surface.y + surface.depth + 3, 3, 8);
    }
  }

  const lights = [62, 320, 898, 1080, 1582, 2025, 2225, 2720, 3320].map(x => lantern(scene, x, 304));
  for (const x of [825, 1782, 2882]) {
    const label = scene.add.text(x, 319, '수련목', { fontFamily: 'Malgun Gothic, sans-serif', fontSize: '8px', color: '#aaa0a9' }).setOrigin(0.5).setDepth(3).setAlpha(0.7);
    label.setResolution(2);
  }
  const marker = scene.add.text(872, 276, '달리며 W로 점프', { fontFamily: 'Malgun Gothic, sans-serif', fontSize: '8px', color: '#b2a2ad' }).setDepth(1);
  marker.setResolution(2);
  const end = scene.add.text(WORLD_WIDTH - 150, 278, '달빛이 머무는 곳', { fontFamily: 'Malgun Gothic, sans-serif', fontSize: '8px', color: '#bca7b5' }).setDepth(1);
  end.setResolution(2);

  const foreground = scene.add.graphics().setDepth(30).setScrollFactor(1.1, 1);
  foreground.fillStyle(0x141f32);
  foreground.fillRect(-8, 0, 18, 310);
  foreground.fillPoints([{ x: 0, y: 130 }, { x: 48, y: 85 }, { x: 62, y: 86 }, { x: 8, y: 147 }], true);
  for (const [x, y, w] of [[28, 82, 39], [8, 108, 36], [49, 72, 24], [-10, 152, 26]]) foreground.fillRect(x, y, w, 8);
  keepInScreenSpace(scene.cameras.main, scene.add.image(0, 0, 'vignette').setOrigin(0).setDepth(100));
  return { lights };
}
