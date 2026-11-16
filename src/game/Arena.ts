import Phaser from 'phaser';
import { SFXManager, preloadAudio } from '../audio/SFXManager';
import { InkEffects } from './InkEffects';
import type { ImpactMotion, SlashMotion } from './InkEffects';
import { Talismans } from './Talismans';

export const WIDTH = 1728;
export const HEIGHT = 972;
const ARENA_WALL = 30;
const FLOOR = 789;
const FOX_HP = 4;
const SLIME_HP = 3;
const JUMP_SPEED = 632;
const RUN_SPEED = 340;
const STRIDE_MS = 160;
const COYOTE = 95;
const JUMP_BUFFER = 120;
const ATTACK_BUFFER = 172;
const COMBO_WINDOW = 430;
const TOSS = { end: 125, cooldown: 285, push: 142, lift: 116, style: 'talisman' } as const;

const FOX = {
  idle: 0, blink: 1, runA: 2, runB: 3, rise: 4, fall: 5,
  wind: 6, slash: 7, recover: 8, hurt: 9, kneel: 10, dead: 11,
};
type AttackMotion = {
  style: SlashMotion; sheet: string; frames: readonly [number, number, number];
  wind: number; active: number; end: number; reach: number; high: number; low: number;
  dash: number; push: number; lift: number;
};
const ATTACKS: readonly AttackMotion[] = [
  {
    style: 'sweep', sheet: 'fox', frames: [FOX.wind, FOX.slash, FOX.recover],
    wind: 67, active: 91, end: 310, reach: 122, high: 98, low: 15,
    dash: 146, push: 180, lift: 137,
  },
  {
    style: 'rise', sheet: 'fox-combo', frames: [0, 1, 2],
    wind: 58, active: 94, end: 295, reach: 131, high: 146, low: 9,
    dash: 173, push: 160, lift: 216,
  },
  {
    style: 'chop', sheet: 'fox-combo', frames: [3, 4, 5],
    wind: 103, active: 97, end: 375, reach: 145, high: 115, low: 45,
    dash: 206, push: 272, lift: 162,
  },
];
const SLIME = { idle: 0, squat: 1, rise: 2, land: 3, hurt: 4, wind: 5, dead: 6, puddle: 7 };
const approach = (value: number, target: number, amount: number) =>
  value + Phaser.Math.Clamp(target - value, -amount, amount);

export type Action = 'left' | 'right' | 'jump' | 'attack' | 'throw';
type Controls = { held(action: Action): boolean; take(action: Action): boolean };
export type ArenaUI = {
  reset(max: number): void;
  health(hp: number, max: number): void;
  cleared(): void;
  result(won: boolean): void;
  error(): void;
};

type Actor = {
  zone: Phaser.GameObjects.Zone;
  body: Phaser.Physics.Arcade.Body;
  image: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  scale: number;
  x: number;
  y: number;
  hp: number;
  direction: number;
};
type Attack = { motion: AttackMotion; start: number; direction: number; shown: boolean; hit: boolean };
type Toss = { start: number; direction: number; released: boolean };
type Player = Actor & {
  grounded: boolean; landedAt: number; groundAt: number; jumpUntil: number; attackUntil: number;
  hurtAt: number; invulnerableUntil: number; attack: Attack | null; stride: number; jumpCut: boolean;
  fallingSpeed: number; comboStep: number; comboUntil: number;
  toss: Toss | null; tossUntil: number; tossReady: number;
};
type SlimeState = 'idle' | 'wind' | 'lunge' | 'recover' | 'hurt' | 'dead';
type Slime = Actor & { state: SlimeState; since: number; nextHop: number; spentLunge: boolean };
type Petal = { image: Phaser.GameObjects.Ellipse; x: number; y: number; speed: number };

export class Arena extends Phaser.Scene {
  audio?: SFXManager;
  status: 'loading' | 'error' | 'playing' | 'dying' | 'won' | 'lost' = 'loading';
  private sim = 0;
  private ambience = 0;
  private stopUntil = 0;
  private isStopped = false;
  private pinnedSlimePose = false;
  private resultAt = Infinity;
  private audioRequested = false;
  private effects!: InkEffects;
  private talismans!: Talismans;
  private background!: Phaser.GameObjects.Image;
  private telegraph!: Phaser.GameObjects.Graphics;
  private petals!: Petal[];
  private player!: Player;
  private slime!: Slime;

  constructor(private readonly controls: Controls, private readonly ui: ArenaUI) {
    super('arena');
  }

  preload() {
    preloadAudio(this);
    if (this.textures.exists('fox')) return;
    const art = import.meta.env.BASE_URL + 'art/';
    this.load.image('shrine', art + 'shrine.webp');
    this.load.image('ground', art + 'ground.webp');
    this.load.spritesheet('fox', art + 'fox.png', { frameWidth: 192, frameHeight: 156 });
    this.load.spritesheet('fox-combo', art + 'fox-combo.png', { frameWidth: 192, frameHeight: 156 });
    this.load.spritesheet('slime', art + 'slime.png', { frameWidth: 112, frameHeight: 91 });
  }

  create() {
    if (['fox', 'fox-combo', 'slime', 'shrine', 'ground'].some(key => !this.textures.exists(key))) {
      this.status = 'error';
      this.ui.error();
      return;
    }

    this.sim = 0;
    this.ambience = 0;
    this.stopUntil = 0;
    this.isStopped = false;
    this.pinnedSlimePose = false;
    this.status = 'playing';
    this.resultAt = Infinity;
    this.audio ??= new SFXManager(this.sound, this.cache.audio);
    if (this.audioRequested) void this.activateAudio();
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.effects = new InkEffects(this, reducedMotion, FLOOR);
    this.talismans = new Talismans(this, { floor: FLOOR, left: ARENA_WALL, right: WIDTH - ARENA_WALL }, reducedMotion);
    this.physics.world.resume();
    this.physics.world.setBounds(ARENA_WALL, -180, WIDTH - ARENA_WALL * 2, HEIGHT + 180);
    this.cameras.main.setBackgroundColor('#f2eee8').setBounds(0, 0, WIDTH, HEIGHT);
    this.background = this.add.image(-24, -5, 'shrine').setOrigin(0).setDisplaySize(WIDTH + 48, HEIGHT + 10);
    this.add.image(-15, FLOOR - 20, 'ground').setOrigin(0).setDisplaySize(WIDTH + 30, 230).setDepth(2);
    this.petals = Array.from({ length: 15 }, (_, i) => ({
      image: this.add.ellipse(0, 0, 6 + i % 4, 3 + i % 3, 0xfffcf2, .85)
        .setStrokeStyle(1, 0x635b54, .46).setDepth(i % 4 ? 1 : 8),
      x: (i * 197 + 118) % WIDTH,
      y: (i * 73 + 108) % (FLOOR - 38),
      speed: 15 + (i * 7) % 21,
    }));

    const floor = this.add.zone(WIDTH / 2, FLOOR + 36, WIDTH + 64, 72);
    this.physics.add.existing(floor, true);

    this.player = {
      ...this.makeActor('fox', 485, 37, 70, .88, 151 / 156, 7),
      hp: FOX_HP, direction: 1, grounded: false, landedAt: -Infinity,
      groundAt: -Infinity, jumpUntil: -Infinity, attackUntil: -Infinity,
      hurtAt: -Infinity, invulnerableUntil: 0, attack: null,
      stride: 0, jumpCut: true, fallingSpeed: 0, comboStep: 0, comboUntil: -Infinity,
      toss: null, tossUntil: -Infinity, tossReady: 0,
    };
    this.slime = {
      ...this.makeActor('slime', 1145, 52, 37, 1.10, 86 / 91, 6),
      hp: SLIME_HP, direction: -1, state: 'idle', since: 0, nextHop: 1550, spentLunge: false,
    };
    this.telegraph = this.add.graphics().setDepth(9);
    for (const actor of [this.player, this.slime]) this.physics.add.collider(actor.zone, floor);

    this.drawAmbience();
    this.drawActors();
    this.ui.reset(FOX_HP);
  }

  async activateAudio() {
    this.audioRequested = true;
    const audio = this.audio;
    if (!audio || !await audio.unlock()) return;
    audio.startLoop('ambience');
    audio.startLoop('music');
  }

  private makeActor(texture: string, x: number, width: number, height: number, scale: number, origin: number, depth: number) {
    const zone = this.add.zone(x, FLOOR - height / 2, width, height);
    this.physics.add.existing(zone);
    const body = zone.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    body.setMaxVelocity(650, 1060);
    const shadow = this.add.ellipse(x, FLOOR + 1, width * 1.64, 11, 0x352f2a, .2).setDepth(4);
    const image = this.add.sprite(x, FLOOR, texture, 0)
      .setOrigin(.5, origin).setDepth(depth).setScale(scale);
    return { zone, body, image, shadow, scale, x, y: FLOOR };
  }

  update(time: number, rawDelta: number) {
    if (this.status === 'error' || this.status === 'loading') return;
    const delta = Math.min(rawDelta, 34);
    this.ambience += delta;
    this.drawAmbience();
    // Keep the impact debris moving while the actors are held in hit-stop.
    this.effects.update(delta);

    if (this.isStopped) {
      if (time < this.stopUntil) {
        this.talismans.draw(delta);
        return;
      }
      this.physics.world.resume();
      this.isStopped = false;
      this.pinnedSlimePose = false;
    }

    this.sim += delta;
    this.updatePositions();
    if (this.status === 'playing') {
      this.updatePlayer(delta);
      this.updateAttack(time);
      if (!this.isStopped && this.slime.hp) this.releaseTalisman();
    }
    if (!this.isStopped) {
      const target = this.status === 'playing' && this.slime.hp ? this.slime : undefined;
      this.talismans.advance(delta, target, ({ x, y, direction, kind }) => {
        if (kind === 'target') {
          this.slime.image.setPosition(this.slime.x, this.slime.y);
          this.pinnedSlimePose = true;
          this.hitSlime(direction, time, TOSS, { x, y });
        } else {
          this.effects.impact(x, y, kind === 'wall' ? -direction : direction, false, 'talisman', 'surface');
        }
      });
    }
    if (this.status === 'playing') this.updateSlime(time);
    this.updateRound();
    this.drawActors();
    this.talismans.draw(delta);
  }

  updatePositions() {
    for (const actor of [this.player, this.slime]) {
      actor.x = actor.body.center.x;
      actor.y = actor.body.bottom;
    }
  }

  updatePlayer(delta: number) {
    const p = this.player;
    const body = p.body;
    const now = this.sim;
    const { controls } = this;
    const onFloor = body.blocked.down && body.velocity.y >= 0;
    if (onFloor) {
      p.groundAt = now;
      if (!p.grounded && now > 95) {
        p.landedAt = now;
        this.effects.dust(p.x, FLOOR, 0, 9);
        this.audio?.play('land', { pan: this.panAt(p.x), strength: .64 + Math.min(.36, p.fallingSpeed / 1050) });
      }
      p.fallingSpeed = 0;
    } else {
      p.fallingSpeed = Math.max(0, body.velocity.y);
    }
    p.grounded = onFloor;

    if (controls.take('jump')) p.jumpUntil = now + JUMP_BUFFER;
    if (controls.take('attack')) p.attackUntil = now + ATTACK_BUFFER;
    if (controls.take('throw')) p.tossUntil = now + ATTACK_BUFFER;
    if (p.attack && now - p.attack.start >= p.attack.motion.end) p.attack = null;
    if (p.toss && now - p.toss.start >= TOSS.end) p.toss = null;
    if (now - p.hurtAt < 175) return;

    const input = Number(controls.held('right')) - Number(controls.held('left'));
    if (!p.attack && !p.toss && input) p.direction = input;
    if (!p.attack && !p.toss && now <= p.attackUntil) {
      const step = now <= p.comboUntil ? p.comboStep : 0;
      const motion = ATTACKS[step];
      p.attack = { motion, start: now, direction: p.direction, shown: false, hit: false };
      p.comboStep = (step + 1) % ATTACKS.length;
      p.comboUntil = now + motion.end + COMBO_WINDOW;
      p.attackUntil = -Infinity;
    } else if (!p.attack && !p.toss && now <= p.tossUntil && now >= p.tossReady && this.slime.hp) {
      p.toss = { start: now, direction: p.direction, released: false };
      p.tossReady = now + TOSS.cooldown;
      p.tossUntil = -Infinity;
      p.comboUntil = -Infinity;
    }

    if (now <= p.jumpUntil && now - p.groundAt <= COYOTE) {
      p.jumpUntil = -Infinity;
      p.groundAt = -Infinity;
      p.grounded = false;
      p.jumpCut = false;
      body.setVelocityY(-JUMP_SPEED);
      this.effects.dust(p.x, FLOOR, input, 8);
      this.audio?.play('jump', { pan: this.panAt(p.x) });
    }
    if (!p.jumpCut && !controls.held('jump') && body.velocity.y < -230) {
      p.jumpCut = true;
      body.setVelocityY(-230);
    }

    const targetSpeed = input * RUN_SPEED * (p.attack ? .56 : p.toss ? .68 : 1);
    const acceleration = input ? 2830 : 3650;
    body.setVelocityX(approach(body.velocity.x, targetSpeed, acceleration * delta / 1000));
    if (onFloor && Math.abs(body.velocity.x) > 120 && !p.attack && !p.toss) {
      const previous = p.stride ? Math.floor(p.stride / STRIDE_MS) : -1;
      p.stride += delta;
      if (Math.floor(p.stride / STRIDE_MS) > previous) {
        this.effects.dust(p.x - p.direction * 18, FLOOR, p.direction, 3);
        this.audio?.play('footstep', {
          pan: this.panAt(p.x),
          strength: .71 + .29 * Math.min(1, Math.abs(body.velocity.x) / RUN_SPEED),
        });
      }
    } else {
      p.stride = 0;
    }
  }

  updateAttack(realTime: number) {
    const p = this.player;
    const e = this.slime;
    const attack = p.attack;
    if (!attack) return;
    const { motion, direction } = attack;
    const age = this.sim - attack.start;
    if (age < motion.wind || age >= motion.wind + motion.active) return;
    const finisher = motion.style === 'chop';
    if (!attack.shown) {
      attack.shown = true;
      p.body.setVelocityX(p.body.velocity.x + direction * motion.dash);
      this.effects.slash(p.x, p.y - 49, direction, motion.style);
      this.audio?.play('swing', { pan: this.panAt(p.x + direction * 60), heavy: finisher });
    }
    const hitDistance = (e.x - p.x) * direction;
    const inHeight = e.body.bottom >= p.y - motion.high && e.body.top <= p.y + motion.low;
    if (!attack.hit && e.hp && hitDistance >= -9 && hitDistance <= motion.reach && inHeight) {
      attack.hit = true;
      this.hitSlime(direction, realTime, motion);
    }
  }

  private releaseTalisman() {
    const p = this.player;
    const toss = p.toss;
    if (!toss || toss.released) return;
    const x = p.x + toss.direction * 38;
    const y = p.y - 26;
    toss.released = true;
    p.body.setVelocityX(p.body.velocity.x - toss.direction * 102);
    this.talismans.launch(x, y, toss.direction);
    this.audio?.play('talisman', { pan: this.panAt(x) });
  }

  private hitSlime(
    direction: number, realTime: number,
    { style, push, lift }: { style: ImpactMotion; push: number; lift: number },
    contact = { x: this.slime.x, y: this.slime.y - 28 },
  ) {
    const e = this.slime;
    e.hp--;
    const defeated = e.hp === 0;
    const finisher = style === 'chop';
    const heavy = defeated || finisher;
    this.enterSlime(defeated ? 'dead' : 'hurt');
    e.body.setVelocity(direction * (defeated ? Math.max(238, push) : push), defeated ? -206 : -lift);
    this.effects.impact(contact.x, contact.y, direction, heavy, style);
    this.audio?.play('hit', { pan: this.panAt(e.x), heavy });
    this.freeze(realTime, defeated ? 94 : finisher ? 82 : style === 'talisman' ? 47 : 58);
    if (defeated) {
      this.resultAt = this.sim + 840;
      this.ui.cleared();
    }
  }

  enterSlime(state: SlimeState) {
    this.slime.state = state;
    this.slime.since = this.sim;
  }

  updateSlime(realTime: number) {
    const p = this.player;
    const e = this.slime;
    const body = e.body;
    const dx = p.x - e.x;
    const age = this.sim - e.since;
    const grounded = body.blocked.down && body.velocity.y >= 0;
    switch (e.state) {
      case 'idle':
        if (!grounded) break;
        if (Math.abs(dx) < 440) {
          e.direction = Math.sign(dx) || e.direction;
          this.enterSlime('wind');
          this.audio?.play('wind', { pan: this.panAt(e.x) });
        } else if (this.sim >= e.nextHop) {
          body.setVelocityY(-177);
          e.nextHop = this.sim + 2300;
        }
        break;
      case 'wind':
        if (age < 390) {
          if (age < 160) e.direction = Math.sign(dx) || e.direction;
          break;
        }
        body.setVelocity(e.direction * Phaser.Math.Clamp(Math.abs(dx) * 1.95, 220, 455), -343);
        this.effects.dust(e.x, FLOOR, e.direction, 8);
        e.spentLunge = false;
        this.enterSlime('lunge');
        break;
      case 'lunge':
        if (age > 75 && grounded) {
          this.enterSlime('recover');
          body.setVelocityX(0);
          this.effects.dust(e.x, FLOOR, e.direction, 8);
          this.audio?.play('slimeLand', { pan: this.panAt(e.x) });
          break;
        }
        if (!e.spentLunge && this.sim >= p.invulnerableUntil &&
          body.left < p.body.right && body.right > p.body.left &&
          body.top < p.body.bottom && body.bottom > p.body.top) {
          e.spentLunge = true;
          this.hurtPlayer(e.direction, realTime);
        }
        break;
      case 'hurt':
        if (grounded) body.setVelocityX(0);
        if (age > 205 && grounded) this.enterSlime('recover');
        break;
      case 'recover':
        if (age >= 470) this.enterSlime('idle');
        break;
      case 'dead':
        if (grounded) body.setVelocityX(0);
        break;
    }
  }

  hurtPlayer(direction: number, realTime: number) {
    const p = this.player;
    p.hp--;
    p.hurtAt = this.sim;
    p.invulnerableUntil = this.sim + 1040;
    p.attack = null;
    p.toss = null;
    p.tossUntil = -Infinity;
    p.comboUntil = -Infinity;
    p.groundAt = -Infinity;
    p.body.setVelocity(direction * (p.hp ? 288 : 195), p.hp ? -260 : -210);
    this.ui.health(p.hp, FOX_HP);
    this.effects.impact(p.x, p.y - 42, direction, p.hp === 0);
    this.audio?.play('hurt', { pan: this.panAt(p.x), heavy: p.hp === 0 });
    this.freeze(realTime, p.hp ? 68 : 104);
    if (p.hp === 0) {
      this.status = 'dying';
      this.resultAt = this.sim + 690;
    }
  }

  freeze(realTime: number, duration: number) {
    this.stopUntil = Math.max(this.stopUntil, realTime + duration);
    this.isStopped = true;
    this.physics.world.pause();
  }

  updateRound() {
    if (this.status === 'dying') {
      if (this.player.body.blocked.down) this.player.body.setVelocityX(0);
      if (this.slime.body.blocked.down) this.slime.body.setVelocityX(0);
    }
    if (this.sim < this.resultAt) return;

    this.resultAt = Infinity;
    this.status = this.player.hp ? 'won' : 'lost';
    this.player.body.setVelocityX(0);
    this.slime.body.setVelocityX(0);
    if (this.status === 'won') {
      this.player.attack = null;
      this.player.toss = null;
      this.audio?.play('clear');
    } else {
      this.audio?.play('death', { pan: this.panAt(this.player.x) });
    }
    this.ui.result(this.status === 'won');
  }

  drawAmbience() {
    const seconds = this.ambience / 1000;
    const camera = this.cameras.main;
    // Fit the desktop viewport to the arena and anchor wide crops to the floor.
    const zoom = Math.max(camera.width / WIDTH, camera.height / HEIGHT);
    if (zoom !== camera.zoom) camera.setZoom(zoom);
    const focus = camera.clampX(this.player.x - camera.width / 2);
    camera.scrollX = camera.clampX(Phaser.Math.Linear(camera.scrollX, focus, .16));
    camera.scrollY = HEIGHT - (camera.displayHeight + camera.height) / 2;
    this.background.x = -24 - (this.player.x / WIDTH - .5) * 28;
    for (const petal of this.petals) {
      const drift = petal.x + seconds * petal.speed;
      petal.image.x = drift % (WIDTH + 58) - 29;
      petal.image.y = petal.y + Math.sin(seconds * 1.05 + petal.x) * 13;
      petal.image.rotation = Math.sin(seconds * 1.65 + petal.speed) * .8 + .38;
    }
  }

  private panAt(x: number) {
    const camera = this.cameras.main;
    return Phaser.Math.Clamp((x - camera.midPoint.x) / (camera.displayWidth * .5), -1, 1) * .34;
  }

  drawActors() {
    const p = this.player;
    const now = this.sim;
    const pVy = p.body.velocity.y;
    const hurtAge = now - p.hurtAt;
    let frame = FOX.idle;
    let sheet = 'fox';
    let attackStretch = 0;
    if (p.hp === 0) {
      frame = hurtAge < 240 ? FOX.hurt : hurtAge < 410 ? FOX.kneel : FOX.dead;
    } else if (hurtAge < 175) {
      frame = FOX.hurt;
    } else if (p.attack) {
      const attackAge = now - p.attack.start;
      const { motion } = p.attack;
      const phase = attackAge < motion.wind ? 0 : attackAge < motion.wind + motion.active ? 1 : 2;
      sheet = motion.sheet;
      frame = motion.frames[phase];
      const releasing = Math.max(0, 1 - (attackAge - motion.wind) / motion.active);
      attackStretch = phase === 0 ? -.05 * attackAge / motion.wind : phase === 1 ? releasing * .09 : 0;
    } else if (p.toss) {
      const elapsed = now - p.toss.start;
      sheet = 'fox-combo';
      frame = elapsed < 65 ? 1 : 2;
      attackStretch = Math.max(0, 1 - elapsed / 82) * .085;
    } else if (!p.body.blocked.down && Math.abs(pVy) > 24) {
      frame = pVy < 0 ? FOX.rise : FOX.fall;
    } else if (p.stride && this.status === 'playing') {
      frame = Math.floor(p.stride / STRIDE_MS) % 2 ? FOX.runA : FOX.runB;
    } else if (now % 3100 > 2940) {
      frame = FOX.blink;
    }

    const landing = Math.max(0, 1 - (now - p.landedAt) / 146);
    const breathing = sheet === 'fox' && frame === FOX.idle ? Math.sin(now / 230) * .013 : 0;
    if (p.image.texture.key !== sheet) p.image.setTexture(sheet, frame);
    else p.image.setFrame(frame);
    p.image.setPosition(p.x, p.y).setFlipX(p.direction < 0)
      .setScale(p.scale * (1 + landing * .13 - breathing - attackStretch * .55),
        p.scale * (1 - landing * .16 + breathing + attackStretch));
    p.image.setAlpha(p.hp > 0 && hurtAge > 136 && now < p.invulnerableUntil && Math.floor(hurtAge / 70) % 2 ? .43 : 1);
    this.drawShadow(p);
    this.drawSlime();
  }

  drawSlime() {
    const e = this.slime;
    const age = this.sim - e.since;
    if (this.pinnedSlimePose) {
      this.drawShadow(e);
      this.drawTelegraph(age);
      return;
    }
    let frame = SLIME.idle;
    let stretch = Math.sin(this.sim / 205) * .045;
    switch (e.state) {
      case 'idle':
        if (e.body.velocity.y < -22) frame = SLIME.rise;
        break;
      case 'wind':
        frame = age < 120 ? SLIME.squat : SLIME.wind;
        stretch = -.11 + Math.sin(age / 22) * .045;
        break;
      case 'lunge':
        frame = e.body.velocity.y < 0 ? SLIME.rise : SLIME.land;
        stretch = e.body.velocity.y < 0 ? .12 : 0;
        break;
      case 'recover':
        frame = age < 130 ? SLIME.squat : SLIME.idle;
        break;
      case 'hurt':
        frame = SLIME.hurt;
        stretch = -.10;
        break;
      case 'dead':
        frame = age < 160 ? SLIME.hurt : age < 395 ? SLIME.dead : SLIME.puddle;
        e.image.setAlpha(Phaser.Math.Clamp(1 - (age - 464) / 340, 0, 1));
        break;
    }
    const shake = e.state === 'wind' ? Math.sin(age / 12) * 2 : 0;
    e.image.setFrame(frame).setPosition(e.x + shake, e.y).setFlipX(e.direction < 0)
      .setScale(e.scale * (1 - stretch), e.scale * (1 + stretch));
    this.drawShadow(e);
    this.drawTelegraph(age);
  }

  drawShadow(actor: Actor) {
    const airtime = Math.max(0, FLOOR - actor.y);
    actor.shadow.x = actor.x;
    actor.shadow.setScale(1 - Math.min(.64, airtime / 244), 1 - Math.min(.5, airtime / 250));
    actor.shadow.setAlpha(actor.image.alpha * (1 - Math.min(.78, airtime / 210)));
  }

  drawTelegraph(age: number) {
    const g = this.telegraph.clear();
    const e = this.slime;
    if (!e.hp || this.status !== 'playing') return;
    const close = Math.abs(this.player.x - e.x) < 290 || e.hp < SLIME_HP || e.state === 'wind';
    if (!close) return;

    const y = e.y - (e.state === 'lunge' ? 88 : 76);
    for (let i = 0; i < SLIME_HP; i++) {
      const x = e.x + (i - 1) * 14;
      const points = [
        new Phaser.Math.Vector2(x, y - 4), new Phaser.Math.Vector2(x + 4, y),
        new Phaser.Math.Vector2(x, y + 4), new Phaser.Math.Vector2(x - 4, y),
      ];
      g.fillStyle(i < e.hp ? 0x332d26 : 0xf7f1e9).fillPoints(points, true);
      g.lineStyle(1, 0x332d26).strokePoints(points, true);
    }
    if (e.state === 'wind') {
      const size = 1 + Math.min(1, age / 390) * 3.5;
      g.lineStyle(2.2, 0x332d26, .78);
      for (let i = -1; i <= 1; i++) {
        const x = e.x + e.direction * 32 + i * 8;
        g.lineBetween(x, y - 4, x + i * size, y - 9 - size);
      }
    }
  }
}
