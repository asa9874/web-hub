import type { Surface } from './world.ts';

const THROW_PLAYBACK_RATE = 3;
export const THROW = { playbackRate: THROW_PLAYBACK_RATE, duration: 0.525 / THROW_PLAYBACK_RATE, releaseAt: 0.24 / THROW_PLAYBACK_RATE, speed: 1300, range: 650, handX: 23, handY: -44 } as const;

export interface Shuriken {
  id: number; x: number; previousX: number; y: number; facing: 1 | -1; age: number; distance: number;
}

export interface ProjectileTarget { id: number; x: number; y: number; width: number; height: number }
export interface ProjectileImpact { targetId: number | null; x: number; y: number; facing: 1 | -1 }

export class ShurikenSystem {
  projectiles: Shuriken[] = [];
  emitted = 0;

  clear(): void { this.projectiles = []; this.emitted = 0; }

  spawn(x: number, y: number, facing: 1 | -1): void {
    this.projectiles.push({ id: ++this.emitted, x, previousX: x, y, facing, age: 0, distance: 0 });
  }

  step(dt: number, targets: readonly ProjectileTarget[], surfaces: readonly Surface[]): ProjectileImpact[] {
    const impacts: ProjectileImpact[] = [];
    this.projectiles = this.projectiles.filter(projectile => {
      const travel = THROW.speed * dt;
      projectile.previousX = projectile.x;
      projectile.age += dt;
      const nextX = projectile.x + projectile.facing * travel;
      let nearest = Infinity;
      let hit: ProjectileImpact | null = null;
      const test = (x: number, y: number, width: number, height: number, targetId: number | null) => {
        if (projectile.y + 3 < y || projectile.y - 3 > y + height) return;
        const min = x - 3;
        const max = x + width + 3;
        const left = Math.min(projectile.x, nextX);
        const right = Math.max(projectile.x, nextX);
        if (right < min || left > max) return;
        const contactX = Math.max(min, Math.min(max, projectile.x)) === projectile.x
          ? projectile.x : projectile.facing > 0 ? min : max;
        const distance = Math.abs(contactX - projectile.x);
        if (distance < nearest) { nearest = distance; hit = { targetId, x: contactX, y: projectile.y, facing: projectile.facing }; }
      };
      for (const target of targets) test(target.x, target.y, target.width, target.height, target.id);
      for (const surface of surfaces) test(surface.x, surface.y, surface.width, surface.depth, null);
      if (hit) { impacts.push(hit); return false; }
      projectile.x = nextX;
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

export function drawShuriken(graphics: PixelGraphics, x: number, y: number, age: number, facing: number): void {
  // A narrow, fading speed streak grows only over distance already traveled.
  const tail = Math.min(34, Math.max(0, age * THROW.speed));
  const line = (near: number, far: number, offsetY: number, color: number, alpha: number) => {
    const end = Math.min(far, tail);
    if (end <= near) return;
    const a = Math.round(x - facing * near);
    const b = Math.round(x - facing * end);
    graphics.fillStyle(color, alpha);
    graphics.fillRect(Math.min(a, b), Math.round(y + offsetY), Math.max(1, Math.abs(b - a)), 1);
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
