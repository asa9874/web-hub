import { TAU, fit } from "../../core/index.js";

export const meta = {
  name: "Kohaku fox fire",
  desc: "One hovering fox fire with a white heart and a curling violet tip.",
  tags: ["fire", "magic", "loop"],
  size: [40, 44],
  origin: [20, 34],
  duration: 1,
  fps: 16,
  loop: true,
  bg: "dark",
  options: { palette: ["#474276", "#8076c3", "#b3bdf1", "#f8f4ff"] },
};

function tongue(p, y, height, width, bend, color) {
  for (let row = 0; row <= height; row++) {
    const u = row / height;
    const center = Math.round(bend(u));
    const half = Math.round(width * Math.pow(1 - u, 0.85) * Math.min(1, (row + 1) / 4));
    for (let x = center - half; x <= center + half; x++) p.px(x, y - row, color);
  }
}

export function draw(p, t, options) {
  const [rim, middle, inner, heart] = fit(options.palette, 4);
  const phase = t * TAU;
  const bob = Math.round(Math.sin(phase) * 1.5);
  const lean = u => (7 + 2 * Math.sin(phase - u * 5)) * u * u - 5 * Math.sin(u * Math.PI);
  const height = 25 + Math.round(Math.sin(phase * 2) * 2);
  tongue(p, bob, height, 9, lean, rim);
  tongue(p, bob - 1, height - 2, 7, u => lean(u) + 0.5, middle);
  tongue(p, bob - 2, 18, 5, u => lean(u * 0.8), inner);
  tongue(p, bob - 3, 12, 3, u => lean(u * 0.55) + 0.5, heart);
  for (let i = 0; i < 2; i++) {
    const age = (t + i * 0.5) % 1;
    if (age < 0.12 || age > 0.82) continue;
    p.px((i ? 1 : -1) * (8 + age * 4), bob - 10 - 19 * age, age < 0.48 ? inner : middle);
  }
}

