import idleUrl from '../../assets/characters/seolwol-idle/idle-right-sheet.png?url';
import walkUrl from '../../assets/characters/seolwol-walk/walk-right-sheet.png?url';
import runUrl from '../../assets/characters/seolwol-run/run-right-sheet.png?url';
import jumpUrl from '../../assets/characters/seolwol-jump/jump-right-sheet.png?url';
import wallSlideUrl from '../../assets/characters/seolwol-wall-slide-v3/wall-slide-right-sheet.png?url';
import slashUrl from '../../assets/characters/seolwol-slash/slash-right-sheet.png?url';
import throwUrl from '../../assets/characters/seolwol-throw/throw-right-sheet.png?url';
import hurtUrl from '../../assets/characters/seolwol-hurt-v1/hurt-right-sheet.png?url';
import walkSlashUrl from '../../assets/characters/seolwol-moving-slash-v2/walk-slash-right-sheet.png?url';
import runSlashUrl from '../../assets/characters/seolwol-moving-slash-v2/run-slash-right-sheet.png?url';
import jumpSlashUrl from '../../assets/characters/seolwol-jump-slash-v1/jump-slash-right-sheet.png?url';
import walkThrowUrl from '../../assets/characters/seolwol-moving-throw-v1/walk-throw-right-sheet.png?url';
import runThrowUrl from '../../assets/characters/seolwol-moving-throw-v1/run-throw-right-sheet.png?url';
import jumpThrowUrl from '../../assets/characters/seolwol-moving-throw-v1/jump-throw-right-sheet.png?url';
import idle from '../../assets/characters/seolwol-idle/idle-right.json';
import walk from '../../assets/characters/seolwol-walk/walk-right.json';
import run from '../../assets/characters/seolwol-run/run-right.json';
import jump from '../../assets/characters/seolwol-jump/jump-right.json';
import wallSlide from '../../assets/characters/seolwol-wall-slide-v3/wall-slide-right.json';
import slash from '../../assets/characters/seolwol-slash/slash-right.json';
import throwing from '../../assets/characters/seolwol-throw/throw-right.json';
import hurt from '../../assets/characters/seolwol-hurt-v1/hurt-right.json';
import walkSlash from '../../assets/characters/seolwol-moving-slash-v2/walk-slash-right.json';
import runSlash from '../../assets/characters/seolwol-moving-slash-v2/run-slash-right.json';
import jumpSlash from '../../assets/characters/seolwol-jump-slash-v1/jump-slash-right.json';
import walkThrow from '../../assets/characters/seolwol-moving-throw-v1/walk-throw-right.json';
import runThrow from '../../assets/characters/seolwol-moving-throw-v1/run-throw-right.json';
import jumpThrow from '../../assets/characters/seolwol-moving-throw-v1/jump-throw-right.json';
import foxMikoUrl from '../../assets/characters/white-fox-miko/idle-animation-v1/idle-right-sheet.png?url';
import foxMiko from '../../assets/characters/white-fox-miko/idle-animation-v1/idle-right.json';
import foxMikoWalkUrl from '../../assets/characters/white-fox-miko/walk-v1/walk-right-sheet.png?url';
import foxMikoWalk from '../../assets/characters/white-fox-miko/walk-v1/walk-right.json';
import foxMikoRunUrl from '../../assets/characters/white-fox-miko/run-v2/run-right-sheet.png?url';
import foxMikoRun from '../../assets/characters/white-fox-miko/run-v2/run-right.json';
import foxMikoJumpUrl from '../../assets/characters/white-fox-miko/jump-v1/jump-right-sheet.png?url';
import foxMikoJump from '../../assets/characters/white-fox-miko/jump-v1/jump-right.json';
import foxMikoPortraitUrl from '../../assets/characters/white-fox-miko/portrait-v4-default/portrait.png?url';

export const FOX_MIKO_PORTRAIT = foxMikoPortraitUrl;

export const FOX_MIKO_IDLE = {
  key: 'fox-miko-idle-animation-v1', url: foxMikoUrl, ...foxMiko,
};
export const FOX_MIKO_WALK = {
  key: 'fox-miko-walk-v1', url: foxMikoWalkUrl, ...foxMikoWalk,
};
export const FOX_MIKO_RUN = {
  key: 'fox-miko-run-v2', url: foxMikoRunUrl, ...foxMikoRun,
};
export const FOX_MIKO_JUMP = {
  key: 'fox-miko-jump-v1', url: foxMikoJumpUrl, ...foxMikoJump,
};

export const CHARACTER = {
  idle: { url: idleUrl, data: idle },
  walk: { url: walkUrl, data: walk },
  run: { url: runUrl, data: run },
  jump: { url: jumpUrl, data: jump },
  wallSlide: { url: wallSlideUrl, data: wallSlide },
  slash: { url: slashUrl, data: slash },
  throw: { url: throwUrl, data: throwing },
  hurt: { url: hurtUrl, data: hurt },
  walkSlash: { url: walkSlashUrl, data: walkSlash },
  runSlash: { url: runSlashUrl, data: runSlash },
  jumpSlash: { url: jumpSlashUrl, data: jumpSlash },
  walkThrow: { url: walkThrowUrl, data: walkThrow },
  runThrow: { url: runThrowUrl, data: runThrow },
  jumpThrow: { url: jumpThrowUrl, data: jumpThrow },
};

export function timedFrame(frames: readonly { duration: number }[], elapsed: number, repeat: boolean): number {
  const total = frames.reduce((sum, frame) => sum + frame.duration, 0);
  let time = repeat ? elapsed % total : Math.min(elapsed, total - 1);
  for (let index = 0; index < frames.length; index++) {
    if (time < frames[index].duration) return index;
    time -= frames[index].duration;
  }
  return frames.length - 1;
}
