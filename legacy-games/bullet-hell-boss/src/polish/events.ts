import type { World } from "../core/world";
export type VfxEventType =
  | "intro"
  | "moveStart"
  | "stop"
  | "turn"
  | "jump"
  | "double"
  | "land"
  | "dash"
  | "dashTrail"
  | "dashEnd"
  | "shoot"
  | "playerHit"
  | "bossHit"
  | "counterHit"
  | "charge"
  | "release"
  | "parryCue"
  | "parry"
  | "phase"
  | "victory"
  | "defeat"
  | "groundImpact"
  | "bulletEnd";
export interface VfxEvent {
  type: VfxEventType;
  x: number;
  y: number;
  direction: number;
  power: number;
  pattern: string;
}
export type VfxSink = (
  type: VfxEventType,
  x: number,
  y: number,
  direction?: number,
  power?: number,
  pattern?: string,
) => void;

/** Observes every fixed simulation step; no wrapping or mutation of World methods. */
export class CombatVfxObserver {
  private world: World | null = null;
  private effects = new WeakSet<object>();
  private hazards = new Set<number>();
  private signals = new Set<number>();
  private vx = 0;
  private vy = 0;
  private grounded = true;
  private dash = 0;
  private shots = 0;
  private hp = 1000;
  private hits = 0;
  private phase = 1;
  private state = "Idle";
  private volley = 0;
  private mode = "playing";
  private cue = false;
  private active = new Uint8Array(1600);
  private bx = new Float32Array(1600);
  private by = new Float32Array(1600);
  constructor(
    private emit: VfxSink,
    private reset: () => void,
  ) {}
  observe(w: World) {
    const p = w.player,
      b = w.boss,
      d = w.director;
    if (this.world !== w) {
      this.world = w;
      this.reset();
      this.active.fill(0);
      this.effects = new WeakSet();
      this.hazards.clear();
      this.signals.clear();
      this.vx = p.vx;
      this.vy = p.vy;
      this.grounded = p.grounded;
      this.dash = p.dashLeft;
      this.shots = w.shots;
      this.hp = b.hp;
      this.hits = w.hits;
      this.phase = b.phase;
      this.state = b.state;
      this.volley = d.volley;
      this.mode = w.mode;
      this.cue = false;
      this.emit("intro", b.x, b.y);
      return;
    }
    if (Math.abs(p.vx) > 50 && Math.abs(this.vx) <= 50 && p.grounded)
      this.emit("moveStart", p.x, p.y + 17, Math.sign(p.vx));
    if (Math.abs(p.vx) < 35 && Math.abs(this.vx) > 65 && p.grounded)
      this.emit("stop", p.x, p.y + 17, Math.sign(this.vx));
    if (p.vx * this.vx < 0 && p.grounded)
      this.emit("turn", p.x, p.y + 17, p.facing);
    if (p.grounded && !this.grounded)
      this.emit(
        "land",
        p.x,
        p.y + 17,
        p.facing,
        Math.min(1.4, Math.max(0.4, this.vy / 550)),
      );
    if (p.dashLeft > 0 && this.dash === 0)
      this.emit("dash", p.x, p.y, Math.sign(p.vx));
    if (p.dashLeft === 0 && this.dash > 0)
      this.emit("dashEnd", p.x, p.y, p.facing);
    if (w.shots !== this.shots) this.emit("shoot", p.x, p.y, p.facing);
    if (b.state === "Telegraph" && this.state !== "Telegraph")
      this.emit("charge", b.x, b.y, Math.sign(p.x - b.x), 1, d.current.id);
    if (d.volley !== this.volley && b.state === "Attack")
      this.emit(
        "release",
        b.x,
        b.y,
        Math.atan2(p.y - b.y, p.x - b.x),
        1,
        d.current.id,
      );
    const cue = d.hazardPool.items.some(
      (h) =>
        h.live &&
        h.style === 9 &&
        h.age < h.warning &&
        h.warning - h.age <= 0.18,
    );
    for (const h of d.hazardPool.items) {
      if (!h.live) continue;
      if (
        h.style === 9 &&
        h.age < h.warning &&
        h.warning - h.age <= 0.18 &&
        !this.signals.has(h.serial)
      ) {
        this.signals.add(h.serial);
        this.emit("parryCue", h.x, h.y, 0, 1, d.current.id);
      }
      if (d.hazardPool.active(h) && !this.hazards.has(h.serial)) {
        this.hazards.add(h.serial);
        this.emit("groundImpact", h.x, h.y, 0, 0.8, d.current.id);
      }
    }
    const heavy =
      w.hits > this.hits && this.hp - b.hp >= 30 && b.phase === this.phase;
    for (const e of w.effects) {
      if (this.effects.has(e)) continue;
      this.effects.add(e);
      if (e.kind === "jump" || e.kind === "double")
        this.emit(e.kind, e.x, e.y, p.facing);
      if (e.kind === "dash") this.emit("dashTrail", e.x, e.y, Math.sign(p.vx));
      if (e.kind === "hurt") this.emit("playerHit", e.x, e.y, p.facing);
      if (e.kind === "parry")
        this.emit("parry", e.x, e.y, Math.atan2(b.y - p.y, b.x - p.x));
      if (e.kind === "hit")
        this.emit(
          heavy ? "counterHit" : "bossHit",
          e.x,
          e.y,
          0,
          heavy ? 65 : 2,
        );
      if (e.kind === "phase" && w.mode !== "victory")
        this.emit("phase", b.x, b.y);
    }
    if (w.mode !== this.mode && w.mode === "victory")
      this.emit("victory", b.x, b.y);
    if (w.mode !== this.mode && w.mode === "defeat")
      this.emit("defeat", p.x, p.y);
    let ends = 0;
    for (let i = 0; i < w.bullets.capacity; i++) {
      const q = w.bullets.items[i];
      if (
        this.active[i] &&
        !q.active &&
        w.mode === "playing" &&
        b.state !== "PhaseTransition" &&
        ends < 2 &&
        this.bx[i] > 30 &&
        this.bx[i] < 1250 &&
        this.by[i] > 130 &&
        this.by[i] < 630
      ) {
        this.emit("bulletEnd", this.bx[i], this.by[i]);
        ends++;
      }
      this.active[i] = q.active ? 1 : 0;
      if (q.active) {
        this.bx[i] = q.x;
        this.by[i] = q.y;
      }
    }
    this.vx = p.vx;
    this.vy = p.vy;
    this.grounded = p.grounded;
    this.dash = p.dashLeft;
    this.shots = w.shots;
    this.hp = b.hp;
    this.hits = w.hits;
    this.phase = b.phase;
    this.state = b.state;
    this.volley = d.volley;
    this.mode = w.mode;
    this.cue = cue;
  }
}
