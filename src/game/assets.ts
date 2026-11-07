import idleUrl from '../../assets/characters/seolwol-idle/idle-right-sheet.png?url';
import walkUrl from '../../assets/characters/seolwol-walk/walk-right-sheet.png?url';
import runUrl from '../../assets/characters/seolwol-run/run-right-sheet.png?url';
import jumpUrl from '../../assets/characters/seolwol-jump/jump-right-sheet.png?url';
import slashUrl from '../../assets/characters/seolwol-slash/slash-right-sheet.png?url';
import throwUrl from '../../assets/characters/seolwol-throw/throw-right-sheet.png?url';
import hurtUrl from '../../assets/characters/seolwol-hurt-v1/hurt-right-sheet.png?url';
import idle from '../../assets/characters/seolwol-idle/idle-right.json';
import walk from '../../assets/characters/seolwol-walk/walk-right.json';
import run from '../../assets/characters/seolwol-run/run-right.json';
import jump from '../../assets/characters/seolwol-jump/jump-right.json';
import slash from '../../assets/characters/seolwol-slash/slash-right.json';
import throwing from '../../assets/characters/seolwol-throw/throw-right.json';
import hurt from '../../assets/characters/seolwol-hurt-v1/hurt-right.json';

export const CHARACTER = {
  idle: { url: idleUrl, data: idle },
  walk: { url: walkUrl, data: walk },
  run: { url: runUrl, data: run },
  jump: { url: jumpUrl, data: jump },
  slash: { url: slashUrl, data: slash },
  throw: { url: throwUrl, data: throwing },
  hurt: { url: hurtUrl, data: hurt },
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
