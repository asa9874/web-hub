import { it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { LaboratoryWorld } from "../src/lab/world";
import { C } from "../src/core/config";
import { patternLibrary } from "../src/library/registry";
import { dodgeInput } from "./dodge-helper";
import { emptyInput } from "../src/core/types";
it("all 18 patterns at four difficulties have ordinary-input survival witnesses from six resource/position cases without parry", () => {
  const records: any[] = [],
    replays: any[] = [];
  const starts = [
    { name: "center", state: { x: 640 } },
    { name: "left", state: { x: 35 } },
    { name: "right", state: { x: 1245 } },
    {
      name: "airborne",
      state: { x: 640, y: 460, vy: -70, jumps: 1, grounded: false },
    },
    {
      name: "air-dash-spent",
      state: {
        x: 640,
        y: 460,
        vy: 100,
        jumps: 2,
        airDashUsed: true,
        grounded: false,
      },
    },
    { name: "no-parry", state: { x: 244 } },
  ];
  for (const definition of patternLibrary)
    for (const difficulty of ["easy", "normal", "hard", "expert"] as const)
      for (const start of starts) {
        const w = new LaboratoryWorld({
          id: definition.id,
          mode: "challenge",
          repeat: false,
          seed: 9874,
          difficulty,
        });
        Object.assign(w.player, start.state);
        const actions: any[] = [];
        for (let tick = 0; tick < 3200 && w.status === "running";) {
          const input = dodgeInput(w);
          actions.push({ input });
          for (let k = 0; k < 12 && w.status === "running"; k++, tick++)
            w.update(C.step, {
              ...input,
              jump: k === 0 && input.jump,
              dash: k === 0 && input.dash,
            });
        }
        records.push({
          id: definition.id,
          difficulty,
          start: start.name,
          status: w.status,
          hp: w.player.hp,
          hits: w.stats.hits,
          dashes: w.stats.dashes,
          parries: w.parries,
          time: w.time,
          maxBullets: w.stats.maxBullets,
          maxHazards: w.stats.maxHazards,
        });
        if (start.name === "center" && difficulty === "normal")
          replays.push({
            id: definition.id,
            start: start.state,
            actions,
            status: w.status,
            hp: w.player.hp,
            time: w.time,
          });
      }
  writeFileSync(
    "artifacts/pattern-lab/fairness.json",
    JSON.stringify(
      {
        method:
          "reactive look-ahead of currently visible threats; ordinary move/jump/dash only; HP5; no immunity/parry; Easy/Normal/Hard/Expert, duration1, seed9874",
        records,
      },
      null,
      2,
    ),
  );
  writeFileSync(
    "artifacts/pattern-lab/survival-replays.json",
    JSON.stringify(replays, null, 2),
  );
  const failures = records.filter((r) => r.status !== "success");
  expect(failures).toEqual([]);
  expect(records.every((r) => r.parries === 0)).toBe(true);
}, 120000);
