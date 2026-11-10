import type Phaser from 'phaser';
import type { Surface } from './world.ts';
import { QUEST_TEST_FLOOR } from './questTestFloor.ts';

function drawDeck(graphics: Phaser.GameObjects.Graphics, { x, y, width, depth }: Surface): void {
  graphics.fillStyle(0x352d3d); graphics.fillRect(x + 3, y + depth, width - 6, 4);
  graphics.fillStyle(0x624453); graphics.fillRect(x, y, width, depth);
  graphics.fillStyle(0x8c665c); graphics.fillRect(x, y + 2, width, 4);
  graphics.fillStyle(0xc49677); graphics.fillRect(x, y, width, 2);
  for (let seam = x + 22; seam < x + width - 4; seam += 24) {
    graphics.fillStyle(0x463444); graphics.fillRect(seam, y + 3, 2, depth - 3);
    graphics.fillStyle(0xa57b6d); graphics.fillRect(seam - 7, y + 8, 4, 1);
  }
}

export function buildQuestTestFloor(scene: Phaser.Scene, groundY: number): (nextTrigger: number) => void {
  const { deck, step, triggers } = QUEST_TEST_FLOOR;
  const structure = scene.add.graphics().setDepth(1);
  for (const [x, y] of [[deck.x + 8, deck.y], [deck.x + deck.width - 16, deck.y], [step.x + 9, step.y], [step.x + step.width - 17, step.y]]) {
    structure.fillStyle(0x3a3040); structure.fillRect(x, y, 8, groundY - y);
    structure.fillStyle(0x765665); structure.fillRect(x, y, 2, groundY - y);
    structure.fillStyle(0x52424d); structure.fillRect(x - 3, groundY - 5, 14, 5);
  }
  drawDeck(structure, deck);
  drawDeck(structure, step);

  const plates = scene.add.graphics().setDepth(3);
  return nextTrigger => {
    plates.clear();
    triggers.forEach(({ x, y, width }, index) => {
      const passed = index < nextTrigger;
      const current = index === nextTrigger;
      const color = passed ? 0x9ed7b2 : current ? 0xf7d080 : 0x8c7a8b;
      const left = x - width / 2;
      plates.fillStyle(0x382c3b); plates.fillRect(left, y - 4, width, 4);
      plates.fillStyle(color); plates.fillRect(left + 2, y - 3, width - 4, 2);
      plates.fillStyle(color, current ? 0.95 : 0.65);
      plates.fillRect(x - 1, y - 23, 3, 7);
      plates.fillRect(x - 3, y - 21, 7, 3);
    });
  };
}
