import { it, expect } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import manifest from "../src/pixel/manifest.json";
// Pure file contracts: no DOM, Phaser or image decoder required.
it("baked PixelFX atlas dimensions, frame ranges, alpha and pivots match the loader contract", () => {
  for (const s of Object.values(manifest.sheets)) {
    const png = readFileSync(`public/assets/pixel/${s.file}`),
      json = JSON.parse(
        readFileSync(
          `public/assets/pixel/${s.file.replace(".png", ".json")}`,
          "utf8",
        ),
      );
    expect(png.readUInt32BE(16)).toBe(json.meta.size.w);
    expect(png.readUInt32BE(20)).toBe(json.meta.size.h);
    expect(png[25]).toBe(6);
    expect(json.frames).toHaveLength(s.frames);
    expect(s.pivot[0]).toBeGreaterThanOrEqual(0);
    expect(s.pivot[0]).toBeLessThan(s.width);
    expect(s.pivot[1]).toBeLessThan(s.height);
    expect(s.frames).toBeGreaterThan(1);
  }
});
it("active shipping assets contain the new pixel style and exclude discarded illustrations", () => {
  expect(readdirSync("public/assets")).toEqual(["pixel"]);
  expect(existsSync("public/assets/pixel/PIXELFX-LICENSE.txt")).toBe(true);
  expect(existsSync("src/p16")).toBe(false);
  expect(existsSync("src/polish/view.ts")).toBe(false);
  expect(readdirSync("public/assets/pixel/previews")).toHaveLength(18);
});
it("attack replacement preserves player movement, configuration, input and actor source", () => {
  const baseline = JSON.parse(
    readFileSync("tests/fixtures/player-baseline.json", "utf8").replace(
      /^\uFEFF/,
      "",
    ),
  );
  for (const e of baseline) {
    expect(
      createHash("sha256")
        .update(readFileSync(e.Path))
        .digest("hex")
        .toUpperCase(),
    ).toBe(e.Hash);
  }
});
