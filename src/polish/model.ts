import type { World } from "../core/world";
import { CombatVfxObserver, type VfxEventType } from "./events";
import {
  presets,
  sanitizeSettings,
  type VfxSettings,
  type Quality,
} from "./settings";
export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  frame: number;
  color: number;
  spin: number;
  angle: number;
  priority: number;
}
export interface Ring {
  active: boolean;
  x: number;
  y: number;
  dx: number;
  dy: number;
  age: number;
  life: number;
  start: number;
  end: number;
  color: number;
  kind: number;
  priority: number;
}
export interface Ghost {
  active: boolean;
  x: number;
  y: number;
  direction: number;
  age: number;
  life: number;
}
const mint = 0xaaf9eb,
  gold = 0xffdb86,
  pink = 0xffa6d9,
  violet = 0xd2b4ff;
export class PolishModel {
  settings: VfxSettings;
  effectiveQuality: Quality;
  readonly particles: Particle[] = Array.from({ length: 256 }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    age: 0,
    life: 0,
    size: 0,
    frame: 6,
    color: mint,
    spin: 0,
    angle: 0,
    priority: 0,
  }));
  readonly rings: Ring[] = Array.from({ length: 32 }, () => ({
    active: false,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    age: 0,
    life: 0,
    start: 0,
    end: 0,
    color: mint,
    kind: 0,
    priority: 0,
  }));
  readonly ghosts: Ghost[] = Array.from({ length: 4 }, () => ({
    active: false,
    x: 0,
    y: 0,
    direction: 1,
    age: 0,
    life: 0.2,
  }));
  observer: CombatVfxObserver;
  time = 0;
  introAge = 0;
  terminalAge = 0;
  terminal = "";
  phaseAt = -20;
  parryAt = -20;
  hitAt = -20;
  counterAt = -20;
  dashAt = -20;
  jumpAt = -20;
  landAt = -20;
  turnAt = -20;
  releaseAt = -20;
  cueAt = -20;
  shootAt = -20;
  impactX = 0;
  impactY = 0;
  impactDirection = 0;
  landPower = 1;
  introSkipped = false;
  cameraX = 0;
  cameraY = 0;
  zoom = 1;
  flash = 0;
  dropped = 0;
  emitted = 0;
  peakParticles = 0;
  events: Partial<Record<VfxEventType, number>> = {};
  private cursor = 0;
  private ghostCursor = 0;
  private rng = 7894;
  private slow = 0;
  private recovery = 0;
  private frameTotal = 0;
  private frameCount = 0;
  constructor(settings: VfxSettings) {
    this.settings = sanitizeSettings(settings, settings.reducedMotion);
    this.effectiveQuality = this.settings.quality;
    this.observer = new CombatVfxObserver(this.emit, () => this.reset());
  }
  reset() {
    for (const p of this.particles) p.active = false;
    for (const r of this.rings) r.active = false;
    for (const g of this.ghosts) g.active = false;
    this.time = this.introAge = this.terminalAge = 0;
    this.introSkipped = false;
    this.terminal = "";
    this.phaseAt =
      this.parryAt =
      this.hitAt =
      this.counterAt =
      this.dashAt =
      this.jumpAt =
      this.landAt =
      this.turnAt =
      this.releaseAt =
      this.cueAt =
      this.shootAt =
        -20;
    this.cameraX = this.cameraY = 0;
    this.zoom = 1;
    this.flash = 0;
    this.events = {};
    this.dropped = this.emitted = this.peakParticles = 0;
    this.cursor = this.ghostCursor = 0;
    this.rng = 7894;
    this.slow = this.recovery = this.frameTotal = this.frameCount = 0;
    this.effectiveQuality = this.settings.quality;
  }
  configure(patch: Partial<VfxSettings>) {
    this.settings = sanitizeSettings(
      { ...this.settings, ...patch },
      this.settings.reducedMotion,
    );
    this.effectiveQuality = this.settings.quality;
    this.slow = this.recovery = 0;
    if (!this.settings.enabled) {
      for (const p of this.particles) p.active = false;
      for (const r of this.rings) r.active = false;
      for (const g of this.ghosts) g.active = false;
      this.cameraX = this.cameraY = 0;
      this.zoom = 1;
    }
  }
  observe(w: World) {
    this.observer.observe(w);
  }
  private random() {
    let x = this.rng;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rng = x >>> 0;
    return this.rng / 4294967296;
  }
  private burst(
    x: number,
    y: number,
    count: number,
    speed: number,
    color: number,
    priority = 1,
    frame = 6,
    bias?: number,
  ) {
    const limit = presets[this.effectiveQuality].particles,
      factor =
        this.effectiveQuality === "low"
          ? 0.35
          : this.effectiveQuality === "medium"
            ? 0.65
            : 1;
    count = Math.ceil(count * factor * this.settings.intensity);
    if (this.settings.reducedMotion) count = Math.ceil(count * 0.4);
    for (let n = 0; n < count; n++) {
      let index = -1;
      for (let i = 0; i < limit; i++) {
        const k = (this.cursor + i) % limit;
        if (!this.particles[k].active) {
          index = k;
          break;
        }
      }
      if (index < 0) {
        let min = priority;
        for (let i = 0; i < limit; i++)
          if (this.particles[i].priority < min) {
            index = i;
            min = this.particles[i].priority;
          }
      }
      if (index < 0) {
        this.dropped++;
        continue;
      }
      this.cursor = (index + 1) % limit;
      const p = this.particles[index],
        angle =
          bias === undefined
            ? this.random() * Math.PI * 2
            : bias + (this.random() - 0.5) * 1.5,
        v = speed * (0.45 + this.random() * 0.65);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v;
      p.age = 0;
      p.life = 0.18 + this.random() * 0.28;
      p.size = 3 + this.random() * 9;
      p.frame = frame;
      p.color = color;
      p.spin = (this.random() - 0.5) * 5;
      p.angle = angle;
      p.priority = priority;
      this.emitted++;
    }
  }
  private ring(
    x: number,
    y: number,
    start: number,
    end: number,
    life: number,
    color: number,
    priority = 1,
    kind = 0,
    direction = 0,
  ) {
    const limit = presets[this.effectiveQuality].rings;
    let r: Ring | undefined;
    for (let i = 0; i < limit; i++)
      if (!this.rings[i].active) {
        r = this.rings[i];
        break;
      }
    if (!r)
      for (let i = 0; i < limit; i++)
        if (this.rings[i].priority < priority) {
          r = this.rings[i];
          break;
        }
    if (!r) {
      this.dropped++;
      return;
    }
    Object.assign(r, {
      active: true,
      x,
      y,
      dx: Math.cos(direction),
      dy: Math.sin(direction),
      age: 0,
      life,
      start,
      end,
      color,
      kind,
      priority,
    });
  }
  emit = (
    type: VfxEventType,
    x: number,
    y: number,
    direction = 1,
    power = 1,
    pattern = "",
  ) => {
    this.events[type] = (this.events[type] ?? 0) + 1;
    if (type === "intro") {
      this.introAge = 0;
      return;
    }
    if (type === "victory" || type === "defeat") {
      this.terminal = type;
      this.terminalAge = 0;
    }
    if (type === "parry") {
      this.parryAt = this.time;
      this.impactX = x;
      this.impactY = y;
      this.impactDirection = direction;
    }
    if (type === "phase") this.phaseAt = this.time;
    if (type === "playerHit") this.hitAt = this.time;
    if (type === "counterHit") this.counterAt = this.time;
    if (type === "dash") this.dashAt = this.time;
    if (type === "jump" || type === "double") this.jumpAt = this.time;
    if (type === "land") {
      this.landAt = this.time;
      this.landPower = power;
    }
    if (type === "turn") this.turnAt = this.time;
    if (type === "release") this.releaseAt = this.time;
    if (type === "parryCue") this.cueAt = this.time;
    if (type === "shoot") this.shootAt = this.time;
    if (!this.settings.enabled) return;
    switch (type) {
      case "moveStart":
      case "stop":
      case "turn":
        this.burst(x, y, 5, 55, mint, 1, 6, direction > 0 ? Math.PI : 0);
        break;
      case "jump":
        this.ring(x, y, 8, 34, 0.22, mint, 2, 1);
        this.burst(x, y, 8, 65, mint, 2, 6, -Math.PI / 2);
        break;
      case "double":
        this.ring(x, y, 12, 48, 0.3, violet, 3);
        this.burst(x, y, 14, 105, violet, 3, 0);
        break;
      case "land":
        this.ring(x, y, 7, 30 + power * 12, 0.23, mint, 2, 1);
        this.burst(x, y, Math.round(7 * power), 75, mint, 2);
        break;
      case "dash":
        this.ring(x, y, 6, 37, 0.16, mint, 3, 1);
        this.burst(x, y, 16, 160, mint, 3, 0, direction > 0 ? Math.PI : 0);
        break;
      case "dashTrail": {
        const ghost = this.ghosts[this.ghostCursor++ % 4];
        Object.assign(ghost, {
          active: true,
          x,
          y,
          direction,
          age: 0,
          life: 0.17,
        });
        break;
      }
      case "dashEnd":
        this.burst(x, y, 5, 50, mint, 1);
        break;
      case "shoot":
        this.ring(x + direction * 12, y - 6, 3, 15, 0.1, mint, 1);
        break;
      case "bossHit":
        this.burst(x, y, 3, 60, mint, 1);
        break;
      case "bulletEnd":
        this.burst(x, y, 2, 35, pink, 0);
        break;
      case "playerHit":
        this.burst(x, y, 15, 130, pink, 3);
        this.ring(x, y, 5, 40, 0.2, pink, 3);
        break;
      case "counterHit":
        this.burst(x, y, 28, 200, gold, 4);
        this.ring(x, y, 10, 85, 0.24, gold, 4);
        break;
      case "parry":
        this.burst(x, y, 42, 245, gold, 5);
        this.ring(x, y, 6, 105, 0.22, gold, 5);
        this.ring(x, y, 5, 145, 0.32, 0xfff0c4, 5, 2, direction);
        break;
      case "parryCue":
        this.ring(x, y, 78, 22, 0.18, gold, 4);
        break;
      case "charge":
        this.ring(x, y, 95, 54, 0.55, pattern === "parry" ? gold : violet, 2);
        break;
      case "release":
        this.ring(
          x,
          y,
          20,
          pattern === "parry" ? 95 : 64,
          0.24,
          pattern === "parry" ? gold : pink,
          pattern === "parry" ? 3 : 1,
        );
        this.burst(
          x,
          y,
          pattern === "parry" ? 20 : pattern === "spiral" ? 4 : 9,
          100,
          pattern === "parry" ? gold : pink,
          2,
          6,
          pattern === "aim" ? direction : undefined,
        );
        break;
      case "groundImpact":
        this.ring(x, y, 12, 70 * power, 0.25, pink, 2, 1);
        this.burst(x, y, 12, 140, pink, 2, 6, -Math.PI / 2);
        break;
      case "phase":
        this.burst(x, y, 48, 190, violet, 4, 0);
        this.ring(x, y, 35, 190, 0.65, violet, 4);
        break;
      case "victory":
        this.burst(x, y, 72, 230, gold, 5, 0);
        this.ring(x, y, 12, 220, 0.65, gold, 5);
        break;
      case "defeat":
        this.burst(x, y, 16, 80, violet, 3);
        break;
    }
  };
  tick(dt: number, w: World) {
    if (w.mode === "paused") return;
    dt = Math.max(0, Math.min(dt, 0.1));
    this.time += dt;
    this.introAge += dt;
    if (this.terminal) this.terminalAge += dt;
    let active = 0;
    for (const p of this.particles) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-dt * 4);
      p.vy += 32 * dt;
      p.angle += p.spin * dt;
      active++;
    }
    for (const r of this.rings)
      if (r.active) {
        r.age += dt;
        if (r.age >= r.life) r.active = false;
      }
    for (const g of this.ghosts)
      if (g.active) {
        g.age += dt;
        if (g.age >= g.life) g.active = false;
      }
    this.peakParticles = Math.max(this.peakParticles, active);
    this.updateCamera(w);
  }
  private updateCamera(w: World) {
    this.cameraX = this.cameraY = 0;
    this.zoom = 1;
    this.flash = 0;
    if (!this.settings.enabled) return;
    const parry = this.time - this.parryAt,
      hit = this.time - this.hitAt,
      counter = this.time - this.counterAt,
      phase = this.time - this.phaseAt;
    let amplitude = parry < 0.1 ? 2.8 * (1 - parry / 0.1) : 0;
    if (hit < 0.07) amplitude = Math.max(amplitude, 1.8 * (1 - hit / 0.07));
    if (counter < 0.07)
      amplitude = Math.max(amplitude, 1 * (1 - counter / 0.07));
    if (amplitude > 0 && this.settings.shake && !this.settings.reducedMotion) {
      amplitude *= this.settings.intensity;
      this.cameraX = Math.sin(this.time * 187) * amplitude;
      this.cameraY = Math.sin(this.time * 139 + 1) * amplitude * 0.55;
    }
    if (!this.settings.reducedMotion) {
      if (phase >= 0 && phase < 1.1)
        this.zoom =
          1 +
          Math.sin((phase / 1.1) * Math.PI) * 0.018 * this.settings.intensity;
      if (this.terminal === "victory" && this.terminalAge < 0.9)
        this.zoom =
          1 +
          Math.sin((this.terminalAge / 0.9) * Math.PI) *
            0.028 *
            this.settings.intensity;
    }
    if (parry >= 0 && parry < 0.08)
      this.flash =
        (1 - parry / 0.08) *
        (this.settings.reduceFlashes ? 0.06 : 0.14) *
        this.settings.intensity;
  }
  sampleFrame(ms: number, w: World) {
    if (
      !this.settings.adaptive ||
      !this.settings.enabled ||
      w.mode !== "playing"
    )
      return;
    this.frameTotal += ms;
    this.frameCount++;
    if (this.frameCount < 60) return;
    const avg = this.frameTotal / this.frameCount;
    this.frameTotal = this.frameCount = 0;
    if (avg > 22) {
      this.slow++;
      this.recovery = 0;
    } else {
      this.slow = 0;
      this.recovery++;
    }
    if (this.slow >= 2) {
      this.effectiveQuality =
        this.effectiveQuality === "high" ? "medium" : "low";
      this.slow = 0;
    }
    if (this.recovery >= 10) {
      this.effectiveQuality = this.settings.quality;
      this.recovery = 0;
    }
  }
  get resultReady() {
    return (
      !this.terminal ||
      !this.settings.enabled ||
      this.terminalAge >= (this.terminal === "victory" ? 0.8 : 0.24)
    );
  }
  get introVisible() {
    return this.settings.enabled && !this.introSkipped && this.introAge < 0.85;
  }
  get playerScale() {
    if (!this.settings.enabled || this.settings.reducedMotion)
      return { x: 1, y: 1 };
    const j = this.time - this.jumpAt,
      l = this.time - this.landAt,
      t = this.time - this.turnAt;
    let v = 0;
    if (j < 0.13) v = 0.1 * (1 - j / 0.13);
    if (l < 0.12) v = -0.1 * this.landPower * (1 - l / 0.12);
    if (t < 0.09) v = -0.06 * (1 - t / 0.09);
    return {
      x: 1 - v * this.settings.intensity,
      y: 1 + v * this.settings.intensity,
    };
  }
  snapshot() {
    return {
      settings: { ...this.settings },
      effectiveQuality: this.effectiveQuality,
      time: this.time,
      terminalAge: this.terminalAge,
      resultReady: this.resultReady,
      events: { ...this.events },
      particles: this.particles.filter((p) => p.active).length,
      rings: this.rings.filter((p) => p.active).length,
      ghosts: this.ghosts.filter((p) => p.active).length,
      capacity: { particles: 256, rings: 32, ghosts: 4 },
      peakParticles: this.peakParticles,
      dropped: this.dropped,
      camera: { x: this.cameraX, y: this.cameraY, zoom: this.zoom },
      parryAge: this.time - this.parryAt,
      phaseAge: this.time - this.phaseAt,
    };
  }
}
