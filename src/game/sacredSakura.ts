import Phaser from 'phaser';
import { SACRED_SAKURA } from './villageData.ts';
import type { VillageLight, VillageOccluder } from './villageData.ts';
import { SakuraMotion } from './sakuraMotion.ts';

export function buildSacredSakura(scene: Phaser.Scene, lights: Phaser.GameObjects.Image[], sources: VillageLight[], occluders: VillageOccluder[]) {
  const tree = SACRED_SAKURA;
  const floor = scene.add.graphics().setDepth(-13);
  // Existing ground (depth 0/1) covers the bottom 20px of the roots.
  // A contact shadow stays under the tree and is buried by that same ground.
  floor.fillStyle(0x14121d, .42); floor.fillEllipse(tree.x, tree.soilY, 364, 12);
  floor.fillStyle(0x14121d, .38); floor.fillEllipse(tree.x, tree.soilY - 1, 220, 6);
  const verticalShift = tree.rootY - 300;
  const top = tree.rootY - tree.height;
  const trunk = scene.add.image(tree.x, tree.rootY, 'village-sacred-sakura-v1').setOrigin(.5, 1).setDepth(-12);
  const emission = scene.add.image(tree.x, tree.rootY, 'village-sacred-sakura-v1-emission')
    .setOrigin(.5, 1).setDepth(3.15).setAlpha(.65).setBlendMode(Phaser.BlendModes.ADD);
  lights.push(emission);
  const spawnCanvas = document.createElement('canvas'); spawnCanvas.width = tree.width; spawnCanvas.height = tree.height;
  const spawnContext = spawnCanvas.getContext('2d')!;
  spawnContext.drawImage(scene.textures.get('village-sacred-sakura-v1-emission').getSourceImage() as CanvasImageSource,
    0, 0, tree.width, tree.height, 0, 0, tree.width, tree.height);
  const pixels = spawnContext.getImageData(0, 0, tree.width, tree.height).data;
  const blossoms: { x: number; y: number }[] = [];
  for (let y = 8; y < tree.height * .7; y += 4) for (let x = 4; x < tree.width; x += 4) {
    if (pixels[(y * tree.width + x) * 4 + 3] > 100) blossoms.push({ x: tree.x - tree.width / 2 + x, y: top + y });
  }
  const motion = new SakuraMotion(tree.x, tree.soilY, blossoms);
  occluders.push({ id: 'sacred-sakura', asset: 'village-sacred-sakura-v1', mask: 'village-sacred-sakura-v1-occlusion',
    x: tree.x - tree.width / 2, y: tree.rootY - tree.height, scale: 1, layer: 'buildings' });
  const key = 'sakura-pixel-glow';
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, 192, 192)!;
    const ctx = texture.getContext();
    for (let y = 0; y < 192; y += 2) for (let x = 0; x < 192; x += 2) {
      const band = Math.max(0, Math.floor((1 - Math.hypot(x - 96, y - 96) / 96) * 7));
      if (!band) continue;
      ctx.fillStyle = `rgba(255,105,189,${band * .025})`; ctx.fillRect(x, y, 2, 2);
    }
    texture.refresh();
  }
  const halos = [[-172, 126], [-80, 64], [70, 58], [174, 130], [0, 225]].map(([dx, baseY], index) => {
    const y = baseY + verticalShift;
    const image = scene.add.image(tree.x + dx, y, key).setDepth(3.12).setAlpha(.36)
      .setBlendMode(Phaser.BlendModes.ADD);
    lights.push(image);
    sources.push({ id: `sakura-${index}`, x: tree.x + dx, y, radius: index === 4 ? 76 : 92,
      color: 0xff80c5, intensity: index === 4 ? .4 : .48, layer: 'street', type: 'sakura', castsShadow: false });
    return { image, dx, y };
  });
  const petals = scene.add.graphics().setDepth(9);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let petalTime = 0;
  return {
    snapshot: () => ({ x: tree.x, rootY: tree.rootY, width: tree.width, height: tree.height,
      soilY: tree.soilY, buriedDepth: tree.rootY - tree.soilY,
      emissionAlpha: emission.alpha, emissionVisible: emission.visible,
      textureKey: trunk.texture.key, frame: trunk.frame.name, frameCount: 1,
      rootX: trunk.x, rootYRendered: trunk.y, reducedMotion: reduced,
      petals: motion.petals.map(({ id, generation, x, y, vx, vy, angle }) => ({ id, generation, x, y, vx, vy, angle })),
      petalTime, lights: halos.length, count: 1 }),
    update(time: number, dt: number) {
      petals.clear();
      if (reduced) return;
      motion.step(dt);
      petalTime = time;
      for (const p of motion.petals) {
        const alpha = Math.min(1, p.age / .8, (tree.soilY - p.y) / 18) * .82;
        const cosine = Math.cos(p.angle), sine = Math.sin(p.angle);
        const halfWidth = p.size, halfHeight = .65;
        petals.fillStyle(p.id % 3 === 0 ? 0xffe0ec : 0xffacd4, alpha);
        petals.fillPoints([
          { x: Math.round(p.x + cosine * halfWidth), y: Math.round(p.y + sine * halfWidth) },
          { x: Math.round(p.x - sine * halfHeight), y: Math.round(p.y + cosine * halfHeight) },
          { x: Math.round(p.x - cosine * halfWidth), y: Math.round(p.y - sine * halfWidth) },
          { x: Math.round(p.x + sine * halfHeight), y: Math.round(p.y - cosine * halfHeight) },
        ], true);
      }
    },
  };
}
