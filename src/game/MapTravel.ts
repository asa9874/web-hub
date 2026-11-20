import type { MapCrossing } from './maps/world';

export type Traveler = {
  hp: number; direction: number; velocity: { x: number; y: number };
  airJumpReady: boolean; dodgeAvailable: boolean; invulnerableFor: number;
};
export type MapTravel = MapCrossing & { player: Traveler };
