import type Phaser from 'phaser';
import { cameraView } from './cameraFraming.ts';
import { createRainDrops, rainFrame } from './rainMotion.ts';
import type { RainRoof } from './rainMotion.ts';
import { VILLAGE_LAYERS } from './villageData.ts';
import type { Surface } from './world.ts';

const LAYERS = [
  { layer: 'background', depth: VILLAGE_LAYERS.background.depth - 5, spacing: 14, speed: 290, length: 8,
    opacity: .39, color: 0xa5b6ce, floorOffset: -2, seed: 28039, splashChance: .21 },
  { layer: 'play', depth: VILLAGE_LAYERS.play.depth - 1, spacing: 10, speed: 405, length: 12,
    opacity: .46, color: 0xabbfd5, floorOffset: 0, seed: 17215, splashChance: .72 },
  { layer: 'foreground', depth: VILLAGE_LAYERS.foreground.depth + 2, spacing: 32, speed: 510, length: 18,
    opacity: .34, color: 0xc5d9e8, floorOffset: 6, seed: 82091, splashChance: .57 },
] as const;

function splash(graphics: Phaser.GameObjects.Graphics, x: number, y: number, progress: number, roof: boolean): void {
  const alpha = (1 - progress) * (roof ? .36 : .48);
  const spread = 1 + Math.round(progress * 3);
  const lift = Math.round(8 * progress * (1 - progress));
  graphics.fillStyle(0xc0d5e6, alpha * .65);
  graphics.fillRect(x - 1, y - 1, 3, 1);
  graphics.fillStyle(0xd2e1ee, alpha);
  graphics.fillRect(x - spread, y - 1 - lift, 1, 1);
  graphics.fillRect(x + spread, y - 1 - lift, 1, 1);
}

export class VillageRain {
  private readonly layers;
  private counts = { streaks: 0, groundSplashes: 0, roofSplashes: 0 };
  private time = 0;

  constructor(private readonly scene: Phaser.Scene, width: number, surfaces: readonly Surface[], roofs: readonly RainRoof[],
    private readonly reducedMotion: boolean) {
    this.layers = LAYERS.map(settings => ({
      settings,
      graphics: scene.add.graphics().setDepth(settings.depth),
      drops: createRainDrops(width, surfaces, roofs, settings.layer, {
        ...settings, spacing: settings.spacing * (reducedMotion ? 2 : 1),
      }),
    }));
  }

  snapshot() { return { time: this.time, reducedMotion: this.reducedMotion, ...this.counts }; }

  update(time: number): void {
    const view = cameraView(this.scene.cameras.main);
    this.time = time * (this.reducedMotion ? .45 : 1);
    let streaks = 0, groundSplashes = 0, roofSplashes = 0;
    for (const { settings, graphics, drops } of this.layers) {
      graphics.clear();
      for (const drop of drops) {
        // The impact anchors the whole slanted trajectory in world space as the camera scrolls.
        if (drop.impact.x < view.x - 6 || drop.impact.x > view.x + view.width + 126) continue;
        const sample = rainFrame(drop, this.time);
        if (!sample || sample.x < view.x - 6 || sample.x > view.x + view.width + 6
          || sample.y < view.y - 6 || sample.y > view.y + view.height + drop.length) continue;
        const x = Math.round(sample.x), y = Math.round(sample.y);
        if (sample.kind === 'splash') {
          splash(graphics, x, y, sample.progress, sample.roof);
          if (sample.roof) roofSplashes++; else groundSplashes++;
          continue;
        }
        streaks++;
        graphics.fillStyle(settings.color, drop.opacity);
        for (let row = 0; row < drop.length; row += 3) {
          const height = Math.min(3, drop.length - row);
          graphics.fillRect(x - Math.round(row * drop.slope), y - row - height, 1, height);
        }
      }
    }
    this.counts = { streaks, groundSplashes, roofSplashes };
  }
}
