import { fit, TAU } from "../../core/index.js";

export const meta = {
  name: "Kohaku soul flame burst",
  desc: "A white flash blooms into a circular crown of blue spirit flames and burning fragments.",
  tags: ["fire", "magic", "explosion"],
  size: [120, 120],
  origin: [60, 60],
  duration: 0.5,
  fps: 30,
  options: { palette: ["#233475", "#385bbf", "#598cf9", "#8fd8ff", "#e7faff", "#fbffff"] },
};

export function draw(p, t, options) {
  const c = fit(options.palette, 6);
  const u = t / meta.duration;
  if (u > 0.91) return;
  const expand = 1 - (1 - Math.min(1, u / 0.66)) ** 3;
  const radius = 9 + 33 * expand;
  const fade = 1 - Math.max(0, (u - 0.32) / 0.6);
  const color = Math.min(4, Math.floor(fade * 4));
  if (u < 0.27) {
    const flash = 1 - u / 0.27;
    p.disc(0, 0, 8 + 24 * expand, c[2], flash * 0.3);
    p.disc(0, 0, 5 + 14 * expand, c[5], flash * 0.9);
    p.beam(-18 * flash, 0, 18 * flash, 0, 3, c[5], flash);
    p.beam(0, -18 * flash, 0, 18 * flash, 3, c[5], flash);
  }

  const count = 14;
  for (let i = 0; i < count; i++) {
    const a = i * TAU / count;
    const wave = Math.sin(a * 3 + u * 12);
    const length = (10 + (i % 3) * 3 + wave * 3) * fade;
    const tip = Math.min(56, radius + length);
    const base = radius - 7 * fade;
    const pt = (r, k) => [Math.round(Math.cos(a + k) * r), Math.round(Math.sin(a + k) * r)];
    if (u < 0.59 + (i % 4) * 0.065) {
      p.poly([pt(base, -0.23), pt(radius + 4, -0.18), pt(radius + length * 0.58, 0.04 + 0.11 * wave), pt(tip, 0.24 + 0.12 * wave),
        pt(radius + 3, 0.19), pt(base, 0.23)], c[Math.max(0, color - 2)]);
      p.poly([pt(base + 2, -0.14), pt(radius + 2, -0.12), pt(radius + length * 0.55, 0.06 + 0.1 * wave), pt(tip - 2, 0.21 + 0.1 * wave),
        pt(radius + 1, 0.11), pt(base + 2, 0.14)], c[color]);
      if (u < 0.45) p.beam(...pt(radius - 3, -0.13), ...pt(radius + 1, 0.11), 2, c[5], fade);
    }
    if (u > 0.08 && u < 0.75 + (i % 3) * 0.05) {
      const spark = pt(14 + 41 * Math.min(1, u * 1.3) + (i % 3), 0.13);
      const tail = pt(10 + 39 * Math.min(1, u * 1.3) + (i % 3), 0.13);
      p.beam(...tail, ...spark, i % 2 ? 2 : 1, c[Math.min(5, color + 1)], fade);
    }
  }
}
