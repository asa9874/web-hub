import Phaser from 'phaser';
import { GAME_CELL_SIZE, MAP_CELL_SIZE, levelForRegion, regionById, regionPort } from './maps/world';
import { DRAGON_ANIMATION, DRAGON_INK_ANIMATION, DRAGON_TEXTURE, registerDragonAnimations } from './DragonSprites';
import { BREATH, DRAGON_BREATH_TEXTURE, DragonBreath, breathHits } from './DragonBreath';
import type { BreathView } from './DragonBreath';
import type { Actor } from './Arena';
import { DRAGON_TAIL_TEXTURE, DragonTail, TAIL, tailFrame, tailHits, tailPosition } from './DragonTail';
import type { TailPlan, TailView } from './DragonTail';
import { DRAGON_INK_BREATH_TEXTURE, DRAGON_INK_TAIL_TEXTURE, DRAGON_INK_TEXTURE, DragonAwakening, INK_DRAGON } from './DragonAwakening';
import { DRAGON_HP } from './DragonBreath';
import { MUKHWA, MUKHWA_CAST_TEXTURE, Mukhwa, mukhwaHits, planMukhwa } from './Mukhwa';
import type { MukhwaPlan, MukhwaView } from './Mukhwa';
import { DRAGON_KNIFE_THROW_TEXTURE } from './BlackFlameKnife';
import { BlackFlameKnifeVolley } from './BlackFlameKnifeVolley';
import type { KnifeCue } from './BlackFlameKnife';

type State = 'idle' | 'wind' | 'fire' | 'recover' | 'tailWind' | 'tailAir' | 'tailLand' | 'fallen' | 'awakening' | 'dead'
  | 'sumiWind' | 'sumiRush' | 'sumiRecover' | 'knife';
export type DragonCue = 'start' | 'wind' | 'fire' | 'tailWind' | 'tailLaunch' | 'tailLand' | 'inkCharge' | 'inkBurst' | 'inkReady'
  | 'mukhwaWind' | 'mukhwaRush' | KnifeCue;

/** The dragon maiden and a climbable return route to the courtyard above. */
export class DragonRoom {
  readonly platforms: Phaser.GameObjects.Zone[] = [];
  private readonly maiden: Phaser.GameObjects.Sprite;
  private readonly breath: DragonBreath;
  private readonly tail: DragonTail;
  private readonly awakening: DragonAwakening;
  private readonly mukhwa: Mukhwa;
  private readonly knife: BlackFlameKnifeVolley;
  private readonly width: number;
  private readonly floor: number;
  private state: State = 'idle';
  private since = 0;
  private nextAttackAt = Infinity;
  private hurtAt = -Infinity;
  private spentHit = false;
  private nextPattern: 'breath' | 'tail' | 'knife' | 'mukhwa' = 'breath';
  private tailPlan?: TailPlan;
  private tailHitFrom = 0;
  private tailHitTo = 0;
  private burstShown = false;
  private mukhwaPlan?: MukhwaPlan;
  private mukhwaHitFrom = 0;
  private mukhwaHitTo = 0;
  phase: 1 | 2 = 1;
  active = false;

  constructor(scene: Phaser.Scene, regionId: string, floor: number, player: Phaser.GameObjects.Zone, readonly actor: Actor,
    reducedMotion: boolean, returnRoute = true) {
    const level = levelForRegion(regionId);
    this.width = level.width;
    this.floor = floor;
    this.breath = new DragonBreath(scene, floor, reducedMotion);
    this.tail = new DragonTail(scene, reducedMotion);
    this.awakening = new DragonAwakening(scene, level.width, level.height, reducedMotion);
    this.mukhwa = new Mukhwa(scene, level.width, level.height, floor, reducedMotion);
    this.knife = new BlackFlameKnifeVolley(scene, level.width, floor, this.platforms, reducedMotion);
    const port = regionPort(regionById(regionId), 'north');
    const entranceX = port.x * GAME_CELL_SIZE.width / MAP_CELL_SIZE.width - level.worldX;
    const stone = scene.add.graphics().setDepth(3);
    // One-way ledges leave a clear shaft for the initial descent. Nine 120-unit
    // steps are within the normal jump; the last jump reaches the north edge.
    for (let step = 1; step <= (returnRoute ? 9 : 0); step++) {
      const x = entranceX + (step % 2 ? -120 : 120), y = floor - step * 120;
      const ledge = scene.add.zone(x, y + 10, 190, 20);
      scene.physics.add.existing(ledge, true);
      const body = ledge.body as Phaser.Physics.Arcade.StaticBody;
      body.checkCollision.down = body.checkCollision.left = body.checkCollision.right = false;
      this.platforms.push(ledge);
      const points = [
        { x: x - 95, y: y + 3 }, { x: x - 58, y }, { x: x + 90, y: y + 2 },
        { x: x + 95, y: y + 9 }, { x: x + 65, y: y + 22 }, { x: x - 88, y: y + 18 },
      ].map(point => new Phaser.Math.Vector2(point.x, point.y));
      stone.fillStyle(0xdad6cc).fillPoints(points, true);
      stone.lineStyle(2, 0x49443e, .9).strokePoints(points, true);
      stone.lineStyle(2, 0xfffcf0, .9).lineBetween(x - 89, y + 3, x + 86, y + 3);
      stone.lineStyle(1, 0x736b61, .45).lineBetween(x - 50, y + 11, x + 56, y + 13);
    }
    scene.physics.add.collider(player, this.platforms);
    registerDragonAnimations(scene);
    this.maiden = actor.image.setFlipX(true).play(DRAGON_ANIMATION.idle);
    actor.direction = -1;
    actor.body.setAllowGravity(false).setImmovable(true).stop();
  }

  activate(now: number) {
    if (this.active || this.actor.hp <= 0) return false;
    this.active = true;
    this.nextAttackAt = now + 900;
    return true;
  }

  get maxHP() { return this.phase === 2 ? INK_DRAGON.hp : DRAGON_HP; }
  get title() { return this.phase === 2 ? '용소녀 · 묵용진심' : '용소녀'; }
  get knifeImpact() { return this.knife.impact; }
  get vulnerable() { return this.actor.hp > 0 && this.state !== 'awakening'; }
  private get baseTexture() { return this.phase === 2 ? DRAGON_INK_TEXTURE : DRAGON_TEXTURE; }
  private get animations() { return this.phase === 2 ? DRAGON_INK_ANIMATION : DRAGON_ANIMATION; }
  private get breathTexture() { return this.phase === 2 ? DRAGON_INK_BREATH_TEXTURE : DRAGON_BREATH_TEXTURE; }
  private get tailTexture() { return this.phase === 2 ? DRAGON_INK_TAIL_TEXTURE : DRAGON_TAIL_TEXTURE; }
  private age(now: number) {
    const combat = this.state !== 'fallen' && this.state !== 'awakening' && this.state !== 'dead' && !this.state.startsWith('sumi');
    return (now - this.since) * (this.phase === 2 && combat ? INK_DRAGON.speed : 1);
  }

  update(now: number, player: Actor, playerVulnerable = true): DragonCue | undefined {
    if (this.state === 'fallen') {
      if (this.actor.body.blocked.down) this.actor.body.setVelocityX(0);
      if (now - this.since >= INK_DRAGON.fallen && this.actor.y >= this.floor - 1) {
        this.phase = 2; this.state = 'awakening'; this.since = now;
        this.actor.hp = INK_DRAGON.hp; this.burstShown = false;
        this.actor.body.setAllowGravity(false).setImmovable(true).stop();
        this.moveTo(this.actor.x, this.floor);
        this.maiden.stop().setTexture(DRAGON_INK_TEXTURE, 10);
        return 'inkCharge';
      }
      return;
    }
    if (this.state === 'awakening') {
      const elapsed = now - this.since;
      if (!this.burstShown && elapsed >= INK_DRAGON.burst) {
        this.burstShown = true; return 'inkBurst';
      }
      if (elapsed >= INK_DRAGON.rise) {
        this.rest(now, 'breath'); this.nextAttackAt = now + 700;
        return 'inkReady';
      }
      return;
    }
    if (this.actor.hp <= 0) {
      if (this.actor.body.blocked.down) this.actor.body.setVelocityX(0);
      return;
    }
    if (this.state === 'knife') {
      const cue = this.knife.update(now, this.actor, player.body.center, playerVulnerable ? player.body : undefined);
      this.actor.direction = this.knife.direction;
      if (!this.knife.attacking) this.rest(now, this.phase === 2 ? 'mukhwa' : 'breath');
      return cue;
    }
    const dx = player.x - this.actor.x;
    if (!this.active && Math.abs(dx) < 940 && Math.abs(player.y - this.actor.y) < 170) {
      if (this.activate(now)) return 'start';
    }
    const age = this.age(now);
    if (this.state === 'idle') {
      if (Math.abs(dx) > 24) this.actor.direction = Math.sign(dx);
      if (this.active && now >= this.nextAttackAt && (Math.abs(player.y - this.actor.y) < 250 || this.nextPattern === 'knife')) {
        this.since = now; this.spentHit = false;
        this.maiden.stop();
        if (this.nextPattern === 'knife') {
          this.state = 'knife'; this.knife.start(now, this.actor, player.body.center, this.phase === 2);
          return 'knifeWind';
        }
        if (this.nextPattern === 'mukhwa' && this.phase === 2) {
          this.state = 'sumiWind';
          this.mukhwaPlan = planMukhwa(this.width, this.floor, player.body.center, this.actor);
          this.actor.direction = -this.mukhwaPlan.direction;
          return 'mukhwaWind';
        }
        if (this.nextPattern === 'tail') {
          this.state = 'tailWind';
          const direction = this.actor.direction;
          const distance = Phaser.Math.Clamp(Math.abs(dx) + 85, 280, this.phase === 2 ? INK_DRAGON.distance : TAIL.maxDistance);
          const margin = this.phase === 2 ? 220 : 200;
          this.tailPlan = { fromX: this.actor.x, toX: Phaser.Math.Clamp(this.actor.x + direction * distance, margin, this.width - margin),
            floor: this.floor, direction, ink: this.phase === 2 };
          return 'tailWind';
        }
        this.state = 'wind';
        return 'wind';
      }
    } else if (this.state === 'wind' && age >= BREATH.wind) {
      this.state = 'fire'; this.since = now;
      return 'fire';
    } else if (this.state === 'fire' && age >= BREATH.fire) {
      this.state = 'recover'; this.since = now;
    } else if (this.state === 'recover' && age >= BREATH.recover) {
      this.rest(now, 'tail');
    } else if (this.state === 'tailWind' && age >= TAIL.wind) {
      this.state = 'tailAir'; this.since = now;
      this.tailHitFrom = this.tailHitTo = 0;
      return 'tailLaunch';
    } else if (this.state === 'tailAir' && this.tailPlan) {
      this.tailHitFrom = this.tailHitTo; this.tailHitTo = Math.min(age, TAIL.flight);
      const point = tailPosition(this.tailPlan, age);
      this.moveTo(point.x, point.y);
      if (age >= TAIL.flight) {
        this.state = 'tailLand'; this.since = now;
        return 'tailLand';
      }
    } else if (this.state === 'tailLand' && this.tailPlan) {
      const slide = Math.min(1, age / 170);
      const margin = this.phase === 2 ? 220 : 200;
      this.moveTo(Phaser.Math.Clamp(this.tailPlan.toX + this.tailPlan.direction * 28 * (1 - (1 - slide) ** 3),
        margin, this.width - margin), this.floor);
      if (age >= TAIL.recover) this.rest(now, 'knife');
    } else if (this.state === 'sumiWind' && age >= MUKHWA.wind) {
      this.state = 'sumiRush'; this.since = now;
      this.mukhwaHitFrom = this.mukhwaHitTo = 0;
      return 'mukhwaRush';
    } else if (this.state === 'sumiRush') {
      this.mukhwaHitFrom = this.mukhwaHitTo;
      this.mukhwaHitTo = Math.min(age, MUKHWA.rush);
      if (age >= MUKHWA.rush) { this.state = 'sumiRecover'; this.since = now; }
    } else if (this.state === 'sumiRecover' && age >= MUKHWA.recover) {
      this.rest(now, 'breath');
    }
  }

  private moveTo(x: number, y: number) {
    this.actor.body.reset(x, y - this.actor.body.halfHeight);
    this.actor.body.stop(); this.actor.x = x; this.actor.y = y;
  }

  private rest(now: number, next: 'breath' | 'tail' | 'knife' | 'mukhwa') {
    this.state = 'idle'; this.since = now; this.nextAttackAt = now + (this.phase === 2 ? INK_DRAGON.rest : TAIL.rest); this.nextPattern = next;
    this.maiden.setTexture(this.baseTexture).play(this.animations.idle);
  }

  reactToHit(now: number) {
    this.hurtAt = now;
    if (this.actor.hp <= 0) {
      this.state = this.phase === 1 ? 'fallen' : 'dead'; this.since = now;
      this.maiden.setTexture(this.baseTexture).play(this.animations.defeat);
      this.breath.draw(undefined, now);
      this.tail.clear();
      this.mukhwa.clear();
      this.knife.clear();
      if (this.actor.y < this.floor - 1) {
        this.actor.body.setImmovable(false).setAllowGravity(true).setGravityY(240).setVelocity(this.actor.direction * 80, -100);
      }
    }
  }

  get defeated() { return this.state === 'dead'; }
  defeatFinished(now: number) { return this.defeated && now - this.since >= 1450; }

  private view(now: number): BreathView | undefined {
    if (this.state !== 'wind' && this.state !== 'fire' && this.state !== 'recover') return;
    const { x, y, direction } = this.actor;
    const mouth = x + direction * 42;
    return { phase: this.state, age: this.age(now), x: mouth, y: y - 55, direction, ink: this.phase === 2,
      length: Math.min(this.phase === 2 ? INK_DRAGON.range : BREATH.range, Math.max(0, direction > 0 ? this.width - mouth : mouth)) };
  }

  hits(player: Actor, now: number) {
    if (this.state === 'knife') return this.knife.hits(now, player.body);
    if (this.spentHit) return false;
    if ((this.state === 'sumiRush' || this.state === 'sumiRecover' && now === this.since) && this.mukhwaPlan &&
      mukhwaHits(this.mukhwaPlan, this.mukhwaHitFrom, this.mukhwaHitTo, player.body)) {
      this.spentHit = true;
      return true;
    }
    if ((this.state === 'tailAir' || this.state === 'tailLand' && now === this.since) && this.tailPlan &&
      tailHits(this.tailPlan, this.tailHitFrom, this.tailHitTo, player.body)) {
      this.spentHit = true;
      return true;
    }
    const view = this.view(now);
    if (!view || !breathHits(view, player.body)) return false;
    this.spentHit = true;
    return true;
  }

  hitDirection(player: Actor) {
    if (this.state === 'knife') return Math.sign(player.x - (this.knife.impact?.x ?? this.actor.x)) || this.actor.direction;
    if ((this.state === 'sumiRush' || this.state === 'sumiRecover') && this.mukhwaPlan) return this.mukhwaPlan.direction;
    return this.state === 'tailAir' || this.state === 'tailLand'
      ? Math.sign(player.x - this.actor.x) || this.actor.direction : this.actor.direction;
  }

  draw(now: number, reducedMotion: boolean, playing = true) {
    const age = this.age(now), e = this.actor;
    let sx = 1, sy = 1, lean = 0;
    if (this.state === 'knife') {
      const pose = this.knife.pose(now);
      this.maiden.setTexture(DRAGON_KNIFE_THROW_TEXTURE, (this.phase === 2 ? 3 : 0) + pose.frame);
      sx = pose.sx; sy = pose.sy;
    } else if (this.state === 'sumiWind' || this.state === 'sumiRush' || this.state === 'sumiRecover') {
      this.maiden.setTexture(MUKHWA_CAST_TEXTURE, this.state === 'sumiWind' ? 0 : this.state === 'sumiRush' ? 1 : 2);
      sx += this.state === 'sumiRush' ? .025 : 0;
      sy += this.state === 'sumiWind' ? Math.min(1, age / MUKHWA.wind) * .025 : 0;
    } else if (this.state === 'awakening') {
      this.maiden.setTexture(DRAGON_INK_TEXTURE, age < INK_DRAGON.burst ? 10 : 0);
      const stand = Phaser.Math.Clamp((age - INK_DRAGON.burst) / 450, 0, 1);
      sy += Math.sin(stand * Math.PI) * .06;
    } else if (this.state === 'tailWind') {
      this.maiden.setTexture(this.tailTexture, 0);
      const coil = Math.min(1, age / TAIL.wind);
      sx += coil * .07; sy -= coil * .07; lean = -e.direction * coil * 5;
    } else if (this.state === 'tailAir') {
      this.maiden.setTexture(this.tailTexture, tailFrame(age));
      sx += age < 110 ? .09 : 0; sy -= age < 110 ? .04 : 0;
    } else if (this.state === 'tailLand') {
      this.maiden.setTexture(age < 230 ? this.tailTexture : this.baseTexture, age < 230 ? 5 : 8);
      const squash = Math.exp(-age / 110);
      sx += .14 * squash; sy -= .12 * squash;
    } else if (this.state === 'wind') {
      this.maiden.setTexture(this.breathTexture, 0);
      const charge = Math.min(1, age / BREATH.wind);
      sx -= charge * .035; sy += charge * .04; lean = -e.direction * charge * 4;
    } else if (this.state === 'fire') {
      this.maiden.setTexture(this.breathTexture, 1);
      sx += .025; sy -= .015;
      lean = -e.direction * (reducedMotion ? 1 : 2 + Math.sin(age / 22) * 1.2);
    } else if (this.state === 'recover') {
      this.maiden.setTexture(this.breathTexture, 2);
      sy -= .025 * (1 - Math.min(1, age / BREATH.recover));
    } else if (this.state === 'idle' && now - this.hurtAt < 150) {
      this.maiden.stop().setTexture(this.baseTexture, 9);
    } else if (this.state === 'idle') {
      if (!this.maiden.anims.isPlaying) this.maiden.setTexture(this.baseTexture).play(this.animations.idle);
      const breath = reducedMotion ? 0 : Math.sin(now / 650) * .006;
      sx -= breath * .4; sy += breath;
    }
    this.maiden.setPosition(e.x + lean, e.y).setScale(e.scale * sx, e.scale * sy).setFlipX(e.direction < 0);
    if (now - this.hurtAt < 85) this.maiden.setTint(0xffd69b); else this.maiden.clearTint();
    this.breath.draw(playing ? this.view(now) : undefined, now);
    let tailView: TailView | undefined;
    if (playing && this.tailPlan && (this.state === 'tailWind' || this.state === 'tailAir' || this.state === 'tailLand')) {
      tailView = { phase: this.state, age, plan: this.tailPlan };
    }
    if (!playing || this.state === 'dead' || this.state === 'fallen' || this.state === 'awakening') this.tail.clear();
    else this.tail.draw(tailView, now);
    const auraStage = this.state === 'fallen' ? 'fallen' : this.state === 'awakening' ? 'awakening'
      : this.phase === 2 ? this.state === 'dead' ? 'dead' : 'active' : undefined;
    this.awakening.draw(auraStage ? { stage: auraStage, age: now - this.since, x: e.x, y: e.y } : undefined, now);
    let mukhwaView: MukhwaView | undefined;
    if (playing && this.mukhwaPlan && (this.state === 'sumiWind' || this.state === 'sumiRush' || this.state === 'sumiRecover')) {
      mukhwaView = { phase: this.state, age, plan: this.mukhwaPlan };
    }
    this.mukhwa.draw(mukhwaView, now);
    if (!playing || this.state === 'dead' || this.state === 'fallen' || this.state === 'awakening') this.knife.clear();
    this.knife.draw(now, this.actor, playing);
  }

  surfaceY(x: number, feet: number, floor: number) {
    return this.platforms.reduce((surface, platform) => {
      const body = platform.body as Phaser.Physics.Arcade.StaticBody;
      return x >= body.left && x <= body.right && body.top >= feet - 2 ? Math.min(surface, body.top) : surface;
    }, floor);
  }
}
