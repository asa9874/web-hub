import { fit, TAU } from "../../core/index.js";

export const meta = {
  name: "Kohaku fox spirit run",
  desc: "A little spectral fox bounds forward, trailing a curling blue-violet tail.",
  tags: ["fox", "spirit", "run", "loop"],
  size: [80, 48],
  origin: [40, 40],
  duration: 0.5,
  fps: 16,
  loop: true,
  options: { palette: ["#282746", "#555084", "#827bc0", "#b7c6f4", "#eef3ff"] },
};

// Feet are relative to the body anchor; zero is the contact line.
const stride = [
  { bob: -3, front: [17,-3], farFront: [11,-4], rear: [-22,-2], farRear: [-15,-5] },
  { bob: -1, front: [14,0], farFront: [18,-2], rear: [-18,-5], farRear: [-13,-7] },
  { bob:  0, front: [7,0], farFront: [11,0], rear: [-9,-6], farRear: [-5,-5] },
  { bob: -1, front: [1,-4], farFront: [5,-3], rear: [0,-3], farRear: [-5,0] },
  { bob: -2, front: [7,-7], farFront: [3,-5], rear: [-10,0], farRear: [-15,0] },
  { bob: -4, front: [12,-7], farFront: [7,-8], rear: [-17,0], farRear: [-20,-3] },
  { bob: -5, front: [18,-7], farFront: [12,-8], rear: [-22,-4], farRear: [-18,-5] },
  { bob: -4, front: [19,-5], farFront: [13,-6], rear: [-24,-3], farRear: [-18,-5] },
];

export function draw(p, t, options) {
  const [ink, shadow, spirit, ice, light] = fit(options.palette, 5);
  const phase = t / meta.duration * TAU;
  const pose = stride[Math.min(stride.length - 1, Math.floor(t * meta.fps))];
  const b = pose.bob;
  const tail = Math.round(Math.sin(phase - 0.9) * 4);
  const shape = (points, color) => p.poly(points.map(([x, y]) => [x, y + b]), color);
  const leg = (hip, foot, front, far) => {
    const [x, y] = foot;
    const kneeX = Math.round((hip + x) / 2 + (front ? -3 : 3));
    const kneeY = Math.round((-14 + b + y) / 2);
    p.beam(hip, -14 + b, kneeX, kneeY, front ? 5 : 7, ink);
    p.beam(kneeX, kneeY, x, y - 2, 3, ink);
    p.beam(hip, -14 + b, kneeX, kneeY, front ? 3 : 4, far ? shadow : ice);
    p.beam(kneeX, kneeY, x, y - 2, 2, far ? spirit : ice);
    p.rect(x - 1, y - 2, 4, 2, far ? spirit : ice);
  };

  // Broad brush tail, ending in a thin spectral tip.
  shape([[-8,-14],[-15,-9],[-26,-10],[-34,-15+tail],[-38,-24+tail],[-32,-21+tail],[-25,-24],[-18,-24],[-12,-20]], ink);
  shape([[-11,-15],[-16,-11],[-25,-12],[-32,-16+tail],[-36,-23+tail],[-30,-19+tail],[-24,-22],[-18,-22],[-12,-19]], spirit);
  shape([[-35,-22+tail],[-29,-19+tail],[-24,-21],[-25,-17],[-22,-14],[-28,-14],[-32,-17+tail]], light);

  leg(-10, pose.farRear, false, true);
  leg(8, pose.farFront, true, true);
  shape([[-16,-17],[-13,-22],[-5,-24],[5,-23],[12,-21],[15,-17],[11,-12],[4,-10],[-5,-11],[-12,-12],[-16,-14]], ink);
  shape([[-14,-17],[-11,-21],[-5,-22],[5,-21],[12,-19],[13,-16],[9,-13],[4,-12],[-5,-13],[-12,-14]], spirit);
  shape([[-10,-19],[-2,-20],[7,-18],[10,-16],[5,-15],[-4,-16],[-11,-16]], ice);
  leg(-10, pose.rear, false, false);
  leg(8, pose.front, true, false);

  // Small head, pointed ears and a longer triangular muzzle.
  shape([[5,-24],[6,-31],[6,-35],[12,-31],[16,-36],[18,-34],[19,-28],[21,-25],[25,-22],[27,-22],[27,-19],[22,-17],[18,-16],[12,-13],[8,-15],[5,-19]], ink);
  shape([[7,-24],[8,-32],[13,-28],[16,-34],[17,-32],[18,-27],[20,-24],[25,-21],[26,-20],[22,-18],[17,-18],[12,-15],[8,-17],[7,-20]], ice);
  shape([[9,-30],[12,-27],[9,-26]], spirit);
  shape([[15,-30],[16,-32],[17,-28],[14,-28]], spirit);
  shape([[9,-23],[13,-24],[18,-23],[24,-20],[21,-18],[16,-19],[12,-17],[9,-18]], light);
  p.rect(17, -24 + b, 3, 2, ink);
  p.px(18, -24 + b, light);
  p.px(26, -21 + b, shadow);

  for (let i = 0; i < 3; i++) {
    const age = (t / meta.duration + i / 3) % 1;
    if (age > 0.78) continue;
    p.px(-21 - age * 16, -13 - i * 4 - age * 5, age < 0.35 ? ice : shadow);
  }
}
