import Phaser from "phaser";
import { C } from "./core/config";
import { World } from "./core/world";
import { emptyInput, type Input } from "./core/types";
import { Keyboard } from "./input";
import { BattleRenderer } from "./render";
import { Hud } from "./ui";
import { PerformanceProbe } from "./perf";
import { preloadArt } from "./assets";
import { PolishModel } from "./polish/model";
import {
  loadSettings,
  saveSettings,
  type VfxSettings,
} from "./polish/settings";
export class BattleScene extends Phaser.Scene {
  world = new World();
  private keys!: Keyboard;
  private view!: BattleRenderer;
  private hud!: Hud;
  private accumulator = 0;
  private perf = new PerformanceProbe();
  private manual = false;
  private frozenPresentation = false;
  private lastFrameAt = 0;
  private assetErrors: string[] = [];
  private ready = false;
  private polish!: PolishModel;
  constructor() {
    super("battle");
  }
  init() {
    this.world = new World();
    this.ready = false;
    this.manual = this.frozenPresentation = false;
    this.accumulator = this.lastFrameAt = 0;
    this.assetErrors = [];
    this.perf.reset();
  }
  preload() {
    const loading = document.createElement("div");
    loading.id = "art-loading";
    loading.setAttribute("role", "status");
    loading.textContent = "달빛 정원에 들어가는 중…";
    document.getElementById("game")!.append(loading);
    preloadArt(this, this.assetErrors);
  }
  create() {
    document.getElementById("art-loading")?.remove();
    for (const key of ["player", "boss", "magic", "arena"])
      if (!this.textures.exists(key)) this.assetErrors.push(key);
    if (this.assetErrors.length) {
      const alert = document.createElement("div");
      alert.id = "asset-error";
      alert.setAttribute("role", "alert");
      alert.textContent =
        "게임 이미지 로딩 실패: " +
        [...new Set(this.assetErrors)].join(", ") +
        " · 새로고침하여 다시 시도하세요.";
      document.getElementById("game")!.append(alert);
      return;
    }
    this.polish = new PolishModel(loadSettings());
    this.polish.observe(this.world);
    this.view = new BattleRenderer(this, this.polish);
    this.keys = new Keyboard((code) => {
      if (code === "KeyR") this.restart();
      if (
        code === "Escape" &&
        (this.world.mode === "playing" || this.world.mode === "paused")
      ) {
        this.world.mode = this.world.mode === "paused" ? "playing" : "paused";
        this.keys.clear();
      }
      if (code === "Blur" && this.world.mode === "playing") {
        this.world.mode = "paused";
        this.accumulator = 0;
      }
      if (code === "F3") this.hud.toggle();
    });
    this.hud = new Hud(
      document.getElementById("game")!,
      {
        resume: () => {
          this.world.mode = "playing";
          this.keys.clear();
          this.game.canvas.focus();
        },
        restart: () => this.restart(),
        menu: () => this.scene.start("menu"),
        pattern: (pattern, seed) => {
          this.world.options = { pattern, seed };
          this.restart();
        },
        heal: () => {
          this.world.player.hp = C.player.hp;
          this.world.player.hurtLeft = 0;
          if (this.world.mode === "defeat") this.world.mode = "playing";
        },
        bossReset: () => {
          this.world.boss.hp = C.boss.hp;
          this.world.boss.phase = 1;
          this.world.boss.state = "Idle";
          this.world.director.age = 0;
          this.world.director.clear(this.world);
          if (this.world.mode === "victory") this.world.mode = "playing";
        },
        god: (on) => {
          this.world.god = on;
        },
        benchmark: () => {
          this.world.startBenchmark();
          this.perf.reset();
        },
      },
      this.polish,
    );
    this.game.canvas.tabIndex = 0;
    this.game.canvas.setAttribute(
      "aria-label",
      "보스전: A/D 이동, Space 점프, Shift 대시, Z 사격, X 패링",
    );
    const fit = () => this.hud.fit(this.game.canvas);
    this.scale.on("resize", fit);
    requestAnimationFrame(fit);
    if (
      import.meta.env.DEV ||
      new URLSearchParams(location.search).get("test") === "1"
    ) {
      (window as any).__battle = {
        snapshot: () => this.world.snapshot(),
        visuals: () => this.view.snapshot(),
        polish: () => this.view.polishView.snapshot(),
        configureVfx: (patch: Partial<VfxSettings>) => {
          this.polish.configure(patch);
          saveSettings(this.polish.settings);
          this.hud.sync(this.world, this.perf, 1, true);
        },
        presentationStep: (seconds: number) => {
          for (let left = seconds; left > 0; left -= 0.02)
            this.polish.tick(Math.min(0.02, left), this.world);
          this.view.draw(this.world, this.hud.debug);
          this.hud.sync(this.world, this.perf, 1, true);
        },
        perf: () => this.perf.stats(),
        perfReset: () => this.perf.reset(),
        freezePresentation: (value: boolean) => {
          this.frozenPresentation = value;
        },
        manual: (value: boolean) => {
          this.manual = value;
          this.accumulator = 0;
        },
        step: (
          n = 1,
          patch: Partial<Input> = {},
          advancePresentation = false,
        ) => {
          for (let i = 0; i < n; i++) {
            this.simulate({
              ...emptyInput(),
              ...patch,
              ...(i ? { jump: false, dash: false, parry: false } : {}),
            });
            if (advancePresentation) this.polish.tick(C.step, this.world);
          }
          this.hud.sync(this.world, this.perf, 1, true);
          this.view.draw(this.world, this.hud.debug);
          return this.world.snapshot();
        },
        restart: (options?: World["options"]) => {
          if (options) this.world.options = options;
          this.restart();
        },
        scenario: (name: string) => this.scenario(name),
        god: (value: boolean) => (this.world.god = value),
        benchmark: () => {
          this.world.startBenchmark();
          this.perf.reset();
        },
      };
    }
    this.events.once("shutdown", () => {
      this.keys.destroy();
      this.hud.destroy();
      this.view.destroy();
      this.scale.off("resize", fit);
      delete (window as any).__battle;
    });
    this.ready = true;
  }
  private restart() {
    const god = this.world.god;
    this.world = new World({ ...this.world.options });
    this.world.god = god;
    this.polish.observe(this.world);
    this.accumulator = 0;
    this.keys.clear();
    if (this.hud) this.hud.sync(this.world, this.perf, 1, true);
    this.game.canvas.focus();
  }
  private simulate(input: Input) {
    if (input.move || input.jump || input.dash || input.shoot)
      this.polish.introSkipped = true;
    this.world.update(C.step, input);
    this.polish.observe(this.world);
    this.view.observe(this.world);
  }
  private scenario(name: string) {
    this.restart();
    const w = this.world;
    if (name === "phase") w.boss.hp = 500;
    if (name === "victory") w.boss.hp = 0;
    if (name === "defeat") w.player.hp = 0;
    if (name === "special" || name === "ordinary")
      w.bullets.spawn(
        name === "special" ? "special" : "enemy",
        w.player.x + 90,
        w.player.y,
        Math.PI,
        990,
        name === "special" ? 10 : 5,
        3,
      );
    if (name === "hurt")
      w.bullets.spawn("enemy", w.player.x, w.player.y, 0, 1, 5, 3);
  }
  update(_time: number, delta: number) {
    if (!this.ready) return;
    const start = performance.now();
    if (!this.manual) {
      this.accumulator += Math.min(delta / 1000, 0.05);
      if (this.accumulator >= C.step) {
        let input = this.keys.sample();
        if (input.move || input.jump || input.dash || input.shoot)
          this.polish.introSkipped = true;
        while (this.accumulator >= C.step) {
          this.simulate(input);
          input = { ...input, jump: false, dash: false, parry: false };
          this.accumulator -= C.step;
        }
      }
    }
    if (!(this.manual && this.frozenPresentation))
      this.polish.tick(Math.min(delta / 1000, 0.05), this.world);
    if (this.lastFrameAt && !this.manual)
      this.polish.sampleFrame(start - this.lastFrameAt, this.world);
    this.view.draw(this.world, this.hud.debug);
    this.hud.sync(this.world, this.perf, delta / 1000);
    if (this.lastFrameAt)
      this.perf.record(start - this.lastFrameAt, performance.now() - start);
    this.lastFrameAt = start;
  }
}
