export const MOON_CAST_TEXTURE = 'fox-moon-cast';
export const MOON_SEAL = {
  wind: 52, end: 150, cooldown: 230, speed: 3000, launchSpeed: 1900, acceleration: .026,
  trailLife: 145, maxFlights: 14, maxPulses: 16, impactLife: 420, launchLife: 170,
} as const;
export type SealTrace = { x: number; y: number; born: number };
export type SealFlight = {
  id: number; trail: SealTrace[]; direction: number; angle: number;
  x: number; y: number; dx: number; dy: number; lead: number; range: number; travelled: number;
  surface: 'wall' | 'floor' | 'ceiling'; age: number; active: boolean;
};
export type SealPulse = { x: number; y: number; angle: number; born: number; id: number; kind: 'launch' | 'impact'; power: number };
export type SealCharge = { x: number; y: number; angle: number; progress: number };
