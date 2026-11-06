import Phaser from "phaser";
import {
  createFrame,
  clearFrame,
  painterFor,
  composite,
  hex,
} from "../../vendor/pixelfx/src/core/index.js";
import type { World } from "../core/world";
import type { PolishModel } from "../polish/model";
import spells from "../spells/manifest.json";
const fieldKeys = [
  "ice-field",
  "fire-field",
  "storm-field",
  "void-field",
  "sun-field",
  "stone-field",
] as const;
/** Spell fields: native PixelFX art inside authoritative hit geometry, fixed pools. */
export class PixelDanger {
  private frame = createFrame(640, 360);
  private pixels = new ImageData(640, 360);
  private texture: Phaser.Textures.CanvasTexture;
  private image: Phaser.GameObjects.Image;
  private ornaments: Phaser.GameObjects.Image[];
  private count = 0;
  private cues = 0;
  private active = 0;
  private colors = new Map<number, number>();
  constructor(
    private scene: Phaser.Scene,
    private polish: PolishModel,
  ) {
    const key = `spell-fields-${scene.sys.settings.key}`;
    this.texture = scene.textures.createCanvas(key, 640, 360)!;
    this.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.image = scene.add
      .image(0, 0, key)
      .setOrigin(0)
      .setScale(2)
      .setDepth(29)
      .setCrop(11, 70, 618, 249);
    this.ornaments = Array.from({ length: 128 }, () =>
      scene.add.image(0, 0, "spell-ice-field").setDepth(17).setVisible(false),
    );
  }
  private color(c: number) {
    if (!this.colors.has(c))
      this.colors.set(c, hex("#" + c.toString(16).padStart(6, "0")));
    return this.colors.get(c)!;
  }
  draw(w: World) {
    clearFrame(this.frame);
    const p = painterFor(this.frame),
      ink = hex("#0b1227"),
      white = hex("#fff2d1"),
      gold = hex("#ffdb80");
    this.count = this.cues = this.active = 0;
    const rgba = (c: number, a: number) =>
      (c & 0xffffff) | (Math.round(a * 255) << 24);
    const dashed = (
      x: number,
      y: number,
      x2: number,
      y2: number,
      c: number,
    ) => {
      const n = Math.max(1, Math.ceil(Math.hypot(x2 - x, y2 - y) / 4));
      for (let j = 0; j < n; j += 2) {
        const a = j / n,
          b = Math.min(1, (j + 1) / n);
        p.line(
          x + (x2 - x) * a,
          y + (y2 - y) * a,
          x + (x2 - x) * b,
          y + (y2 - y) * b,
          c,
          0.8,
        );
      }
    };
    const hazards = w.director.hazardPool.items;
    for (let i = 0; i < 128; i++) {
      const h = hazards[i],
        v = this.ornaments[i];
      v.setVisible(false);
      if (!h?.live) continue;
      const warning = h.age < h.warning,
        active = w.director.hazardPool.active(h),
        fade =
          h.age >= h.warning + h.active
            ? Math.max(
                0,
                1 - (h.age - h.warning - h.active) / Math.max(0.001, h.fade),
              )
            : 1;
      if (fade <= 0) continue;
      this.count++;
      if (active) this.active++;
      const x = h.x / 2,
        y = h.y / 2,
        c = this.color(h.color),
        progress = Math.min(1, h.age / Math.max(0.001, h.warning)),
        family = Math.max(0, Math.min(5, h.style - 20));
      if (h.kind === "sigil") {
        if (!warning) continue;
        if (h.style === 30 || h.style === 34) {
          dashed(x, y, h.x2 / 2, h.y2 / 2, c);
          continue;
        }
        const r = (h.radius / 2) * (1.55 - 0.55 * progress);
        p.ring(x, y, r, 1, c, 0.85);
        p.ring(x, y, Math.max(2, r - 4), 1, c, 0.35);
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          p.poly(
            [
              [x + Math.cos(a) * r, y + Math.sin(a) * r - 2],
              [x + Math.cos(a) * r + 2, y + Math.sin(a) * r],
              [x + Math.cos(a) * r, y + Math.sin(a) * r + 2],
              [x + Math.cos(a) * r - 2, y + Math.sin(a) * r],
            ],
            c,
          );
        }
        if (h.style === 9 && h.warning - h.age <= 0.18) {
          this.cues++;
          p.line(x - 20, y, x + 20, y, ink);
          p.line(x, y - 20, x, y + 20, ink);
          p.line(x - 18, y, x + 18, y, white);
          p.line(x, y - 18, x, y + 18, white);
          p.ring(x, y, 6, 2, gold);
        }
        continue;
      }
      if (h.kind === "platform") {
        p.rect(x - h.width / 4, y, h.width / 2, 3, ink);
        p.line(x - h.width / 4, y, x + h.width / 4, y, hex("#a2f0df"));
        for (let k = 0; k < h.width / 2; k += 8)
          p.rect(x - h.width / 4 + k, y + 2, 4, 2, hex("#387c81"));
        continue;
      }
      // Mandatory edges are independent of the optional VFX setting. The solid portion is dangerous.
      const alpha = active ? 0.38 : warning ? 0.06 : 0.04;
      if (h.kind === "line") {
        const x2 = h.x2 / 2,
          y2 = h.y2 / 2,
          width = h.width / 2;
        if (active) {
          p.beam(x, y, x2, y2, width + 2, ink, fade);
          p.beam(x, y, x2, y2, width, rgba(c, 0.8 * fade));
          p.beam(x, y, x2, y2, Math.max(1, width * 0.3), white, fade);
        } else {
          dashed(x, y, x2, y2, c);
          p.circle(x, y, 2, c);
          p.circle(x2, y2, 2, c);
        }
        // Segmented arcing veins live INSIDE the capsule, never outside its edge.
        if (active)
          for (let t = 0; t < 1; t += 0.06) {
            const xx = x + (x2 - x) * t,
              yy = y + (y2 - y) * t;
            p.rect(xx - 1, yy - 1, 2, 2, white, fade);
          }
      } else if (h.kind === "circle" || h.kind === "ring") {
        const r = h.radius / 2;
        if (h.kind === "ring") {
          const half = h.width / 4;
          p.ring(x, y, r + half, h.width / 2, rgba(c, active ? 0.58 : 0.13));
          p.ring(x, y, r + half, 1, c, fade);
          p.ring(x, y, Math.max(1, r - half), 1, c, fade);
        } else {
          p.circle(x, y, r, rgba(c, alpha * fade));
          p.ring(x, y, r, active ? 2 : 1, c, fade);
        }
        const teeth = 8;
        for (let k = 0; k < teeth; k++) {
          const a = (k * Math.PI * 2) / teeth,
            rr = warning ? r * (1.25 - 0.25 * progress) : r;
          p.line(
            x + Math.cos(a) * (rr - 3),
            y + Math.sin(a) * (rr - 3),
            x + Math.cos(a) * rr,
            y + Math.sin(a) * rr,
            active ? white : c,
            fade,
          );
        }
      } else {
        const l = x - h.width / 4,
          t = y - h.height / 4,
          ww = h.width / 2,
          hh = h.height / 2;
        p.rect(l, t, ww, hh, rgba(c, alpha * fade));
        if (active) {
          p.rect(l, t, ww, 1, white, fade);
          p.rect(l, t + hh - 1, ww, 1, white, fade);
          p.rect(l, t, 1, hh, c, fade);
          p.rect(l + ww - 1, t, 1, hh, c, fade);
        } else {
          dashed(l, t, l + ww, t, c);
          dashed(l + ww, t, l + ww, t + hh, c);
          dashed(l + ww, t + hh, l, t + hh, c);
          dashed(l, t + hh, l, t, c);
          p.rect(l, t + hh - 2, ww * progress, 2, c, fade);
        }
        if (active) {
          for (let k = 0; k < ww; k += 8) {
            const tip = family === 0 || family === 5 ? 12 : 5;
            p.poly(
              [
                [l + k, t + hh],
                [l + k + 3, t + hh - tip],
                [l + k + 6, t + hh],
              ],
              c,
              fade,
            );
          }
        }
      }
      if (
        this.polish.settings.enabled &&
        this.polish.settings.intensity > 0 &&
        h.kind !== "line" &&
        h.kind !== "ring"
      ) {
        const key = fieldKeys[family],
          sheet = spells.sheets[key];
        const hit =
          family === 2
            ? 0.85
            : family === 3
              ? 2.6
              : family === 4
                ? 0.66
                : family === 0 || family === 5
                  ? 0.8
                  : 0;
        const duration = sheet.frames / sheet.fps,
          local = sheet.loop
            ? h.age % duration
            : warning
              ? progress * hit
              : active
                ? hit + 0.04 + ((h.age - h.warning) / h.active) * 0.3
                : hit + 0.4 + (1 - fade) * (duration - hit - 0.4);
        v.setTexture(
          sheet.key,
          Math.max(
            0,
            Math.min(sheet.frames - 1, Math.floor(local * sheet.fps)),
          ),
        )
          .setOrigin(0.5)
          .setPosition(h.x, h.y)
          .setDisplaySize(
            h.kind === "circle" ? h.radius * 2 : h.width,
            h.kind === "circle" ? h.radius * 2 : h.height,
          )
          .setAlpha(0.9 * this.polish.settings.intensity * fade)
          .setVisible(true);
      }
    }
    if (w.player.parryLeft > 0) {
      const x = w.player.x / 2,
        y = w.player.y / 2;
      p.polyline(
        [
          [x - 11, y],
          [x, y - 11],
          [x + 11, y],
          [x, y + 11],
          [x - 11, y],
        ],
        gold,
      );
    }
    composite(this.frame, this.pixels.data, null);
    this.texture.context.putImageData(this.pixels, 0, 0);
    this.texture.refresh();
  }
  reset() {
    clearFrame(this.frame);
    this.pixels.data.fill(0);
    this.texture.context.putImageData(this.pixels, 0, 0);
    this.texture.refresh();
    for (const v of this.ornaments) v.setVisible(false);
    this.count = this.cues = this.active = 0;
  }
  snapshot() {
    return {
      system: "pixelfx-spells-v2",
      hazardsDrawn: this.count,
      activeGeometry: this.active,
      timingCues: this.cues,
      buffer: [640, 360],
      textures: 1,
      fieldImagePool: 128,
      fieldImages: this.ornaments.filter((v) => v.visible).length,
    };
  }
  destroy() {
    for (const v of this.ornaments) v.destroy();
    this.image.destroy();
    if (this.texture.manager) this.scene.textures.remove(this.texture.key);
  }
}
