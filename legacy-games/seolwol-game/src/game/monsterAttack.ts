import { hitBoxesOverlap } from './combat.ts';
import type { HitBounds } from './combat.ts';

export interface MonsterStrike {
  windup: number;
  active: number;
  recovery: number;
  damage: number;
  triggerRange: number;
  near: number;
  reach: number;
  height: number;
}

export interface MonsterAttack {
  elapsed: number;
  facing: 1 | -1;
  spent: boolean;
}

export function monsterAttackPhase(state: MonsterAttack | null, strike: MonsterStrike) {
  if (!state) return 'idle';
  if (state.elapsed < strike.windup) return 'windup';
  return state.elapsed < strike.windup + strike.active ? 'strike' : 'recovery';
}

export function monsterStrikeBounds(x: number, y: number, facing: 1 | -1, strike: MonsterStrike): HitBounds {
  return {
    x: x + (facing === 1 ? strike.near : -strike.reach),
    y: y - strike.height,
    width: strike.reach - strike.near,
    height: strike.height,
  };
}

export function stepMonsterAttack(
  state: MonsterAttack | null, strike: MonsterStrike, dt: number, x: number, y: number, player: HitBounds,
): { state: MonsterAttack | null; hit: boolean } {
  if (!state) {
    const distance = player.x + player.width / 2 - x;
    const withinHeight = player.y < y && player.y + player.height > y - strike.height;
    return {
      state: Math.abs(distance) <= strike.triggerRange && withinHeight
        ? { elapsed: 0, facing: distance < 0 ? -1 : 1, spent: false }
        : null,
      hit: false,
    };
  }
  const elapsed = state.elapsed + dt;
  if (elapsed >= strike.windup + strike.active + strike.recovery) return { state: null, hit: false };
  const active = elapsed >= strike.windup && elapsed < strike.windup + strike.active;
  const hit = active && !state.spent && hitBoxesOverlap(player, monsterStrikeBounds(x, y, state.facing, strike));
  return { state: { elapsed, facing: state.facing, spent: state.spent || hit }, hit };
}
