import { DIRECTIONS } from './maps/world';
import type { Direction } from './maps/world';

/** Optional, explicitly controlled locks. No room acquires a lock by default. */
export class RoomLocks {
  private readonly locks = new Map<string, ReadonlySet<Direction>>();

  lock(id: string, exits: readonly Direction[] = DIRECTIONS) {
    if (!id.trim()) throw new Error('Room lock requires an ID');
    this.locks.set(id, new Set(exits));
  }

  unlock(id: string) { this.locks.delete(id); }
  clear() { this.locks.clear(); }
  isLocked(exit: Direction) { return [...this.locks.values()].some(exits => exits.has(exit)); }
  get blockedExits() { return DIRECTIONS.filter(exit => this.isLocked(exit)); }
}
