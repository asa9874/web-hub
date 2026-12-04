import Phaser from 'phaser';
import type { Actor } from './Arena';
import { SPEAR_TEXTURE } from './GroundSpears';

const SPEED = 1060;
const GRAVITY = 590;
const LENGTH = 133;
const WIDTH = 19;
const BLADE_RADIUS = 6;
const EMBED = 25;
const HOLD = 890;
const FADE = 250;
const AIM_OFFSETS = [13, -12, 24];

type Field = { floor: number; left: number; right: number };
type Surface = 'floor' | 'wall';
type Flight = { sprite: Phaser.GameObjects.Image; vx: number; vy: number };
type Embedded = { sprite: Phaser.GameObjects.Image; age: number };
type Contact = { x: number; y: number; direction: number; surface: Surface };

export class SpearThrows {
  private readonly flights: Flight[] = [];
  private readonly embedded: Embedded[] = [];
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly bladePath = new Phaser.Geom.Line();
  private readonly hurtbox = new Phaser.Geom.Rectangle();

  constructor(private readonly scene: Phaser.Scene, private readonly field: Field, private readonly reducedMotion: boolean) {
    this.ink = scene.add.graphics().setDepth(10);
  }

  launch(boss: Actor, player: Actor, index: number, hand?: { x: number; y: number }) {
    const { direction } = boss;
    const x = Phaser.Math.Clamp(hand?.x ?? boss.x + direction * 57, this.field.left + 3, this.field.right - 3);
    const y = hand?.y ?? boss.y - 75;
    const aimY = player.body.center.y + AIM_OFFSETS[index];
    const distance = Math.max(120, (player.x - x) * direction);
    const drop = GRAVITY * (distance / SPEED) ** 2 / 2;
    const pitch = Phaser.Math.Clamp(Math.atan2(aimY - y - drop, distance), -.42, .82);
    const vx = direction * Math.cos(pitch) * SPEED;
    const vy = Math.sin(pitch) * SPEED;
    // Leave the shaft near the open hand instead of drawing it across the airborne body.
    const lead = hand ? Math.min(LENGTH * .78, Math.hypot(player.x - x, aimY - y) * .42) : 0;
    const tipX = Phaser.Math.Clamp(x + lead * vx / SPEED, this.field.left + 3, this.field.right - 3);
    const tipY = y + lead * vy / SPEED;
    const sprite = this.scene.add.image(tipX, tipY, SPEAR_TEXTURE).setOrigin(.5, 0).setDisplaySize(WIDTH, LENGTH)
      .setRotation(Math.atan2(vy, vx) + Math.PI / 2).setDepth(11);
    this.flights.push({ sprite, vx, vy });
  }

  clear() {
    for (const { sprite } of this.flights) sprite.destroy();
    for (const { sprite } of this.embedded) sprite.destroy();
    this.flights.length = this.embedded.length = 0;
    this.ink.clear();
  }

  advance(delta: number, target: Actor | undefined,
    onHit: (direction: number) => void, onStick: (contact: Contact) => void) {
    const { floor, left, right } = this.field;
    const dt = delta / 1000;
    for (let index = this.embedded.length - 1; index >= 0; index--) {
      const spear = this.embedded[index];
      spear.age += delta;
      if (spear.age >= HOLD + FADE) {
        spear.sprite.destroy();
        this.embedded.splice(index, 1);
      } else {
        spear.sprite.setAlpha(1 - Math.max(0, (spear.age - HOLD) / FADE));
      }
    }

    if (target) {
      const { x, y, width, height } = target.body;
      this.hurtbox.setTo(x - BLADE_RADIUS, y - BLADE_RADIUS, width + BLADE_RADIUS * 2, height + BLADE_RADIUS * 2);
    }
    for (let index = 0; index < this.flights.length;) {
      const flight = this.flights[index];
      const { sprite, vx, vy } = flight;
      const direction = Math.sign(vx);
      const wall = direction < 0 ? left : right;
      const dx = vx * dt;
      const dy = (vy + GRAVITY * dt / 2) * dt;
      let fraction = 1;
      let surface: Surface | undefined;
      if (dx && (sprite.x + dx - wall) * direction >= 0) {
        fraction = (wall - sprite.x) / dx;
        surface = 'wall';
      }
      if (dy > 0 && sprite.y + dy >= floor) {
        const floorFraction = (floor - sprite.y) / dy;
        if (floorFraction <= fraction) {
          fraction = floorFraction;
          surface = 'floor';
        }
      }

      const oldX = sprite.x;
      const oldY = sprite.y;
      const x = oldX + dx * fraction;
      const y = oldY + dy * fraction;
      flight.vy = vy + GRAVITY * dt * fraction;
      const angle = Math.atan2(flight.vy, vx);
      this.bladePath.setTo(oldX - Math.cos(angle) * 12, oldY - Math.sin(angle) * 12, x, y);
      if (target && Phaser.Geom.Intersects.LineToRectangle(this.bladePath, this.hurtbox)) {
        this.flights.splice(index, 1);
        sprite.destroy();
        onHit(direction);
        return;
      }

      sprite.setPosition(x, y).setRotation(angle + Math.PI / 2);
      if (surface) {
        this.flights.splice(index, 1);
        // Crop the part of the blade that has passed through the surface.
        const cropped = Math.round(sprite.height * EMBED / LENGTH);
        sprite.setCrop(0, cropped, sprite.width, sprite.height - cropped)
          .setPosition(x + Math.cos(angle) * EMBED, y + Math.sin(angle) * EMBED)
          .setDepth(surface === 'floor' ? 1.85 : 11);
        this.embedded.push({ sprite, age: 0 });
        onStick({ x, y, direction, surface });
      } else {
        index++;
      }
    }
  }

  draw() {
    this.ink.clear();
    if (this.reducedMotion) return;
    for (const { sprite, vx, vy } of this.flights) {
      const angle = Math.atan2(vy, vx);
      const x = sprite.x - Math.cos(angle) * LENGTH;
      const y = sprite.y - Math.sin(angle) * LENGTH;
      this.ink.lineStyle(7, 0xa8233e, .36)
        .lineBetween(x - vx * .055, y - vy * .055, sprite.x - vx * .021, sprite.y - vy * .021);
      this.ink.lineStyle(2, 0xffb888, .92)
        .lineBetween(x - vx * .038, y - vy * .038, sprite.x - vx * .031, sprite.y - vy * .031);
    }
  }
}
