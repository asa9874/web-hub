import type { Surface } from './world.ts';

const RUN_SPEED = 280;
const ACCELERATION = 1800;
const GRAVITY = 1950;
const EDGE_MARGIN = 28;
const LAND_POSE = 0.05;
const CROSS_HEIGHT = 48;
const CROSS_SPEED = 460;
const CROSS_COOLDOWN = 2;

type Motion = 'idle' | 'run' | 'air';
interface Route { x: number; surface: Surface; cross?: true }
interface Opponent { x: number; lastGroundY: number }

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export class KohakuMovement {
  x: number;
  y: number;
  facing: 1 | -1 = -1;
  vx = 0;
  vy = 0;
  motion: Motion = 'idle';
  poseAge = 0;
  landingPose = 0;
  private readonly floors: Surface[];
  private surface: Surface;
  private route?: Route;
  private flank = false;
  private crossCooldown = 0;

  constructor(surfaces: readonly Surface[], spawn: { x: number; y: number }, private readonly pursuit = false) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.floors = surfaces.filter(surface => surface.kind === 'ground' || surface.kind === 'platform')
      .sort((a, b) => b.y - a.y);
    const start = this.floors.find(surface => surface.y === spawn.y && this.contains(surface, spawn.x));
    if (!start) throw new Error('Kohaku needs a floor at her spawn point');
    this.surface = start;
  }

  get readyToCast(): boolean { return this.motion === 'idle'; }

  step(dt: number, player: Opponent, hold: boolean, partnerX?: number): 'jump' | 'land' | undefined {
    this.poseAge += dt;
    this.landingPose = Math.max(0, this.landingPose - dt);
    this.crossCooldown = Math.max(0, this.crossCooldown - dt);
    if (this.motion === 'air') return this.fly(dt);
    if (hold) {
      this.route = undefined;
      this.vx -= clamp(this.vx, -ACCELERATION * dt, ACCELERATION * dt);
      this.x = this.safeX(this.surface, this.x + this.vx * dt);
      if (this.vx === 0) this.pose('idle');
      return;
    }
    if (!this.route) this.route = this.chooseRoute(player, partnerX);
    const route = this.route;
    if (route.surface !== this.surface || route.cross) {
      // Enter the overlap before jumping or dropping through a one-way platform.
      const entry = this.safeX(route.surface, this.x);
      if (!route.cross && !this.steer(dt, entry, this.surface)) return;
      const rise = this.y - route.surface.y;
      const lift = route.cross ? CROSS_HEIGHT : rise + 30;
      this.vy = lift > 0 ? -Math.sqrt(2 * GRAVITY * lift) : 95;
      if (Math.abs(route.x - this.x) > 4) this.facing = route.x > this.x ? 1 : -1;
      this.vx = route.cross ? (route.x - this.x) / (2 * -this.vy / GRAVITY)
        : this.facing * Math.min(RUN_SPEED, Math.abs(route.x - this.x) * 2.5);
      if (route.cross) this.crossCooldown = CROSS_COOLDOWN;
      this.pose('air');
      if (lift > 0) return 'jump';
      return;
    }
    if (this.steer(dt, route.x, this.surface)) this.route = undefined;
  }

  lookAt(x: number): void {
    if (Math.abs(x - this.x) > 6) this.facing = x > this.x ? 1 : -1;
  }

  private chooseRoute(player: Opponent, partnerX?: number): Route {
    const level = this.floors.indexOf(this.surface);
    const playerLevel = this.floors.findIndex(surface => surface.y === player.lastGroundY);
    const dx = this.x - player.x;
    const side = Math.sign(dx) || -this.facing;
    if (this.pursuit) {
      const nextLevel = playerLevel < 0 ? level : level + Math.sign(playerLevel - level);
      const surface = this.floors[nextLevel];
      return { x: this.safeX(surface, player.x + side * 26), surface };
    }
    const otherSide = this.safeX(this.surface, player.x - side * 96);
    if (playerLevel === level && this.crossCooldown === 0 && Math.abs(dx) < 106 && Math.abs(otherSide - player.x) >= 64) {
      return { x: otherSide, surface: this.surface, cross: true };
    }
    let destination = level;
    if (playerLevel >= 0 && playerLevel !== level) destination += Math.sign(playerLevel - level);
    else if (this.flank && level === 0) destination = Math.min(level + 1, this.floors.length - 1);
    this.flank = !this.flank;
    const surface = this.floors[destination];
    const offset = destination !== level ? 120 : Math.abs(dx) > 135 ? 84 : 210;
    const preferredSide = partnerX !== undefined && Math.abs(this.x - partnerX) < 110
      ? Math.sign(player.x - partnerX) || side : side;
    const target = this.safeX(surface, player.x + preferredSide * offset);
    const x = Math.abs(target - player.x) >= 64 ? target : this.safeX(surface, player.x - preferredSide * offset);
    return { x, surface };
  }

  private fly(dt: number): 'land' | undefined {
    const route = this.route!;
    if (route.cross) this.x = this.safeX(route.surface, this.x + clamp(this.vx, -CROSS_SPEED, CROSS_SPEED) * dt);
    else this.steer(dt, route.x, route.surface, false);
    const previousY = this.y;
    this.y += this.vy * dt + GRAVITY * dt * dt / 2;
    this.vy += GRAVITY * dt;
    if (this.vy <= 0) return;
    // Descending feet land on the first crossed floor; a drop starts below its source.
    let floor: Surface | undefined;
    for (const surface of this.floors) {
      if (surface.y > previousY && surface.y <= this.y && this.contains(surface, this.x)) floor = surface;
    }
    if (!floor) return;
    this.y = floor.y;
    this.surface = floor;
    this.vy = 0;
    this.vx *= 0.45;
    if (route.cross) this.lookAt(this.x - this.vx);
    this.route = undefined;
    this.landingPose = LAND_POSE;
    this.pose('run');
    return 'land';
  }

  private steer(dt: number, x: number, surface: Surface, grounded = true): boolean {
    const dx = x - this.x;
    const speed = Math.sign(dx) * Math.min(RUN_SPEED, Math.sqrt(2 * ACCELERATION * Math.abs(dx)));
    this.vx += clamp(speed - this.vx, -ACCELERATION * dt, ACCELERATION * dt);
    const advance = this.vx * dt;
    if (Math.abs(dx) < 0.5 && Math.abs(this.vx) <= ACCELERATION * dt
      || dx * advance > 0 && Math.abs(advance) >= Math.abs(dx)) {
      this.x = x;
      this.vx = 0;
      return true;
    }
    this.x = this.safeX(surface, this.x + advance);
    if (grounded && Math.abs(this.vx) > 8) {
      this.facing = this.vx > 0 ? 1 : -1;
      this.pose('run');
    }
    return false;
  }

  private pose(motion: Motion): void {
    if (motion === this.motion) return;
    this.motion = motion;
    this.poseAge = 0;
  }

  private contains(surface: Surface, x: number): boolean {
    return x >= surface.x && x <= surface.x + surface.width;
  }

  private safeX(surface: Surface, x: number): number {
    return clamp(x, surface.x + EDGE_MARGIN, surface.x + surface.width - EDGE_MARGIN);
  }
}
