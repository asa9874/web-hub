import type { PlayerState } from './controller.ts';

type JumpState = Pick<PlayerState, 'grounded' | 'landTimer' | 'airJumpsRemaining' | 'airTime' | 'vy'>;

// Shared by the game and codex. Contact frames require actual ground collision.
export function jumpFrame(state: JumpState): number {
  if (state.grounded) return state.landTimer > 0 ? 6 : 7;
  if (state.airJumpsRemaining === 0 && state.airTime < 0.065) return 2;
  if (state.airTime < 0.025) return 0;
  if (state.airTime < 0.065) return 1;
  if (Math.abs(state.vy) < 50) return 3;
  return state.vy > 0 ? 4 : 2;
}

export function jumpMeleePose(state: JumpState, slashFrame: number) {
  if (state.grounded && state.landTimer <= 0) return null;
  const phase = jumpFrame(state);
  return { key: 'jumpSlash' as const, frame: slashFrame * 8 + phase, jumpFrame: phase, slashFrame };
}
