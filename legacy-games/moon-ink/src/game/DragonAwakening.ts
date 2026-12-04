import Phaser from 'phaser';

export const DRAGON_INK_TEXTURE = 'dragon-maiden-ink';
export const DRAGON_INK_BREATH_TEXTURE = 'dragon-maiden-ink-breath';
export const DRAGON_INK_TAIL_TEXTURE = 'dragon-maiden-ink-tail';
export const INK_DRAGON = { hp: 18, fallen: 2000, rise: 1600, burst: 760, speed: 1.25, rest: 600, range: 780, distance: 760 } as const;
type AwakeningView = { stage: 'fallen' | 'awakening' | 'active' | 'dead'; age: number; x: number; y: number };

/** Ink climbs from the ground, breaks into a brushstroke burst, then settles to a quiet aura. */
export class DragonAwakening {
  private readonly wash: Phaser.GameObjects.Rectangle;
  private readonly back: Phaser.GameObjects.Graphics;
  private readonly front: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, width: number, height: number, private readonly reducedMotion: boolean) {
    this.wash = scene.add.rectangle(0, 0, width, height, 0x242b35).setOrigin(0).setDepth(1.1).setAlpha(0);
    this.back = scene.add.graphics().setDepth(5.7);
    this.front = scene.add.graphics().setDepth(8);
  }

  draw(view: AwakeningView | undefined, now: number) {
    const back = this.back.clear(), front = this.front.clear();
    if (!view) { this.wash.setAlpha(0); return; }
    const { stage, age, x, y } = view;
    const waking = stage === 'awakening', active = stage === 'active';
    const charge = waking ? Math.min(1, age / INK_DRAGON.burst)
      : stage === 'fallen' ? Phaser.Math.Clamp((age - 1050) / 950, 0, 1) * .5 : 1;
    this.wash.setAlpha(stage === 'fallen' ? charge * .08 : waking ? .1 + charge * .13 : .13);
    if (stage === 'dead') return;
    const strength = active ? .36 : charge;
    back.setPosition(x, y); front.setPosition(x, y);
    back.fillStyle(0x242a33, strength * .24).fillEllipse(0, 0, waking ? 260 + charge * 140 : 145, 28);
    const clock = this.reducedMotion ? now * .0006 : now * .0016;
    for (let i = 0; i < (active ? 5 : 10); i++) {
      const phase = (clock + i * .137) % 1;
      const height = (active ? 110 : 255) * phase;
      const side = i % 2 ? 1 : -1, spread = active ? 48 : 85 + charge * 65;
      const px = side * (spread * (1 - phase * .65) + Math.sin(phase * 7 + i) * 12);
      const opacity = Math.sin(phase * Math.PI) * strength;
      back.fillStyle(i % 3 ? 0x252a32 : 0x55606b, opacity * .78)
        .fillEllipse(px, -height, 10 + (1 - phase) * 20, 12 + phase * 35);
      back.fillStyle(0xd9c18b, opacity * .72).fillTriangle(px, -height - 12, px + 3, -height, px - 3, -height + 7);
    }
    if (!waking) return;
    // Upright tapered ink ribbons gather around her without covering her face.
    for (const side of [-1, 1]) {
      const points = [
        { x: side * 118, y: 0 }, { x: side * 103, y: -66 }, { x: side * 88, y: -120 },
        { x: side * 112, y: -210 * charge }, { x: side * 76, y: -145 * charge },
        { x: side * 68, y: -70 }, { x: side * 92, y: 0 },
      ].map(p => new Phaser.Math.Vector2(p.x, p.y));
      back.fillStyle(0x202631, .74 * charge).fillPoints(points, true);
    }
    const burstAge = age - INK_DRAGON.burst;
    if (burstAge >= 0 && burstAge < 650) {
      const t = burstAge / 650, radius = 70 + (1 - (1 - t) ** 3) * 330;
      front.lineStyle(5 * (1 - t) + 1, 0x2a303b, (1 - t) * .8).strokeEllipse(0, -50, radius * 2, radius * 1.12);
      front.lineStyle(2, 0xe8d8b2, (1 - t) * .85).strokeEllipse(0, -50, radius * 1.84, radius);
      for (let i = 0; i < 19; i++) {
        const angle = i * 2.399, rx = Math.cos(angle), ry = Math.sin(angle) * .65;
        front.lineStyle(2 + i % 3, i % 4 ? 0x242a33 : 0xc2aa78, (1 - t) * .8)
          .lineBetween(rx * radius * .5, -50 + ry * radius * .5, rx * radius, -50 + ry * radius);
      }
    }
  }
}
