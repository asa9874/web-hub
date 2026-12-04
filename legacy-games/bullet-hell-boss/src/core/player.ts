import { C } from "./config";
import { Arena } from "./arena";
import type { Effect, Input } from "./types";
const approach = (v: number, target: number, d: number) =>
  v < target ? Math.min(target, v + d) : Math.max(target, v - d);
export class Player {
  x = 244;
  y = 621;
  vx = 0;
  vy = 0;
  hp: number = C.player.hp;
  facing = 1;
  grounded = true;
  jumps = 0;
  airDashUsed = false;
  dashLeft = 0;
  dashAge = 0;
  dashCooldown = 0;
  hurtLeft = 0;
  parryLeft = 0;
  parryCooldown = 0;
  buffer = 0;
  coyote = 0;
  trail = 0;
  get invulnerable() {
    return (
      this.hurtLeft > 0 ||
      (this.dashLeft > 0 && this.dashAge < C.player.dashInvuln)
    );
  }
  get dashReady() {
    return this.dashCooldown <= 0 && (this.grounded || !this.airDashUsed);
  }
  update(dt: number, input: Input, arena: Arena, emit: (e: Effect) => void) {
    const cfg = C.player;
    this.hurtLeft = Math.max(0, this.hurtLeft - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.parryLeft = Math.max(0, this.parryLeft - dt);
    this.parryCooldown = Math.max(0, this.parryCooldown - dt);
    this.buffer = input.jump ? cfg.buffer : Math.max(0, this.buffer - dt);
    this.coyote = this.grounded ? cfg.coyote : Math.max(0, this.coyote - dt);
    if (input.move) this.facing = Math.sign(input.move);
    if (input.parry && this.parryCooldown <= 0) {
      this.parryLeft = cfg.parryWindow;
      this.parryCooldown = cfg.parryCooldown;
    }
    if (input.dash && this.dashReady) {
      this.dashLeft = cfg.dashTime;
      this.dashAge = 0;
      this.dashCooldown = cfg.dashCooldown;
      if (!this.grounded) this.airDashUsed = true;
      this.vx = this.facing * cfg.dashSpeed;
      this.vy = 0;
    }
    if (this.dashLeft > 0) {
      this.dashLeft = Math.max(0, this.dashLeft - dt);
      this.dashAge += dt;
      this.trail -= dt;
      if (this.trail <= 0) {
        emit({ x: this.x, y: this.y, kind: "dash", life: 0.2, max: 0.2 });
        this.trail = 0.025;
      }
      // Dash direction is locked until the dash ends.
      if (this.dashLeft === 0) this.vx = this.facing * cfg.speed;
    } else {
      this.vx = approach(
        this.vx,
        input.move * cfg.speed,
        (input.move
          ? cfg.acceleration * (this.grounded ? 1 : cfg.airControl)
          : cfg.friction) * dt,
      );
      if (this.buffer > 0 && (this.coyote > 0 || this.jumps < 2)) {
        if (this.coyote > 0) this.jumps = 0;
        this.jumps++;
        this.vy = -(this.jumps === 1 ? cfg.jump : cfg.doubleJump);
        this.grounded = false;
        this.coyote = 0;
        this.buffer = 0;
        emit({
          x: this.x,
          y: this.y + 17,
          kind: this.jumps === 1 ? "jump" : "double",
          life: 0.3,
          max: 0.3,
        });
      }
      if (!input.jumpHeld && this.vy < -cfg.jump * cfg.jumpCut)
        this.vy = -cfg.jump * cfg.jumpCut;
      this.vy += cfg.gravity * dt;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.grounded = arena.resolve(this);
    if (this.grounded) {
      this.jumps = 0;
      this.airDashUsed = false;
    }
  }
  hurt() {
    if (this.invulnerable) return false;
    this.hp--;
    this.hurtLeft = C.player.hurtInvuln;
    return true;
  }
}
