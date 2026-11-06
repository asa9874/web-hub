import { Rng } from "../core/math";
import {
  difficultyValues,
  type Difficulty,
  type PatternContext,
  type PatternDefinition,
  type ProjectileSpec,
  type HazardSpec,
  type Stage,
} from "./types";
import { LibraryProjectiles } from "./projectiles";
import { HazardPool } from "./hazards";
export interface PatternHost {
  source: { x: number; y: number };
  target: { x: number; y: number };
  bounds: PatternContext["bounds"];
  bullets: LibraryProjectiles;
  hazards: HazardPool;
  release: () => void;
}
/** Engine and boss independent. One instance owns only its projectiles/hazards. */
export class PatternInstance {
  stage: Stage = "Telegraph";
  elapsed = 0;
  activeTime = 0;
  stageAge = 0;
  releases = 0;
  readonly telegraph: number;
  readonly duration: number;
  readonly recovery: number;
  readonly context: PatternContext;
  private fired = new Float64Array(16).fill(-1);
  constructor(
    readonly definition: PatternDefinition,
    readonly owner: number,
    readonly host: PatternHost,
    options: {
      difficulty?: Difficulty;
      durationScale?: number;
      seed?: number;
      density?: number;
    } = {},
  ) {
    const difficulty = options.difficulty ?? "normal",
      v = difficultyValues[difficulty];
    this.telegraph = definition.telegraph * v.warning;
    this.duration = definition.active * (options.durationScale ?? 1);
    this.recovery = definition.recovery;
    this.context = {
      time: 0,
      dt: 0,
      duration: this.duration,
      remaining: this.duration,
      source: host.source,
      target: host.target,
      bounds: host.bounds,
      rng: new Rng(options.seed ?? 9874),
      difficulty,
      speed: v.speed,
      cadence: v.cadence,
      gap: v.gap,
      warning: v.warning,
      density: options.density ?? 1,
      memory: Array(128).fill(-1),
      pulse: (slot, interval, start = 0, endMargin = 1.3) => {
        const t = this.activeTime - start,
          period = interval * v.cadence * (options.density ?? 1);
        if (t < 0 || this.duration - this.activeTime < endMargin) return false;
        const n = Math.floor((t + 1e-8) / period);
        if (n <= this.fired[slot]) return false;
        this.fired[slot] = n;
        return true;
      },
      shot: (s: ProjectileSpec) => {
        if (
          this.stage !== "Active" ||
          this.context.remaining < 0.06 ||
          Math.hypot(s.x - host.target.x, s.y - host.target.y) < 85
        )
          return;
        return host.bullets.fire(
          {
            ...s,
            speed: s.speed * v.speed,
            life: Math.min(s.life ?? 3.4, this.context.remaining),
          },
          owner,
        );
      },
      hazard: (s: HazardSpec) => {
        const warning = (s.warning ?? 0.8) * v.warning,
          fade = s.fade ?? 0.2,
          active = Math.min(
            s.active ?? 0.6,
            this.context.remaining - warning - fade,
          );
        if (active < 0.055) return;
        const h = host.hazards.spawn({
          ...s,
          warning,
          active,
          fade,
          vx: (s.vx ?? 0) * v.speed,
          vy: (s.vy ?? 0) * v.speed,
          omega: (s.omega ?? 0) * v.speed,
        });
        if (h) h.owner = owner;
        return h;
      },
      release: () => {
        this.releases++;
        host.release();
      },
    };
  }
  update(dt: number) {
    if (this.stage === "Finished" || this.stage === "Stopped") return;
    this.elapsed += dt;
    if (this.elapsed < this.telegraph) {
      this.stage = "Telegraph";
      this.stageAge = this.elapsed;
      return;
    }
    this.activeTime = Math.min(
      this.duration,
      Math.max(0, this.elapsed - this.telegraph),
    );
    this.context.time = this.activeTime;
    this.context.dt = dt;
    this.context.remaining = this.duration - this.activeTime;
    if (this.elapsed < this.telegraph + this.duration) {
      this.stage = "Active";
      this.stageAge = this.activeTime;
      this.definition.update(this.context);
      return;
    }
    // Active duration includes the final projectile/hazard drain, not just emissions.
    if (this.ownedCount() > 0) {
      this.stage = "Active";
      this.stageAge = this.duration;
      return;
    }
    this.stageAge = this.elapsed - this.telegraph - this.duration;
    this.stage = this.stageAge < this.recovery ? "Recovery" : "Finished";
  }
  ownedCount() {
    let n = 0;
    for (let i = 0; i < this.host.bullets.capacity; i++) {
      const b = this.host.bullets.items[i];
      if (
        b.active &&
        (b.kind === "enemy" || b.kind === "special") &&
        this.host.bullets.extra[i].owner === this.owner
      )
        n++;
    }
    for (const h of this.host.hazards.items)
      if (h.live && h.owner === this.owner) n++;
    return n;
  }
  stop() {
    for (let i = 0; i < this.host.bullets.capacity; i++)
      if (
        this.host.bullets.items[i].active &&
        this.host.bullets.extra[i].owner === this.owner &&
        (this.host.bullets.items[i].kind === "enemy" ||
          this.host.bullets.items[i].kind === "special")
      )
        this.host.bullets.release(i);
    for (const h of this.host.hazards.items)
      if (h.owner === this.owner) h.live = false;
    this.stage = "Stopped";
  }
  snapshot() {
    return {
      id: this.definition.id,
      stage: this.stage,
      elapsed: this.elapsed,
      activeTime: this.activeTime,
      stageAge: this.stageAge,
      total: this.telegraph + this.duration + this.recovery,
      releases: this.releases,
      remaining: Math.max(
        0,
        this.telegraph + this.duration + this.recovery - this.elapsed,
      ),
      owned: this.ownedCount(),
    };
  }
}
