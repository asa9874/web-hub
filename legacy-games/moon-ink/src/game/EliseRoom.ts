import type Phaser from 'phaser';
import { ELISE_MARIONETTE_ART, EliseMarionettes } from './EliseMarionettes';
import { EliseKnight } from './EliseKnight';
import type { KnightCue } from './EliseKnight';
import { EliseMage } from './EliseMage';
import type { MageCue } from './EliseMage';
import { EliseSaint } from './EliseSaint';
import type { SaintCue } from './EliseSaint';
import type { Actor } from './Arena';
import { ELISE_HP, PAPER_TRANSFORM } from './ElisePaperArt';
import { ElisePaperWorld } from './ElisePaperWorld';
import { GROUND_DEPTH } from './maps/world';
import { ElisePastWorld } from './ElisePastWorld';
import { PAST_TRANSFORM, PRISON, PRISON_TEXTURE, prisonBottom } from './ElisePastArt';
import { EliseHumanKnight } from './EliseHumanKnight';
import type { HumanKnightCue } from './EliseHumanKnight';

export const ELISE_WALK_TEXTURE = 'elise-marionette-walk';
const WALK_SPEED = 130;
export type EliseCue = KnightCue | MageCue | SaintCue | HumanKnightCue | 'eliseStart' | 'eliseUnfold' | 'elisePuppet' | 'eliseReady'
  | 'eliseSeal' | 'eliseHuman' | 'eliseMemoryReady';

/** Room movement owns one position; the complete puppet rig follows that position. */
export class EliseRoom {
  readonly cast: EliseMarionettes;
  readonly knight: EliseKnight;
  readonly mage: EliseMage;
  readonly saint: EliseSaint;
  readonly paperWorld: ElisePaperWorld;
  readonly pastWorld: ElisePastWorld;
  readonly humanKnight: EliseHumanKnight;
  phase: 1 | 2 | 3 = 1;
  active = false;
  private state: 'active' | 'awakening' | 'remembering' | 'dead' = 'active';
  private since = 0;
  private hurtAt = -Infinity;
  private unfolded = false;
  private transformed = 0;
  private sealed = false;
  private memoryOrigin = { x: 0, y: 0 };
  private memoryHomes: { x: number; y: number }[] = [];
  private playerX = 0;
  readonly left: number;
  readonly right: number;
  x: number;
  direction = -1;
  private facing = -1;
  private pauseUntil = 0;
  private moving = false;
  private distance = 0;
  private nextStepAt = 0;
  private nextPattern: 'knight' | 'mage' | 'saint' = 'knight';
  private patternAt = 0;

  constructor(scene: Phaser.Scene, private readonly width: number, readonly floor: number, private readonly onStep: (x: number) => void,
    private readonly reducedMotion: boolean, readonly actor: Actor) {
    // Reserve room for the full 3-puppet formation, including the outer props.
    this.left = Math.max(440, width * .32);
    this.right = Math.min(width - 440, width * .76);
    this.x = Math.max(this.left, Math.min(this.right, width * .62));
    this.cast = new EliseMarionettes(scene, this.x, floor, 0, actor.scale, actor.image, actor.shadow);
    actor.body.setAllowGravity(false).setImmovable(true).stop();
    this.knight = new EliseKnight(scene, width, floor, this.cast.puppetScale, reducedMotion);
    this.mage = new EliseMage(scene, width, floor, this.cast.puppetScale, reducedMotion);
    this.saint = new EliseSaint(scene, width, floor, reducedMotion);
    this.humanKnight = new EliseHumanKnight(scene, width, floor, this.cast.puppetScale, reducedMotion);
    this.paperWorld = new ElisePaperWorld(scene, width, floor + GROUND_DEPTH, floor, reducedMotion);
    this.pastWorld = new ElisePastWorld(scene, width, floor + GROUND_DEPTH, floor, reducedMotion);
    this.draw(0, false);
  }

  get maxHP() { return this.phase === 3 ? ELISE_HP.third : this.phase === 2 ? ELISE_HP.second : ELISE_HP.first; }
  get title() { return this.phase === 3 ? '엘리스 · 과거의 세상' : this.phase === 2 ? '엘리스 · 종이왕국' : '엘리스'; }
  get theme() { return this.phase === 3 ? 'memory' as const : this.phase === 2 ? 'paper' as const : undefined; }
  get transformTime() { return this.phase === 3 ? PAST_TRANSFORM.duration : PAPER_TRANSFORM.duration; }
  get vulnerable() { return this.state === 'active' && this.actor.hp > 0; }
  get awakening() { return this.state === 'awakening' || this.state === 'remembering'; }
  get defeated() { return this.state === 'dead'; }
  defeatFinished(now: number) { return this.defeated && now - this.since >= 1250; }

  activate(now: number) {
    if (this.active || this.defeated) return false;
    this.active = true; this.patternAt = now + 900;
    return true;
  }

  reactToHit(now: number) {
    this.hurtAt = now;
    if (this.actor.hp > 0) return false;
    this.cancel(now); this.moving = false; this.since = now;
    if (this.phase === 1) {
      this.phase = 2; this.state = 'awakening'; this.unfolded = false; this.transformed = 0;
      return true;
    }
    if (this.phase === 2) {
      this.memoryOrigin = { x: this.x, y: this.floor };
      this.memoryHomes = this.cast.puppets.map(p => this.cast.homeFor(p.role, now, this.reducedMotion));
      this.phase = 3; this.state = 'remembering'; this.sealed = false; this.transformed = 0;
      this.x = this.width / 2; this.syncActor();
      return true;
    }
    this.state = 'dead';
    return false;
  }

  private syncActor() {
    if (this.phase === 3) {
      this.actor.zone.setSize(PRISON.bodyWidth, PRISON.bodyHeight);
      this.actor.body.setSize(PRISON.bodyWidth, PRISON.bodyHeight);
      this.actor.body.reset(this.width / 2, prisonBottom(this.floor) - PRISON.bodyHeight / 2);
      this.actor.body.stop(); this.actor.x = this.width / 2; this.actor.y = prisonBottom(this.floor);
      return;
    }
    this.actor.body.reset(this.x, this.floor - this.actor.body.halfHeight);
    this.actor.body.stop(); this.actor.x = this.x; this.actor.y = this.floor;
  }

  update(now: number, delta: number, player: { x: number; y: number; body: { left: number; right: number; top: number; bottom: number } }): EliseCue | undefined {
    this.playerX = player.x;
    if (!this.active) {
      if (Math.abs(player.x - this.x) < 1250 && this.activate(now)) return 'eliseStart';
      return;
    }
    if (this.state === 'awakening') {
      this.syncActor();
      const age = now - this.since;
      if (age >= PAPER_TRANSFORM.duration) {
        this.state = 'active'; this.actor.hp = ELISE_HP.second; this.patternAt = now + 950;
        return 'eliseReady';
      }
      if (!this.unfolded && age >= PAPER_TRANSFORM.reveal) { this.unfolded = true; return 'eliseUnfold'; }
      if (this.transformed < 3 && age >= PAPER_TRANSFORM.swaps[this.transformed]) { this.transformed++; return 'elisePuppet'; }
      return;
    }
    if (this.state === 'remembering') {
      this.syncActor();
      const age = now - this.since;
      if (age >= PAST_TRANSFORM.duration) {
        this.state = 'active'; this.actor.hp = ELISE_HP.third; this.patternAt = now + 1250;
        return 'eliseMemoryReady';
      }
      if (!this.sealed && age >= PAST_TRANSFORM.seal) { this.sealed = true; return 'eliseSeal'; }
      if (this.transformed < 3 && age >= PAST_TRANSFORM.humans[this.transformed]) { this.transformed++; return 'eliseHuman'; }
      return;
    }
    if (this.defeated) return;
    if (this.phase === 3) {
      this.moving = false; this.syncActor();
      const wasAttacking = this.humanKnight.attacking;
      const cue = this.humanKnight.update(now, player.x, now >= this.patternAt);
      if (wasAttacking && !this.humanKnight.attacking) this.patternAt = now + 2200;
      return cue;
    }
    const knightWasAttacking = this.knight.attacking, mageWasAttacking = this.mage.attacking, saintWasAttacking = this.saint.attacking;
    const cue = this.knight.update(now, player, this.cast.homeFor('knight', now, this.reducedMotion),
      this.nextPattern === 'knight' && now >= this.patternAt && !this.mage.attacking && !this.saint.attacking);
    if (knightWasAttacking && !this.knight.attacking) { this.nextPattern = 'mage'; this.patternAt = now + 600; }
    const mageCue = this.mage.update(now, delta, player, this.cast.homeFor('mage', now, this.reducedMotion),
      this.nextPattern === 'mage' && now >= this.patternAt && !this.knight.attacking && !this.saint.attacking);
    if (mageWasAttacking && !this.mage.attacking) { this.nextPattern = 'saint'; this.patternAt = now + 700; }
    const saintCue = this.saint.update(now, player, this.cast.homeFor('saint', now, this.reducedMotion),
      this.nextPattern === 'saint' && now >= this.patternAt && !this.knight.attacking && !this.mage.attacking);
    if (saintWasAttacking && !this.saint.attacking) { this.nextPattern = 'knight'; this.patternAt = now + 850; }
    if (this.knight.attacking || this.mage.attacking || this.saint.attacking) {
      this.moving = false;
      this.facing = Math.sign(player.x - this.x) || this.direction;
      this.syncActor();
      return cue ?? mageCue ?? saintCue;
    }
    this.moving = now >= this.pauseUntil;
    if (!this.moving) {
      this.facing = Math.sign(player.x - this.x) || this.direction;
      this.syncActor();
      return;
    }
    const before = this.x;
    this.x += this.direction * WALK_SPEED * delta / 1000;
    this.facing = this.direction;
    this.distance += Math.abs(this.x - before);
    if (now >= this.nextStepAt) { this.onStep(this.x); this.nextStepAt = now + 270; }
    if (this.x <= this.left || this.x >= this.right) {
      this.x = Math.max(this.left, Math.min(this.right, this.x));
      this.direction *= -1;
      this.pauseUntil = now + 700;
      this.moving = false;
    }
    this.syncActor();
  }

  cancel(now: number) {
    this.knight.cancel(now); this.mage.cancel(); this.saint.cancel();
    this.humanKnight.cancel();
    this.nextPattern = 'knight'; this.patternAt = now + 1400;
  }

  draw(now: number, reducedMotion: boolean) {
    if (this.phase === 3) { this.drawPast(now, reducedMotion); return; }
    this.humanKnight.draw(now);
    this.pastWorld.draw(now, false, undefined, Infinity, 1, []);
    const stride = this.distance / 22;
    const hop = this.moving && !reducedMotion ? Math.abs(Math.sin(stride * Math.PI)) * 2.8 : 0;
    this.cast.boss.setTexture(this.moving ? ELISE_WALK_TEXTURE : ELISE_MARIONETTE_ART.boss,
      this.moving ? Math.floor(stride) % 2 : 0);
    this.cast.setPosition(this.x, this.floor - hop).setFacing(this.facing);
    const awakeningAge = this.awakening ? now - this.since : undefined;
    this.cast.awakeningAge = awakeningAge;
    (['knight', 'mage', 'saint'] as const).forEach((role, i) => {
      this.cast.royal[role] = this.phase === 2 && (!this.awakening || awakeningAge! >= PAPER_TRANSFORM.swaps[i]);
    });
    this.knight.royal = this.cast.royal.knight;
    this.mage.royal = this.cast.royal.mage;
    this.saint.royal = this.cast.royal.saint;
    const home = this.cast.homeFor('knight', now, reducedMotion);
    const mageHome = this.cast.homeFor('mage', now, reducedMotion);
    const saintHome = this.cast.homeFor('saint', now, reducedMotion);
    this.cast.update(now, reducedMotion, this.knight.pose(now, home), this.mage.pose(now, mageHome), this.saint.pose(now, saintHome));
    const hurt = now - this.hurtAt;
    this.cast.boss.setTint(hurt < 110 ? 0xf2d6ba : 0xffffff).setAlpha(this.defeated ? .65 : 1)
      .setRotation(this.defeated ? -1.25 : this.awakening && !reducedMotion ? Math.sin(now / 27) * .025 : 0);
    this.cast.puppets.forEach(p => p.image.setAlpha(this.defeated ? .35 : 1));
    this.knight.draw(now, home);
    this.mage.draw(now, mageHome);
    this.saint.draw(now, saintHome);
    this.paperWorld.draw(now, this.phase === 2, awakeningAge, this.x, this.cast.puppets.map(p => ({ x: p.image.x, y: p.image.y })));
  }

  private drawPast(now: number, reducedMotion: boolean) {
    const age = this.state === 'remembering' ? now - this.since : undefined;
    this.paperWorld.draw(now, age !== undefined && age < 1500, undefined, this.x, []);
    const homes = this.memoryHomes.length ? this.memoryHomes : this.cast.puppets.map(p => ({ x: p.image.x, y: p.image.y }));
    this.cast.drawPast(now, age, this.width, this.playerX, homes, reducedMotion, this.humanKnight.pose(now));
    this.humanKnight.draw(now);
    const sealed = age === undefined || age >= PAST_TRANSFORM.seal;
    const boss = this.cast.boss;
    if (sealed) {
      const reveal = age === undefined ? 1 : Math.max(0, Math.min(1, (age - PAST_TRANSFORM.seal) / 260));
      boss.setTexture(PRISON_TEXTURE).setOrigin(.5, 1).setPosition(this.width / 2, prisonBottom(this.floor))
        .setScale(1).setRotation(0).setFlipX(false).setAlpha(reveal * (this.defeated ? 1 - Math.min(1, (now - this.since) / 1100) : 1))
        .setTint(now - this.hurtAt < 90 && !this.defeated ? 0xe6ffff : 0xffffff);
    } else {
      const t = Math.max(0, Math.min(1, age! / PAST_TRANSFORM.seal)), rise = t * t * (3 - 2 * t);
      boss.setTexture(ELISE_MARIONETTE_ART.boss).setOrigin(.5, 151 / 156).setScale(this.actor.scale)
        .setPosition(this.memoryOrigin.x + (this.width / 2 - this.memoryOrigin.x) * rise,
          this.floor + (prisonBottom(this.floor) - 160 - this.floor) * rise)
        .setRotation(0).setAlpha(1 - Math.max(0, (t - .7) / .3));
    }
    this.knight.draw(now, this.cast.homeFor('knight', now, reducedMotion));
    this.mage.draw(now, this.cast.homeFor('mage', now, reducedMotion));
    this.saint.draw(now, this.cast.homeFor('saint', now, reducedMotion));
    this.pastWorld.draw(now, true, age, now - this.hurtAt, this.awakening ? 1 : this.actor.hp / this.maxHP,
      this.cast.puppets.map(p => ({ x: p.image.x, y: p.image.y })), this.defeated ? now - this.since : undefined);
  }
}
