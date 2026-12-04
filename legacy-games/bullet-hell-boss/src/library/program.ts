import { getPattern } from "./registry";
import { PatternInstance, type PatternHost } from "./runtime";
import type { Difficulty } from "./types";
export interface ProgramStep {
  ids: string[];
  phase?: number;
  difficulty?: Difficulty;
  durationScale?: number;
}
/** Boss AI adapter: call update with the owning boss's life/phase, no scene dependency. */
export class PatternProgram {
  instances: PatternInstance[] = [];
  index = -1;
  finished = false;
  constructor(
    readonly host: PatternHost,
    readonly steps: ProgramStep[],
    readonly seed = 9874,
  ) {}
  update(dt: number, boss: { hp: number; phase: number }) {
    if (this.finished) return;
    if (boss.hp <= 0) {
      this.stop();
      return;
    }
    const currentPhase = this.steps[this.index]?.phase;
    if (currentPhase !== undefined && currentPhase !== boss.phase)
      for (const instance of this.instances) instance.stop();
    if (
      !this.instances.length ||
      this.instances.every(
        (p) => p.stage === "Finished" || p.stage === "Stopped",
      )
    ) {
      let next = this.index + 1;
      while (
        this.steps[next]?.phase !== undefined &&
        this.steps[next].phase! < boss.phase
      )
        next++;
      if (next >= this.steps.length) {
        this.finished = true;
        return;
      }
      const step = this.steps[next];
      if (step.phase !== undefined && step.phase !== boss.phase) {
        this.instances = [];
        return;
      }
      this.index = next;
      this.instances = step.ids.map(
        (id, i) =>
          new PatternInstance(
            getPattern(id),
            this.host.bullets.allocateOwner(),
            this.host,
            {
              difficulty: step.difficulty,
              durationScale: step.durationScale,
              seed: this.seed + this.index * 71 + i,
              density: step.ids.length > 1 ? 1.65 : 1,
            },
          ),
      );
    }
    for (const p of this.instances) p.update(dt);
  }
  stop() {
    for (const p of this.instances) p.stop();
    this.finished = true;
  }
}
