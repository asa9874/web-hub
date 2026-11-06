import type { Surface } from './world.ts';

type Contact = 'walk' | 'run' | 'jump' | 'land';

interface DustParticle {
  x: number; y: number; vx: number; vy: number;
  life: number; duration: number; size: number; color: number;
  chip: boolean; bounced: boolean; surface: Surface;
}

// Cool, desaturated stone powder picked from the courtyard masonry.
const POWDER = [0x8992a3, 0xa3a6b1, 0x727e93];
const STONE = [0x65728a, 0x9199aa, 0xb1b4bf];

export class GroundDust {
  particles: DustParticle[] = [];
  bursts: Record<Contact, number> = { walk: 0, run: 0, jump: 0, land: 0 };

  clear(): void {
    this.particles = [];
    this.bursts = { walk: 0, run: 0, jump: 0, land: 0 };
  }

  emit(surfaces: readonly Surface[], contact: Contact, x: number, y: number, direction: number, speed: number, impact = 300): void {
    const surface = surfaces.find(item => Math.abs(item.y - y) < 0.5 && x + 10 > item.x && x - 10 < item.x + item.width);
    if (!surface) return;
    const powder = surface.material === 'wood' ? [0x9e858c, 0xb69c96, 0x806d80] : POWDER;
    const grains = surface.material === 'wood' ? [0x8f6d72, 0xc29a85, 0x71505f] : STONE;
    this.bursts[contact]++;
    const stepping = contact === 'run' || contact === 'walk';
    const strength = contact === 'land' ? Math.min(1.35, Math.max(0.65, impact / 400)) : 1;
    const count = contact === 'walk' ? 2 : contact === 'run' ? 7 : contact === 'jump' ? 12 : Math.round(16 * strength);
    const origin = Math.max(surface.x + 1, Math.min(surface.x + surface.width - 1, x - (stepping ? direction * 5 : 0)));

    for (let index = 0; index < count; index++) {
      const chip = contact !== 'walk' && index % 4 === 0;
      const side = index % 2 === 0 ? -1 : 1;
      const duration = chip ? 0.22 + Math.random() * 0.17 : (stepping ? 0.28 : 0.34) + Math.random() * 0.16;
      const vx = stepping
        ? -direction * (12 + Math.random() * 36) + speed * 0.025
        : side * (12 + Math.random() * 47) * strength + speed * 0.07;
      this.particles.push({
        x: origin + (Math.random() - 0.5) * (stepping ? 4 : 13),
        y: surface.y - 1 - Math.random(), vx,
        vy: chip ? -(18 + Math.random() * 24) * strength : -(5 + Math.random() * 9) * strength,
        life: duration, duration,
        size: chip ? 1 + Math.floor(Math.random() * 2) : (stepping ? 3 : 4) + Math.floor(Math.random() * 3),
        color: (chip ? grains : powder)[index % 3], chip, bounced: false, surface,
      });
    }
    if (this.particles.length > 180) this.particles.splice(0, this.particles.length - 180);
  }

  update(dt: number): void {
    for (const particle of this.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= Math.exp(-dt * (particle.chip ? 2 : 4));
      particle.vy += (particle.chip ? 240 : 12) * dt;
      if (particle.chip && particle.y >= particle.surface.y - 1 && particle.x >= particle.surface.x && particle.x <= particle.surface.x + particle.surface.width) {
        particle.y = particle.surface.y - 1;
        particle.vy = particle.bounced ? 0 : -particle.vy * 0.2;
        particle.bounced = true;
      }
    }
    this.particles = this.particles.filter(particle => particle.life > 0);
  }
}
