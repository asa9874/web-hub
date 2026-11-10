import { fit, rand, smooth } from "../../core/index.js";

export const meta = {
  name: "Shuriken Blood",
  desc: "A few dark red droplets fan out at the point of impact.",
  tags: ["impact", "blood", "one-shot"],
  size: [48, 32],
  origin: [24, 15],
  duration: 0.25,
  loop: false,
  fps: 60,
  bg: "dark",
  options: { palette: ["#651a33", "#a62b47", "#d8495a", "#f17476"], seed: 10 },
};

export function draw(painter, time, options) {
  const palette = fit(options.palette, 4);
  for (let i = 0; i < 7; i++) {
    const life = 0.15 + rand(options.seed, i, 0) * 0.10;
    if (time >= life) continue;
    const angle = -1.04 + i * 0.27 + (rand(options.seed, i, 1) - 0.5) * 0.12;
    const speed = 58 + rand(options.seed, i, 2) * 37;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    const x = 1 + vx * time;
    const y = vy * time + 145 * time * time;
    const fade = 1 - smooth(life * 0.48, life, time);
    const color = palette[i % 3 + 1];
    const trail = Math.min(time, 0.022) * (1 - time / life);
    painter.line(x - vx * trail, y - (vy + 290 * time) * trail, x, y, palette[0], fade);
    painter.blend(x, y, color, fade);
    if (i < 2) painter.blend(x - 1, y + 1, palette[1], fade * 0.8);
  }
}
