export type ComboStep = 1 | 2 | 3;

// Frame indices refer to the approved four-frame slash sheet.
export const COMBO = {
  1: {
    duration: 0.45, activeStart: 0, activeEnd: 0.1, chainAt: 0.25,
    hitStop: 0.045, shake: 1.1,
    frames: [{ index: 0, duration: 50 }, { index: 1, duration: 50 }, { index: 2, duration: 250 }, { index: 3, duration: 100 }],
  },
  2: {
    duration: 0.38, activeStart: 0.045, activeEnd: 0.1, chainAt: 0.22,
    hitStop: 0.045, shake: 1.1,
    frames: [{ index: 2, duration: 45 }, { index: 1, duration: 55 }, { index: 0, duration: 180 }, { index: 3, duration: 100 }],
  },
  3: {
    duration: 0.56, activeStart: 0.025, activeEnd: 0.13, chainAt: 0.56,
    hitStop: 0.065, shake: 1.6,
    frames: [{ index: 0, duration: 35 }, { index: 1, duration: 65 }, { index: 2, duration: 300 }, { index: 3, duration: 160 }],
  },
} as const;

export const COMBO_GRACE = 0.18;
