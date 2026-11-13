import type { Surface } from './world.ts';

const RUN_SPEED = 200;
const ACCELERATION = 960;
const GRAVITY = 1500;
const EDGE_MARGIN = 28;
const PREPARE = 0.13;
const LAND = 0.12;
const OPENING = 1.35;
const RECOVERY = 0.85;

type Motion = 'idle' | 'run' | 'prepare' | 'air' | 'land';
interface Route { x: number; surface: Surface }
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
  private readonly floors: Surface[];
  private surface: Surface;
  private route?: Route;
  private wait = OPENING;
  private flank = false;

  constructor(surfaces: readonly Surface[], spawn: { x: number; y: number }) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.floors = surfaces.filter(surface => surface.kind === 'ground' || surface.kind === 'platform')
      .sort((a, b) => b.y - a.y);
    const start = this.floors.find(surface => surface.y === spawn.y && this.contains(surface, spawn.x));
    if (!start) throw new Error('Kohaku needs a floor at her spawn point');
    this.surface = start;
  }

  get readyToCast(): boolean { return this.motion === 'idle'; }

  recover(): void { this.wait = RECOVERY; }

  step(dt: number, player: Opponent, hold: boolean): 'jump' | 'land' | undefined {
    this.poseAge += dt;
    this.wait = Math.max(0, this.wait - dt);
    if (this.motion === 'air') return this.fly(dt);
    if (this.motion === 'land' && this.poseAge < LAND) return;
    if (hold || this.wait > 0) {
      this.route = undefined;
      this.vx -= clamp(this.vx, -ACCELERATION * dt, ACCELERATION * dt);
      this.x = this.safeX(this.surface, this.x + this.vx * dt);
      if (this.vx === 0) this.pose('idle');
      return;
    }
    if (!this.route) this.route = this.chooseRoute(player);
    const route = this.route;
    if (route.surface !== this.surface) {
      // Enter the overlap before jumping or dropping through a one-way platform.
      const entry = this.safeX(route.surface, this.x);
      if (!this.steer(dt, entry, this.surface)) return;
      if (this.motion !== 'prepare') this.pose('prepare');
      if (this.poseAge < PREPARE) return;
      const rise = this.y - route.surface.y;
      this.vy = rise > 0 ? -Math.sqrt(2 * GRAVITY * (rise + 30)) : 75;
      if (Math.abs(route.x - this.x) > 4) this.facing = route.x > this.x ? 1 : -1;
      this.pose('air');
      if (rise > 0) return 'jump';
      return;
    }
    if (this.steer(dt, route.x, this.surface)) {
      this.route = undefined;
      this.wait = 0.95;
      this.facing = player.x >= this.x ? 1 : -1;
      this.pose('idle');
    }
  }

  lookAt(x: number): void {
    if (Math.abs(x - this.x) > 6) this.facing = x > this.x ? 1 : -1;
  }

  private chooseRoute(player: Opponent): Route {
    const level = this.floors.indexOf(this.surface);
    const playerLevel = this.floors.findIndex(surface => surface.y === player.lastGroundY);
    const dx = this.x - player.x;
    const side = Math.sign(dx) || -this.facing;
    let destination = level;
    if (playerLevel >= 0 && playerLevel !== level) destination += Math.sign(playerLevel - level);
    else if (this.flank && level === 0) destination = Math.min(level + 1, this.floors.length - 1);
    this.flank = !this.flank;
    const surface = this.floors[destination];
    // Keep a readable casting distance. Cross to the open side when boxed in at an edge.
    const preferred = player.x + side * (Math.abs(dx) > 230 ? 155 : 200);
    const target = this.safeX(surface, preferred);
    const x = Math.abs(target - player.x) < 105
      ? this.safeX(surface, player.x - side * 170)
      : Math.abs(target - this.x) < 45
        ? this.safeX(surface, player.x + side * (Math.abs(dx) < 205 ? 255 : 145))
        : target;
    return { x, surface };
  }

  private fly(dt: number): 'land' | undefined {
    const route = this.route!;
    this.steer(dt, route.x, route.surface, false);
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
    this.vy = this.vx = 0;
    this.wait = 0.72;
    this.route = undefined;
    this.pose('land');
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
