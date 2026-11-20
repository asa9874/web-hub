import Phaser from 'phaser';
import type { Actor } from './Arena';

export const FEATHER_ATTACK = { wind: 660, recover: 900 } as const;
const FEATHER_KEY = 'blood-feather';
const BANKS = 3;
const PER_BANK = 24;
const HOLD = 900;
const FADE = 255;
const INK = 0x591626;
const SCARLET = 0xef4352;
const LIGHT = 0xffbd9c;

type Field = { floor: number; left: number; right: number };
type Bank = { start: number; end: number };
type Ray = { landing: number; dx: number; dy: number; angle: number };
type Feather = Ray & { sprite: Phaser.GameObjects.Image; delay: number; time: number; embed: number; planted: boolean };

function makeFeatherTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(FEATHER_KEY)) return;
  const texture = scene.textures.createCanvas(FEATHER_KEY, 42, 112);
  if (!texture) throw new Error('Unable to create feather texture');
  const ctx = texture.getContext();
  const pigment = ctx.createLinearGradient(4, 5, 39, 89);
  pigment.addColorStop(0, '#ffb393');
  pigment.addColorStop(.29, '#ff4356');
  pigment.addColorStop(.66, '#c92642');
  pigment.addColorStop(1, '#69162f');
  ctx.beginPath();
  ctx.moveTo(21, 2);
  ctx.bezierCurveTo(4, 14, 0, 40, 8, 61);
  ctx.lineTo(14, 53);
  ctx.lineTo(12, 70);
  ctx.quadraticCurveTo(17, 84, 27, 94);
  ctx.lineTo(32, 107);
  ctx.lineTo(35, 106);
  ctx.lineTo(31, 91);
  ctx.bezierCurveTo(39, 72, 42, 59, 36, 44);
  ctx.lineTo(32, 51);
  ctx.lineTo(35, 33);
  ctx.quadraticCurveTo(31, 14, 21, 2);
  ctx.closePath();
  ctx.fillStyle = pigment;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#371425';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(21, 6);
  ctx.quadraticCurveTo(17, 40, 31, 99);
  ctx.strokeStyle = '#ffae95';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(21, 36);
  ctx.lineTo(10, 26);
  ctx.moveTo(23, 55);
  ctx.lineTo(36, 39);
  ctx.moveTo(25, 72);
  ctx.lineTo(14, 65);
  ctx.moveTo(27, 82);
  ctx.lineTo(35, 72);
  ctx.strokeStyle = '#8e1d39';
  ctx.lineWidth = 2;
  ctx.stroke();
  texture.refresh();
}

export class BloodFeathers {
  private banks: Bank[] = [];
  private readonly rays: Ray[] = [];
  private readonly feathers: Feather[] = [];
  private readonly warning: Phaser.GameObjects.Graphics;
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly hurtbox = new Phaser.Geom.Rectangle();
  private readonly trace = new Phaser.Geom.Line();
  private warnedAt = Infinity;
  private releasedAt = Infinity;
  private originX = 0;
  private originY = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly field: Field, private readonly reducedMotion: boolean) {
    makeFeatherTexture(scene);
    this.warning = scene.add.graphics().setDepth(5);
    this.ink = scene.add.graphics().setDepth(10);
  }

  prepare(now: number, x: number, y: number, playerX: number, viewWidth: number) {
    this.clear();
    const { left, right } = this.field;
    const range = Phaser.Math.Clamp(viewWidth * .73, 710, 1320);
    const half = range / 2;
    const center = Phaser.Math.Clamp(Phaser.Math.Linear(x, playerX, .58), left + half + 8, right - half - 8);
    const drop = this.field.floor - y;
    // Leave enough room between the rays for a grounded player at head height too.
    const gap = Math.min(range * .32, 72 + 78 * (Math.abs(center - x) + half) / drop);
    const bankWidth = (range - (BANKS - 1) * gap) / BANKS;
    this.banks = Array.from({ length: BANKS }, (_, index) => {
      const start = center - half + index * (bankWidth + gap);
      return { start, end: start + bankWidth };
    });
    this.originX = x;
    this.originY = y;
    for (const bank of this.banks) {
      const start = Math.atan2(bank.start - x, drop);
      const end = Math.atan2(bank.end - x, drop);
      for (let index = 0; index < PER_BANK; index++) {
        const angle = Phaser.Math.Linear(start, end, (index + .5) / PER_BANK);
        this.rays.push({ landing: x + drop * Math.tan(angle), dx: Math.sin(angle), dy: Math.cos(angle), angle });
      }
    }
    this.warnedAt = now;
  }

  release(now: number) {
    this.releasedAt = now;
    const drop = this.field.floor - this.originY;
    for (const [index, ray] of this.rays.entries()) {
      const length = 44 + (index % 7) * 4;
      const sprite = this.scene.add.image(this.originX, this.originY, FEATHER_KEY)
        .setOrigin(.5, 0).setDepth(11).setVisible(false)
        .setDisplaySize(length * .33, length).setRotation(Math.PI - ray.angle);
      this.feathers.push({
        ...ray, sprite, delay: (index % 9) * 5, time: drop / ray.dy / (1.58 + (index % 7) * .032),
        embed: 9 + (index % 4), planted: false,
      });
    }
  }

  clear() {
    for (const { sprite } of this.feathers) sprite.destroy();
    this.feathers.length = 0;
    this.banks.length = 0;
    this.rays.length = 0;
    this.warnedAt = this.releasedAt = Infinity;
    this.warning.clear();
    this.ink.clear();
  }

  update(now: number, target?: Actor) {
    this.ink.clear();
    this.drawWarning(now);
    if (!this.feathers.length) return 0;
    if (target) {
      const { left, top, width, height } = target.body;
      this.hurtbox.setTo(left - 4, top - 4, width + 8, height + 8);
    }

    const { floor } = this.field;
    let hit = 0;
    let visible = false;
    for (const f of this.feathers) {
      const { sprite, landing, delay, time, dx, dy, embed } = f;
      const age = now - this.releasedAt - delay;
      if (age < 0) {
        visible = true;
        continue;
      }
      const sinceLanding = age - time;
      if (sinceLanding >= HOLD + FADE) {
        sprite.setVisible(false);
        continue;
      }
      visible = true;
      sprite.setVisible(true);
      if (!f.planted) {
        const progress = Math.min(1, age / time);
        const x = Phaser.Math.Linear(this.originX, landing, progress);
        const y = Phaser.Math.Linear(this.originY, floor, progress);
        this.trace.setTo(sprite.x, sprite.y, x, y);
        if (target && !hit && Phaser.Geom.Intersects.LineToRectangle(this.trace, this.hurtbox)) {
          hit = Math.sign(dx) || Math.sign(target.x - this.originX) || 1;
        }
        sprite.setPosition(x, y);
        if (progress === 1) {
          f.planted = true;
          const cut = Math.round(sprite.height * embed / sprite.displayHeight);
          sprite.setCrop(0, cut, sprite.width, sprite.height - cut)
            .setPosition(x + dx * embed, y + dy * embed).setDepth(1.85);
        } else if (!this.reducedMotion) {
          const tail = sprite.displayHeight;
          this.ink.lineStyle(3, SCARLET, .37).lineBetween(x - dx * tail * 1.8, y - dy * tail * 1.8, x - dx * tail, y - dy * tail);
          this.ink.lineStyle(1, LIGHT, .71).lineBetween(x - dx * tail * 1.36, y - dy * tail * 1.36, x - dx * tail, y - dy * tail);
        }
      }
      if (f.planted) {
        sprite.setAlpha(1 - Math.max(0, (sinceLanding - HOLD) / FADE));
        if (sinceLanding < 108 && !this.reducedMotion) {
          const lift = sinceLanding * .09;
          this.ink.fillStyle(LIGHT, .88 * (1 - sinceLanding / 108))
            .fillTriangle(landing - 6 - lift, floor - 2, landing + 6 + lift, floor - 2, landing, floor - 7 - lift);
        }
      }
    }
    if (!visible) this.clear();
    return hit;
  }

  private drawWarning(now: number) {
    this.warning.clear();
    const age = now - this.releasedAt;
    if (!this.banks.length || age > 610) return;
    const charge = Phaser.Math.Clamp((now - this.warnedAt) / FEATHER_ATTACK.wind, 0, 1);
    const alpha = (.58 + charge * .30) * (1 - Math.max(0, age - 290) / 320);
    const y = this.field.floor;
    if (age < 110) {
      const strength = (this.reducedMotion ? .70 : .45 + charge * .41) * (1 - Math.max(0, age) / 110);
      const startY = Phaser.Math.Linear(this.originY, y, .075);
      for (const [index, { landing }] of this.rays.entries()) {
        const edge = index % PER_BANK === 0 || index % PER_BANK === PER_BANK - 1;
        const startX = Phaser.Math.Linear(this.originX, landing, .075);
        this.warning.lineStyle(edge ? 6 : 3, INK, strength * .74).lineBetween(startX, startY, landing, y);
        this.warning.lineStyle(edge ? 3 : 1.7, edge ? 0xff8579 : 0xff515e, Math.min(1, strength * (edge ? 1.45 : 1)))
          .lineBetween(startX, startY, landing, y);
      }
    }
    for (const { start, end } of this.banks) {
      this.warning.fillStyle(INK, alpha * .68).fillRect(start, y - 13, end - start, 13);
      this.warning.lineStyle(2, LIGHT, alpha).lineBetween(start, y - 12, end, y - 12);
      this.warning.fillStyle(SCARLET, alpha);
      for (let x = start + 14; x < end - 5; x += 24) {
        this.warning.fillTriangle(x - 5, y - 9, x + 5, y - 9, x, y - 3);
      }
    }
  }
}
