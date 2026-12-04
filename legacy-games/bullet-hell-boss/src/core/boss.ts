import { C } from "./config";
export class Boss {
  hp: number = C.boss.hp;
  x = 970;
  y = 300;
  px = 970;
  py = 300;
  phase = 1;
  state:
    | "Idle"
    | "Telegraph"
    | "Attack"
    | "Recovery"
    | "PhaseTransition"
    | "Defeated" = "Idle";
  updatePosition(t: number, dt: number) {
    this.px = this.x;
    this.py = this.y;
    const speed =
      this.state === "Telegraph" || this.state === "Attack" ? 0.45 : 1;
    this.x += (895 + Math.sin(t * 0.48) * 160 - this.x) * dt * 1.5 * speed;
    this.y += (310 + Math.sin(t * 0.8) * 105 - this.y) * dt * 1.5 * speed;
  }
}
