import { fit, rand, smooth } from '../../core/index.js';

export const meta = {
  name: 'Seolwol Air Step',
  desc: 'A horizontal silver-lavender ring and a few pixels pushed down from the takeoff point.',
  tags: ['jump', 'wind', 'one-shot'],
  size: [68, 36],
  origin: [34, 8],
  duration: 0.22,
  loop: false,
  fps: 60,
  bg: 'dark',
  options: { palette: ['#695782', '#a88ac2', '#d7c3ed', '#f7ebfa'], seed: 23 },
};

export function draw(painter, time, options) {
  const palette = fit(options.palette, 4);
  const progress = Math.min(1, time / meta.duration);
  const spread = 1 - (1 - progress) ** 2;
  const fade = 1 - smooth(0.045, meta.duration - 0.015, time);
  if (fade <= 0) return;

  const radius = 10 + spread * 20;
  const centerY = 1 + spread * 9;
  const height = 2 + spread * 4;
  for (let half = 0; half < 2; half++) {
    let previous;
    for (let step = 0; step <= 18; step++) {
      const angle = (half + step / 18) * Math.PI;
      const x = Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * height;
      const front = half === 0;
      if (previous) painter.line(previous.x, previous.y, x, y, palette[front ? 2 : 0], fade * (front ? 0.9 : 0.7));
      if (front && step > 2 && step < 16) painter.blend(x, y - 1, palette[3], fade * 0.7);
      previous = { x, y };
    }
  }
  for (let i = 0; i < 8; i++) {
    const direction = i % 2 === 0 ? -1 : 1;
    const x = direction * (5 + spread * (7 + rand(options.seed, i, 0) * 18));
    const y = 4 + progress * (9 + rand(options.seed, i, 1) * 15);
    painter.line(x, y, x - direction * (1 + rand(options.seed, i, 2) * 3) * fade,
      y - 2 * fade, palette[i % 3 + 1], fade * 0.85);
  }
}
