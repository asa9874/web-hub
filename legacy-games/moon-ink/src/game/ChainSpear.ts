import Phaser from 'phaser';
import type { Actor } from './Arena';
import { SPEAR_TEXTURE } from './GroundSpears';

export const CHAIN = { wind: 410, backstep: 215, latch: 208, recover: 510, radius: 169, height: 146 } as const;
const LENGTH = 216;
const EMBED = 33;
const WINE = 0x901e3e;
const HOT = 0xffb78a;

type ChainPhase = 'chainWind' | 'chainFlight' | 'chainLatch' | 'chainRush';
export type ChainShot = {
  startX: number; startY: number; x: number; y: number;
  direction: number; surface: 'floor' | 'wall';
};
export type ChainView = {
  phase: ChainPhase; progress: number; ownerX: number; ownerY: number; shot: ChainShot;
};

export function aimChainShot(boss: Actor, player: Actor, floor: number): ChainShot {
  const { left, right } = boss.body.world.bounds;
  const direction = Math.sign(player.x - boss.x) || boss.direction;
  const handX = boss.x + direction * Math.min(40, Math.abs(player.x - boss.x) * .5);
  const handY = boss.y - 72;
  const wall = direction > 0 ? right : left;
  const wallDistance = Math.abs(wall - handX);
  const aimDistance = Math.max(45, Math.abs(player.x - handX));
  // Limit the upward angle to keep the wall impact visible even against a close airborne target.
  const minSlope = (Math.min(205, handY) - handY) / Math.max(45, wallDistance);
  const slope = Phaser.Math.Clamp((player.body.bottom - 8 - handY) / aimDistance, minSlope, 2);
  const wallY = handY + wallDistance * slope;
  const hitsFloor = wallY >= floor;
  const x = hitsFloor ? handX + direction * (floor - handY) / slope : wall;
  const y = hitsFloor ? floor : wallY;
  const tipLead = Math.min(.53, 155 / Math.hypot(x - handX, y - handY));
  return {
    startX: Phaser.Math.Linear(handX, x, tipLead), startY: Phaser.Math.Linear(handY, y, tipLead),
    x, y, direction, surface: hitsFloor ? 'floor' : 'wall',
  };
}

export function chainBlastHits(player: Actor, { x, y, surface }: ChainShot) {
  const { left, right, top, bottom } = player.body;
  const radiusX = surface === 'wall' ? CHAIN.height : CHAIN.radius;
  const radiusY = surface === 'wall' ? CHAIN.radius : CHAIN.height;
  const dx = (Phaser.Math.Clamp(x, left, right) - x) / radiusX;
  const dy = (Phaser.Math.Clamp(y, top, bottom) - y) / radiusY;
  return dx * dx + dy * dy <= 1;
}

export class ChainSpear {
  private readonly spear: Phaser.GameObjects.Image;
  private readonly chain: Phaser.GameObjects.Graphics;
  private readonly warning: Phaser.GameObjects.Graphics;
  private readonly cut: number;

  constructor(scene: Phaser.Scene, private readonly reducedMotion: boolean) {
    this.spear = scene.add.image(0, 0, SPEAR_TEXTURE).setOrigin(.5, 0).setDepth(11)
      .setDisplaySize(39, LENGTH).setVisible(false);
    this.cut = Math.round(this.spear.height * EMBED / LENGTH);
    this.chain = scene.add.graphics().setDepth(8);
    this.warning = scene.add.graphics().setDepth(5);
  }

  draw(view?: ChainView) {
    this.chain.clear();
    this.warning.clear();
    const flying = view?.phase === 'chainFlight';
    const visible = Boolean(view && view.phase !== 'chainWind');
    this.spear.setVisible(visible);
    if (!view) return;

    const { phase, ownerX, ownerY, shot } = view;
    const { startX, startY, x, y, direction, surface } = shot;
    const charge = phase === 'chainWind' ? (this.reducedMotion ? .52 : .22 + view.progress * .31) : .92;
    const onWall = surface === 'wall';
    const markY = onWall ? y : y - 3;
    const width = (onWall ? CHAIN.height : CHAIN.radius) * 2;
    const height = onWall ? CHAIN.radius * 2 : 42;
    this.warning.fillStyle(WINE, .08 + charge * .10).fillEllipse(x, markY, width, height);
    this.warning.lineStyle(3, WINE, charge).strokeEllipse(x, markY, width, height);
    this.warning.lineStyle(1.2, HOT, charge).strokeEllipse(x, markY, width - 7, height - 5);
    this.warning.lineStyle(2, WINE, charge).lineBetween(x - 12, markY, x + 12, markY)
      .lineBetween(x, markY - 10, x, markY + 9);

    if (!visible) return;
    const progress = flying ? view.progress : 1;
    const tipX = Phaser.Math.Linear(startX, x, progress);
    const tipY = Phaser.Math.Linear(startY, y, progress);
    const angle = Math.atan2(y - startY, x - startX);
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const embed = flying ? 0 : EMBED;

    this.spear.setPosition(tipX + ux * embed, tipY + uy * embed).setRotation(angle + Math.PI / 2);
    if (flying) this.spear.setCrop();
    else this.spear.setCrop(0, this.cut, this.spear.width, this.spear.height - this.cut);

    const handX = ownerX + direction * 28;
    const handY = ownerY - 66;
    const tailX = this.spear.x - ux * (LENGTH - 14);
    const tailY = this.spear.y - uy * (LENGTH - 14);
    const slack = this.reducedMotion ? 0 : phase === 'chainFlight' ? 28 : phase === 'chainLatch' ? 9 : 2;
    this.drawLinks(handX, handY, tailX, tailY, slack);
    this.chain.lineStyle(3, HOT, .95).strokeCircle(tailX, tailY, 5);
  }

  private drawLinks(startX: number, startY: number, endX: number, endY: number, slack: number) {
    const dx = endX - startX;
    const dy = endY - startY;
    const length = Math.hypot(dx, dy);
    const count = Math.max(1, Math.ceil(length / 21));
    for (let index = 0; index < count; index++) {
      const t = (index + .5) / count;
      const x = startX + dx * t;
      const y = startY + dy * t + Math.sin(Math.PI * t) * slack;
      const angle = Math.atan2(dy + Math.PI * Math.cos(Math.PI * t) * slack, dx);
      const width = Math.min(27, length / count + 5);
      const height = index % 2 ? 6 : 10;
      this.chain.save().translateCanvas(x, y).rotateCanvas(angle);
      this.chain.lineStyle(4.4, 0x3f1724, .97).strokeEllipse(0, 0, width, height);
      this.chain.lineStyle(1.8, WINE, 1).strokeEllipse(0, 0, width, height);
      this.chain.lineStyle(1.15, HOT, .92).lineBetween(-width * .31, -height * .44, width * .29, -height * .44);
      this.chain.restore();
    }
  }
}
