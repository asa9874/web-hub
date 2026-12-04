import { fit, TAU } from "../../core/index.js";

export const meta = {
  name: "Kohaku blue fox fire bolt",
  desc: "A bright blue fox fire flying straight right with a torn horizontal tail.",
  tags: ["fire", "projectile", "loop"],
  size: [64, 24],
  origin: [47, 12],
  duration: 0.5,
  fps: 20,
  loop: true,
  options: { palette: ["#243a78", "#306ce2", "#63bcff", "#b9e9ff", "#f2fcff"] },
};

export function draw(p, t, options) {
  const [rim, blue, sky, pale, white] = fit(options.palette, 5);
  const phase = t / meta.duration * TAU;
  const flick = Math.round(Math.sin(phase) * 3);
  const fork = Math.round(Math.sin(phase * 2 + 1) * 2);
  p.poly([[-42-flick,-4],[-25,-5],[-32,-9+fork],[-15,-6],[-6,-9],[3,-10],
    [9,-7],[13,-3],[13,2],[10,6],[5,9],[-5,9],[-13,6],[-32-fork,8],[-24,3],[-41+flick,3],[-30,0]], rim);
  p.poly([[-35-flick,-3],[-20,-4],[-25,-7+fork],[-12,-5],[-4,-7],[3,-8],
    [9,-5],[11,-1],[10,3],[5,7],[-4,7],[-14,4],[-28-fork,6],[-21,1],[-33+flick,1],[-22,-1]], blue);
  p.poly([[-25-flick,-2],[-14,-2],[-7,-5],[1,-6],[7,-5],[10,-2],[9,2],[5,5],
    [-2,5],[-11,2],[-22-fork,3],[-15,0]], sky);
  p.poly([[-16-flick,-1],[-6,-2],[-2,-4],[4,-4],[8,-2],[8,1],[4,3],[-4,2]], pale);
  p.poly([[-5,-1],[0,-3],[5,-2],[7,-1],[5,1],[0,1]], white);
  for (let i = 0; i < 4; i++) {
    const age = (t / meta.duration + i * 0.25) % 1;
    if (age > 0.8) continue;
    const x = -17 - age * 29;
    const y = (i % 2 ? 1 : -1) * (4 + age * 6);
    p.rect(Math.round(x), Math.round(y), age < 0.38 ? 3 : 1, 1, age < 0.38 ? sky : blue);
  }
}
