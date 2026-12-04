import Phaser from "phaser";
import manifest from "./pixel/manifest.json";
import spells from "./spells/manifest.json";
const base = `${import.meta.env.BASE_URL}assets/pixel/`;
export const assetManifest = {
  player: { url: base + "player.png", frameWidth: 64, frameHeight: 64 },
  boss: { url: base + "boss.png", frameWidth: 80, frameHeight: 80 },
  magic: { url: base + "bullets.png", frameWidth: 24, frameHeight: 24 },
  arena: { url: base + "arena.png" },
} as const;
export function preloadArt(scene: Phaser.Scene, errors: string[]) {
  scene.load.on("loaderror", (file: Phaser.Loader.File) =>
    errors.push(file.key),
  );
  for (const key of ["player", "boss", "magic"] as const)
    if (!scene.textures.exists(key))
      scene.load.spritesheet(key, assetManifest[key].url, assetManifest[key]);
  if (!scene.textures.exists("arena"))
    scene.load.image("arena", assetManifest.arena.url);
  for (const spec of [
    ...Object.values(manifest.sheets),
    ...Object.values(spells.sheets),
  ])
    if (!scene.textures.exists(spec.key))
      scene.load.spritesheet(spec.key, base + spec.file, {
        frameWidth: spec.width,
        frameHeight: spec.height,
        endFrame: spec.frames - 1,
      });
}
export const playerAnimations = {
  idle: { frames: [0, 0, 0, 0, 0, 1, 2, 2, 2, 2, 2, 3], fps: 8, loop: true },
  run: { frames: [4, 5, 6, 7], fps: 12, loop: true },
  jump: { frames: [8, 9], fps: 8, loop: false },
  double: { frames: [10, 11], fps: 10, loop: false },
  fall: { frames: [12, 13], fps: 6, loop: true },
  dash: { frames: [14, 15], fps: 12, loop: false },
  shoot: { frames: [16, 17, 18, 19], fps: 12, loop: true },
  hurt: { frames: [20, 21], fps: 12, loop: false },
  defeat: { frames: [22, 23], fps: 5, loop: false },
} as const;
export const bossAnimations = {
  idle: { frames: [0, 0, 0, 0, 0, 1, 2, 2, 2, 2, 2, 3], fps: 8, loop: true },
  hover: { frames: [4, 5, 6, 7], fps: 6, loop: true },
  prepare: { frames: [8, 9], fps: 6, loop: true },
  release: { frames: [10, 11], fps: 12, loop: false },
  special: { frames: [12, 13], fps: 6, loop: true },
  parryRelease: { frames: [14, 15], fps: 12, loop: false },
  hurt: { frames: [16, 17], fps: 12, loop: false },
  phase: { frames: [18, 19], fps: 7, loop: true },
  defeat: { frames: [20, 21, 22, 23], fps: 6, loop: false },
} as const;

export function registerAnimations(scene: Phaser.Scene) {
  for (const [texture, definitions] of [
    ["player", playerAnimations],
    ["boss", bossAnimations],
  ] as const)
    for (const [state, config] of Object.entries(definitions)) {
      const key = `${texture}-${state}`;
      if (!scene.anims.exists(key))
        scene.anims.create({
          key,
          frames: config.frames.map((frame: number) => ({
            key: texture,
            frame,
          })),
          frameRate: config.fps,
          repeat: config.loop ? -1 : 0,
        });
    }
}
