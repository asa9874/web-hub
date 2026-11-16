export const BUS_NAMES = {
  ui: 'UI',
  sfx: 'SFX',
  ambience: 'Ambience',
  music: 'Music',
} as const;

export type Bus = keyof typeof BUS_NAMES;
export const BUSES = Object.keys(BUS_NAMES) as Bus[];
export const DEFAULT_LEVELS: Record<Bus, number> = { ui: .85, sfx: .94, ambience: .66, music: .74 };

type Layer = { file: string; gain: number; delay?: number; body?: boolean };
export type Cue = {
  label: string;
  bus: Bus;
  count: number;
  cooldown: number;
  limit: number;
  priority: number;
  pitch: number;
  layers: Layer[];
};

const single = (file: string, gain: number): Layer[] => [{ file, gain }];

export const CUES = {
  footstep: { label: '발소리', bus: 'sfx', count: 4, cooldown: 105, limit: 2, priority: 1, pitch: 48, layers: single('footstep', .92) },
  jump: { label: '점프', bus: 'sfx', count: 3, cooldown: 95, limit: 2, priority: 2, pitch: 38, layers: single('jump', .95) },
  land: { label: '착지', bus: 'sfx', count: 3, cooldown: 110, limit: 2, priority: 2, pitch: 44, layers: single('land', .97) },
  swing: { label: '공격 · 대나무', bus: 'sfx', count: 4, cooldown: 120, limit: 2, priority: 2, pitch: 46, layers: single('swing', .94) },
  talisman: { label: '부적 투척', bus: 'sfx', count: 3, cooldown: 180, limit: 2, priority: 2, pitch: 28, layers: [
    { file: 'swing', gain: .68 },
    { file: 'jump', gain: .38, delay: .019 },
  ] },
  hit: { label: '슬라임 명중', bus: 'sfx', count: 3, cooldown: 95, limit: 1, priority: 4, pitch: 30, layers: [
    { file: 'hit-edge', gain: .92 },
    { file: 'hit-body', gain: .85, delay: .014, body: true },
    { file: 'hit-tail', gain: .72, delay: .04 },
  ] },
  hurt: { label: '플레이어 피격', bus: 'sfx', count: 3, cooldown: 115, limit: 1, priority: 4, pitch: 34, layers: [
    { file: 'hurt-edge', gain: .92 },
    { file: 'hurt-body', gain: .90, delay: .014, body: true },
    { file: 'hurt-tail', gain: .60, delay: .039 },
  ] },
  wind: { label: '슬라임 움츠림', bus: 'sfx', count: 2, cooldown: 220, limit: 1, priority: 1, pitch: 35, layers: single('wind', .72) },
  slimeLand: { label: '슬라임 착지', bus: 'sfx', count: 2, cooldown: 145, limit: 1, priority: 1, pitch: 40, layers: single('slime-land', .76) },
  death: { label: '쓰러짐', bus: 'sfx', count: 2, cooldown: 400, limit: 1, priority: 3, pitch: 25, layers: single('death', .89) },
  clear: { label: '승리', bus: 'ui', count: 1, cooldown: 600, limit: 1, priority: 3, pitch: 0, layers: single('clear', .87) },
  click: { label: 'UI 클릭', bus: 'ui', count: 3, cooldown: 95, limit: 1, priority: 3, pitch: 32, layers: single('click', .86) },
} satisfies Record<string, Cue>;

export type CueId = keyof typeof CUES;
export const MAX_SHOT_VOICES = 12;
export const LOOPS = {
  ambience: { label: '신사의 숲', file: 'shrine-forest', gain: .86 },
  music: { label: 'Deep Blue Ambient Piano', file: 'shrine-piano', gain: .94 },
} as const;
export type LoopId = keyof typeof LOOPS;
export const LOOP_IDS = Object.keys(LOOPS) as LoopId[];

export const clipKey = (layer: Layer, variant: number) => `${layer.file}-${variant}`;
