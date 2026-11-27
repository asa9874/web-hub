/** A narrow fast nozzle, entrainment/expansion, drag, then buoyant lift. */
export const FLAME_FLOW = { count: 28, interval: 32, stopBeforeEnd: 180 } as const;
export type FlamePuff = { x: number; y: number; radius: number; life: number; hot: number; born: number };
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const random = (n: number) => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };

export function dragonFlamePuffs(elapsed: number, range: number, ink: boolean, duration: number): FlamePuff[] {
  const end = Math.max(0, duration - FLAME_FLOW.stopBeforeEnd);
  const newest = Math.floor(Math.min(elapsed, end) / FLAME_FLOW.interval);
  const result: FlamePuff[] = [];
  for (let i = 0; i < FLAME_FLOW.count; i++) {
    const index = newest - i;
    if (index < 0) break;
    const born = index * FLAME_FLOW.interval, age = (elapsed - born) / 1000;
    const seed = random(index + 1), lifetime = .72 + seed * .12;
    if (age < 0 || age >= lifetime) continue;
    const life = age / lifetime, burst = Math.exp(-born / 100) * .24;
    const radius = (7 + (1 - Math.exp(-age * 4.3)) * 101) * (.84 + seed * .2 + burst) * (ink ? 1.12 : 1);
    const travel = range * (.91 + burst * .09) * (1 - Math.exp(-age * (5.1 + burst * 2)));
    const lift = 18 * age + 110 * age * age;
    const curl = Math.sin(age * 9 + index * 2.399) * age * 14;
    result.push({ x: travel + Math.sin(index * 1.7) * age * 9, y: -lift + curl,
      radius, life, hot: 1 - clamp((life - .38) / .45), born });
  }
  return result;
}

/** Only the moving hot interior hurts; cooling wisps and smoke never do. */
export function dragonFlameHits(puffs: readonly FlamePuff[], range: number,
  body: { left: number; right: number; top: number; bottom: number }) {
  if (body.right < 0 || body.left > range) return false;
  for (const p of puffs) {
    if (p.hot < .25 || p.life < .025) continue;
    const rx = p.radius * .65, ry = p.radius * .55;
    const x = Math.max(body.left, Math.min(Math.min(range, p.x), body.right));
    const y = Math.max(body.top, Math.min(p.y, body.bottom));
    if (((x - p.x) / rx) ** 2 + ((y - p.y) / ry) ** 2 <= 1) return true;
  }
  return false;
}
