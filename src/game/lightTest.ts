import Phaser from 'phaser';
import { sampleLightField } from './lightField.ts';
import { buildLightTestScenery, LIGHT_TEST } from './lightTestScenery.ts';
import { FootProjection } from './footProjection.ts';
import type { ShadowActor } from './footProjection.ts';
import { ActorSurfaceLight } from './actorSurfaceLight.ts';

const CELL = 2;
const TOP = -112;
const BOTTOM = 512;
const FILTER_KEY = 'light-test-filter';
const AIR_KEY = 'light-test-air';
const SHADOW_KEY = 'light-test-shadow';
const SHADOW_WIDTH = 320;
const SHADOW_HEIGHT = 24;
const { cone, point, baselineFrom } = LIGHT_TEST;

export class LightTest {
  private readonly filter: Phaser.GameObjects.Image;
  private readonly air: Phaser.GameObjects.Image;
  private readonly flame: Phaser.GameObjects.Graphics;
  private readonly motes: Phaser.GameObjects.Graphics;
  private readonly surfaceLight: ActorSurfaceLight;
  private readonly projection = new FootProjection();
  private readonly shadowTexture: Phaser.Textures.CanvasTexture;
  private readonly shadow: Phaser.GameObjects.Image;
  private shadowDirection = 0;
  private shadowAlpha = 0;

  constructor(scene: Phaser.Scene, private readonly reducedMotion: boolean) {
    this.flame = buildLightTestScenery(scene);
    this.surfaceLight = new ActorSurfaceLight(scene);
    const cols = baselineFrom / CELL;
    const rows = (BOTTOM - TOP) / CELL;
    const filter = scene.textures.createCanvas(FILTER_KEY, cols, rows)!;
    const air = scene.textures.createCanvas(AIR_KEY, cols, rows)!;
    this.bake(filter, air);
    // One world-space mask shades the scenery and every sprite pixel. Effects and HUD
    // render later, so a shadow can bisect a pose without dimming health or damage text.
    this.filter = scene.add.image(0, TOP, filter).setOrigin(0).setScale(CELL)
      .setDepth(10.2).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.air = scene.add.image(0, TOP, air).setOrigin(0).setScale(CELL)
      .setDepth(10.3).setBlendMode(Phaser.BlendModes.ADD);
    this.shadowTexture = scene.textures.createCanvas(SHADOW_KEY, SHADOW_WIDTH, SHADOW_HEIGHT)!;
    this.shadow = scene.add.image(0, cone.floor, this.shadowTexture).setOrigin(0).setDepth(10.35).setVisible(false);
    this.motes = scene.add.graphics().setDepth(10.4);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.projection.clear();
      scene.textures.remove(FILTER_KEY);
      scene.textures.remove(AIR_KEY);
      scene.textures.remove(SHADOW_KEY);
    });
  }

  private bake(filter: Phaser.Textures.CanvasTexture, air: Phaser.Textures.CanvasTexture): void {
    const ctx = filter.getContext(), airCtx = air.getContext();
    const shade = ctx.createImageData(filter.width, filter.height);
    const glow = airCtx.createImageData(air.width, air.height);
    for (let row = 0; row < shade.height; row++) for (let col = 0; col < shade.width; col++) {
      const x = col * CELL + 1, y = TOP + row * CELL + 1;
      const { rgb, beam, airBeam, pool } = sampleLightField(LIGHT_TEST, x, y);
      const index = (row * shade.width + col) * 4;
      shade.data.set([...rgb, 255], index);
      const angle = (x - cone.x) / Math.max(1, y - cone.y);
      const rays = 0.85 + 0.15 * Math.cos(angle * 28);
      const aboveFloor = y <= cone.floor;
      const beamFog = (aboveFloor ? airBeam * 0.18 * rays : beam * 0.15) * (1 - 0.24 * Math.abs(angle));
      const goldHalo = Math.max(0, 1 - Math.hypot(x - cone.x, y - cone.y) / 47) ** 2 * 0.52;
      const jadeHalo = pool * 0.14 + Math.max(0, 1 - Math.hypot(x - point.x, y - point.y) / 34) ** 2 * 0.32;
      const gold = beamFog + goldHalo;
      const alpha = Math.min(1, gold + jadeHalo);
      if (alpha < 1 / 255) continue;
      glow.data[index] = (255 * gold + 99 * jadeHalo) / (gold + jadeHalo);
      glow.data[index + 1] = (193 * gold + 218 * jadeHalo) / (gold + jadeHalo);
      glow.data[index + 2] = (126 * gold + 196 * jadeHalo) / (gold + jadeHalo);
      glow.data[index + 3] = Math.round(alpha * 255);
    }
    ctx.putImageData(shade, 0, 0);
    airCtx.putImageData(glow, 0, 0);
    filter.refresh();
    air.refresh();
  }

  setEnabled(enabled: boolean): void {
    this.filter.setVisible(enabled);
    this.air.setVisible(enabled);
    this.flame.setVisible(enabled);
    this.motes.setVisible(enabled);
    if (!enabled) {
      this.surfaceLight.hide();
      this.shadow.setVisible(false);
    }
  }

  private projectHero(hero: ShadowActor, light: { x: number; y: number }, strength: number): void {
    const elevation = Math.max(0, cone.floor - hero.y);
    this.shadowDirection = strength > 0.025 ? Phaser.Math.Clamp((hero.x - light.x) / (cone.floor - light.y), -1.1, 1.1) : 0;
    this.shadowAlpha = strength * 0.46 * Math.exp(-elevation / 88);
    this.shadow.setVisible(this.shadowAlpha > 0.015);
    if (!this.shadow.visible) return;
    const x = SHADOW_WIDTH / 2;
    const offset = Phaser.Math.Clamp(this.shadowDirection * elevation * 0.22, -18, 18);
    const ctx = this.shadowTexture.getContext();
    ctx.clearRect(0, 0, SHADOW_WIDTH, SHADOW_HEIGHT);
    ctx.imageSmoothingEnabled = false;
    this.projection.draw(ctx, hero, {
      x, y: 1, spread: this.shadowDirection * 0.92, flatten: 0.10,
      scale: 1 / (1 + elevation * 0.005), alpha: this.shadowAlpha,
    });
    this.shadow.setPosition(Math.round(hero.x + offset) - x, cone.floor);
    this.shadowTexture.refresh();
  }

  update(time: number, hero: ShadowActor): void {
    if (!this.filter.visible) return;
    const { beam, pool } = sampleLightField(LIGHT_TEST, hero.x, hero.y - 31);
    const warm = beam >= pool;
    const light = warm ? cone : point;
    const strength = warm ? beam : pool;
    this.surfaceLight.update(hero, light, strength, warm);
    this.projectHero(hero, light, strength);
    if (this.reducedMotion || this.motes.scene.cameras.main.scrollX > cone.x + 138) return;
    this.motes.clear();
    for (let i = 0; i < 23; i++) {
      const phase = (i * 0.618 + time * (0.04 + i % 4 * 0.009)) % 1;
      const y = 126 + phase * 170;
      const x = cone.x + (y - cone.y) * (Math.sin(i * 24.7) * 0.54 + Math.sin(time * 0.67 + i) * 0.08);
      const { airBeam } = sampleLightField(LIGHT_TEST, x, y);
      const opacity = Math.sin(Math.PI * phase) * airBeam * (0.19 + i % 3 * 0.075);
      this.motes.fillStyle(0xffd79c, opacity).fillRect(Math.round(x), Math.round(y), i % 7 === 0 ? 2 : 1, 1);
    }
  }

  snapshot(x: number, y: number) {
    const head = sampleLightField(LIGHT_TEST, x, y - 64);
    const feet = sampleLightField(LIGHT_TEST, x, y - 5);
    return {
      enabled: this.filter.visible, head: head.rgb, feet: feet.rgb, beam: feet.beam,
      surface: this.surfaceLight.snapshot(),
      shadow: { direction: this.shadowDirection, alpha: this.shadow.visible ? this.shadowAlpha : 0 },
    };
  }
}
