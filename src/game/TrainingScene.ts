import Phaser from 'phaser';
import { CHARACTER, timedFrame } from './assets.ts';
import { PlayerController } from './controller.ts';
import type { PlayerEvent } from './controller.ts';
import { COMBO } from './combat.ts';
import type { ComboStep } from './combat.ts';
import { GameInput } from './input.ts';
import { GroundDust } from './groundDust.ts';
import { renderSwingArc } from './swingArc.ts';
import { drawShuriken, ShurikenSystem } from './throwing.ts';
import { buildScenery } from './scenery.ts';
import { groundBelow } from './world.ts';
import { selectedMap } from './maps.ts';
import type { GameMap } from './maps.ts';
import { VILLAGE_TEXTURES } from './villageAssets.ts';
import { MOMO_ANIMATIONS } from './npcAssets.ts';
import { buildVillage } from './villageScenery.ts';
import type { VillageView } from './villageScenery.ts';
import { PixelLighting } from './pixelLighting.ts';
import type { DialogueContext } from './dialogue.ts';

interface Hud {
  loading: HTMLElement;
  action: HTMLElement;
  hits: HTMLElement;
  hint: HTMLElement;
  pause: HTMLElement;
  help: HTMLElement;
  helpButton: HTMLButtonElement;
  pauseButton: HTMLButtonElement;
  error: HTMLElement;
}

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; duration: number; size: number; color: number;
}

interface Target {
  x: number; sprite: Phaser.GameObjects.Image; health: number;
  reaction: number; broken: number; lastAttack: number; direction: number;
}

interface ImpactSlash {
  target: Target; localY: number; direction: number; life: number; stage: ComboStep;
}

const FIXED_STEP = 1 / 120;
const ACTION_LABELS = { idle: '대기', walk: '걷기', run: '달리기', jump: '점프', slash: '베기', throw: '표창 투척' };

export class TrainingScene extends Phaser.Scene {
  readonly player: PlayerController;
  readonly map: GameMap;
  paused = false;
  ready = false;
  dialogueActive = false;
  npcTalking = false;
  private readonly controls: GameInput;
  private readonly hud: Hud;
  private actor!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Ellipse;
  private effects!: Phaser.GameObjects.Graphics;
  private projectileEffects!: Phaser.GameObjects.Graphics;
  private readonly shurikens = new ShurikenSystem();
  private slashEffects!: Phaser.GameObjects.Graphics;
  private swingEffects!: Phaser.GameObjects.Graphics;
  private swingArc: ReturnType<typeof renderSwingArc> = null;
  private impactSlashes: ImpactSlash[] = [];
  private impactSlashCount = 0;
  private groundEffects!: Phaser.GameObjects.Graphics;
  private readonly groundDust = new GroundDust();
  private vitals!: Phaser.GameObjects.Graphics;
  private lanternLights: Phaser.GameObjects.Image[] = [];
  private villageView?: VillageView;
  private pixelLighting?: PixelLighting;
  private targets: Target[] = [];
  private particles: Particle[] = [];
  private accumulator = 0;
  private previousX: number;
  private previousY: number;
  private cameraX = 0;
  private cameraY = 0;
  private lookAhead = 0;
  private elapsed = 0;
  private idleTime = 0;
  private strideDistance = 0;
  private stepDistance = 0;
  private hitStop = 0;
  private shake = 0;
  private hitCount = 0;
  private hitNotice = 0;
  private hudClock = 0;
  private currentAction: keyof typeof CHARACTER = 'idle';
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(controls: GameInput, hud: Hud, map: GameMap = selectedMap()) {
    super('TrainingGround');
    this.map = map;
    this.player = new PlayerController(map.surfaces, map.width, map.spawn);
    this.previousX = map.spawn.x; this.previousY = map.spawn.y;
    this.controls = controls;
    this.hud = hud;
  }

  preload(): void {
    if (this.map.id === 'village') {
      for (const texture of VILLAGE_TEXTURES) this.load.image(texture.key, texture.url);
      for (const asset of Object.values(MOMO_ANIMATIONS)) this.load.spritesheet(asset.key, asset.url, {
        frameWidth: asset.data.frameWidth, frameHeight: asset.data.frameHeight,
      });
    }
    for (const [key, asset] of Object.entries(CHARACTER)) {
      this.load.spritesheet(key, asset.url, { frameWidth: asset.data.frameWidth, frameHeight: asset.data.frameHeight });
    }
    this.load.on('loaderror', (file: { key: string }) => {
      this.hud.error.hidden = false;
      this.hud.error.textContent = `캐릭터 에셋을 불러오지 못했어요. 새로고침해 주세요. (${file.key})`;
    });
  }

  create(): void {
    this.cameras.main.roundPixels = true;
    if (this.map.id === 'village') this.villageView = buildVillage(this);
    this.lanternLights = this.villageView?.lights ?? buildScenery(this).lights;
    this.shadow = this.add.ellipse(this.map.spawn.x, this.map.spawn.y, 22, 5, 0x101827, 0.45).setDepth(4);
    this.actor = this.add.sprite(this.map.spawn.x, this.map.spawn.y, 'idle', 0).setOrigin(0.5, 92 / 96).setDepth(10);
    if (this.villageView) this.pixelLighting = new PixelLighting(this, this.villageView, this.map.width);
    this.effects = this.add.graphics().setDepth(18);
    this.projectileEffects = this.add.graphics().setDepth(13);
    this.slashEffects = this.add.graphics().setDepth(19);
    this.swingEffects = this.add.graphics().setDepth(12);
    this.groundEffects = this.add.graphics().setDepth(8);
    this.vitals = this.add.graphics().setDepth(15);
    this.targets = this.map.targets.map(x => {
      this.add.ellipse(x, 304, 27, 6, 0x121b2c, 0.4).setDepth(2);
      return { x, sprite: this.add.image(x, 304, 'training-dummy').setOrigin(0.5, 1).setDepth(5), health: 4, reaction: 0, broken: 0, lastAttack: -1, direction: 1 };
    });
    this.ready = true;
    this.hud.loading.style.opacity = '0';
    window.setTimeout(() => { this.hud.loading.hidden = true; }, 350);
    if (import.meta.env.DEV) window.__seolwol = {
      snapshot: () => this.snapshot(),
      setLighting: enabled => this.pixelLighting?.setEnabled(enabled),
    };
  }

  dialogueContext(): DialogueContext | null {
    const child = this.villageView?.residents.find(item => item.id === 'pink-rabbit-child');
    if (!this.ready || !child) return null;
    const state = this.player.state;
    const camera = this.cameras.main;
    const x = Math.floor(camera.scrollX), y = Math.floor(camera.scrollY);
    return {
      canStart: !this.paused && state.grounded && !state.attack && !state.throwAction && Math.abs(state.x - child.sprite.x) <= 70,
      paused: this.paused,
      player: { x: this.actor.x - x, top: this.actor.y - 80 - y },
      child: { x: child.sprite.x - x, top: child.groundY - child.visibleHeight - y },
    };
  }

  setDialogueActive(value: boolean): void {
    if (this.dialogueActive === value) return;
    this.dialogueActive = value;
    this.controls.clear(); this.accumulator = 0;
    if (value) {
      this.player.haltGroundMotion();
      this.previousX = this.player.state.x; this.previousY = this.player.state.y;
      this.shake = 0;
    }
  }

  setPaused(value: boolean): void {
    this.paused = value;
    if (!this.ready) return;
    this.accumulator = 0;
    this.controls.clear();
    this.hud.pause.hidden = !value;
    this.hud.help.hidden = true;
    this.hud.helpButton.setAttribute('aria-expanded', 'false');
    this.hud.pauseButton.setAttribute('aria-label', value ? '이어서 하기' : '일시정지');
  }

  resetPlayer(): void {
    this.player.reset();
    this.controls.clear();
    this.previousX = this.map.spawn.x;
    this.previousY = this.map.spawn.y;
    this.cameraX = 0;
    this.cameraY = 0;
    this.lookAhead = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.hitCount = 0;
    this.hitNotice = 0;
    this.idleTime = 0;
    this.strideDistance = 0;
    this.stepDistance = 0;
    this.groundDust.clear();
    this.particles = [];
    this.shurikens.clear();
    this.impactSlashes = [];
    this.swingArc = null;
    this.impactSlashCount = 0;
    for (const target of this.targets) {
      target.health = 4; target.reaction = 0; target.broken = 0; target.lastAttack = -1;
    }
    this.setPaused(false);
  }

  snapshot() {
    const state = this.player.state;
    return {
      mapId: this.map.id, mapWidth: this.map.width,
      residentFeet: this.villageView?.residents.map(item=>({id:item.id,x:item.sprite.x,feetY:item.sprite.y+item.footY-item.sprite.displayOriginY,groundY:item.groundY,shadowY:item.shadow.y}))??[],
      namedResidents: this.villageView?.residents.filter(item=>item.named).map(item=>({
        id:item.id,x:item.sprite.x,y:item.sprite.y,texture:item.sprite.texture.key,
        scaleX:item.sprite.scaleX,scaleY:item.sprite.scaleY,visibleHeight:item.visibleHeight,
        feetY:item.sprite.y+item.footY-item.sprite.displayOriginY,groundY:item.groundY,
        shadowY:item.shadow.y,
        frame:Number(item.sprite.frame.name),
        facing:item.sprite.flipX?-1:1,
        roam:item.roam?{...item.roam.state,minX:item.roam.config.minX,maxX:item.roam.config.maxX,homeX:item.roam.config.homeX}:null,
      }))??[],
      lighting: { sources: this.villageView?.lightSources.length ?? 0, occluders: this.villageView?.occluders.length ?? 0, dynamicShadows: false, ...this.pixelLighting?.snapshot() },
      ready: this.ready, paused: this.paused, dialogueActive: this.dialogueActive, worldTime: this.elapsed, x: state.x, y: state.y,
      vx: state.vx, vy: state.vy, facing: state.facing, grounded: state.grounded,
      jumpHold: state.jumpHold, airJumpsRemaining: state.airJumpsRemaining,
      airTime: state.airTime, landTimer: state.landTimer,
      renderY: this.actor?.y, animation: this.currentAction,
      frame: Number(this.actor?.frame.name ?? 0), attackTime: state.attack?.time ?? null,
      attackId: state.attack?.id ?? null, comboStep: state.comboStep,
      attackStage: state.attack?.stage ?? null, queuedAttacks: state.attack?.queued ?? 0,
      throwTime: state.throwAction?.time ?? null,
      shurikens: { emitted: this.shurikens.emitted, active: this.shurikens.projectiles.map(item => ({ x: item.x, y: item.y, facing: item.facing })) },
      swingArc: this.swingArc,
      hits: this.hitCount, cameraX: this.cameraX, cameraY: this.cameraY,
      groundParticles: { active: this.groundDust.particles.length, bursts: { ...this.groundDust.bursts } },
      impactSlashes: { emitted: this.impactSlashCount, active: this.impactSlashes.map(slash => ({ targetX: slash.target.x, direction: slash.direction, stage: slash.stage })) },
      targets: this.targets.map(target => ({ x: target.x, health: target.health })),
    };
  }

  private burst(x: number, y: number, count: number, hit = false): void {
    for (let index = 0; index < count; index++) {
      const duration = hit ? 0.16 + Math.random() * 0.18 : 0.17 + Math.random() * 0.15;
      this.particles.push({
        x, y, vx: (Math.random() - 0.5) * (hit ? 180 : 60),
        vy: -15 - Math.random() * (hit ? 100 : 28),
        life: duration, duration, size: hit && index % 3 === 0 ? 3 : 1,
        color: hit ? [0xd92b4d, 0xff637a, 0xffc2c7][index % 3] : 0xaaa3a9,
      });
    }
  }

  private handleEvents(events: PlayerEvent[]): void {
    const state = this.player.state;
    for (const event of events) {
      if (event.type === 'throwRelease') this.shurikens.spawn(event.x, event.y, event.facing);
      if (event.type === 'jump' && !event.airborne) {
        this.groundDust.emit(this.map.surfaces, 'jump', state.x, state.jumpOriginY, state.facing, state.vx);
        this.stepDistance = 0;
      }
      if (event.type === 'land') {
        this.groundDust.emit(this.map.surfaces, 'land', state.x, state.y, state.facing, state.vx, event.impact);
        if (event.impact > 360) this.shake = Math.max(this.shake, 0.45);
      }
      if (event.type === 'respawn') {
        this.previousX = state.x; this.previousY = state.y;
        this.cameraX = 0; this.cameraY = 0; this.accumulator = 0;
        this.groundDust.clear(); this.stepDistance = 0;
        this.impactSlashes = [];
        this.shurikens.clear();
        this.burst(state.x, state.y - 28, 12);
      }
    }
  }

  private damageTarget(target: Target, facing: number): void {
    target.health--;
    target.reaction = 0.24;
    target.direction = facing;
    if (target.health === 0) target.broken = 0.8;
    this.hitCount++;
    this.hitNotice = 1.4;
  }

  private updateShurikens(): void {
    const targets = this.targets.flatMap((target, id) => target.broken || !target.health ? [] : [{ id, x: target.x - 13, y: 244, width: 26, height: 60 }]);
    for (const impact of this.shurikens.step(FIXED_STEP, targets, this.map.surfaces)) {
      if (impact.targetId !== null) {
        const target = this.targets[impact.targetId];
        this.damageTarget(target, target.x >= impact.x ? 1 : -1);
        this.hitStop = 0.025;
        this.shake = this.reducedMotion ? 0 : 0.5;
      }
      this.burst(impact.x, impact.y, 8, true);
    }
  }

  private checkAttack(): void {
    const state = this.player.state;
    const bounds = this.player.attackBounds();
    if (!bounds || !state.attack) return;
    for (const target of this.targets) {
      if (target.broken > 0 || target.lastAttack === state.attack.id) continue;
      const overlap = bounds.x < target.x + 13 && bounds.x + bounds.width > target.x - 13 && bounds.y < 304 && bounds.y + bounds.height > 244;
      if (!overlap) continue;
      target.lastAttack = state.attack.id;
      this.damageTarget(target, state.attack.facing);
      const timing = COMBO[state.attack.stage];
      this.hitStop = timing.hitStop;
      this.shake = this.reducedMotion ? 0 : timing.shake;
      this.impactSlashes.push({
        target, localY: Phaser.Math.Clamp(state.y - 38, 250, 290) - target.sprite.y,
        direction: state.attack.facing, life: 0.3, stage: state.attack.stage,
      });
      this.impactSlashCount++;
      this.burst(target.x - 8 * state.attack.facing, Math.max(252, state.y - 43), state.attack.stage === 3 ? 20 : 13, true);
    }
  }

  private visualFrame(dt: number): { key: keyof typeof CHARACTER; frame: number } {
    const state = this.player.state;
    if (state.throwAction) return { key: 'throw', frame: timedFrame(CHARACTER.throw.data.frames, state.throwAction.time * 1000, false) };
    if (state.attack) {
      const frames = COMBO[state.attack.stage].frames;
      return { key: 'slash', frame: frames[timedFrame(frames, state.attack.time * 1000, false)].index };
    }
    if (!state.grounded) {
      let frame = 2;
      if (state.airJumpsRemaining === 0 && state.airTime < 0.065) frame = 2;
      else if (state.airTime < 0.025) frame = 0;
      else if (state.airTime < 0.065) frame = 1;
      else if (Math.abs(state.vy) < 50) frame = 3;
      // Keep the falling pose until collision confirms contact, regardless of airtime.
      else if (state.vy > 0) frame = 4;
      return { key: 'jump', frame };
    }
    if (state.landTimer > 0) return { key: 'jump', frame: 6 };
    if (Math.abs(state.vx) > 8) {
      const key = Math.abs(state.vx) > 137 ? 'run' : 'walk';
      const distancePerCycle = key === 'run' ? 104 : 64;
      return { key, frame: Math.floor(this.strideDistance / distancePerCycle * 8) % 8 };
    }
    this.idleTime += dt * 1000;
    return { key: 'idle', frame: timedFrame(CHARACTER.idle.data.frames, this.idleTime, true) };
  }

  private renderPlayer(dt: number): void {
    const state = this.player.state;
    const blend = this.hitStop > 0 ? 1 : Math.min(1, this.accumulator / FIXED_STEP);
    const x = Phaser.Math.Linear(this.previousX, state.x, blend);
    // Contact poses must share the collision baseline, not the previous airborne position.
    const y = state.grounded ? state.y : Phaser.Math.Linear(this.previousY, state.y, blend);
    const visual = this.visualFrame(dt);
    if (visual.key !== 'idle') this.idleTime = 0;
    this.currentAction = visual.key;
    this.actor.setTexture(visual.key, visual.frame).setOrigin(0.5, 92 / 96);
    this.actor.setPosition(x, y).setFlipX((state.attack?.facing ?? state.facing) < 0);
    this.swingArc = renderSwingArc(this.swingEffects, state.attack, x, y);
    const floor = groundBelow(x, y, this.map.surfaces);
    const elevation = Math.max(0, floor - y);
    this.shadow.setPosition(x, floor + 1).setAlpha(Math.max(0.09, 0.4 - elevation * 0.003)).setScale(Math.max(0.5, 1 - elevation * 0.004), 1);
  }

  private renderImpactSlashes(dt: number): void {
    const graphics = this.slashEffects;
    graphics.clear();
    for (const slash of this.impactSlashes) {
      slash.life -= dt;
      if (slash.life <= 0) continue;
      const age = 0.3 - slash.life;
      const reveal = Math.min(1, age / 0.04 + 0.3);
      const alpha = Math.pow(slash.life / 0.3, 0.65);
      const angle = slash.target.sprite.rotation;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const sweep = slash.direction * (slash.stage === 2 ? -1 : 1);
      const finishing = slash.stage === 3;
      // Integer stamps follow the struck body's rotation while staying on the pixel grid.
      for (let index = 0; index <= 36 * reveal; index++) {
        if (age > 0.23 && index % 5 === 0) continue;
        const t = index / 36;
        const localX = sweep * ((t - 0.5) * (finishing ? 40 : 24) + Math.sin(t * Math.PI) * 2);
        const localY = slash.localY + (0.5 - t) * (finishing ? 28 : 36);
        const x = Math.round(slash.target.sprite.x + localX * cosine - localY * sine);
        const y = Math.round(slash.target.sprite.y + localX * sine + localY * cosine);
        const width = Math.max(1, Math.round(Math.sin(t * Math.PI) * (finishing ? 6 : 4)));
        graphics.fillStyle(0x821b3c, alpha * 0.65);
        graphics.fillRect(x - width - 1, y, width * 2 + 2, 2);
        graphics.fillStyle(0xef3155, alpha);
        graphics.fillRect(x - Math.ceil(width / 2), y - 1, width + 1, 2);
        graphics.fillStyle(age < 0.07 ? 0xffd6df : 0xff8498, alpha);
        graphics.fillRect(x, y - 1, 1, 1);
      }
      // Two short red fragments accent the ends of the cut.
      for (const side of [-1, 1]) {
        const distance = 19 + age * 27;
        const x = Math.round(slash.target.sprite.x + side * sweep * distance * (finishing ? 1 : 0.75) - slash.localY * sine);
        const y = Math.round(slash.target.sprite.y + slash.localY * cosine - side * distance);
        graphics.fillStyle(0xff4d70, alpha * 0.8);
        graphics.fillRect(x, y, 2, Math.max(1, Math.round(4 * slash.life / 0.3)));
      }
    }
    this.impactSlashes = this.impactSlashes.filter(slash => slash.life > 0);
  }

  private renderEffects(dt: number): void {
    this.projectileEffects.clear();
    const blend = this.hitStop > 0 ? 1 : Math.min(1, this.accumulator / FIXED_STEP);
    for (const projectile of this.shurikens.projectiles) {
      drawShuriken(this.projectileEffects, Phaser.Math.Linear(projectile.previousX, projectile.x, blend), projectile.y, projectile.age, projectile.facing);
    }
    this.groundDust.update(dt);
    this.groundEffects.clear();
    for (const particle of this.groundDust.particles) {
      const remaining = Math.max(0, particle.life / particle.duration);
      const x = Math.round(particle.x);
      const y = Math.round(particle.y);
      if (particle.chip) {
        this.groundEffects.fillStyle(particle.color, remaining * 0.9);
        this.groundEffects.fillRect(x, y - particle.size, particle.size, particle.size);
      } else {
        const width = Math.round(particle.size * (1 + (1 - remaining) * 0.55));
        const height = Math.max(2, Math.round(width * 0.5));
        this.groundEffects.fillStyle(particle.color, remaining * remaining * 0.52);
        // Stepped clusters keep the powder pixelated without a blurred glow.
        this.groundEffects.fillRect(x - Math.floor(width / 2), y - height + 1, width, height - 1);
        this.groundEffects.fillRect(x - Math.floor(width / 2) + 1, y - height, Math.max(1, width - 2), 1);
      }
    }
    this.effects.clear();
    for (const particle of this.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 165 * dt;
      this.effects.fillStyle(particle.color, Math.max(0, particle.life / particle.duration) * 0.8);
      this.effects.fillRect(Math.round(particle.x), Math.round(particle.y), particle.size, 1);
    }
    this.particles = this.particles.filter(particle => particle.life > 0);
    if (!this.reducedMotion) {
      this.effects.fillStyle(0xd6b9a1, 0.34);
      for (let index = 0; index < 14; index++) {
        const x = this.cameraX - 20 + ((index * 61 + this.elapsed * 3) % 700);
        const y = 163 + Math.sin(this.elapsed * 0.5 + index * 2) * 15 + index % 4 * 21;
        this.effects.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    }
    this.vitals.clear();
    for (const target of this.targets) {
      target.reaction = Math.max(0, target.reaction - dt);
      target.broken = Math.max(0, target.broken - dt);
      if (!target.health && !target.broken) target.health = 4;
      target.sprite.setRotation(Math.sin(target.reaction * 38) * target.reaction * 0.5 * target.direction);
      target.sprite.setAlpha(target.broken ? 0.35 : 1);
      if (target.reaction > 0.18) target.sprite.setTintFill(0xffefd5);
      else target.sprite.clearTint();
      if (target.health < 4 && !target.broken) {
        for (let index = 0; index < 4; index++) {
          this.vitals.fillStyle(index < target.health ? 0xdba4a1 : 0x3a3448, 0.8);
          this.vitals.fillRect(target.x - 9 + index * 5, 229, 3, 2);
        }
      }
    }
    this.renderImpactSlashes(dt);
    if (this.villageView) this.villageView.update(this.elapsed,dt,{talking:this.npcTalking,playerX:this.player.state.x});
    else this.lanternLights.forEach((light, index) => light.setAlpha(0.78 + Math.sin(this.elapsed * 2.2 + index * 1.7) * 0.12));
  }

  update(_time: number, delta: number): void {
    if (!this.ready || this.paused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.elapsed += dt;
    this.hitNotice = Math.max(0, this.hitNotice - dt);
    if (this.dialogueActive) {
      this.accumulator = 0;
    } else if (this.hitStop > 0) {
      this.hitStop -= dt;
      this.accumulator = 0;
    } else {
      this.accumulator += dt;
      while (this.accumulator >= FIXED_STEP) {
        this.previousX = this.player.state.x;
        this.previousY = this.player.state.y;
        this.handleEvents(this.player.step(this.controls.consume(), FIXED_STEP));
        const state = this.player.state;
        const distance = Math.abs(state.vx) * FIXED_STEP;
        this.strideDistance += distance;
        if (state.grounded && Math.abs(state.vx) > 15) {
          this.stepDistance += distance;
          const running = Math.abs(state.vx) > 137;
          const stepLength = running ? 52 : 32;
          if (this.stepDistance >= stepLength) {
            this.stepDistance %= stepLength;
            this.groundDust.emit(this.map.surfaces, running ? 'run' : 'walk', state.x, state.y, Math.sign(state.vx), state.vx);
          }
        } else this.stepDistance = 0;
        this.checkAttack();
        this.updateShurikens();
        this.accumulator = Math.max(0, this.accumulator - FIXED_STEP);
        if (this.hitStop > 0) break;
      }
    }
    this.renderPlayer(this.hitStop > 0 ? 0 : dt);
    this.renderEffects(dt);
    const state = this.player.state;
    if (!this.dialogueActive) {
      this.lookAhead = Phaser.Math.Linear(this.lookAhead, state.vx * 0.3, 1 - Math.exp(-dt * 3.5));
      const targetX = Phaser.Math.Clamp(state.x - 268 + this.lookAhead, 0, this.map.width - 640);
      const trackingY = state.y > state.lastGroundY + 75 ? state.y : state.lastGroundY;
      const nearCanal = this.map.id === 'village' && this.map.surfaces.some(surface => surface.kind === 'bridge' && state.x > surface.x - 100 && state.x < surface.x + surface.width + 100);
      const targetY = Phaser.Math.Clamp(trackingY - (nearCanal ? 278 : 304), -110, 150);
      this.cameraX = Phaser.Math.Linear(this.cameraX, targetX, 1 - Math.exp(-dt * 6));
      this.cameraY = Phaser.Math.Linear(this.cameraY, targetY, 1 - Math.exp(-dt * 4));
    }
    this.shake = Math.max(0, this.shake - dt * 7);
    const shakeX = this.reducedMotion ? 0 : Math.sin(this.elapsed * 97) * this.shake;
    const shakeY = this.reducedMotion ? 0 : Math.cos(this.elapsed * 79) * this.shake * 0.45;
    this.cameras.main.setScroll(this.cameraX + shakeX, this.cameraY + shakeY);
    // Update after camera movement so the world-space light grid and foot shadows never drift.
    this.pixelLighting?.update(this.elapsed, this.actor, groundBelow(this.actor.x, this.actor.y, this.map.surfaces));
    this.hudClock += dt;
    if (this.hudClock > 0.08) {
      this.hudClock = 0;
      this.hud.action.textContent = state.attack ? `${state.attack.stage}격` : ACTION_LABELS[this.currentAction];
      const zone = [...this.map.zones].reverse().find(item => state.x >= item.from);
      const location = document.getElementById('location-label');
      if (location && zone) location.textContent = zone.name;
      this.hud.hits.textContent = `정타 ${this.hitCount}`;
      this.hud.hits.classList.toggle('visible', this.hitNotice > 0);
      this.hud.hint.classList.toggle('quiet', this.elapsed > 7);
    }
  }
}

declare global {
  interface Window {
    __seolwol?: { snapshot: () => ReturnType<TrainingScene['snapshot']>; setLighting: (enabled: boolean) => void };
  }
}
