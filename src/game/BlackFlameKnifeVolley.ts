import Phaser from 'phaser';
import { BLACK_KNIFE, BlackFlameKnife } from './BlackFlameKnife';
import type { KnifeCue } from './BlackFlameKnife';

type Point = { x: number; y: number };
type Owner = Point & { scale: number; direction: number };
type Bounds = { left: number; right: number; top: number; bottom: number };
type Impact = BlackFlameKnife['impact'];

/** Five re-aimed throws, retaining every earlier projectile and its explosion. */
export class BlackFlameKnifeVolley {
  private readonly shots: BlackFlameKnife[];
  private readonly cues: { cue: KnifeCue; impact?: Impact }[] = [];
  private launched = 0;
  private nextAt = Infinity;
  private ink = false;
  private lastImpact?: Impact;

  constructor(scene: Phaser.Scene, width: number, floor: number,
    platforms: readonly Phaser.GameObjects.Zone[], reducedMotion: boolean) {
    this.shots = Array.from({ length: BLACK_KNIFE.count }, () =>
      new BlackFlameKnife(scene, width, floor, platforms, reducedMotion));
  }
  private get current() { return this.shots[Math.max(0, this.launched - 1)]; }
  get attacking() {
    return this.launched > 0 && (this.launched < BLACK_KNIFE.count || this.shots.some(shot => shot.attacking) || this.cues.length > 0);
  }
  get direction() { return this.current.direction; }
  get impact() { return this.lastImpact; }
  start(now: number, owner: Owner, player: Point, ink: boolean) {
    this.clear(); this.ink = ink; this.launched = 1;
    this.current.start(now, owner, player, ink);
  }
  update(now: number, owner: Owner, player: Point, body?: Bounds): KnifeCue | undefined {
    for (const shot of this.shots) {
      if (!shot.attacking) continue;
      const cue = shot.update(now, owner, player, body);
      if (cue) this.cues.push({ cue, impact: shot.impact });
    }
    if (this.launched < BLACK_KNIFE.count && this.current.released && this.nextAt === Infinity)
      this.nextAt = now + BLACK_KNIFE.comboGap / (this.ink ? 1.25 : 1);
    if (now >= this.nextAt) {
      this.launched++; this.nextAt = Infinity;
      this.current.start(now, owner, player, this.ink);
      this.cues.push({ cue: 'knifeWind' });
    }
    const event = this.cues.shift();
    if (event?.cue === 'knifeImpact') this.lastImpact = event.impact;
    return event?.cue;
  }
  hits(now: number, body: Bounds) {
    for (const shot of this.shots) {
      if (shot.hits(now, body)) { this.lastImpact = shot.impact; return true; }
    }
    return false;
  }
  pose(now: number) { return this.current.pose(now); }
  clear() {
    this.launched = 0; this.nextAt = Infinity; this.cues.length = 0; this.lastImpact = undefined;
    this.shots.forEach(shot => shot.clear());
  }
  draw(now: number, owner: Owner, playing: boolean) {
    if (!playing) this.clear();
    this.shots.forEach(shot => shot.draw(now, owner, playing));
  }
}
