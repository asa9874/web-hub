import Phaser from 'phaser';
import { cameraView } from './cameraFraming.ts';
import type { VillageView } from './villageScenery.ts';
import type { VillageLight } from './villageData.ts';
import { FootProjection } from './footProjection.ts';
import type { ShadowActor } from './footProjection.ts';

// Lighting samples stay on the world grid, even while the camera eases between pixels.
const CELL = 2;
const WIDTH = 644;
const HEIGHT = 364;
const LIGHT_TOP = -112;
const LIGHT_BOTTOM = 512;
const AMBIENT = [161, 164, 203] as const;
const BANDS = 7;
type LitSource = VillageLight & { reach: number; power: number };

function illuminatedColor(warm: number, pink: number): readonly number[] {
  const w = Math.min(BANDS, Math.round(warm * BANDS)) / BANDS;
  const p = Math.min(BANDS, Math.round(pink * BANDS)) / BANDS;
  return [Math.min(255, AMBIENT[0] + Math.round(w * 116 + p * 116)),
    Math.min(255, AMBIENT[1] + Math.round(w * 83 + p * 28)),
    Math.min(255, AMBIENT[2] + Math.round(w * 36 + p * 48))];
}

export class PixelLighting {
  private readonly lightTexture: Phaser.Textures.CanvasTexture;
  private readonly shadowTexture: Phaser.Textures.CanvasTexture;
  private readonly lightImage: Phaser.GameObjects.Image;
  private readonly shadowImage: Phaser.GameObjects.Image;
  private readonly projection = new FootProjection();
  private visible: LitSource[] = [];
  private enabled = true;
  private renderedShadows = 0;
  private heroShadow = { direction: 0, alpha: 0, elevation: 0, groundY: 304 };
  private renderMs = 0;
  private heroTint = 0xffffff;

  constructor(private readonly scene: Phaser.Scene, private readonly village: VillageView, worldWidth: number) {
    this.lightTexture = scene.textures.createCanvas('village-pixel-lightmap', Math.ceil(worldWidth / CELL), (LIGHT_BOTTOM - LIGHT_TOP) / CELL)!;
    this.shadowTexture = scene.textures.createCanvas('village-pixel-shadows', WIDTH, HEIGHT)!;
    // The background receives a multiply pass; characters receive the same field as vertex tints.
    // This keeps emission behind characters and combat effects in front of the lightmap.
    this.lightImage = scene.add.image(0, LIGHT_TOP, this.lightTexture).setOrigin(0).setScale(CELL)
      .setDepth(3).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.shadowImage = scene.add.image(0, 0, this.shadowTexture).setOrigin(0).setDepth(3.4);
    this.bakeLightmap();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.projection.clear();
      scene.textures.remove('village-pixel-lightmap');
      scene.textures.remove('village-pixel-shadows');
    });
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.lightImage.setVisible(enabled);
    this.shadowImage.setVisible(enabled);
    if (!enabled) this.village.workshop.hideShadow();
    for (const glow of this.village.lights) glow.setVisible(enabled);
  }

  snapshot() {
    return {
      enabled: this.enabled, dynamicShadows: true, cellSize: CELL, brightnessBands: BANDS,
      visibleSources: this.visible.length, renderedShadows: this.renderedShadows,
      heroShadow: { ...this.heroShadow }, renderMs: Math.round(this.renderMs * 100) / 100,
      workshopShadow: this.village.workshop.snapshot(),
      sakuraSources: this.village.lightSources.filter(light => light.type === 'sakura').length, heroTint: this.heroTint,
      shadowMode: 'foot-anchored silhouette projection',
    };
  }

  private strength(light: LitSource, x: number, y: number): number {
    const distance = Math.hypot(x - light.x, (y - light.y) * .86) / light.reach;
    return distance < 1 ? (1 - distance) ** 1.35 * light.power : 0;
  }

  private source(light: VillageLight, time = 0, index = 0): LitSource {
    return { ...light, reach: light.radius * (light.type === 'window' || light.type === 'sakura' ? 2.4 : 3.4),
      power: light.intensity * (light.type === 'window' ? 1.1 : 1.05)
        * (light.type === 'sakura' ? 1 : .97 + .03 * Math.sin(time * 2.1 + index * 1.71)) };
  }

  private bakeLightmap(): void {
    // Stationary lamps are baked once into a GPU-sized world texture. Only emission/halo flicker
    // and moving silhouette projections update every frame; walking does not rerasterize the town.
    const cols = this.lightTexture.width, rows = this.lightTexture.height;
    const field = new Float32Array(cols * rows);
    const pink = new Float32Array(cols * rows);
    for (const source of this.village.lightSources) {
      const light = this.source(source);
      const left = Math.max(0, Math.floor((light.x - light.reach) / CELL));
      const right = Math.min(cols, Math.ceil((light.x + light.reach) / CELL));
      const top = Math.max(0, Math.floor((light.y - light.reach / .86 - LIGHT_TOP) / CELL));
      const bottom = Math.min(rows, Math.ceil((light.y + light.reach / .86 - LIGHT_TOP) / CELL));
      for (let row = top; row < bottom; row++) for (let col = left; col < right; col++) {
        (light.type === 'sakura' ? pink : field)[row * cols + col] += this.strength(light, col * CELL + 1, LIGHT_TOP + row * CELL + 1);
      }
    }
    const context = this.lightTexture.getContext();
    const image = context.createImageData(cols, rows), pixels = image.data;
    for (let index = 0; index < field.length; index++) {
      const color = illuminatedColor(field[index], pink[index]);
      const p = index * 4;
      pixels[p] = color[0]; pixels[p + 1] = color[1]; pixels[p + 2] = color[2]; pixels[p + 3] = 255;
    }
    context.putImageData(image, 0, 0); this.lightTexture.refresh();
  }

  private tint(x: number, y: number): number {
    let strength = 0;
    let pink = 0;
    for (const light of this.visible) {
      if (light.type === 'sakura') pink += this.strength(light, x, y);
      else strength += this.strength(light, x, y);
    }
    // Cool shadows become warm ivory near lanterns, never a white bloom wash.
    const [r, g, b] = illuminatedColor(strength, pink);
    return r << 16 | g << 8 | b;
  }

  private lightActor(actor: ShadowActor): void {
    if (!this.enabled) { actor.clearTint(); return; }
    const left = actor.x - actor.displayWidth / 2;
    const right = actor.x + actor.displayWidth / 2;
    const top = actor.y - actor.displayOriginY;
    actor.setTint(this.tint(left, top + 18), this.tint(right, top + 18),
      this.tint(left, actor.y - 7), this.tint(right, actor.y - 7));
  }

  private cast(actor: ShadowActor, groundY: number, ox: number, oy: number, hero = false): void {
    const elevation = Math.max(0, groundY - actor.y);
    // Blend the two strongest street lamps rather than abruptly flipping at a nearest-lamp boundary.
    const candidates = this.visible.filter(light => light.castsShadow && light.y < groundY - 12)
      .map(light => ({ light, weight: this.strength(light, actor.x, groundY - 25) }))
      .filter(item => item.weight > .025).sort((a, b) => b.weight - a.weight).slice(0, 2);
    let total = 0, direction = 0;
    for (const { light, weight } of candidates) {
      direction += Phaser.Math.Clamp((actor.x - light.x) / (groundY - light.y), -1.2, 1.2) * weight ** 3;
      total += weight ** 3;
    }
    direction = total ? direction / total : .22;
    const scale = 1 / (1 + elevation * .006);
    const alpha = Math.max(.035, (.3 + Math.min(.1, total * 2)) * Math.exp(-elevation / 110));
    if (hero) this.heroShadow = { direction, alpha, elevation, groundY };
    const spread = direction * .58;
    const offset = Phaser.Math.Clamp(direction * elevation * .2, -15, 15);
    // Flatten the actual current frame onto the walking plane. The transform leaves the sole fixed.
    this.projection.draw(this.shadowTexture.getContext(), actor, {
      x: actor.x + offset - ox, y: groundY + 1 - oy, alpha, scale, spread, flatten: .085,
    });
    this.renderedShadows++;
  }

  update(time: number, hero: ShadowActor, groundY: number): void {
    const started = performance.now();
    const view = cameraView(this.scene.cameras.main);
    const ox = Math.floor(view.x / CELL) * CELL, oy = Math.floor(view.y / CELL) * CELL;
    const width = Math.ceil(view.width) + CELL * 2, height = Math.ceil(view.height) + CELL * 2;
    this.shadowImage.setPosition(ox, oy);
    this.visible = this.village.lightSources.map((light, index) => this.source(light, time, index))
      .filter(light => light.x + light.reach > ox && light.x - light.reach < ox + width
      && light.y + light.reach > oy && light.y - light.reach < oy + height);
    this.lightActor(hero);
    this.heroTint = hero.tintTopLeft;
    for (const resident of this.village.residents) this.lightActor(resident.sprite);
    if (!this.enabled) return;
    const texture = this.shadowTexture;
    if (width > texture.width || height > texture.height) {
      texture.setSize(Math.max(texture.width, Math.ceil(width / 128) * 128), Math.max(texture.height, Math.ceil(height / 128) * 128));
      this.shadowImage.setSizeToFrame();
    }
    this.village.workshop.updateShadow(hero, this.projection);
    const ctx = texture.getContext(); ctx.clearRect(0, 0, texture.width, texture.height); ctx.imageSmoothingEnabled = false;
    this.renderedShadows = 0;
    for (const resident of this.village.residents) {
      if (resident.sprite.x > ox - 60 && resident.sprite.x < ox + width + 60) this.cast(resident.sprite, resident.groundY, ox, oy);
    }
    this.cast(hero, groundY, ox, oy, true);
    this.shadowTexture.refresh();
    this.renderMs = performance.now() - started;
  }
}
