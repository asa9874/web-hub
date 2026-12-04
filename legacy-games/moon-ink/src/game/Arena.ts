import Phaser from 'phaser';
import { SFXManager, preloadAudio } from '../audio/SFXManager';
import { BloodFeathers } from './BloodFeathers';
import { CHAIN, ChainSpear, chainBlastHits } from './ChainSpear';
import { drawClawFlurry } from './ClawFlurry';
import { FishThrows } from './FishThrows';
import { FLESH_HEART_TEXTURE, FleshHeart, TENDRIL_TEXTURE } from './FleshHeart';
import { GroundSpears, SPEAR_TEXTURE } from './GroundSpears';
import { InkEffects } from './InkEffects';
import type { ImpactMotion, SlashMotion } from './InkEffects';
import {
  BLOOD_VOLLEY_TEXTURE, BLOOD_WINGS_TEXTURE, BOSS_AWAKEN_MS, BOSS_INTRO_MS, BOSS_SPEAR_AWAKEN_MS, Nekotama,
  NEKOTAMA_AWAKENED_DASH_TEXTURE, NEKOTAMA_AWAKENED_TEXTURE, NEKOTAMA_DASH_TEXTURE, NEKOTAMA_HP, NEKOTAMA_SCRATCH_TEXTURE,
  NEKOTAMA_SPEAR_FORM_TEXTURE,
} from './Nekotama';
import type { BossPhase } from './Nekotama';
import { SpearThrows } from './SpearThrows';
import { Talismans } from './Talismans';
import { MOON_CAST_TEXTURE, MOON_SEAL } from './MoonSeal';
import { drawWorldScratch } from './WorldScratch';
import { NEKOTAMA_DIALOGUE, OPENING_DIALOGUE } from './dialogue';
import type { DialogueLine } from '../ui/Dialogue';
import { DIRECTIONS, GAME_VIEW, GROUND_DEPTH, START_REGION_ID, levelForRegion, mapCrossing } from './maps/world';
import type { MapTravel } from './MapTravel';
import { Tutorial, TUTORIAL_COURSES } from './Tutorial';
import { TargetHall } from './TargetHall';
import { RoomLocks } from './RoomLocks';
import { RoomSeals } from './RoomSeals';
import { DragonRoom } from './DragonRoom';
import { SwordSaintRoom, SWORD_SAINT_HP } from './SwordSaintRoom';
import { SWORD_SAINT_DAMAGE } from './SwordSaintBalance';
import { preloadSwordSaint, SWORD_SAINT_TEXTURE, SWORD_SAINT_IAI_TEXTURE, SWORD_SAINT_RUSH_TEXTURE, SWORD_SAINT_KENJUTSU_TEXTURE } from './SwordSaintSprites';
import { SwordSaintThunderWorld } from './SwordSaintThunderWorld';
import { SWORD_SAINT_REGION_ID } from './maps/world';
import { DRAGON_TEXTURE } from './DragonSprites';
import { DRAGON_BREATH_TEXTURE, DRAGON_HP } from './DragonBreath';
import { BLACK_KNIFE_TEXTURE, DRAGON_KNIFE_THROW_TEXTURE } from './BlackFlameKnife';
import { DRAGON_TAIL_TEXTURE } from './DragonTail';
import { DRAGON_INK_TEXTURE, DRAGON_INK_BREATH_TEXTURE, DRAGON_INK_TAIL_TEXTURE, INK_DRAGON } from './DragonAwakening';
import { MUKHWA_CAST_TEXTURE, MUKHWA_DRAGON_TEXTURE } from './Mukhwa';
import { DRAGON_REGION_ID, ELISE_REGION_ID, GAME_CELL_SIZE, MAP_CELL_SIZE, regionById, regionPort } from './maps/world';
import { ELISE_MARIONETTE_ART, EliseMarionettes } from './EliseMarionettes';
import { ELISE_WALK_TEXTURE, EliseRoom } from './EliseRoom';
import { ELISE_KNIGHT_TEXTURE } from './EliseKnight';
import { ELISE_SAINT_TEXTURE } from './EliseSaint';
import { ELISE_HP, PAPER_ART, PAPER_WORLD_TEXTURE } from './ElisePaperArt';
import { HUMAN_TEXTURE, HUMAN_KNIGHT_TEXTURE, PRISON_TEXTURE, PAST_WORLD_TEXTURE } from './ElisePastArt';
import type { Direction } from './maps/world';
import {
  ACTOR_MAX_FALL_SPEED, ACTOR_MAX_SPEED, AIR_JUMP_CUT_SPEED, AIR_JUMP_SPEED, DODGE, FOX,
  JUMP_CUT_SPEED, JUMP_SPEED, PLAYER_GRAVITY, PLAYER_MAX_FALL_SPEED, RUN_ACCELERATION, RUN_BRAKING, RUN_SPEED,
  playerGravity, dodgeSpeed,
} from './PlayerMotion';

const BLOOD_VIEW = { side: 132, sky: 145 };
const FOX_HP = 4;
const SLIME_HP = 3;
const NEKOTAMA_SHEETS = [
  'nekotama', NEKOTAMA_DASH_TEXTURE, NEKOTAMA_AWAKENED_TEXTURE, NEKOTAMA_AWAKENED_DASH_TEXTURE, NEKOTAMA_SCRATCH_TEXTURE,
  NEKOTAMA_SPEAR_FORM_TEXTURE, BLOOD_VOLLEY_TEXTURE,
];
const STRIDE_MS = 90;
const COYOTE = 95;
const JUMP_BUFFER = 120;
const ATTACK_BUFFER = 172;
const COMBO_WINDOW = 430;
const TOSS = { ...MOON_SEAL, push: 85, lift: 76, style: 'talisman' } as const;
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

export type Action = 'left' | 'right' | 'down' | 'jump' | 'attack' | 'throw' | 'aimThrow' | 'dodge';
type Controls = {
  held(action: Action): boolean;
  take(action: Action): boolean;
  pointer(): { x: number; y: number } | undefined;
};
export type ArenaUI = {
  reset(max: number, hp?: number): void;
  travel(request: MapTravel): void;
  health(hp: number, max: number): void;
  cleared(): void;
  bossAppeared(name: string, max: number, introMs: number, phase?: BossPhase, theme?: 'ink-dragon' | 'paper' | 'memory' | 'black-thunder'): void;
  bossHealth(hp: number, max: number): void;
  bossBloodAwakened(): void;
  bossCleared(): void;
  dialogue(lines: readonly DialogueLine[]): void;
  result(won: boolean, direction: number): void;
  error(): void;
};

export type Actor = {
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
type Toss = { start: number; aimed: boolean; released: boolean };
type Dodge = { start: number; nextEchoAt: number; x: number; y: number };
type Player = Actor & {
  grounded: boolean; landedAt: number; groundAt: number; jumpUntil: number; attackUntil: number;
  airJumpReady: boolean; airJumpAt: number; jumpedAt: number;
  hurtAt: number; invulnerableUntil: number; attack: Attack | null; stride: number; jumpCut: boolean;
  fallingSpeed: number; comboStep: number; comboUntil: number;
  toss: Toss | null; tossUntil: number; tossAimed: boolean; tossReady: number;
  dodge: Dodge | null; dodgeUntil: number; dodgeAvailable: boolean;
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
  private pinnedEnemyPose?: Actor;
  private bossAt = Infinity;
  private nextDashEchoAt = 0;
  private nextRunEchoAt = 0;
  private resultAt = Infinity;
  private reducedMotion = false;
  private audioRequested = false;
  private effects!: InkEffects;
  private talismans!: Talismans;
  private fish!: FishThrows;
  private groundSpears!: GroundSpears;
  private spearThrows!: SpearThrows;
  private bloodFeathers!: BloodFeathers;
  private fleshHeart!: FleshHeart;
  private chainSpear!: ChainSpear;
  private background!: Phaser.GameObjects.Image;
  private bloodBackground!: Phaser.GameObjects.Image;
  private terrain!: Phaser.GameObjects.TileSprite;
  private wings!: Phaser.GameObjects.Sprite;
  private telegraph!: Phaser.GameObjects.Graphics;
  private floor?: Phaser.GameObjects.Zone;
  private floors: Phaser.GameObjects.Zone[] = [];
  private dragonRoom?: DragonRoom;
  private eliseRoom?: EliseRoom;
  private swordSaintRoom?: SwordSaintRoom;
  private petals!: Petal[];
  private player!: Player;
  private tutorial?: Tutorial;
  private targetHall?: TargetHall;
  private slime?: Slime;
  private boss?: Nekotama;
  private readonly roomLocks = new RoomLocks();
  private roomSeals?: RoomSeals;
  private bossCleared = false;

  private readonly level: ReturnType<typeof levelForRegion>;
  private travelLockedUntil = 0;
  private leaving = false;
  private snapCamera = true;
  private lastVelocity = { x: 0, y: 0 };
  private travelHold = false;

  constructor(private readonly controls: Controls, private readonly ui: ArenaUI, readonly regionId = 'shrine',
    readonly challengeMode = false) {
    super('arena-' + regionId);
    this.level = levelForRegion(regionId);
  }

  private get floorY() { return this.level.ground ? this.level.height - GROUND_DEPTH : this.level.height; }
  private get field() { return { floor: this.floorY, left: 0, right: this.level.width }; }


  mapPosition() {
    return { x: this.player.body.center.x, y: this.player.body.center.y };
  }

  get travelActor() { return this.player.image; }
  get travelShadow() { return this.player.shadow; }

  /** Call from a script/event when this room needs an explicit travel lock. */
  lockRoom(id: string, exits: readonly Direction[] = DIRECTIONS) {
    this.roomLocks.lock(id, exits);
    this.roomSeals?.draw(this.roomLocks.blockedExits, this.sim);
  }

  /** Removes only this event's lock; other scripts may still keep the room sealed. */
  unlockRoom(id: string) {
    this.roomLocks.unlock(id);
    this.roomSeals?.draw(this.roomLocks.blockedExits, this.sim);
  }

  canExitRoom(exit: Direction) {
    if (this.challengeMode) return false;
    return !this.roomLocks.isLocked(exit) && !(exit === 'east' && this.targetHall && !this.targetHall.exitOpen);
  }

  holdForTravel() {
    this.travelHold = true;
    this.physics?.world?.pause();
  }

  releaseAfterTravel() {
    this.travelHold = false;
    this.physics.world.resume();
    this.travelLockedUntil = this.sim + 280;
  }

  preload() {
    preloadAudio(this);
    preloadSwordSaint(this);
    SwordSaintThunderWorld.preload(this);
    if (this.textures.exists('fox')) return;
    const art = import.meta.env.BASE_URL + 'art/';
    EliseMarionettes.preload(this, art);
    this.load.spritesheet(ELISE_WALK_TEXTURE, art + ELISE_WALK_TEXTURE + '.png', { frameWidth: 192, frameHeight: 156 });
    this.load.spritesheet(ELISE_KNIGHT_TEXTURE, art + ELISE_KNIGHT_TEXTURE + '.png', { frameWidth: 288, frameHeight: 192 });
    this.load.spritesheet(ELISE_SAINT_TEXTURE, art + ELISE_SAINT_TEXTURE + '.png', { frameWidth: 192, frameHeight: 156 });
    this.load.image(PAPER_WORLD_TEXTURE, art + PAPER_WORLD_TEXTURE + '.webp');
    this.load.image(PAST_WORLD_TEXTURE, art + PAST_WORLD_TEXTURE + '.webp');
    this.load.image(PRISON_TEXTURE, art + PRISON_TEXTURE + '.png');
    this.load.spritesheet(HUMAN_TEXTURE, art + HUMAN_TEXTURE + '.png', { frameWidth: 288, frameHeight: 192 });
    this.load.spritesheet(HUMAN_KNIGHT_TEXTURE, art + HUMAN_KNIGHT_TEXTURE + '.png', { frameWidth: 288, frameHeight: 192 });
    for (const key of Object.values(PAPER_ART)) {
      this.load.spritesheet(key, art + key + '.png', { frameWidth: 288, frameHeight: 192 });
    }
    this.load.image('shrine', art + 'shrine.webp');
    this.load.image('moonrise-background', art + 'moonrise-background.webp');
    this.load.image('blood-shrine', art + 'blood-shrine.webp');
    this.load.image('ground', art + 'ground.webp');
    this.load.spritesheet(MOON_CAST_TEXTURE, art + MOON_CAST_TEXTURE + '.png', { frameWidth: 192, frameHeight: 156 });
    this.load.spritesheet(DRAGON_TEXTURE, art + DRAGON_TEXTURE + '.png', { frameWidth: 192, frameHeight: 156 });
    this.load.spritesheet(DRAGON_BREATH_TEXTURE, art + DRAGON_BREATH_TEXTURE + '.png', { frameWidth: 192, frameHeight: 156 });
    this.load.spritesheet(DRAGON_KNIFE_THROW_TEXTURE, art + DRAGON_KNIFE_THROW_TEXTURE + '.png', { frameWidth: 192, frameHeight: 156 });
    this.load.image(BLACK_KNIFE_TEXTURE, art + BLACK_KNIFE_TEXTURE + '.png');
    this.load.spritesheet(DRAGON_TAIL_TEXTURE, art + DRAGON_TAIL_TEXTURE + '.png', { frameWidth: 288, frameHeight: 156 });
    this.load.spritesheet(DRAGON_INK_TEXTURE, art + DRAGON_INK_TEXTURE + '.png', { frameWidth: 192, frameHeight: 156 });
    this.load.spritesheet(DRAGON_INK_BREATH_TEXTURE, art + DRAGON_INK_BREATH_TEXTURE + '.png', { frameWidth: 192, frameHeight: 156 });
    this.load.spritesheet(DRAGON_INK_TAIL_TEXTURE, art + DRAGON_INK_TAIL_TEXTURE + '.png', { frameWidth: 288, frameHeight: 156 });
    this.load.image(MUKHWA_DRAGON_TEXTURE, art + MUKHWA_DRAGON_TEXTURE + '.png');
    this.load.spritesheet(MUKHWA_CAST_TEXTURE, art + MUKHWA_CAST_TEXTURE + '.png', { frameWidth: 192, frameHeight: 156 });
    this.load.image(SPEAR_TEXTURE, art + SPEAR_TEXTURE + '.png');
    this.load.image(FLESH_HEART_TEXTURE, art + FLESH_HEART_TEXTURE + '.png');
    this.load.image(TENDRIL_TEXTURE, art + TENDRIL_TEXTURE + '.png');
    this.load.spritesheet('fox', art + 'fox.png', { frameWidth: 192, frameHeight: 156 });
    this.load.spritesheet('fox-combo', art + 'fox-combo.png', { frameWidth: 192, frameHeight: 156 });
    this.load.spritesheet('slime', art + 'slime.png', { frameWidth: 112, frameHeight: 91 });
    this.load.spritesheet(BLOOD_WINGS_TEXTURE, art + BLOOD_WINGS_TEXTURE + '.png', { frameWidth: 336, frameHeight: 264 });
    for (const sheet of NEKOTAMA_SHEETS) {
      const frameWidth = sheet === NEKOTAMA_SPEAR_FORM_TEXTURE || sheet === BLOOD_VOLLEY_TEXTURE ? 272 : 192;
      this.load.spritesheet(sheet, art + sheet + '.png', { frameWidth, frameHeight: 156 });
    }
  }

  create(arrival?: MapTravel) {
    if (['fox', 'fox-combo', MOON_CAST_TEXTURE, 'slime', 'shrine', 'moonrise-background', 'blood-shrine', 'ground',
      SPEAR_TEXTURE, BLOOD_WINGS_TEXTURE, FLESH_HEART_TEXTURE, TENDRIL_TEXTURE, DRAGON_TEXTURE, DRAGON_BREATH_TEXTURE, DRAGON_KNIFE_THROW_TEXTURE, BLACK_KNIFE_TEXTURE,
      DRAGON_TAIL_TEXTURE, DRAGON_INK_TEXTURE, DRAGON_INK_BREATH_TEXTURE, DRAGON_INK_TAIL_TEXTURE,
      MUKHWA_CAST_TEXTURE, MUKHWA_DRAGON_TEXTURE, SWORD_SAINT_IAI_TEXTURE, SWORD_SAINT_RUSH_TEXTURE, SWORD_SAINT_KENJUTSU_TEXTURE, ...Object.values(ELISE_MARIONETTE_ART), ELISE_WALK_TEXTURE, ELISE_KNIGHT_TEXTURE, ELISE_SAINT_TEXTURE,
      PAPER_WORLD_TEXTURE, HUMAN_TEXTURE, HUMAN_KNIGHT_TEXTURE, PRISON_TEXTURE, PAST_WORLD_TEXTURE, ...Object.values(PAPER_ART), ...NEKOTAMA_SHEETS]
        .some(key => !this.textures.exists(key))) {
      this.status = 'error';
      this.ui.error();
      return;
    }

    this.sim = 0;
    this.nextRunEchoAt = 0;
    this.slime = undefined;
    this.tutorial = undefined;
    this.targetHall = undefined;
    this.floor = undefined;
    this.floors = [];
    this.dragonRoom = undefined;
    this.eliseRoom = undefined;
    this.swordSaintRoom = undefined;
    this.leaving = false;
    this.snapCamera = true;
    this.travelLockedUntil = 0;
    this.lastVelocity = { x: 0, y: 0 };
    this.ambience = 0;
    this.stopUntil = 0;
    this.isStopped = false;
    this.pinnedEnemyPose = undefined;
    this.boss = undefined;
    this.bossCleared = false;
    this.roomLocks.clear();
    this.roomSeals = undefined;
    this.bossAt = Infinity;
    this.nextDashEchoAt = 0;
    this.status = 'playing';
    this.resultAt = Infinity;
    this.audio ??= new SFXManager(this.sound, this.cache.audio);
    if (this.audioRequested) void this.activateAudio();
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.effects = new InkEffects(this, this.reducedMotion, this.floorY);
    this.talismans = new Talismans(this, this.field, this.reducedMotion);
    this.fish = new FishThrows(this, this.floorY, this.reducedMotion);
    this.groundSpears = new GroundSpears(this, this.field);
    this.spearThrows = new SpearThrows(this, this.field, this.reducedMotion);
    this.bloodFeathers = new BloodFeathers(this, this.field, this.reducedMotion);
    this.fleshHeart = new FleshHeart(this, this.field, this.reducedMotion);
    this.chainSpear = new ChainSpear(this, this.reducedMotion);
    if (this.travelHold) this.physics.world.pause(); else this.physics.world.resume();
    this.physics.world.setBounds(0, 0, this.level.width, this.level.height);
    this.cameras.main.setBackgroundColor('#f2eee8').setBounds(0, 0, this.level.width, this.level.height);
    // Full-room views fill the PC game surface; never reserve pillarbox margins.
    if (this.level.camera === 'room') this.cameras.main.removeBounds();
    this.background = this.add.image(-24, -5, this.level.ground ? 'shrine' : 'moonrise-background').setOrigin(0).setDisplaySize(GAME_VIEW.width + 48, GAME_VIEW.height + 10);
    if (this.level.camera === 'room') {
      const art = this.background.texture.getSourceImage();
      const scale = Math.max(this.level.width / art.width, this.level.height / art.height);
      this.background.setDisplaySize(art.width * scale, art.height * scale)
        .setPosition((this.level.width - art.width * scale) / 2, (this.level.height - art.height * scale) / 2);
    }
    this.bloodBackground = this.add.image(-24 - BLOOD_VIEW.side, -5 - BLOOD_VIEW.sky, 'blood-shrine').setOrigin(0)
      .setDisplaySize(GAME_VIEW.width + 48 + BLOOD_VIEW.side * 2, this.level.height + 10 + BLOOD_VIEW.sky).setDepth(.5).setAlpha(0);
    if (this.level.camera === 'room') {
      this.bloodBackground.setPosition(this.background.x, this.background.y)
        .setDisplaySize(this.background.displayWidth, this.background.displayHeight);
    }
    if (this.level.ground) {
      const region = regionById(this.regionId);
      const port = regionPort(region, 'south');
      const shaftX = port.x * GAME_CELL_SIZE.width / MAP_CELL_SIZE.width - this.level.worldX;
      const spans = region.links.south
        ? [{ x: 0, width: shaftX - 120 }, { x: shaftX + 120, width: this.level.width - shaftX - 120 }]
        : [{ x: 0, width: this.level.width }];
      for (const span of spans) {
        const terrain = this.add.tileSprite(span.x, this.floorY - 20, span.width, 230, 'ground').setOrigin(0).setDepth(2);
        terrain.setTileScale(230 / this.textures.get('ground').getSourceImage().height);
        terrain.tilePositionX = span.x;
        this.terrain = terrain;
        const floor = this.add.zone(span.x + span.width / 2, this.floorY + 36, span.width, 72);
        this.physics.add.existing(floor, true);
        this.floors.push(floor);
      }
      this.floor = this.floors[0];
    } else {
      this.background.setPosition(this.level.width / 2, 0).setOrigin(.5, 0).setScale(this.level.width / this.background.width);
    }
    this.wings = this.add.sprite(0, 0, BLOOD_WINGS_TEXTURE).setOrigin(.5, 142 / 264).setDepth(5).setVisible(false);
    this.petals = Array.from({ length: this.regionId === 'shrine' ? Math.ceil(this.level.width / GAME_VIEW.width * 15) : 0 }, (_, i) => ({
      image: this.add.ellipse(0, 0, 6 + i % 4, 3 + i % 3, 0xfffcf2, .85)
        .setStrokeStyle(1, 0x635b54, .46).setDepth(i % 4 ? 1 : 8),
      x: (i * 197 + 118) % this.level.width,
      y: (i * 73 + 108) % (this.floorY - 38),
      speed: 15 + (i * 7) % 21,
    }));

    this.player = {
      ...this.makeActor('fox', this.challengeMode ? this.level.width * .35 : Tutorial.spawnFor(this.regionId) ?? 485,
        37, 70, .88, 151 / 156, 7),
      hp: FOX_HP, direction: 1, grounded: false, landedAt: -Infinity,
      groundAt: -Infinity, jumpUntil: -Infinity, attackUntil: -Infinity,
      airJumpReady: false, airJumpAt: -Infinity, jumpedAt: -Infinity,
      hurtAt: -Infinity, invulnerableUntil: 0, attack: null,
      stride: 0, jumpCut: true, fallingSpeed: 0, comboStep: 0, comboUntil: -Infinity,
      toss: null, tossUntil: -Infinity, tossAimed: false, tossReady: 0,
      dodge: null, dodgeUntil: -Infinity, dodgeAvailable: false,
    };
    this.player.body.setGravityY(PLAYER_GRAVITY).setMaxVelocity(ACTOR_MAX_SPEED,PLAYER_MAX_FALL_SPEED);
    if (this.regionId === 'shrine') {
      this.slime = {
        ...this.makeActor('slime', 1145, 52, 37, 1.10, 86 / 91, 6),
        hp: SLIME_HP, direction: -1, state: 'idle', since: 0, nextHop: 1550, spentLunge: false,
      };
    }
    this.telegraph = this.add.graphics().setDepth(9);
    if (!this.challengeMode) this.roomSeals = new RoomSeals(this, this.regionId, this.reducedMotion);
    for (const actor of [this.player, this.slime]) {
      if (actor && this.floors.length) this.physics.add.collider(actor.zone, this.floors);
    }
    if (TUTORIAL_COURSES[this.regionId] && this.floor) {
      this.tutorial = new Tutorial(this, this.regionId, this.floorY, this.player, this.floor,
        this.reducedMotion, x => this.retryTutorial(x));
    }
    if (this.regionId === 'target-hall') {
      this.targetHall = new TargetHall(this, this.level.width, this.level.height, this.floorY,
        this.player.zone, this.reducedMotion, (kind, x) => {
          this.audio?.play(kind === 'hit' ? 'hit' : 'clear', { pan: this.panAt(x), strength: .85 });
        });
    }
    if (this.regionId === DRAGON_REGION_ID) {
      const dragon = { ...this.makeActor(DRAGON_TEXTURE, this.level.width * .66, 52, 88, 1.17, 151 / 156, 6),
        hp: DRAGON_HP, direction: -1 };
      this.dragonRoom = new DragonRoom(this, this.regionId, this.floorY, this.player.zone, dragon, this.reducedMotion, !this.challengeMode);
      this.physics.add.collider(dragon.zone, this.floors);
    }
    if (this.regionId === ELISE_REGION_ID) {
      const elise = { ...this.makeActor(ELISE_MARIONETTE_ART.boss, this.level.width * .62, 52, 88, 1.17, 151 / 156, 7),
        hp: ELISE_HP.first, direction: -1 };
      this.eliseRoom = new EliseRoom(this, this.level.width, this.floorY, x => {
        this.audio?.play('footstep', { pan: this.panAt(x), strength: .45 });
      }, this.reducedMotion, elise);
    }

    if(this.regionId===SWORD_SAINT_REGION_ID) {
      const saint={...this.makeActor(SWORD_SAINT_TEXTURE,this.level.width*.73,52,88,1.17,151/156,6),
        hp:SWORD_SAINT_HP[1] as number,direction:-1};
      this.swordSaintRoom=new SwordSaintRoom(this,saint,this.level.width,this.level.height,this.floorY,this.reducedMotion,this.player.zone);
    }
    this.drawAmbience();
    this.drawActors();
    this.events.on('wake', this.onWake, this);
    this.events.once('shutdown', () => this.events.off('wake', this.onWake, this));
    if (arrival?.to === this.regionId) this.arrive(arrival);
    else {
      this.refreshUI();
      if (!this.challengeMode && this.regionId === START_REGION_ID) this.ui.dialogue(OPENING_DIALOGUE);
    }
    // Start after the entrance slide has resumed this scene's simulation clock.
    if (this.level.boss === 'nekotama') this.bossAt = this.sim + 600;
    if (this.challengeMode) {
      this.lockRoom('boss-challenge');
      if (this.dragonRoom?.activate(this.sim)) this.beginDragonFight();
      if (this.eliseRoom?.activate(this.sim)) this.beginEliseFight();
      if(this.swordSaintRoom?.activate(this.sim))this.beginSwordSaintFight();
    }
  }

  private onWake(_systems: Phaser.Scenes.Systems, arrival: MapTravel) {
    if (arrival?.to === this.regionId) this.arrive(arrival);
  }

  private refreshUI() {
    this.ui.reset(FOX_HP, this.player.hp);
    if(this.swordSaintRoom?.active&&!this.bossCleared) {
      const sword=this.swordSaintRoom;
      this.ui.bossAppeared(sword.title,sword.maxHP,0,sword.phase,'black-thunder');
      this.ui.bossHealth(sword.actor.hp,sword.maxHP);
    }
    if (this.slime?.hp === 0) this.ui.cleared();
    if (this.boss && !this.bossCleared) {
      const phase = this.boss.wieldsSpear ? 3 : this.boss.awakened ? 2 : 1;
      this.ui.bossAppeared(phase === 3 ? '네코타마 · 적창' : phase === 2 ? '네코타마 · 각성' : '네코타마', NEKOTAMA_HP, 0, phase);
      this.ui.bossHealth(this.boss.actor.hp, NEKOTAMA_HP);
      if (this.boss.wingsVisual(this.sim)) this.ui.bossBloodAwakened();
    } else if (this.dragonRoom?.active && !this.bossCleared) {
      const dragon = this.dragonRoom;
      this.ui.bossAppeared(dragon.title, dragon.maxHP, 0, dragon.phase, dragon.phase === 2 ? 'ink-dragon' : undefined);
      this.ui.bossHealth(dragon.actor.hp, dragon.maxHP);
    } else if (this.eliseRoom?.active && !this.bossCleared) {
      const elise = this.eliseRoom;
      this.ui.bossAppeared(elise.title, elise.maxHP, 0, elise.phase, elise.theme);
      if (!elise.awakening) this.ui.bossHealth(elise.actor.hp, elise.maxHP);
    }
  }

  private arrive(arrival: MapTravel) {
    const p = this.player, saved = arrival.player;
    if (p.dodge) this.endDodge();
    p.hp = saved.hp;
    p.direction = saved.direction;
    p.attack = p.toss = null;
    p.attackUntil = p.tossUntil = p.jumpUntil = p.dodgeUntil = p.groundAt = -Infinity;
    p.grounded = false;
    p.hurtAt = -Infinity;
    p.jumpCut = true;
    p.airJumpReady = saved.airJumpReady;
    p.dodgeAvailable = saved.dodgeAvailable;
    p.invulnerableUntil = this.sim + Math.max(250, saved.invulnerableFor);
    p.body.reset(arrival.entry.x, arrival.entry.y);
    p.body.setAllowGravity(true).setVelocity(saved.velocity.x, saved.velocity.y);
    this.lastVelocity = { ...saved.velocity };
    this.travelLockedUntil = this.sim + 280;
    this.leaving = false;
    this.snapCamera = true;
    this.updatePositions();
    this.drawAmbience();
    this.drawActors();
    this.refreshUI();
  }

  private tryMapTravel() {
    if (this.challengeMode) return false;
    if (this.leaving) return true;
    if (this.sim < this.travelLockedUntil || this.player.hp <= 0) return false;
    const p = this.player, b = p.body;
    const touching = { north: b.blocked.up, east: b.blocked.right, south: b.blocked.down, west: b.blocked.left };
    for (const direction of DIRECTIONS) {
      if (!touching[direction]) continue;
      const crossing = mapCrossing(this.regionId, direction, b.center, { x: b.halfWidth, y: b.halfHeight });
      if (!crossing) continue;
      if (!this.canExitRoom(direction)) continue;
      const velocity = {
        x: Phaser.Math.Clamp(b.velocity.x || this.lastVelocity.x, -RUN_SPEED, RUN_SPEED),
        y: Phaser.Math.Clamp(b.velocity.y || this.lastVelocity.y, -JUMP_SPEED, JUMP_SPEED),
      };
      if (direction === 'north') velocity.y = Math.min(-100, velocity.y);
      if (direction === 'south') velocity.y = Math.max(100, velocity.y);
      if (direction === 'east') velocity.x = Math.max(100, velocity.x);
      if (direction === 'west') velocity.x = Math.min(-100, velocity.x);
      const player = { hp: p.hp, direction: p.direction, velocity, airJumpReady: p.airJumpReady,
        dodgeAvailable: p.dodgeAvailable, invulnerableFor: Math.max(0, p.invulnerableUntil - this.sim) };
      if (p.dodge) this.endDodge();
      p.body.stop();
      this.leaving = true;
      this.ui.travel({ ...crossing, player });
      return true;
    }
    return false;
  }

  async activateAudio() {
    this.audioRequested = true;
    const audio = this.audio;
    if (!audio || !await audio.unlock()) return;
    audio.startLoop('ambience');
    audio.startLoop('music');
  }

  private makeActor(texture: string, x: number, width: number, height: number, scale: number, origin: number, depth: number) {
    const zone = this.add.zone(x, this.floorY - height / 2, width, height);
    this.physics.add.existing(zone);
    const body = zone.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    body.setMaxVelocity(ACTOR_MAX_SPEED, ACTOR_MAX_FALL_SPEED);
    const shadow = this.add.ellipse(x, this.floorY + 1, width * 1.64, 11, 0x352f2a, .2).setDepth(4);
    const image = this.add.sprite(x, this.floorY, texture, 0)
      .setOrigin(.5, origin).setDepth(depth).setScale(scale);
    return { zone, body, image, shadow, scale, x, y: this.floorY };
  }

  private get target() {
    const enemy = this.boss?.actor ?? this.dragonRoom?.actor ?? this.eliseRoom?.actor ?? this.swordSaintRoom?.actor ?? this.slime;
    if(this.swordSaintRoom&&enemy===this.swordSaintRoom.actor&&!this.swordSaintRoom.vulnerable)return;
    if (this.dragonRoom && enemy === this.dragonRoom.actor && !this.dragonRoom.vulnerable) return;
    if (this.eliseRoom && enemy === this.eliseRoom.actor && !this.eliseRoom.vulnerable) return;
    return this.status === 'playing' && enemy && enemy.hp > 0 && !this.boss?.entering ? enemy : undefined;
  }

  private retryTutorial(x: number) {
    const p = this.player;
    this.effects.afterimage(p.x, p.y, p.image, 0, -12, .22, 210);
    if (p.dodge) this.endDodge();
    p.attack = p.toss = null;
    p.attackUntil = p.tossUntil = p.jumpUntil = p.dodgeUntil = p.groundAt = -Infinity;
    p.jumpCut = true;
    p.grounded = false;
    p.airJumpReady = p.dodgeAvailable = true;
    p.fallingSpeed = p.stride = 0;
    p.body.reset(x, this.floorY - p.body.halfHeight);
    p.body.setAllowGravity(true).stop();
    p.invulnerableUntil = this.sim + 300;
    this.updatePositions();
    this.effects.dust(x, this.floorY, p.direction, 6);
  }

  private get playerVulnerable() {
    return !this.player.dodge && this.sim >= this.player.invulnerableUntil;
  }

  update(time: number, rawDelta: number) {
    if (this.travelHold) return;
    if (this.status === 'error' || this.status === 'loading') return;
    const delta = Math.min(rawDelta, 34);
    this.ambience += delta;
    this.drawAmbience();
    // Keep the impact debris moving while the actors are held in hit-stop.
    this.effects.update(delta);

    if (this.isStopped) {
      if (time < this.stopUntil) {
        this.talismans.draw(this.sim);
        return;
      }
      this.physics.world.resume();
      this.isStopped = false;
      this.pinnedEnemyPose = undefined;
    }

    this.sim += delta;
    this.updatePositions();
    if (this.status === 'playing') this.tutorial?.update(delta);
    if (this.status === 'playing') this.targetHall?.update(delta);
    if (this.status === 'playing' && this.tryMapTravel()) return;
    if (this.status === 'playing') {
      this.updatePlayer(delta);
      this.updateAttack(time);
      if (!this.isStopped) this.releaseTalisman();
    }
    if (!this.isStopped) {
      const target = this.target;
      this.talismans.advance(delta, target, contact => {
        const { x, y, direction, kind } = contact;
        if (contact.kind === 'training-target') {
          this.targetHall?.hit(contact.targetId);
        } else if (kind === 'target' && target) {
          target.image.setPosition(target.x, target.y);
          this.pinnedEnemyPose = target;
          this.hitEnemy(target, direction, time, TOSS, { x, y });
        } else this.audio?.play('moonSealHit', { pan: this.panAt(x), strength: .35 });
      }, this.targetHall?.targets, this.sim);
    }
    if (this.status === 'playing') this.updateSlime(time);
    if (this.status === 'playing' && !this.isStopped) {
      const target = this.playerVulnerable ? this.player : undefined;
      this.fish.advance(delta, target, direction => this.hurtPlayer(direction, time), (x, direction) => {
        this.effects.fishSplash(x, this.floorY, direction);
        this.audio?.play('fishLand', { pan: this.panAt(x) });
      });
    }
    if (this.status === 'playing' && !this.isStopped) this.updateBoss(time);
    if (this.status === 'playing' && !this.isStopped) this.updateDragon(time);
    if (this.status === 'playing' && !this.isStopped) this.updateElise(time, delta);
    if(this.status==='playing'&&!this.isStopped)this.updateSwordSaint(time,delta);
    if (this.status === 'playing' && !this.isStopped) {
      const target = this.playerVulnerable ? this.player : undefined;
      if (this.groundSpears.update(this.sim, target)) {
        this.hurtPlayer(Math.sign(this.player.x - (this.boss?.actor.x ?? this.player.x)) || 1, time);
      } else {
        this.spearThrows.advance(delta, target, direction => this.hurtPlayer(direction, time), ({ x, y, direction, surface }) => {
          this.effects.spearStick(x, y, surface === 'wall' ? direction : 0);
          this.audio?.play('spearStick', { pan: this.panAt(x) });
        });
        if (!this.isStopped) {
          const direction = this.bloodFeathers.update(this.sim, target);
          if (direction) this.hurtPlayer(direction, time);
        }
        if (!this.isStopped) {
          const direction = this.fleshHeart.update(this.sim, target, (x, y) => {
            this.effects.tendrilPin(x, y);
            this.audio?.play('tendrilPin', { pan: this.panAt(x) });
          }, (x, y, angle) => {
            this.effects.tendrilLaunch(x, y, angle);
            this.audio?.play('tendrilLaunch', { pan: this.panAt(x) });
          });
          if (direction) this.hurtPlayer(direction, time);
        }
      }
    }
    this.updateRound();
    this.drawActors();
    this.roomSeals?.draw(this.roomLocks.blockedExits, this.sim);
    this.talismans.draw(this.sim);
    this.spearThrows.draw();
    const boss = this.status === 'playing' ? this.boss : undefined;
    this.chainSpear.draw(boss?.chainVisual(this.sim, this.player));
    this.fish.draw(boss?.actor, boss?.fishVisual(this.sim));
    this.lastVelocity = { x: this.player.body.velocity.x, y: this.player.body.velocity.y };
  }

  updatePositions() {
    for (const actor of [this.player, this.slime, this.boss?.actor, this.dragonRoom?.actor, this.eliseRoom?.actor,this.swordSaintRoom?.actor]) {
      if (!actor) continue;
      actor.x = actor.body.center.x;
      actor.y = actor.body.bottom;
    }
  }

  updatePlayer(delta: number) {
    const p = this.player;
    const body = p.body;
    const now = this.sim;
    const { controls } = this;
    this.swordSaintRoom?.platforms.update(body);
    if(!p.dodge)body.setGravityY(playerGravity(body.velocity.y));
    const dropped=controls.take('down')&&this.swordSaintRoom?.platforms.drop(body);
    if(dropped){p.groundAt=-Infinity;p.jumpUntil=-Infinity;p.grounded=false;}
    const onFloor = !dropped && body.blocked.down && body.velocity.y >= 0;
    if (onFloor) {
      p.groundAt = now;
      p.airJumpReady = true;
      if (!p.grounded) p.dodgeAvailable = true;
      if (!p.grounded && now > 95) {
        p.landedAt = now;
        this.effects.playerLanding(p.x, p.y, Math.min(1, p.fallingSpeed / 900));
        this.audio?.play('land', { pan: this.panAt(p.x), strength: .64 + Math.min(.36, p.fallingSpeed / 1050) });
      }
      p.fallingSpeed = 0;
    } else {
      p.fallingSpeed = Math.max(0, body.velocity.y);
    }
    p.grounded = onFloor;

    if (controls.take('jump')) p.jumpUntil = now + JUMP_BUFFER;
    if (controls.take('attack')) p.attackUntil = now + ATTACK_BUFFER;
    const aimThrow = controls.take('aimThrow');
    const throwForward = controls.take('throw');
    if (aimThrow || throwForward) {
      p.tossUntil = now + ATTACK_BUFFER;
      p.tossAimed = aimThrow;
    }
    if (controls.take('dodge')) p.dodgeUntil = now + DODGE.buffer;
    if (p.attack && now - p.attack.start >= p.attack.motion.end) p.attack = null;
    if (p.toss && now - p.toss.start >= TOSS.end) p.toss = null;
    if (now - p.hurtAt < 175) return;

    const input = Number(controls.held('right')) - Number(controls.held('left'));
    const repeatToss = controls.held('aimThrow');
    const aimedToss = repeatToss || p.tossAimed;
    if (p.dodge && now - p.dodge.start >= DODGE.duration) this.endDodge();
    if (!p.dodge && now <= p.dodgeUntil && p.dodgeAvailable) {
      const cursor = this.cursorWorldPoint();
      const dx = (cursor?.x ?? p.x + p.direction) - p.x;
      let dy = (cursor?.y ?? p.y - 42) - (p.y - 42);
      // Ignore sub-pixel cursor rounding along the floor; horizontal dashes stay grounded.
      if (onFloor && Math.abs(dy) < 2) dy = 0;
      const distance = Math.hypot(dx, dy);
      const x = distance > 1 ? dx / distance : p.direction;
      const y = distance > 1 ? dy / distance : 0;
      if (Math.abs(x) > .001) p.direction = Math.sign(x);
      p.dodgeAvailable = false;
      p.dodge = { start: now, nextEchoAt: now, x, y };
      p.dodgeUntil = -Infinity;
      p.attack = p.toss = null;
      p.attackUntil = p.tossUntil = p.jumpUntil = -Infinity;
      p.groundAt = -Infinity;
      p.jumpCut = true;
      p.comboUntil = -Infinity;
      p.stride = 0;
      // Ground-horizontal dashes keep floor contact, so resting on the floor cannot
      // masquerade as a new landing when Arcade resets its collision flags.
      body.setAllowGravity(onFloor && Math.abs(y) < .001).setMaxVelocity(DODGE.speed, DODGE.speed);
      if (onFloor) this.effects.dust(p.x, p.y, p.direction, this.reducedMotion ? 3 : 8);
      this.effects.playerDashImpulse(p.x,p.y-42,x,y);
      this.audio?.play('playerDodge', { pan: this.panAt(p.x) });
    }

    if (!p.dodge && !p.attack && !p.toss && input) p.direction = input;
    if (!p.dodge && !p.attack && !p.toss && now <= p.attackUntil) {
      const step = now <= p.comboUntil ? p.comboStep : 0;
      const motion = ATTACKS[step];
      p.attack = { motion, start: now, direction: p.direction, shown: false, hit: false };
      p.comboStep = (step + 1) % ATTACKS.length;
      p.comboUntil = now + motion.end + COMBO_WINDOW;
      p.attackUntil = -Infinity;
    } else if (!p.dodge && !p.attack && !p.toss && (repeatToss || now <= p.tossUntil) && now >= p.tossReady &&
      (!aimedToss || controls.pointer())) {
      p.toss = { start: now, aimed: aimedToss, released: false };
      p.tossReady = now + TOSS.cooldown;
      p.tossUntil = -Infinity;
      p.comboUntil = -Infinity;
    }

    const groundJump = now - p.groundAt <= COYOTE;
    if (!p.dodge && now <= p.jumpUntil && (groundJump || p.airJumpReady)) {
      p.jumpUntil = -Infinity;
      p.groundAt = -Infinity;
      p.grounded = false;
      p.jumpCut = false;
      p.jumpedAt = now;
      const pan = this.panAt(p.x);
      if (groundJump) {
        body.setVelocityY(-JUMP_SPEED);
        this.effects.playerTakeoff(p.x,p.y,input);
        this.audio?.play('jump', { pan });
      } else {
        p.airJumpReady = false;
        p.airJumpAt = now;
        body.setVelocityY(-AIR_JUMP_SPEED);
        this.effects.airJump(p.x, p.y, p.image, input);
        this.audio?.play('airJump', { pan });
      }
    }
    const cutSpeed = p.airJumpReady ? JUMP_CUT_SPEED : AIR_JUMP_CUT_SPEED;
    if (!p.jumpCut && !controls.held('jump') && body.velocity.y < -cutSpeed) {
      p.jumpCut = true;
      body.setVelocityY(-cutSpeed);
    }

    if (p.dodge) {
      const progress = (now - p.dodge.start) / DODGE.duration;
      const speed = dodgeSpeed(progress);
      body.setVelocity(p.dodge.x * speed, p.dodge.y * speed);
      return;
    }

    body.setGravityY(playerGravity(body.velocity.y));
    const targetSpeed = input * RUN_SPEED * (p.attack ? .74 : 1);
    const reversing=input*body.velocity.x<0;
    const acceleration = input ? RUN_ACCELERATION*(reversing?1.35:1) : RUN_BRAKING;
    if (onFloor && p.stride > 0 && Math.abs(body.velocity.x) > RUN_SPEED * .6 && input * body.velocity.x <= 0) {
      this.effects.playerBrake(p.x,p.y,Math.sign(body.velocity.x));
      p.stride = 0;
    }
    body.setVelocityX(approach(body.velocity.x, targetSpeed, acceleration * delta / 1000));
    if (onFloor && input * body.velocity.x > 120 && !p.attack && !p.toss) {
      const previous = p.stride ? Math.floor(p.stride / STRIDE_MS) : -1;
      p.stride += delta;
      if (Math.floor(p.stride / STRIDE_MS) > previous) {
        this.effects.dust(p.x - p.direction * 18, p.y, p.direction, 3);
        this.audio?.play('footstep', {
          pan: this.panAt(p.x),
          strength: .71 + .29 * Math.min(1, Math.abs(body.velocity.x) / RUN_SPEED),
        });
      }
    } else {
      p.stride = 0;
    }
  }

  private endDodge() {
    const { body } = this.player;
    this.player.dodge = null;
    body.setAllowGravity(true).setMaxVelocity(ACTOR_MAX_SPEED, PLAYER_MAX_FALL_SPEED);
    body.setVelocity(Phaser.Math.Clamp(body.velocity.x, -RUN_SPEED, RUN_SPEED),
      Phaser.Math.Clamp(body.velocity.y, -JUMP_CUT_SPEED, JUMP_CUT_SPEED));
  }

  updateAttack(realTime: number) {
    const p = this.player;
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
    const e = this.target;
    if (attack.hit || !e) return;
    const hitDistance = (e.x - p.x) * direction;
    const inHeight = e.body.bottom >= p.y - motion.high && e.body.top <= p.y + motion.low;
    if (hitDistance >= -9 && hitDistance <= motion.reach && inHeight) {
      attack.hit = true;
      this.hitEnemy(e, direction, realTime, motion);
    }
  }

  private releaseTalisman() {
    const p = this.player;
    const toss = p.toss;
    if (!toss || toss.released) return;
    const x = p.x;
    const y = p.y - 42;
    const cursor = toss.aimed ? this.cursorWorldPoint() : undefined;
    const dx = (cursor?.x ?? x) - x;
    const dy = (cursor?.y ?? y) - y;
    const distance = Math.hypot(dx, dy);
    const aimed = distance > 1;
    let angle = aimed ? Math.atan2(dy, dx) : p.direction < 0 ? Math.PI : 0;
    let horizontal = Math.cos(angle);
    if (Math.abs(horizontal) > .001) p.direction = Math.sign(horizontal);
    const handX = Phaser.Math.Clamp(x + p.direction * 36, 0, this.level.width);
    if (aimed && cursor && Math.hypot(cursor.x - handX, cursor.y - y) > 1) {
      angle = Math.atan2(cursor.y - y, cursor.x - handX);
      horizontal = Math.cos(angle);
    }
    const age = this.sim - toss.start;
    if (age < TOSS.wind) {
      this.talismans.charge(x + p.direction * 18, y, angle, age / TOSS.wind);
      return;
    }
    toss.released = true;
    if(!this.controls.held('left')&&!this.controls.held('right'))p.body.setVelocityX(p.body.velocity.x-horizontal*48);
    this.talismans.launch(handX, y, angle, Math.sign(horizontal) || p.direction, 10, this.sim);
    this.audio?.play('moonSealCast', { pan: this.panAt(x) });
  }

  private cursorWorldPoint() {
    const pointer = this.controls.pointer();
    if (!pointer) return;
    const bounds = this.game.canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const { width, height } = this.scale.baseSize;
    const pixel={x:(pointer.x-bounds.left)*width/bounds.width,y:(pointer.y-bounds.top)*height/bounds.height};
    const source=this.swordSaintRoom?.iai.vfx.unproject(pixel)??pixel;
    return this.cameras.main.getWorldPoint(source.x,source.y);
  }

  /** Actual muzzle position in client pixels for the PC aiming overlay. */
  aimOrigin(){
    if(this.status!=='playing'||!this.player?.hp)return;
    const cursor=this.cursorWorldPoint();if(!cursor)return;
    const p=this.player,direction=Math.sign(cursor.x-p.x)||p.direction;
    const muzzle=this.cameras.main.matrixCombined.transformPoint(Phaser.Math.Clamp(p.x+direction*36,0,this.level.width),p.y-42);
    const screen=this.swordSaintRoom?.iai.vfx.project(muzzle)??muzzle;
    const bounds=this.game.canvas.getBoundingClientRect(),size=this.scale.baseSize;
    return {x:bounds.left+screen.x*bounds.width/size.width,y:bounds.top+screen.y*bounds.height/size.height};
  }

  private hitEnemy(
    e: Actor, direction: number, realTime: number,
    { style, push, lift }: { style: ImpactMotion; push: number; lift: number },
    contact = { x: e.x, y: e.y - e.body.height * .72 },
  ) {
    if(this.swordSaintRoom&&e===this.swordSaintRoom.actor&&!this.swordSaintRoom.vulnerable)return;
    if (this.dragonRoom && e === this.dragonRoom.actor && !this.dragonRoom.vulnerable) return;
    if (this.eliseRoom && e === this.eliseRoom.actor && !this.eliseRoom.vulnerable) return;
    const damage=this.swordSaintRoom?.actor===e?SWORD_SAINT_DAMAGE[style]:1;
    e.hp=Math.max(0,e.hp-damage);
    const defeated = e.hp === 0;
    const finisher = style === 'chop';
    const heavy = defeated || finisher;
    if (this.boss?.actor === e) {
      if (this.boss.tryBloodAwakening(this.sim, this.floorY)) {
        this.clearBossHazards();
        this.beginBloodAwakening(e);
      } else if (this.boss.reactToHit(this.sim)) {
        e.body.setVelocity(direction * (defeated ? 156 : push * .62), defeated ? -172 : -lift * .58);
      }
      this.ui.bossHealth(e.hp, NEKOTAMA_HP);
      if (defeated) {
        this.clearBossHazards();
        if (this.boss.wieldsSpear) this.resultAt = this.sim + 1050;
      }
    } else if (this.dragonRoom?.actor === e) {
      if (this.dragonRoom.activate(this.sim)) this.beginDragonFight();
      this.dragonRoom.reactToHit(this.sim);
      this.ui.bossHealth(e.hp, this.dragonRoom.maxHP);
    } else if(this.swordSaintRoom?.actor===e) {
      const saint=this.swordSaintRoom;
      this.ui.bossHealth(e.hp,saint.maxHP);
      if(saint.reactToHit(this.sim)) {
        this.ui.bossAppeared(saint.title,saint.maxHP,saint.phase===3?1800:850,saint.phase,'black-thunder');
        this.audio?.play('blackThunderCharge',{pan:this.panAt(e.x),heavy:true});
      }
    } else if (this.eliseRoom?.actor === e) {
      const elise = this.eliseRoom;
      if (elise.activate(this.sim)) this.beginEliseFight();
      this.ui.bossHealth(e.hp, elise.maxHP);
      if (elise.reactToHit(this.sim)) {
        this.ui.bossAppeared(elise.title, elise.maxHP, elise.transformTime, elise.phase, elise.theme);
        this.audio?.play(elise.phase === 3 ? 'memoryGather' : 'paperGather', { pan: this.panAt(e.x), heavy: true });
      }
    } else {
      this.enterSlime(defeated ? 'dead' : 'hurt');
      e.body.setVelocity(direction * (defeated ? Math.max(238, push) : push), defeated ? -206 : -lift);
      if (defeated) {
        this.ui.cleared();
      }
    }
    if (style === 'talisman') {
      if (!this.reducedMotion) this.cameras.main.shake(heavy ? 110 : 58, heavy ? .003 : .0009, true);
    } else this.effects.impact(contact.x, contact.y, direction, heavy, style);
    this.audio?.play(this.eliseRoom?.actor === e && this.eliseRoom.phase === 3 ? 'iceRise'
      : style === 'talisman' ? 'moonSealHit' : 'hit', { pan: this.panAt(e.x), heavy });
    this.freeze(realTime, defeated ? 94 : finisher ? 82 : style === 'talisman' ? 24 : 58);
  }

  private clearBossHazards() {
    this.fish.clear();
    this.groundSpears.clear();
    this.spearThrows.clear();
    this.bloodFeathers.clear();
    this.fleshHeart.clear();
    this.chainSpear.draw();
  }

  private beginBloodAwakening(boss: Actor) {
    this.ui.bossBloodAwakened();
    this.tweens.add({ targets: this.bloodBackground, alpha: 1, duration: this.reducedMotion ? 450 : 1080, ease: 'Sine.easeInOut' });
    this.effects.bloodCharge(boss.x, boss.y);
    this.audio?.play('bloodCharge', { pan: this.panAt(boss.x), heavy: true });
  }

  enterSlime(state: SlimeState) {
    if (!this.slime) return;
    this.slime.state = state;
    this.slime.since = this.sim;
  }

  updateSlime(realTime: number) {
    const p = this.player;
    const e = this.slime;
    if (!e) return;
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
        this.effects.dust(e.x, this.floorY, e.direction, 8);
        e.spentLunge = false;
        this.enterSlime('lunge');
        break;
      case 'lunge':
        if (age > 75 && grounded) {
          this.enterSlime('recover');
          body.setVelocityX(0);
          this.effects.dust(e.x, this.floorY, e.direction, 8);
          this.audio?.play('slimeLand', { pan: this.panAt(e.x) });
          break;
        }
        if (!e.spentLunge && this.playerVulnerable &&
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

  private spawnBoss() {
    if (this.level.boss !== 'nekotama') return;
    const playerX = this.player.x;
    const side = playerX < this.level.width / 2 ? 1 : -1;
    const distance = Phaser.Math.Clamp(this.cameras.main.displayWidth * .36, 70, 408);
    const x = playerX + distance * side;
    const actor: Actor = {
      ...this.makeActor('nekotama', x, 52, 88, 1.17, 151 / 156, 6),
      hp: NEKOTAMA_HP, direction: -side,
    };
    if (this.floors.length) this.physics.add.collider(actor.zone, this.floors);
    this.boss = new Nekotama(actor, this.sim, this.cameras.main);
    this.lockRoom('nekotama-battle');
    this.bossAt = Infinity;
    this.ui.bossAppeared('네코타마', NEKOTAMA_HP, BOSS_INTRO_MS);
    this.effects.dust(x, this.floorY, -side, this.reducedMotion ? 8 : 18);
    this.effects.impact(x, this.floorY - 20, -side, true);
    this.audio?.play('wind', { pan: this.panAt(x) });
  }

  private updateBoss(realTime: number) {
    if (!this.boss || this.bossCleared) return;
    const e = this.boss.actor;
    const cue = this.boss.update(this.sim, this.player, this.playerVulnerable);
    if (cue === 'arrived' && !this.challengeMode) {
      this.ui.dialogue(NEKOTAMA_DIALOGUE);
    } else if (cue === 'wind' || cue === 'dashWind' || cue === 'fishWind' || cue === 'scratchWind' ||
      cue === 'spearVolleyWind' || cue === 'chainWind' || cue === 'bloodVolleyWind') {
      this.audio?.play('wind', { pan: this.panAt(e.x) });
    } else if (cue === 'slash') {
      this.effects.slash(e.x, e.y - 59, e.direction, 'sweep');
      this.effects.dust(e.x, this.floorY, e.direction);
      this.audio?.play('swing', { pan: this.panAt(e.x), heavy: true });
    } else if (cue === 'spearThrust') {
      this.effects.spearThrust(e.x, e.y - 65, e.direction);
      this.audio?.play('swing', { pan: this.panAt(e.x), heavy: true });
    } else if (cue === 'dash') {
      this.effects.dust(e.x, this.floorY, e.direction, this.reducedMotion ? 4 : 13);
      this.audio?.play('bossDash', { pan: this.panAt(e.x) });
      if (!this.reducedMotion) this.cameras.main.shake(104, .0025, true);
    } else if (cue === 'skid') {
      this.effects.brakeDust(e.x, this.floorY, e.direction);
      this.audio?.play('bossSkid', { pan: this.panAt(e.x) });
    } else if (cue === 'fish') {
      this.fish.launch(e.x + e.direction * 32, e.y - 83, this.boss.fishTarget());
      this.audio?.play('fishThrow', { pan: this.panAt(e.x) });
    } else if (cue === 'awaken') {
      this.ui.bossAppeared('네코타마 · 각성', NEKOTAMA_HP, BOSS_AWAKEN_MS, 2);
      this.effects.awakening(e.x, this.floorY);
      this.audio?.play('bossAwaken', { pan: this.panAt(e.x), heavy: true });
    } else if (cue === 'spearAwaken') {
      this.ui.bossAppeared('네코타마 · 적창', NEKOTAMA_HP, BOSS_SPEAR_AWAKEN_MS, 3);
      this.effects.spearAwakening(e.x, this.floorY);
      this.audio?.play('spearAwaken', { pan: this.panAt(e.x), heavy: true });
    } else if (cue === 'bloodUnfurl') {
      this.terrain.setTint(0x984653);
      this.cameras.main.setBackgroundColor('#681926');
      for (const petal of this.petals) {
        petal.image.setFillStyle(0xfa675a, .9).setStrokeStyle(1, 0x7f122b, .78);
      }
      this.effects.bloodUnfurl(e.x, e.y);
      this.audio?.play('bloodUnfurl', { pan: this.panAt(e.x), heavy: true });
    } else if (cue === 'bloodFeatherWind') {
      this.bloodFeathers.prepare(this.sim, e.x, e.y - 71, this.player.x, this.cameras.main.displayWidth);
      this.audio?.play('wind', { pan: this.panAt(e.x), strength: .90 });
    } else if (cue === 'bloodFeatherBurst') {
      this.bloodFeathers.release(this.sim);
      this.effects.featherGust(e.x, e.y - 68);
      this.audio?.play('bloodFeathers', { pan: this.panAt(e.x), heavy: true });
    } else if (cue === 'bloodHeartSummon') {
      this.fleshHeart.summon(this.sim, e.x, e.y - 235);
      this.audio?.play('bloodCharge', { pan: this.panAt(e.x), strength: .82 });
    } else if (cue === 'bloodHeartAssault') {
      this.fleshHeart.begin(this.sim);
      this.audio?.play('heartPulse', { pan: this.panAt(e.x), heavy: true });
    } else if (cue === 'scratch') {
      this.audio?.play('worldScratch', { pan: this.panAt(e.x), heavy: true });
      if (!this.reducedMotion) this.cameras.main.shake(152, .0057, true);
    } else if (cue === 'flurryMove') {
      this.boss.draw(this.sim, true, this.reducedMotion);
      this.effects.blinkTrail(e.x, this.boss.flurryDestination, e.y, e.image);
      this.audio?.play('bossDash', { pan: this.panAt(this.boss.flurryDestination) });
    } else if (cue === 'flurry') {
      this.audio?.play('clawFlurry', { pan: this.panAt(e.x) });
    } else if (cue === 'spearJump') {
      this.effects.dust(e.x, this.floorY, 0, this.reducedMotion ? 4 : 12);
      this.audio?.play('jump', { pan: this.panAt(e.x), strength: .86 });
    } else if (cue === 'spearDive') {
      this.effects.diveTrail(e.x, e.y, this.floorY);
      this.audio?.play('swing', { pan: this.panAt(e.x), strength: .72 });
    } else if (cue === 'spearSlam') {
      this.groundSpears.erupt(this.sim, e.x);
      this.effects.spearSlam(e.x, this.floorY, e.direction);
      this.audio?.play('spearSlam', { pan: this.panAt(e.x), heavy: true });
    } else if (cue === 'spearVolleyJump' || cue === 'spearVolleyLand') {
      this.effects.dust(e.x, this.floorY, -e.direction, this.reducedMotion ? 4 : 9);
      this.audio?.play(cue === 'spearVolleyJump' ? 'jump' : 'land', { pan: this.panAt(e.x), strength: .77 });
    } else if (cue === 'spearThrow') {
      this.spearThrows.launch(e, this.player, this.boss.spearThrowIndex, this.boss.airThrowOrigin());
      this.audio?.play('bossSpearThrow', { pan: this.panAt(e.x) });
    } else if (cue === 'chainCast') {
      this.audio?.play('chainCast', { pan: this.panAt(e.x) });
    } else if (cue === 'chainPin') {
      const impact = this.boss.chainImpact;
      if (!impact) return;
      this.effects.spearStick(impact.x, impact.y, impact.surface === 'wall' ? impact.direction : 0);
      this.audio?.play('spearStick', { pan: this.panAt(impact.x), strength: 1.25 });
    } else if (cue === 'chainPull') {
      this.effects.dust(e.x, this.floorY, e.direction, this.reducedMotion ? 3 : 11);
      this.audio?.play('bossDash', { pan: this.panAt(e.x), heavy: true });
    } else if (cue === 'chainBlast') {
      const impact = this.boss.chainImpact;
      if (!impact) return;
      if (this.playerVulnerable && chainBlastHits(this.player, impact)) {
        this.hurtPlayer(Math.sign(this.player.x - impact.x) || e.direction, realTime);
      }
      this.effects.chainBlast(impact.x, impact.y, CHAIN.radius, CHAIN.height, impact.surface === 'wall' ? impact.direction : 0);
      this.audio?.play('chainBlast', { pan: this.panAt(impact.x), heavy: true });
    } else if (cue === 'hit' || cue === 'flurryHit') {
      const direction = cue === 'flurryHit' ? Math.sign(this.player.x - e.x) || e.direction : e.direction;
      this.hurtPlayer(direction, realTime);
    }
  }

  private beginEliseFight() {
    const elise = this.eliseRoom!;
    this.lockRoom('elise-battle');
    this.ui.bossAppeared(elise.title, elise.maxHP, 800, elise.phase);
  }

  private updateElise(realTime: number, delta: number) {
    const elise = this.eliseRoom;
    if (!elise) return;
    const cue = elise.update(this.sim, delta, this.player);
    if (cue === 'eliseStart') this.beginEliseFight();
    if (cue === 'eliseUnfold') {
      this.audio?.play('paperUnfold', { pan: this.panAt(elise.x), heavy: true });
      if (!this.reducedMotion) this.cameras.main.shake(230, .0033);
      this.freeze(realTime, 50);
    }
    if (cue === 'elisePuppet') {
      this.audio?.play('paperEvolve', { pan: this.panAt(elise.x), heavy: true });
      if (!this.reducedMotion) this.cameras.main.shake(115, .0028);
      this.freeze(realTime, 35);
    }
    if (cue === 'eliseReady') {
      this.ui.bossHealth(elise.actor.hp, elise.maxHP);
      this.audio?.play('paperEvolve', { pan: this.panAt(elise.x), strength: .7 });
    }
    if (cue === 'eliseSeal') {
      this.audio?.play('memorySeal', { pan: this.panAt(elise.x), heavy: true });
      if (!this.reducedMotion) this.cameras.main.shake(170, .0028);
      this.freeze(realTime, 45);
    }
    if (cue === 'eliseHuman') this.audio?.play('paperEvolve', { pan: this.panAt(elise.x), strength: .65 });
    if (cue === 'eliseMemoryReady') {
      this.ui.bossHealth(elise.actor.hp, elise.maxHP);
      this.audio?.play('memorySeal', { pan: this.panAt(elise.x), strength: .4 });
    }
    const x = elise.cast.puppets[0].image.x;
    if (cue === 'humanWind') this.audio?.play('humanWind', { pan: this.panAt(x) });
    if (cue === 'humanCut') {
      const group = elise.humanKnight.impactGroup, accent = group === 0 || group === 7;
      this.audio?.play('humanCut', { pan: this.panAt(x), strength: accent ? 1 : .7, heavy: accent });
      if (!this.reducedMotion) this.cameras.main.shake(80, accent ? .0027 : .0012);
      if (accent) this.freeze(realTime, group === 7 ? 28 : 18);
    }
    if (cue === 'wind') this.audio?.play('wind', { pan: this.panAt(x), strength: .8 });
    if (cue === 'rush') this.audio?.play('knightRush', { pan: this.panAt(x), heavy: true });
    if (cue === 'return') this.audio?.play('swing', { pan: this.panAt(x), strength: .45 });
    if (cue === 'slash') {
      this.audio?.play('swing', { pan: this.panAt(x), heavy: true });
    }
    if (cue === 'cut') {
      this.audio?.play('knightCut', { pan: this.panAt(x), heavy: true });
      if (!this.reducedMotion) this.cameras.main.shake(135, .0036);
      this.freeze(realTime, 48);
    }
    if (cue === 'royalWind') this.audio?.play('wind', { pan: this.panAt(x), strength: .9 });
    if (cue === 'royalCut') {
      this.audio?.play('knightCut', { pan: this.panAt(x), heavy: true });
      if (!this.reducedMotion) this.cameras.main.shake(110, .0032);
      this.freeze(realTime, 38);
    }
    const mageX = elise.cast.puppets[1].image.x;
    if (cue === 'mageCharge') this.audio?.play('mageCharge', { pan: this.panAt(mageX) });
    if (cue === 'mageFire') this.audio?.play('mageFire', { pan: this.panAt(mageX), heavy: true });
    if (cue === 'mageBlast') {
      this.audio?.play('mageBlast', { pan: this.panAt(elise.mage.impact!.x), heavy: true });
      if (!this.reducedMotion) this.cameras.main.shake(160, .0038);
      this.freeze(realTime, 38);
    }
    if (cue === 'iceCharge') this.audio?.play('iceCharge', { pan: this.panAt(mageX) });
    if (cue === 'iceRise') {
      const impact = elise.mage.ice.impact;
      this.audio?.play('iceRise', { pan: this.panAt(impact.x), strength: impact.accent ? 1 : .55 });
      if (impact.accent && !this.reducedMotion) this.cameras.main.shake(85, impact.bookend ? .0028 : .0014);
      if (impact.bookend) this.freeze(realTime, 22);
    }
    const saintX = elise.cast.puppets[2].image.x;
    if (cue === 'saintPray') this.audio?.play('saintPrayer', { pan: this.panAt(saintX) });
    if (cue === 'saintLock') this.audio?.play('saintLock', { pan: this.panAt(elise.saint.impactX) });
    if (cue === 'saintFall') this.audio?.play('saintBeam', { pan: this.panAt(elise.saint.impactX), heavy: true });
    if (cue === 'saintImpact') {
      this.audio?.play('saintImpact', { pan: this.panAt(elise.saint.impactX), heavy: true });
      if (!this.reducedMotion) this.cameras.main.shake(170, .004);
      this.freeze(realTime, 48);
    }
    if (this.playerVulnerable && elise.phase === 3 && elise.humanKnight.hits(this.sim, this.player.body)) {
      this.hurtPlayer(elise.humanKnight.direction, realTime);
    } else if (this.playerVulnerable && elise.knight.hits(this.sim, this.player.body)) {
      this.hurtPlayer(elise.knight.direction, realTime);
    } else if (this.playerVulnerable && elise.mage.hits(this.sim, this.player.body)) {
      this.hurtPlayer(Math.sign(this.player.x - elise.mage.impact!.x) || 1, realTime);
    } else if (this.playerVulnerable && elise.saint.hits(this.sim, this.player.body)) {
      this.hurtPlayer(Math.sign(this.player.x - elise.saint.impactX) || 1, realTime);
    }
    if (!this.bossCleared && elise.defeatFinished(this.sim)) {
      this.bossCleared = true; this.unlockRoom('elise-battle');
      this.completeBossFight();
    }
  }

  private beginDragonFight() {
    this.lockRoom('dragon-battle');
    this.ui.bossAppeared('용소녀', DRAGON_HP, 900);
    if (this.dragonRoom!.actor.hp < DRAGON_HP) this.ui.bossHealth(this.dragonRoom!.actor.hp, DRAGON_HP);
  }

  private updateDragon(realTime: number) {
    const dragon = this.dragonRoom;
    if (!dragon || this.bossCleared) return;
    const cue = dragon.update(this.sim, this.player, this.playerVulnerable);
    if (cue === 'start') this.beginDragonFight();
    if (cue === 'inkCharge') {
      this.ui.bossAppeared(dragon.title, dragon.maxHP, INK_DRAGON.rise, 2, 'ink-dragon');
      this.audio?.play('dragonInkCharge', { pan: this.panAt(dragon.actor.x), heavy: true });
    }
    if (cue === 'inkBurst') {
      this.audio?.play('dragonInkBurst', { pan: this.panAt(dragon.actor.x), heavy: true });
      this.effects.dust(dragon.actor.x, dragon.actor.y, 0, this.reducedMotion ? 6 : 23);
      if (!this.reducedMotion) {
        this.cameras.main.shake(290, .0045);
        this.cameras.main.flash(100, 239, 234, 217);
      }
      this.freeze(realTime, 58);
    }
    if (cue === 'wind') this.audio?.play('dragonInhale', { pan: this.panAt(dragon.actor.x) });
    if (cue === 'knifeWind') this.audio?.play('blackKnifeWind', { pan: this.panAt(dragon.actor.x) });
    if (cue === 'knifeFire') {
      this.audio?.play('blackKnifeThrow', { pan: this.panAt(dragon.actor.x), heavy: true });
      this.effects.dust(dragon.actor.x, dragon.actor.y, -dragon.actor.direction, this.reducedMotion ? 3 : 7);
    }
    if (cue === 'knifeImpact') {
      this.audio?.play('blackKnifeBlast', { pan: this.panAt(dragon.knifeImpact?.x ?? dragon.actor.x), heavy: true });
      if (!this.reducedMotion) this.cameras.main.shake(155, .0034);
      this.freeze(realTime, 34);
    }
    if (cue === 'mukhwaWind') this.audio?.play('mukhwaGather', { pan: this.panAt(dragon.actor.x), heavy: true });
    if (cue === 'mukhwaRush') {
      this.audio?.play('mukhwaRush', { pan: this.panAt(this.player.x), heavy: true });
      if (!this.reducedMotion) this.cameras.main.shake(260, .0038);
      this.freeze(realTime, 42);
    }
    if (cue === 'fire') {
      this.audio?.play('dragonBreath', { pan: this.panAt(dragon.actor.x), heavy: true });
      if (!this.reducedMotion) this.cameras.main.shake(120, .0016);
      this.effects.dust(dragon.actor.x, dragon.actor.y, -dragon.actor.direction, this.reducedMotion ? 3 : 9);
    }
    if (cue === 'tailWind') this.audio?.play('wind', { pan: this.panAt(dragon.actor.x), strength: .85 });
    if (cue === 'tailLaunch') {
      this.audio?.play('dragonTailLaunch', { pan: this.panAt(dragon.actor.x), heavy: true });
      this.effects.dust(dragon.actor.x, dragon.actor.y, -dragon.actor.direction, this.reducedMotion ? 4 : 13);
    }
    if (cue === 'tailLand') {
      this.audio?.play('dragonTailLand', { pan: this.panAt(dragon.actor.x), heavy: true });
      this.effects.playerLanding(dragon.actor.x, dragon.actor.y, .95);
      this.effects.brakeDust(dragon.actor.x, dragon.actor.y, dragon.actor.direction);
      if (!this.reducedMotion) this.cameras.main.shake(135, .0024);
      this.freeze(realTime, 36);
    }
    if (this.playerVulnerable && dragon.hits(this.player, this.sim)) {
      this.hurtPlayer(dragon.hitDirection(this.player), realTime);
    }
    if (dragon.defeatFinished(this.sim)) {
      this.bossCleared = true;
      this.unlockRoom('dragon-battle');
      this.completeBossFight();
    }
  }

  private beginSwordSaintFight() {
    const saint=this.swordSaintRoom!;
    this.lockRoom('sword-saint-battle');
    this.ui.bossAppeared(saint.title,saint.maxHP,800,saint.phase,'black-thunder');
  }

  private updateSwordSaint(realTime:number,delta:number) {
    const saint=this.swordSaintRoom;
    if(!saint||this.bossCleared)return;
    if(!saint.active&&Math.abs(this.player.x-saint.actor.x)<900&&saint.activate(this.sim))this.beginSwordSaintFight();
    const result=saint.update(this.sim,delta,this.player,this.playerVulnerable);
    for(const cue of result.cues) {
      if('power' in cue){
        const sound=cue.kind==='bladeWind'||cue.kind==='bladeLink'?'swordBladeWind':cue.kind==='bladeLeap'?'swordBladeLeap':cue.kind==='bladeLand'?'swordBladeLand':cue.kind==='bladeRise'?'swordBladeRise':'swordBladeCut';
        this.audio?.play(sound,{pan:this.panAt(cue.x),strength:cue.power,heavy:cue.power>=1});
        if(cue.kind==='bladeCut'||cue.kind==='bladeRise'||cue.kind==='bladeLand'){
          const heavy=cue.kind==='bladeLand',finish=cue.power>=1;
          if(!this.reducedMotion)this.cameras.main.shake(heavy?125:finish?90:65,heavy?.0027:finish?.0017:.0011,true);
          this.freeze(realTime,this.reducedMotion?8:heavy?26:finish?20:12);
        }
        continue;
      }
      if(cue.kind==='rushWind'||cue.kind==='rushLaunch'||cue.kind==='rushBrake'){
        this.audio?.play(cue.kind==='rushWind'?'swordRushWind':cue.kind==='rushLaunch'?'swordRushCut':'swordRushBrake',
          {pan:this.panAt(cue.x),heavy:cue.kind==='rushLaunch'});
        if(cue.kind==='rushLaunch'&&!this.reducedMotion)this.cameras.main.shake(85,.0018,true);
        continue;
      }
      if(cue.kind==='iaiCharge'||cue.kind==='iaiLock'||cue.kind==='iaiCut'||cue.kind==='iaiClose'){
        this.audio?.play(cue.kind==='iaiCharge'?'iaiFocus':cue.kind==='iaiLock'?'iaiLock':cue.kind==='iaiCut'?'iaiCut':'iaiClose',
          {pan:this.panAt(cue.x),heavy:cue.kind==='iaiCut'});
        if(cue.kind==='iaiCut'){
          if(!this.reducedMotion)this.cameras.main.shake(170,.0042,true);
          this.freeze(realTime,this.reducedMotion?20:44);
        }
        continue;
      }
      this.audio?.play(cue.kind==='lock'?'blackThunderLock':'blackThunderStrike',
        {pan:this.panAt(cue.x),heavy:cue.kind==='strike',strength:cue.index===4?1:.85});
      if(cue.kind==='strike'&&!this.reducedMotion) {
        this.cameras.main.shake(cue.index===4?180:125,cue.index===4?.0058:.0037,true);
        if(cue.index===4)this.cameras.main.flash(42,195,184,219);
      }
    }
    if(result.hit)this.hurtPlayer(result.hitDirection??(Math.sign(this.player.x-saint.actor.x)||1),realTime);
    if(saint.defeatFinished(this.sim)) {
      this.bossCleared=true;saint.cancel();this.unlockRoom('sword-saint-battle');this.completeBossFight();
    }
  }

  hurtPlayer(direction: number, realTime: number) {
    const p = this.player;
    if (p.dodge) this.endDodge();
    p.hp--;
    p.hurtAt = this.sim;
    p.invulnerableUntil = this.sim + 1040;
    p.attack = null;
    p.toss = null;
    p.tossUntil = -Infinity;
    p.comboUntil = -Infinity;
    p.groundAt = -Infinity;
    p.airJumpAt = -Infinity;
    p.body.setVelocity(direction * (p.hp ? 288 : 195), p.hp ? -260 : -210);
    this.ui.health(p.hp, FOX_HP);
    this.effects.impact(p.x, p.y - 42, direction, p.hp === 0);
    this.audio?.play('hurt', { pan: this.panAt(p.x), heavy: p.hp === 0 });
    this.freeze(realTime, p.hp ? 68 : 104);
    if (p.hp === 0) {
      this.talismans.clear();
      this.eliseRoom?.cancel(this.sim);
      this.swordSaintRoom?.cancel();
      this.clearBossHazards();
      this.status = 'dying';
      this.resultAt = this.sim + 690;
    }
  }

  private completeBossFight() {
    this.ui.bossCleared();
    this.audio?.play('clear');
    if (!this.challengeMode) return;
    this.status = 'won';
    this.resultAt = Infinity;
    this.clearBossHazards();
    this.talismans.clear();
    if (this.player.dodge) this.endDodge();
    this.player.attack = this.player.toss = null;
    this.player.body.stop();
    this.physics.world.pause();
    this.ui.result(true, this.player.direction);
  }

  freeze(realTime: number, duration: number) {
    this.stopUntil = Math.max(this.stopUntil, realTime + duration);
    this.isStopped = true;
    this.physics.world.pause();
  }

  updateRound() {
    if (this.status === 'playing' && this.sim >= this.bossAt) this.spawnBoss();
    if (this.status === 'dying') {
      if (this.player.body.blocked.down) this.player.body.setVelocityX(0);
      if (this.slime?.body.blocked.down) this.slime.body.setVelocityX(0);
      this.boss?.actor.body.setVelocityX(0);
    }
    if (this.sim < this.resultAt) return;

    this.resultAt = Infinity;
    if (this.player.hp > 0 && this.level.boss && this.boss?.wieldsSpear && this.boss.actor.hp === 0) {
      this.bossCleared = true;
      this.clearBossHazards();
      this.boss.actor.body.setVelocityX(0);
      this.unlockRoom('nekotama-battle');
      this.completeBossFight();
      // Exploration resumes in legacy world mode; challenges show their result.
      return;
    }
    this.status = this.player.hp ? 'won' : 'lost';
    if (this.player.dodge) this.endDodge();
    this.player.body.setVelocityX(0);
    this.slime?.body.setVelocityX(0);
    this.boss?.actor.body.setVelocityX(0);
    if (this.status === 'won') {
      this.player.attack = null;
      this.player.toss = null;
      this.audio?.play('clear');
    } else {
      this.audio?.stopLoop('music');
      this.audio?.play('death', { pan: this.panAt(this.player.x) });
    }
    this.ui.result(this.status === 'won', this.player.direction);
  }

  drawAmbience() {
    if (this.level.camera === 'room') {
      const camera = this.cameras.main;
      const width = this.scale.width, height = this.scale.height;
      camera.setViewport(0, 0, width, height).setZoom(width / this.level.width, height / this.level.height);
      camera.centerOn(this.level.width / 2, this.level.height / 2);
      this.snapCamera = false;
      return;
    }
    if (!this.level.ground) {
      const camera = this.cameras.main;
      camera.setZoom(Math.max(camera.width / this.level.width, camera.height / this.level.height));
      if (this.level.scrollAxis === 'x') {
        const focus = camera.clampX(this.player.x - camera.width / 2);
        camera.scrollX = camera.clampX(Phaser.Math.Linear(camera.scrollX, focus, this.snapCamera ? 1 : .16));
        camera.scrollY = (this.level.height - camera.height) / 2;
        this.background.y = (this.level.height - this.background.displayHeight) / 2;
      } else {
        const top = Phaser.Math.Clamp(this.player.y - camera.displayHeight * .65, 0, Math.max(0, this.level.height - camera.displayHeight));
        const previous = camera.scrollY + (camera.height - camera.displayHeight) / 2;
        const next = Phaser.Math.Linear(previous, top, this.snapCamera ? 1 : .16);
        camera.centerOn(this.level.width / 2, next + camera.displayHeight / 2);
        this.background.y = next / Math.max(1, this.level.height - camera.displayHeight) * (this.level.height - this.background.displayHeight);
      }
      this.snapCamera = false;
      return;
    }
    const seconds = this.ambience / 1000;
    const camera = this.cameras.main;
    // Camera framing retains actor scale; level bounds always come from the map grid.
    const reveal = this.bloodBackground.alpha;
    // Cover the short room axis; the remaining extent scrolls with the player.
    const normalZoom = Math.max(camera.width / this.level.width, camera.height / this.level.height);
    const wideZoom = Math.max(camera.width / (GAME_VIEW.width + BLOOD_VIEW.side * 2),
      camera.height / (GAME_VIEW.height + BLOOD_VIEW.sky), camera.height / (this.level.height + BLOOD_VIEW.sky));
    const sky = BLOOD_VIEW.sky * reveal;
    camera.setBounds(0, -sky, this.level.width, this.level.height + sky);
    const zoom = Phaser.Math.Linear(normalZoom, wideZoom, reveal);
    if (zoom !== camera.zoom) camera.setZoom(zoom);
    const focusX = Phaser.Math.Linear(this.player.x, this.boss?.actor.x ?? this.player.x, reveal * .36);
    const focus = camera.clampX((this.level.scrollAxis === 'y' ? this.level.width / 2 : focusX) - camera.width / 2);
    camera.scrollX = camera.clampX(Phaser.Math.Linear(camera.scrollX, focus, this.snapCamera ? 1 : .16));
    const desiredTop = Phaser.Math.Clamp(this.player.y - camera.displayHeight * (this.level.scrollAxis === 'y' ? .65 : .35),
      -sky, Math.max(-sky, this.level.height - camera.displayHeight));
    const previousTop = camera.scrollY + (camera.height - camera.displayHeight) / 2;
    const visibleTop = this.level.scrollAxis === 'y'
      ? Phaser.Math.Linear(previousTop, desiredTop, this.snapCamera ? 1 : .16) : desiredTop;
    camera.scrollY = visibleTop + (camera.displayHeight - camera.height) / 2;
    const visibleLeft = camera.scrollX + (camera.width - camera.displayWidth) / 2;
    const backdropCenter = visibleLeft + camera.displayWidth / 2 - (this.player.x / this.level.width - .5) * 28;
    this.background.x = backdropCenter - this.background.displayWidth / 2;
    this.bloodBackground.x = backdropCenter - this.bloodBackground.displayWidth / 2;
    this.background.y = visibleTop - 5;
    this.background.setDisplaySize(camera.displayWidth + 48, camera.displayHeight + 10);
    this.bloodBackground.y = visibleTop - 5;
    this.bloodBackground.setDisplaySize(camera.displayWidth + 48 + BLOOD_VIEW.side * 2, camera.displayHeight + 10);
    this.snapCamera = false;
    for (const petal of this.petals) {
      const drift = petal.x + seconds * petal.speed;
      petal.image.x = drift % (this.level.width + 58) - 29;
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
    if (!p.toss || p.toss.released || this.status !== 'playing') this.talismans.charge();
    this.dragonRoom?.draw(now, this.reducedMotion, this.status === 'playing');
    this.eliseRoom?.draw(now, this.reducedMotion);
    this.swordSaintRoom?.draw(now);
    if(this.swordSaintRoom)this.drawShadow(this.swordSaintRoom.actor);
    if (this.dragonRoom) this.drawShadow(this.dragonRoom.actor);
    const pVy = p.body.velocity.y;
    const hurtAge = now - p.hurtAt;
    let frame = FOX.idle;
    let sheet = 'fox';
    let attackStretch = 0;
    let dodgeStretch = 0;
    if (p.hp === 0) {
      frame = hurtAge < 240 ? FOX.hurt : hurtAge < 410 ? FOX.kneel : FOX.dead;
    } else if (hurtAge < 175) {
      frame = FOX.hurt;
    } else if (p.dodge) {
      const progress = (now - p.dodge.start) / DODGE.duration;
      frame = progress < .62 ? FOX.runA : FOX.runB;
      if (!this.reducedMotion) dodgeStretch = .3 * (1 - progress);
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
      sheet = MOON_CAST_TEXTURE;
      frame = elapsed < TOSS.wind ? 0 : elapsed < TOSS.wind + 58 ? 1 : 2;
      attackStretch = elapsed < TOSS.wind ? -.04 * elapsed / TOSS.wind
        : Math.max(0, 1 - (elapsed - TOSS.wind) / 75) * .1;
    } else if (!p.body.blocked.down && Math.abs(pVy) > 24) {
      frame = pVy < 0 ? FOX.rise : FOX.fall;
    } else if (p.stride && this.status === 'playing') {
      frame = Math.floor(p.stride / STRIDE_MS) % 2 ? FOX.runA : FOX.runB;
    } else if (now % 3100 > 2940) {
      frame = FOX.blink;
    }

    const landingAge = Math.min(155, now - p.landedAt);
    const landing = this.reducedMotion ? 0 :
      Math.max(0, 1 - landingAge / 155) ** 2 * Math.cos(landingAge * Math.PI / 86);
    const breathing = sheet === 'fox' && frame === FOX.idle ? Math.sin(now / 230) * .013 : 0;
    const rebound = this.reducedMotion ? 0 : Math.max(0, 1 - (now - p.jumpedAt) / 112) ** 2;
    const running = p.stride > 0 && !p.attack && !p.toss && !p.dodge && hurtAge >= 175 && p.hp > 0;
    const strideWave = running && !this.reducedMotion ? Math.sin(p.stride / STRIDE_MS * Math.PI) : 0;
    const hop = Math.abs(strideWave) * 4.2;
    const runStretch = Math.abs(strideWave) * .042;
    const upright = p.hp > 0 && hurtAge >= 175 && !p.dodge && !p.attack && !p.toss;
    const jumpStretch = upright && !p.grounded && !this.reducedMotion ? Math.min(.09, Math.abs(pVy) / 10500) : 0;
    if (p.image.texture.key !== sheet) p.image.setTexture(sheet, frame);
    else p.image.setFrame(frame);
    p.image.setPosition(p.x, p.y - hop).setFlipX(p.direction < 0)
      .setRotation(this.reducedMotion ? 0 : running ? p.direction * (.047 + strideWave * .022) : 0)
      .setScale(p.scale * (1 + landing * .19 - breathing - attackStretch * .55 - rebound * .14 + dodgeStretch - runStretch - jumpStretch),
        p.scale * (1 - landing * .23 + breathing + attackStretch + rebound * .21 - dodgeStretch * .68 + runStretch + jumpStretch));
    p.image.setAlpha(p.hp > 0 && hurtAge > 136 && now < p.invulnerableUntil && Math.floor(hurtAge / 70) % 2 ? .43 : 1);
    this.drawShadow(p);
    this.drawSlime();
    if(running&&!this.reducedMotion&&Math.abs(p.body.velocity.x)>RUN_SPEED*.85&&now>=this.nextRunEchoAt&&!this.isStopped){
      this.effects.afterimage(p.x,p.y-hop,p.image,-Math.sign(p.body.velocity.x)*12,0,.14,100);
      this.nextRunEchoAt=now+95;
    }
    if (p.dodge && !this.reducedMotion) {
      this.effects.playerDashWake(this.telegraph, p.x, p.y - 42, p.dodge.x, p.dodge.y,
        (now - p.dodge.start) / DODGE.duration);
      if (now >= p.dodge.nextEchoAt && !this.isStopped) {
        this.effects.afterimage(p.x, p.y, p.image, -p.dodge.x * 28, -p.dodge.y * 28, .36, 108);
        p.dodge.nextEchoAt = now + 22;
      }
    }
    if (this.boss) {
      const wingPose = this.boss.wingsVisual(now);
      this.wings.setVisible(Boolean(wingPose));
      if (wingPose) {
        const { x, y, direction } = this.boss.actor;
        this.wings.setPosition(x - direction * (wingPose.backOffset ?? 9), y - 70).setAlpha(wingPose.alpha)
          .setFrame(this.reducedMotion && !wingPose.attack ? 1 : wingPose.frame)
          .setScale(this.reducedMotion ? 1.14 : wingPose.spread * 1.14, this.reducedMotion ? 1.05 : (wingPose.height ?? 1) * 1.05);
      }
      if (this.pinnedEnemyPose !== this.boss.actor) {
        this.boss.draw(now, this.status === 'playing', this.reducedMotion);
      }
      this.drawShadow(this.boss.actor);
      if (this.status === 'playing') {
        this.drawBossMovement(this.boss, now);
        const scratch = this.boss.scratchVisual(now);
        if (scratch) drawWorldScratch(this.telegraph, scratch, this.reducedMotion);
        const flurry = this.boss.flurryVisual(now);
        if (flurry) drawClawFlurry(this.telegraph, flurry, this.reducedMotion);
        const spearCharge = this.boss.spearWarning(now);
        if (spearCharge !== undefined) {
          this.groundSpears.drawWarning(this.telegraph, this.reducedMotion ? .74 : spearCharge);
        }
      }
    }
  }

  private drawBossMovement(boss: Nekotama, now: number) {
    const { x, y, direction, image } = boss.actor;
    const leaveEcho = !this.reducedMotion && !this.isStopped && now >= this.nextDashEchoAt;
    if ((boss.spearRushing || boss.chainRushing) && leaveEcho) {
      this.effects.afterimage(x, y, image, -direction * 18, 0, boss.chainRushing ? .34 : .28, 125, 0xb64959);
      this.nextDashEchoAt = now + (boss.chainRushing ? 32 : 43);
    }
    const visual = boss.dashVisual(now);
    if (!visual) return;
    const { phase, distance, progress } = visual;
    const layer = this.telegraph;
    if (phase === 'dashWind') this.effects.dashWarning(layer, x, y, direction, distance, progress);
    if (phase === 'dash') {
      this.effects.dashWake(layer, x, y, direction, progress);
      if (leaveEcho) {
        this.effects.afterimage(x, y, image, -direction * 24, 0, .25, 156);
        this.nextDashEchoAt = now + 52;
      }
    }
    if (phase === 'skid') this.effects.dashSkid(layer, x, y, direction, distance, progress);
  }

  drawSlime() {
    const e = this.slime;
    if (!e) { this.telegraph.clear(); return; }
    const age = this.sim - e.since;
    if (this.pinnedEnemyPose === e) {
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
    const surface = this.swordSaintRoom?.platforms.surfaceY(actor.x,actor.y)
      ?? this.dragonRoom?.surfaceY(actor.x, actor.y, this.floorY) ?? this.floorY;
    const airtime = Math.max(0, surface - actor.y);
    actor.shadow.y = surface + 1;
    actor.shadow.x = actor.x;
    actor.shadow.setScale(1 - Math.min(.64, airtime / 244), 1 - Math.min(.5, airtime / 250));
    actor.shadow.setAlpha(actor.image.alpha * (1 - Math.min(.78, airtime / 210)));
  }

  drawTelegraph(age: number) {
    const g = this.telegraph.clear();
    const e = this.slime;
    if (!e?.hp || this.status !== 'playing') return;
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
