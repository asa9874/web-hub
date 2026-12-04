import { Arena } from "./arena";
import { Player } from "./player";
import type { Effect, Input, Mode } from "./types";
import { Boss } from "./boss";
import { LibraryProjectiles } from "../library/projectiles";
import { sweptOrb, sweptSpear } from "../spells/geometry";
import { C } from "./config";
import { Rng, sweptHit } from "./math";
import { Director } from "./patterns";
export class World {
  arena = new Arena();
  player = new Player();
  effects: Effect[] = [];
  mode: Mode = "playing";
  time = 0;
  boss = new Boss();
  bullets = new LibraryProjectiles();
  shotLeft = 0;
  god = false;
  hits = 0;
  shots = 0;
  director: Director;
  parries = 0;
  hitstop = 0;
  phaseChanges = 0;
  benchmark = false;
  constructor(public options: { pattern?: string | null; seed?: number } = {}) {
    this.director = new Director(options.pattern ?? null, options.seed ?? 9874);
  }
  emit = (e: Effect) => {
    this.effects.push(e);
  };
  update(dt: number, input: Input) {
    if (this.mode !== "playing") return;
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      return;
    }
    this.time += dt;
    const px = this.player.x,
      py = this.player.y;
    this.player.update(dt, input, this.arena, this.emit);
    this.boss.updatePosition(this.time, dt);
    if (this.boss.hp <= C.boss.hp * 0.5 && this.boss.phase === 1) {
      this.boss.phase = 2;
      this.boss.state = "PhaseTransition";
      this.director.age = 0;
      this.director.clear(this);
      this.phaseChanges++;
      this.emit({
        x: this.boss.x,
        y: this.boss.y,
        kind: "phase",
        life: 1.5,
        max: 1.5,
      });
    }
    if (!this.benchmark) this.director.update(dt, this);
    if (this.boss.state === "PhaseTransition" && this.director.age >= 1.6)
      this.director.start(this);
    this.shotLeft -= dt;
    if (input.shoot && this.shotLeft <= 0) {
      this.shotLeft += C.shot.interval;
      this.shots++;
      const p = this.player,
        b = this.boss;
      const aim =
        Math.atan2(b.y - p.y, b.x - p.x) + Math.sin(this.shots * 2.4) * 0.16;
      this.bullets.spawn(
        "shot",
        p.x,
        p.y,
        aim,
        C.shot.speed,
        3,
        C.shot.life,
        C.shot.damage,
      );
    }
    if (!input.shoot) this.shotLeft = Math.max(0, this.shotLeft);
    this.bullets.update(dt, this.boss, this.benchmark);
    this.collide(px, py);
    for (const h of this.director.hazardPool.items)
      if (
        this.director.hazardPool.collision(
          h,
          px,
          py,
          this.player.x,
          this.player.y,
        )
      )
        this.damagePlayer();
    if (this.boss.hp <= 0) {
      this.boss.hp = 0;
      this.boss.state = "Defeated";
      this.mode = "victory";
      this.bullets.clear();
      this.director.clear(this);
    } else if (this.player.hp <= 0) {
      this.mode = "defeat";
      this.director.clear(this);
      this.bullets.clear();
    }
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].life -= dt;
      if (this.effects[i].life <= 0) this.effects.splice(i, 1);
    }
  }
  collide(px: number, py: number) {
    const p = this.player,
      boss = this.boss;
    for (let i = 0; i < this.bullets.capacity; i++) {
      const b = this.bullets.items[i];
      if (!b.active) continue;
      if (b.kind === "shot" || b.kind === "counter") {
        if (
          sweptHit(
            b.px - boss.px,
            b.py - boss.py,
            b.x - boss.x,
            b.y - boss.y,
            b.radius + C.boss.radius,
          )
        ) {
          if (boss.state !== "PhaseTransition") {
            boss.hp -= b.damage;
            this.hits++;
            this.emit({ x: b.x, y: b.y, kind: "hit", life: 0.14, max: 0.14 });
          }
          this.bullets.release(i);
        }
      } else if (
        b.length > 0
          ? sweptSpear(
              px - b.px,
              py - b.py,
              p.x - b.x,
              p.y - b.y,
              b.angle,
              b.length,
              b.radius + C.player.radius,
            )
          : sweptOrb(
              b.px - px,
              b.py - py,
              b.x - p.x,
              b.y - p.y,
              b.radius + C.player.radius,
            )
      ) {
        if (this.benchmark) continue;
        const special = b.kind === "special";
        this.bullets.release(i);
        if (special && p.parryLeft > 0 && !p.invulnerable) {
          p.parryLeft = 0;
          this.parries++;
          this.hitstop = 0.065;
          this.emit({ x: p.x, y: p.y, kind: "parry", life: 0.5, max: 0.5 });
          this.bullets.spawn(
            "counter",
            p.x,
            p.y,
            Math.atan2(boss.y - p.y, boss.x - p.x),
            1100,
            9,
            2,
            65,
          );
        } else this.damagePlayer();
      }
    }
  }
  damagePlayer() {
    if (!this.god && this.player.hurt())
      this.emit({
        x: this.player.x,
        y: this.player.y,
        kind: "hurt",
        life: 0.22,
        max: 0.22,
      });
  }
  startBenchmark() {
    this.benchmark = true;
    this.god = true;
    this.mode = "playing";
    this.bullets.clear();
    this.director.hazardPool.clear();
    const rng = new Rng(this.options.seed ?? 9874);
    for (let i = 0; i < 300; i++)
      this.bullets.spawn(
        "enemy",
        55 + rng.next() * 1170,
        140 + rng.next() * 465,
        rng.next() * Math.PI * 2,
        100 + rng.next() * 130,
        5,
        60,
      );
  }
  snapshot() {
    const p = this.player,
      b = this.boss;
    return {
      mode: this.mode,
      time: this.time,
      player: {
        x: p.x,
        y: p.y,
        vx: p.vx,
        vy: p.vy,
        hp: p.hp,
        jumps: p.jumps,
        grounded: p.grounded,
        airDashUsed: p.airDashUsed,
        dashReady: p.dashReady,
        dashLeft: p.dashLeft,
        invulnerable: p.invulnerable,
        hurtLeft: p.hurtLeft,
        parryLeft: p.parryLeft,
      },
      boss: {
        x: b.x,
        y: b.y,
        hp: b.hp,
        phase: b.phase,
        state: b.state,
        pattern: this.director.current.id,
        age: this.director.age,
      },
      bullets: this.bullets.count,
      enemies: this.bullets.enemyCount,
      dropped: this.bullets.dropped,
      hazards: this.director.hazardPool.snapshot(),
      attackSystem: "pixelfx-spells-v2",
      parries: this.parries,
      shots: this.shots,
      hits: this.hits,
      benchmark: this.benchmark,
      god: this.god,
    };
  }
}
