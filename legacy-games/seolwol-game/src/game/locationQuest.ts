export interface LocationTrigger {
  x: number;
  y: number;
  width: number;
}

const STAGES = ['available', 'active', 'ready', 'completed'] as const;
export type QuestStage = typeof STAGES[number];

export class LocationQuest {
  private index = 0;
  private readonly triggers: readonly [LocationTrigger, LocationTrigger, LocationTrigger];

  constructor(triggers: readonly [LocationTrigger, LocationTrigger, LocationTrigger]) {
    this.triggers = triggers;
  }

  get stage(): QuestStage { return STAGES[this.index]; }
  get nextTrigger(): number { return this.index; }

  step(feet: { x: number; y: number; grounded: boolean }): boolean {
    const trigger = this.triggers[this.index];
    if (!trigger || !feet.grounded || feet.y !== trigger.y || Math.abs(feet.x - trigger.x) > trigger.width / 2) return false;
    this.index++;
    return true;
  }

  reset(): void { this.index = 0; }
}
