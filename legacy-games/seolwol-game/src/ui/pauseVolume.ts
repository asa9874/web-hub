export function bindPauseVolume(input: HTMLInputElement, readout: HTMLOutputElement, apply: (volume: number) => void): void {
  const key = `seolwol-${input.id}`;
  try {
    const saved = localStorage.getItem(key);
    const value = saved?.trim() ? Number(saved) : NaN;
    if (Number.isInteger(value) && value >= 0 && value <= 100) input.value = String(value);
  } catch { /* The current session can still change its volume. */ }

  const update = () => {
    readout.value = `${input.value}%`;
    input.setAttribute('aria-valuetext', readout.value);
    apply(input.valueAsNumber / 100);
  };
  input.addEventListener('input', () => {
    update();
    try { localStorage.setItem(key, input.value); } catch { /* Optional preference. */ }
  });
  const keepSliderKeys = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') event.stopPropagation();
  };
  input.addEventListener('keydown', keepSliderKeys);
  input.addEventListener('keyup', keepSliderKeys);
  update();
}
