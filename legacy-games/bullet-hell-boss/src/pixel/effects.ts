import Phaser from "phaser";
import type { World } from "../core/world";
import { CombatVfxObserver, type VfxEventType } from "../polish/events";
import type { PolishModel } from "../polish/model";
import baseManifest from "./manifest.json";
import spellManifest from "../spells/manifest.json";
const manifest = {
  sheets: { ...baseManifest.sheets, ...spellManifest.sheets },
};
type EffectKey = keyof typeof manifest.sheets;
interface Slot {
  image: Phaser.GameObjects.Image;
  active: boolean;
  key: EffectKey;
  born: number;
  speed: number;
  priority: number;
  scale: number;
  offset: number;
}
/** Prebaked PixelFX frames. Fixed pool, no per-frame CPU pixel buffer or shader upload. */
export class PixelEffects {
  private slots: Slot[];
  private observer: CombatVfxObserver;
  private lastWorld: World | null = null;
  private ghosts: Phaser.GameObjects.Image[];
  private charges: Phaser.GameObjects.Image[];
  private seenBossHit = -10;
  private ambient: Phaser.GameObjects.Image[];
  private emitted = 0;
  private dropped = 0;
  private chargeCount = 0;
  constructor(
    private scene: Phaser.Scene,
    readonly model: PolishModel,
  ) {
    this.slots = Array.from({ length: 48 }, () => ({
      image: scene.add.image(0, 0, "pixel-hit").setDepth(19).setVisible(false),
      active: false,
      key: "hit",
      born: 0,
      speed: 1,
      priority: 0,
      scale: 1,
      offset: 0,
    }));
    this.ghosts = Array.from({ length: 4 }, () =>
      scene.add
        .image(0, 0, "player", 14)
        .setOrigin(0.5, 59 / 64)
        .setDepth(13)
        .setVisible(false),
    );
    this.charges = Array.from({ length: 4 }, () =>
      scene.add
        .image(0, 0, manifest.sheets["spell-charge"].key)
        .setDepth(16)
        .setVisible(false),
    );
    this.ambient = [64, 1228].map((x) =>
      scene.add
        .image(x, 430, "pixel-flame")
        .setOrigin(0.5, 1)
        .setScale(0.42)
        .setDepth(3)
        .setVisible(false),
    );
    this.observer = new CombatVfxObserver(
      (...args) => this.event(...args),
      () => this.reset(),
    );
  }
  reset() {
    for (const s of this.slots) {
      s.active = false;
      s.image.setVisible(false);
    }
    for (const v of [...this.ghosts, ...this.charges, ...this.ambient])
      v.setVisible(false);
    this.emitted = this.dropped = this.chargeCount = 0;
    this.seenBossHit = -10;
  }
  observe(w: World) {
    this.lastWorld = w;
    this.observer.observe(w);
  }
  private spawn(
    key: EffectKey,
    x: number,
    y: number,
    scale = 1,
    speed = 1,
    priority = 1,
    angle = 0,
  ) {
    if (!this.model.settings.enabled || this.model.settings.intensity === 0)
      return;
    const cap =
      this.model.effectiveQuality === "low"
        ? 12
        : this.model.effectiveQuality === "high"
          ? 48
          : 28;
    let slot: Slot | undefined;
    for (let i = 0; i < cap; i++)
      if (!this.slots[i].active || this.expired(this.slots[i])) {
        slot = this.slots[i];
        break;
      }
    if (!slot)
      for (let i = 0; i < cap; i++)
        if (this.slots[i].priority < priority) {
          slot = this.slots[i];
          break;
        }
    if (!slot) {
      this.dropped++;
      return;
    }
    const sheet = manifest.sheets[key];
    slot.active = true;
    slot.key = key;
    slot.born = this.model.time;
    slot.speed = speed;
    slot.priority = priority;
    slot.scale = scale;
    slot.offset =
      key === "sun-parry"
        ? 0.15
        : key === "void-hit"
          ? 0.52
          : key === "sun-hit"
            ? 0.55
            : key === "ice-hit"
              ? 0.16
              : 0;
    slot.image
      .setTexture(sheet.key, 0)
      .setDepth(key === "sun-hit" || key === "sun-parry" ? 23 : 19)
      .setOrigin(sheet.pivot[0] / sheet.width, sheet.pivot[1] / sheet.height)
      .setPosition(Math.round(x / 2) * 2, Math.round(y / 2) * 2)
      .setScale(scale)
      .setRotation(angle)
      .setVisible(true);
    this.emitted++;
  }
  private expired(s: Slot) {
    const a = manifest.sheets[s.key];
    return (
      Math.max(0, this.model.time - s.born) * s.speed * a.fps +
        s.offset * a.fps >=
      a.frames - 1
    );
  }
  private event(
    type: VfxEventType,
    x: number,
    y: number,
    direction = 0,
    power = 1,
    _pattern?: string,
  ) {
    if (type === "bossHit") {
      if (this.model.time - this.seenBossHit < 0.07) return;
      this.seenBossHit = this.model.time;
      this.spawn("hit", x, y, 0.7, 1.4, 1);
    } else if (type === "counterHit") this.spawn("sun-hit", x, y, 0.8, 2, 5);
    else if (type === "parry") this.spawn("sun-parry", x, y, 0.95, 2, 5);
    else if (type === "playerHit") this.spawn("storm-hit", x, y, 0.85, 1.7, 4);
    else if (
      type === "jump" ||
      type === "land" ||
      type === "stop" ||
      type === "turn"
    )
      this.spawn(
        "land",
        x,
        y + (type === "jump" ? 17 : 0),
        type === "land" ? 0.55 * power : 0.4,
        2.5,
        0,
      );
    else if (type === "double") this.spawn("phase", x, y, 0.48, 3.5, 2);
    else if (type === "shoot") this.spawn("hit", x, y, 0.3, 2.5, 0);
    else if (type === "dash")
      this.spawn(
        "slash",
        x - 12 * direction,
        y + 18,
        0.65,
        3,
        2,
        direction < 0 ? Math.PI : 0,
      );
    else if (type === "release") this.spawn("spell-charge", x, y, 0.5, 3, 2);
    else if (type === "groundImpact") {
      const family = ["P01", "P02", "P03", "P04"].includes(_pattern ?? "")
        ? "ice-hit"
        : ["P05", "P06", "P09"].includes(_pattern ?? "")
          ? "fire-hit"
          : ["P07", "P08"].includes(_pattern ?? "")
            ? "storm-hit"
            : ["P16", "P17", "P13", "P18"].includes(_pattern ?? "")
              ? "sun-hit"
              : "void-hit";
      this.spawn(family, x, y, 0.45, 2, 1);
    } else if (type === "phase") this.spawn("void-hit", x, y + 36, 1.2, 1.5, 5);
    else if (type === "victory") this.spawn("sun-hit", x, y + 30, 1.5, 1, 5);
    else if (type === "defeat") this.spawn("defeat", x, y + 17, 1.5, 1, 4);
  }
  draw(w: World, frame: string | number, facing: number) {
    const m = this.model,
      s = m.settings;
    this.observe(w);
    for (const q of this.slots) {
      if (!q.active) continue;
      if (this.expired(q) || !s.enabled) {
        q.active = false;
        q.image.setVisible(false);
        continue;
      }
      const sheet = manifest.sheets[q.key],
        age = Math.max(0, m.time - q.born);
      q.image
        .setFrame(
          Math.min(
            sheet.frames - 1,
            Math.floor((age * q.speed + q.offset) * sheet.fps),
          ),
        )
        .setAlpha(s.intensity * (s.reduceFlashes ? 0.72 : 1));
    }
    for (let i = 0; i < 4; i++) {
      const v = this.ghosts[i],
        q = m.ghosts[i],
        show =
          s.enabled &&
          !s.reducedMotion &&
          q.active &&
          (m.effectiveQuality !== "low" || i < 2);
      v.setVisible(show);
      if (show)
        v.setFrame(frame)
          .setPosition(Math.round(q.x / 2) * 2, Math.round((q.y + 17) / 2) * 2)
          .setDisplaySize(128, 128)
          .setFlipX(q.direction < 0)
          .setTint(0x6dc9bc)
          .setAlpha((1 - q.age / q.life) * 0.35 * s.intensity);
    }
    for (const v of this.charges) v.setVisible(false);
    this.chargeCount = 0;
    if (s.enabled) {
      const lab = (w as any).director.hazardPool?.items;
      if (lab) {
        for (const h of lab)
          if (
            h.live &&
            h.kind === "sigil" &&
            h.style === 9 &&
            h.age < h.warning &&
            this.chargeCount < 4
          )
            this.charge(h.x, h.y, h.age / h.warning, true);
      }
      if (w.boss.state === "Telegraph")
        this.charge(
          w.boss.x,
          w.boss.y,
          w.director.age / w.director.current.telegraph,
          ["P16", "P17", "P18"].includes(w.director.current.id),
        );
    }
    const flame = manifest.sheets.flame;
    for (const v of this.ambient)
      v.setVisible(s.enabled && s.ambient && !s.reducedMotion)
        .setFrame(Math.floor(m.time * flame.fps) % flame.frames)
        .setAlpha(0.65 * s.intensity);
    const camera = this.scene.cameras.main;
    camera
      ?.setScroll(Math.round(m.cameraX / 2) * 2, Math.round(m.cameraY / 2) * 2)
      .setZoom(s.reducedMotion ? 1 : m.zoom);
  }
  private charge(x: number, y: number, progress: number, gold: boolean) {
    const key = gold ? "gold-windup" : "spell-charge",
      sheet = manifest.sheets[key],
      v = this.charges[this.chargeCount++],
      scale = 0.8;
    v.setTexture(
      sheet.key,
      Math.min(sheet.frames - 1, Math.floor(progress * 1.6 * sheet.fps)),
    )
      .setOrigin(sheet.pivot[0] / sheet.width, sheet.pivot[1] / sheet.height)
      .setPosition(Math.round(x / 2) * 2, Math.round(y / 2) * 2)
      .setScale(scale)
      .setAlpha(0.55 * this.model.settings.intensity)
      .setVisible(true);
  }
  snapshot() {
    return {
      ...this.model.snapshot(),
      system: "pixelfx",
      backend:
        this.scene.game.renderer.type === Phaser.WEBGL
          ? "webgl-atlas"
          : "canvas-atlas",
      selectiveBloom: false,
      active: this.slots.filter((s) => s.active).length,
      charges: this.chargeCount,
      missingChargeTextures: this.charges.filter(
        (v) => v.texture.key === "__MISSING",
      ).length,
      pool: 48,
      emittedPixelEffects: this.emitted,
      droppedPixelEffects: this.dropped,
      objects: { effectImages: 48, ghosts: 4, charges: 4, ambient: 2 },
      instances: this.slots
        .filter((s) => s.active)
        .map((s) => ({
          key: s.key,
          frame: s.image.frame.name,
          x: s.image.x,
          y: s.image.y,
          depth: s.image.depth,
        })),
      visibleGhosts: this.ghosts.filter((v) => v.visible).length,
      boundWorld: this.lastWorld?.mode,
    };
  }
  destroy() {
    for (const s of this.slots) s.image.destroy();
    for (const v of [...this.ghosts, ...this.charges, ...this.ambient])
      v.destroy();
    this.scene.cameras.main?.setScroll(0, 0).setZoom(1);
  }
}
