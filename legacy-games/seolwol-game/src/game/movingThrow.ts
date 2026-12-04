import type { PlayerState } from './controller.ts';
import { jumpFrame } from './jumpMelee.ts';
import { locomotionPose } from './movingMelee.ts';

type ThrowMotionState = Pick<PlayerState, 'vx' | 'grounded' | 'landTimer' | 'airJumpsRemaining' | 'airTime' | 'vy' | 'throwAction'>;

export function movingThrowPose(state: ThrowMotionState, stridePhase: number, throwFrame: number, facing = state.throwAction?.facing) {
  if (!facing) return null;
  if (!state.grounded || state.landTimer > 0) {
    const phase = jumpFrame(state);
    return { key: 'jumpThrow' as const, frame: throwFrame * 8 + phase, motionFrame: phase, throwFrame, reversed: false };
  }
  if (Math.abs(state.vx) <= 8) return null;
  const gait = locomotionPose(state.vx, stridePhase);
  const reversed = Math.sign(state.vx) !== facing;
  const phase = reversed ? (8 - gait.frame) % 8 : gait.frame;
  return { key: gait.key === 'run' ? 'runThrow' as const : 'walkThrow' as const,
    frame: throwFrame * 8 + phase, motionFrame: phase, throwFrame, reversed };
}
