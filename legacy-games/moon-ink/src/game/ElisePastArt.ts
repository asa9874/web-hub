export const HUMAN_TEXTURE = 'elise-past-human';
export const HUMAN_KNIGHT_TEXTURE = 'elise-human-knight-flurry';
export const PRISON_TEXTURE = 'elise-past-prison';
export const PAST_WORLD_TEXTURE = 'elise-past-world';
export const PAST_TRANSFORM = { duration: 3600, seal: 850, humans: [1000, 1350, 1700], land: 900 } as const;
export const PRISON = { height: 560, bodyWidth: 230, bodyHeight: 500 } as const;
export const prisonBottom = (floor: number) => floor * .37 + PRISON.height / 2;
