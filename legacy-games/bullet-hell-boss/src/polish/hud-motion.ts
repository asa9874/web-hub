/** Presentation-only trailing HP. All labels/ARIA continue to use real HP. */
export class HudMotion {
  lagHp = 1000;
  private previous = 1000;
  private holdUntil = 0;
  private lastTime = 0;
  reset(hp: number, time: number) {
    this.lagHp = this.previous = hp;
    this.holdUntil = 0;
    this.lastTime = time;
  }
  update(hp: number, time: number) {
    const dt = Math.max(0, Math.min(0.1, time - this.lastTime));
    if (hp > this.previous) this.lagHp = hp;
    if (
      hp < this.previous &&
      (this.lagHp - this.previous < 1 || this.previous - hp >= 30)
    )
      this.holdUntil = time + 0.23;
    this.lagHp = Math.min(this.lagHp, hp + 100);
    if (time > this.holdUntil)
      this.lagHp = Math.max(
        hp,
        this.lagHp - Math.max(90, (this.lagHp - hp) * 6) * dt,
      );
    this.previous = hp;
    this.lastTime = time;
    return this.lagHp;
  }
}
