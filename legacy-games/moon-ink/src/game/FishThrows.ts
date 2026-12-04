import Phaser from 'phaser';
import type { Actor } from './Arena';

const FISH_TEXTURE = 'nekotama-fish';
const INK = 0x322829;
const PAPER = 0xf7eedb;
const GRAVITY = 1460;
const FISH_RADIUS = 13;

type Flight = {
  sprite: Phaser.GameObjects.Image;
  x: number; y: number; vx: number; vy: number;
  landing: number; age: number; airtime: number; direction: number;
};
type Warning = { ready: boolean; progress: number; landings: number[] };

function makeFishTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(FISH_TEXTURE)) return;
  const texture = scene.textures.createCanvas(FISH_TEXTURE, 88, 52);
  if (!texture) throw new Error('Unable to create fish texture');
  const ink = texture.getContext();
  ink.lineCap = 'round';
  ink.lineJoin = 'round';
  ink.strokeStyle = '#2a2324';
  ink.lineWidth = 4;
  ink.fillStyle = '#97847d';
  ink.beginPath();
  ink.moveTo(26, 25);
  ink.quadraticCurveTo(16, 14, 6, 12);
  ink.lineTo(12, 26);
  ink.lineTo(5, 41);
  ink.quadraticCurveTo(17, 39, 29, 30);
  ink.moveTo(35, 17);
  ink.lineTo(48, 6);
  ink.quadraticCurveTo(55, 10, 59, 17);
  ink.moveTo(42, 36);
  ink.lineTo(54, 46);
  ink.lineTo(60, 36);
  ink.fill();
  ink.stroke();

  const body = ink.createLinearGradient(0, 14, 0, 41);
  body.addColorStop(0, '#b6a29b');
  body.addColorStop(.48, '#d1c2b7');
  body.addColorStop(.5, '#f7eedb');
  body.addColorStop(1, '#e1cbb9');
  ink.fillStyle = body;
  ink.beginPath();
  ink.moveTo(22, 27);
  ink.bezierCurveTo(42, 8, 66, 10, 82, 22);
  ink.quadraticCurveTo(87, 25, 81, 30);
  ink.bezierCurveTo(60, 45, 41, 43, 22, 27);
  ink.fill();
  ink.stroke();
  ink.lineWidth = 2.6;
  ink.beginPath();
  ink.moveTo(65, 18);
  ink.quadraticCurveTo(58, 25, 65, 34);
  ink.moveTo(43, 24);
  ink.quadraticCurveTo(46, 27, 43, 30);
  ink.moveTo(51, 23);
  ink.quadraticCurveTo(54, 27, 51, 31);
  ink.stroke();
  ink.fillStyle = '#2a2324';
  ink.beginPath();
  ink.arc(74, 22, 2.7, 0, Math.PI * 2);
  ink.fill();
  texture.refresh();
}

export class FishThrows {
  private readonly flights: Flight[] = [];
  private readonly ready: Phaser.GameObjects.Image;
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly hitArea = new Phaser.Geom.Rectangle();
  private readonly path = new Phaser.Geom.Line();

  constructor(private readonly scene: Phaser.Scene, private readonly floor: number, private readonly reducedMotion: boolean) {
    makeFishTexture(scene);
    this.ready = scene.add.image(0, 0, FISH_TEXTURE).setScale(.69).setDepth(11).setVisible(false);
    this.ink = scene.add.graphics().setDepth(5);
  }

  launch(x: number, y: number, landing: number) {
    const airtime = .64 + Math.min(Math.abs(landing - x) * .00039, .22);
    const direction = Math.sign(landing - x) || 1;
    const sprite = this.scene.add.image(x, y, FISH_TEXTURE).setScale(.74).setDepth(11)
      .setFlipX(direction < 0).setRotation(direction * -.42);
    this.flights.push({
      sprite, x, y, landing, age: 0, airtime, direction,
      vx: (landing - x) / airtime,
      vy: (this.floor - 11 - y) / airtime - GRAVITY * airtime / 2,
    });
  }

  clear() {
    for (const flight of this.flights) flight.sprite.destroy();
    this.flights.length = 0;
    this.ready.setVisible(false);
    this.ink.clear();
  }

  advance(delta: number, target: Actor | undefined,
    onHit: (direction: number) => void, onLand: (x: number, direction: number) => void) {
    if (!this.flights.length) return;
    if (target) {
      const { left, top, width, height } = target.body;
      this.hitArea.setTo(left - FISH_RADIUS, top - FISH_RADIUS, width + FISH_RADIUS * 2, height + FISH_RADIUS * 2);
    }
    for (let index = 0; index < this.flights.length;) {
      const flight = this.flights[index];
      const { sprite, direction } = flight;
      const age = Math.min(flight.age + delta / 1000, flight.airtime);
      const x = flight.x + flight.vx * age;
      const y = flight.y + (flight.vy + GRAVITY * age / 2) * age;
      this.path.setTo(sprite.x, sprite.y, x, y);
      const hit = target && Phaser.Geom.Intersects.LineToRectangle(this.path, this.hitArea);
      if (hit || age >= flight.airtime) {
        this.flights.splice(index, 1);
        sprite.destroy();
        if (hit) {
          onHit(direction);
          return;
        }
        onLand(flight.landing, direction);
        continue;
      }

      flight.age = age;
      const pitch = Math.atan2(flight.vy + GRAVITY * age, Math.max(125, Math.abs(flight.vx)));
      const flutter = this.reducedMotion ? 0 : Math.sin(age * 36) * .1;
      sprite.setPosition(x, y).setFlipX(direction < 0).setRotation(direction * (pitch + flutter));
      index++;
    }
  }

  draw(boss: Actor | undefined, warning?: Warning) {
    this.ink.clear();
    this.ready.setVisible(Boolean(boss && warning?.ready));
    if (boss && warning) {
      const { progress, landings } = warning;
      const lift = this.reducedMotion ? 0 : 15 * Math.sin(progress * Math.PI / 2);
      this.ready.setPosition(boss.x + boss.direction * 32, boss.y - 87 - lift)
        .setRotation(boss.direction * -.46).setFlipX(boss.direction < 0);
      for (const landing of landings) this.drawMarker(landing, this.reducedMotion ? .45 : .28 + progress * .3);
    }
    for (const flight of this.flights) {
      const progress = flight.age / flight.airtime;
      this.drawMarker(flight.landing, .47 + progress * .35);
      if (this.reducedMotion) continue;
      const { x, y } = flight.sprite;
      const tail = Math.max(0, flight.age - .09);
      this.ink.lineStyle(4, INK, .3).lineBetween(
        flight.x + flight.vx * tail, flight.y + (flight.vy + GRAVITY * tail / 2) * tail, x, y);
      this.ink.lineStyle(1.5, PAPER, .9).lineBetween(
        flight.x + flight.vx * tail, flight.y + (flight.vy + GRAVITY * tail / 2) * tail - 2, x, y - 2);
    }
  }

  private drawMarker(x: number, strength: number) {
    const y = this.floor - 9;
    this.ink.fillStyle(PAPER, strength * .53).fillEllipse(x, y, 44, 13);
    this.ink.lineStyle(3, 0x794741, strength).strokeEllipse(x, y, 44, 13);
    this.ink.lineStyle(1, PAPER, strength).strokeEllipse(x, y - 1, 43, 12);
    this.ink.lineStyle(1.8, INK, strength).lineBetween(x - 6, y, x + 6, y).lineBetween(x, y - 3, x, y + 3);
  }
}
