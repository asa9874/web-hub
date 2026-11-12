import { fit, TAU } from "../../core/index.js";

export const meta = {
  name: "Kohaku fox fire extinguish",
  desc: "A violet flame collapses into a white spark and scattering embers.",
  tags: ["fire", "impact"],
  size: [36, 36],
  origin: [18, 18],
  duration: 0.36,
  fps: 30,
  options: { palette: ["#4f467c", "#8076c3", "#b3bdf1", "#f8f4ff"] },
};

export function draw(p, t, options) {
  const colors = fit(options.palette, 4);
  const u = t / meta.duration;
  if (u > 0.9) return;
  if (u < 0.19) {
    const size = Math.round(4 * (1 - u / 0.19));
    for (let y = -size; y <= size; y++) {
      for (let x = -size; x <= size; x++) {
        if (Math.abs(x) + Math.abs(y) <= size) p.px(x, y, colors[3]);
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    const angle = i / 9 * TAU + 0.19;
    const distance = (3 + (i % 3) * 3) * Math.sqrt(u) + 5 * u;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance - u * 3;
    if (u > 0.6 + (i % 3) * 0.13) continue;
    const color = colors[Math.max(0, 3 - Math.floor(u * 4))];
    p.px(x, y, color);
    if (u < 0.45) p.px(x - Math.cos(angle), y - Math.sin(angle), colors[1]);
  }
}
