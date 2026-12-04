import Phaser from 'phaser';
import type { Actor } from './Arena';
import { FEATHER_ATTACK } from './BloodFeathers';
import { aimChainShot, CHAIN } from './ChainSpear';
import type { ChainShot, ChainView } from './ChainSpear';
import { FLURRY } from './ClawFlurry';
import type { FlurryView } from './ClawFlurry';
import { HEART, HEART_ASSAULT_MS } from './FleshHeart';
import { SPEAR_ATTACK } from './GroundSpears';
import { planWorldScratch, SCRATCH_FINISH_MS, SCRATCH_FOLLOWUP_MS, SCRATCH_WIND_MS, scratchHits } from './WorldScratch';
import type { ScratchField, ScratchView } from './WorldScratch';

export const NEKOTAMA_HP = 8;
export const BOSS_INTRO_MS = 1260;
export const BOSS_AWAKEN_MS = 1340;
export const BOSS_SPEAR_AWAKEN_MS = 1640;
export const BLOOD_WINGS_TEXTURE = 'nekotama-blood-wings';
export const BLOOD_VOLLEY_TEXTURE = 'nekotama-blood-volley';
export const NEKOTAMA_DASH_TEXTURE = 'nekotama-dash';
export const NEKOTAMA_AWAKENED_TEXTURE = 'nekotama-awakened';
export const NEKOTAMA_AWAKENED_DASH_TEXTURE = 'nekotama-awakened-dash';
export const NEKOTAMA_SCRATCH_TEXTURE = 'nekotama-world-scratch';
export const NEKOTAMA_SPEAR_FORM_TEXTURE = 'nekotama-spear-form';

const FRAME = {
  idle: 0, blink: 1, runA: 2, runB: 3, rise: 4, fall: 5, wind: 6, slash: 7, recover: 8,
  hurt: 9, kneel: 10, dead: 11,
};
const AIR_FRAME = { wind: 0, release: 1, recover: 2 };
const DASH_FRAME = { wind: 0, coil: 1, launch: 2, sprint: 3, brake: 4, settle: 5 };
const SCRATCH_FRAME = { wind: 0, raised: 1, rake: 2, settle: 3 };
const WIND_MS = 390;
const STRIKE_MS = 170;
const ATTACK_DISTANCE = 184;
const CLAW_REACH = 104;
const SPEAR_REACH = 147;
const SPEAR_RUSH_SPEED = 1040;
const SPEAR_VOLLEY = { wind: 245, airtime: 650, first: 135, interval: 151, count: 3, retreat: 138, lift: 146 };
const DASH_COMBO_COUNT = 3;
const DASH_RANGE = 425;
const DASH_MIN_ROOM = 112;
const DASH_WIND_MS = 470;
const DASH_SPEED = 1250;
const DASH_MS = 320;
const DASH_HIT_REACH = 56;
const SKID_SPEED = 560;
const SKID_MS = 700;
const DASH_SETTLE_MS = 110;
const FISH_RANGE = 640;
const FISH_WIND_MS = 510;
const FISH_INTERVAL = 185;
const FISH_COUNT = 3;
const SCRATCH_COUNT = 5;
const FALLEN_POSE_MS = 410;
const FALLEN_WAIT_MS = 2000;
const SPEAR_FORM_WAIT_MS = 780;
const BLOOD_AWAKEN = { charge: 690, lift: 1010, altitude: 307 };
const AIR_VOLLEY = { wind: 350, first: 68, duration: 655, release: 64, recoil: 126 };
const FEATHER_DOWNSTROKE = 185;
const WING_BEAT = [0, 1, 2, 1];

export type BossPhase = 1 | 2 | 3;
type DashPhase = 'dashWind' | 'dash' | 'skid';
type State = 'entering' | 'awakening' | 'chase' | 'wind' | 'strike' | DashPhase | 'fishWind' | 'fishThrow' |
  'scratchWind' | 'scratch' | 'flurryMove' | 'flurryWind' | 'flurry' |
  'spearJump' | 'spearDive' | 'spearBurst' | 'spearVolleyWind' | 'spearVolley' |
  ChainView['phase'] | 'chainBurst' | 'bloodAwakening' | 'bloodLift' | 'bloodFlight' | 'bloodVolleyWind' | 'bloodVolley' |
  'bloodFeatherWind' | 'bloodFeatherBurst' | 'bloodHeartSummon' | 'bloodHeartAssault' |
  'recover' | 'dashRecover' | 'hurt' | 'dead';

export class Nekotama {
  private state: State = 'entering';
  private phase: BossPhase = 1;
  private spentStrike = false;
  private nextAttack: 'dash' | 'fish' | 'claw' | 'scratch' | 'flurry' | 'spears' | 'spearVolley' | 'chain' = 'dash';
  private dashesRemaining = 0;
  private lastDashX = 0;
  private skidStart = 0;
  private fishAim = 0;
  private fishThrown = 0;
  private scratchField?: ScratchField;
  private scratchesRemaining = 0;
  private lastScratchAge = 0;
  private flurryStartX = 0;
  private flurryEndX = 0;
  private flurryCenterX = 0;
  private spearFloor = 0;
  private volleyStartX = 0;
  private volleyRetreat = 0;
  private spearsThrown = 0;
  private chainStart = 0;
  private chainBackstep = 0;
  private chainShot?: ChainShot;
  private chainFlightMs = 0;
  private chainRushMs = 0;
  private bloodWinged = false;
  private bloodStartY = 0;
  private airFrom = { x: 0, y: 0 };
  private airTo = { x: 0, y: 0 };
  private airTime = 0;
  private airAimAt = 0;
  private airShotAt = -Infinity;
  private airShotDirection = 1;
  private nextAirAttack: 'spears' | 'feathers' | 'heart' = 'spears';

  constructor(readonly actor: Actor, private since: number, private readonly camera: Phaser.Cameras.Scene2D.Camera) {
    actor.body.setMaxVelocity(DASH_SPEED, actor.body.maxVelocity.y);
  }

  get entering() {
    return this.state === 'entering' || this.state === 'awakening' ||
      this.state === 'bloodAwakening' || this.state === 'bloodLift';
  }

  get awakened() {
    return this.phase === 2;
  }

  get wieldsSpear() {
    return this.phase === 3;
  }

  get spearRushing() {
    return this.wieldsSpear && this.state === 'chase' && Math.abs(this.actor.body.velocity.x) === SPEAR_RUSH_SPEED;
  }

  get chainRushing() {
    return this.state === 'chainRush';
  }

  get chainImpact() {
    return this.chainShot;
  }

  get flurryDestination() {
    return this.flurryEndX;
  }

  get spearThrowIndex() {
    return this.spearsThrown - 1;
  }

  airThrowOrigin() {
    if (this.state !== 'bloodVolley') return;
    const { x, y, direction } = this.actor;
    return { x: x + direction * 38, y: y - 25 };
  }

  private enter(state: State, now: number) {
    this.state = state;
    this.since = now;
  }

  private place(x: number, feet: number) {
    const { body } = this.actor;
    body.reset(x, feet - body.halfHeight);
    this.actor.x = body.center.x;
    this.actor.y = body.bottom;
  }

  tryBloodAwakening(now: number, floor: number) {
    const { hp, y, body } = this.actor;
    if (!this.wieldsSpear || this.bloodWinged || hp <= 0 || hp > NEKOTAMA_HP / 2) return false;
    this.bloodWinged = true;
    this.bloodStartY = y;
    this.spearFloor = floor;
    this.chainShot = undefined;
    body.setVelocity(0, 0).setAllowGravity(false);
    this.enter('bloodAwakening', now);
    return true;
  }

  reactToHit(now: number) {
    const chaining = this.state === 'dashWind' || this.state === 'dash' || this.state === 'skid' ||
      (this.state === 'dashRecover' && this.dashesRemaining > 0) ||
      this.state === 'scratchWind' || this.state === 'scratch' ||
      this.state === 'spearVolleyWind' || this.state === 'spearVolley' ||
      this.state === 'chainWind' || this.state === 'chainFlight' || this.state === 'chainLatch' || this.chainRushing;
    if ((chaining || this.bloodWinged) && this.actor.hp > 0) return false;

    if (this.bloodWinged) this.actor.body.setAllowGravity(true);
    this.dashesRemaining = 0;
    this.scratchesRemaining = 0;
    this.scratchField = undefined;
    this.chainShot = undefined;
    this.enter(this.actor.hp ? 'hurt' : 'dead', now);
    return true;
  }

  private roomAhead(direction: number) {
    const { body } = this.actor;
    const { bounds } = body.world;
    return direction > 0 ? bounds.right - body.right : body.left - bounds.left;
  }

  private prepareDash(now: number, direction: number) {
    this.actor.direction = direction;
    this.actor.body.setVelocityX(0);
    this.enter('dashWind', now);
    return 'dashWind' as const;
  }

  private get scratchWindMs() {
    return this.scratchesRemaining === SCRATCH_COUNT - 1 ? SCRATCH_WIND_MS : SCRATCH_FOLLOWUP_MS;
  }

  private prepareScratch(now: number, targetX: number, direction: number) {
    const boss = this.actor;
    boss.direction = direction;
    boss.body.setVelocityX(0);
    this.scratchField = planWorldScratch(this.camera, boss.y, targetX, direction);
    this.enter('scratchWind', now);
    return 'scratchWind' as const;
  }

  private prepareFlurry(now: number, targetX: number) {
    const boss = this.actor;
    const { body } = boss;
    const { bounds } = body.world;
    const left = bounds.left + body.halfWidth;
    const right = bounds.right - body.halfWidth;
    const near = targetX - boss.direction * FLURRY.gap;
    const destination = near >= left && near <= right ? near : targetX + boss.direction * FLURRY.gap;
    this.flurryStartX = boss.x;
    this.flurryEndX = Phaser.Math.Clamp(destination, left, right);
    this.flurryCenterX = targetX;
    boss.direction = Math.sign(this.flurryEndX - boss.x) || boss.direction;
    body.setVelocityX(0);
    this.nextAttack = 'dash';
    this.enter('flurryMove', now);
    return 'flurryMove' as const;
  }

  private prepareBloodFlight(now: number, playerX: number) {
    const { x, y, body, direction } = this.actor;
    const { left, right } = body.world.bounds;
    const reach = Phaser.Math.Clamp(this.camera.displayWidth * .26, 143, 380);
    const side = Math.sign(playerX - x) || direction;
    const minX = left + body.halfWidth + 30;
    const maxX = right - body.halfWidth - 30;
    const across = Phaser.Math.Clamp(playerX + side * reach, minX, maxX);
    let destination = Math.abs(across - playerX) >= reach * .55 ? across :
      Phaser.Math.Clamp(playerX - side * reach, minX, maxX);
    if (this.nextAirAttack === 'heart') destination = Phaser.Math.Clamp(this.camera.midPoint.x, minX, maxX);
    this.airFrom = { x, y };
    const altitude = this.nextAirAttack === 'heart' ? 351 :
      this.nextAirAttack === 'feathers' ? 428 : y < this.spearFloor - 328 ? 276 : 358;
    this.airTo = { x: destination, y: this.spearFloor - altitude };
    this.airTime = Phaser.Math.Clamp(600 + Math.abs(destination - x) * .57, 720, 1290);
    this.enter('bloodFlight', now);
  }

  private airRecoil(now: number) {
    const age = now - this.airShotAt;
    return age < AIR_VOLLEY.recoil ? Math.sin(Math.PI * age / AIR_VOLLEY.recoil) : 0;
  }

  private holdInAir(now: number) {
    const recoil = this.airRecoil(now);
    this.place(this.airTo.x - this.airShotDirection * 17 * recoil,
      this.airTo.y - 7 * Math.sin((now - this.airAimAt) / 140) - 12 * recoil);
  }

  private airThrowFrame(now: number) {
    const age = now - this.airShotAt;
    if (age < AIR_VOLLEY.release) return AIR_FRAME.release;
    if (age < AIR_VOLLEY.recoil || this.spearsThrown === SPEAR_VOLLEY.count) return AIR_FRAME.recover;
    return AIR_FRAME.wind;
  }

  wingsVisual(now: number) {
    if (!this.bloodWinged || this.state === 'bloodAwakening' || this.state === 'dead') return;
    if (this.state === 'bloodLift') {
      const age = now - this.since;
      const open = Phaser.Math.Clamp(age / 255, 0, 1);
      return { frame: age < 107 ? 0 : 1, spread: .38 + .68 * Phaser.Math.Easing.Cubic.Out(open), alpha: Math.min(1, age / 140) };
    }
    if (this.state === 'bloodVolleyWind' || this.state === 'bloodVolley') {
      return { frame: 1, spread: 1, alpha: 1, backOffset: 0 };
    }
    if (this.state === 'bloodHeartSummon' || this.state === 'bloodHeartAssault') {
      return { frame: 1, spread: 1.08, alpha: 1, backOffset: 0 };
    }
    if (this.state === 'bloodFeatherWind') {
      const age = now - this.since;
      const ready = Phaser.Math.Easing.Cubic.Out(Math.min(1, age / FEATHER_ATTACK.wind));
      return { frame: age < 94 ? 1 : 0, spread: 1 + .33 * ready, height: 1 + .36 * ready, alpha: 1, backOffset: 0, attack: true };
    }
    if (this.state === 'bloodFeatherBurst') {
      const age = now - this.since;
      const swing = Math.max(0, 1 - age / FEATHER_DOWNSTROKE);
      const settle = Math.max(0, 1 - age / 410);
      return {
        frame: age < FEATHER_DOWNSTROKE ? 2 : 1, spread: 1 + .31 * settle + .25 * swing,
        height: 1 + .40 * swing, alpha: 1, backOffset: 0, attack: true,
      };
    }
    const beat = Math.floor(now / 113);
    return { frame: WING_BEAT[beat % WING_BEAT.length], spread: 1 + .04 * Math.sin(now / 92), alpha: 1 };
  }

  fishTarget(index = this.fishThrown - 1) {
    const { x, direction, body } = this.actor;
    const far = this.roomAhead(direction) + body.halfWidth - 21;
    const spread = Math.min(85, (far - 42) / 2);
    const distance = Phaser.Math.Clamp((this.fishAim - x) * direction, 42 + spread, far - spread);
    return x + direction * (distance + (index - 1) * spread);
  }

  fishVisual(now: number) {
    const age = now - this.since;
    if (this.state === 'fishWind') {
      return { ready: true, progress: age / FISH_WIND_MS,
        landings: Array.from({ length: FISH_COUNT }, (_, index) => this.fishTarget(index)) };
    }
    if (this.state === 'fishThrow' && this.fishThrown < FISH_COUNT) {
      const reload = age - (this.fishThrown - 1) * FISH_INTERVAL;
      return { ready: reload >= 97, progress: .85,
        landings: Array.from({ length: FISH_COUNT - this.fishThrown }, (_, index) => this.fishTarget(index + this.fishThrown)) };
    }
  }

  private strikeConnects(player: Actor, vulnerable: boolean, reach: number, height: number, travelled = 0) {
    const { x, y, direction } = this.actor;
    const ahead = (player.x - x) * direction;
    if (this.spentStrike || !vulnerable || ahead < -22 - travelled || ahead > reach ||
        player.body.bottom < y - height || player.body.top > y - 15) return false;
    this.spentStrike = true;
    return true;
  }

  dashVisual(now: number) {
    const age = now - this.since;
    switch (this.state) {
      case 'dashWind':
        return { phase: this.state, progress: age / DASH_WIND_MS,
          distance: Math.min(this.roomAhead(this.actor.direction), DASH_SPEED * DASH_MS / 1000 + DASH_HIT_REACH) };
      case 'dash':
        return { phase: this.state, progress: age / DASH_MS, distance: 0 };
      case 'skid':
        return { phase: this.state, progress: age / SKID_MS, distance: Math.abs(this.actor.x - this.skidStart) };
    }
  }

  scratchVisual(now: number): ScratchView | undefined {
    if (!this.scratchField || (this.state !== 'scratchWind' && this.state !== 'scratch')) return;
    return { ...this.scratchField, age: now - this.since, windMs: this.scratchWindMs,
      warning: this.state === 'scratchWind' };
  }

  flurryVisual(now: number): FlurryView | undefined {
    if (this.state !== 'flurryWind' && this.state !== 'flurry') return;
    return { x: this.flurryCenterX, y: this.actor.y, age: now - this.since, warning: this.state === 'flurryWind' };
  }

  spearWarning(now: number) {
    if (this.state === 'spearJump') return Math.min(1, (now - this.since) / SPEAR_ATTACK.jump);
    if (this.state === 'spearDive') return 1;
  }

  chainVisual(now: number, player: Actor): ChainView | undefined {
    const phase = this.state;
    if (phase !== 'chainWind' && phase !== 'chainFlight' && phase !== 'chainLatch' && phase !== 'chainRush') return;
    const shot = phase === 'chainWind' ? aimChainShot(this.actor, player, this.spearFloor) : this.chainShot;
    if (!shot) return;
    const duration = phase === 'chainWind' ? CHAIN.wind : phase === 'chainFlight' ? this.chainFlightMs :
      phase === 'chainLatch' ? CHAIN.latch : this.chainRushMs;
    return {
      phase, progress: Math.min(1, (now - this.since) / duration), ownerX: this.actor.x, ownerY: this.actor.y, shot,
    };
  }

  update(now: number, player: Actor, canHitPlayer: boolean):
    'arrived' | 'wind' | 'slash' | 'dashWind' | 'dash' | 'skid' | 'fishWind' | 'fish' | 'scratchWind' | 'scratch' |
    'flurryMove' | 'flurry' | 'flurryHit' | 'spearJump' | 'spearDive' | 'spearSlam' |
    'spearVolleyWind' | 'spearVolleyJump' | 'spearThrow' | 'spearVolleyLand' |
    'chainWind' | 'chainCast' | 'chainPin' | 'chainPull' | 'chainBlast' |
    'spearThrust' | 'hit' | 'awaken' | 'spearAwaken' | 'bloodUnfurl' | 'bloodVolleyWind' |
    'bloodFeatherWind' | 'bloodFeatherBurst' | 'bloodHeartSummon' | 'bloodHeartAssault' | undefined {
    const boss = this.actor;
    const { body } = boss;
    const age = now - this.since;
    const dx = player.x - boss.x;
    const grounded = body.blocked.down && body.velocity.y >= 0;

    switch (this.state) {
      case 'entering':
        boss.direction = Math.sign(dx) || boss.direction;
        if (age >= BOSS_INTRO_MS) {
          this.enter('chase', now);
          return 'arrived';
        }
        break;
      case 'awakening':
        if (age >= (this.wieldsSpear ? BOSS_SPEAR_AWAKEN_MS : BOSS_AWAKEN_MS)) this.enter('chase', now);
        break;
      case 'bloodAwakening':
        if (age >= BLOOD_AWAKEN.charge) {
          this.enter('bloodLift', now);
          return 'bloodUnfurl';
        }
        break;
      case 'bloodLift': {
        const progress = Math.min(1, age / BLOOD_AWAKEN.lift);
        const altitude = Math.min(this.bloodStartY, this.spearFloor - BLOOD_AWAKEN.altitude);
        this.place(boss.x, Phaser.Math.Linear(this.bloodStartY, altitude, Phaser.Math.Easing.Cubic.Out(progress)));
        if (progress === 1) this.prepareBloodFlight(now, player.x);
        break;
      }
      case 'bloodFlight': {
        const progress = Math.min(1, age / this.airTime);
        const travel = Phaser.Math.Easing.Sine.InOut(progress);
        const x = Phaser.Math.Linear(this.airFrom.x, this.airTo.x, travel);
        const y = Phaser.Math.Linear(this.airFrom.y, this.airTo.y, travel) - 37 * Math.sin(progress * Math.PI);
        this.place(x, y);
        boss.direction = Math.sign(player.x - x) || boss.direction;
        if (progress === 1) {
          this.airAimAt = now;
          this.airShotAt = -Infinity;
          if (this.nextAirAttack === 'feathers') {
            this.enter('bloodFeatherWind', now);
            return 'bloodFeatherWind';
          }
          if (this.nextAirAttack === 'heart') {
            this.enter('bloodHeartSummon', now);
            return 'bloodHeartSummon';
          }
          this.enter('bloodVolleyWind', now);
          return 'bloodVolleyWind';
        }
        break;
      }
      case 'bloodVolleyWind':
        boss.direction = Math.sign(dx) || boss.direction;
        this.holdInAir(now);
        if (age >= AIR_VOLLEY.wind) {
          this.spearsThrown = 0;
          this.enter('bloodVolley', now);
        }
        break;
      case 'bloodVolley':
        boss.direction = Math.sign(dx) || boss.direction;
        this.holdInAir(now);
        if (this.spearsThrown < SPEAR_VOLLEY.count && age >= AIR_VOLLEY.first + this.spearsThrown * SPEAR_VOLLEY.interval) {
          this.spearsThrown++;
          this.airShotAt = now;
          this.airShotDirection = boss.direction;
          return 'spearThrow';
        }
        if (age >= AIR_VOLLEY.duration) {
          this.nextAirAttack = 'feathers';
          this.prepareBloodFlight(now, player.x);
        }
        break;
      case 'bloodFeatherWind':
        boss.direction = Math.sign(dx) || boss.direction;
        if (age >= FEATHER_ATTACK.wind) {
          this.enter('bloodFeatherBurst', now);
          return 'bloodFeatherBurst';
        }
        break;
      case 'bloodFeatherBurst': {
        const lift = 26 * Math.sin(Math.PI * Math.min(1, age / 270));
        this.place(this.airTo.x, this.airTo.y - 7 * Math.sin((now - this.airAimAt) / 140) - lift);
        if (age >= FEATHER_ATTACK.recover) {
          this.nextAirAttack = 'heart';
          this.prepareBloodFlight(now, player.x);
        }
        break;
      }
      case 'bloodHeartSummon':
        boss.direction = Math.sign(dx) || boss.direction;
        if (age >= HEART.summon) {
          this.enter('bloodHeartAssault', now);
          return 'bloodHeartAssault';
        }
        break;
      case 'bloodHeartAssault':
        if (age >= HEART_ASSAULT_MS) {
          this.nextAirAttack = 'spears';
          this.prepareBloodFlight(now, player.x);
        }
        break;
      case 'chase':
        boss.direction = Math.sign(dx) || boss.direction;
        if (!grounded && (this.wieldsSpear || this.nextAttack === 'scratch' || this.nextAttack === 'flurry')) break;
        if (this.nextAttack === 'scratch') {
          this.scratchesRemaining = SCRATCH_COUNT - 1;
          this.nextAttack = 'flurry';
          return this.prepareScratch(now, player.x, boss.direction);
        }
        if (this.nextAttack === 'flurry') return this.prepareFlurry(now, player.x);
        if (this.wieldsSpear && this.nextAttack === 'spears') {
          this.spearFloor = boss.y;
          body.setVelocity(0, 0);
          this.nextAttack = 'spearVolley';
          this.enter('spearJump', now);
          return 'spearJump';
        }
        if (this.wieldsSpear && this.nextAttack === 'spearVolley') {
          body.setVelocityX(0);
          this.nextAttack = 'claw';
          this.enter('spearVolleyWind', now);
          return 'spearVolleyWind';
        }
        if (this.wieldsSpear && this.nextAttack === 'chain') {
          body.setVelocityX(0);
          this.spearFloor = boss.y;
          this.chainStart = boss.x;
          const retreat = Phaser.Math.Clamp(295 - Math.abs(dx), 0, 218);
          this.chainBackstep = -boss.direction * Math.min(retreat, this.roomAhead(-boss.direction));
          this.nextAttack = 'spears';
          this.enter('chainWind', now);
          return 'chainWind';
        }
        if (this.nextAttack === 'dash' && Math.abs(dx) <= DASH_RANGE && this.roomAhead(boss.direction) >= DASH_MIN_ROOM) {
          this.nextAttack = 'fish';
          this.dashesRemaining = DASH_COMBO_COUNT - 1;
          return this.prepareDash(now, boss.direction);
        }
        if (this.nextAttack === 'fish' && Math.abs(dx) <= FISH_RANGE && this.roomAhead(boss.direction) >= 110) {
          body.setVelocityX(0);
          this.nextAttack = 'claw';
          this.fishAim = player.x;
          this.fishThrown = 0;
          this.enter('fishWind', now);
          return 'fishWind';
        }
        if (Math.abs(dx) > ATTACK_DISTANCE) {
          body.setVelocityX(boss.direction * (this.wieldsSpear ? SPEAR_RUSH_SPEED : 245));
          break;
        }
        body.setVelocityX(0);
        this.nextAttack = this.wieldsSpear ? 'chain' : this.awakened ? 'scratch' : 'dash';
        this.enter('wind', now);
        return 'wind';
      case 'wind':
        if (age >= WIND_MS) {
          body.setVelocityX(boss.direction * (this.wieldsSpear ? 650 : 545));
          this.spentStrike = false;
          this.enter('strike', now);
          return this.wieldsSpear ? 'spearThrust' : 'slash';
        }
        break;
      case 'strike': {
        if (age >= STRIKE_MS) {
          body.setVelocityX(0);
          this.enter('recover', now);
          break;
        }
        if (this.strikeConnects(player, canHitPlayer, this.wieldsSpear ? SPEAR_REACH : CLAW_REACH, 106)) return 'hit';
        break;
      }
      case 'dashWind':
        if (age >= DASH_WIND_MS) {
          body.setVelocityX(boss.direction * DASH_SPEED);
          this.spentStrike = false;
          this.lastDashX = boss.x;
          this.enter('dash', now);
          return 'dash';
        }
        break;
      case 'dash': {
        const travelled = Math.max(0, (boss.x - this.lastDashX) * boss.direction);
        this.lastDashX = boss.x;
        if (this.strikeConnects(player, canHitPlayer, DASH_HIT_REACH, 62, travelled)) return 'hit';
        const atWall = this.roomAhead(boss.direction) < 1;
        if (age >= DASH_MS || atWall) {
          this.skidStart = boss.x;
          body.setVelocityX(atWall ? 0 : boss.direction * SKID_SPEED);
          this.enter('skid', now);
          return 'skid';
        }
        break;
      }
      case 'skid': {
        const speed = this.roomAhead(boss.direction) < 1 ? 0 :
          SKID_SPEED * Math.max(0, 1 - age / SKID_MS) ** 1.6;
        body.setVelocityX(boss.direction * speed);
        if (age >= SKID_MS) this.enter('dashRecover', now);
        break;
      }
      case 'fishWind':
        if (age >= FISH_WIND_MS) {
          this.fishThrown = 1;
          this.enter('fishThrow', now);
          return 'fish';
        }
        break;
      case 'fishThrow':
        if (this.fishThrown < FISH_COUNT && age >= this.fishThrown * FISH_INTERVAL) {
          this.fishThrown++;
          return 'fish';
        }
        if (age >= (FISH_COUNT - 1) * FISH_INTERVAL + 225) this.enter('recover', now);
        break;
      case 'scratchWind':
        if (age >= this.scratchWindMs) {
          this.spentStrike = false;
          this.lastScratchAge = 0;
          this.enter('scratch', now);
          return 'scratch';
        }
        break;
      case 'scratch': {
        const previous = this.lastScratchAge;
        this.lastScratchAge = age;
        if (!this.spentStrike && canHitPlayer && this.scratchField &&
            scratchHits(this.scratchField, age, previous, player.body)) {
          this.spentStrike = true;
          return 'hit';
        }
        if (age >= SCRATCH_FINISH_MS) {
          if (this.scratchesRemaining > 0) {
            this.scratchesRemaining--;
            return this.prepareScratch(now, player.x, -boss.direction);
          }
          this.scratchField = undefined;
          this.enter('recover', now);
        }
        break;
      }
      case 'flurryMove': {
        const progress = Phaser.Math.Clamp(age / FLURRY.move, 0, 1);
        const x = Phaser.Math.Linear(this.flurryStartX, this.flurryEndX, Phaser.Math.Easing.Cubic.Out(progress));
        this.place(x, boss.y);
        if (progress === 1) {
          boss.direction = Math.sign(player.x - boss.x) || boss.direction;
          this.enter('flurryWind', now);
        }
        break;
      }
      case 'flurryWind':
        if (age >= FLURRY.wind) {
          this.spentStrike = false;
          this.enter('flurry', now);
          return 'flurry';
        }
        break;
      case 'flurry':
        if (age < FLURRY.active && !this.spentStrike && canHitPlayer &&
            player.body.right >= this.flurryCenterX - FLURRY.radius && player.body.left <= this.flurryCenterX + FLURRY.radius &&
            player.body.bottom >= boss.y - FLURRY.height && player.body.top <= boss.y) {
          this.spentStrike = true;
          return 'flurryHit';
        }
        if (age >= FLURRY.end) this.enter('recover', now);
        break;
      case 'spearJump': {
        const rise = Phaser.Math.Clamp(age / 350, 0, 1);
        this.place(boss.x, this.spearFloor - SPEAR_ATTACK.lift * Phaser.Math.Easing.Cubic.Out(rise));
        if (age >= SPEAR_ATTACK.jump) {
          this.enter('spearDive', now);
          return 'spearDive';
        }
        break;
      }
      case 'spearDive': {
        const dive = Phaser.Math.Clamp(age / SPEAR_ATTACK.dive, 0, 1);
        this.place(boss.x, this.spearFloor - SPEAR_ATTACK.lift * (1 - dive ** 1.55));
        if (dive === 1) {
          this.enter('spearBurst', now);
          return 'spearSlam';
        }
        break;
      }
      case 'spearBurst':
        if (age >= SPEAR_ATTACK.end) this.enter('recover', now);
        break;
      case 'spearVolleyWind': {
        boss.direction = Math.sign(dx) || boss.direction;
        if (age >= SPEAR_VOLLEY.wind) {
          const backward = -boss.direction;
          this.spearFloor = boss.y;
          this.volleyStartX = boss.x;
          this.volleyRetreat = backward * Math.min(SPEAR_VOLLEY.retreat, this.roomAhead(backward));
          this.spearsThrown = 0;
          this.enter('spearVolley', now);
          return 'spearVolleyJump';
        }
        break;
      }
      case 'spearVolley': {
        const progress = Math.min(1, age / SPEAR_VOLLEY.airtime);
        const x = this.volleyStartX + this.volleyRetreat * Phaser.Math.Easing.Quadratic.Out(progress);
        this.place(x, this.spearFloor - SPEAR_VOLLEY.lift * Math.sin(progress * Math.PI));
        boss.direction = Math.sign(player.x - boss.x) || boss.direction;
        if (this.spearsThrown < SPEAR_VOLLEY.count && age >= SPEAR_VOLLEY.first + this.spearsThrown * SPEAR_VOLLEY.interval) {
          this.spearsThrown++;
          return 'spearThrow';
        }
        if (progress === 1) {
          this.enter('recover', now);
          return 'spearVolleyLand';
        }
        break;
      }
      case 'chainWind': {
        const step = Math.min(1, age / CHAIN.backstep);
        if (this.chainBackstep && age < CHAIN.backstep + 36) {
          const x = this.chainStart + this.chainBackstep * Phaser.Math.Easing.Quadratic.Out(step);
          this.place(x, this.spearFloor - 27 * Math.sin(Math.PI * step));
        }
        boss.direction = Math.sign(player.x - boss.x) || boss.direction;
        if (age >= CHAIN.wind) {
          const shot = aimChainShot(boss, player, this.spearFloor);
          this.chainStart = boss.x;
          this.chainShot = shot;
          this.chainFlightMs = Phaser.Math.Clamp(Math.hypot(shot.x - shot.startX, shot.y - shot.startY) / 2.7, 179, 560);
          this.chainRushMs = Phaser.Math.Clamp(Math.hypot(shot.x - boss.x, shot.y - boss.y) / 4.1, 106, 395);
          this.enter('chainFlight', now);
          return 'chainCast';
        }
        break;
      }
      case 'chainFlight':
        if (age >= this.chainFlightMs) {
          this.enter('chainLatch', now);
          return 'chainPin';
        }
        break;
      case 'chainLatch':
        if (age >= CHAIN.latch) {
          this.enter('chainRush', now);
          return 'chainPull';
        }
        break;
      case 'chainRush': {
        const shot = this.chainShot;
        if (!shot) break;
        const { halfWidth, world: { bounds } } = body;
        const targetX = Phaser.Math.Clamp(shot.x, bounds.left + halfWidth, bounds.right - halfWidth);
        const targetFeet = Math.min(this.spearFloor, shot.y + 54);
        const progress = Math.min(1, age / this.chainRushMs);
        const pull = Phaser.Math.Easing.Quadratic.InOut(progress);
        this.place(Phaser.Math.Linear(this.chainStart, targetX, pull), Phaser.Math.Linear(this.spearFloor, targetFeet, pull));
        if (progress === 1) {
          this.enter('chainBurst', now);
          return 'chainBlast';
        }
        break;
      }
      case 'chainBurst':
        if (age >= CHAIN.recover) {
          this.chainShot = undefined;
          this.enter('chase', now);
        }
        break;
      case 'recover':
      case 'dashRecover':
        if (this.dashesRemaining > 0 && age >= DASH_SETTLE_MS) {
          const towardPlayer = Math.sign(dx) || boss.direction;
          const direction = this.roomAhead(towardPlayer) >= DASH_MIN_ROOM ? towardPlayer : -towardPlayer;
          this.dashesRemaining--;
          return this.prepareDash(now, direction);
        }
        if (age >= 460) this.enter('chase', now);
        break;
      case 'hurt':
        if (grounded) body.setVelocityX(0);
        if (age >= 230 && grounded) this.enter('chase', now);
        break;
      case 'dead': {
        if (grounded) body.setVelocityX(0);
        const wait = this.phase === 1 ? FALLEN_WAIT_MS : SPEAR_FORM_WAIT_MS;
        if (!this.wieldsSpear && age >= FALLEN_POSE_MS + wait) {
          this.phase = this.phase === 1 ? 2 : 3;
          boss.hp = NEKOTAMA_HP;
          boss.direction = Math.sign(dx) || boss.direction;
          this.nextAttack = this.wieldsSpear ? 'spears' : 'scratch';
          this.enter('awakening', now);
          return this.wieldsSpear ? 'spearAwaken' : 'awaken';
        }
        break;
      }
    }
  }

  draw(now: number, active: boolean, reducedMotion: boolean) {
    const boss = this.actor;
    const age = now - this.since;
    let frame = now % 2900 > 2770 ? FRAME.blink : FRAME.idle;
    let texture = this.wieldsSpear ? NEKOTAMA_SPEAR_FORM_TEXTURE : this.awakened ? NEKOTAMA_AWAKENED_TEXTURE : 'nekotama';
    const dashTexture = this.awakened ? NEKOTAMA_AWAKENED_DASH_TEXTURE : NEKOTAMA_DASH_TEXTURE;
    let scale = boss.scale;
    let alpha = 1;
    let stretch = 0;
    switch (this.state) {
      case 'entering':
        frame = age < 250 ? FRAME.kneel : FRAME.idle;
        if (!reducedMotion) {
          alpha = Phaser.Math.Clamp(age / 290, 0, 1);
          scale *= .84 + .16 * Phaser.Math.Easing.Back.Out(Phaser.Math.Clamp(age / 400, 0, 1));
        }
        break;
      case 'awakening': {
        const standAt = this.wieldsSpear ? 700 : 585;
        frame = age < 135 ? FRAME.dead : age < standAt ? FRAME.kneel : FRAME.idle;
        const rise = Phaser.Math.Clamp((age - standAt + 55) / 220, 0, 1);
        if (!reducedMotion) stretch = -.11 * Math.sin(rise * Math.PI);
        break;
      }
      case 'bloodAwakening': frame = FRAME.wind; break;
      case 'bloodLift': frame = age < 120 ? FRAME.wind : FRAME.rise; break;
      case 'bloodFlight':
        frame = FRAME.rise;
        stretch = .05;
        break;
      case 'bloodVolleyWind':
        texture = BLOOD_VOLLEY_TEXTURE;
        frame = AIR_FRAME.wind;
        break;
      case 'bloodVolley': {
        texture = BLOOD_VOLLEY_TEXTURE;
        frame = this.airThrowFrame(now);
        stretch = .075 * this.airRecoil(now);
        break;
      }
      case 'bloodFeatherWind':
        frame = FRAME.rise;
        stretch = -.04 * Math.min(1, age / FEATHER_ATTACK.wind);
        break;
      case 'bloodFeatherBurst':
        frame = age < FEATHER_DOWNSTROKE ? FRAME.fall : FRAME.rise;
        stretch = .11 * Math.max(0, 1 - age / FEATHER_DOWNSTROKE);
        break;
      case 'bloodHeartSummon':
      case 'bloodHeartAssault':
        texture = NEKOTAMA_AWAKENED_TEXTURE;
        frame = FRAME.fall;
        break;
      case 'chase':
        if (active && this.spearRushing) {
          frame = FRAME.runA;
          stretch = .10;
        } else if (active && Math.abs(boss.body.velocity.x) > 20) {
          frame = Math.floor(age / 96) % 2 ? FRAME.runA : FRAME.runB;
        }
        break;
      case 'wind': frame = FRAME.wind; break;
      case 'strike': frame = FRAME.slash; break;
      case 'dashWind':
        texture = dashTexture;
        frame = age < DASH_WIND_MS * .43 ? DASH_FRAME.wind : DASH_FRAME.coil;
        stretch = .045 * Math.min(1, age / DASH_WIND_MS);
        break;
      case 'dash':
        texture = dashTexture;
        frame = age < 66 ? DASH_FRAME.launch : DASH_FRAME.sprint;
        stretch = .06 + .095 * Math.max(0, 1 - age / 105);
        break;
      case 'skid':
        texture = dashTexture;
        frame = DASH_FRAME.brake;
        stretch = .055 * Math.max(0, 1 - age / SKID_MS);
        break;
      case 'fishWind':
        frame = FRAME.wind;
        stretch = -.045 * Math.min(1, age / FISH_WIND_MS);
        break;
      case 'fishThrow': {
        const releaseAge = age - (this.fishThrown - 1) * FISH_INTERVAL;
        frame = releaseAge < 86 ? FRAME.slash : FRAME.recover;
        stretch = .07 * Math.max(0, 1 - releaseAge / 110);
        break;
      }
      case 'scratchWind':
        texture = NEKOTAMA_SCRATCH_TEXTURE;
        frame = age < this.scratchWindMs * .40 ? SCRATCH_FRAME.wind : SCRATCH_FRAME.raised;
        break;
      case 'scratch':
        texture = NEKOTAMA_SCRATCH_TEXTURE;
        frame = age < 310 ? SCRATCH_FRAME.rake : SCRATCH_FRAME.settle;
        stretch = .085 * Math.max(0, 1 - age / 138);
        break;
      case 'flurryMove':
        texture = dashTexture;
        frame = DASH_FRAME.sprint;
        stretch = .17;
        break;
      case 'flurryWind':
        frame = FRAME.wind;
        stretch = -.05 * Math.min(1, age / FLURRY.wind);
        break;
      case 'flurry': {
        const cutting = age < FLURRY.active && age % FLURRY.interval < FLURRY.interval * .68;
        frame = cutting ? FRAME.slash : FRAME.recover;
        stretch = cutting ? .09 : 0;
        break;
      }
      case 'spearJump': frame = FRAME.rise; break;
      case 'spearDive':
        frame = FRAME.fall;
        stretch = -.12;
        break;
      case 'spearBurst':
        frame = age < 255 ? FRAME.recover : FRAME.kneel;
        stretch = .1 * Math.max(0, 1 - age / 150);
        break;
      case 'spearVolleyWind':
        frame = FRAME.wind;
        stretch = .055 * Math.min(1, age / SPEAR_VOLLEY.wind);
        break;
      case 'spearVolley': {
        const releaseAge = age - SPEAR_VOLLEY.first - (this.spearsThrown - 1) * SPEAR_VOLLEY.interval;
        const releasing = this.spearsThrown > 0 && releaseAge < 69;
        frame = releasing ? FRAME.slash : age < 510 ? FRAME.rise : FRAME.fall;
        stretch = releasing ? .09 : 0;
        break;
      }
      case 'chainWind': frame = age < CHAIN.backstep && this.chainBackstep ? FRAME.rise : FRAME.wind; break;
      case 'chainFlight':
        texture = NEKOTAMA_AWAKENED_TEXTURE;
        frame = age < 112 ? FRAME.slash : FRAME.wind;
        break;
      case 'chainLatch':
        texture = NEKOTAMA_AWAKENED_TEXTURE;
        frame = FRAME.wind;
        break;
      case 'chainRush':
        texture = NEKOTAMA_AWAKENED_TEXTURE;
        frame = FRAME.runA;
        stretch = .15;
        break;
      case 'chainBurst':
        if (age < 325) texture = NEKOTAMA_AWAKENED_TEXTURE;
        frame = age < 270 ? FRAME.recover : boss.y < this.spearFloor - 10 ? FRAME.fall : FRAME.idle;
        stretch = .11 * Math.max(0, 1 - age / 165);
        break;
      case 'dashRecover':
        if (age < DASH_SETTLE_MS) {
          texture = dashTexture;
          frame = DASH_FRAME.settle;
        }
        break;
      case 'recover': frame = age < 180 ? FRAME.recover : FRAME.idle; break;
      case 'hurt': frame = FRAME.hurt; break;
      case 'dead': frame = age < 140 ? FRAME.hurt : age < FALLEN_POSE_MS ? FRAME.kneel : FRAME.dead; break;
    }
    if (reducedMotion) stretch = 0;
    if (boss.image.texture.key !== texture) boss.image.setTexture(texture, frame);
    else boss.image.setFrame(frame);
    boss.image.setPosition(boss.x, boss.y).setFlipX(boss.direction < 0)
      .setScale(scale * (1 + stretch), scale * (1 - stretch * .75)).setAlpha(alpha);
  }
}
