import Phaser from 'phaser';
import { CHARACTER, FOX_MIKO_IDLE, FOX_MIKO_WALK, FOX_MIKO_RUN, FOX_MIKO_JUMP, FOX_MIKO_PORTRAIT, timedFrame } from './assets.ts';
import { NpcRoam } from './npcRoam.ts';
import { KohakuMovement } from './kohakuMovement.ts';
import { createSpiritTextures, spiritTexture, SPIRIT_FORM_TIME, SPIRIT_LIFETIME, SPIRIT_STRIKE } from './kohakuSpirit.ts';
import { BLUE_BLAST_DAMAGE, FOX_FIRE_DAMAGE, FoxFirePattern } from './foxFirePattern.ts';
import { FoxFireView } from './foxFireView.ts';
import { locomotionPose, movingMeleePose, strideAdvance } from './movingMelee.ts';
import { jumpFrame, jumpMeleePose } from './jumpMelee.ts';
import { movingThrowPose } from './movingThrow.ts';
import { MOVEMENT, PlayerController } from './controller.ts';
import type { PlayerEvent } from './controller.ts';
import { COMBO, SHURIKEN_DAMAGE, hitBoxesOverlap } from './combat.ts';
import type { ComboStep, HitBounds } from './combat.ts';
import { GameInput } from './input.ts';
import { GroundDust } from './groundDust.ts';
import { MovementEffects } from './movementEffects.ts';
import { WALL_JUMP_SHAFT, WALL_PRACTICE } from './wallPractice.ts';
import { GameSfx } from './gameSfx.ts';
import { DamageNumbers } from './damageNumbers.ts';
import { samplePlayerHurt } from './playerHurt.ts';
import { renderSwingArc } from './swingArc.ts';
import { drawShuriken, ShurikenSystem, THROW } from './throwing.ts';
import { ShurikenImpactEffects } from './shurikenImpactEffects.ts';
import type { AimPoint } from './throwing.ts';
import { buildScenery } from './scenery.ts';
import { groundBelow, surfaceAtFeet } from './world.ts';
import { isRainyVillage, MAPS, selectedMap } from './maps.ts';
import type { GameMap, MapConnection, MapExit } from './maps.ts';
import { BoundaryWalk, crossedExit, nearbyExit, WALK_OFFSCREEN_DISTANCE } from './mapTravel.ts';
import { buildPlain } from './plainScenery.ts';
import { BossEncounter, BOSS_WIDE_SHOT, TEST_BOSS } from './bossEncounter.ts';
import { applyCameraFrame, CameraFraming, cameraView, FOLLOW_SHOT, LOGICAL_VIEW } from './cameraFraming.ts';
import type { CameraShot } from './cameraFraming.ts';
import type { BossStart } from './bossEncounter.ts';
import { buildBossArena, drawPortal, preloadFoxShrine } from './bossScenery.ts';
import { TestZoneStands } from './testZones.ts';
import type { TestZone } from './testZones.ts';
import { QUEST_TEST_FLOOR } from './questTestFloor.ts';
import { buildQuestTestFloor } from './questTestScenery.ts';
import type { LocationQuest, QuestStage } from './locationQuest.ts';
import { MONSTERS } from './monsters.ts';
import type { MonsterDefinition, MonsterKind } from './monsters.ts';
import { monsterAttackPhase, stepMonsterAttack } from './monsterAttack.ts';
import type { MonsterAttack } from './monsterAttack.ts';
import { renderMonsterAttack } from './monsterAttackVisual.ts';
import chopDummyUrl from '../../assets/enemies/seolwol-chop-dummy-v1/chop-right-sheet.png?url';
import chopDummyArt from '../../assets/enemies/seolwol-chop-dummy-v1/chop-right.json';
import { VILLAGE_TEXTURES } from './villageAssets.ts';
import { MOMO_ANIMATIONS } from './npcAssets.ts';
import { buildVillage } from './villageScenery.ts';
import type { VillageView } from './villageScenery.ts';
import { PixelLighting } from './pixelLighting.ts';
import { LightTest } from './lightTest.ts';
import type { DialogueContext } from './dialogue.ts';
import { SACRED_SAKURA, VILLAGE_LAYERS } from './villageData.ts';

interface Hud {
  loading: HTMLElement;
  updateHealth: (current: number, instant?: boolean) => void;
  updateBoss: (fill: number | null, health?: number, trailHealth?: number) => void;
  setBossPortrait: (src: string) => void;
  updateObjective: (stage: QuestStage) => void;
  testZones: HTMLElement;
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
  wallDust?: true;
}

interface Target {
  x: number; sprite: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Ellipse; health: number;
  bounds: HitBounds; monster?: MonsterDefinition;
  kind?: MonsterKind;
  attack: MonsterAttack | null;
  reaction: number; broken: number; lastAttack: number; direction: number;
}

interface ImpactSlash {
  target: Target; localY: number; direction: number; life: number; stage: ComboStep;
}

const FIXED_STEP = 1 / 120;
const DUMMY_HEALTH = 4;
type CharacterAnimation = keyof typeof CHARACTER;

export class TrainingScene extends Phaser.Scene {
  readonly player: PlayerController;
  readonly map: GameMap;
  paused = false;
  ready = false;
  dialogueActive = false;
  npcTalking = false;
  traveling = false;
  private exitHint?: HTMLDivElement;
  private exitHintAlpha = 0;
  private testZones?: TestZoneStands;
  private renderQuestTriggers?: (nextTrigger: number) => void;
  private boundaryWalk?: { motion: BoundaryWalk; phase: 'out' | 'in'; finish: () => void };
  private readonly controls: GameInput;
  private readonly hud: Hud;
  private actor!: Phaser.GameObjects.Sprite;
  private hurtFlash!: Phaser.GameObjects.Sprite;
  private playerHurt: { at: number; direction: 1 | -1 } | null = null;
  private shadow!: Phaser.GameObjects.Ellipse;
  private effects!: Phaser.GameObjects.Graphics;
  private projectileEffects!: Phaser.GameObjects.Graphics;
  private aimEffects!: Phaser.GameObjects.Graphics;
  private aim: (AimPoint & { origin: AimPoint }) | null = null;
  private readonly shurikens = new ShurikenSystem();
  private readonly shurikenImpacts = new ShurikenImpactEffects(this);
  private slashEffects!: Phaser.GameObjects.Graphics;
  private swingEffects!: Phaser.GameObjects.Graphics;
  private swingArc: ReturnType<typeof renderSwingArc> = null;
  private impactSlashes: ImpactSlash[] = [];
  private impactSlashCount = 0;
  private groundEffects!: Phaser.GameObjects.Graphics;
  private readonly groundDust = new GroundDust();
  private movementEffects!: MovementEffects;
  private kohakuDashEffects?: MovementEffects;
  private advancedDashEffects?: MovementEffects;
  private wallDustTimer = 0;
  private readonly sfx = new GameSfx(this);
  private vitals!: Phaser.GameObjects.Graphics;
  private monsterEffects!: Phaser.GameObjects.Graphics;
  private damageNumbers!: DamageNumbers;
  private lanternLights: Phaser.GameObjects.Image[] = [];
  private villageView?: VillageView;
  private pixelLighting?: PixelLighting;
  private lightTest?: LightTest;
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
  private stridePhase = 0;
  private stepDistance = 0;
  private lastSwingSound = -1;
  private hitStop = 0;
  private shake = 0;
  private hitCount = 0;
  private hudClock = 0;
  private currentAction: CharacterAnimation = 'idle';
  private movingMelee: ReturnType<typeof movingMeleePose> = null;
  private jumpMelee: ReturnType<typeof jumpMeleePose> = null;
  private movingThrow: ReturnType<typeof movingThrowPose> = null;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly framing = new CameraFraming(this.reducedMotion);
  private readonly boss?: BossEncounter;
  private bossTarget?: Target;
  private bossPortrait = '';
  private bossStarted = false;
  private readonly foxFire = new FoxFirePattern();
  private foxFireView?: FoxFireView;
  private readonly foxPreview: boolean;
  private foxMiko?: Phaser.GameObjects.Image;
  private foxMikoShadow?: Phaser.GameObjects.Ellipse;
  private foxPreviewTime = 0;
  private foxRoam?: NpcRoam;
  private kohaku?: KohakuMovement;
  private spiritTarget?: Target;
  private spirit?: { motion: KohakuMovement; age: number };
  private copiedSpiritTarget?: Target;
  private copiedSpirit?: { motion: KohakuMovement; age: number };
  private advancedTarget?: Target;
  private advanced?: KohakuMovement;
  private readonly advancedFire = new FoxFirePattern(true);
  private advancedFireView?: FoxFireView;

  constructor(controls: GameInput, hud: Hud, map: GameMap = selectedMap(), private readonly options: {
    arrival?: MapConnection['arrival']; onExit?: (exit: MapConnection) => void; quest?: LocationQuest;
    bossStart?: BossStart; foxPreview?: boolean; foxMotion?: 'idle' | 'walk' | 'roam';
    onBossIntro?: (portrait: string, complete: () => void) => void;
  } = {}) {
    super('TrainingGround');
    this.map = map;
    this.foxPreview = map.id === 'boss' && options.foxPreview === true;
    if (map.id === 'boss' && !this.foxPreview) this.boss = new BossEncounter(options.bossStart ?? 'dialogue', this.reducedMotion);
    this.player = new PlayerController(map.surfaces, map.width, map.spawn);
    if (options.arrival) {
      const { x, y, facing } = options.arrival;
      Object.assign(this.player.state, { x, y, facing, jumpOriginY: y, lastGroundY: y });
    }
    this.previousX = this.player.state.x; this.previousY = this.player.state.y;
    this.cameraX = Phaser.Math.Clamp(this.previousX - 268, 0, map.width - 640);
    this.controls = controls;
    this.hud = hud;
  }

  preload(): void {
    if (this.map.id === 'boss') preloadFoxShrine(this);
    this.sfx.preload();
    MovementEffects.preload(this);
    ShurikenImpactEffects.preload(this);
    if (this.boss) FoxFireView.preload(this);
    for (const asset of [FOX_MIKO_IDLE, FOX_MIKO_WALK, FOX_MIKO_RUN, FOX_MIKO_JUMP]) {
      if (this.map.id !== 'boss' || this.textures.exists(asset.key)) continue;
      this.load.spritesheet(asset.key, asset.url, {
        frameWidth: asset.frameWidth, frameHeight: asset.frameHeight,
      });
    }
    const chopKey = MONSTERS.chopDummy.texture;
    if (this.map.monsters?.some(spawn => spawn.kind === 'chopDummy') && !this.textures.exists(chopKey)) {
      this.load.spritesheet(chopKey, chopDummyUrl, { frameWidth: chopDummyArt.frameWidth, frameHeight: chopDummyArt.frameHeight });
    }
    if (this.map.id === 'village') {
      for (const texture of VILLAGE_TEXTURES) if (!this.textures.exists(texture.key)) this.load.image(texture.key, texture.url);
      for (const asset of Object.values(MOMO_ANIMATIONS)) if (!this.textures.exists(asset.key)) this.load.spritesheet(asset.key, asset.url, {
        frameWidth: asset.data.frameWidth, frameHeight: asset.data.frameHeight,
      });
    }
    for (const [key, asset] of Object.entries(CHARACTER)) {
      if (this.textures.exists(key)) continue;
      this.load.spritesheet(key, asset.url, { frameWidth: asset.data.frameWidth, frameHeight: asset.data.frameHeight });
    }
    this.load.on('loaderror', (file: { key: string; type: string }) => {
      if (file.type === 'audio') return;
      this.hud.error.hidden = false;
      this.hud.error.textContent = `캐릭터 에셋을 불러오지 못했어요. 새로고침해 주세요. (${file.key})`;
    });
  }

  create(): void {
    this.cameras.main.roundPixels = true;
    if (this.map.id === 'village') this.villageView = buildVillage(this, this.reducedMotion, isRainyVillage());
    this.lanternLights = this.villageView?.lights ?? (this.map.id === 'boss' ? buildBossArena(this, this.map.width, this.boss?.start === 'trigger')
      : this.map.id === 'plain' ? buildPlain(this, this.map.width) : buildScenery(this)).lights;
    if (this.boss) {
      this.bossPortrait = FOX_MIKO_PORTRAIT;
      this.hud.setBossPortrait(this.bossPortrait);
    }
    if (this.map.id === 'plain') this.lightTest = new LightTest(this, this.reducedMotion);
    this.shadow = this.add.ellipse(this.map.spawn.x, this.map.spawn.y, 22, 5, 0x101827, 0.45).setDepth(4);
    this.actor = this.add.sprite(this.map.spawn.x, this.map.spawn.y, 'idle', 0).setOrigin(0.5, 92 / 96).setDepth(VILLAGE_LAYERS.play.depth);
    this.hurtFlash = this.add.sprite(0, 0, 'idle').setDepth(11).setTintFill(0xf5f2ff).setVisible(false);
    if (this.game.renderer.type === Phaser.CANVAS) this.hurtFlash.setBlendMode(Phaser.BlendModes.ADD);
    if (this.villageView) this.pixelLighting = new PixelLighting(this, this.villageView, this.map.width);
    this.effects = this.add.graphics().setDepth(18);
    this.projectileEffects = this.add.graphics().setDepth(13);
    this.aimEffects = this.add.graphics().setDepth(20);
    this.slashEffects = this.add.graphics().setDepth(19);
    this.swingEffects = this.add.graphics().setDepth(12);
    this.groundEffects = this.add.graphics().setDepth(8);
    this.movementEffects = new MovementEffects(this, this.reducedMotion);
    this.vitals = this.add.graphics().setDepth(15);
    this.monsterEffects = this.add.graphics().setDepth(16);
    this.damageNumbers = new DamageNumbers(this, this.reducedMotion);
    this.targets = [
      ...this.map.targets.map(x => this.addTarget(x, 304)),
      ...(this.map.monsters ?? []).map(({ x, y, kind }) => this.addTarget(x, y, kind)),
    ];
    if (this.boss) {
      this.bossTarget = this.addTarget(TEST_BOSS.x, TEST_BOSS.y, 'foxMiko');
      this.kohaku = new KohakuMovement(this.map.surfaces, TEST_BOSS);
      this.targets.push(this.bossTarget);
      createSpiritTextures(this.textures);
      createSpiritTextures(this.textures, true);
      this.spiritTarget = this.addSpiritTarget(false);
      this.copiedSpiritTarget = this.addSpiritTarget(false);
      this.advancedTarget = this.addSpiritTarget(true);
      this.kohakuDashEffects = new MovementEffects(this, this.reducedMotion);
      this.advancedDashEffects = new MovementEffects(this, this.reducedMotion);
      this.foxFireView = new FoxFireView(this, this.reducedMotion);
      this.advancedFireView = new FoxFireView(this, this.reducedMotion, true);
    }
    if (this.map.id === 'boss') {
      const { key, frameWidth, frameHeight, anchor, silhouetteHeight, visibleHeight } = FOX_MIKO_IDLE;
      this.foxMikoShadow = this.bossTarget?.shadow ?? this.add.ellipse(TEST_BOSS.x, TEST_BOSS.y, 22, 5, 0x101827, 0.4);
      this.foxMikoShadow.setDisplaySize(22, 5).setDepth(4);
      this.foxMiko = (this.bossTarget?.sprite ?? this.add.image(TEST_BOSS.x, TEST_BOSS.y, key, 0)).setTexture(key, 0)
        .setOrigin(anchor[0] / frameWidth, anchor[1] / frameHeight)
        .setScale(visibleHeight / silhouetteHeight).setFlipX(true).setDepth(VILLAGE_LAYERS.play.depth);
      if (!this.foxPreview || !this.options.foxMotion || this.options.foxMotion === 'roam') {
        this.foxRoam = new NpcRoam(TEST_BOSS.roam);
        this.foxRoam.state.facing = -1;
      }
    }
    this.createExits();
    this.syncCamera(0);
    const zones: TestZone[] = [];
    if (this.map.id === 'plain') {
      const adjustHealth = (amount: number) => () => {
        this.player.changeHealth(amount);
        this.hud.updateHealth(this.player.state.hp);
      };
      zones.push({
        title: '체력 테스트', x: 1560, groundY: this.map.spawn.y,
        stands: [
          { offsetX: -58, label: '체력 +10', color: 'jade', symbol: '+', press: adjustHealth(10) },
          { offsetX: 58, label: '체력 −10', color: 'rose', symbol: '−', press: adjustHealth(-10) },
        ],
      });
      zones.push({ title: '조명 테스트', x: 826, groundY: this.map.spawn.y, stands: [] });
      zones.push({ title: '벽 미끄러짐', x: WALL_PRACTICE.x + WALL_PRACTICE.width / 2,
        groundY: WALL_PRACTICE.y + WALL_PRACTICE.depth, stands: [] });
      const [leftWall, rightWall] = WALL_JUMP_SHAFT;
      zones.push({ title: '벽 점프', x: (leftWall.x + leftWall.width + rightWall.x) / 2,
        groundY: this.map.spawn.y, titleHeight: 64, stands: [] });
      const { deck, step, triggers } = QUEST_TEST_FLOOR;
      const center = deck.x + deck.width / 2;
      zones.push({
        title: '2층 · 퀘스트 테스트', titleHeight: 113, x: center, groundY: deck.y, stands: [],
        notes: triggers.map(({ x, label }, index) => ({ offsetX: x - center, height: 84, label: `${index + 1}. ${label}` })),
      }, {
        x: step.x + step.width / 2, groundY: step.y, stands: [],
        notes: [{ offsetX: 0, height: 9, label: 'W 길게 눌러 2층으로' }],
      });
      const dummy = this.targets.find(target => target.monster === MONSTERS.woodenDummy);
      if (dummy) {
        zones.push({
          x: dummy.x + 31, groundY: dummy.sprite.y,
          stands: [{
            offsetX: 0, label: '허수아비 부활', color: 'amber', symbol: '+',
            available: () => dummy.health === 0,
            press: () => this.resetTarget(dummy, this.player.state.attack?.id),
          }],
        });
      }
      this.renderQuestTriggers = buildQuestTestFloor(this, this.map.spawn.y);
      this.syncQuest();
    }
    const portal = this.map.portal;
    if (portal) {
      drawPortal(this, portal);
      zones.push({ x: portal.x, groundY: portal.y, title: portal.label, titleHeight: 111, stands: [],
        notes: [{ offsetX: 0, height: 92, label: 'E 입장' }] });
    }
    if (this.boss?.start === 'trigger') {
      const { x, y } = TEST_BOSS.trigger;
      zones.push({ x, groundY: y, stands: [], notes: [{ offsetX: 0, height: 88, label: '보스전 시작 표식' }] });
    }
    if (zones.length) {
      this.testZones = new TestZoneStands(this, this.hud.testZones, zones,
        () => this.ready && !this.paused && !this.traveling, () => this.playUiSound());
      this.testZones.sync(this.cameras.main);
    }
    this.renderPlayer(0);
    this.villageView?.reflections.update(0, this.actor);
    this.villageView?.rain?.update(0);
    this.pixelLighting?.update(0, this.actor, groundBelow(this.actor.x, this.actor.y, this.map.surfaces));
    this.ready = true;
    this.hud.updateHealth(this.player.state.hp, true);
    this.hud.loading.style.opacity = '0';
    window.setTimeout(() => { this.hud.loading.hidden = true; }, 350);
    if (import.meta.env.DEV) window.__seolwol = {
      snapshot: () => this.snapshot(),
      setLighting: enabled => {
        this.pixelLighting?.setEnabled(enabled);
        this.lightTest?.setEnabled(enabled);
      },
      setWaterReflections: enabled => this.villageView?.reflections.setEnabled(enabled),
    };
  }

  dialogueContext(): DialogueContext | null {
    const child = this.villageView?.residents.find(item => item.id === 'pink-rabbit-child');
    if (!this.ready || (!child && !this.boss)) return null;
    const state = this.player.state;
    const camera = this.cameras.main;
    const view = cameraView(camera);
    const zoom = LOGICAL_VIEW.width / view.width;
    const anchor = (x: number, top: number) => ({ x: (x - view.x) * zoom, top: (top - view.y) * zoom });
    return {
      canStart: Boolean(child && !this.paused && !this.traveling && state.grounded && !state.attack && !state.throwAction && Math.abs(state.x - child.sprite.x) <= 70),
      paused: this.paused,
      player: anchor(this.actor.x, this.actor.y - 80),
      child: child ? anchor(child.sprite.x, child.groundY - child.visibleHeight) : anchor(TEST_BOSS.x, TEST_BOSS.y - 66),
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
    this.testZones?.setPaused(value);
    this.accumulator = 0;
    this.controls.clear();
    this.hud.pause.hidden = !value;
    this.hud.pauseButton.hidden = value;
    this.hud.help.hidden = true;
    this.hud.helpButton.setAttribute('aria-expanded', 'false');
    if (value) {
      this.hud.pause.scrollTop = 0;
      this.hud.hits.hidden = this.hitCount === 0;
      this.hud.hits.textContent = `정타 ${this.hitCount}`;
    }
  }

  playUiSound(): void {
    if (this.ready) this.sfx.play('ui', 0.22);
  }

  enterPortal(): void {
    const portal = this.map.portal;
    const state = this.player.state;
    if (!portal || !this.options.onExit || !this.ready || this.paused || this.traveling || this.dialogueActive
      || !state.grounded || state.y !== portal.y || state.dash || Math.abs(state.x - portal.x) > 26) return;
    this.traveling = true;
    this.player.haltGroundMotion();
    this.movementEffects.clear();
    this.kohakuDashEffects?.clear();
    this.advancedDashEffects?.clear();
    this.playUiSound();
    this.options.onExit(portal);
  }

  private syncQuest(): void {
    const quest = this.options.quest;
    if (!quest) return;
    this.renderQuestTriggers?.(quest.nextTrigger);
    this.hud.updateObjective(quest.stage);
  }

  resetPlayer(): void {
    if (this.traveling) return;
    this.player.reset();
    this.playerHurt = null;
    this.hud.updateHealth(this.player.state.hp, true);
    this.controls.clear();
    this.previousX = this.map.spawn.x;
    this.previousY = this.map.spawn.y;
    this.cameraX = Phaser.Math.Clamp(this.map.spawn.x - 268, 0, this.map.width - 640);
    this.cameraY = 0;
    this.lookAhead = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.hitCount = 0;
    this.idleTime = 0;
    this.foxPreviewTime = 0;
    if (this.foxRoam) {
      this.foxRoam = new NpcRoam(TEST_BOSS.roam);
      this.foxRoam.state.facing = -1;
    }
    this.strideDistance = 0;
    this.stridePhase = 0;
    this.stepDistance = 0;
    this.groundDust.clear();
    this.movementEffects.clear();
    this.kohakuDashEffects?.clear();
    this.advancedDashEffects?.clear();
    this.wallDustTimer = 0;
    this.particles = [];
    this.shurikens.clear();
    this.shurikenImpacts.clear();
    this.foxFire.clear();
    this.damageNumbers.clear();
    this.impactSlashes = [];
    this.swingArc = null;
    this.impactSlashCount = 0;
    for (const target of this.targets) this.resetTarget(target);
    this.clearSpirit();
    this.clearAdvanced();
    if (this.kohaku) this.kohaku = new KohakuMovement(this.map.surfaces, TEST_BOSS);
    this.bossStarted = false;
    this.renderFoxMiko(0);
    this.options.quest?.reset();
    this.syncQuest();
    this.boss?.reset();
    this.setCameraShot(FOLLOW_SHOT, 0);
    this.syncCamera(0);
    this.hud.updateBoss(null);
    this.setPaused(false);
  }

  snapshot() {
    const state = this.player.state;
    const camera = this.cameras.main;
    const view = camera ? cameraView(camera) : null;
    return {
      mapId: this.map.id, mapWidth: this.map.width,
      boss: this.boss && this.bossTarget ? {
        start: this.boss.start, fill: this.boss.fill, health: this.bossTarget.health,
        trailHealth: this.boss.trailHealth(this.bossTarget.health),
      } : null,
      foxFire: this.boss ? { charge: this.foxFire.charge, fires: this.foxFire.fires.map(fire => ({ ...fire })),
        blueTarget: this.foxFire.blueTarget, blueFlight: this.foxFire.blueFlight, blueBlast: this.foxFire.blueBlast } : null,
      kohakuSpirit: this.spirit && this.spiritTarget ? {
        age: this.spirit.age, x: this.spiritTarget.x, y: this.spiritTarget.sprite.y,
        health: this.spiritTarget.health, motion: this.spirit.motion.motion,
        phase: monsterAttackPhase(this.spiritTarget.attack, SPIRIT_STRIKE),
        texture: this.spiritTarget.sprite.texture.key,
      } : null,
      kohakuAdvanced: this.advanced && this.advancedTarget ? {
        x: this.advanced.x, y: this.advanced.y, motion: this.advanced.motion,
        health: this.advancedTarget.health, texture: this.advancedTarget.sprite.texture.key,
        destination: this.advanced.destination,
        dash: this.advanced.dash ? { ...this.advanced.dash } : null,
        charge: this.advancedFire.charge, fires: this.advancedFire.fires.length,
        blueBlast: this.advancedFire.blueBlast ?? null,
        copiedSpirit: Boolean(this.copiedSpirit),
      } : null,
      foxMikoPreview: this.foxMiko ? {
        destination: this.kohaku?.destination ?? null,
        dash: this.kohaku?.dash ? { ...this.kohaku.dash } : null,
        dashCooldown: this.kohaku?.dashCooldown ?? 0,
        dashEffects: this.kohakuDashEffects?.snapshot().dashEffects ?? null,
        x: this.foxMiko.x, y: this.foxMiko.y, texture: this.foxMiko.texture.key,
        visibleHeight: FOX_MIKO_IDLE.visibleHeight, facing: this.foxMiko.flipX ? -1 : 1,
        frame: Number(this.foxMiko.frame.name),
        motion: this.bossStarted && this.kohaku ? this.kohaku.motion : this.foxMiko.texture.key === FOX_MIKO_WALK.key ? 'walk' : 'idle',
        landing: Boolean(this.bossStarted && this.kohaku?.motion !== 'air' && this.kohaku?.landingPose),
        shadowX: this.foxMikoShadow?.x,
        shadowY: this.foxMikoShadow?.y,
        roam: this.foxRoam ? { ...this.foxRoam.state, ...this.foxRoam.config } : null,
        bounds: this.bossTarget ? { ...this.bossTarget.bounds } : null,
        visible: this.foxMiko.visible,
        feetY: this.foxMiko.y + (FOX_MIKO_IDLE.anchor[1] - this.foxMiko.displayOriginY) * this.foxMiko.scaleY,
      } : null,
      sakura: this.villageView?.sakura.snapshot() ?? null,
      rain: this.villageView?.rain?.snapshot() ?? null,
      traveling: this.traveling,
      travelWalk: this.boundaryWalk?.phase ?? null,
      nearbyExit: nearbyExit(this.map, state.x)?.destination ?? null,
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
      lightTest: this.lightTest?.snapshot(this.actor.x, this.actor.y),
      ready: this.ready, paused: this.paused, dialogueActive: this.dialogueActive, worldTime: this.elapsed, x: state.x, y: state.y,
      vx: state.vx, vy: state.vy, facing: state.facing, grounded: state.grounded,
      jumpHold: state.jumpHold, airJumpsRemaining: state.airJumpsRemaining,
      airTime: state.airTime, landTimer: state.landTimer,
      renderX: this.actor?.x, renderY: this.actor?.y, renderFacing: this.actor?.flipX ? -1 : 1, animation: this.currentAction,
      frame: Number(this.actor?.frame.name ?? 0), attackTime: state.attack?.time ?? null,
      movingMelee: this.movingMelee, strideDistance: this.strideDistance, stridePhase: this.stridePhase, hitStop: this.hitStop,
      jumpMelee: this.jumpMelee,
      attackId: state.attack?.id ?? null, comboStep: state.comboStep,
      attackFacing: state.attack?.facing ?? null,
      attackStage: state.attack?.stage ?? null, queuedAttacks: state.attack?.queued ?? 0,
      throwTime: state.throwAction?.time ?? null,
      throwFacing: state.throwAction?.facing ?? null,
      queuedThrow: state.throwAction?.queued ?? false,
      movingThrow: this.movingThrow,
      aim: this.aim,
      dash: state.dash,
      dashCooldown: state.dashCooldown,
      ...this.movementEffects.snapshot(),
      shurikens: { emitted: this.shurikens.emitted, active: this.shurikens.projectiles.map(({ x, y, facing, directionX, directionY }) => ({ x, y, facing, directionX, directionY })) },
      shurikenImpacts: this.shurikenImpacts.snapshot(),
      swingArc: this.swingArc,
      hits: this.hitCount, cameraX: this.cameraX, cameraY: this.cameraY,
      cameraZoom: view ? LOGICAL_VIEW.width / view.width : 1, cameraView: view,
      groundParticles: { active: this.groundDust.particles.length, bursts: { ...this.groundDust.bursts } },
      wallSlide: state.wallSlide, wallDust: this.particles.filter(particle => particle.wallDust).length,
      impactSlashes: { emitted: this.impactSlashCount, active: this.impactSlashes.map(slash => ({ targetX: slash.target.x, direction: slash.direction, stage: slash.stage })) },
      damageNumbers: this.damageNumbers?.snapshot() ?? [],
      playerHp: state.hp,
      hurt: this.sampleHurt(),
      renderTexture: this.actor?.texture.key,
      targets: this.targets.filter(target => !target.monster).map(target => ({ x: target.x, health: target.health })),
      monsters: this.targets.flatMap(({ x, sprite, health, monster, kind, attack }) => monster ? [{
        kind, x, y: sprite.y, health, maxHealth: monster.maxHealth,
        frame: Number(sprite.frame.name), facing: sprite.flipX ? -1 : 1,
        phase: 'attack' in monster ? monsterAttackPhase(attack, monster.attack) : 'idle',
      }] : []),
    };
  }

  private createExits(): void {
    for (const exit of this.map.exits) {
      const left = exit.side === 'left';
      const edge = this.add.graphics().setDepth(110);
      // A restrained black veil only along a connected map edge.
      for (let offset = 0; offset < 72; offset += 2) {
        edge.fillStyle(0x000000, 0.2 * (1 - offset / 72) ** 1.7);
        edge.fillRect(left ? offset : this.map.width - offset - 2, -112, 2, 624);
      }
    }
    if (!this.map.exits.length) return;
    const hint = document.createElement('div');
    hint.id = 'map-exit-hint'; hint.className = 'map-exit-hint'; hint.style.opacity = '0';
    hint.setAttribute('role', 'status');
    document.querySelector('.game-shell')!.append(hint);
    this.exitHint = hint;
    const remove = () => hint.remove();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, remove);
    this.events.once(Phaser.Scenes.Events.DESTROY, remove);
  }

  private updateExits(dt: number): void {
    if (!this.exitHint) return;
    const exit = !this.npcTalking ? nearbyExit(this.map, this.player.state.x) : undefined;
    this.exitHintAlpha = Phaser.Math.Linear(this.exitHintAlpha, exit ? 0.55 : 0, 1 - Math.exp(-dt * 9));
    this.exitHint.style.opacity = String(this.exitHintAlpha < 0.01 ? 0 : this.exitHintAlpha);
    if (exit) {
      const destination = MAPS[exit.destination].name;
      const suffix = (destination.charCodeAt(destination.length - 1) - 0xac00) % 28;
      const caption = `${destination}${suffix === 0 || suffix === 8 ? '로' : '으로'} 이동`;
      const left = exit.side === 'left';
      this.exitHint.textContent = left ? `← ${caption}` : `${caption} →`;
      this.exitHint.dataset.side = exit.side;
      const view = cameraView(this.cameras.main);
      this.exitHint.style.left = `${((left ? 22 : this.map.width - 22) - view.x) / view.width * 100}%`;
      this.exitHint.style.top = `${(126 - view.y) / view.height * 100}%`;
    }
  }

  walkOut(side: MapExit['side']): Promise<void> {
    const to = side === 'left' ? -WALK_OFFSCREEN_DISTANCE : this.map.width + WALK_OFFSCREEN_DISTANCE;
    return this.startBoundaryWalk(this.player.state.x, to, 'out');
  }

  walkIn(arrival: MapExit['arrival']): Promise<void> {
    const from = arrival.facing === 1 ? -WALK_OFFSCREEN_DISTANCE : this.map.width + WALK_OFFSCREEN_DISTANCE;
    return this.startBoundaryWalk(from, arrival.x, 'in');
  }

  private startBoundaryWalk(from: number, to: number, phase: 'out' | 'in'): Promise<void> {
    this.traveling = true;
    this.playerHurt = null;
    this.hurtFlash.setVisible(false);
    this.controls.clear(); this.accumulator = 0;
    this.hitStop = 0; this.shake = 0;
    this.player.state.attack = null; this.player.state.throwAction = null;
    this.player.state.dash = null;
    this.movementEffects.clear();
    this.kohakuDashEffects?.clear();
    this.advancedDashEffects?.clear();
    this.player.state.comboStep = 0; this.player.state.comboTimer = 0;
    this.player.state.jumpBuffer = 0; this.player.state.landTimer = 0;
    this.shurikens.clear();
    this.shurikenImpacts.clear();
    this.damageNumbers.clear();
    if (this.exitHint) this.exitHint.style.opacity = '0';
    if (this.reducedMotion) return Promise.resolve();
    const motion = new BoundaryWalk(from, to);
    Object.assign(this.player.state, { x: from, vx: motion.facing * MOVEMENT.walkSpeed, vy: 0, grounded: true, facing: motion.facing });
    this.previousX = from; this.previousY = this.player.state.y;
    this.renderPlayer(0);
    return new Promise(resolve => { this.boundaryWalk = { motion, phase, finish: resolve }; });
  }

  private updateBoundaryWalk(dt: number): void {
    const walk = this.boundaryWalk;
    if (!walk) return;
    const distance = walk.motion.step(dt);
    this.strideDistance += distance;
    this.stridePhase += strideAdvance(MOVEMENT.walkSpeed, distance);
    this.player.state.x = walk.motion.x;
    this.previousX = walk.motion.x;
    if (!this.paused) this.elapsed += dt;
    this.renderPlayer(dt);
    this.renderEffects(this.paused ? 0 : dt);
    this.villageView?.rain?.update(this.elapsed);
    this.pixelLighting?.update(this.elapsed, this.actor, this.player.state.y);
    if (walk.motion.done) {
      this.player.state.vx = 0;
      this.boundaryWalk = undefined;
      walk.finish();
    }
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
      if (event.type === 'dashStart') {
        this.movementEffects.start(event, this.actor);
        this.sfx.play('dash', 0.17, 1.6);
        if (event.grounded) this.groundDust.emit(this.map.surfaces, 'run', event.x, event.y, Math.sign(event.directionX), 250 * event.directionX);
      }
      if (event.type === 'dashEnd') {
        this.movementEffects.end(event, this.actor);
        if (event.grounded && event.contact !== 'floor') {
          this.groundDust.emit(this.map.surfaces, 'run', event.x, event.y, -Math.sign(event.directionX), 0);
        }
        if (event.contact && !this.reducedMotion) this.shake = Math.max(this.shake, 0.7);
      }
      if (event.type === 'throwRelease') {
        this.sfx.play('throw', 0.24, 1.38);
        const hand = this.throwHand(event.facing);
        this.shurikens.spawn(event.x + event.facing * (hand.x - THROW.handX), event.y + hand.y - THROW.handY, event.facing, event.aim);
      }
      if (event.type === 'jump') {
        if (event.kind === 'ground') {
          this.groundDust.emit(this.map.surfaces, 'jump', state.x, state.jumpOriginY, state.facing, state.vx);
          this.stepDistance = 0;
        } else if (event.kind === 'air') this.movementEffects.airJump(event.x, event.y);
      }
      if (event.type === 'land') {
        this.sfx.footstep(surfaceAtFeet(this.map.surfaces, state.x, state.y), 'land', event.impact);
        this.groundDust.emit(this.map.surfaces, 'land', state.x, state.y, state.facing, state.vx, event.impact);
        if (event.impact > 360) this.shake = Math.max(this.shake, 0.45);
      }
      if (event.type === 'respawn') {
        this.playerHurt = null;
        this.previousX = state.x; this.previousY = state.y;
        this.cameraX = 0; this.cameraY = 0; this.accumulator = 0;
        this.groundDust.clear(); this.stepDistance = 0;
        this.movementEffects.clear();
        this.kohakuDashEffects?.clear();
        this.advancedDashEffects?.clear();
        this.impactSlashes = [];
        this.shurikens.clear();
        this.shurikenImpacts.clear();
        this.foxFire.clear();
        this.clearSpirit();
        this.clearAdvanced();
        this.damageNumbers.clear();
        this.burst(state.x, state.y - 28, 12);
      }
    }
  }

  private emitWallDust(): void {
    const { wallSlide, y } = this.player.state;
    if (!wallSlide) { this.wallDustTimer = 0; return; }
    const first = this.wallDustTimer === 0;
    this.wallDustTimer -= FIXED_STEP;
    if (this.wallDustTimer > 0) return;
    this.wallDustTimer = this.reducedMotion ? .17 : .09;
    const { surface, side } = wallSlide;
    const face = side === 1 ? surface.x : surface.x + surface.width;
    const { contact, anchor } = CHARACTER.wallSlide.data;
    const contactY = Phaser.Math.Clamp(y + contact.y - anchor.y, surface.y + 2, surface.y + surface.depth - 2);
    const colors = surface.material === 'wood' ? [0xbd9a80, 0x967383] : [0xd5c8d3, 0x9e94ae];
    const count = this.reducedMotion ? 1 : first ? 5 : 2;
    for (let index = 0; index < count; index++) {
      const duration = .24 + Math.random() * .14;
      this.particles.push({ x: face - side, y: contactY + Math.random() * 5 - 2,
        vx: -side * (9 + Math.random() * 24), vy: -16 + Math.random() * 27,
        life: duration, duration, size: index % 2 ? 1 : 2, color: colors[index % colors.length], wallDust: true });
    }
  }

  private addTarget(x: number, y: number, kind?: MonsterKind): Target {
    const monster = kind ? MONSTERS[kind] : undefined;
    const width = monster?.width ?? 26;
    const height = monster?.height ?? 60;
    const origin = kind === 'chopDummy' ? chopDummyArt.origin : { x: 0.5, y: 1 };
    const sprite = this.add.image(x, y, monster?.texture ?? 'training-dummy', kind === 'chopDummy' ? 0 : undefined);
    return {
      x, kind, monster, attack: null, bounds: { x: x - width / 2, y: y - height, width, height },
      shadow: this.add.ellipse(x, y, 27, 6, 0x121b2c, 0.4).setDepth(2),
      sprite: sprite.setOrigin(origin.x, origin.y).setDepth(5),
      health: monster?.maxHealth ?? DUMMY_HEALTH, reaction: 0, broken: 0, lastAttack: -1, direction: 1,
    };
  }

  private resetTarget(target: Target, lastAttack = -1): void {
    target.health = target.monster?.maxHealth ?? DUMMY_HEALTH;
    target.reaction = 0;
    target.broken = 0;
    target.lastAttack = lastAttack;
    target.attack = null;
    target.sprite.setFlipX(false);
  }

  private addSpiritTarget(advanced: boolean): Target {
    const target = this.addTarget(TEST_BOSS.x, TEST_BOSS.y, advanced ? 'kohakuAdvancedClone' : 'kohakuClone');
    const { key, anchor, frameWidth, frameHeight, visibleHeight, silhouetteHeight } = FOX_MIKO_IDLE;
    target.sprite.setTexture(spiritTexture(key, advanced), 0)
      .setOrigin(anchor[0] / frameWidth, anchor[1] / frameHeight)
      .setScale(visibleHeight / silhouetteHeight).setDepth(VILLAGE_LAYERS.play.depth - 1).setVisible(false);
    target.shadow.setDisplaySize(22, 5).setVisible(false);
    target.health = 0;
    this.targets.push(target);
    return target;
  }

  private damageTarget(target: Target, facing: number, damage: number): number {
    const applied = Math.min(target.health, target.monster ? damage : 1);
    target.health -= applied;
    if (target === this.bossTarget) {
      this.boss?.recordDamage(target.health + applied);
      if (target.health === 0) {
        this.foxFire.clear();
        this.clearSpirit(true);
        this.clearAdvanced(true);
      }
    }
    if (target === this.spiritTarget && target.health === 0) this.clearSpirit(true);
    if (target === this.copiedSpiritTarget && target.health === 0) this.clearSpirit(true, true);
    if (target === this.advancedTarget && target.health === 0) this.clearAdvanced(true);
    target.reaction = 0.24;
    target.direction = facing;
    if (target.health === 0) {
      target.attack = null;
      if (!target.monster) target.broken = 0.8;
    }
    this.hitCount++;
    return applied;
  }

  private receiveMonsterDamage(damage: number, direction: 1 | -1): void {
    if (!this.player.takeDamage(damage)) return;
    this.sfx.play('hurt', 0.36);
    this.playerHurt = { at: this.elapsed, direction };
    this.hud.updateHealth(this.player.state.hp);
    if (!this.reducedMotion) this.shake = Math.max(this.shake, 0.8);
  }

  private updateMonsterCombat(): void {
    if (!this.map.monsters?.length) return;
    const body = this.player.bodyBounds();
    for (const target of this.targets) {
      const monster = target.monster;
      if (!monster || target.health === 0) continue;
      if ('attack' in monster) {
        const previous = target.attack;
        const result = stepMonsterAttack(previous, monster.attack, FIXED_STEP, target.x, target.sprite.y, body);
        target.attack = result.state;
        if (previous && previous.elapsed < monster.attack.windup && result.state && result.state.elapsed >= monster.attack.windup) {
          this.sfx.play('chop', 0.19, 0.75);
        }
        if (result.hit && result.state) this.receiveMonsterDamage(monster.attack.damage, result.state.facing);
      } else if ('contactDamage' in monster && hitBoxesOverlap(body, target.bounds)) {
        const state = this.player.state;
        const onLeft = state.x < target.x || (state.x === target.x && state.facing === 1);
        this.receiveMonsterDamage(monster.contactDamage, onLeft ? -1 : 1);
      }
    }
  }

  private updateShurikens(): void {
    const targets = this.targets.flatMap((target, id) => {
      if (target.health === 0) return [];
      if (target === this.bossTarget && (!this.bossStarted || this.kohaku?.dash)) return [];
      if (target === this.advancedTarget && this.advanced?.dash) return [];
      return [{ id, ...target.bounds }];
    });
    targets.push(...this.foxFire.targets(), ...this.advancedFire.targets());
    for (const impact of this.shurikens.step(FIXED_STEP, targets, this.map.surfaces)) {
      if (impact.surface) {
        const surface = impact.surface;
        const x = Phaser.Math.Clamp(impact.x, surface.x, surface.x + surface.width);
        const y = Phaser.Math.Clamp(impact.y, surface.y, surface.y + surface.depth);
        const dx = impact.x - x, dy = impact.y - y;
        const rotation = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) * Math.PI / 2 : dy > 0 ? Math.PI : 0;
        this.shurikenImpacts.emit('dust', x, y, false, rotation);
        continue;
      }
      if (impact.targetId === null) continue;
      if (impact.targetId < 0) {
        const pattern = impact.targetId % 2 === 0 ? this.foxFire : this.advancedFire;
        const fire = pattern.remove(impact.targetId);
        if (fire) {
          this.shurikenImpacts.emit('foxFire', fire.x, fire.y);
          this.sfx.play('shurikenHit', 0.15, 1.45);
        }
        continue;
      }
      const target = this.targets[impact.targetId];
      if (target.health <= 0) continue;
      const fromLeft = impact.x <= target.x;
      const applied = this.damageTarget(target, fromLeft ? 1 : -1, SHURIKEN_DAMAGE);
      this.sfx.play('shurikenHit', 0.20);
      this.damageNumbers.show(applied, impact.x, impact.y, impact.facing, 'shuriken');
      const state = this.player.state;
      this.hitStop = state.grounded && this.controls.movementAxis === 0 && Math.abs(state.vx) <= 8 ? 0.025 : 0;
      this.shake = this.reducedMotion ? 0 : 0.5;
      const { x, y, width, height } = target.bounds;
      const isSpirit = target.kind === 'kohakuClone' || target.kind === 'kohakuAdvancedClone';
      if (!isSpirit || target.health > 0) {
        this.shurikenImpacts.emit(isSpirit ? 'foxFire' : 'blood', Phaser.Math.Clamp(impact.x, x, x + width),
          Phaser.Math.Clamp(impact.y, y, y + height), fromLeft);
      }
    }
  }

  private checkAttack(): void {
    const state = this.player.state;
    const bounds = this.player.attackBounds();
    if (!bounds || !state.attack) return;
    if (state.attack.id !== this.lastSwingSound) {
      this.lastSwingSound = state.attack.id;
      this.sfx.play('slash', state.attack.stage === 3 ? 0.34 : 0.25, state.attack.stage === 3 ? 0.85 : 1);
    }
    for (const target of this.targets) {
      if ((target === this.bossTarget && !this.bossStarted) || target.health === 0
        || target.lastAttack === state.attack.id || !hitBoxesOverlap(bounds, target.bounds)) continue;
      target.lastAttack = state.attack.id;
      const timing = COMBO[state.attack.stage];
      const applied = this.damageTarget(target, state.attack.facing, timing.damage);
      if (state.attack.stage === 3) this.sfx.play('finisher', 0.47);
      else this.sfx.play('hit', 0.36, state.attack.stage === 2 ? 1.06 : 1);
      const hitLeft = Math.max(bounds.x, target.bounds.x);
      const hitRight = Math.min(bounds.x + bounds.width, target.bounds.x + target.bounds.width);
      const hitTop = Math.max(bounds.y, target.bounds.y);
      const hitBottom = Math.min(bounds.y + bounds.height, target.bounds.y + target.bounds.height);
      this.damageNumbers.show(applied, (hitLeft + hitRight) / 2, (hitTop + hitBottom) / 2,
        state.attack.facing, state.attack.stage === 3 ? 'finisher' : 'melee');
      // Keep impact effects, but never interrupt a moving player's stride.
      this.hitStop = state.grounded && this.controls.movementAxis === 0 && Math.abs(state.vx) <= 8 ? timing.hitStop : 0;
      this.shake = this.reducedMotion ? 0 : timing.shake;
      this.impactSlashes.push({
        target, localY: Phaser.Math.Clamp(state.y - 38 - target.sprite.y, -54, -14),
        direction: state.attack.facing, life: 0.3, stage: state.attack.stage,
      });
      this.impactSlashCount++;
      const impactY = Math.max(target.sprite.y - 52, state.y - 43);
      if (target.kind === 'kohakuClone' || target.kind === 'kohakuAdvancedClone') {
        if (target.health > 0) this.shurikenImpacts.emit('foxFire', target.x, impactY);
      }
      else this.burst(target.x - 8 * state.attack.facing, impactY, state.attack.stage === 3 ? 20 : 13, true);
    }
  }

  private visualFrame(dt: number): { key: CharacterAnimation; frame: number } {
    const state = this.player.state;
    this.movingMelee = null;
    this.jumpMelee = null;
    this.movingThrow = null;
    if (state.throwAction) {
      const frame = timedFrame(CHARACTER.throw.data.frames, state.throwAction.time * 1000 * THROW.playbackRate, false);
      this.movingThrow = movingThrowPose(state, this.stridePhase, frame);
      return this.movingThrow ?? { key: 'throw', frame };
    }
    if (state.attack) {
      const frames = COMBO[state.attack.stage].frames;
      const frame = frames[timedFrame(frames, state.attack.time * 1000, false)].index;
      this.jumpMelee = jumpMeleePose(state, frame);
      if (this.jumpMelee) return this.jumpMelee;
      this.movingMelee = movingMeleePose(state.vx, state.grounded, this.stridePhase, frame, state.attack.facing);
      return this.movingMelee ?? { key: 'slash', frame };
    }
    if (state.dash) return state.grounded ? { key: 'run', frame: 2 } : { key: 'jump', frame: 2 };
    if (state.wallSlide) return { key: 'wallSlide', frame: 0 };
    if (!state.grounded || state.landTimer > 0) return { key: 'jump', frame: jumpFrame(state) };
    if (Math.abs(state.vx) > 8) {
      return locomotionPose(state.vx, this.stridePhase);
    }
    this.idleTime += dt * 1000;
    return { key: 'idle', frame: timedFrame(CHARACTER.idle.data.frames, this.idleTime, true) };
  }

  private sampleHurt() {
    if (!this.playerHurt) return null;
    const ageMs = (this.elapsed - this.playerHurt.at) * 1000;
    const pose = samplePlayerHurt(ageMs, this.player.state.grounded, this.reducedMotion);
    return pose && { ...pose, ageMs, offsetX: pose.offset * this.playerHurt.direction };
  }

  private renderPlayer(dt: number): void {
    const state = this.player.state;
    const blend = this.hitStop > 0 ? 1 : Math.min(1, this.accumulator / FIXED_STEP);
    const x = Phaser.Math.Linear(this.previousX, state.x, blend);
    // Contact poses must share the collision baseline, not the previous airborne position.
    const y = state.grounded ? state.y : Phaser.Math.Linear(this.previousY, state.y, blend);
    const visual = this.visualFrame(dt);
    if (visual.key !== 'idle') this.idleTime = 0;
    const hurt = this.sampleHurt();
    if (!hurt) this.playerHurt = null;
    const pose = hurt && !state.attack && !state.throwAction ? { key: 'hurt' as const, frame: hurt.frame } : visual;
    this.currentAction = pose.key;
    const wallSide = pose.key === 'wallSlide' ? state.wallSlide?.side : undefined;
    const facing = wallSide ? -wallSide : state.attack?.facing ?? state.throwAction?.facing ?? state.facing;
    const flip = facing < 0;
    let drawX = x + (hurt?.offsetX ?? 0);
    if (wallSide) {
      const { contact, anchor } = CHARACTER.wallSlide.data;
      const wallFace = state.x + wallSide * MOVEMENT.bodyHalfWidth;
      drawX = wallFace - facing * (contact.x - anchor.x);
    }
    this.actor.setTexture(pose.key, pose.frame).setOrigin(0.5, 92 / 96);
    this.actor.setPosition(drawX, y).setFlipX(flip);
    this.hurtFlash.setVisible(Boolean(hurt?.flash));
    if (hurt?.flash) {
      this.hurtFlash.setTexture(pose.key, pose.frame).setOrigin(0.5, 92 / 96);
      this.hurtFlash.setPosition(drawX, y).setFlipX(flip).setAlpha(hurt.flash);
    }
    this.swingArc = renderSwingArc(this.swingEffects, state.attack, x, y);
    const floor = this.traveling ? state.y : groundBelow(x, y, this.map.surfaces);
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

  private positionKohaku(target: Target, x: number, y: number, facing: number): void {
    target.x = x;
    target.bounds.x = x - target.bounds.width / 2;
    target.bounds.y = y - target.bounds.height;
    target.sprite.setPosition(x, y).setFlipX(facing < 0);
    const floor = groundBelow(x, y, this.map.surfaces);
    const height = Math.max(0, floor - y);
    target.shadow.setPosition(x, floor).setAlpha(Math.max(0.09, 0.4 - height * 0.003));
  }

  private renderKohakuPose(sprite: Phaser.GameObjects.Image, actor: KohakuMovement, spirit?: 'normal' | 'advanced'): void {
    const { motion, poseAge, vy, landingPose } = actor;
    const { phases } = FOX_MIKO_JUMP;
    let key = FOX_MIKO_IDLE.key;
    let frame: number;
    if (actor.dash) {
      key = actor.dash.directionY === 0 && motion !== 'air' ? FOX_MIKO_RUN.key : FOX_MIKO_JUMP.key;
      frame = 2;
    } else if (motion === 'air') {
      key = FOX_MIKO_JUMP.key;
      frame = poseAge < 0.07 && vy < 0 ? phases.takeoff[0]
        : vy < -80 ? phases.rise[0] : vy < 70 ? phases.apex[0] : phases.fall[Number(vy > 240)];
    } else if (landingPose > 0) {
      key = FOX_MIKO_JUMP.key;
      frame = phases.land[0];
    } else if (motion === 'run') {
      key = FOX_MIKO_RUN.key;
      frame = timedFrame(FOX_MIKO_RUN.frames, poseAge * 1200, true);
    } else frame = this.reducedMotion ? 0 : timedFrame(FOX_MIKO_IDLE.frames, poseAge * 1000, true);
    sprite.setTexture(spirit ? spiritTexture(key, spirit === 'advanced') : key, frame);
  }

  private renderFoxMiko(dt: number): void {
    if (!this.foxMiko) return;
    if (this.bossStarted && this.kohaku) {
      this.renderKohakuPose(this.foxMiko, this.kohaku);
      return;
    }
    if (this.foxRoam) {
      if (this.bossTarget?.health === 0) return;
      // The shared roaming state drives both the artwork and the actual hit target.
      // Pausing never reaches this update; dialogue halts movement but keeps idle alive.
      this.foxRoam.step(dt, this.dialogueActive, this.player.state.x);
      const state = this.foxRoam.state;
      const asset = state.action === 'walk' ? FOX_MIKO_WALK : FOX_MIKO_IDLE;
      const frame = this.reducedMotion && state.action === 'idle' ? 0 : timedFrame(asset.frames, state.animationTime * 1000, true);
      this.foxMiko.setTexture(asset.key, frame).setX(state.x).setFlipX(state.facing === -1);
      this.foxMikoShadow?.setX(state.x);
      if (this.bossTarget) this.positionKohaku(this.bossTarget, state.x, TEST_BOSS.y, state.facing);
      return;
    }
    this.foxPreviewTime += dt;
    const walking = this.options.foxMotion === 'walk' && !this.reducedMotion;
    const asset = walking ? FOX_MIKO_WALK : FOX_MIKO_IDLE;
    this.foxMiko.setTexture(asset.key, this.reducedMotion ? 0 : timedFrame(asset.frames, this.foxPreviewTime * 1000, true));
    // Four full strides per leg keep the preview inside the arena and turn at contact.
    const legDuration = FOX_MIKO_WALK.duration / 1000 * 4;
    const phase = this.foxPreviewTime % (legDuration * 2);
    const distance = walking ? Math.min(phase, legDuration * 2 - phase) * FOX_MIKO_WALK.previewSpeed : 0;
    this.foxMiko.setX(TEST_BOSS.x - distance).setFlipX(!walking || phase < legDuration);
    this.foxMikoShadow?.setX(this.foxMiko.x);
  }

  private summonSpirit(fox: KohakuMovement, copied: boolean): void {
    const target = copied ? this.copiedSpiritTarget : this.spiritTarget;
    if (!target || target.health > 0) return;
    const motion = new KohakuMovement(this.map.surfaces, fox, true);
    motion.facing = fox.facing;
    if (copied) this.copiedSpirit = { motion, age: 0 };
    else this.spirit = { motion, age: 0 };
    this.resetTarget(target, this.player.state.attack?.id);
    this.positionKohaku(target, motion.x, motion.y, motion.facing);
    this.shurikenImpacts.emit('foxFire', motion.x, motion.y - 35);
  }

  private clearSpirit(dissolve = false, copied = false): void {
    const target = copied ? this.copiedSpiritTarget : this.spiritTarget;
    if (!target) return;
    if (dissolve) {
      this.shurikenImpacts.emit('foxFire', target.x, target.sprite.y - 34);
      this.sfx.play('shurikenHit', 0.12, 1.45);
    }
    if (copied) this.copiedSpirit = undefined;
    else this.spirit = undefined;
    target.health = 0;
    target.attack = null;
    target.sprite.setVisible(false);
    target.shadow.setVisible(false);
  }

  private stepSpirit(copied = false): void {
    const spirit = copied ? this.copiedSpirit : this.spirit;
    const target = copied ? this.copiedSpiritTarget : this.spiritTarget;
    if (!spirit || !target) return;
    spirit.age += FIXED_STEP;
    if (spirit.age >= SPIRIT_LIFETIME) {
      this.clearSpirit(true, copied);
      return;
    }
    const player = this.player.state;
    const fox = spirit.motion;
    const previous = target.attack;
    // Lock the attack at a grounded position, and let the chase resume after the swing.
    const canAttack = previous !== null || (spirit.age >= SPIRIT_FORM_TIME && fox.motion !== 'air');
    const result = canAttack ? stepMonsterAttack(previous, SPIRIT_STRIKE, FIXED_STEP, fox.x, fox.y, this.player.bodyBounds()) : null;
    target.attack = result?.state ?? null;
    if (target.attack) fox.facing = target.attack.facing;
    fox.step(FIXED_STEP, player, Boolean(target.attack));
    this.positionKohaku(target, fox.x, fox.y, fox.facing);
    if (previous && previous.elapsed < SPIRIT_STRIKE.windup && target.attack && target.attack.elapsed >= SPIRIT_STRIKE.windup) {
      this.sfx.play('chop', 0.13, 1.3);
    }
    if (result?.hit && result.state) this.receiveMonsterDamage(SPIRIT_STRIKE.damage, result.state.facing);
  }

  private summonAdvanced(fox: KohakuMovement): void {
    const target = this.advancedTarget;
    if (!target || this.advanced) return;
    this.advanced = new KohakuMovement(this.map.surfaces, fox);
    this.advanced.facing = fox.facing === 1 ? -1 : 1;
    this.resetTarget(target, this.player.state.attack?.id);
    this.positionKohaku(target, fox.x, fox.y, this.advanced.facing);
    this.shurikenImpacts.emit('foxFire', fox.x, fox.y - 35);
  }

  private clearAdvanced(dissolve = false): void {
    const target = this.advancedTarget;
    if (!target) return;
    if (dissolve && this.advanced) this.shurikenImpacts.emit('foxFire', target.x, target.sprite.y - 34);
    this.advanced = undefined;
    this.advancedFire.clear();
    this.clearSpirit(dissolve && Boolean(this.copiedSpirit), true);
    target.health = 0;
    target.sprite.setVisible(false);
    target.shadow.setVisible(false);
  }

  private stepKohaku(fox: KohakuMovement, target: Target, pattern: FoxFirePattern, copied = false): void {
    const state = this.player.state;
    if (state.hp === 0 || target.health === 0) return;
    const partner = copied ? this.kohaku : this.advanced;
    const threat = fox.canDash && !pattern.holdingPosition
      ? this.shurikens.incoming(target.bounds, this.map.surfaces, 0.14) : undefined;
    const previousDash = fox.dash;
    const event = fox.step(FIXED_STEP, state, pattern.holdingPosition, partner, threat);
    const effects = copied ? this.advancedDashEffects : this.kohakuDashEffects;
    if (fox.readyToCast && pattern.holdingPosition) fox.lookAt(state.x);
    this.positionKohaku(target, fox.x, fox.y, fox.facing);
    if (event === 'dash' && fox.dash) {
      this.renderKohakuPose(target.sprite, fox, copied ? 'advanced' : undefined);
      effects?.start({ type: 'dashStart', x: fox.x, y: fox.y, ...fox.dash, grounded: fox.motion !== 'air' }, target.sprite);
      this.sfx.play('dash', 0.17, 0.84);
    } else if (event === 'jump' || event === 'land') {
      this.groundDust.emit(this.map.surfaces, event, fox.x, fox.y, fox.facing, fox.vx);
      if (event === 'land') this.sfx.footstep(surfaceAtFeet(this.map.surfaces, fox.x, fox.y), 'land');
    }
    if (previousDash && !fox.dash) {
      effects?.end({ type: 'dashEnd', x: fox.x, y: fox.y, ...previousDash,
        grounded: fox.motion !== 'air', contact: event === 'land' ? 'floor' : null }, target.sprite);
    } else if (fox.dash) effects?.advance(fox.x, fox.y, target.sprite);
    const { cast, blueHit, summon, summonAdvanced } = pattern.step(FIXED_STEP, { x: fox.x, y: fox.y - 42 },
      { x: state.x, y: state.y - 36 }, TEST_BOSS.y, this.map.width, this.player.bodyBounds(), fox.readyToCast);
    if (cast) this.sfx.play('throw', 0.22, 0.72);
    if (summon) this.summonSpirit(fox, copied);
    if (summonAdvanced) this.summonAdvanced(fox);
    const blast = pattern.blueBlast;
    if (blast && blast.age < FIXED_STEP) {
      this.sfx.play('finisher', 0.22, 0.8);
      if (!this.reducedMotion) this.shake = Math.max(this.shake, 0.75);
    }
    if (blueHit && pattern.blueTarget) {
      this.receiveMonsterDamage(BLUE_BLAST_DAMAGE, state.x < pattern.blueTarget.x ? -1 : 1);
    }
  }

  private renderEffects(dt: number): void {
    if (this.bossTarget) {
      const { x, sprite } = this.bossTarget;
      this.foxFireView?.update(this.foxFire, { x, y: sprite.y - 42 }, sprite.y);
    }
    if (this.advancedTarget) {
      const { x, sprite } = this.advancedTarget;
      this.advancedFireView?.update(this.advancedFire, { x, y: sprite.y - 42 }, sprite.y);
    }
    this.renderFoxMiko(dt);
    this.movementEffects.update(dt);
    this.kohakuDashEffects?.update(dt);
    this.advancedDashEffects?.update(dt);
    this.damageNumbers.update(dt);
    this.shurikenImpacts.update(dt);
    this.projectileEffects.clear();
    const blend = this.hitStop > 0 ? 1 : Math.min(1, this.accumulator / FIXED_STEP);
    for (const projectile of this.shurikens.projectiles) {
      drawShuriken(this.projectileEffects, Phaser.Math.Linear(projectile.previousX, projectile.x, blend),
        Phaser.Math.Linear(projectile.previousY, projectile.y, blend), projectile);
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
    this.monsterEffects.clear();
    for (const target of this.targets) {
      target.reaction = Math.max(0, target.reaction - dt);
      target.broken = Math.max(0, target.broken - dt);
      if (target.monster) {
        const alive = target.health > 0;
        target.sprite.setVisible(alive);
        target.shadow.setVisible(alive);
        if (!alive) continue;
        if ('attack' in target.monster) {
          renderMonsterAttack(target.sprite, this.monsterEffects, target.attack, target.monster.attack, this.reducedMotion);
        }
        const spirit = target === this.spiritTarget ? this.spirit : target === this.copiedSpiritTarget ? this.copiedSpirit : undefined;
        if (spirit) {
          this.renderKohakuPose(target.sprite, spirit.motion, 'normal');
          renderMonsterAttack(target.sprite, this.monsterEffects, target.attack, SPIRIT_STRIKE, this.reducedMotion, true);
        }
        if (target === this.advancedTarget && this.advanced) this.renderKohakuPose(target.sprite, this.advanced, 'advanced');
        if (target !== this.bossTarget) {
          const left = target.x - 19;
          const top = target.sprite.y + 6;
          this.vitals.fillStyle(0x211b2b); this.vitals.fillRect(left, top, 38, 5);
          this.vitals.fillStyle(spirit ? 0x81ddff : target === this.advancedTarget ? 0xd1a1ff : 0xd9849f);
          this.vitals.fillRect(left + 1, top + 1, Math.ceil(36 * target.health / target.monster.maxHealth), 3);
        }
      } else if (!target.health && !target.broken) {
        target.health = DUMMY_HEALTH;
      }
      target.sprite.setRotation(Math.sin(target.reaction * 38) * target.reaction * 0.5 * target.direction);
      target.sprite.setAlpha(target.broken ? 0.35 : 1);
      const spirit = target === this.spiritTarget ? this.spirit : target === this.copiedSpiritTarget ? this.copiedSpirit : undefined;
      if (spirit && !this.reducedMotion) {
        target.sprite.setAlpha(0.48 + 0.44 * Math.min(1, spirit.age / SPIRIT_FORM_TIME));
      }
      if (target.reaction > 0.18) target.sprite.setTintFill(0xffefd5);
      else if (target.monster) target.sprite.clearTint().setTint(target.monster.tint);
      else target.sprite.clearTint();
      if (!target.monster && target.health < DUMMY_HEALTH && !target.broken) {
        for (let index = 0; index < DUMMY_HEALTH; index++) {
          this.vitals.fillStyle(index < target.health ? 0xdba4a1 : 0x3a3448, 0.8);
          this.vitals.fillRect(target.x - 9 + index * 5, 229, 3, 2);
        }
      }
    }
    this.renderImpactSlashes(dt);
    this.lightTest?.update(this.elapsed, this.actor);
    if (this.villageView) this.villageView.update(this.elapsed,dt,{talking:this.npcTalking,playerX:this.player.state.x});
    else this.lanternLights.forEach((light, index) => light.setAlpha(0.78 + Math.sin(this.elapsed * 2.2 + index * 1.7) * 0.12));
  }

  aimAt(position: AimPoint): AimPoint | null {
    if (!this.ready || this.paused || this.traveling || this.dialogueActive) return null;
    const view = cameraView(this.cameras.main);
    return { x: view.x + position.x * view.width, y: view.y + position.y * view.height };
  }

  private throwHand(facing: 1 | -1): AimPoint {
    const pose = movingThrowPose(this.player.state, this.stridePhase, 3, facing);
    return pose ? CHARACTER[pose.key].data.releaseHands[pose.motionFrame] : { x: THROW.handX, y: THROW.handY };
  }

  private renderAim(): void {
    const pointer = this.controls.pointerPosition;
    const target = pointer && this.aimAt(pointer);
    if (Boolean(target) !== Boolean(this.aim)) this.game.canvas.classList.toggle('aim-cursor-hidden', Boolean(target));
    this.aimEffects.clear();
    this.aim = null;
    if (!target) return;
    const facing = target.x === this.actor.x ? this.player.state.facing : target.x > this.actor.x ? 1 : -1;
    const hand = this.throwHand(facing);
    const origin = { x: this.actor.x + facing * hand.x, y: this.actor.y + hand.y };
    this.aim = { ...target, origin };
    const dx = target.x - origin.x, dy = target.y - origin.y;
    const length = Math.hypot(dx, dy);
    const graphics = this.aimEffects;
    graphics.lineStyle(1, 0xe4868b, 0.36);
    for (let offset = 4; offset < length - 8; offset += 9) {
      const end = Math.min(length - 8, offset + 4);
      graphics.lineBetween(origin.x + dx * offset / length, origin.y + dy * offset / length,
        origin.x + dx * end / length, origin.y + dy * end / length);
    }
    const x = Math.round(target.x), y = Math.round(target.y);
    graphics.fillStyle(0x352431, 0.9);
    graphics.fillRect(x - 8, y - 1, 6, 3); graphics.fillRect(x + 3, y - 1, 6, 3);
    graphics.fillRect(x - 1, y - 8, 3, 6); graphics.fillRect(x - 1, y + 3, 3, 6);
    graphics.fillStyle(0xf1b7bb, 0.92);
    graphics.fillRect(x - 7, y, 4, 1); graphics.fillRect(x + 4, y, 4, 1);
    graphics.fillRect(x, y - 7, 1, 4); graphics.fillRect(x, y + 4, 1, 4);
    graphics.fillRect(x, y, 1, 1);
  }

  setCameraShot(shot: CameraShot, seconds = 0.65): void {
    this.framing.setShot(shot, seconds);
  }

  private syncCamera(dt: number): void {
    const camera = this.cameras.main;
    const frame = this.framing.step(dt, { x: this.cameraX + LOGICAL_VIEW.width / 2, y: this.cameraY + LOGICAL_VIEW.height / 2 });
    this.shake = Math.max(0, this.shake - dt * 7);
    const x = this.reducedMotion ? 0 : Math.sin(this.elapsed * 97) * this.shake;
    const y = this.reducedMotion ? 0 : Math.cos(this.elapsed * 79) * this.shake * 0.45;
    applyCameraFrame(camera, frame, this.map.width, { x: x + this.movementEffects.kick.x, y: y + this.movementEffects.kick.y });
  }

  update(_time: number, delta: number): void {
    if (!this.ready) return;
    const dt = Math.min(delta / 1000, 0.05);
    if (this.traveling) { this.renderAim(); this.updateBoundaryWalk(dt); return; }
    if (this.paused) { this.renderAim(); return; }
    if (this.boss?.awaitsDialogue && !this.dialogueActive) {
      this.options.onBossIntro?.(this.bossPortrait, () => this.boss?.completeDialogue());
    }
    // Starting to move also releases an impact freeze from a stationary swing.
    if (this.controls.movementAxis !== 0 || (this.controls.hasDashRequest && this.player.canDash)) this.hitStop = 0;
    this.elapsed += dt;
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
        const input = this.controls.consume();
        const wasDashing = this.player.state.dash !== null;
        const events = this.player.step(input, FIXED_STEP);
        const dashing = wasDashing || events.some(event => event.type === 'dashStart');
        this.handleEvents(events);
        if (this.player.state.dash) this.movementEffects.advance(this.player.state.x, this.player.state.y, this.actor);
        this.emitWallDust();
        const exit = !dashing && !this.npcTalking && this.player.state.grounded && crossedExit(this.map, this.player.state.x, input.axis);
        if (exit && this.options.onExit) {
          this.traveling = true;
          this.controls.clear(); this.accumulator = 0;
          this.player.haltGroundMotion();
          this.options.onExit(exit);
          return;
        }
        const state = this.player.state;
        if (this.options.quest?.step(state)) this.syncQuest();
        const distance = Math.abs(state.vx) * FIXED_STEP;
        this.strideDistance += distance;
        this.stridePhase += strideAdvance(state.vx, distance);
        if (!dashing && state.grounded && Math.abs(state.vx) > 15) {
          this.stepDistance += distance;
          const running = Math.abs(state.vx) > 137;
          const stepLength = running ? 52 : 32;
          if (this.stepDistance >= stepLength) {
            this.stepDistance %= stepLength;
            this.sfx.footstep(surfaceAtFeet(this.map.surfaces, state.x, state.y), running ? 'run' : 'walk');
            this.groundDust.emit(this.map.surfaces, running ? 'run' : 'walk', state.x, state.y, Math.sign(state.vx), state.vx);
          }
        } else this.stepDistance = 0;
        this.checkAttack();
        if (this.bossStarted && this.kohaku && this.bossTarget) {
          this.stepKohaku(this.kohaku, this.bossTarget, this.foxFire);
          if (this.advanced && this.advancedTarget) this.stepKohaku(this.advanced, this.advancedTarget, this.advancedFire, true);
        }
        this.updateShurikens();
        if (this.bossStarted && state.hp > 0) {
          const body = this.player.bodyBounds();
          const fire = this.foxFire.touch(body) ?? this.advancedFire.touch(body);
          if (fire) {
            this.shurikenImpacts.emit('foxFire', fire.x, fire.y);
            this.receiveMonsterDamage(FOX_FIRE_DAMAGE, fire.x <= state.x ? 1 : -1);
          }
        }
        this.updateMonsterCombat();
        if (state.hp > 0) this.stepSpirit();
        if (state.hp > 0) this.stepSpirit(true);
        if (this.bossStarted && state.hp === 0) {
          if (this.spirit) this.clearSpirit(true);
          if (this.advanced) this.clearAdvanced(true);
          this.foxFire.clear();
        }
        this.accumulator = Math.max(0, this.accumulator - FIXED_STEP);
        if (this.hitStop > 0) break;
      }
    }
    this.renderPlayer(this.hitStop > 0 ? 0 : dt);
    this.renderEffects(dt);
    const state = this.player.state;
    if (this.boss && this.bossTarget && this.kohaku) {
      this.boss.step(dt, state);
      const fill = this.boss.fill;
      if (fill !== null && !this.bossStarted) {
        this.bossStarted = true;
        this.kohaku.x = this.bossTarget.x;
        this.kohaku.facing = this.foxMiko?.flipX ? -1 : 1;
        this.setCameraShot(BOSS_WIDE_SHOT, 1);
      }
      const health = this.bossTarget.health;
      this.hud.updateBoss(fill, health, this.boss.trailHealth(health));
    }
    if (!this.dialogueActive) {
      this.lookAhead = Phaser.Math.Linear(this.lookAhead, state.vx * 0.3, 1 - Math.exp(-dt * 3.5));
      const treeProximity = this.map.id === 'village' ? Math.max(0, 1 - Math.abs(state.x - SACRED_SAKURA.x) / 360) : 0;
      const targetX = Phaser.Math.Clamp(state.x - 268 - treeProximity * 52 + this.lookAhead, 0, this.map.width - 640);
      const trackingY = state.y > state.lastGroundY + 75 ? state.y : state.lastGroundY;
      const nearCanal = this.map.id === 'village' && this.map.surfaces.some(surface => surface.kind === 'bridge' && state.x > surface.x - 100 && state.x < surface.x + surface.width + 100);
      // Leave more room below the bridge for the water when the player crosses or jumps.
      const restingY = trackingY - (nearCanal ? 262 : 304) - treeProximity * 28;
      const targetY = Phaser.Math.Clamp(Math.min(restingY, state.y - 118), -180, 150);
      this.cameraX = Phaser.Math.Linear(this.cameraX, targetX, 1 - Math.exp(-dt * 6));
      this.cameraY = Math.min(Phaser.Math.Linear(this.cameraY, targetY, 1 - Math.exp(-dt * 4)), state.y - 96);
    }
    this.syncCamera(dt);
    this.renderAim();
    this.testZones?.sync(this.cameras.main);
    this.villageView?.reflections.update(this.elapsed, this.actor);
    this.villageView?.rain?.update(this.elapsed);
    // Update after camera movement so the world-space light grid and foot shadows never drift.
    this.pixelLighting?.update(this.elapsed, this.actor, groundBelow(this.actor.x, this.actor.y, this.map.surfaces));
    this.updateExits(dt);
    this.hudClock += dt;
    if (this.hudClock > 0.08) {
      this.hudClock = 0;
      this.hud.updateHealth(state.hp);
      const zone = [...this.map.zones].reverse().find(item => state.x >= item.from);
      const location = document.getElementById('location-label');
      if (location && zone) location.textContent = zone.name;
      this.hud.hint.classList.toggle('quiet', this.elapsed > 7);
    }
  }
}

declare global {
  interface Window {
    __seolwol?: {
      snapshot: () => ReturnType<TrainingScene['snapshot']>;
      setLighting: (enabled: boolean) => void;
      setWaterReflections: (enabled: boolean) => void;
    };
  }
}
