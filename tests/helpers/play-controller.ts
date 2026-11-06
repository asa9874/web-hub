import { World } from "../../src/core/world";
import type { Input } from "../../src/core/types";
import { dodgeInput } from "../dodge-helper";
/** Same visible-threat, ordinary-input controller for both hosts. No immunity or mutation. */
export function chooseInput(w: World): Input {
  return { ...dodgeInput(w), shoot: true };
}
