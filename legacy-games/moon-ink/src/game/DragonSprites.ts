import type Phaser from 'phaser';
import { DRAGON_INK_TEXTURE } from './DragonAwakening';

export const DRAGON_TEXTURE = 'dragon-maiden';
export const DRAGON_FRAME = {
  idle: 0, blink: 1, runA: 2, runB: 3, rise: 4, fall: 5,
  wind: 6, strike: 7, recover: 8, hurt: 9, kneel: 10, dead: 11,
} as const;

export const DRAGON_ANIMATION = {
  idle: 'dragon-maiden/idle', run: 'dragon-maiden/run', rise: 'dragon-maiden/rise', fall: 'dragon-maiden/fall',
  attack: 'dragon-maiden/attack', hurt: 'dragon-maiden/hurt', defeat: 'dragon-maiden/defeat',
} as const;
export const DRAGON_INK_ANIMATION = Object.fromEntries(Object.entries(DRAGON_ANIMATION)
  .map(([name, key]) => [name, key.replace('dragon-maiden/', 'dragon-maiden-ink/')])) as Record<keyof typeof DRAGON_ANIMATION, string>;

/** Shared locomotion, hit and defeat poses. Breath uses its own three-cel strip. */
export function registerDragonAnimations(scene: Phaser.Scene) {
  for (const [texture, animations] of [[DRAGON_TEXTURE, DRAGON_ANIMATION], [DRAGON_INK_TEXTURE, DRAGON_INK_ANIMATION]] as const) {
    const cel = (frame: number, duration: number) => ({ key: texture, frame, duration });
    const clips = [
      { key: animations.idle, frames: [cel(DRAGON_FRAME.idle, 2600), cel(DRAGON_FRAME.blink, 95), cel(DRAGON_FRAME.idle, 900)], repeat: -1 },
      { key: animations.run, frames: [cel(DRAGON_FRAME.runA, 105), cel(DRAGON_FRAME.runB, 105)], repeat: -1 },
      { key: animations.rise, frames: [cel(DRAGON_FRAME.rise, 160)], repeat: 0 },
      { key: animations.fall, frames: [cel(DRAGON_FRAME.fall, 160)], repeat: 0 },
      { key: animations.attack, frames: [cel(DRAGON_FRAME.wind, 260), cel(DRAGON_FRAME.strike, 105), cel(DRAGON_FRAME.recover, 240)], repeat: 0 },
      { key: animations.hurt, frames: [cel(DRAGON_FRAME.hurt, 190)], repeat: 0 },
      { key: animations.defeat, frames: [cel(DRAGON_FRAME.kneel, 420), cel(DRAGON_FRAME.dead, 1200)], repeat: 0 },
    ];
    for (const clip of clips) {
      if (!scene.anims.exists(clip.key)) scene.anims.create({ ...clip, frameRate: 1000 });
    }
  }
}
