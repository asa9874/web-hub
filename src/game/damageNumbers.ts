import type Phaser from 'phaser';

const LOOKS = {
  melee: { size: 22, color: '#ffe3e1', glow: '#b76b8966', life: 0.64, peak: 1.16 },
  finisher: { size: 28, color: '#ffe2a6', glow: '#ed9a6b94', life: 0.74, peak: 1.22 },
  shuriken: { size: 19, color: '#deeeff', glow: '#7faad57a', life: 0.56, peak: 1.13 },
} as const;

type HitStyle = keyof typeof LOOKS;

const LANES = [
  { offset: 4, drift: 28, rise: 34 },
  { offset: -5, drift: 15, rise: 43 },
  { offset: 12, drift: 38, rise: 25 },
];
const MAX_NUMBERS = 16;

interface DamageNumber {
  text: Phaser.GameObjects.Text;
  style: HitStyle;
  x: number;
  y: number;
  dx: number;
  rise: number;
  age: number;
}

export class DamageNumbers {
  private readonly glints: Phaser.GameObjects.Graphics;
  private readonly active: DamageNumber[] = [];
  private lane = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly reducedMotion: boolean) {
    this.glints = scene.add.graphics().setDepth(102);
  }

  show(amount: number, hitX: number, hitY: number, direction: 1 | -1, style: HitStyle): void {
    if (this.active.length === MAX_NUMBERS) this.active.shift()!.text.destroy();
    const look = LOOKS[style];
    const lane = LANES[this.lane++ % LANES.length];
    const x = hitX + lane.offset * direction;
    const y = hitY - 10;
    const text = this.scene.add.text(x, y, String(amount), {
      fontFamily: 'Georgia, serif',
      fontStyle: style === 'finisher' ? 'italic bold' : 'bold',
      fontSize: `${look.size}px`,
      color: look.color,
      stroke: '#201526',
      strokeThickness: 3,
      shadow: { offsetX: 0, offsetY: 1, color: look.glow, blur: 5, fill: true },
      padding: { x: 6, y: 5 },
      resolution: 2,
    }).setOrigin(0.5).setDepth(101).setScale(this.reducedMotion ? 1 : 0.74);
    this.active.push({ text, style, x, y, dx: lane.drift * direction, rise: lane.rise, age: 0 });
  }

  update(dt: number): void {
    this.glints.clear();
    for (let index = this.active.length - 1; index >= 0; index--) {
      const popup = this.active[index];
      const look = LOOKS[popup.style];
      popup.age += dt;
      const progress = popup.age / look.life;
      if (progress >= 1) {
        popup.text.destroy();
        this.active.splice(index, 1);
        continue;
      }
      const fade = Math.max(0, (progress - 0.57) / 0.43);
      popup.text.setAlpha(1 - fade * fade * (3 - 2 * fade));
      if (this.reducedMotion) continue;

      const rise = 1 - (1 - progress) ** 2.5;
      const drift = 1 - (1 - progress) ** 2;
      const pop = 1 - (1 - Math.min(1, popup.age / 0.075)) ** 3;
      const settle = Math.max(0, 1 - (popup.age - 0.075) / 0.11);
      const scale = popup.age < 0.075
        ? 0.74 + (look.peak - 0.74) * pop
        : 1 + (look.peak - 1) * settle ** 2;
      popup.text.setPosition(
        popup.x + popup.dx * drift,
        popup.y - popup.rise * rise + 5 * Math.max(0, (progress - 0.72) / 0.28) ** 2,
      ).setScale(scale);
      if (popup.style === 'finisher' && popup.age < 0.24) this.drawGlints(popup);
    }
  }

  private drawGlints(popup: DamageNumber): void {
    const t = popup.age / 0.24;
    const direction = Math.sign(popup.dx);
    const x = popup.text.x + direction * (popup.text.displayWidth / 2 + 2 + t * 7);
    const y = popup.text.y - 5 - t * 5;
    const radius = 3.5 * (1 - t * 0.5);
    this.glints.fillStyle(0xffe7b8, 0.85 * (1 - t));
    this.glints.fillPoints([
      { x, y: y - radius },
      { x: x + radius * 0.55, y },
      { x, y: y + radius },
      { x: x - radius * 0.55, y },
    ], true);
    this.glints.fillRect(x + direction * 6, y + 6, 1, 1);
  }

  clear(): void {
    for (const { text } of this.active) text.destroy();
    this.active.length = 0;
    this.lane = 0;
    this.glints.clear();
  }

  snapshot() {
    return this.active.map(({ text, style, age }) => ({
      amount: Number(text.text), style, age, x: text.x, y: text.y, scale: text.scaleX, alpha: text.alpha,
    }));
  }
}
