export const PAPER_WORLD_TEXTURE = 'elise-paper-world';
export const PAPER_ART = {
  knight: 'elise-paper-knight-royal', mage: 'elise-paper-mage-royal', saint: 'elise-paper-saint-royal',
} as const;
export type PaperRole = keyof typeof PAPER_ART;
export const PAPER_TRANSFORM = { duration: 3200, reveal: 850, unfold: 1900, swaps: [1250, 1650, 2050] } as const;
export const ELISE_HP = { first: 18, second: 24, third: 30 } as const;
type Pin = readonly [number, number];
// Royal atlases share 288x192 frames, a torso-centered x=144 and foot y=187.
export const PAPER_PINS: Record<PaperRole, readonly (readonly Pin[])[]> = {
  knight: [
    [[112,145],[126,116],[145,80],[162,119],[171,142]],
    [[117,122],[131,125],[145,85],[166,132],[175,145]],
    [[104,143],[128,139],[153,101],[164,140],[177,148]],
    [[125,120],[128,126],[144,80],[151,130],[164,149]],
    [[112,145],[126,116],[145,80],[162,119],[171,142]],
    [[112,145],[126,116],[145,80],[162,119],[171,142]],
  ],
  mage: [
    [[125,143],[121,129],[143,78],[160,130],[176,145]],
    [[125,143],[123,127],[137,78],[159,128],[178,126]],
    [[128,143],[128,127],[147,80],[171,127],[199,121]],
  ],
  saint: [
    [[111,121],[126,116],[144,78],[160,120],[157,137]],
    [[124,118],[140,133],[144,78],[151,136],[164,119]],
    [[133,136],[128,119],[144,78],[165,120],[179,121]],
  ],
};
export const PAPER_MAGE_STAFF: readonly Pin[] = [[185, 105], [198, 91], [209, 113]];
