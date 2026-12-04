import Phaser from 'phaser';
import type { TalismanCircle } from './Talismans';

type Seal = TalismanCircle & { homeY: number; view: Phaser.GameObjects.Container };
type Burst = { x: number; y: number; age: number; seed: number };
type Shard = { x: number; y: number; vx: number; vy: number; age: number; spin: number; red: boolean };
const INK = 0x39332e, PAPER = 0xfffaec, RED = 0x974951;

/** Three talisman-only seals unlock a physical east gate. State survives scene sleep. */
export class TargetHall {
  readonly targets: Seal[];
  readonly gateBody: Phaser.Physics.Arcade.StaticBody;
  exitOpen = false;
  private clock = 0;
  private clearedAt = Infinity;
  private readonly fx: Phaser.GameObjects.Graphics;
  private readonly locks: Phaser.GameObjects.Graphics;
  private readonly leaves: Phaser.GameObjects.Container[];
  private readonly hint: Phaser.GameObjects.Container;
  private readonly bursts: Burst[] = [];
  private readonly shards: Shard[] = [];
  private readonly gateX: number;

  constructor(private readonly scene: Phaser.Scene, width: number, height: number,
    private readonly floor: number, player: Phaser.GameObjects.Zone, private readonly reducedMotion: boolean,
    private readonly cue: (kind: 'hit' | 'open', x: number) => void) {
    this.gateX = width - 112;
    this.targets = [
      { id: 'seal-left', x: width * .24, y: height * .3 },
      { id: 'seal-crown', x: width * .5, y: height * .16 },
      { id: 'seal-right', x: width * .76, y: height * .4 },
    ].map((point, index) => {
      const ring = scene.add.graphics();
      ring.fillStyle(PAPER, .96).fillCircle(0, 0, 94);
      const rim = Array.from({ length: 65 }, (_, n) => {
        const angle = n / 64 * Math.PI * 2, r = 94 + Math.sin(n * 2.7) * 2;
        return new Phaser.Math.Vector2(Math.cos(angle) * r, Math.sin(angle) * r);
      });
      ring.lineStyle(9, INK, .95).strokePoints(rim, true);
      ring.lineStyle(4, RED, .85).strokeCircle(0, 0, 74);
      ring.lineStyle(2, 0x9b8a6b, .6).strokeCircle(0, 0, 62);
      for (let n = 0; n < 8; n++) {
        const a = n * Math.PI / 4;
        ring.lineStyle(4, INK, .75).lineBetween(Math.cos(a) * 80, Math.sin(a) * 80, Math.cos(a) * 90, Math.sin(a) * 90);
      }
      const glyph = scene.add.text(0, -2, ['封', '印', '結'][index], {
        fontFamily: '"Nanum Myeongjo", "Batang", serif', fontSize: '86px', color: '#974951',
      }).setOrigin(.5);
      const view = scene.add.container(point.x, point.y, [ring, glyph]).setDepth(5);
      return { ...point, radius: 95, active: true, homeY: point.y, view };
    });

    const gate = scene.add.zone(this.gateX, floor - 205, 130, 410);
    scene.physics.add.existing(gate, true);
    this.gateBody = gate.body as Phaser.Physics.Arcade.StaticBody;
    scene.physics.add.collider(player, gate);
    this.paintGateFrame();
    this.leaves = [-1, 1].map(side => this.makeLeaf(side));
    this.locks = scene.add.graphics().setDepth(8);
    this.fx = scene.add.graphics().setDepth(14);
    const font = { fontFamily: '"Nanum Myeongjo", "Batang", serif', fontSize: '38px', color: '#783d3d', align: 'center' };
    const keys = scene.add.text(0, 0, '마우스 좌클릭  ·  부적 투척', font).setOrigin(.5);
    const action = scene.add.text(0, 58, '커서를 표적에 · 길게 누르면 연속 발사', { ...font, fontSize: '32px', color: '#5e574f' }).setOrigin(.5);
    this.hint = scene.add.container(width * .45, floor - 260, [keys, action]).setDepth(9).setAlpha(.65);
    this.drawLocks(0);
  }

  get remaining() { return this.targets.filter(t => t.active).length; }

  hit(id: string) {
    const target = this.targets.find(t => t.id === id && t.active);
    if (!target) return;
    target.active = false;
    target.view.setVisible(false);
    this.bursts.push({ x: target.x, y: target.y, age: 0, seed: this.targets.indexOf(target) });
    for (let i = 0; i < (this.reducedMotion ? 9 : 22); i++) {
      const angle = i * 2.39996, speed = 220 + i % 5 * 105;
      this.shards.push({ x: target.x, y: target.y, vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 130, age: 0, spin: angle, red: i % 4 === 0 });
    }
    this.cue('hit', target.x);
    if (!this.reducedMotion) this.scene.cameras.main.shake(85, .0018);
    if (this.remaining === 0) this.clearedAt = this.clock;
  }

  update(delta: number) {
    this.clock += delta;
    const dt = delta / 1000, g = this.fx.clear();
    for (const [index, target] of this.targets.entries()) {
      if (!target.active) continue;
      target.y = target.homeY + (this.reducedMotion ? 0 : Math.sin(this.clock / 900 + index * 2) * 14);
      target.view.setPosition(target.x, target.y).setRotation(this.reducedMotion ? 0 : Math.sin(this.clock / 1400 + index) * .025);
      const pulse = (this.clock / 2400 + index / 3) % 1;
      g.lineStyle(3, RED, (1 - pulse) * .22).strokeCircle(target.x, target.y, 110 + pulse * 45);
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const burst = this.bursts[i];
      burst.age += delta;
      const t = Math.min(1, burst.age / 720), strength = 1 - t;
      g.lineStyle(15 * strength + 2, INK, strength * .65).strokeCircle(burst.x, burst.y, 90 + t * 140);
      g.lineStyle(6, PAPER, strength).strokeCircle(burst.x, burst.y, 100 + t * 150);
      if (t < .55) {
        g.lineStyle(9, RED, (1 - t / .55) * .7);
        for (let n = 0; n < 8; n++) {
          const a = n * Math.PI / 4 + burst.seed;
          g.lineBetween(burst.x + Math.cos(a) * (110 + t * 60), burst.y + Math.sin(a) * (110 + t * 60),
            burst.x + Math.cos(a) * (160 + t * 150), burst.y + Math.sin(a) * (160 + t * 150));
        }
      }
      // Each broken seal sends an ink spark into one of the gate's three bindings.
      const x = Phaser.Math.Linear(burst.x, this.gateX, t);
      const y = Phaser.Math.Linear(burst.y, this.floor - 450, t) - Math.sin(t * Math.PI) * 200;
      g.fillStyle(RED, strength).fillCircle(x, y, 10 + strength * 6);
      g.fillStyle(PAPER, strength).fillCircle(x, y, 5);
      if (t >= 1) this.bursts.splice(i, 1);
    }
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.age += delta; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 560 * dt; s.spin += dt * 3;
      const strength = Math.max(0, 1 - s.age / 1050);
      g.save().translateCanvas(s.x, s.y).rotateCanvas(s.spin);
      g.fillStyle(s.red ? RED : PAPER, strength).fillTriangle(-13, -20, 15, -12, 6, 24);
      g.lineStyle(3, INK, strength * .65).lineBetween(-13, -20, 6, 24);
      g.restore();
      if (strength === 0) this.shards.splice(i, 1);
    }
    const progress = Phaser.Math.Clamp((this.clock - this.clearedAt - 180) / 820, 0, 1);
    const ease = 1 - (1 - progress) ** 3;
    this.leaves[0].setX(this.gateX - 88 - 22 * ease).setScale(1 - ease * .94, 1);
    this.leaves[1].setX(this.gateX + 88 * ease).setScale(1 - ease * .94, 1);
    this.drawLocks(progress);
    this.hint.setAlpha(Phaser.Math.Linear(this.hint.alpha, this.remaining ? .65 : 0, Math.min(1, delta / 220)));
    if (!this.exitOpen && progress === 1) {
      this.exitOpen = true;
      this.gateBody.enable = false;
      this.cue('open', this.gateX);
      if (!this.reducedMotion) this.scene.cameras.main.shake(150, .0024);
    }
  }

  private makeLeaf(side: number) {
    const g = this.scene.add.graphics();
    g.fillStyle(0xd4c8b2).fillRect(0, -405, 88, 405);
    g.lineStyle(6, INK, .9).strokeRect(0, -405, 88, 405);
    g.lineStyle(3, 0x7b6d5d, .55);
    for (let x = 22; x < 88; x += 22) g.lineBetween(x, -399, x - 3, -8);
    g.lineStyle(7, INK, .65).lineBetween(6, -330, 82, -160).lineBetween(6, -160, 82, -330);
    const paperX = side < 0 ? 57 : 8;
    g.fillStyle(PAPER, .92).fillRect(paperX, -270, 23, 110);
    g.lineStyle(4, RED, .85).lineBetween(paperX + 8, -250, paperX + 16, -227)
      .lineBetween(paperX + 16, -227, paperX + 4, -210);
    return this.scene.add.container(this.gateX + (side < 0 ? -88 : 0), this.floor, [g]).setDepth(6);
  }

  private paintGateFrame() {
    const g = this.scene.add.graphics().setDepth(7), x = this.gateX, y = this.floor;
    g.fillStyle(0xbdb4a1).fillRect(x - 115, y - 430, 28, 430).fillRect(x + 87, y - 430, 28, 430);
    g.lineStyle(6, INK, .95).strokeRect(x - 115, y - 430, 28, 430).strokeRect(x + 87, y - 430, 28, 430);
    const beam = [new Phaser.Math.Vector2(x - 142, y - 455), new Phaser.Math.Vector2(x, y - 440),
      new Phaser.Math.Vector2(x + 142, y - 455), new Phaser.Math.Vector2(x + 133, y - 415),
      new Phaser.Math.Vector2(x - 133, y - 415)];
    g.fillStyle(0xded5c2).fillPoints(beam, true);
    g.lineStyle(7, INK, .95).strokePoints(beam, true);
    g.lineStyle(4, PAPER, .8).lineBetween(x - 130, y - 448, x - 5, y - 434);
    g.fillStyle(0xbeb8ac).fillEllipse(x - 101, y, 65, 22).fillEllipse(x + 101, y, 65, 22);
  }

  private drawLocks(progress: number) {
    const g = this.locks.clear(), x = this.gateX, y = this.floor - 447;
    this.targets.forEach((t, index) => {
      const sealX = x + (index - 1) * 53;
      g.fillStyle(t.active ? RED : PAPER, .95).fillCircle(sealX, y, 17);
      g.lineStyle(3, INK, .85).strokeCircle(sealX, y, 17);
      if (t.active) g.lineStyle(3, PAPER, .9).lineBetween(sealX - 6, y - 7, sealX + 5, y + 7);
    });
    if (progress < 1) {
      g.lineStyle(9, RED, (1 - progress) * .7).lineBetween(x - 83, this.floor - 240, x + 83, this.floor - 205);
      g.lineBetween(x - 83, this.floor - 205, x + 83, this.floor - 240);
    }
  }
}
