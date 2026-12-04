import type Phaser from 'phaser';
import { FOX_MIKO_IDLE, FOX_MIKO_JUMP, FOX_MIKO_RUN } from './assets.ts';
import type { MonsterStrike } from './monsterAttack.ts';

export const SPIRIT_LIFETIME = 11;
export const SPIRIT_FORM_TIME = 0.42;
export const SPIRIT_STRIKE = {
  windup: 0.34, active: 0.12, recovery: 0.43,
  damage: 8, triggerRange: 51, near: 3, reach: 58, height: 52,
} satisfies MonsterStrike;

export function spiritTexture(key: string, advanced = false): string {
  return key + (advanced ? '-advanced-spirit' : '-spirit');
}

export function createSpiritTextures(textures: Phaser.Textures.TextureManager, advanced = false): void {
  for (const asset of [FOX_MIKO_IDLE, FOX_MIKO_RUN, FOX_MIKO_JUMP]) {
    const key = spiritTexture(asset.key, advanced);
    if (textures.exists(key)) continue;
    const source = textures.get(asset.key).getSourceImage();
    if (!(source instanceof HTMLImageElement)) throw new Error('Kohaku sprites must be loaded as images');
    const texture = textures.createCanvas(key, source.width, source.height);
    if (!texture) throw new Error('Unable to create Kohaku spirit texture');
    const { context } = texture;
    context.drawImage(source, 0, 0);
    const pixels = context.getImageData(0, 0, source.width, source.height);
    const { data } = pixels;
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const light = 0.28 * r + 0.60 * g + 0.12 * b;
      const warm = Math.max(0, r - g);
      data[i] = advanced ? 34 + light * 0.89 + warm * 0.30 : 12 + light * 0.72;
      data[i + 1] = advanced ? 23 + light * 0.94 : 27 + light * 0.87 + warm * 0.13;
      data[i + 2] = advanced ? 65 + light * 0.83 + warm * 0.49 : 62 + light * 0.79 + warm * 0.31;
    }
    context.putImageData(pixels, 0, 0);
    for (let frame = 0; frame < asset.frames.length; frame++) {
      texture.add(frame, 0, frame * asset.frameWidth, 0, asset.frameWidth, asset.frameHeight);
    }
    texture.refresh();
  }
}
