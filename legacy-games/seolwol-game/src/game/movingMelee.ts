export type Gait = 'walk' | 'run';
export type MovingMeleeKey = 'walkSlash' | 'runSlash';

export function strideAdvance(vx: number, distance: number): number {
  return distance / (Math.abs(vx) > 137 ? 104 : 64);
}

export function locomotionPose(vx: number, phase: number): { key: Gait; frame: number } {
  const key = Math.abs(vx) > 137 ? 'run' : 'walk';
  return { key, frame: Math.floor(phase * 8) % 8 };
}

export function movingMeleePose(vx: number, grounded: boolean, phase: number, slashFrame: number, facing: 1 | -1) {
  if (!grounded || Math.abs(vx) <= 8) return null;
  const gait = locomotionPose(vx, phase);
  const reversed = Math.sign(vx) !== facing;
  // Backpedal by reversing the complete gait sequence, never by mirroring body parts.
  const gaitFrame = reversed ? (8 - gait.frame) % 8 : gait.frame;
  return {
    key: `${gait.key}Slash` as MovingMeleeKey,
    frame: slashFrame * 8 + gaitFrame,
    gait: gait.key, gaitFrame, slashFrame, reversed,
  };
}
