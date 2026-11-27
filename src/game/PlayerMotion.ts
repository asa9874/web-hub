// Shared by the playable character and the tutorial's physical demonstration.
export const JUMP_SPEED = 930;
export const AIR_JUMP_SPEED = 790;
export const JUMP_CUT_SPEED = 320;
export const AIR_JUMP_CUT_SPEED = 440;
export const RUN_SPEED = 610;
// Added to the world's 1510 gravity. Preserve jump clearance, shorten airtime.
export const PLAYER_GRAVITY = 1490;
export const PLAYER_FALL_GRAVITY = 2350;
export const PLAYER_MAX_FALL_SPEED = 1480;
export const ACTOR_MAX_SPEED = 650;
export const ACTOR_MAX_FALL_SPEED = 1060;
export const RUN_ACCELERATION = 7800;
export const RUN_BRAKING = 9200;
export const DODGE = { duration: 110, buffer: 105, speed: 1900 } as const;
export const playerGravity = (velocityY:number)=>velocityY>0?PLAYER_FALL_GRAVITY:PLAYER_GRAVITY;
export const dodgeSpeed = (progress:number)=>DODGE.speed+(RUN_SPEED-DODGE.speed)*Math.min(1,Math.max(0,progress))**3;

export const FOX = {
  idle: 0, blink: 1, runA: 2, runB: 3, rise: 4, fall: 5,
  wind: 6, slash: 7, recover: 8, hurt: 9, kneel: 10, dead: 11,
};
