import Phaser from 'phaser';

const INK = 0x292622;
const PAPER = 0xfffcf1;
const FX_DEPTH = 12;
const random = Phaser.Math.FloatBetween;
const CHIP_GRAVITY = 1320;
const MAX_CHIPS = 112;

const SWIPES = {
  sweep: { rx: 121, ry: 47, top: -8, start: -1.44, end: 1.36, tilt: -.09, turn: .15, width: 19, duration: 174 },
  rise: { rx: 98, ry: 83, top: -19, start: 1.50, end: -1.56, tilt: -.34, turn: -.17, width: 23, duration: 205 },
  chop: { rx: 134, ry: 85, top: -12, start: -1.65, end: 1.42, tilt: .27, turn: .22, width: 33, duration: 225 },
};
export type SlashMotion = keyof typeof SWIPES;
export type ImpactMotion = SlashMotion | 'talisman';

const BURST_ANGLES: Record<ImpactMotion, { heading: number; spread: number }> = {
  sweep: { heading: -.14, spread: .31 },
  rise: { heading: -.55, spread: .27 },
  chop: { heading: .24, spread: .32 },
  talisman: { heading: -.16, spread: .24 },
};

type Chip = {
  x: number; y: number; vx: number; vy: number; rotation: number; spin: number;
  size: number; color: number; age: number; life: number; rebounds: number; settled: boolean;
};

export class InkEffects {
  private readonly chips: Chip[] = [];
  private readonly chipLayer: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly reducedMotion: boolean,
    private readonly floor: number,
  ) {
    this.chipLayer = scene.add.graphics().setDepth(FX_DEPTH + 2);
  }

  animate(target: Phaser.GameObjects.GameObject, properties: Omit<Phaser.Types.Tweens.TweenBuilderConfig, 'targets'>) {
    this.scene.tweens.add({
      targets: target,
      ease: 'Quad.easeOut',
      ...properties,
      onComplete: () => target.destroy(),
    });
  }

  slash(x: number, y: number, direction: number, motion: SlashMotion) {
    const style = SWIPES[motion];
    const brush = this.scene.add.graphics().setPosition(x, y).setDepth(FX_DEPTH);
    const cursor = { progress: 0 };
    const paint = () => {
      const progress = cursor.progress;
      const head = Math.min(1, .26 + progress * 2.7);
      const tail = Math.max(0, (progress - .42) * 1.42);
      brush.clear().setAlpha(1 - Math.max(0, (progress - .4) / .6));
      brush.setScale(direction * (.91 + .18 * progress), .94 + .11 * progress);
      brush.setRotation(direction * (style.tilt + style.turn * progress));

      const ribbon = (inset: number, width: number, color: number, alpha: number) => {
        const outer: Phaser.Math.Vector2[] = [];
        const inner: Phaser.Math.Vector2[] = [];
        for (let i = 0; i <= 21; i++) {
          const u = i / 21;
          const t = Phaser.Math.Linear(tail, head, u);
          const angle = Phaser.Math.Linear(style.start, style.end, t);
          const thickness = width * Math.sin(u * Math.PI) ** .7 * (.5 + .5 * t);
          const dx = Math.cos(angle);
          const dy = Math.sin(angle);
          outer.push(new Phaser.Math.Vector2(13 + dx * (style.rx - inset), style.top + dy * (style.ry - inset)));
          inner.push(new Phaser.Math.Vector2(
            13 + dx * (style.rx - inset - thickness),
            style.top + dy * (style.ry - inset - thickness * .71),
          ));
        }
        brush.fillStyle(color, alpha).fillPoints(outer.concat(inner.reverse()), true);
      };

      ribbon(0, style.width, INK, 1);
      ribbon(4, style.width * .61, PAPER, .97);
      ribbon(style.width + 4, 5, INK, .48);
    };
    paint();
    this.scene.tweens.add({
      targets: cursor, progress: 1, duration: style.duration, ease: 'Linear',
      onUpdate: paint, onComplete: () => brush.destroy(),
    });
  }

  dust(x: number, y: number, direction = 0, count = 7) {
    for (let i = 0; i < count; i++) {
      const width = random(3, 12);
      const offset = random(-24, 24);
      const puff = this.scene.add.ellipse(x + offset * .25, y - 3, width, width * .62, PAPER, .88)
        .setStrokeStyle(1, INK, .33).setDepth(FX_DEPTH - 3);
      this.animate(puff, {
        x: puff.x + offset - direction * random(0, 38),
        y: puff.y - random(6, 26),
        scale: random(.8, 1.7),
        alpha: 0,
        duration: random(180, 310),
      });
    }
  }

  impact(
    x: number, y: number, direction: number, heavy = false, motion: ImpactMotion = 'sweep',
    kind: 'target' | 'surface' = 'target',
  ) {
    const terrain = kind === 'surface';
    const count = terrain ? (this.reducedMotion ? 8 : 16) : this.reducedMotion ? (heavy ? 22 : 14) : heavy ? 46 : 31;
    const size = terrain ? 14 : heavy ? 29 : 19;
    const { heading, spread } = BURST_ANGLES[motion];
    const flash = this.scene.add.rectangle(x + direction * 6, y, size, size, PAPER, this.reducedMotion ? .46 : .93)
      .setStrokeStyle(2.3, INK).setRotation(.73).setDepth(FX_DEPTH + 1);
    this.animate(flash, {
      x: x + direction * (heavy ? 35 : 25), y: y + Math.sin(heading) * 22,
      scale: heavy ? 2.15 : 1.7, alpha: 0, duration: heavy ? 132 : 104,
    });

    this.chips.splice(0, Math.max(0, this.chips.length + count - MAX_CHIPS));
    const energy = (terrain ? .62 : heavy ? 1.21 : 1) * (this.reducedMotion ? .64 : 1);
    for (let i = 0; i < count; i++) {
      const lead = i % 6 === 0;
      const angle = heading + random(-1, 1) * spread * (lead ? .42 : 1);
      const speed = (lead ? random(520, 690) : random(290, 565)) * energy;
      const launch = random(5, 16);
      const side = lead ? random(9, heavy ? 17 : 14) : random(3.3, heavy ? 9 : 7);
      this.chips.push({
        x: x + Math.cos(angle) * launch * direction, y: y + Math.sin(angle) * launch + random(-3, 3),
        vx: Math.cos(angle) * speed * direction,
        vy: Math.sin(angle) * speed,
        rotation: random(0, Math.PI * 2), spin: random(-16, 16),
        size: side, color: i % 5 === 0 ? PAPER : i % 4 === 0 ? 0x756b62 : INK,
        age: 0, life: random(.63, 1.0) + (heavy ? .16 : 0), rebounds: 1, settled: false,
      });
    }

    if (!terrain && !this.reducedMotion) this.scene.cameras.main.shake(heavy ? 160 : 110, heavy ? .006 : .0035, true);
  }

  update(delta: number) {
    const layer = this.chipLayer.clear();
    const dt = delta / 1000;
    let remaining = 0;
    for (const chip of this.chips) {
      chip.age += dt;
      if (chip.age >= chip.life) continue;

      chip.x += chip.vx * dt;
      if (!chip.settled) {
        chip.y += chip.vy * dt + CHIP_GRAVITY * dt * dt * .5;
        chip.vy += CHIP_GRAVITY * dt;
        chip.rotation += chip.spin * dt;
      } else {
        chip.vx *= Math.exp(-14 * dt);
      }

      const half = chip.size * .5;
      const a = Math.cos(chip.rotation) * half;
      const b = Math.sin(chip.rotation) * half;
      const contact = this.floor - Math.abs(a) - Math.abs(b);
      if (chip.y >= contact) {
        chip.y = contact;
        if (chip.vy > 0) {
          chip.vx *= .55;
          if (chip.rebounds && chip.vy > 93) {
            chip.vy *= -.34;
            chip.spin *= .57;
            chip.rebounds--;
          } else {
            chip.vy = 0;
            chip.settled = true;
          }
        }
      }

      const alpha = Math.min(1, (chip.life - chip.age) / .24);
      const { x, y } = chip;
      layer.beginPath();
      layer.moveTo(x - a + b, y - b - a);
      layer.lineTo(x + a + b, y + b - a);
      layer.lineTo(x + a - b, y + b + a);
      layer.lineTo(x - a - b, y - b + a);
      layer.closePath();
      layer.fillStyle(chip.color, alpha).fillPath();
      if (chip.color === PAPER) layer.lineStyle(1, INK, alpha * .85).strokePath();
      this.chips[remaining++] = chip;
    }
    this.chips.length = remaining;
  }
}
