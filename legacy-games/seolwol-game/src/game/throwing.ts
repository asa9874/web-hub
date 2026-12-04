import type { Surface } from './world.ts';

const THROW_PLAYBACK_RATE = 3;
export const THROW = { playbackRate: THROW_PLAYBACK_RATE, duration: 0.525 / THROW_PLAYBACK_RATE, releaseAt: 0.24 / THROW_PLAYBACK_RATE, speed: 1300, range: 650, handX: 23, handY: -44 } as const;

export interface AimPoint { x: number; y: number }

export interface Shuriken {
  id: number; x: number; previousX: number; y: number; previousY: number;
  directionX: number; directionY: number; facing: 1 | -1; age: number; distance: number;
}

export interface ProjectileTarget { id: number; x: number; y: number; width: number; height: number; singleHit?: boolean }
export interface ProjectileImpact { targetId: number | null; x: number; y: number; facing: 1 | -1; surface?: Surface }

function impactTime(projectile: Shuriken, dx: number, dy: number, x: number, y: number, width: number, height: number): number {
  let enter = 0;
  let exit = 1;
  const clip = (origin: number, travel: number, min: number, max: number) => {
    if (travel === 0) return origin >= min && origin <= max;
    const first = (min - origin) / travel;
    const last = (max - origin) / travel;
    enter = Math.max(enter, Math.min(first, last));
    exit = Math.min(exit, Math.max(first, last));
    return enter <= exit;
  };
  const radius = 3;
  return clip(projectile.x, dx, x - radius, x + width + radius)
    && clip(projectile.y, dy, y - radius, y + height + radius) ? enter : Infinity;
}

export class ShurikenSystem {
  projectiles: Shuriken[] = [];
  emitted = 0;

  clear(): void { this.projectiles = []; this.emitted = 0; }

  incoming(target: Omit<ProjectileTarget, 'id'>, surfaces: readonly Surface[], seconds: number): Shuriken | undefined {
    let nearest = Infinity;
    let threat: Shuriken | undefined;
    for (const projectile of this.projectiles) {
      const travel = Math.min(THROW.speed * seconds, THROW.range - projectile.distance);
      if (travel <= 0) continue;
      const dx = projectile.directionX * travel;
      const dy = projectile.directionY * travel;
      const time = impactTime(projectile, dx, dy, target.x, target.y, target.width, target.height);
      const distance = time * travel;
      if (distance >= nearest || surfaces.some(surface =>
        impactTime(projectile, dx, dy, surface.x, surface.y, surface.width, surface.depth) <= time)) continue;
      nearest = distance;
      threat = projectile;
    }
    return threat;
  }

  spawn(x: number, y: number, facing: 1 | -1, aim?: AimPoint): void {
    const dx = aim ? aim.x - x : facing;
    const dy = aim ? aim.y - y : 0;
    const length = Math.hypot(dx, dy);
    const directionX = length > 0 ? dx / length : facing;
    const directionY = length > 0 ? dy / length : 0;
    const impactFacing = directionX === 0 ? facing : directionX > 0 ? 1 : -1;
    this.projectiles.push({ id: ++this.emitted, x, previousX: x, y, previousY: y,
      directionX, directionY, facing: impactFacing, age: 0, distance: 0 });
  }

  step(dt: number, targets: readonly ProjectileTarget[], surfaces: readonly Surface[]): ProjectileImpact[] {
    const impacts: ProjectileImpact[] = [];
    const consumed = new Set<number>();
    this.projectiles = this.projectiles.filter(projectile => {
      const travel = Math.min(THROW.speed * dt, THROW.range - projectile.distance);
      projectile.previousX = projectile.x;
      projectile.previousY = projectile.y;
      projectile.age += dt;
      const dx = projectile.directionX * travel;
      const dy = projectile.directionY * travel;
      let nearest = Infinity;
      let hit: ProjectileImpact | null = null;
      const test = (x: number, y: number, width: number, height: number, targetId: number | null, surface?: Surface) => {
        const time = impactTime(projectile, dx, dy, x, y, width, height);
        if (time >= nearest) return;
        nearest = time;
        hit = { targetId, x: projectile.x + dx * time, y: projectile.y + dy * time, facing: projectile.facing, surface };
      };
      let oneHitTarget: ProjectileTarget | undefined;
      for (const target of targets) {
        if (consumed.has(target.id)) continue;
        const before = nearest;
        test(target.x, target.y, target.width, target.height, target.id);
        if (nearest < before) oneHitTarget = target.singleHit ? target : undefined;
      }
      for (const surface of surfaces) test(surface.x, surface.y, surface.width, surface.depth, null, surface);
      if (hit) {
        const impact: ProjectileImpact = hit;
        if (oneHitTarget && impact.targetId === oneHitTarget.id) consumed.add(oneHitTarget.id);
        impacts.push(impact);
        return false;
      }
      projectile.x += dx;
      projectile.y += dy;
      projectile.distance += travel;
      return projectile.distance < THROW.range;
    });
    return impacts;
  }
}

interface PixelGraphics { fillStyle(color: number, alpha?: number): unknown; fillRect(x: number, y: number, width: number, height: number): unknown }

// A separate, code-defined metal sprite. Four discrete orientations keep rotation crisp.
const STAR_FRAMES = Array.from({ length: 4 }, (_, frame) => {
  const angle = frame * Math.PI / 8;
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  const vertices = [[0,-5],[1,-1],[5,0],[1,1],[0,5],[-1,1],[-5,0],[-1,-1]].map(([x,y]) => [x*cosine-y*sine,x*sine+y*cosine]);
  const pixels: { x: number; y: number; color: number }[] = [];
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
    let inside = false;
    for (let index = 0, previous = vertices.length - 1; index < vertices.length; previous = index++) {
      const [a,b] = vertices[index], [c,d] = vertices[previous];
      if ((b > y) !== (d > y) && x < (c-a)*(y-b)/(d-b)+a) inside = !inside;
    }
    if (!inside || (x === 0 && y === 0)) continue;
    pixels.push({ x, y, color: x + y < -1 ? 0xf0e9de : x + y < 2 ? 0xb6c2d5 : 0x65748f });
  }
  return pixels;
});

export function drawShuriken(graphics: PixelGraphics, x: number, y: number, projectile: Shuriken): void {
  const { age, directionX, directionY } = projectile;
  // A narrow, fading speed streak grows only over distance already traveled.
  const tail = Math.min(34, Math.max(0, age * THROW.speed));
  const line = (near: number, far: number, offsetY: number, color: number, alpha: number) => {
    const end = Math.min(far, tail);
    if (end <= near) return;
    graphics.fillStyle(color, alpha);
    let lastX = NaN, lastY = NaN;
    for (let distance = near; distance < end; distance++) {
      const px = Math.round(x - directionX * distance - directionY * offsetY);
      const py = Math.round(y - directionY * distance + directionX * offsetY);
      if (px === lastX && py === lastY) continue;
      graphics.fillRect(px, py, 1, 1);
      lastX = px; lastY = py;
    }
  };
  line(9, 34, 0, 0x8e92b7, 0.22);
  line(5, 25, 0, 0xc4cbe4, 0.58);
  line(4, 13, -1, 0xf0edf8, 0.85);
  line(14, 27, 2, 0xa6a0c6, 0.24);
  for (const pixel of STAR_FRAMES[Math.floor(age * 24) % 4]) {
    graphics.fillStyle(pixel.color, 1);
    graphics.fillRect(Math.round(x) + pixel.x, Math.round(y) + pixel.y, 1, 1);
  }
}
