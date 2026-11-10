export type DialogueSpeaker = 'child' | 'seolwol' | 'boss';
export type DialogueExpression = 'default' | 'happy';
export type DialogueMode = 'bottom' | 'floating';
export interface DialogueLine { speaker: DialogueSpeaker; expression: DialogueExpression; text: string }
export interface DialogueAnchor { x: number; top: number }
export interface DialogueContext {
  canStart: boolean;
  paused: boolean;
  player: DialogueAnchor;
  child: DialogueAnchor;
}

// Temporary conversation for comparing both layouts; the NPC's name is still undecided.
export const VILLAGE_GREETING: readonly DialogueLine[] = [
  { speaker: 'child', expression: 'default', text: '처음 보는 언니네.\n달맞이 마을에는 처음 왔어?' },
  { speaker: 'seolwol', expression: 'default', text: '……잠깐 들렀어.' },
  { speaker: 'child', expression: 'happy', text: '그럼 내가 안내해 줄게!\n다리 건너에 맛있는 꼬치도 있어!' },
  { speaker: 'seolwol', expression: 'default', text: '그래. 부탁할게.' },
  { speaker: 'child', expression: 'happy', text: '헤헤, 오늘은 내가 언니 길잡이야!' },
];

export const VILLAGE_SMALL_TALK: readonly DialogueLine[] = [
  { speaker: 'child', expression: 'default', text: '언니, 야시장 구경하러 왔어?' },
  { speaker: 'child', expression: 'happy', text: '헤헤, 꼬치는 다리 건너야!' },
];

export class DialogueSession {
  active = false;
  index = 0;
  private elapsed = 0;
  private readonly interval = .032;
  constructor(public lines: readonly DialogueLine[] = VILLAGE_GREETING) {}
  get line(): DialogueLine { return this.lines[this.index]; }
  get length(): number { return Array.from(this.line.text).length; }
  get revealed(): number { return Math.min(this.length, Math.floor(this.elapsed / this.interval)); }
  get complete(): boolean { return this.revealed === this.length; }
  get text(): string { return Array.from(this.line.text).slice(0, this.revealed).join(''); }
  start(lines: readonly DialogueLine[] = this.lines): void { this.lines = lines; this.index = 0; this.elapsed = 0; this.active = true; }
  update(dt: number): void { if (this.active) this.elapsed += Math.max(0, dt); }
  advance(): void {
    if (!this.active) return;
    if (!this.complete) { this.elapsed = (this.length + 1) * this.interval; return; }
    if (this.index === this.lines.length - 1) { this.close(); return; }
    this.index++; this.elapsed = 0;
  }
  close(): void { this.active = false; }
}
