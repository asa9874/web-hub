import type { DialogueLine } from './dialogue.ts';
import type { CameraShot } from './cameraFraming.ts';
import type { Surface } from './world.ts';

export const BOSS_ARENA_WIDTH = 1280;
export const BOSS_ARENA_SPAWN = { x: 518, y: 304 };
export const BOSS_PLATFORMS: readonly Surface[] = [
  { x: 146, y: 244, width: 142, depth: 9, kind: 'platform', material: 'wood' },
  { x: 426, y: 246, width: 174, depth: 9, kind: 'platform', material: 'wood' },
  { x: 717, y: 244, width: 142, depth: 9, kind: 'platform', material: 'wood' },
  { x: 1014, y: 246, width: 140, depth: 9, kind: 'platform', material: 'wood' },
  { x: 244, y: 183, width: 112, depth: 9, kind: 'platform', material: 'wood' },
  { x: 493, y: 184, width: 123, depth: 9, kind: 'platform', material: 'wood' },
  { x: 824, y: 180, width: 118, depth: 9, kind: 'platform', material: 'wood' },
  { x: 1090, y: 182, width: 112, depth: 9, kind: 'platform', material: 'wood' },
];
export const BOSS_WIDE_SHOT: CameraShot = { zoom: 0.5, focus: { x: BOSS_ARENA_WIDTH / 2, y: 84 } };

export const TEST_BOSS = {
  name: '코하쿠', texture: 'fox-miko-idle-animation-v1', x: 758, y: 304, health: 100,
  roam: { homeX: 758, minX: 686, maxX: 830, speed: 25, idleMin: 1.6, idleMax: 3.4, seed: 0xf0c5 },
  trigger: { x: 638, y: 304, width: 42 },
  dialogue: [
    { speaker: 'boss', expression: 'default', text: '달빛 아래 여기까지 온 검객이군.' },
    { speaker: 'seolwol', expression: 'default', text: '이 마당의 주인인가.' },
    { speaker: 'boss', expression: 'default', text: '칼을 들어라. 이야기는 그다음이다.' },
  ] satisfies readonly DialogueLine[],
};

export type BossStart = 'dialogue' | 'trigger';
const FILL_SECONDS = 1.2;
const TRAIL_HOLD = 0.14;
const TRAIL_DRAIN = 0.40;

export class BossEncounter {
  private age: number | null = null;
  private damageTrail?: { from: number; age: number };
  readonly start: BossStart;
  private readonly reducedMotion: boolean;

  constructor(start: BossStart, reducedMotion: boolean) {
    this.start = start;
    this.reducedMotion = reducedMotion;
  }

  get awaitsDialogue(): boolean { return this.start === 'dialogue' && this.age === null; }
  get fill(): number | null {
    if (this.age === null) return null;
    return 1 - (1 - Math.min(1, this.age / FILL_SECONDS)) ** 2;
  }

  completeDialogue(): void {
    if (this.awaitsDialogue) this.begin();
  }

  recordDamage(previousHealth: number): void {
    if (!this.reducedMotion) this.damageTrail = { from: this.trailHealth(previousHealth), age: 0 };
  }

  trailHealth(current: number): number {
    if (!this.damageTrail) return current;
    const { from, age } = this.damageTrail;
    const progress = Math.max(0, (age - TRAIL_HOLD) / TRAIL_DRAIN);
    return current + (from - current) * (1 - progress) ** 2;
  }

  step(dt: number, feet: { x: number; y: number; grounded: boolean }): void {
    if (this.age !== null) {
      this.age = Math.min(FILL_SECONDS, this.age + dt);
      if (this.damageTrail) {
        this.damageTrail.age += dt;
        if (this.damageTrail.age >= TRAIL_HOLD + TRAIL_DRAIN) this.damageTrail = undefined;
      }
      return;
    }
    const trigger = TEST_BOSS.trigger;
    if (this.start === 'trigger' && feet.grounded && feet.y === trigger.y
      && Math.abs(feet.x - trigger.x) <= trigger.width / 2) this.begin();
  }

  reset(): void { this.age = null; this.damageTrail = undefined; }

  private begin(): void { this.age = this.reducedMotion ? FILL_SECONDS : 0; }
}
