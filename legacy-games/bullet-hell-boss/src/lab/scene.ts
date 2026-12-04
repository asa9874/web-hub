import Phaser from "phaser";
import { C } from "../core/config";
import { emptyInput, type Input } from "../core/types";
import { Keyboard } from "../input";
import { preloadArt } from "../assets";
import { PolishModel } from "../polish/model";
import { loadSettings } from "../polish/settings";
import { PerformanceProbe } from "../perf";
import { patternLibrary } from "../library/registry";
import { defaultRunOptions, type RunOptions } from "../library/types";
import { LaboratoryWorld } from "./world";
import { LaboratoryView } from "./view";
import { LaboratoryUI } from "./ui";
export class LaboratoryScene extends Phaser.Scene {
  private world!: LaboratoryWorld;
  private ui!: LaboratoryUI;
  private view!: LaboratoryView;
  private keys!: Keyboard;
  private polish!: PolishModel;
  private perf = new PerformanceProbe();
  private options: RunOptions = { ...defaultRunOptions };
  private speed = 1;
  private manual = false;
  private accumulator = 0;
  private ending = 0;
  private errors: string[] = [];
  private ready = false;
  private lastFrame = 0;
  private fpsFrames = 0;
  private fpsElapsed = 0;
  private cueSerials = new Set<number>();
  private meteorLandings = 0;
  constructor() {
    super("laboratory");
  }
  init() {
    this.options = { ...defaultRunOptions };
    this.speed = 1;
    this.manual = false;
    this.accumulator =
      this.ending =
      this.lastFrame =
      this.fpsFrames =
      this.fpsElapsed =
        0;
    this.errors = [];
    this.ready = false;
    this.perf.reset();
  }
  preload() {
    preloadArt(this, this.errors);
  }
  create() {
    if (this.errors.length) {
      const e = document.createElement("div");
      e.id = "asset-error";
      e.textContent = "연구소 에셋 로딩 실패: " + this.errors.join(", ");
      document.getElementById("game")!.append(e);
      this.events.once("shutdown", () => e.remove());
      return;
    }
    this.world = new LaboratoryWorld(this.options);
    this.polish = new PolishModel(loadSettings());
    this.polish.observe(this.world);
    this.view = new LaboratoryView(this, this.polish, this.world);
    this.ui = new LaboratoryUI(document.getElementById("game")!, {
      start: (o) => this.startRun(o),
      restart: () => this.startRun({}),
      adjacent: (n) => {
        const current = this.world.director.runners[0].definition.id,
          index = patternLibrary.findIndex((p) => p.id === current);
        this.startRun({
          id: patternLibrary[(index + n + 18) % 18].id,
          demo: "single",
        });
      },
      gallery: () => this.gallery(),
      home: () => this.scene.start("menu"),
      pause: () => this.pause(),
      frame: () => this.frame(),
      speed: (n) => {
        this.speed = n;
        this.accumulator = 0;
      },
      repeat: (on) => {
        this.options.repeat = this.world.settings.repeat = on;
      },
      damage: (on) => {
        if (this.options.mode === "debug") this.world.god = !on;
      },
    });
    this.keys = new Keyboard((code) => {
      if (code === "Escape") {
        if (this.ui.inGallery) this.scene.start("menu");
        else this.pause();
      }
      if (code === "KeyR" && !this.ui.inGallery) this.startRun({});
      if (code === "F3" && !this.ui.inGallery) this.ui.toggleDebug();
      if (
        code === "Blur" &&
        this.world.mode === "playing" &&
        !this.ui.inGallery
      )
        this.pause();
    });
    const canvas = this.game.canvas;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "패턴 연구소: A/D 이동, Space 2단 점프, Shift 대시, X 패링",
    );
    const fit = () => this.ui.fit(canvas);
    this.scale.on("resize", fit);
    requestAnimationFrame(fit);
    this.gallery();
    if (
      import.meta.env.DEV ||
      new URLSearchParams(location.search).get("test") === "1"
    )
      (window as any).__lab = {
        start: (o: Partial<RunOptions>) => this.startRun(o),
        snapshot: () => this.world.labSnapshot(),
        status: () => this.world.status,
        visuals: () => this.view.snapshot(),
        perf: () => ({
          ...this.perf.stats(),
          runFps: (this.fpsFrames * 1000) / (this.fpsElapsed || 1),
        }),
        manual: (on: boolean) => {
          this.manual = on;
          this.accumulator = 0;
        },
        step: (n = 1, patch: Partial<Input> = {}) => {
          for (let i = 0; i < n; i++) {
            this.simulate({
              ...emptyInput(),
              ...patch,
              ...(i ? { jump: false, dash: false, parry: false } : {}),
            });
            this.polish.tick(C.step, this.world);
          }
          this.draw(0, true);
          return this.world.labSnapshot();
        },
        presentationStep: (seconds: number) => {
          this.polish.tick(seconds, this.world);
          this.draw(0, true);
        },
        speed: (n: number) => {
          this.speed = n;
          this.accumulator = 0;
        },
        pause: () => this.pause(),
        frame: () => this.frame(),
        gallery: () => this.gallery(),
        stop: () => {
          this.world.stop();
          this.polish.reset();
          this.view.draw(this.world, false, false, false);
          this.view.reset();
        },
        position: (p: Partial<LaboratoryWorld["player"]>) =>
          Object.assign(this.world.player, p),
        bossDefeat: () => {
          this.world.director.stop();
          this.world.bullets.clear();
          this.world.status = "success";
          this.world.mode = "victory";
        },
        configureVfx: (s: any) => this.polish.configure(s),
        diagnostics: () => ({
          children: this.children.length,
          shaders: this.children.list.filter((v) => v.type === "Shader").length,
          programs: (this.game.renderer as any).glProgramWrappers?.length ?? 0,
          buffers: (this.game.renderer as any).glBufferWrappers?.length ?? 0,
          restoreListeners: this.game.renderer.listenerCount("restorewebgl"),
          textures: this.textures.getTextureKeys().length,
        }),
        // Test-only load fixture: explicit injected bullets, never a pattern behavior.
        stress: (count = 300) => {
          for (let i = 0; i < count; i++)
            this.world.bullets.fire({
              x: 160 + (i % 25) * 39,
              y: 215 + Math.floor(i / 25) * 26,
              angle: (i % 2 ? 1 : -1) * 0.15,
              speed: 6,
              radius: 5,
              life: 30,
              style: 1 + (i % 3),
              color: 0xff8cb8,
            });
          this.draw(0, true);
        },
      };
    this.events.once("shutdown", () => {
      this.ready = false;
      this.world.stop();
      this.keys.destroy();
      this.view.destroy();
      this.ui.destroy();
      this.scale.off("resize", fit);
      delete (window as any).__lab;
    });
    this.ready = true;
  }
  private startRun(patch: Partial<RunOptions>) {
    this.world?.stop();
    this.options = { ...this.options, ...patch };
    this.options.durationScale = Math.max(
      0.75,
      Math.min(1.5, this.options.durationScale),
    );
    this.options.seed = Number(this.options.seed) >>> 0 || 1;
    this.world = new LaboratoryWorld(this.options);
    this.polish.observe(this.world);
    this.polish.introSkipped = true;
    this.view.reset();
    this.view.observe(this.world, this.polish.time);
    this.ui.prepare(this.world);
    this.accumulator = this.ending = this.fpsFrames = this.fpsElapsed = 0;
    this.cueSerials.clear();
    this.meteorLandings = 0;
    this.perf.reset();
    this.keys?.clear();
    this.game.canvas.focus();
    this.draw(0, true);
  }
  private gallery() {
    this.world.stop();
    this.polish.reset();
    this.polish.introSkipped = true;
    this.view.draw(this.world, false, false, false);
    this.view.reset();
    this.ui.gallery();
    this.keys?.clear();
    this.accumulator = 0;
  }
  private pause() {
    if (this.ui.inGallery || this.world.status !== "running") return;
    this.world.mode = this.world.mode === "paused" ? "playing" : "paused";
    this.keys.clear();
    this.accumulator = 0;
    this.draw(0, true);
  }
  private frame() {
    if (this.world.mode !== "paused" || this.world.status !== "running") return;
    this.world.mode = "playing";
    this.simulate(emptyInput());
    this.polish.tick(C.step, this.world);
    if (this.world.status === "running") this.world.mode = "paused";
    this.draw(0, true);
  }
  private simulate(input: Input) {
    this.world.update(C.step, input);
    this.polish.observe(this.world);
    this.view.observe(this.world, this.polish.time);
  }
  private draw(dt: number, force = false) {
    if (this.ui.inGallery) return;
    this.view.draw(this.world, this.ui.debug, this.ui.trace, !this.manual);
    this.ui.sync(
      this.world,
      (this.fpsFrames * 1000) / (this.fpsElapsed || 1),
      dt,
      force,
    );
  }
  update(_time: number, delta: number) {
    if (!this.ready) return;
    const now = performance.now(),
      raw = this.lastFrame ? now - this.lastFrame : delta;
    this.lastFrame = now;
    if (this.ui.inGallery) return;
    const start = performance.now();
    if (!this.manual) {
      if (this.world.mode === "playing") {
        this.accumulator += Math.min(delta / 1000, 0.05) * this.speed;
        let input =
          this.accumulator >= C.step ? this.keys.sample() : emptyInput();
        while (this.accumulator >= C.step) {
          this.simulate(input);
          input = { ...input, jump: false, dash: false, parry: false };
          this.accumulator -= C.step;
        }
      }
      this.polish.tick(Math.min(delta / 1000, 0.05) * this.speed, this.world);
      this.polish.sampleFrame(raw, this.world);
      if (this.world.mode === "playing") {
        this.fpsFrames++;
        this.fpsElapsed += raw;
      }
      if (this.world.status === "success" && this.options.repeat) {
        this.ending += delta / 1000;
        if (this.ending >= 1.1) this.startRun({});
      }
    }
    this.draw(delta / 1000);
    this.perf.record(raw, performance.now() - start);
  }
}
