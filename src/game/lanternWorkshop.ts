import Phaser from 'phaser';
import { LANTERN_WORKSHOP, VILLAGE_LAYERS } from './villageData.ts';
import type { FootProjection, ShadowActor } from './footProjection.ts';
import rearUrl from '../../assets/environment/moon-market/lantern-workshop/rear.png?url';
import porchUrl from '../../assets/environment/moon-market/lantern-workshop/porch.png?url';

export const WORKSHOP_TEXTURES = [
  { key: 'village-workshop-rear', url: rearUrl },
  { key: 'village-workshop-porch', url: porchUrl },
] as const;

export function buildLanternWorkshop(scene: Phaser.Scene) {
  const { rear, floor, porch, wall, lamp } = LANTERN_WORKSHOP;
  const { background, play, foreground } = VILLAGE_LAYERS;
  const back = scene.add.image(rear.x, rear.y, WORKSHOP_TEXTURES[0].key).setOrigin(0, 1).setDepth(background.depth).setTint(0xd5c3d7);
  const front = scene.add.image(porch.x, porch.y, WORKSHOP_TEXTURES[1].key).setOrigin(0, 1).setDepth(foreground.depth).setTint(0xb6a3bc);
  const walkway = scene.add.graphics().setDepth(1.2);
  walkway.fillStyle(0x554252); walkway.fillRect(floor.x, floor.y - 4, floor.width, 13);
  walkway.fillStyle(0x987775); walkway.fillRect(floor.x, floor.y - 2, floor.width, 2);
  walkway.fillStyle(0x695663); walkway.fillRect(floor.x, floor.y, floor.width, 4);
  walkway.fillStyle(0x392f43);
  for (let x = floor.x + 20; x < floor.x + floor.width; x += 24) walkway.fillRect(x, floor.y + 1, 1, 7);

  // The wall texture bounds are also the receiver mask, so shadows cannot spill onto the roof or street.
  const texture = scene.textures.createCanvas('village-workshop-wall-shadow', wall.width, wall.height)!;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  const shadow = scene.add.image(wall.x, wall.y, texture).setOrigin(0).setDepth(2.9).setVisible(false);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.textures.remove(texture.key));
  const scale = (background.plane - foreground.plane) / (play.plane - foreground.plane);
  let projection: { x: number; y: number; scale: number; alpha: number } | null = null;

  return {
    scenery: [back, front],
    snapshot: () => projection,
    hideShadow() { projection = null; shadow.setVisible(false); },
    updateShadow(actor: ShadowActor, projector: FootProjection) {
      const distance = Math.abs(actor.x - lamp.x);
      const alpha = .58 * Phaser.Math.Clamp((122 - distance) / 47, 0, 1);
      const x = lamp.x + (actor.x - lamp.x) * scale;
      const y = lamp.y + (actor.y - lamp.y) * scale + wall.projectionOffsetY;
      const halfWidth = actor.displayWidth * scale / 2;
      const visible = alpha > 0 && x + halfWidth > wall.x && x - halfWidth < wall.x + wall.width
        && y > wall.y && y - actor.displayHeight * scale < wall.y + wall.height;
      shadow.setVisible(visible);
      if (!visible) { projection = null; return; }
      projection = { x, y, scale, alpha };
      ctx.clearRect(0, 0, wall.width, wall.height);
      projector.drawOnWall(ctx, actor, { ...projection, x: x - wall.x, y: y - wall.y });
      texture.refresh();
    },
  };
}
