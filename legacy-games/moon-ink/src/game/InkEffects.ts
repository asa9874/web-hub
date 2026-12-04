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

  playerTakeoff(x:number,y:number,direction:number){
    this.dust(x,y,direction,this.reducedMotion?3:6);
    if(this.reducedMotion)return;
    const g=this.scene.add.graphics().setPosition(x,y).setDepth(6);
    for(let i=0;i<5;i++){
      const side=i-2,px=side*9,reach=13+Math.abs(side)*6;
      g.fillStyle(i%2?PAPER:INK,.8).fillTriangle(px-2,-2,px+3,1,px+side*reach,-10-Math.abs(side)*5);
    }
    this.animate(g,{scaleX:1.4,scaleY:.65,y:y+9,alpha:0,duration:135});
  }

  playerBrake(x:number,y:number,direction:number){
    this.dust(x,y,direction,this.reducedMotion?2:5);
    if(this.reducedMotion)return;
    const g=this.scene.add.graphics().setPosition(x,y).setDepth(6);
    for(let i=0;i<3;i++)g.lineStyle(2-i*.4,i%2?PAPER:INK,.7).lineBetween(-direction*(6+i*4),-2-i*4,-direction*(37+i*12),-i*5);
    this.animate(g,{scaleX:1.5,x:x-direction*18,alpha:0,duration:135});
  }

  playerDashImpulse(x:number,y:number,dx:number,dy:number){
    if(this.reducedMotion)return;
    const g=this.scene.add.graphics().setPosition(x,y).setRotation(Math.atan2(dy,dx)).setDepth(6);
    for(let i=0;i<7;i++){
      const angle=(i-3)*.22,spread=18+Math.abs(i-3)*3;
      const px=-Math.cos(angle)*spread,py=Math.sin(angle)*spread;
      g.fillStyle(i%2?PAPER:INK,.8).fillTriangle(px,py-2,px+7,py,px-Math.cos(angle)*(16+i%3*8),py+Math.sin(angle)*18);
    }
    this.animate(g,{x:x-dx*24,y:y-dy*24,scale:1.55,alpha:0,duration:115});
  }

  playerLanding(x: number, y: number, strength: number) {
    this.dust(x, y, 0, this.reducedMotion ? 4 : 7 + Math.round(strength * 4));
    const ring = this.scene.add.graphics().setPosition(x, y - 2).setDepth(5).setScale(.63);
    ring.lineStyle(3, INK, .64).strokeEllipse(0, 0, 51 + strength * 22, 12);
    ring.lineStyle(1.3, PAPER, .85).strokeEllipse(0, -1, 49 + strength * 22, 11);
    this.animate(ring, { scaleX: this.reducedMotion ? 1.05 : 1.8, scaleY: .85, alpha: 0, duration: 160 });
  }

  airJump(x: number, y: number, pose: Phaser.GameObjects.Sprite, direction: number) {
    const ring = this.scene.add.graphics().setPosition(x, y + 3).setDepth(pose.depth - 1)
      .setScale(.57, .72);
    ring.lineStyle(5, INK, .88).strokeEllipse(0, 0, 78, 20);
    ring.lineStyle(2, PAPER, .96).strokeEllipse(0, -1, 78, 20);
    this.animate(ring, {
      y: y + (this.reducedMotion ? 6 : 17),
      scaleX: this.reducedMotion ? 1.03 : 1.55, scaleY: 1.04, alpha: 0,
      duration: this.reducedMotion ? 150 : 295,
    });
    if (this.reducedMotion) return;

    this.afterimage(x, y, pose, -direction * 13, 7, .32, 175);

    for (let i = 0; i < 9; i++) {
      const spread = (i - 4) / 4;
      const side = random(3, 6.5);
      const paper = i % 3 === 0;
      const chip = this.scene.add.rectangle(x + spread * 21, y + 3, side, side, paper ? PAPER : INK, .88)
        .setStrokeStyle(paper ? 1 : 0, INK).setRotation(random(-1, 1)).setDepth(pose.depth);
      this.animate(chip, {
        x: chip.x + spread * random(24, 66) - direction * 12,
        y: chip.y + random(17, 51), rotation: chip.rotation + random(-2, 2), scale: .42, alpha: 0,
        duration: random(225, 360),
      });
    }
  }

  afterimage(x: number, y: number, pose: Phaser.GameObjects.Sprite,
    dx: number, dy: number, alpha: number, duration: number, tint = 0x71665a) {
    const ghost = this.scene.add.sprite(x, y, pose.texture.key, pose.frame.name)
      .setOrigin(pose.originX, pose.originY).setScale(pose.scaleX, pose.scaleY)
      .setFlipX(pose.flipX).setTint(tint).setAlpha(alpha).setDepth(pose.depth - 1);
    this.animate(ghost, { x: x + dx, y: y + dy, alpha: 0, duration });
  }

  blinkTrail(from: number, to: number, y: number, pose: Phaser.GameObjects.Sprite) {
    if (this.reducedMotion || Math.abs(to - from) < 12) return;
    const distance = to - from;
    const direction = Math.sign(distance);
    const trace = this.scene.add.graphics().setPosition(from, y - 43).setDepth(FX_DEPTH - 3);
    trace.fillStyle(0x9c3847, .52).fillTriangle(-direction * 13, 2, distance * .79, -9, distance + direction * 15, 0);
    trace.lineStyle(2, PAPER, .82).lineBetween(distance * .12, 6, distance, -2);
    trace.lineStyle(2, INK, .66).lineBetween(distance * .31, -18, distance * .9, -14);
    this.animate(trace, { alpha: 0, y: y - 49, duration: 180 });

    const echoes = Math.min(5, Math.max(1, Math.ceil(Math.abs(distance) / 72)));
    for (let index = 0; index < echoes; index++) {
      const x = Phaser.Math.Linear(from, to, index / (echoes + .6));
      this.afterimage(x, y, pose, direction * 11, 1, .2 + index * .04, 163 + index * 15);
    }
  }

  diveTrail(x: number, from: number, floor: number) {
    if (this.reducedMotion) return;
    const length = floor - from;
    const stroke = this.scene.add.graphics().setPosition(x, from).setDepth(FX_DEPTH - 2);
    stroke.fillStyle(0x933941, .62).fillTriangle(-17, length - 23, 24, length * .75, 6, -59);
    stroke.fillStyle(PAPER, .92).fillTriangle(-3, length - 9, 11, length * .74, 5, -47);
    stroke.lineStyle(2, INK, .58).lineBetween(-22, -28, -25, length - 33);
    this.animate(stroke, { alpha: 0, duration: 172 });
  }

  spearSlam(x: number, y: number, direction: number) {
    const wave = this.scene.add.graphics().setPosition(x, y - 4).setDepth(FX_DEPTH - 3);
    wave.lineStyle(4, 0xa12e38, .95).strokeEllipse(0, 0, 122, 17);
    wave.lineStyle(1.8, 0xffc69e, .94).strokeEllipse(0, -1, 115, 15);
    this.animate(wave, { alpha: 0, scaleX: this.reducedMotion ? 1.25 : 2.9, scaleY: 1.35, duration: 330 });
    this.impact(x, y - 9, direction, true);
  }

  dashWarning(layer: Phaser.GameObjects.Graphics, x: number, y: number, direction: number, distance: number, progress: number) {
    const start = x + direction * 19;
    const end = x + direction * distance;
    const floor = y - 6;
    layer.lineStyle(5, INK, .74).lineBetween(start, floor, end, floor);
    layer.lineStyle(2, PAPER, .86).lineBetween(start, floor - 1, end, floor - 1);
    if (!this.reducedMotion) {
      const inkTip = Phaser.Math.Linear(start, end, progress ** 1.42);
      layer.lineStyle(2.5, 0x8a4943, .97).lineBetween(start, floor - 1, inkTip, floor - 1);
    }
    layer.lineStyle(2.2, INK, .9);
    for (let i = 1; i <= 3; i++) {
      const tip = Phaser.Math.Linear(start, end, i / 3);
      const tail = tip - direction * 9;
      layer.lineBetween(tail, floor - 7, tip, floor).lineBetween(tip, floor, tail, floor + 5);
    }
  }

  dashWake(layer: Phaser.GameObjects.Graphics, x: number, y: number, direction: number, progress: number, size = 1) {
    if (this.reducedMotion) return;
    for (let i = 0; i < 4; i++) {
      const lead = x - direction * (22 + i * 8);
      const width = (177 - i * 26) * size * (.64 + .36 * Math.sin(Math.PI * progress));
      const tail = lead - direction * width;
      const lineY = y - 14 - i * 18 * Math.max(.7, size);
      layer.fillStyle(INK, .48 - i * .07).fillTriangle(lead, lineY - 2, lead + direction * 18, lineY + 3, tail, lineY + 1);
      layer.lineStyle(1.2, PAPER, .88).lineBetween(tail, lineY + 1, lead + direction * 10, lineY);
    }
  }

  playerDashWake(layer: Phaser.GameObjects.Graphics, x: number, y: number, dx: number, dy: number, progress: number) {
    if (this.reducedMotion) return;
    for (let i = 0; i < 4; i++) {
      const offset = (i - 1.5) * 12;
      const lead = 15 + i * 6;
      const length = (166 - i * 22) * (.72 + .28 * Math.sin(Math.PI * progress));
      const ax = x - dx * lead - dy * offset;
      const ay = y - dy * lead + dx * offset;
      const bx = ax - dx * length;
      const by = ay - dy * length;
      layer.fillStyle(INK, .48 - i * .07)
        .fillTriangle(ax - dy * 2, ay + dx * 2, ax + dx * 18 + dy * 2, ay + dy * 18 - dx * 2, bx, by);
      layer.lineStyle(1.2, PAPER, .88).lineBetween(bx, by, ax + dx * 10, ay + dy * 10);
    }
  }

  dashSkid(layer: Phaser.GameObjects.Graphics, x: number, y: number, direction: number, distance: number, progress: number) {
    const tail = x - direction * (distance + 24);
    const alpha = (1 - progress ** 1.55) * .82;
    layer.fillStyle(INK, alpha);
    layer.fillTriangle(tail, y - 1, x + direction * 8, y - 3, x - direction * 9, y - 7);
    layer.lineStyle(1.3, PAPER, alpha).lineBetween(tail, y - 1, x, y - 4);
    layer.lineStyle(1.1, INK, alpha * .55)
      .lineBetween(tail + direction * 12, y - 7, x - direction * 12, y - 9);
  }

  brakeDust(x: number, y: number, direction: number) {
    this.dust(x, y, direction, this.reducedMotion ? 4 : 12);
    if (this.reducedMotion) return;
    for (let i = 0; i < 6; i++) {
      const grit = this.scene.add.rectangle(x - direction * random(3, 15), y - random(3, 7),
        random(4, 7), random(2, 4), i % 2 ? PAPER : INK, .92)
        .setRotation(-direction * .46).setDepth(FX_DEPTH - 3);
      this.animate(grit, {
        x: grit.x - direction * random(42, 96), y: grit.y - random(7, 20),
        alpha: 0, duration: random(215, 385),
      });
    }
  }

  fishSplash(x: number, y: number, direction: number) {
    const ripple = this.scene.add.graphics().setPosition(x, y - 3).setDepth(6).setScale(.58);
    ripple.lineStyle(3, INK, .72).strokeEllipse(0, 0, 51, 13);
    ripple.lineStyle(1.3, PAPER, .86).strokeEllipse(0, -1, 51, 13);
    this.animate(ripple, { scaleX: this.reducedMotion ? 1.04 : 1.6, scaleY: 1.12, alpha: 0, duration: 275 });
    this.impact(x, y - 7, direction, false, 'talisman', 'surface');
  }

  awakening(x: number, y: number) {
    const red = 0xa12e38;
    const pulse = this.scene.add.graphics().setPosition(x, y - 5).setDepth(FX_DEPTH - 3).setScale(.64);
    pulse.fillStyle(0x782330, .24).fillEllipse(0, 0, 107, 24);
    pulse.lineStyle(3, red, .9).strokeEllipse(0, 0, 118, 27);
    pulse.lineStyle(1.2, 0xffb58d, .82).strokeEllipse(0, -1, 115, 26);
    pulse.lineStyle(1.6, red, .55).strokeEllipse(0, 0, 145, 34);
    this.animate(pulse, {
      scaleX: this.reducedMotion ? 1.12 : 1.86, scaleY: 1.21, alpha: 0, duration: 890,
    });
    if (this.reducedMotion) return;
    for (let index = 0; index < 14; index++) {
      const offset = random(-53, 53);
      const spark = this.scene.add.rectangle(x + offset, y - random(6, 25),
        random(2, 5), random(5, 14), index % 4 ? red : 0xffb58d, .9)
        .setRotation(random(-.8, .8)).setDepth(FX_DEPTH - index % 3);
      this.animate(spark, {
        x: spark.x + offset * .39, y: spark.y - random(65, 146),
        alpha: 0, scaleY: .32, duration: random(500, 1040),
      });
    }
    this.scene.cameras.main.shake(173, .003, true);
  }

  spearAwakening(x: number, y: number) {
    const scarlet = 0xb4203e;
    const ember = 0xf25848;
    const gold = 0xffcb87;
    const seal = this.scene.add.graphics().setPosition(x, y - 5).setDepth(5).setScale(.5).setAlpha(.12);
    seal.fillStyle(0x711730, .33).fillEllipse(0, 0, 283, 73);
    seal.lineStyle(4, scarlet, .84).strokeEllipse(0, 0, 283, 73);
    seal.lineStyle(1.5, gold, .76).strokeEllipse(0, 0, 267, 64);
    seal.lineStyle(2, ember, .74).strokeEllipse(0, 0, 212, 49);
    for (let index = 0; index < 14; index++) {
      const angle = index * Math.PI / 7;
      const px = Math.cos(angle) * 121;
      const py = Math.sin(angle) * 28;
      seal.fillStyle(index % 2 ? gold : ember, .93)
        .fillTriangle(px - 6, py, px, py - 3, px + 6, py)
        .fillTriangle(px - 6, py, px + 6, py, px, py + 3);
    }
    this.scene.tweens.add({
      targets: seal,
      scale: this.reducedMotion ? .9 : 1.04,
      alpha: this.reducedMotion ? .62 : 1,
      duration: 420,
      ease: 'Cubic.easeOut',
    });
    this.animate(seal, { delay: 610, scaleX: 1.22, alpha: 0, duration: 780 });
    if (this.reducedMotion) return;

    const flare = this.scene.add.graphics().setPosition(x, y - 8).setDepth(5).setAlpha(0);
    flare.fillStyle(scarlet, .11).fillEllipse(0, -92, 290, 227);
    flare.fillStyle(scarlet, .16).fillEllipse(0, -105, 215, 260);
    flare.fillStyle(0x951d3c, .28).fillEllipse(0, -117, 125, 268);
    for (let index = -4; index <= 4; index++) {
      const fan = index * 22;
      const height = 216 - Math.abs(index) * 24 + random(-19, 19);
      flare.fillStyle(scarlet, .8).fillTriangle(fan * .38 - 16, 5, fan * .63 + 17, 4, fan * 2.1, -height);
      flare.fillStyle(ember, .86).fillTriangle(fan * .45 - 7, 2, fan * .56 + 8, -9, fan * 1.81, -height * .87);
      flare.fillStyle(gold, .93).fillTriangle(fan * .54 - 3, -3, fan * .53 + 4, -10, fan * 1.65, -height * .73);
    }
    flare.setScale(.6, .18);
    this.scene.tweens.add({ targets: flare, delay: 415, scaleX: 1.04, scaleY: 1, alpha: .95,
      duration: 212, ease: 'Cubic.easeOut' });
    this.animate(flare, { delay: 650, scaleX: 1.25, scaleY: 1.2, alpha: 0, duration: 630 });

    for (let index = 0; index < 3; index++) {
      const ring = this.scene.add.graphics().setPosition(x, y - 5 - index * 13).setDepth(5).setScale(.4).setVisible(false);
      ring.lineStyle(4 - index, scarlet, .92).strokeEllipse(0, 0, 178, 44);
      ring.lineStyle(1.5, gold, .9).strokeEllipse(0, -2, 174, 43);
      this.animate(ring, {
        delay: 445 + index * 118, scaleX: 2.7 - index * .32, scaleY: 1.35, duration: 575, alpha: 0,
        onStart: () => ring.setVisible(true),
      });
    }
    for (let index = 0; index < 34; index++) {
      const offset = random(-67, 67);
      const spark = this.scene.add.rectangle(x + offset * .58, y - random(7, 36),
        random(2, 5), random(7, 18), [scarlet, ember, gold][index % 3], .94)
        .setDepth(index % 4 === 0 ? 8 : 5).setVisible(false).setRotation(offset / 98);
      this.animate(spark, {
        delay: random(130, 550), duration: random(510, 950), x: x + offset * random(1.5, 2.9),
        y: y - random(90, 269), alpha: 0, scaleY: .28, onStart: () => spark.setVisible(true),
      });
    }
    this.scene.time.delayedCall(470, () => this.scene.cameras.main.shake(172, .0055, true));
  }

  bloodCharge(x: number, y: number) {
    const seal = this.scene.add.graphics().setPosition(x, y - 46).setDepth(4.5).setScale(.71);
    seal.fillStyle(0x780824, .22).fillEllipse(0, -17, 207, 188);
    seal.lineStyle(5, 0xba1941, .9).strokeEllipse(0, -21, 212, 185);
    seal.lineStyle(2, 0xff956f, .88).strokeEllipse(0, -24, 191, 170);
    seal.lineStyle(5, 0x96142f, .91).strokeEllipse(0, 40, 252, 53);
    this.animate(seal, { alpha: 0, scale: this.reducedMotion ? .96 : 1.52, duration: 720 });
    if (this.reducedMotion) return;

    for (let index = 0; index < 23; index++) {
      const angle = index * Math.PI * 2 / 23;
      const distance = random(98, 205);
      const spark = this.scene.add.rectangle(x + Math.cos(angle) * distance, y - 62 + Math.sin(angle) * distance * .69,
        random(4, 10), random(11, 25), index % 4 ? 0xcf2448 : 0xffb184, .94)
        .setRotation(angle + Math.PI / 2).setDepth(FX_DEPTH - 1);
      this.animate(spark, {
        delay: random(0, 160), x: x + Math.cos(angle) * 13, y: y - 65 + Math.sin(angle) * 13,
        alpha: 0, duration: random(300, 525),
      });
    }
  }

  bloodUnfurl(x: number, feet: number) {
    const y = feet - 73;
    const dark = 0xa30d33;
    const red = 0xfb334c;
    const light = 0xffc19a;
    const corona = this.scene.add.graphics().setPosition(x, y).setDepth(4.5).setScale(.76);
    corona.fillStyle(dark, .34).fillCircle(0, 0, 147);
    corona.fillStyle(red, .31).fillCircle(0, 0, 102);
    corona.lineStyle(6, red, .91).strokeCircle(0, 0, 115);
    corona.lineStyle(3, light, .89).strokeCircle(0, 0, 107);
    for (let index = 0; index < 15; index++) {
      const theta = index * Math.PI * 2 / 15 + .12;
      const length = random(172, 348);
      const ax = Math.cos(theta);
      const ay = Math.sin(theta);
      corona.fillStyle(dark, .89).fillTriangle(-ay * 18, ax * 18, ay * 14, -ax * 14, ax * length, ay * length);
      corona.fillStyle(red, .96).fillTriangle(-ay * 9, ax * 9, ay * 8, -ax * 8, ax * length * .88, ay * length * .88);
      corona.fillStyle(light, .84).fillTriangle(-ay * 3, ax * 3, ay * 4, -ax * 4, ax * length * .60, ay * length * .60);
    }
    this.animate(corona, { scale: this.reducedMotion ? 1.02 : 1.42, alpha: 0, duration: 650 });
    if (this.reducedMotion) return;

    this.scene.cameras.main.flash(285, 218, 25, 51, true);
    this.scene.cameras.main.shake(455, .014, true);
    for (let index = 0; index < 32; index++) {
      const theta = index * Math.PI * 2 / 32 + random(-.08, .08);
      const distance = random(137, 342);
      const spark = this.scene.add.rectangle(x + Math.cos(theta) * 42, y + Math.sin(theta) * 42,
        random(6, 17), random(3, 7), index % 3 ? red : light, .93)
        .setRotation(theta).setDepth(FX_DEPTH);
      this.animate(spark, { x: x + Math.cos(theta) * distance, y: y + Math.sin(theta) * distance - 57,
        rotation: theta + random(-1, 1), scale: .34, alpha: 0, duration: random(430, 890) });
    }
  }

  featherGust(x: number, y: number) {
    const wake = this.scene.add.graphics().setPosition(x, y + 13).setDepth(8);
    wake.lineStyle(6, 0xa11537, .88).strokeEllipse(0, 25, 427, 116);
    wake.lineStyle(2, 0xffae97, .89).strokeEllipse(0, 24, 421, 110);
    for (const side of [-1, 1]) {
      wake.fillStyle(0xc32a48, .72).fillTriangle(side * 20, 20, side * 184, 29, side * 245, 91);
      wake.fillStyle(0xffb59b, .87).fillTriangle(side * 47, 26, side * 183, 32, side * 220, 72);
      wake.lineStyle(2, 0xf87877, .82)
        .lineBetween(side * 78, 47, side * 224, 105).lineBetween(side * 73, 4, side * 223, 33);
    }
    this.animate(wake, { y: y + (this.reducedMotion ? 24 : 63), scaleX: this.reducedMotion ? 1.06 : 1.37,
      scaleY: this.reducedMotion ? 1.02 : 1.24, alpha: 0, duration: 310 });
    if (!this.reducedMotion) this.scene.cameras.main.shake(171, .006, true);
  }

  spearThrust(x: number, y: number, direction: number) {
    const streak = this.scene.add.graphics().setPosition(x, y).setScale(direction, 1).setDepth(FX_DEPTH);
    streak.fillStyle(0x911c38, .74).fillTriangle(19, -10, 42, 12, 153, -2);
    streak.fillStyle(0xe64847, .91).fillTriangle(36, -5, 55, 7, 150, -2);
    streak.fillStyle(0xffcb87, .94).fillTriangle(55, -2, 69, 2, 147, -2);
    this.animate(streak, { x: x + direction * 17, scaleY: .33, alpha: 0, duration: 162 });
  }

  tendrilPin(x: number, y: number) {
    const pin = this.scene.add.graphics().setPosition(x, y - 2).setDepth(FX_DEPTH);
    pin.lineStyle(3, 0xd72c52, .94).strokeEllipse(0, 0, 36, 11);
    pin.lineStyle(1.3, 0xffbeb1, .87).strokeEllipse(0, -1, 31, 8);
    pin.fillStyle(0xae123c, .93).fillTriangle(-17, 0, 18, 0, 0, -17);
    pin.lineStyle(1.5, 0xffa49f, .92)
      .lineBetween(-5, -3, -12, -13).lineBetween(4, -3, 13, -12);
    this.animate(pin, { scaleX: this.reducedMotion ? 1 : 1.65, alpha: 0, duration: 155 });
  }

  tendrilLaunch(x: number, y: number, angle: number) {
    const puff = this.scene.add.graphics().setPosition(x, y).setRotation(angle).setDepth(5.8);
    puff.lineStyle(4, 0xd92e58, .96).strokeEllipse(0, 0, 19, 46);
    puff.lineStyle(1.7, 0xffacb1, .89).strokeEllipse(0, 0, 15, 38);
    puff.fillStyle(0xd13a58, .74).fillTriangle(0, -16, 0, 16, 43, 0);
    this.animate(puff, { x: x + Math.cos(angle) * (this.reducedMotion ? 9 : 28),
      y: y + Math.sin(angle) * (this.reducedMotion ? 9 : 28), scaleX: 1.65, scaleY: 1.24,
      alpha: 0, duration: 141 });
  }

  spearStick(x: number, y: number, wallDirection: number) {
    const spark = this.scene.add.graphics().setPosition(x, y).setDepth(FX_DEPTH)
      .setRotation(-wallDirection * Math.PI / 2);
    spark.fillStyle(0xa8233e, .92).fillTriangle(-21, 0, 18, 0, 0, -12);
    spark.fillStyle(0xffca8e, .94).fillTriangle(-8, -1, 7, -1, 0, -9);
    if (!this.reducedMotion) {
      spark.lineStyle(2, 0xce3c3b, .93)
        .lineBetween(-12, -8, -32, -21).lineBetween(8, -8, 27, -26).lineBetween(1, -11, -3, -33);
    }
    this.animate(spark, { alpha: 0, scale: this.reducedMotion ? 1.08 : 1.55, duration: 175 });
  }

  chainBlast(x: number, y: number, radius: number, height: number, wallDirection: number) {
    const red = 0xa9193d;
    const orange = 0xee5044;
    const core = 0xffd29b;
    const rotation = -wallDirection * Math.PI / 2;
    const normalX = -wallDirection;
    const normalY = Math.abs(wallDirection) - 1;
    const wave = this.scene.add.graphics().setPosition(x + normalX * 4, y + normalY * 4)
      .setRotation(rotation).setDepth(FX_DEPTH - 4);
    wave.fillStyle(red, .33).fillEllipse(0, 0, radius * 2, 54);
    wave.lineStyle(6, red, .94).strokeEllipse(0, 0, radius * 2, 54);
    wave.lineStyle(2, core, .96).strokeEllipse(0, 0, radius * 2 - 9, 49);
    this.animate(wave, { scaleX: this.reducedMotion ? 1.04 : 1.34, scaleY: 1.22, alpha: 0, duration: 405 });

    const blast = this.scene.add.graphics().setPosition(x + normalX * 6, y + normalY * 6).setRotation(rotation).setDepth(5);
    blast.fillStyle(red, .21).fillEllipse(0, -height * .24, radius * 1.72, height * .93);
    blast.fillStyle(orange, .42).fillEllipse(0, -height * .17, radius * 1.3, height * .61);
    for (let index = -4; index <= 4; index++) {
      const side = index / 4;
      const tip = radius * .95 * side;
      const lift = height * (1.03 - Math.abs(side) * .57) + random(-11, 11);
      blast.fillStyle(red, .88).fillTriangle(tip * .19 - 23, 2, tip * .47 + 21, 4, tip, -lift);
      blast.fillStyle(orange, .97).fillTriangle(tip * .24 - 13, 1, tip * .4 + 11, 1, tip * .93, -lift * .87);
      blast.fillStyle(core, .94).fillTriangle(tip * .29 - 5, 1, tip * .4 + 5, -3, tip * .85, -lift * .67);
    }
    blast.setAlpha(this.reducedMotion ? .64 : 1);
    this.animate(blast, { scaleX: this.reducedMotion ? 1 : 1.36, scaleY: this.reducedMotion ? 1 : 1.28,
      alpha: 0, duration: 350 });
    if (this.reducedMotion) return;

    for (let index = 0; index < 22; index++) {
      const heading = rotation + random(-Math.PI + .23, -.23);
      const reach = random(66, radius * 1.40);
      const spark = this.scene.add.rectangle(x + Math.cos(heading) * 32, y + Math.sin(heading) * 32, random(6, 16), random(2, 5),
        index % 3 ? orange : core, .9).setRotation(heading).setDepth(FX_DEPTH);
      this.animate(spark, { x: x + Math.cos(heading) * reach, y: y + Math.sin(heading) * reach,
        scaleX: .30, alpha: 0, duration: random(214, 465) });
    }
    this.scene.cameras.main.shake(196, .0065, true);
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
