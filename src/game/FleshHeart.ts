import Phaser from 'phaser';
import type { Actor } from './Arena';

export const FLESH_HEART_TEXTURE = 'nekotama-flesh-heart';
export const TENDRIL_TEXTURE = 'nekotama-flesh-tendril';
export const HEART = { summon: 790, count: 60, interval: 500, warning: 320, extend: 118, contact: 34, retract: 112, fade: 510 } as const;
export const HEART_ASSAULT_MS = HEART.warning + (HEART.count - 1) * HEART.interval +
  HEART.extend + HEART.contact + HEART.retract + HEART.fade;

type Stab = { x: number; y: number; at: number; struck: boolean };
type Field = { floor: number; left: number; right: number };
const ORB_SIZE = 266;
const RADIUS = ORB_SIZE * .43;

export class FleshHeart {
  private readonly orb: Phaser.GameObjects.Image;
  private readonly veins: Phaser.GameObjects.Graphics;
  private readonly warnings: Phaser.GameObjects.Graphics;
  private readonly tendril: Phaser.GameObjects.Image;
  private readonly path = new Phaser.Geom.Line();
  private readonly hurtbox = new Phaser.Geom.Rectangle();
  private readonly stabs: Stab[] = [];
  private born = Infinity;
  private assaultAt = Infinity;
  private lastAge = 0;
  private x = 0;
  private y = 0;

  constructor(scene: Phaser.Scene, private readonly field: Field, private readonly reducedMotion: boolean) {
    this.orb = scene.add.image(0, 0, FLESH_HEART_TEXTURE).setDepth(4.7).setVisible(false);
    this.veins = scene.add.graphics().setDepth(4.6);
    this.warnings = scene.add.graphics().setDepth(8);
    this.tendril = scene.add.image(0, 0, TENDRIL_TEXTURE).setOrigin(.5, 0).setDepth(5.5).setVisible(false);
  }

  summon(now: number, x: number, y: number) {
    this.clear();
    this.born = now;
    this.x = x;
    this.y = y;
    this.orb.setPosition(x, y).setVisible(true);
  }

  begin(now: number) {
    this.assaultAt = now;
    this.lastAge = -1;
    const { left, right, floor } = this.field;
    for (let index = 0; index < HEART.count; index++) {
      this.stabs.push({ x: Phaser.Math.FloatBetween(left + 26, right - 26), y: floor,
        at: HEART.warning + index * HEART.interval, struck: false });
    }
  }

  clear() {
    this.born = this.assaultAt = Infinity;
    this.stabs.length = 0;
    this.orb.setVisible(false);
    this.veins.clear();
    this.warnings.clear();
    this.tendril.setVisible(false);
  }

  update(now: number, target: Actor | undefined, onImpact: (x: number, y: number) => void,
    onLaunch: (x: number, y: number, angle: number) => void) {
    this.veins.clear();
    this.warnings.clear();
    this.tendril.setVisible(false);
    if (!Number.isFinite(this.born)) return 0;

    const spawn = Phaser.Math.Clamp((now - this.born) / HEART.summon, 0, 1);
    const age = now - this.assaultAt;
    const finish = HEART_ASSAULT_MS - HEART.fade;
    const opacity = 1 - Phaser.Math.Clamp((age - finish) / HEART.fade, 0, 1);
    if (!opacity) {
      this.clear();
      return 0;
    }
    const beat = (now - this.born) % 720;
    const pulse = Math.exp(-(((beat - 70) / 38) ** 2)) + .65 * Math.exp(-(((beat - 182) / 53) ** 2));
    const shotAge = age >= HEART.warning ? (age - HEART.warning) % HEART.interval : Infinity;
    const eject = age < finish ? Math.exp(-(((shotAge - 25) / 38) ** 2)) : 0;
    const swell = this.reducedMotion ? 1 : 1 + pulse * .068 - eject * .085;
    const size = ORB_SIZE * (.25 + .75 * Phaser.Math.Easing.Back.Out(spawn));
    this.orb.setDisplaySize(size * swell, size / Math.sqrt(swell)).setAlpha(spawn * opacity);
    this.veins.fillStyle(0x9a0c31, opacity * (.20 + pulse * .16))
      .fillCircle(this.x, this.y, RADIUS * (.95 + pulse * .18) * spawn);
    this.veins.lineStyle(2, 0xff4b5d, opacity * (.32 + pulse * .21))
      .strokeEllipse(this.x, this.y, ORB_SIZE * 1.11 * spawn, ORB_SIZE * 1.04 * spawn);

    if (target) {
      const { left, top, width, height } = target.body;
      this.hurtbox.setTo(left - 11, top - 11, width + 22, height + 22);
    }
    let hit = 0;
    const active = HEART.extend + HEART.contact;
    const end = active + HEART.retract;
    for (const stab of this.stabs) {
      const local = age - stab.at;
      if (local < -HEART.warning || local >= end) continue;
      const dx = stab.x - this.x;
      const dy = stab.y - this.y;
      const distance = Math.hypot(dx, dy);
      const ux = dx / distance;
      const uy = dy / distance;
      const fromX = this.x + ux * RADIUS * .83;
      const fromY = this.y + uy * RADIUS * .83;
      if (local < 0) {
        const ready = 1 + local / HEART.warning;
        this.warnings.lineStyle(4, 0x5b0c27, .65)
          .lineBetween(fromX, fromY, stab.x, stab.y);
        this.warnings.lineStyle(1.65, 0xff465f, .48 + ready * .48)
          .lineBetween(fromX, fromY, stab.x, stab.y);
        this.warnings.lineStyle(1.6, 0xff9b88, ready * .82)
          .lineBetween(stab.x - 9, stab.y - 3, stab.x + 9, stab.y - 3);
        continue;
      }
      const previous = this.lastAge - stab.at;
      if (previous < 0) onLaunch(fromX, fromY, Math.atan2(uy, ux));
      const reach = local < HEART.extend ? Phaser.Math.Easing.Cubic.Out(local / HEART.extend) :
        1 - Phaser.Math.Clamp((local - active) / HEART.retract, 0, 1) ** .78;
      const tipX = Phaser.Math.Linear(fromX, stab.x, reach);
      const tipY = Phaser.Math.Linear(fromY, stab.y, reach);
      const fullLength = distance - RADIUS * .83;
      // Slide the full-length image out of the orb, revealing the shaft behind the tip.
      // The same texture is pulled back in during retraction so its markings retain their size.
      this.tendril.setPosition(tipX, tipY).setRotation(Math.atan2(uy, ux) + Math.PI / 2)
        .setDisplaySize(48, fullLength)
        .setCrop(0, 0, this.tendril.width, Math.max(1, Math.ceil(this.tendril.height * reach)))
        .setVisible(reach > .002);

      const touchedGround = local >= HEART.extend && previous < HEART.extend;
      if (touchedGround) onImpact(stab.x, stab.y);
      if (target && !hit && !stab.struck && previous < active) {
        // Include a complete extension crossed by a slow frame before the retraction.
        const collisionReach = touchedGround || local >= active ? 1 : reach;
        this.path.setTo(fromX, fromY, Phaser.Math.Linear(fromX, stab.x, collisionReach),
          Phaser.Math.Linear(fromY, stab.y, collisionReach));
        if (Phaser.Geom.Intersects.LineToRectangle(this.path, this.hurtbox)) {
          stab.struck = true;
          hit = Math.sign(target.x - this.x) || 1;
        }
      }
    }
    this.lastAge = age;
    return hit;
  }

}
