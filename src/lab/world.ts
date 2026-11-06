import { World } from "../core/world";
import { Arena } from "../core/arena";
import { Director, type Pattern } from "../core/patterns";
import type { Input } from "../core/types";
import { C } from "../core/config";
import { HazardPool } from "../library/hazards";
import { LibraryProjectiles } from "../library/projectiles";
import { PatternInstance, type PatternHost } from "../library/runtime";
import { getPattern } from "../library/registry";
import { defaultRunOptions, type RunOptions } from "../library/types";
export class LaboratoryArena extends Arena {
  previousY = 621;
  constructor(readonly hazards: HazardPool) {
    super();
  }
  override resolve(p: { x: number; y: number; vx: number; vy: number }) {
    const ground = super.resolve(p);
    if (ground) return true;
    if (p.vy >= 0)
      for (const h of this.hazards.items)
        if (
          h.live &&
          h.kind === "platform" &&
          h.age >= h.warning &&
          h.age < h.warning + h.active &&
          Math.abs(p.x - h.x) <= h.width / 2 &&
          this.previousY + 17 <= h.y + 1 &&
          p.y + 17 >= h.y
        ) {
          p.y = h.y - 17;
          p.vy = 0;
          return true;
        }
    return false;
  }
}
export class LibraryDirector extends Director {
  override readonly hazardPool = new HazardPool();
  runners: PatternInstance[] = [];
  finished = false;
  sequenceIndex = 0;
  constructor(
    readonly world: LaboratoryWorld,
    readonly settings: RunOptions,
  ) {
    super();
    this.startGroup();
  }
  private startGroup() {
    const w = this.world,
      ids =
        this.settings.demo === "composite"
          ? ["P01", "P03"]
          : this.settings.demo === "sequence"
            ? [["P01", "P03", "P08"][this.sequenceIndex]]
            : [this.settings.id];
    const host: PatternHost = {
      source: w.boss,
      target: w.player,
      bounds: {
        left: w.arena.left,
        right: w.arena.right,
        top: 140,
        floor: 638,
      },
      bullets: w.bullets,
      hazards: this.hazardPool,
      release: () => {
        this.volley++;
        this.releasedAt = w.time;
      },
    };
    this.runners = ids.map(
      (id, i) =>
        new PatternInstance(getPattern(id), w.bullets.allocateOwner(), host, {
          difficulty: this.settings.difficulty,
          durationScale: this.settings.durationScale,
          seed: this.settings.seed + i * 73 + this.sequenceIndex * 13,
          density: this.settings.demo === "composite" ? 1.65 : 1,
        }),
    );
    const d = this.runners[0].definition;
    this.current = {
      id: d.id,
      name: d.name,
      hint: d.hint,
      color: d.color,
      telegraph: this.runners[0].telegraph,
      duration: this.runners[0].duration,
      recovery: d.recovery,
    };
    this.age = 0;
    this.volley = 0;
  }
  override update(dt: number, w: World) {
    this.hazardPool.update(dt);
    for (const r of this.runners) r.update(dt);
    const r =
      this.runners.find(
        (r) => r.stage !== "Finished" && r.stage !== "Stopped",
      ) ?? this.runners[0];
    this.age = r.stageAge;
    w.boss.state =
      r.stage === "Telegraph"
        ? "Telegraph"
        : r.stage === "Active"
          ? "Attack"
          : "Recovery";
    if (
      this.runners.every((r) => r.stage === "Finished" || r.stage === "Stopped")
    ) {
      if (this.settings.demo === "sequence" && this.sequenceIndex < 2) {
        this.sequenceIndex++;
        this.startGroup();
      } else this.finished = true;
    }
  }
  override clear(w: World) {
    for (const r of this.runners) r.stop();
    this.hazardPool.clear();
    w.bullets.clear(true);
  }
  stop() {
    this.clear(this.world);
    this.finished = true;
  }
}
export class LaboratoryWorld extends World {
  override bullets = new LibraryProjectiles();
  declare director: LibraryDirector;
  declare arena: LaboratoryArena;
  readonly settings: RunOptions;
  status: "running" | "success" | "defeat" | "stopped" = "running";
  stats = {
    hits: 0,
    dashes: 0,
    parryAttempts: 0,
    maxBullets: 0,
    maxHazards: 0,
  };
  constructor(options: Partial<RunOptions> = {}) {
    super();
    this.settings = { ...defaultRunOptions, ...options };
    getPattern(this.settings.id);
    this.god = this.settings.mode !== "challenge";
    this.director = new LibraryDirector(this, this.settings);
    this.arena = new LaboratoryArena(this.director.hazardPool);
  }

  override update(dt: number, input: Input) {
    if (this.status !== "running" || this.mode !== "playing") return;
    const freeze = this.hitstop > 0,
      oldDash = this.player.dashLeft;
    if (!freeze && input.parry && this.player.parryCooldown <= 0)
      this.stats.parryAttempts++;
    this.boss.hp = 1000;
    this.boss.phase = 1;
    this.arena.previousY = this.player.y;
    super.update(dt, input);
    if (!freeze) {
      if (this.player.dashLeft > 0 && oldDash === 0) this.stats.dashes++;
    }
    this.stats.maxBullets = Math.max(this.stats.maxBullets, this.bullets.count);
    this.stats.maxHazards = Math.max(
      this.stats.maxHazards,
      this.director.hazardPool.count,
    );
    if (this.player.hp <= 0) {
      this.status = "defeat";
      this.mode = "defeat";
      this.director.stop();
      this.bullets.clear();
    } else if (this.director.finished) {
      this.status = "success";
      this.mode = "victory";
      this.bullets.clear();
    }
  }
  override damagePlayer() {
    if (!this.player.invulnerable) this.stats.hits++;
    super.damagePlayer();
  }
  stop() {
    this.director.stop();
    this.bullets.clear();
    this.effects.length = 0;
    this.status = "stopped";
    this.mode = "paused";
  }
  labSnapshot() {
    return {
      ...this.snapshot(),
      settings: { ...this.settings },
      status: this.status,
      stats: {
        ...this.stats,
        parrySuccesses: this.parries,
        survivalTime: this.time,
      },
      patterns: this.director.runners.map((r) => r.snapshot()),
      sequenceIndex: this.director.sequenceIndex,
      hazardObjects: this.director.hazardPool.snapshot(),
      platforms: this.director.hazardPool.items.filter(
        (h) => h.live && h.kind === "platform",
      ).length,
      projectileStates: this.bullets.items
        .filter((b) => b.active)
        .map((b) => ({
          kind: b.kind,
          x: b.x,
          y: b.y,
          angle: b.angle,
          speed: b.speed,
          radius: b.radius,
          life: b.life,
        })),
      projectiles: {
        emitted: this.bullets.emitted,
        splits: this.bullets.splits,
        landings: this.bullets.landings,
      },
      pools: {
        bullets: this.bullets.capacity,
        hazards: this.director.hazardPool.items.length,
      },
    };
  }
}
