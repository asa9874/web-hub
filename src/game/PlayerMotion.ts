// Shared by the playable character and the tutorial's physical demonstration.
export const JUMP_SPEED = 690;
export const AIR_JUMP_SPEED = 595;
export const JUMP_CUT_SPEED = 255;
export const AIR_JUMP_CUT_SPEED = 385;
export const RUN_SPEED = 450;
export const PLAYER_GRAVITY = 240;
export const ACTOR_MAX_SPEED = 650;
export const ACTOR_MAX_FALL_SPEED = 1060;
export const RUN_ACCELERATION = 4200;
export const RUN_BRAKING = 5200;
export const DODGE = { duration: 126, buffer: 105, speed: 1280 } as const;

export const FOX = {
  idle: 0, blink: 1, runA: 2, runB: 3, rise: 4, fall: 5,
  wind: 6, slash: 7, recover: 8, hurt: 9, kneel: 10, dead: 11,
};
