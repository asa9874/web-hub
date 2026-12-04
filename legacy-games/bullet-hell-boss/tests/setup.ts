import { mkdirSync } from "node:fs";

// Test outputs are intentionally untracked; a fresh checkout must create them.
export default function setup() {
  for (const directory of [
    "artifacts",
    "artifacts/pattern-lab",
    "artifacts/pixel-rebuild",
    "artifacts/spell-rebuild",
  ])
    mkdirSync(directory, { recursive: true });
}
