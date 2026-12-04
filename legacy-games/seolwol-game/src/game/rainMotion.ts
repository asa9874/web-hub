import type { Surface } from './world.ts';

export type RainLayer = 'background' | 'play' | 'foreground';
export interface RainRoof { layer: RainLayer; x: number; y: number; width: number }
interface Impact { x: number; y: number; roof: boolean }
interface Drop {
  impact: Impact; slope: number; length: number; opacity: number; speed: number;
  flight: number; period: number; phase: number; splash: boolean;
}

const SKY_Y = -146;
const SPLASH_TIME = .15;
const hash = (seed: number) => {
  const bits = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  return ((bits ^ (bits >>> 16)) >>> 0) / 0x100000000;
};

export function rainImpactAt(x: number, y: number, slope: number, layer: RainLayer, roofs: readonly RainRoof[]): Impact {
  let impact = { x, y, roof: false };
  for (const roof of roofs) {
    if (roof.layer !== layer || roof.y < SKY_Y || roof.y >= impact.y) continue;
    const crossX = x - (y - roof.y) * slope;
    if (crossX >= roof.x && crossX < roof.x + roof.width) impact = { x: crossX, y: roof.y, roof: true };
  }
  return impact;
}

export function createRainDrops(width: number, surfaces: readonly Surface[], roofs: readonly RainRoof[], layer: RainLayer,
  { spacing, speed, length, opacity, floorOffset, seed, splashChance }: {
    spacing: number; speed: number; length: number; opacity: number; floorOffset: number; seed: number; splashChance: number;
  }): Drop[] {
  const drops: Drop[] = [];
  for (let cell = 0; cell * spacing < width; cell++) {
    const key = seed + cell * 139;
    const x = (cell + .12 + .76 * hash(key)) * spacing;
    const ground = surfaces.find(surface => x >= surface.x && x < surface.x + surface.width && surface.kind !== 'platform');
    if (!ground) continue;
    const slope = .17 + .075 * hash(key + 11);
    const impact = rainImpactAt(x, ground.y + floorOffset, slope, layer, roofs);
    const fallSpeed = speed * (.82 + .36 * hash(key + 24));
    const flight = (impact.y - SKY_Y) / fallSpeed;
    const period = flight + .17 + .67 * hash(key + 59);
    drops.push({ impact, slope, length: Math.round(length * (.7 + .6 * hash(key + 31))),
      opacity: opacity * (.58 + .42 * hash(key + 42)), speed: fallSpeed,
      flight, period, phase: period * hash(key + 67), splash: hash(key + 97) < splashChance });
  }
  return drops;
}

export function rainFrame(drop: Drop, time: number) {
  const age = (time + drop.phase) % drop.period;
  if (age < drop.flight) {
    const y = SKY_Y + age * drop.speed;
    return { kind: 'fall' as const, x: drop.impact.x - (drop.impact.y - y) * drop.slope, y };
  }
  if (!drop.splash || age >= drop.flight + SPLASH_TIME) return null;
  return { kind: 'splash' as const, ...drop.impact, progress: (age - drop.flight) / SPLASH_TIME };
}
