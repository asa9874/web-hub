import Phaser from 'phaser';
import type { BreathView } from '../DragonBreath';
import noiseSource from './shaders/flowNoise.glsl?raw';
import flameSource from './shaders/dragonFlameFlow.frag?raw';
import heatSource from './shaders/dragonHeat.frag?raw';
import { dragonFlamePuffs, FLAME_FLOW } from './DragonFlameFlow';
import type { FlamePuff } from './DragonFlameFlow';

const FLAME = flameSource.replace('/* FLOW_NOISE */', noiseSource);
const HEAT = heatSource.replace('/* FLOW_NOISE */', noiseSource);
const HEAT_NODE = 'MoonInkDragonHeat';
const HEIGHT = 480, PADDING = 36;
const clamp = (v: number) => Phaser.Math.Clamp(v, 0, 1);

class DragonHeat extends Phaser.Filters.Controller {
  time = 0;
  reach = 0;
  strength = 0;
  direction = 1;
  start = 0;
  lift = 0;
  mouth = new Phaser.Math.Vector2();
  constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    super(camera, HEAT_NODE);
    this.ignoreDestroy = true; // Detach while idle without destroying the reusable controller.
    this.setPaddingOverride(0, 0, 0, 0);
  }
}

class DragonHeatNode extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super(HEAT_NODE, manager, undefined, HEAT);
  }
  setupUniforms(controller: Phaser.Filters.Controller, context: Phaser.Renderer.WebGL.DrawingContext) {
    const c = controller as DragonHeat, camera = c.camera;
    const p = camera.matrixCombined.transformPoint(c.mouth.x, c.mouth.y);
    const uniforms = this.programManager;
    uniforms.setUniform('uResolution', [context.width, context.height]);
    uniforms.setUniform('uMouth', [p.x, p.y]);
    uniforms.setUniform('uZoom', camera.zoom);
    uniforms.setUniform('uDirection', c.direction);
    uniforms.setUniform('uReach', c.reach);
    uniforms.setUniform('uStart', c.start);
    uniforms.setUniform('uLift', c.lift);
    uniforms.setUniform('uTime', c.time);
    uniforms.setUniform('uStrength', c.strength);
  }
}

type Ember = { alive: boolean; born: number; life: number; x: number; y: number; vx: number; vy: number; size: number; seed: number };

/** Two bounded GPU passes plus one local camera refraction pass, driven only by simulation time. */
export class DragonBreathVFX {
  private readonly flame: Phaser.GameObjects.Shader;
  private readonly glow: Phaser.GameObjects.Shader;
  private readonly heat: DragonHeat;
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly back: Phaser.GameObjects.Graphics;
  private readonly front: Phaser.GameObjects.Graphics;
  private readonly particles: Ember[] = Array.from({ length: 88 }, () => ({ alive: false, born: 0, life: 0, x: 0, y: 0, vx: 0, vy: 0, size: 0, seed: 0 }));
  private attached = false;
  private nextEmber = 0;
  private serial = 0;
  private stage?: BreathView['phase'];
  private view?: BreathView;
  private time = 0;
  private reach = 0;
  private width = 692;
  private packets: FlamePuff[] = [];
  private readonly packetData = new Float32Array(FLAME_FLOW.count * 4);

  constructor(scene: Phaser.Scene, private readonly floor: number, private readonly reducedMotion: boolean,
    private readonly timing: { readonly wind: number; readonly fire: number; readonly fade: number }) {
    this.camera = scene.cameras.main;
    const renderer = scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
    if (!renderer.renderNodes.hasNode(HEAT_NODE)) renderer.renderNodes.addNodeConstructor(HEAT_NODE, DragonHeatNode);
    this.heat = new DragonHeat(this.camera);
    this.back = scene.add.graphics().setDepth(5.1);
    this.front = scene.add.graphics().setDepth(10.4);
    const make = (pass: number) => scene.add.shader({
      name: pass ? 'MoonInkDragonBreathGlow' : 'MoonInkDragonBreathBody',
      shaderName: 'MoonInkDragonBreathParcelsV2', fragmentSource: FLAME,
      setupUniforms: (set: (name: string, value: unknown) => void) => {
        const view = this.view;
        set('uSize', [this.width, HEIGHT]); set('uTime', this.time);
        set('uAge', (view?.age ?? 0) / 1000);
        set('uStage', view?.phase === 'fire' ? 1 : view?.phase === 'recover' ? 2 : 0);
        set('uInk', view?.ink ? 1 : 0); set('uFloor', this.floor - (view?.y ?? this.floor));
        set('uPuffs[0]', this.packetData);
        set('uEmission', view?.phase === 'fire' ? clamp((this.timing.fire - FLAME_FLOW.stopBeforeEnd - view.age) / 50) : 0);
        set('uPass', pass); set('uMotion', this.reducedMotion ? .28 : 1);
        set('uWind', this.timing.wind / 1000);
      },
    }, 0, 0, this.width, HEIGHT).setOrigin(0, .5).setVisible(false);
    this.glow = make(1).setDepth(9.7).setBlendMode(Phaser.BlendModes.ADD);
    this.flame = make(0).setDepth(10);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.heat.destroy(); });
  }

  private setHeat(enabled: boolean) {
    if (enabled === this.attached) return;
    if (enabled) this.camera.filters.external.add(this.heat);
    else this.camera.filters.external.remove(this.heat);
    this.attached = enabled;
  }

  private emit(now: number, length: number) {
    const p = this.particles.find(p => !p.alive);
    if (!p) return;
    const seed = ++this.serial, a = (Math.sin(seed * 127.1) * 43758.5453) % 1;
    const u = Math.abs(a);
    Object.assign(p, { alive: true, born: now, life: 350 + seed % 7 * 55,
      x: 2, y: Math.sin(seed * 2.399) * 5, vx: length * (1.6 + u * .7),
      vy: -28 - seed % 6 * 17, size: 2.2 + seed % 3 * .8, seed });
  }

  draw(view: BreathView | undefined, now: number) {
    const back = this.back.clear(), front = this.front.clear();
    this.view = view; this.time = now / 1000;
    if (!view) {
      this.flame.setVisible(false); this.glow.setVisible(false); this.setHeat(false);
      this.particles.forEach(p => { p.alive = false; }); this.stage = undefined;
      this.packets = []; this.packetData.fill(0); this.reach = 0;
      return;
    }
    const { x, y, direction, age, ink } = view;
    this.packets = view.phase === 'wind' ? [] : dragonFlamePuffs(view.phase === 'fire' ? age : this.timing.fire + age, view.length, Boolean(ink), this.timing.fire);
    this.packetData.fill(0);
    this.packets.forEach((p, i) => this.packetData.set([p.x, p.y, p.radius, p.life], i * 4));
    const hot = this.packets.filter(p => p.hot > .2);
    const reach = this.reach = Math.min(view.length, Math.max(0, ...hot.map(p => p.x + p.radius * .65)));
    this.width = Math.max(100, view.length + PADDING * 2 + 140);
    for (const shader of [this.flame, this.glow]) shader.setVisible(true).setSize(this.width, HEIGHT)
      .setPosition(x - direction * PADDING, y).setScale(direction, 1);
    back.setPosition(x, y).setScale(direction, 1); front.setPosition(x, y).setScale(direction, 1);
    const heat = hot.length > 0 && reach > 10 && !this.reducedMotion;
    this.heat.time = this.time; this.heat.reach = reach; this.heat.direction = direction; this.heat.mouth.set(x, y);
    this.heat.strength = (ink ? 5 : 8) * Math.max(0, ...hot.map(p => p.hot));
    this.heat.start = hot.length ? Math.max(0, Math.min(...hot.map(p => p.x - p.radius))) : 0;
    this.heat.lift = Math.max(0, ...hot.map(p => -p.y));
    this.setHeat(heat);

    const floor = this.floor - y;
    for (const p of hot) back.fillStyle(ink ? 0xbaa16c : 0xed913d, .065 * p.hot * Math.exp(p.y / 100))
      .fillEllipse(p.x, floor - 3, p.radius * 2.8, 18);
    if (view.phase === 'wind') {
      const charge = clamp(age / this.timing.wind), color = ink ? 0x9a946f : 0xc37a39;
      back.lineStyle(2, color, .35 + charge * .4).lineBetween(0, floor - 3, view.length, floor - 3);
      back.lineStyle(2, ink ? 0xc3b780 : 0xffd081, .7).lineBetween(view.length, floor - 14, view.length, floor + 1);
      for (let i = 0; i < (this.reducedMotion ? 6 : 18); i++) {
        const t = (age / 520 + i / 18) % 1, angle = i * 2.399, r = 12 + (1 - t) * (50 + i % 3 * 15);
        const px = Math.cos(angle) * r - 6, py = Math.sin(angle) * r * .7;
        front.lineStyle(1.5 + t, i % 3 ? 0xf4c57f : color, t * charge * .85)
          .lineBetween(px, py, px * .85, py * .85);
      }
    } else if (view.phase === 'fire') {
      if (this.stage !== 'fire') this.nextEmber = now;
      let spawned = 0;
      while (now >= this.nextEmber && spawned++ < 8) {
        if (age < this.timing.fire - FLAME_FLOW.stopBeforeEnd && reach > 8) this.emit(this.nextEmber, view.length);
        this.nextEmber += this.reducedMotion ? 55 : 13;
      }
      if (spawned >= 8) this.nextEmber = now + 13;
    }
    this.stage = view.phase;
    for (const p of this.particles) {
      if (!p.alive) continue;
      const life = (now - p.born) / p.life, t = (now - p.born) / 1000;
      if (life >= 1) { p.alive = false; continue; }
      const px = p.x + p.vx * (1 - Math.exp(-t * 3.2)) / 3.2, py = p.y + p.vy * t - t * t * 80;
      const alpha = (1 - life) ** 1.4 * clamp((view.length - px) / 30);
      if (alpha <= 0) continue;
      front.lineStyle(p.size * alpha, p.seed % 4 ? ink ? 0xe6d4a2 : 0xffd075 : ink ? 0x778897 : 0xc46a35, alpha)
        .lineBetween(px - 8 - p.size * 2, py + 2, px, py);
      front.fillStyle(0xfff2c7, alpha).fillCircle(px, py, p.size * alpha * .6);
    }
  }
}
