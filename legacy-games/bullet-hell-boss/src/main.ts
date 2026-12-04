import Phaser from "phaser";
import { BattleScene } from "./scene";
import { MenuScene } from "./menu";
import { LaboratoryScene } from "./lab/scene";
import { C } from "./core/config";
import "./style.css";

import "./pixel/style.css";
new Phaser.Game({
  type:
    new URLSearchParams(location.search).get("renderer") === "canvas"
      ? Phaser.CANVAS
      : Phaser.AUTO,
  parent: "game",
  width: C.width,
  height: C.height,
  backgroundColor: "#202039",
  scene: [MenuScene, BattleScene, LaboratoryScene],
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: false, pixelArt: true, roundPixels: false },
  fps: { target: 60 },
});
