import Phaser from 'phaser';
import { GAME_CELL_SIZE, MAP_CELL_SIZE, MAP_EXIT_HALF_SIZE, levelForRegion, regionById, regionPort } from './maps/world';
import type { Direction } from './maps/world';

const RED = 0xa53244, LIGHT = 0xffe5c3;

/** A world-space paper-and-ink ward; the actual travel guard lives in Arena. */
export class RoomSeals {
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly region: ReturnType<typeof regionById>;
  private readonly level: ReturnType<typeof levelForRegion>;
  private previous = new Set<Direction>();
  private releases: { exit: Direction; at: number }[] = [];

  constructor(scene: Phaser.Scene, regionId: string, private readonly reducedMotion: boolean) {
    this.region = regionById(regionId);
    this.level = levelForRegion(regionId);
    this.ink = scene.add.graphics().setDepth(13);
  }

  draw(blocked: readonly Direction[], now: number) {
    const current = new Set(blocked.filter(exit => !!this.region.links[exit]));
    for (const exit of this.previous) if (!current.has(exit)) this.releases.push({ exit, at: now });
    this.previous = current;
    const g = this.ink.clear();
    for (const exit of current) {
      const { x, y, vertical, half, inward } = this.port(exit);
      const pulse = this.reducedMotion ? .85 : .82 + Math.sin(now / 120) * .12;
      const line = (offset: number, width: number, alpha: number) => {
        g.lineStyle(width, RED, alpha);
        if (vertical) g.lineBetween(x + offset, y - half, x + offset, y + half);
        else g.lineBetween(x - half, y + offset, x + half, y + offset);
      };
      line(0, 28, .12 * pulse); line(0, 5, .9 * pulse);
      line(inward * 9, 2, .55 * pulse);
      for (let n = -1; n <= 1; n++) {
        const px = x + (vertical ? inward * 15 : n * half * .62);
        const py = y + (vertical ? n * half * .62 : inward * 15);
        g.save().translateCanvas(px, py).rotateCanvas((vertical ? 0 : Math.PI / 2) + n * .09);
        g.fillStyle(LIGHT, .95).fillRect(-10, -19, 20, 38);
        g.lineStyle(2, RED, .9).strokeRect(-10, -19, 20, 38);
        g.lineBetween(-5, -11, 5, -3).lineBetween(5, -3, -4, 6).lineBetween(-4, 6, 4, 11);
        g.restore();
      }
    }
    this.releases = this.releases.filter(release => now - release.at < 420);
    for (const release of this.releases) {
      const { x, y, vertical, inward } = this.port(release.exit);
      const t = (now - release.at) / 420;
      g.lineStyle(3, RED, 1 - t).strokeCircle(x, y, 18 + t * 50);
      for (let n = -1; n <= 1; n++) {
        const px = x + (vertical ? inward * (15 + t * 70) : n * (25 + t * 60));
        const py = y + (vertical ? n * (25 + t * 60) : inward * (15 + t * 70));
        g.fillStyle(LIGHT, 1 - t).fillTriangle(px - 8, py - 12, px + 9, py - 7, px + 2, py + 13);
      }
    }
  }

  private port(exit: Direction) {
    const p = regionPort(this.region, exit), vertical = exit === 'west' || exit === 'east';
    const inward = exit === 'west' || exit === 'north' ? 1 : -1;
    return {
      x: vertical ? exit === 'west' ? 11 : this.level.width - 11
        : p.x * GAME_CELL_SIZE.width / MAP_CELL_SIZE.width - this.level.worldX,
      y: vertical ? p.y * GAME_CELL_SIZE.height / MAP_CELL_SIZE.height - this.level.worldY
        : exit === 'north' ? 11 : this.level.height - 11,
      half: vertical ? MAP_EXIT_HALF_SIZE.y * GAME_CELL_SIZE.height / MAP_CELL_SIZE.height
        : MAP_EXIT_HALF_SIZE.x * GAME_CELL_SIZE.width / MAP_CELL_SIZE.width,
      vertical, inward,
    };
  }
}
