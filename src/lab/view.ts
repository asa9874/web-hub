import Phaser from "phaser";
import { BattleRenderer } from "../render";
import { PolishModel } from "../polish/model";
import type { LaboratoryWorld } from "./world";
export class LaboratoryView {
  readonly battle: BattleRenderer;
  private trail: Phaser.GameObjects.Graphics;
  private world: LaboratoryWorld;
  private points = new Float32Array(240);
  private cursor = 0;
  private traceCount = 0;
  constructor(
    scene: Phaser.Scene,
    polish: PolishModel,
    world: LaboratoryWorld,
  ) {
    this.world = world;
    this.battle = new BattleRenderer(scene, polish);
    this.trail = scene.add.graphics().setDepth(5);
  }
  observe(w: LaboratoryWorld, _now: number) {
    this.battle.observe(w);
  }
  reset() {
    this.traceCount = this.cursor = 0;
    this.trail.clear();
    this.battle.reset();
  }
  draw(w: LaboratoryWorld, debug: boolean, trace: boolean, record = true) {
    this.world = w;
    this.battle.draw(w, debug);
    this.trail.clear();
    if (trace && record && w.mode === "playing") {
      this.points[this.cursor * 2] = w.player.x;
      this.points[this.cursor * 2 + 1] = w.player.y;
      this.cursor = (this.cursor + 1) % 120;
      this.traceCount = Math.min(120, this.traceCount + 1);
    }
    if (trace) {
      this.trail.lineStyle(1, 0x7ed5b2, 0.35);
      this.trail.beginPath();
      for (let i = 0; i < this.traceCount; i++) {
        const j = (this.cursor - this.traceCount + i + 120) % 120,
          x = Math.round(this.points[j * 2] / 2) * 2,
          y = Math.round(this.points[j * 2 + 1] / 2) * 2;
        i ? this.trail.lineTo(x, y) : this.trail.moveTo(x, y);
      }
      this.trail.strokePath();
    }
  }
  snapshot() {
    return {
      ...this.battle.snapshot(),
      hazardsDrawn: this.world.director.hazardPool.count,
      tracePoints: this.traceCount,
    };
  }
  destroy() {
    this.battle.destroy();
    this.trail.destroy();
  }
}
