export interface BlossomPoint { x: number; y: number }
export interface FallingPetal {
  id: number; generation: number; x: number; y: number; vx: number; vy: number;
  age: number; angle: number; spin: number; phase: number; flutter: number; fallSpeed: number; size: number;
}

const STEP = 1 / 120;

/** Independent petals steer toward changing gusts instead of following repeated diagonal paths. */
export class SakuraMotion {
  time = 0;
  readonly petals: FallingPetal[] = [];
  readonly x: number;
  readonly groundY: number;
  private readonly blossoms: readonly BlossomPoint[];
  private accumulator = 0;
  private seed = 48127;

  constructor(x: number, groundY: number, blossoms: readonly BlossomPoint[], count = 42) {
    this.x = x; this.groundY = groundY; this.blossoms = blossoms;
    if (!blossoms.length) throw new Error('Sakura petals need blossom emission points');
    for (let id = 0; id < count; id++) {
      const petal: FallingPetal = { id, generation: -1, x: 0, y: 0, vx: 0, vy: 0, age: 0,
        angle: 0, spin: 0, phase: 0, flutter: 0, fallSpeed: 0, size: 0 };
      this.spawn(petal, true); this.petals.push(petal);
    }
  }

  private random(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  private spawn(p: FallingPetal, scattered = false): void {
    const point = this.blossoms[Math.floor(this.random() * this.blossoms.length)];
    p.generation++;
    p.x = point.x;
    p.y = scattered ? point.y + this.random() * (this.groundY - 8 - point.y) : point.y;
    p.vx = (this.random() - .5) * 12; p.vy = 8 + this.random() * 10;
    p.age = scattered ? 1 + this.random() * 8 : 0;
    p.phase = this.random() * Math.PI * 2; p.flutter = .9 + this.random() * 1.3;
    p.fallSpeed = 8 + this.random() * 10;
    p.angle = this.random() * Math.PI * 2; p.spin = (this.random() - .5) * 3.4;
    p.size = 1.2 + this.random() * .7;
  }

  step(delta: number): void {
    this.accumulator += Math.max(0, Math.min(.1, delta));
    while (this.accumulator + 1e-10 >= STEP) {
      this.accumulator = Math.max(0, this.accumulator - STEP);
      this.time += STEP;
      const wind = Math.sin(this.time * .43) * 9 + Math.sin(this.time * .83 + 1.2) * 5;
      for (const p of this.petals) {
        p.age += STEP;
        const flutter = Math.sin(p.age * p.flutter + p.phase);
        const targetX = wind + flutter * 15 + Math.sin(this.time * 1.51 + p.phase * 2) * 7;
        const targetY = p.fallSpeed + Math.sin(p.age * p.flutter * 1.27 + p.phase) * 15;
        p.vx += (targetX - p.vx) * (1 - Math.exp(-STEP * 2.1));
        p.vy += (targetY - p.vy) * (1 - Math.exp(-STEP * 2.7));
        p.x += p.vx * STEP; p.y += p.vy * STEP;
        p.angle += (p.spin + flutter * 1.1) * STEP;
        if (p.y >= this.groundY - 1 || p.age > 55 || Math.abs(p.x - this.x) > 330) this.spawn(p);
      }
    }
  }
}
