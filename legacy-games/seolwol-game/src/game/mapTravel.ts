import type { GameMap, MapExit } from './maps.ts';
import { MOVEMENT } from './controller.ts';

export const EXIT_HINT_DISTANCE = 160;
export const EXIT_TRIGGER_DISTANCE = 22;
export const WALK_OFFSCREEN_DISTANCE = 28;

/** A cinematic walk can cross world bounds without changing normal collision rules. */
export class BoundaryWalk {
  x: number;
  readonly to: number;
  readonly facing: 1 | -1;
  constructor(from: number, to: number) {
    this.x = from;
    this.to = to;
    this.facing = to > from ? 1 : -1;
  }
  get done(): boolean { return this.x === this.to; }
  step(dt: number): number {
    const previous = this.x;
    const distance = Math.min(Math.abs(this.to - this.x), MOVEMENT.walkSpeed * Math.max(0, dt));
    this.x = distance >= Math.abs(this.to - this.x) ? this.to : this.x + distance * this.facing;
    return Math.abs(this.x - previous);
  }
}

export function exitDistance(map: GameMap, exit: MapExit, x: number): number {
  return exit.side === 'left' ? x : map.width - x;
}

export function nearbyExit(map: GameMap, x: number): MapExit | undefined {
  return map.exits.find(exit => exitDistance(map, exit, x) <= EXIT_HINT_DISTANCE);
}

export function crossedExit(map: GameMap, x: number, axis: number): MapExit | undefined {
  return map.exits.find(exit => exitDistance(map, exit, x) <= EXIT_TRIGGER_DISTANCE
    && (exit.side === 'left' ? axis < 0 : axis > 0));
}
