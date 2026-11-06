import type { Attack } from './controller.ts';

interface SwingGraphics {
  clear(): unknown;
  fillStyle(color: number, alpha?: number): unknown;
  fillPoints(points: { x: number; y: number }[], closeShape?: boolean): unknown;
}

const STYLES = {
  1: { shape: 'crescent', rx: 43, ry: 19, tilt: -0.18, start: -1.6, end: 1.55, width: 5, duration: 0.2, delay: 0 },
  2: { shape: 'rising', rx: 28, ry: 35, tilt: 0.24, start: 1.6, end: -1.65, width: 6, duration: 0.21, delay: 0.035 },
  3: { shape: 'double-crescent', rx: 44, ry: 37, tilt: -0.12, start: -1.65, end: 1.65, width: 9, duration: 0.27, delay: 0.015 },
} as const;

export function renderSwingArc(graphics: SwingGraphics, attack: Attack | null, x: number, feetY: number) {
  graphics.clear();
  if (!attack) return null;
  const facing = attack.facing;
  const style = STYLES[attack.stage];
  const age = attack.time - style.delay;
  if (age < 0 || age >= style.duration) return null;
  const reveal = 0.55 + 0.45 * Math.min(1, age / 0.055);
  const opacity = Math.pow(Math.max(0, 1 - Math.max(0, age - 0.045) / (style.duration - 0.045)), 0.8);
  const cosine = Math.cos(style.tilt);
  const sine = Math.sin(style.tilt);

  function band(outerInset: number, innerInset: number, color: number, alpha: number, trim = 0): void {
    const outside: { x: number; y: number }[] = [];
    const inside: { x: number; y: number }[] = [];
    const steps = 42;
    for (let index = 0; index <= steps; index++) {
      const t = index / steps;
      const angle = style.start + (style.end - style.start) * (trim + t * (reveal - trim * 2));
      const taper = Math.pow(Math.sin(Math.PI * t), 0.7);
      for (const [inset, points] of [[outerInset, outside], [innerInset, inside]] as const) {
        const localX = (style.rx - inset * taper) * Math.cos(angle);
        const localY = (style.ry - inset * taper) * Math.sin(angle);
        points.push({
          x: Math.round(x + facing * (14 + localX * cosine - localY * sine)),
          y: Math.round(feetY - 42 + localX * sine + localY * cosine),
        });
      }
    }
    graphics.fillStyle(color, alpha * opacity);
    graphics.fillPoints([...outside, ...inside.reverse()], true);
  }

  // Filled, integer-aligned crescent bands retain hard pixel edges at native resolution.
  band(-1, style.width + 2, 0x71618f, 0.32);
  band(0, style.width, 0xb7a7da, 0.85);
  band(0, style.width * 0.62, 0xf7e9ed, 0.96);
  band(0, 1.3, 0xfff9e8, 1);
  if (attack.stage === 3) {
    band(style.width + 4, style.width + 6.5, 0xdcc5e4, 0.65, 0.1);
  }
  return { stage: attack.stage, facing: attack.facing, shape: style.shape, width: style.rx * 2, height: style.ry * 2 };
}
