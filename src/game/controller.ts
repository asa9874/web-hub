import type { Surface } from './world.ts';
import { COMBO, COMBO_GRACE } from './combat.ts';
import type { ComboStep, HitBounds } from './combat.ts';
import { THROW } from './throwing.ts';

export const MOVEMENT = {
  walkSpeed: 105,
  runSpeed: 250,
  groundAcceleration: 1900,
  turnAcceleration: 3000,
  groundBraking: 2300,
  airAcceleration: 1100,
  airBraking: 360,
  jumpSpeed: 310,
  jumpCutSpeed: 165,
  risingGravity: 1180,
  fallingGravity: 1650,
  heldGravityScale: 0.45,
  maxJumpHold: 0.22,
  coyoteTime: 0.11,
  jumpBufferTime: 0.14,
  bodyHalfWidth: 10,
  bodyHeight: 52,
} as const;

export interface PlayerInput {
  axis: number;
  run: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  jumpReleased: boolean;
  attackPressed: boolean;
  throwPressed: boolean;
}

export interface Attack {
  id: number;
  time: number;
  facing: 1 | -1;
  stage: ComboStep;
  queued: number;
}

export const MAX_PLAYER_HP = 100;
const PLAYER_HURT_COOLDOWN = 0.75;

export interface PlayerState {
  hp: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyote: number;
  jumpBuffer: number;
  jumpHold: number;
  airJumpsRemaining: number;
  airTime: number;
  jumpOriginY: number;
  lastGroundY: number;
  landTimer: number;
  attack: Attack | null;
  throwAction: { time: number; facing: 1 | -1; released: boolean; queued: boolean } | null;
  comboStep: 0 | ComboStep;
  comboTimer: number;
}

export type PlayerEvent =
  | { type: 'jump'; airborne: boolean }
  | { type: 'land'; impact: number }
  | { type: 'attack' }
  | { type: 'throwRelease'; x: number; y: number; facing: 1 | -1 }
  | { type: 'respawn' };

function approach(value: number, target: number, change: number): number {
  if (value < target) return Math.min(value + change, target);
  return Math.max(value - change, target);
}

export class PlayerController {
  state!: PlayerState;
  private attackSerial = 0;
  private hurtCooldown = 0;
  private readonly surfaces: readonly Surface[];
  private readonly worldWidth: number;
  private readonly spawn: { x: number; y: number };

  constructor(surfaces: readonly Surface[], worldWidth: number, spawn: { x: number; y: number }) {
    this.surfaces = surfaces;
    this.worldWidth = worldWidth;
    this.spawn = spawn;
    this.reset();
  }

  haltGroundMotion(): void {
    if (this.state.grounded) this.state.vx = 0;
  }

  changeHealth(amount: number): void {
    this.state.hp = Math.min(MAX_PLAYER_HP, Math.max(0, this.state.hp + amount));
  }

  takeDamage(amount: number): boolean {
    if (this.state.hp === 0 || this.hurtCooldown > 0 || amount <= 0) return false;
    this.changeHealth(-amount);
    this.hurtCooldown = PLAYER_HURT_COOLDOWN;
    return true;
  }

  reset(): void {
    this.hurtCooldown = 0;
    this.state = {
      hp: MAX_PLAYER_HP,
      x: this.spawn.x, y: this.spawn.y, vx: 0, vy: 0, facing: 1,
      grounded: this.surfaces.some(surface => Math.abs(surface.y - this.spawn.y) < 0.1 && this.spawn.x >= surface.x && this.spawn.x <= surface.x + surface.width),
      coyote: 0, jumpBuffer: 0, jumpHold: 0, airJumpsRemaining: 1, airTime: 0,
      jumpOriginY: this.spawn.y, lastGroundY: this.spawn.y,
      landTimer: 0, attack: null, throwAction: null, comboStep: 0, comboTimer: 0,
    };
  }

  private jump(held: boolean, events: PlayerEvent[], airborne = false): void {
    const state = this.state;
    if (airborne) state.airJumpsRemaining--;
    state.vy = -(held ? MOVEMENT.jumpSpeed : MOVEMENT.jumpCutSpeed);
    state.grounded = false;
    state.coyote = 0;
    state.jumpBuffer = 0;
    state.jumpHold = 0;
    state.airTime = 0;
    state.jumpOriginY = state.y;
    state.landTimer = 0;
    state.attack = null;
    state.throwAction = null;
    state.comboStep = 0;
    state.comboTimer = 0;
    events.push({ type: 'jump', airborne });
  }

  private startAttack(stage: ComboStep, facing: 1 | -1, events: PlayerEvent[], queued = 0): void {
    this.state.attack = { id: ++this.attackSerial, time: 0, facing, stage, queued };
    this.state.facing = facing;
    this.state.comboStep = stage;
    this.state.comboTimer = 0;
    events.push({ type: 'attack' });
  }

  private startThrow(facing: 1 | -1): void {
    this.state.throwAction = { time: 0, facing, released: false, queued: false };
    this.state.facing = facing;
    this.state.comboStep = 0; this.state.comboTimer = 0;
  }

  step(input: PlayerInput, delta: number): PlayerEvent[] {
    const dt = Math.min(delta, 0.05);
    this.hurtCooldown = Math.max(0, this.hurtCooldown - dt);
    const state = this.state;
    const events: PlayerEvent[] = [];
    state.landTimer = Math.max(0, state.landTimer - dt);
    state.jumpBuffer = Math.max(0, state.jumpBuffer - dt);
    state.coyote = state.grounded ? MOVEMENT.coyoteTime : Math.max(0, state.coyote - dt);
    if (!state.attack && state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer === 0) state.comboStep = 0;
    }
    if (input.jumpPressed) state.jumpBuffer = MOVEMENT.jumpBufferTime;
    if (state.jumpBuffer > 0 && (state.grounded || state.coyote > 0)) {
      this.jump(input.jumpHeld, events);
    } else if (input.jumpPressed && state.airJumpsRemaining > 0) {
      // Require a fresh press; holding jump must never spend the second jump.
      this.jump(input.jumpHeld, events, true);
    }
    if (input.axis !== 0) state.facing = input.axis > 0 ? 1 : -1;
    if (state.throwAction) {
      const action = state.throwAction;
      if (input.throwPressed) action.queued = true;
      action.time += dt;
      if (!action.released && action.time >= THROW.releaseAt) {
        action.released = true;
        events.push({ type: 'throwRelease', x: state.x + action.facing * THROW.handX, y: state.y + THROW.handY, facing: action.facing });
      }
      if (action.time >= THROW.duration) {
        state.throwAction = null;
        if (action.queued) this.startThrow(input.axis === 0 ? action.facing : input.axis > 0 ? 1 : -1);
      }
    } else if (input.throwPressed && !state.attack) {
      this.startThrow(state.facing);
    } else if (state.attack) {
      const attack = state.attack;
      const timing = COMBO[attack.stage];
      attack.time += dt;
      if (input.attackPressed) attack.queued = Math.min(3 - attack.stage, attack.queued + 1);
      if (attack.queued > 0 && attack.time >= timing.chainAt && attack.stage < 3) {
        const facing = input.axis === 0 ? attack.facing : input.axis > 0 ? 1 : -1;
        this.startAttack((attack.stage + 1) as ComboStep, facing, events, attack.queued - 1);
      } else if (attack.time >= timing.duration) {
        state.attack = null;
        state.comboTimer = attack.stage < 3 ? COMBO_GRACE : 0;
        if (attack.stage === 3) state.comboStep = 0;
      }
    } else if (input.attackPressed) {
      const next = state.comboTimer > 0 && state.comboStep > 0 && state.comboStep < 3 ? (state.comboStep + 1) as ComboStep : 1;
      this.startAttack(next, state.facing, events);
    }

    const topSpeed = input.run ? MOVEMENT.runSpeed : MOVEMENT.walkSpeed;
    const targetSpeed = input.axis * topSpeed;
    let acceleration: number = state.grounded ? MOVEMENT.groundAcceleration : MOVEMENT.airAcceleration;
    if (input.axis === 0) acceleration = state.grounded ? MOVEMENT.groundBraking : MOVEMENT.airBraking;
    else if (state.grounded && Math.sign(state.vx) !== Math.sign(input.axis)) acceleration = MOVEMENT.turnAcceleration;
    state.vx = approach(state.vx, targetSpeed, acceleration * dt);
    state.x = Math.max(MOVEMENT.bodyHalfWidth, Math.min(this.worldWidth - MOVEMENT.bodyHalfWidth, state.x + state.vx * dt));

    if (input.jumpReleased && state.vy < -MOVEMENT.jumpCutSpeed) state.vy = -MOVEMENT.jumpCutSpeed;
    let gravity: number = state.vy < 0 ? MOVEMENT.risingGravity : MOVEMENT.fallingGravity;
    if (state.vy < 0 && input.jumpHeld && state.jumpHold < MOVEMENT.maxJumpHold) gravity *= MOVEMENT.heldGravityScale;
    if (!state.grounded) { state.jumpHold += dt; state.airTime += dt; }
    const previousY = state.y;
    const wasGrounded = state.grounded;
    state.vy = Math.min(650, state.vy + gravity * dt);
    const nextY = state.y + state.vy * dt;
    let landing: Surface | undefined;
    if (state.vy >= 0) {
      for (const surface of this.surfaces) {
        const overlaps = state.x + MOVEMENT.bodyHalfWidth > surface.x && state.x - MOVEMENT.bodyHalfWidth < surface.x + surface.width;
        if (overlaps && previousY <= surface.y + 0.1 && nextY >= surface.y && (!landing || surface.y < landing.y)) landing = surface;
      }
    }
    state.grounded = Boolean(landing);
    if (landing) {
      const impact = state.vy;
      state.y = landing.y;
      state.vy = 0;
      state.lastGroundY = landing.y;
      state.airJumpsRemaining = 1;
      state.coyote = MOVEMENT.coyoteTime;
      state.airTime = 0;
      if (!wasGrounded && impact > 80) {
        state.landTimer = 0.1;
        events.push({ type: 'land', impact });
      }
      if (state.jumpBuffer > 0) this.jump(input.jumpHeld, events);
    } else state.y = nextY;

    if (state.y > 620) {
      this.reset();
      events.push({ type: 'respawn' });
    }
    return events;
  }

  bodyBounds(): HitBounds {
    return {
      x: this.state.x - MOVEMENT.bodyHalfWidth,
      y: this.state.y - MOVEMENT.bodyHeight,
      width: MOVEMENT.bodyHalfWidth * 2,
      height: MOVEMENT.bodyHeight,
    };
  }

  attackBounds(): HitBounds | null {
    const attack = this.state.attack;
    if (!attack || attack.time < COMBO[attack.stage].activeStart || attack.time >= COMBO[attack.stage].activeEnd) return null;
    return {
      x: this.state.x + (attack.facing > 0 ? 10 : -56),
      y: this.state.y - 61,
      width: 46,
      height: 33,
    };
  }
}
