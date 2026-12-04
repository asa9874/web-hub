import Phaser from "phaser";
import { C } from "./core/config";
import type { World } from "./core/world";
import { registerAnimations } from "./assets";
import { playerVisualState, bossVisualState } from "./visual-state";
import { PolishModel } from "./polish/model";
import { PixelEffects } from "./pixel/effects";
import { PixelDanger } from "./pixel/danger";
import manifest from "./pixel/manifest.json";
import spells from "./spells/manifest.json";
export class BattleRenderer {
  private background: Phaser.GameObjects.Image;
  private marker: Phaser.GameObjects.Graphics;
  private player: Phaser.GameObjects.Sprite;
  private boss: Phaser.GameObjects.Sprite;
  private bullets: Phaser.GameObjects.Image[];
  readonly polishView: PixelEffects;
  readonly danger: PixelDanger;
  private pState = "";
  private bState = "";
  private lastWorld: World | null = null;
  constructor(
    private scene: Phaser.Scene,
    readonly polish: PolishModel,
  ) {
    registerAnimations(scene);
    for (const key of [
      "player",
      "boss",
      "magic",
      "arena",
      ...Object.values(manifest.sheets).map((s) => s.key),
      ...Object.values(spells.sheets).map((s) => s.key),
    ])
      scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.background = scene.add
      .image(0, 0, "arena")
      .setOrigin(0)
      .setScale(2)
      .setDepth(0);
    this.player = scene.add
      .sprite(0, 0, "player")
      .setOrigin(0.5, 59 / 64)
      .setScale(2)
      .setDepth(20);
    this.boss = scene.add
      .sprite(0, 0, "boss")
      .setOrigin(0.5, 0.5)
      .setScale(2)
      .setDepth(18);
    this.marker = scene.add.graphics().setDepth(40);
    this.bullets = Array.from({ length: 1600 }, () =>
      scene.add.image(0, 0, "magic", 1).setDepth(30).setVisible(false),
    );
    this.polishView = new PixelEffects(scene, polish);
    this.danger = new PixelDanger(scene, polish);
  }
  observe(w: World) {
    this.polishView.observe(w);
  }
  reset() {
    this.polishView.reset();
    this.danger.reset();
  }
  draw(w: World, debug: boolean) {
    const p = w.player,
      b = w.boss,
      m = this.polish,
      s = m.settings,
      marker = this.marker;
    marker.clear();
    if (this.lastWorld !== w) {
      this.lastWorld = w;
      this.pState = this.bState = "";
    }
    const ps = playerVisualState(w),
      parry = ["P16", "P17", "P18"].includes(w.director.current.id),
      sigil = (w.director as any).hazardPool?.items.some(
        (h: any) =>
          h.live && h.kind === "sigil" && h.style === 9 && h.age < h.warning,
      ),
      bs = sigil
        ? "special"
        : b.state === "Attack" && m.time - m.releaseAt < 0.18
          ? parry
            ? "parryRelease"
            : "release"
          : bossVisualState(w);
    if (ps !== this.pState) {
      this.player.play("player-" + ps);
      this.pState = ps;
    }
    if (bs !== this.bState) {
      this.boss.play("boss-" + bs);
      this.bState = bs;
    }
    if (w.mode === "paused" || w.hitstop > 0) {
      this.player.anims.pause();
      this.boss.anims.pause();
    } else {
      this.player.anims.resume();
      this.boss.anims.resume();
    }
    const facing = p.dashLeft > 0 ? Math.sign(p.vx) : p.facing;
    this.player
      .setPosition(p.x, p.y + 17)
      .setDisplaySize(128, 128)
      .setFlipX(facing < 0)
      .setVisible(
        !p.hurtLeft || Math.floor(w.time * 17) % 2 === 0 || w.mode === "defeat",
      )
      .setTint(
        p.dashLeft > 0
          ? 0xb2fff0
          : p.hurtLeft > C.player.hurtInvuln - 0.08
            ? 0xffb0a0
            : 0xffffff,
      );
    this.boss
      .setPosition(b.x, b.y)
      .setFlipX(b.x > p.x)
      .setTint(m.time - m.counterAt < 0.1 ? 0xffedaa : 0xffffff)
      .setAlpha(
        w.mode === "victory" ? Math.max(0, 1 - m.terminalAge / 0.7) : 1,
      );
    this.background.setTint(b.phase === 2 ? 0xdfb5ee : 0xffffff);
    const extra = (w.bullets as any).extra;
    for (let i = 0; i < w.bullets.capacity; i++) {
      const q = w.bullets.items[i],
        v = this.bullets[i];
      if (!q.active) {
        v.setVisible(false);
        continue;
      }
      const special = q.kind === "special" || q.kind === "counter",
        friendly = q.kind === "shot" || q.kind === "counter";
      if (special || (q.kind === "enemy" && q.length > 0)) {
        const sheet = special
          ? spells.sheets["sun-lance"]
          : spells.sheets["ice-lance"];
        v.setTexture(sheet.key, Math.floor(w.time * sheet.fps) % sheet.frames)
          .setOrigin(
            sheet.pivot[0] / sheet.width,
            sheet.pivot[1] / sheet.height,
          )
          .setScale(1)
          .setRotation(q.angle)
          .setAlpha(1);
      } else {
        const family =
          q.kind === "shot"
            ? 0
            : Math.max(0, Math.min(5, (extra?.[i].style ?? 21) - 20));
        v.setTexture(
          q.kind === "shot" ? "magic" : spells.sheets.missiles.key,
          q.kind === "shot" ? 0 : family * 8 + (Math.floor(w.time * 12) % 8),
        )
          .setOrigin(0.5)
          .setScale(q.kind === "shot" ? 1 : q.radius / 7)
          .setRotation(q.kind === "shot" ? 0 : q.angle)
          .setAlpha(q.kind === "shot" ? 0.7 : 1);
      }
      v.setVisible(true)
        .setPosition(q.x, q.y)
        .setDepth(friendly ? 12 : 30);
      if (q.kind === "special") {
        marker.lineStyle(1, 0xffe3a0);
        marker.strokeCircle(q.x, q.y, Math.max(9, q.radius + 2));
      }
      if (debug && !friendly) {
        marker.lineStyle(1, 0xff5566);
        if (q.length) {
          const dx = (Math.cos(q.angle) * q.length) / 2,
            dy = (Math.sin(q.angle) * q.length) / 2;
          marker.lineBetween(q.x - dx, q.y - dy, q.x + dx, q.y + dy);
          marker.strokeCircle(q.x - dx, q.y - dy, q.radius);
          marker.strokeCircle(q.x + dx, q.y + dy, q.radius);
        } else marker.strokeCircle(q.x, q.y, q.radius);
      }
    }
    this.danger.draw(w);
    if (w.mode !== "defeat") {
      marker.fillStyle(0x102031);
      marker.fillRect(p.x - 4, p.y - 4, 8, 8);
      marker.fillStyle(0xf0ffdb);
      marker.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    if (p.invulnerable) {
      marker.lineStyle(1, 0x87dfcb, 0.9);
      marker.strokeRect(p.x - 18, p.y - 34, 36, 50);
    }
    if (debug) {
      marker.lineStyle(1, 0x7bffb5);
      marker.strokeCircle(p.x, p.y, C.player.radius);
      marker.lineStyle(1, 0xd2a9ee);
      marker.strokeCircle(b.x, b.y, C.boss.radius);
    }
    this.polishView.draw(w, this.player.frame.name, facing);
  }
  snapshot() {
    return {
      system: "pixelfx",
      assets: [
        "player",
        "boss",
        "magic",
        "arena",
        ...Object.values(manifest.sheets).map((s) => s.key),
        ...Object.values(spells.sheets).map((s) => s.key),
      ].map((key) => ({ key, loaded: this.scene.textures.exists(key) })),
      player: {
        state: this.pState,
        frame: this.player.frame.name,
        x: this.player.x,
        y: this.player.y,
        width: this.player.displayWidth,
        height: this.player.displayHeight,
        originY: this.player.originY,
        flipX: this.player.flipX,
      },
      boss: {
        state: this.bState,
        frame: this.boss.frame.name,
        x: this.boss.x,
        y: this.boss.y,
        width: this.boss.displayWidth,
        height: this.boss.displayHeight,
      },
      activeBulletImages: this.bullets.filter((b) => b.visible).length,
      polish: this.polishView.snapshot(),
      danger: this.danger.snapshot(),
    };
  }
  destroy() {
    this.polishView.destroy();
    this.danger.destroy();
    for (const v of [
      this.background,
      this.marker,
      this.player,
      this.boss,
      ...this.bullets,
    ])
      v.destroy();
  }
}
