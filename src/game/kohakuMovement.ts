import type { Surface } from './world.ts';

const RUN_SPEED = 280;
const ACCELERATION = 1800;
const GRAVITY = 1950;
const EDGE_MARGIN = 28;
const LAND_POSE = 0.05;
const WAYPOINT_COLUMNS = [0.24, 0.5, 0.76];
export const FOX_DASH_COOLDOWN = 2;
export const FOX_DASH_DURATION = 0.22;
const DASH_DISTANCE = 148;

type Motion = 'idle' | 'run' | 'air';
interface Route { x: number; surface: Surface }
interface Waypoint extends Route { column: number; level: number }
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
  dashCooldown = 0;
  dash?: { start: number; end: number; elapsed: number; lift: number; reason: 'travel' | 'shuriken' };
  private travelDashIn = 3.5 + Math.random() * 2.5;
  private surface: Surface;
  private route?: Route;
  private readonly waypoints: Waypoint[];
  private readonly recent: Waypoint[] = [];
  private waypoint?: Waypoint;

  constructor(surfaces: readonly Surface[], spawn: { x: number; y: number }, private readonly pursuit = false) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.floors = surfaces.filter(surface => surface.kind === 'ground' || surface.kind === 'platform')
      .sort((a, b) => b.y - a.y);
    const start = this.floors.find(surface => surface.y === spawn.y && this.contains(surface, spawn.x));
    if (!start) throw new Error('Kohaku needs a floor at her spawn point');
    this.surface = start;
    this.waypoints = this.floors.flatMap((surface, level) => WAYPOINT_COLUMNS.map((fraction, column) => ({
      surface, level, column, x: this.safeX(surface, Math.round(surface.x + surface.width * fraction)),
    })));
  }

  get readyToCast(): boolean { return !this.dash && this.motion === 'idle'; }
  get canDash(): boolean { return !this.dash && this.motion !== 'air' && this.dashCooldown === 0; }
  get destination(): { x: number; y: number } | null {
    return this.waypoint ? { x: this.waypoint.x, y: this.waypoint.surface.y } : null;
  }

  step(dt: number, player: Opponent, hold: boolean, partner?: KohakuMovement, threatX?: number): 'jump' | 'land' | 'dash' | undefined {
    this.poseAge += dt;
    this.landingPose = Math.max(0, this.landingPose - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.travelDashIn = Math.max(0, this.travelDashIn - dt);
    if (this.dash) {
      this.advanceDash(dt);
      return;
    }
    if (this.motion === 'air') return this.fly(dt);
    if (!hold && this.canDash && threatX !== undefined) {
      // Cross over the projectile while airborne so it cannot catch the dash from behind.
      const toward = this.x >= threatX ? -1 : 1;
      if (this.startDash(toward, 'shuriken') || this.startDash(-toward, 'shuriken')) return 'dash';
    }
    if (hold) {
      this.route = undefined;
      this.vx -= clamp(this.vx, -ACCELERATION * dt, ACCELERATION * dt);
      this.x = this.safeX(this.surface, this.x + this.vx * dt);
      if (this.vx === 0) this.pose('idle');
      return;
    }
    if (!this.route) this.route = this.chooseRoute(player, partner);
    const route = this.route;
    if (!this.pursuit && this.canDash && this.travelDashIn === 0 && route.surface === this.surface
      && Math.abs(route.x - this.x) >= DASH_DISTANCE + 24
      && this.startDash(Math.sign(route.x - this.x), 'travel')) return 'dash';
    if (route.surface !== this.surface) {
      // Enter the overlap before jumping or dropping through a one-way platform.
      const entry = this.safeX(route.surface, this.x);
      if (!this.steer(dt, entry, this.surface)) return;
      const rise = this.y - route.surface.y;
      const lift = rise + 30;
      this.vy = lift > 0 ? -Math.sqrt(2 * GRAVITY * lift) : 95;
      if (Math.abs(route.x - this.x) > 4) this.facing = route.x > this.x ? 1 : -1;
      this.vx = this.facing * Math.min(RUN_SPEED, Math.abs(route.x - this.x) * 2.5);
      this.pose('air');
      if (lift > 0) return 'jump';
      return;
    }
    if (this.steer(dt, route.x, this.surface)) {
      this.route = undefined;
      this.waypoint = undefined;
    }
  }

  lookAt(x: number): void {
    if (Math.abs(x - this.x) > 6) this.facing = x > this.x ? 1 : -1;
  }

  private startDash(direction: number, reason: 'travel' | 'shuriken'): boolean {
    const end = this.safeX(this.surface, this.x + direction * DASH_DISTANCE);
    if (Math.abs(end - this.x) < 55) return false;
    const left = Math.min(this.x, end), right = Math.max(this.x, end);
    let lift = reason === 'shuriken' ? 72 : 10;
    for (const floor of this.floors) {
      if (floor.y < this.y && floor.x < right && floor.x + floor.width > left) {
        lift = Math.min(lift, Math.max(0, this.y - floor.y - 4));
      }
    }
    this.dash = { start: this.x, end, elapsed: 0, lift, reason };
    this.dashCooldown = FOX_DASH_COOLDOWN;
    this.travelDashIn = 3.5 + Math.random() * 2.5;
    this.facing = end > this.x ? 1 : -1;
    this.landingPose = 0;
    this.vx = 0;
    return true;
  }

  private advanceDash(dt: number): void {
    const dash = this.dash!;
    dash.elapsed += dt;
    const progress = Math.min(1, dash.elapsed / FOX_DASH_DURATION);
    this.x = dash.start + (dash.end - dash.start) * (1 - (1 - progress) ** 1.35);
    // Lift the actual hitbox during evasion and stay on the source floor.
    this.y = this.surface.y - dash.lift * 4 * progress * (1 - progress);
    if (progress === 1) {
      this.dash = undefined;
      this.pose('run');
    }
  }

  private chooseRoute(player: Opponent, partner?: KohakuMovement): Route {
    const level = this.floors.indexOf(this.surface);
    if (this.pursuit) {
      const playerLevel = this.floors.findIndex(surface => surface.y === player.lastGroundY);
      const side = Math.sign(this.x - player.x) || -this.facing;
      const nextLevel = playerLevel < 0 ? level : level + Math.sign(playerLevel - level);
      const surface = this.floors[nextLevel];
      return { x: this.safeX(surface, player.x + side * 26), surface };
    }
    this.waypoint ??= this.chooseWaypoint(level, player.x, partner);
    const nextLevel = level + Math.sign(this.waypoint.level - level);
    const surface = this.floors[nextLevel];
    return { x: this.safeX(surface, this.waypoint.x), surface };
  }

  private chooseWaypoint(level: number, playerX: number, partner?: KohakuMovement): Waypoint {
    const partnerColumn = partner?.waypoint?.column;
    const partnerX = partner?.waypoint?.x ?? partner?.x;
    const returnLow = this.recent.length === 2 && this.recent.every(point => point.level >= 2);
    const reachable = this.waypoints.filter(point =>
      (point.level !== level || Math.abs(point.x - this.x) >= 90)
      && (this.recent.length > 0 || Math.abs(point.level - level) <= 1));
    const preferred = reachable.filter(point => point.column !== partnerColumn && (!returnLow || point.level < 2));
    const candidates = preferred.length ? preferred : reachable.length ? reachable : this.waypoints;
    const weighted = candidates.map(point => {
      const distance = Math.abs(point.x - this.x);
      let weight = 1 / (1 + distance / 380 + Math.abs(point.level - level) * 0.55);
      if (this.recent.includes(point)) weight *= 0.16;
      if (partnerX !== undefined && Math.abs(point.x - partnerX) < 130) weight *= 0.18;
      if (Math.abs(point.x - playerX) > 450) weight *= 0.35;
      if (point.level <= 1) weight *= 1.3;
      return { point, weight };
    });
    let roll = Math.random() * weighted.reduce((sum, item) => sum + item.weight, 0);
    const chosen = weighted.find(({ weight }) => (roll -= weight) < 0)?.point ?? candidates.at(-1)!;
    this.recent.push(chosen);
    if (this.recent.length > 2) this.recent.shift();
    return chosen;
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
    this.vy = 0;
    this.vx *= 0.45;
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
