import type Phaser from 'phaser';
import { ELISE_KNIGHT_TEXTURE, KNIGHT_ATTACK_PINS } from './EliseKnight';
import type { KnightPose } from './EliseKnight';
import type { MagePose } from './EliseMage';
import { ELISE_SAINT_TEXTURE, SAINT_PRAYER_PINS } from './EliseSaint';
import type { SaintPose } from './EliseSaint';
import { PAPER_ART, PAPER_PINS, PAPER_TRANSFORM } from './ElisePaperArt';
import { HUMAN_TEXTURE, HUMAN_KNIGHT_TEXTURE, PAST_TRANSFORM } from './ElisePastArt';
import type { HumanKnightPose } from './EliseHumanKnight';

export const ELISE_MARIONETTE_ART = {
  boss: 'elise-marionette', knight: 'elise-paper-knight', mage: 'elise-paper-mage', saint: 'elise-paper-saint',
} as const;
export const ELISE_PUPPET_RATIO = 1.75;
type Role = 'knight' | 'mage' | 'saint';
type Pin = readonly [number, number];

// Pixel coordinates in each 192x156 frame: wrist, shoulder, head, shoulder, wrist.
// Ropes are rendered independently, never baked into a character texture.
export const ELISE_PUPPET_PINS: Record<Role, readonly Pin[]> = {
  knight: [[62, 116], [77, 89], [98, 44], [116, 89], [120, 105]],
  mage: [[70, 110], [81, 96], [98, 43], [112, 96], [128, 107]],
  saint: [[76, 88], [90, 86], [98, 50], [108, 88], [104, 100]],
};
type HangingPuppet = {
  role: Role; image: Phaser.GameObjects.Sprite; x: number; feet: number; phase: number; offsetX: number; offsetY: number;
};

/** Reusable visual cast: Elise below three oversized, sky-suspended paper marionettes. */
export class EliseMarionettes {
  readonly boss: Phaser.GameObjects.Sprite;
  readonly puppets: readonly HangingPuppet[];
  readonly puppetScale: number;
  private readonly strings: Phaser.GameObjects.Graphics;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly humanShadows: Phaser.GameObjects.Ellipse[];
  readonly royal = { knight: false, mage: false, saint: false };
  awakeningAge?: number;

  static preload(scene: Phaser.Scene, artBase: string) {
    for (const key of Object.values(ELISE_MARIONETTE_ART)) {
      if (!scene.textures.exists(key)) scene.load.image(key, artBase + key + '.png');
    }
  }

  constructor(scene: Phaser.Scene, x: number, readonly floor: number, readonly sky = 0,
    readonly scale = 1.17, boss?: Phaser.GameObjects.Sprite, shadow?: Phaser.GameObjects.Ellipse) {
    this.puppetScale = scale * ELISE_PUPPET_RATIO;
    this.strings = scene.add.graphics().setDepth(5.9);
    this.shadow = shadow ?? scene.add.ellipse(x, floor + 1, 74, 10, 0x352f2a, .18).setDepth(4);
    this.boss = (boss ?? scene.add.sprite(x, floor, ELISE_MARIONETTE_ART.boss))
      .setOrigin(.5, 151 / 156).setScale(scale).setDepth(7);
    const roles: readonly Role[] = ['knight', 'mage', 'saint'];
    this.puppets = roles.map((role, i) => {
      const px = x + (i - 1) * 290, feet = floor - 245 - (i === 1 ? 18 : 0);
      return { role, x: px, feet, offsetX: px - x, offsetY: feet - floor, phase: i * 2.1,
        image: scene.add.sprite(px, feet, ELISE_MARIONETTE_ART[role])
          .setOrigin(.5, 151 / 156).setScale(this.puppetScale).setDepth(6.5) };
    });
    this.humanShadows = roles.map(() => scene.add.ellipse(0, floor + 1, 105, 12, 0x3b4242, .17).setDepth(4).setVisible(false));
    this.update(0);
  }

  get x() { return this.boss.x; }

  setPosition(x: number, y: number) {
    this.boss.setPosition(x, y);
    return this;
  }

  setFacing(direction: number) {
    this.boss.setFlipX(direction < 0);
    return this;
  }

  homeFor(role: Role, now: number, reducedMotion = false) {
    const puppet = this.puppets.find(p => p.role === role)!;
    const phase = puppet.phase, floatTime = now * (1 + phase * .025);
    const direction = this.boss.flipX ? -1 : 1;
    const angle = reducedMotion ? 0 : (Math.sin(floatTime / 1720 + phase) * .032
      + Math.sin(floatTime / 2900 + phase * .7) * .009) * direction;
    const bob = reducedMotion ? 0 : Math.sin(floatTime / 1120 + phase) * 22
      + Math.sin(floatTime / 2070 + phase * 1.3) * 5;
    const drift = reducedMotion ? 0 : Math.sin(floatTime / 1580 + phase * 1.2) * 26
      + Math.sin(floatTime / 2730 + phase * .6) * 6;
    return { x: this.boss.x + puppet.offsetX + drift, y: this.boss.y + puppet.offsetY + bob, angle, direction };
  }

  update(now: number, reducedMotion = false, knightPose?: KnightPose, magePose?: MagePose, saintPose?: SaintPose) {
    const g = this.strings.clear().setVisible(true);
    this.humanShadows.forEach(s => s.setVisible(false));
    const breath = reducedMotion ? 0 : Math.sin(now / 720) * .004;
    this.boss.setScale(this.scale * (1 - breath * .3), this.scale * (1 + breath));
    this.shadow.setPosition(this.boss.x, this.floor + 1);
    for (const puppet of this.puppets) {
      puppet.x = this.boss.x + puppet.offsetX;
      puppet.feet = this.boss.y + puppet.offsetY;
      // Separate, slightly different rhythms avoid a synchronized mechanical pendulum.
      // Use simulation time so the whole rig freezes with the room.
      const phase = puppet.phase, floatTime = now * (1 + phase * .025);
      const attack = puppet.role === 'knight' ? knightPose : undefined;
      const saint = puppet.role === 'saint' ? saintPose : undefined;
      const motion = attack ?? (puppet.role === 'mage' ? magePose : saint);
      const pose = motion ?? this.homeFor(puppet.role, now, reducedMotion);
      const { angle, direction: mirror } = pose;
      const royal = this.royal[puppet.role];
      const frame = royal ? attack ? attack.frame + 1 : saint ? saint.frame + 1 : puppet.role === 'mage' ? magePose?.frame ?? 0 : 0
        : attack?.frame ?? saint?.frame ?? 0;
      const local = this.awakeningAge === undefined ? undefined : this.awakeningAge - PAPER_TRANSFORM.swaps[this.puppets.indexOf(puppet)];
      const fold = local === undefined || local < -180 || local > 400 || reducedMotion ? 1
        : local < 0 ? 1 - (1 + local / 180) * .48 : 1 + .22 * Math.exp(-local / 110) * Math.cos(local / 35);
      const sx = this.puppetScale * (reducedMotion ? 1 : motion?.stretchX ?? 1) * fold;
      const sy = this.puppetScale * (reducedMotion ? 1 : motion?.stretchY ?? 1) * fold;
      const tilt = angle + (this.awakeningAge !== undefined && !reducedMotion ? Math.sin(now / 25 + phase) * .035 : 0);
      const tall = royal || Boolean(attack), centerX = tall ? 144 : 96, footY = tall ? 187 : 151;
      puppet.image.setTexture(royal ? PAPER_ART[puppet.role] : attack ? ELISE_KNIGHT_TEXTURE : saint ? ELISE_SAINT_TEXTURE : ELISE_MARIONETTE_ART[puppet.role], frame)
        .setOrigin(.5, footY / (tall ? 192 : 156))
        .setPosition(pose.x, pose.y - (this.awakeningAge !== undefined ? Math.sin(Math.min(1, this.awakeningAge / PAPER_TRANSFORM.duration) * Math.PI) * 55 : 0))
        .setScale(sx, sy).setRotation(tilt).setFlipX(mirror < 0);
      const cosine = Math.cos(tilt), sine = Math.sin(tilt);
      const pins = royal ? PAPER_PINS[puppet.role][frame] : attack ? KNIGHT_ATTACK_PINS[attack.frame] : saint ? SAINT_PRAYER_PINS[saint.frame] : ELISE_PUPPET_PINS[puppet.role];
      pins.forEach(([px, py], index) => {
        const localX = (px - centerX) * sx * mirror;
        const localY = (py - footY) * sy;
        const endX = puppet.image.x + localX * cosine - localY * sine;
        const endY = puppet.image.y + localX * sine + localY * cosine;
        const startX = puppet.x + (index - 2) * 35 * this.scale * mirror, startY = this.sky - 25;
        const tension = this.awakeningAge !== undefined ? .9 : motion?.tension ?? 0;
        const bow = reducedMotion ? 0 : Math.sin(floatTime / 1400 + phase + index * .35) * 4 * (1 - tension)
          + Math.sin(now / 21 + index * 1.8) * tension * 5;
        g.lineStyle(1.8 + tension * .7, tension > .5 ? 0x796444 : 0x3b3631, .6 + tension * .15)
          .beginPath().moveTo(startX, startY);
        for (let step = 1; step <= 12; step++) {
          const t = step / 12;
          g.lineTo(startX + (endX - startX) * t + Math.sin(t * Math.PI) * bow,
            startY + (endY - startY) * t);
        }
        g.strokePath();
        g.fillStyle(0x494039, .75).fillCircle(endX, endY, 1.5);
      });
    }
  }

  /** Memory bodies keep a shared foot baseline; breathing never lifts their feet from the ground. */
  drawPast(now: number, age: number | undefined, width: number, playerX: number,
    homes: readonly { x: number; y: number }[], reducedMotion: boolean, knight?: HumanKnightPose) {
    this.strings.clear().setVisible(false);
    this.shadow.setVisible(false);
    this.puppets.forEach((p, i) => {
      const local = age === undefined ? Infinity : age - PAST_TRANSFORM.humans[i];
      const from = homes[i], targetX = width * (.27 + i * .23);
      const land = Math.max(0, Math.min(1, local / PAST_TRANSFORM.land));
      const descend = land * land * (3 - 2 * land);
      const human = local >= 0;
      const attack = human && i === 0 ? knight : undefined;
      const x = from.x + (targetX - from.x) * descend, y = from.y + (this.floor - from.y) * descend;
      const breath = reducedMotion || !human ? 0 : Math.sin(now / 860 + i * 2.1) * .004;
      const settle = reducedMotion || local < PAST_TRANSFORM.land ? 0
        : Math.exp(-(local - PAST_TRANSFORM.land) / 100) * .09;
      p.x = x; p.feet = y;
      p.image.setTexture(attack ? HUMAN_KNIGHT_TEXTURE : human ? HUMAN_TEXTURE : PAPER_ART[p.role], attack?.frame ?? (human ? i + (Math.floor(now / 1100 + i * .4) % 2) * 3 : 0))
        .setOrigin(.5, 187 / 192).setPosition(x, y).setRotation(0).clearTint().setAlpha(1)
        .setScale(this.puppetScale * (attack?.stretchX ?? 1 - breath * .4 + settle), this.puppetScale * (attack?.stretchY ?? 1 + breath - settle))
        .setFlipX(attack ? attack.direction < 0 : playerX < x);
      this.humanShadows[i].setVisible(human).setPosition(targetX, this.floor + 2).setAlpha(.17 * descend);
    });
  }

  destroy() {
    this.humanShadows.forEach(s => s.destroy());
    this.strings.destroy(); this.shadow.destroy(); this.boss.destroy();
    this.puppets.forEach(puppet => puppet.image.destroy());
  }
}
