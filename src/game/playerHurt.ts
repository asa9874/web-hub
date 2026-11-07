import { CHARACTER, timedFrame } from './assets.ts';

const hurt = CHARACTER.hurt.data;
const groundFrames = hurt.phases.ground.map(index => hurt.frames[index]);
const airFrames = hurt.phases.air.map(index => hurt.frames[index]);
const DURATION_MS = groundFrames.reduce((total, frame) => total + frame.duration, 0);
const FLASH_MS = 32;

export function samplePlayerHurt(ageMs: number, grounded: boolean, reducedMotion = false) {
  if (ageMs < 0 || ageMs >= DURATION_MS) return null;
  const frames = grounded ? groundFrames : airFrames;
  if (reducedMotion) return { frame: frames[1].index, offset: 0, flash: 0 };
  return {
    frame: frames[timedFrame(frames, ageMs, false)].index,
    offset: 4 * (1 - ageMs / DURATION_MS) ** 2,
    flash: 0.82 * Math.max(0, 1 - ageMs / FLASH_MS),
  };
}
