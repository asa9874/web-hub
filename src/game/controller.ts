import type { Surface } from './world.ts';
import { COMBO, COMBO_GRACE } from './combat.ts';
import type { ComboStep, HitBounds } from './combat.ts';
import { THROW } from './throwing.ts';
import type { AimPoint } from './throwing.ts';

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
  wallGripOverlap: 16,
  wallHoldTime: 0.12,
  wallSlideSpeed: 24,
  wallSlideAcceleration: 170,
  wallTakeoffTime: 0.075,
  wallPushSpeed: 180,
  wallPushTime: 0.15,
} as const;

export const DASH = { speed: 1200, distance: 144, cooldown: 0.6 } as const;

interface DashDirection {
  x: number;
  y: number;
}

export interface PlayerInput {
  axis: number;
  run: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  jumpReleased: boolean;
  attackPressed: boolean;
  throwPressed: boolean;
  throwAim?: AimPoint;
  throwHeldAim?: AimPoint;
  dashDirection?: DashDirection;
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

interface WallSlide {
  surface: Surface;
  side: 1 | -1;
  hold: number;
}

interface Dash {
  directionX: number;
  directionY: number;
  remaining: number;
}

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
  wallSlide: WallSlide | null;
  dash: Dash | null;
  dashCooldown: number;
  attack: Attack | null;
  throwAction: { time: number; facing: 1 | -1; released: boolean; aim?: AimPoint; releasePose?: number; queued: { aim?: AimPoint } | null } | null;
  comboStep: 0 | ComboStep;
  comboTimer: number;
}

export type PlayerEvent =
  | { type: 'jump'; kind: 'ground' | 'wall' | 'air'; x: number; y: number }
  | { type: 'land'; impact: number }
  | { type: 'attack' }
  | { type: 'throwRelease'; x: number; y: number; facing: 1 | -1; aim?: AimPoint; releasePose?: number }
  | (DashEventPosition & { type: 'dashStart' })
  | (DashEventPosition & { type: 'dashEnd'; contact: 'wall' | 'floor' | 'ceiling' | null })
  | { type: 'respawn' };

interface DashEventPosition {
  x: number; y: number; directionX: number; directionY: number; grounded: boolean;
}

function approach(value: number, target: number, change: number): number {
  if (value < target) return Math.min(value + change, target);
  return Math.max(value - change, target);
}

function wallOverlap(surface: Surface, feetY: number): number {
  return Math.min(feetY, surface.y + surface.depth) - Math.max(feetY - MOVEMENT.bodyHeight, surface.y);
}

export class PlayerController {
  state!: PlayerState;
  private attackSerial = 0;
  private hurtCooldown = 0;
  private wallRegrab = 0;
  private wallPush = 0;
  private throwPoseIndex = 0;
  private readonly surfaces: readonly Surface[];
  private readonly solids: readonly Surface[];
  private readonly worldWidth: number;
  private readonly spawn: { x: number; y: number };
  private readonly throwPoseCount: number;

  constructor(surfaces: readonly Surface[], worldWidth: number, spawn: { x: number; y: number }, throwPoseCount = 0) {
    this.surfaces = surfaces;
    this.solids = surfaces.filter(surface => surface.kind === 'solid');
    this.worldWidth = worldWidth;
    this.spawn = spawn;
    this.throwPoseCount = throwPoseCount;
    this.reset();
  }

  haltGroundMotion(): void {
    if (this.state.grounded) this.state.vx = 0;
  }

  get canDash(): boolean {
    return !this.state.dash && this.state.dashCooldown === 0;
  }

  get nextThrowReleasePose(): number | undefined {
    const { grounded, landTimer, vx, dash } = this.state;
    if (this.throwPoseCount > 0 && grounded && landTimer === 0 && !dash && Math.abs(vx) <= 8) return this.throwPoseIndex;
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
    this.wallRegrab = 0;
    this.wallPush = 0;
    this.throwPoseIndex = 0;
    this.state = {
      hp: MAX_PLAYER_HP,
      x: this.spawn.x, y: this.spawn.y, vx: 0, vy: 0, facing: 1,
      grounded: this.surfaces.some(surface => Math.abs(surface.y - this.spawn.y) < 0.1 && this.spawn.x >= surface.x && this.spawn.x <= surface.x + surface.width),
      coyote: 0, jumpBuffer: 0, jumpHold: 0, airJumpsRemaining: 1, airTime: 0,
      jumpOriginY: this.spawn.y, lastGroundY: this.spawn.y,
      landTimer: 0, wallSlide: null, dash: null, dashCooldown: 0, attack: null, throwAction: null, comboStep: 0, comboTimer: 0,
    };
  }

  private jump(held: boolean, events: PlayerEvent[], airborne = false): void {
    const state = this.state;
    const wall = state.wallSlide;
    this.wallRegrab = wall ? 0 : MOVEMENT.wallTakeoffTime;
    if (wall) {
      state.vx = -wall.side * MOVEMENT.wallPushSpeed;
      this.wallPush = MOVEMENT.wallPushTime;
    }
    state.wallSlide = null;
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
    events.push({ type: 'jump', kind: wall ? 'wall' : airborne ? 'air' : 'ground', x: state.x, y: state.y });
  }

  private startAttack(stage: ComboStep, facing: 1 | -1, events: PlayerEvent[], queued = 0): void {
    this.state.attack = { id: ++this.attackSerial, time: 0, facing, stage, queued };
    this.state.facing = facing;
    this.state.comboStep = stage;
    this.state.comboTimer = 0;
    events.push({ type: 'attack' });
  }

  private releaseThrow(action: NonNullable<PlayerState['throwAction']>, events: PlayerEvent[]): void {
    action.released = true;
    const { x, y } = this.state;
    const { facing, aim, releasePose } = action;
    events.push({ type: 'throwRelease', x: x + facing * THROW.handX, y: y + THROW.handY,
      facing, aim, ...(releasePose === undefined ? {} : { releasePose }) });
  }

  private startThrow(events: PlayerEvent[], axis: number, aim?: AimPoint, fallback = this.state.facing): void {
    const state = this.state;
    const facing = !aim || aim.x === state.x ? fallback : aim.x > state.x ? 1 : -1;
    const releasePose = axis === 0 ? this.nextThrowReleasePose : undefined;
    const action = state.throwAction = { time: 0, facing, released: false, aim, queued: null, releasePose };
    this.state.facing = facing;
    this.state.comboStep = 0; this.state.comboTimer = 0;
    if (releasePose !== undefined) {
      this.releaseThrow(action, events);
      this.throwPoseIndex = (releasePose + 1) % this.throwPoseCount;
    }
  }

  private moveHorizontally(nextX: number, axis: number): void {
    const state = this.state;
    let contact: { surface: Surface; side: 1 | -1; x: number; overlap: number } | null = null;
    for (const surface of this.solids) {
      const overlap = wallOverlap(surface, state.y);
      if (overlap <= 0) continue;
      const side = state.x < surface.x + surface.width / 2 ? 1 : -1;
      const x = side === 1 ? surface.x - MOVEMENT.bodyHalfWidth : surface.x + surface.width + MOVEMENT.bodyHalfWidth;
      if ((state.x - x) * side > 0 || (nextX - x) * side < 0) continue;
      if (!contact || Math.abs(x - state.x) < Math.abs(contact.x - state.x)) contact = { surface, side, x, overlap };
    }
    state.x = contact?.x ?? nextX;
    if (contact) {
      state.vx = 0;
      this.wallPush = 0;
    }
    if (!contact || state.grounded || axis * contact.side < 0 || this.wallRegrab > 0) {
      state.wallSlide = null;
      return;
    }
    if (state.wallSlide?.surface === contact.surface && state.wallSlide.side === contact.side) return;
    state.wallSlide = null;
    if (contact.overlap < MOVEMENT.wallGripOverlap) return;
    state.wallSlide = { surface: contact.surface, side: contact.side, hold: MOVEMENT.wallHoldTime };
    state.facing = contact.side;
    state.vy = 0;
  }

  private stopAtCeiling(previousY: number, nextY: number): number {
    const state = this.state;
    for (const surface of this.solids) {
      const overlaps = state.x + MOVEMENT.bodyHalfWidth > surface.x && state.x - MOVEMENT.bodyHalfWidth < surface.x + surface.width;
      const clearance = surface.y + surface.depth + MOVEMENT.bodyHeight;
      if (overlaps && previousY >= clearance && nextY < clearance) nextY = clearance;
    }
    return nextY;
  }

  private startDash(direction: DashDirection, events: PlayerEvent[]): void {
    const state = this.state;
    const x = direction.x === 0 && direction.y === 0 ? state.facing : direction.x;
    const y = state.grounded ? Math.min(0, direction.y) : direction.y;
    const length = Math.hypot(x, y);
    if (length === 0) return;
    state.dash = { directionX: x / length, directionY: y / length, remaining: DASH.distance };
    state.dashCooldown = DASH.cooldown;
    events.push({ type: 'dashStart', x: state.x, y: state.y, directionX: state.dash.directionX,
      directionY: state.dash.directionY, grounded: state.grounded });
    state.wallSlide = null;
    state.landTimer = 0;
    state.jumpBuffer = 0;
    this.wallPush = 0;
    this.wallRegrab = 0;
    if (y < 0 && state.grounded) {
      state.grounded = false;
      state.coyote = 0;
    }
  }

  step(input: PlayerInput, delta: number): PlayerEvent[] {
    const dt = Math.min(delta, 0.05);
    this.hurtCooldown = Math.max(0, this.hurtCooldown - dt);
    this.wallRegrab = Math.max(0, this.wallRegrab - dt);
    this.wallPush = Math.max(0, this.wallPush - dt);
    const state = this.state;
    const events: PlayerEvent[] = [];
    state.dashCooldown = Math.max(0, state.dashCooldown - dt);
    state.landTimer = Math.max(0, state.landTimer - dt);
    state.jumpBuffer = Math.max(0, state.jumpBuffer - dt);
    state.coyote = state.grounded ? MOVEMENT.coyoteTime : Math.max(0, state.coyote - dt);
    if (!state.attack && state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer === 0) state.comboStep = 0;
    }
    if (input.dashDirection && this.canDash) this.startDash(input.dashDirection, events);
    if (!state.dash) {
      if (input.jumpPressed) state.jumpBuffer = MOVEMENT.jumpBufferTime;
      const wallJump = input.jumpPressed && state.wallSlide;
      if (wallJump || (state.jumpBuffer > 0 && (state.grounded || state.coyote > 0))) {
        this.jump(input.jumpHeld, events);
      } else if (input.jumpPressed && state.airJumpsRemaining > 0) {
        // Require a fresh press; holding jump must never spend the second jump.
        this.jump(input.jumpHeld, events, true);
      }
    }
    const axis = state.dash ? Math.sign(state.dash.directionX) : this.wallPush > 0 ? Math.sign(state.vx) : input.axis;
    if (axis !== 0) state.facing = axis > 0 ? 1 : -1;
    if (state.throwAction) {
      const action = state.throwAction;
      if (input.throwPressed && !action.queued) action.queued = { aim: input.throwAim };
      action.time += dt;
      if (!action.released && action.time >= THROW.releaseAt) {
        this.releaseThrow(action, events);
      }
      if (action.time >= THROW.duration) {
        state.throwAction = null;
        if (action.queued) this.startThrow(events, axis, action.queued.aim, axis === 0 ? action.facing : state.facing);
        else if (input.throwHeldAim) this.startThrow(events, axis, input.throwHeldAim);
      }
    } else if ((input.throwPressed || input.throwHeldAim) && !state.attack) {
      this.startThrow(events, axis, input.throwPressed ? input.throwAim : input.throwHeldAim);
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

    if (state.dash) this.moveDash(state.dash, input, dt, events);
    else this.moveNormally(input, axis, dt, events);

    if (state.y > 620) {
      this.reset();
      events.push({ type: 'respawn' });
    }
    return events;
  }

  private moveDash(dash: Dash, input: PlayerInput, dt: number, events: PlayerEvent[]): void {
    const state = this.state;
    const travel = Math.min(dash.remaining, DASH.speed * dt);
    const nextX = state.x + dash.directionX * travel;
    const nextY = state.y + dash.directionY * travel;
    state.vx = dash.directionX * DASH.speed;
    state.vy = dash.directionY * DASH.speed;
    if (dash.directionX !== 0) this.moveHorizontally(this.clampX(nextX), Math.sign(dash.directionX));
    const hitSide = state.x !== nextX || (dash.directionX !== 0 && state.vx === 0);
    if (hitSide) state.vy = 0;
    if (!state.grounded) state.airTime += dt;
    this.moveVertically(hitSide ? state.y : nextY, input.jumpHeld, events);
    dash.remaining -= travel;
    const hitVertical = state.y !== nextY || (dash.directionY > 0 && state.grounded);
    if (dash.remaining <= 0 || hitSide || hitVertical) {
      state.dash = null;
      state.vx = 0;
      state.vy = 0;
      events.push({ type: 'dashEnd', x: state.x, y: state.y, directionX: dash.directionX, directionY: dash.directionY,
        grounded: state.grounded, contact: hitSide ? 'wall' : hitVertical ? (dash.directionY < 0 ? 'ceiling' : 'floor') : null });
    }
  }

  private clampX(x: number): number {
    return Math.max(MOVEMENT.bodyHalfWidth, Math.min(this.worldWidth - MOVEMENT.bodyHalfWidth, x));
  }

  private moveNormally(input: PlayerInput, axis: number, dt: number, events: PlayerEvent[]): void {
    const state = this.state;
    const topSpeed = input.run ? MOVEMENT.runSpeed : MOVEMENT.walkSpeed;
    const targetSpeed = axis * topSpeed;
    let acceleration: number = state.grounded ? MOVEMENT.groundAcceleration : MOVEMENT.airAcceleration;
    if (axis === 0) acceleration = state.grounded ? MOVEMENT.groundBraking : MOVEMENT.airBraking;
    else if (state.grounded && Math.sign(state.vx) !== axis) acceleration = MOVEMENT.turnAcceleration;
    if (this.wallPush === 0) state.vx = approach(state.vx, targetSpeed, acceleration * dt);
    const nextX = this.clampX(state.x + state.vx * dt);
    this.moveHorizontally(nextX, axis);

    if (input.jumpReleased && state.vy < -MOVEMENT.jumpCutSpeed) state.vy = -MOVEMENT.jumpCutSpeed;
    let gravity: number = state.vy < 0 ? MOVEMENT.risingGravity : MOVEMENT.fallingGravity;
    if (state.vy < 0 && input.jumpHeld && state.jumpHold < MOVEMENT.maxJumpHold) gravity *= MOVEMENT.heldGravityScale;
    if (!state.grounded) { state.jumpHold += dt; state.airTime += dt; }
    if (state.wallSlide) {
      state.wallSlide.hold = Math.max(0, state.wallSlide.hold - dt);
      state.vy = state.wallSlide.hold > 0 ? 0 : approach(state.vy, MOVEMENT.wallSlideSpeed, MOVEMENT.wallSlideAcceleration * dt);
    } else state.vy = Math.min(650, state.vy + gravity * dt);
    this.moveVertically(state.y + state.vy * dt, input.jumpHeld, events);
  }

  private moveVertically(nextY: number, jumpHeld: boolean, events: PlayerEvent[]): void {
    const state = this.state;
    const previousY = state.y;
    const wasGrounded = state.grounded;
    if (state.vy < 0) {
      const stopped = this.stopAtCeiling(previousY, nextY);
      if (stopped > nextY) state.vy = 0;
      nextY = stopped;
    }
    let landing: Surface | undefined;
    if (state.vy >= 0) {
      for (const surface of this.surfaces) {
        const overlaps = state.x + MOVEMENT.bodyHalfWidth > surface.x && state.x - MOVEMENT.bodyHalfWidth < surface.x + surface.width;
        if (overlaps && previousY <= surface.y + 0.1 && nextY >= surface.y && (!landing || surface.y < landing.y)) landing = surface;
      }
    }
    state.grounded = Boolean(landing);
    if (landing) {
      state.wallSlide = null;
      this.wallPush = 0;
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
      if (state.jumpBuffer > 0) this.jump(jumpHeld, events);
    } else {
      state.y = nextY;
      if (state.wallSlide && wallOverlap(state.wallSlide.surface, state.y) <= 0) state.wallSlide = null;
    }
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
