import Phaser from 'phaser';

export const MUKHWA_DRAGON_TEXTURE = 'mukhwa-dragon';
export const MUKHWA_CAST_TEXTURE = 'dragon-maiden-mukhwa';
export const MUKHWA = { wind: 1500, rush: 1450, recover: 1100, length: 1800, margin: 240, headHalf: 74, bodyHalf: 34, spineOrigin: .70 } as const;
export type MukhwaPlan = { direction: number; fromX: number; toX: number; y: number; ownerX: number; ownerY: number };
export type MukhwaView = { phase: 'sumiWind' | 'sumiRush' | 'sumiRecover'; age: number; plan: MukhwaPlan };
type Bounds = { left: number; right: number; top: number; bottom: number };

export function planMukhwa(width: number, floor: number, target: { x: number; y: number }, owner: { x: number; y: number }): MukhwaPlan {
  const direction = target.x < width / 2 ? 1 : -1;
  return {
    direction, fromX: direction > 0 ? -MUKHWA.margin : width + MUKHWA.margin,
    toX: direction > 0 ? width + MUKHWA.length + MUKHWA.margin : -MUKHWA.length - MUKHWA.margin,
    y: Phaser.Math.Clamp(target.y, floor - 300, floor - 110), ownerX: owner.x, ownerY: owner.y,
  };
}

export function mukhwaHead(plan: MukhwaPlan, age: number) {
  return Phaser.Math.Linear(plan.fromX, plan.toX, Phaser.Math.Clamp(age / MUKHWA.rush, 0, 1));
}

/** The head and narrower solid spine sweep continuously; whiskers and ink mist are harmless. */
export function mukhwaHits(plan: MukhwaPlan, fromAge: number, toAge: number, body: Bounds) {
  if (toAge < 0 || fromAge > MUKHWA.rush) return false;
  const a = mukhwaHead(plan, fromAge), b = mukhwaHead(plan, toAge), d = plan.direction;
  const overlaps = (front: number, back: number, half: number) => {
    const ends = [a - d * front, b - d * front, a - d * back, b - d * back];
    return body.right >= Math.min(...ends) && body.left <= Math.max(...ends) &&
      body.bottom >= plan.y - half && body.top <= plan.y + half;
  };
  return overlaps(24, 285, MUKHWA.headHalf) || overlaps(285, MUKHWA.length - 70, MUKHWA.bodyHalf);
}

export class Mukhwa {
  private readonly wash: Phaser.GameObjects.Rectangle;
  private readonly world: Phaser.GameObjects.Graphics;
  private readonly ground: Phaser.GameObjects.Graphics;
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly dragon: Phaser.GameObjects.Image;
  private readonly ghosts: Phaser.GameObjects.Image[];
  private readonly dragonHeight: number;

  constructor(scene: Phaser.Scene, private readonly width: number, private readonly height: number,
    private readonly floor: number, private readonly reducedMotion: boolean) {
    this.wash = scene.add.rectangle(0, 0, width, height, 0x111924).setOrigin(0).setDepth(1.25).setAlpha(0);
    this.world = scene.add.graphics().setDepth(1.3);
    this.ground = scene.add.graphics().setDepth(3.5);
    this.ink = scene.add.graphics().setDepth(8);
    this.ghosts = Array.from({ length: 2 }, () => scene.add.image(0, 0, MUKHWA_DRAGON_TEXTURE).setDepth(6.2).setVisible(false));
    this.dragon = scene.add.image(0, 0, MUKHWA_DRAGON_TEXTURE).setDepth(6.4).setVisible(false);
    const art = this.dragon.texture.getSourceImage();
    this.dragonHeight = MUKHWA.length * art.height / art.width;
  }

  clear() {
    this.wash.setAlpha(0); this.world.clear(); this.ground.clear(); this.ink.clear();
    this.dragon.setVisible(false); this.ghosts.forEach(ghost => ghost.setVisible(false));
  }

  draw(view: MukhwaView | undefined, now: number) {
    this.clear();
    if (!view) return;
    const { phase, age, plan } = view;
    const amount = phase === 'sumiWind' ? Math.min(1, age / 850)
      : phase === 'sumiRecover' ? Math.max(0, 1 - age / MUKHWA.recover) : 1;
    this.wash.setAlpha(amount * .8);
    // A rising ragged wash physically overtakes the whole painted scenery.
    const edge = this.height * (1 - amount);
    const points = [new Phaser.Math.Vector2(0, this.height)];
    for (let i = 0; i <= 64; i++) {
      const wave = Math.sin(i * .8 + now / 410) * 48 * Math.sin(amount * Math.PI);
      points.push(new Phaser.Math.Vector2(i / 64 * this.width, edge + wave));
    }
    points.push(new Phaser.Math.Vector2(this.width, this.height));
    this.world.fillStyle(0x0c121c, .68 * amount).fillPoints(points, true);
    this.ground.fillStyle(0x121b27, .93 * amount).fillRect(0, this.floor + 1, this.width, this.height - this.floor);
    this.ground.lineStyle(2, 0xbac4cd, .8 * amount).lineBetween(0, this.floor, this.width, this.floor);
    const g = this.ink, edgeX = plan.direction > 0 ? 24 : this.width - 24;
    if (phase === 'sumiWind') {
      const charge = Math.min(1, age / MUKHWA.wind);
      // Clearly mark the fixed horizontal lane before the creature arrives.
      if (age >= 350) {
        const visible = Math.min(1, (age - 350) / 400);
        g.fillStyle(0xd7c294, .055 * visible).fillRect(0, plan.y - MUKHWA.headHalf, this.width, MUKHWA.headHalf * 2);
        g.lineStyle(2, 0xe4d2a3, .65 * visible).lineBetween(0, plan.y, this.width, plan.y);
        g.lineStyle(1.5, 0xaebac8, .38 * visible)
          .lineBetween(0, plan.y - MUKHWA.headHalf, this.width, plan.y - MUKHWA.headHalf)
          .lineBetween(0, plan.y + MUKHWA.headHalf, this.width, plan.y + MUKHWA.headHalf);
        for (let i = 0; i < 12; i++) {
          const px = (i * 239 + age * .24 * plan.direction + this.width * 2) % this.width;
          g.lineStyle(3, 0xf0deb0, .7 * visible)
            .lineBetween(px - plan.direction * 18, plan.y - 12, px, plan.y)
            .lineBetween(px, plan.y, px - plan.direction * 18, plan.y + 12);
        }
      }
      g.lineStyle(7, 0x080e17, .9 * charge).strokeEllipse(edgeX, plan.y, 74 + charge * 28, this.dragonHeight * .88 * charge);
      g.lineStyle(2, 0xd7c69e, .75 * charge).strokeEllipse(edgeX, plan.y, 59 + charge * 23, this.dragonHeight * .75 * charge);
      for (let i = 0; i < (this.reducedMotion ? 5 : 14); i++) {
        const t = (age / 750 + i * .117) % 1;
        const px = plan.ownerX + Math.cos(i * 2.4) * 90 * (1 - t), py = plan.ownerY - 66 - t * 160;
        g.fillStyle(i % 4 ? 0x778ba3 : 0xe1c995, Math.sin(t * Math.PI) * charge * .7).fillEllipse(px, py, 6 + t * 8, 18);
      }
      return;
    }
    if (phase !== 'sumiRush') return;
    const head = mukhwaHead(plan, age), origin = plan.direction > 0 ? 1 : 0;
    const alpha = Math.min(1, age / 90) * Math.min(1, (MUKHWA.rush - age) / 100);
    const stretch = this.reducedMotion ? 1 : 1 + Math.sin(age / 53) * .012;
    this.dragon.setVisible(true).setOrigin(origin, MUKHWA.spineOrigin).setFlipX(plan.direction < 0)
      .setPosition(head, plan.y).setDisplaySize(MUKHWA.length, this.dragonHeight * stretch).setAlpha(alpha);
    this.ghosts.forEach((ghost, i) => {
      ghost.setVisible(!this.reducedMotion).setOrigin(origin, MUKHWA.spineOrigin).setFlipX(plan.direction < 0)
        .setPosition(head - plan.direction * (i + 1) * 115, plan.y + (i ? 7 : -5))
        .setDisplaySize(MUKHWA.length, this.dragonHeight).setTint(i ? 0x657b94 : 0x92a3b4).setAlpha(alpha * (i ? .075 : .13));
    });
    for (let i = 0; i < (this.reducedMotion ? 8 : 24); i++) {
      const offset = (i * 157 + age * 3.2) % MUKHWA.length;
      const px = head - plan.direction * offset, py = plan.y + Math.sin(i * 5.3) * this.dragonHeight * .48;
      g.lineStyle(i % 3 ? 2 : 4, i % 5 ? 0x71849b : 0xe3d1a3, .36 * alpha)
        .lineBetween(px, py, px - plan.direction * (32 + i % 4 * 14), py + i % 3 - 1);
    }
  }
}
