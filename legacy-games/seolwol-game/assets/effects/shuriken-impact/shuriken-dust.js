// Uses PixelFX's Particles, adapted there from Sprite Fusion's pixel-art VFX.
import { Particles, P, Rng, fit } from "../../core/index.js";

export const meta = {
  name: "Shuriken Dust",
  desc: "A small burst of dust and grit from the floor.",
  tags: ["impact", "dust", "one-shot"],
  size: [36, 24],
  origin: [18, 19],
  duration: 0.3,
  loop: false,
  fps: 60,
  bg: "ground",
  options: { palette: ["#776970", "#ac9b91", "#cfbca9"], seed: 6 },
};

export function create(options) {
  const palette = fit(options.palette, 3);
  const rng = new Rng(options.seed);
  const particles = new Particles({ rng, ground: () => -1 });
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? -1 : 1;
    particles.spawn(P.DUST, side * rng.range(0, 2), -2.5, side * rng.range(18, 41),
      rng.range(-22, -10), rng.range(0.16, 0.26), palette[i % 2 + 1], rng.range(1.8, 3.1));
  }
  for (let i = 0; i < 5; i++) {
    const vx = (i - 2) * 33 + rng.range(-6, 6);
    particles.spawn(P.GRIT, rng.range(-2, 2), -2, vx,
      rng.range(-105, -63), rng.range(0.13, 0.23), palette[i % 3], i === 0 ? 2 : 1);
  }
  return {
    update(dt) { particles.update(dt); },
    draw(painter) { particles.draw(painter); },
  };
}
