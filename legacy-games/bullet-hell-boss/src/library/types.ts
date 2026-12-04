import type { Bullet } from "../core/bullets";
import type { Rng } from "../core/math";
export type Difficulty = "easy" | "normal" | "hard" | "expert";
export type Category =
  "basic" | "aim" | "beam" | "terrain" | "parry" | "ultimate";
export type Stage =
  "Telegraph" | "Active" | "Recovery" | "Finished" | "Stopped";
export interface PatternDefinition {
  id: string;
  name: string;
  english: string;
  description: string;
  hint: string;
  category: Category;
  stars: number;
  telegraph: number;
  active: number;
  recovery: number;
  color: number;
  parry: boolean;
  arena: string;
  vfx: string;
  mechanic: string;
  update: (c: PatternContext) => void;
}
export interface ProjectileSpec {
  x: number;
  y: number;
  angle: number;
  speed: number;
  radius?: number;
  life?: number;
  curve?: number;
  style?: number;
  color?: number;
  split?: number;
  meteor?: boolean;
  special?: boolean;
  /** Solid shaft length. Decorative wake is excluded from the collider. */
  length?: number;
}
export type HazardKind =
  "circle" | "line" | "rect" | "wave" | "ring" | "platform" | "sigil";
export interface HazardSpec {
  kind: HazardKind;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  width?: number;
  height?: number;
  radius?: number;
  warning?: number;
  active?: number;
  fade?: number;
  vx?: number;
  vy?: number;
  omega?: number;
  length?: number;
  angle?: number;
  color?: number;
  style?: number;
}
export interface Hazard extends Required<HazardSpec> {
  live: boolean;
  age: number;
  px: number;
  py: number;
  px2: number;
  py2: number;
  serial: number;
  owner: number;
}
export interface PatternContext {
  time: number;
  dt: number;
  duration: number;
  remaining: number;
  source: { x: number; y: number };
  target: { x: number; y: number };
  bounds: { left: number; right: number; top: number; floor: number };
  rng: Rng;
  difficulty: Difficulty;
  speed: number;
  cadence: number;
  gap: number;
  warning: number;
  density: number;
  memory: number[];
  pulse: (
    slot: number,
    interval: number,
    start?: number,
    endMargin?: number,
  ) => boolean;
  shot: (s: ProjectileSpec) => Bullet | undefined;
  hazard: (s: HazardSpec) => Hazard | undefined;
  release: () => void;
}
export const difficultyValues = {
  easy: { speed: 0.8, cadence: 1.18, gap: 1.22, warning: 1.18 },
  normal: { speed: 1, cadence: 1, gap: 1, warning: 1 },
  hard: { speed: 1.13, cadence: 0.9, gap: 0.94, warning: 0.94 },
  expert: { speed: 1.25, cadence: 0.81, gap: 0.88, warning: 0.87 },
} as const;
export interface RunOptions {
  id: string;
  difficulty: Difficulty;
  durationScale: number;
  seed: number;
  mode: "practice" | "challenge" | "debug";
  repeat: boolean;
  demo: "single" | "sequence" | "composite";
}
export const defaultRunOptions: RunOptions = {
  id: "P01",
  difficulty: "normal",
  durationScale: 1,
  seed: 9874,
  mode: "practice",
  repeat: true,
  demo: "single",
};
