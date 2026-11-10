import type Phaser from 'phaser';
import type { Surface } from './world.ts';

const urls = import.meta.glob<string>('../../assets/audio/kenney/*.ogg', {
  eager: true, import: 'default', query: '?url',
});
const files = Object.fromEntries(Object.entries(urls).map(([path, url]) => [path.split('/').at(-1)!.slice(0, -4), url]));
const cues = {
  earth: ['earth-1', 'earth-2'],
  stone: ['stone-1', 'stone-2'],
  wood: ['wood-1', 'wood-2'],
  slash: ['blade-air-1', 'blade-air-2'],
  dash: ['blade-air-2'],
  throw: ['throw-air'],
  chop: ['blade-air-1'],
  hit: ['wood-impact'],
  finisher: ['wood-impact-heavy'],
  shurikenHit: ['metal-tick'],
  hurt: ['body-impact'],
  ui: ['button'],
} as const;
type Cue = keyof typeof cues;

export class GameSfx {
  private readonly turns: Partial<Record<Cue, number>> = {};

  constructor(private readonly scene: Phaser.Scene) {}

  preload(): void {
    for (const [name, url] of Object.entries(files)) {
      const key = `sfx:${name}`;
      if (!this.scene.cache.audio.exists(key)) this.scene.load.audio(key, url);
    }
  }

  play(cue: Cue, volume: number, rate = 1): boolean {
    const variants = cues[cue];
    const turn = this.turns[cue] ?? 0;
    const key = `sfx:${variants[turn % variants.length]}`;
    if (!this.scene.cache.audio.exists(key)) return false;
    this.turns[cue] = (turn + 1) % (variants.length * 2);
    const detune = variants.length > 1 ? (turn % 4 - 1.5) * 16 : 0;
    return this.scene.sound.play(key, { volume, rate, detune });
  }

  footstep(surface: Surface | undefined, gait: 'walk' | 'run' | 'land', impact = 0): void {
    if (!surface) return;
    const material = surface.material ?? (surface.kind === 'bridge' ? 'wood' : 'stone');
    const volume = gait === 'land' ? Math.min(0.38, 0.19 + impact / 2300) : gait === 'run' ? 0.23 : 0.15;
    this.play(material, volume, gait === 'land' ? 0.84 : gait === 'run' ? 1.08 : 0.98);
  }
}
