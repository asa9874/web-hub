import { fit, rand, smooth } from '../../core/index.js';

export const meta = {
  name: 'Seolwol Dash Burst',
  desc: 'A silver-lavender pressure arc with short shards streaming backward.',
  tags: ['dash', 'wind', 'one-shot'],
  size: [80, 64],
  origin: [44, 32],
  duration: 0.24,
  loop: false,
  fps: 60,
  bg: 'dark',
  options: { palette: ['#55436e', '#9a7fbc', '#cebce5', '#f7ebfa'], seed: 19 },
};

export function draw(painter, time, options) {
  const palette = fit(options.palette, 4);
  const travel = 1 - (1 - Math.min(1, time / meta.duration)) ** 2;
  const fade = 1 - smooth(0.055, meta.duration - 0.01, time);
  if (fade <= 0) return;
  for (let i = 0; i < 2; i++) {
    const center = -2 - travel * 20 - i * 8;
    const radius = 9 + travel * 12 + i * 2;
    let previous;
    for (let step = -8; step <= 8; step++) {
      const angle = step * 0.15;
      const x = center - Math.cos(angle) * (5 + travel * 4);
      const y = Math.sin(angle) * radius;
      if (previous) painter.line(previous.x, previous.y, x, y, palette[i === 0 ? 2 : 1], fade * (i === 0 ? 0.9 : 0.42));
      if (i === 0 && Math.abs(step) < 4) painter.blend(x + 1, y, palette[3], fade * 0.72);
      previous = { x, y };
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = -4 - travel * (14 + rand(options.seed, i, 0) * 17);
    const y = (i - 3) * (4 + travel * 2) + rand(options.seed, i, 1) * 2;
    const length = (3 + rand(options.seed, i, 2) * 6) * fade;
    painter.line(x - length, y, x, y, palette[i % 2 + 1], fade * 0.74);
  }
}
