import { C } from "./config";
export class Arena {
  readonly floor = 638;
  readonly left = 34;
  readonly right = C.width - 34;
  resolve(p: { x: number; y: number; vx: number; vy: number }) {
    p.x = Math.max(this.left, Math.min(this.right, p.x));
    if (p.y < 120) {
      p.y = 120;
      p.vy = Math.max(0, p.vy);
    }
    if (p.y >= this.floor - C.player.halfHeight) {
      p.y = this.floor - C.player.halfHeight;
      p.vy = 0;
      return true;
    }
    return false;
  }
}
