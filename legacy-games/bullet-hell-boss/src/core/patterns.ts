import type { World } from "./world";
import { Rng } from "./math";
import { patternLibrary, getPattern } from "../library/registry";
import { PatternInstance } from "../library/runtime";
import { HazardPool } from "../library/hazards";
export interface Pattern {
  id: string;
  name: string;
  hint: string;
  color: number;
  telegraph: number;
  duration: number;
  recovery: number;
}
export const patterns: Pattern[] = patternLibrary.map((d) => ({
  id: d.id,
  name: d.name,
  hint: d.hint,
  color: d.color,
  telegraph: d.telegraph,
  duration: d.active,
  recovery: d.recovery,
}));
/** Battle and laboratory now run the same authored spells, never the retired five emitters. */
export class Director {
  index = -1;
  current = patterns[0];
  age = 0;
  volley = 0;
  releasedAt = -10;
  readonly hazardPool = new HazardPool();
  runner: PatternInstance | null = null;
  readonly rng: Rng;
  constructor(
    public locked: string | null = null,
    seed = 9874,
  ) {
    this.rng = new Rng(seed);
  }
  clear(w: World) {
    this.runner?.stop();
    this.runner = null;
    this.hazardPool.clear();
    w.bullets.clear(true);
  }
  update(dt: number, w: World) {
    this.age += dt;
    if (w.boss.state === "PhaseTransition") return;
    this.hazardPool.update(dt);
    if (!this.runner) {
      if (this.age >= 1.1) this.start(w);
      return;
    }
    this.runner.update(dt);
    this.age = this.runner.stageAge;
    w.boss.state =
      this.runner.stage === "Telegraph"
        ? "Telegraph"
        : this.runner.stage === "Active"
          ? "Attack"
          : "Recovery";
    if (this.runner.stage === "Finished") this.start(w);
  }
  start(w: World) {
    this.clear(w);
    this.index = (this.index + 1) % patterns.length;
    const definition = getPattern(
      this.locked ??
        (w.boss.phase === 2
          ? ["P07", "P16", "P14", "P09", "P17", "P18"][this.index % 6]
          : ["P01", "P03", "P06", "P16", "P07", "P09", "P04", "P14"][
              this.index % 8
            ]),
    );
    const p = patterns.find((p) => p.id === definition.id)!;
    this.current = p;
    this.age = 0;
    this.volley = 0;
    this.runner = new PatternInstance(
      definition,
      w.bullets.allocateOwner(),
      {
        source: w.boss,
        target: w.player,
        bounds: {
          left: w.arena.left,
          right: w.arena.right,
          top: 140,
          floor: w.arena.floor,
        },
        bullets: w.bullets,
        hazards: this.hazardPool,
        release: () => {
          this.volley++;
          this.releasedAt = w.time;
        },
      },
      {
        seed: this.rng.seed,
        difficulty: w.boss.phase === 2 ? "hard" : "normal",
      },
    );
    this.rng.next();
    w.boss.state = "Telegraph";
  }
}
