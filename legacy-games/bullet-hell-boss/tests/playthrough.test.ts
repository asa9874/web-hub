import { it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { World } from "../src/core/world";
import { C } from "../src/core/config";
import { emptyInput } from "../src/core/types";
import { chooseInput } from "./helpers/play-controller";

it("normal full battle can be cleared using ordinary inputs without debug immunity or parry", () => {
  const w = new World({ seed: 9874 });
  let input = emptyInput();
  const damage: { time: number; hp: number; pattern: string }[] = [];
  const replay: { frame: number; input: ReturnType<typeof emptyInput> }[] = [];
  for (let frame = 0; frame < 120 * 100 && w.mode === "playing"; frame++) {
    if (frame % 8 === 0) {
      input = chooseInput(w);
      replay.push({ frame, input: { ...input } });
    } else input = { ...input, jump: false, dash: false, parry: false };
    const hp = w.player.hp;
    w.update(C.step, input);
    if (w.player.hp !== hp)
      damage.push({
        time: w.time,
        hp: w.player.hp,
        pattern: w.director.current.id,
      });
  }
  const result = { ...w.snapshot(), damage };
  console.log("normal playthrough", JSON.stringify(result));
  expect(w.god).toBe(false);
  expect(w.benchmark).toBe(false);
  expect(w.parries).toBe(0);
  expect(w.boss.phase).toBe(2);
  expect(w.player.hp).toBeGreaterThan(0);
  expect(w.mode).toBe("victory");
  writeFileSync(
    "artifacts/normal-playthrough.json",
    JSON.stringify({ result, replay }, null, 2),
  );
}, 15000);
