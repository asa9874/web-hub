export interface Input {
  move: number;
  jump: boolean;
  jumpHeld: boolean;
  dash: boolean;
  shoot: boolean;
  parry: boolean;
}
export const emptyInput = (): Input => ({
  move: 0,
  jump: false,
  jumpHeld: false,
  dash: false,
  shoot: false,
  parry: false,
});
export type Mode = "playing" | "paused" | "victory" | "defeat";
export type Effect = {
  x: number;
  y: number;
  kind: "jump" | "double" | "dash" | "hurt" | "parry" | "hit" | "phase";
  life: number;
  max: number;
};
