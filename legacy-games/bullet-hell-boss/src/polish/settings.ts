export type Quality = "low" | "medium" | "high";
export interface VfxSettings {
  enabled: boolean;
  quality: Quality;
  shake: boolean;
  reduceFlashes: boolean;
  intensity: number;
  ambient: boolean;
  adaptive: boolean;
  reducedMotion: boolean;
}
export const presets = {
  low: { particles: 48, rings: 10, ambient: 5, trailStride: 9 },
  medium: { particles: 112, rings: 20, ambient: 12, trailStride: 5 },
  high: { particles: 192, rings: 28, ambient: 20, trailStride: 3 },
} as const;
export const defaultSettings = (reducedMotion = false): VfxSettings => ({
  enabled: true,
  quality: "medium",
  shake: !reducedMotion,
  reduceFlashes: true,
  intensity: 0.8,
  ambient: true,
  adaptive: true,
  reducedMotion,
});
export function sanitizeSettings(
  raw: Partial<VfxSettings>,
  reducedMotion = false,
): VfxSettings {
  const s = { ...defaultSettings(reducedMotion), ...raw, reducedMotion };
  s.quality = ["low", "medium", "high"].includes(s.quality)
    ? s.quality
    : "medium";
  s.intensity = Math.max(
    0,
    Math.min(
      1,
      Number.isFinite(Number(s.intensity)) ? Number(s.intensity) : 0.8,
    ),
  );
  for (const k of [
    "enabled",
    "shake",
    "reduceFlashes",
    "ambient",
    "adaptive",
  ] as const)
    s[k] = typeof s[k] === "boolean" ? s[k] : defaultSettings(reducedMotion)[k];
  if (reducedMotion) {
    s.shake = false;
    s.reduceFlashes = true;
  }
  return s;
}
export const settingsKey = "mint-moon-vfx-v1";
export function loadSettings(): VfxSettings {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    return sanitizeSettings(
      JSON.parse(localStorage.getItem(settingsKey) || "{}"),
      reduced,
    );
  } catch {
    return defaultSettings(reduced);
  }
}
export function saveSettings(s: VfxSettings) {
  try {
    localStorage.setItem(settingsKey, JSON.stringify(s));
  } catch {
    /* Storage may be disabled; session settings still work. */
  }
}
