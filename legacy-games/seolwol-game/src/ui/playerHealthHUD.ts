import { MAX_PLAYER_HP } from '../game/controller.ts';

const GHOST_HOLD = 170;
const GHOST_DRAIN = 360;
const DAMAGE_SHRINK = 85;
const HEAL_GROW = 210;
const HEAL_FADE = 340;
const EASING = 'cubic-bezier(.2, .75, .3, 1)';
const percent = (hp: number) => `${hp / MAX_PLAYER_HP * 100}%`;

export class PlayerHealthHUD {
  private readonly fill: HTMLElement;
  private readonly tip: HTMLElement;
  private readonly ghost: HTMLElement;
  private readonly recovery: HTMLElement;
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private current?: number;
  private ghostHoldUntil = 0;

  constructor(private readonly track: HTMLElement, private readonly readout: HTMLElement, maximum: HTMLElement) {
    this.fill = track.querySelector<HTMLElement>('.hp-fill')!;
    this.tip = track.querySelector<HTMLElement>('.hp-tip')!;
    this.ghost = track.querySelector<HTMLElement>('.hp-ghost')!;
    this.recovery = track.querySelector<HTMLElement>('.hp-recovery')!;
    maximum.textContent = String(MAX_PLAYER_HP);
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', String(MAX_PLAYER_HP));
  }

  update(current: number, instant = false): void {
    const previous = this.current;
    if (!instant && current === previous) return;
    if (instant || previous === undefined || this.reducedMotion.matches) {
      this.cancelEffects();
    } else {
      this.playChange(previous, current);
    }
    this.current = current;
    const value = String(current);
    this.readout.textContent = value;
    this.track.setAttribute('aria-valuenow', value);
    this.track.style.setProperty('--hp', percent(current));
    this.track.dataset.low = String(current <= MAX_PLAYER_HP / 4);
    this.track.dataset.empty = String(current === 0);
  }

  private cancelEffects(): void {
    for (const animation of this.track.getAnimations({ subtree: true })) animation.cancel();
  }

  private playChange(previous: number, current: number): void {
    const damage = current < previous;
    const width = this.track.getBoundingClientRect().width;
    const visibleFill = width ? this.fill.getBoundingClientRect().width / width * MAX_PLAYER_HP : previous;
    const visibleGhost = width ? this.ghost.getBoundingClientRect().width / width * MAX_PLAYER_HP : 0;
    const from = percent(damage ? Math.max(current, visibleFill) : previous);
    const to = percent(current);
    const duration = damage ? DAMAGE_SHRINK : HEAL_GROW;
    this.cancelEffects();
    this.fill.animate([{ width: from }, { width: to }], { duration, easing: EASING });
    this.tip.animate([{ left: from }, { left: to }], { duration, easing: EASING });

    if (damage) {
      const now = performance.now();
      // Keep the first hold deadline for successive hits while this trail is visible.
      if (!visibleGhost) this.ghostHoldUntil = now + GHOST_HOLD;
      const start = percent(Math.max(previous, visibleFill, visibleGhost));
      this.ghost.animate([{ width: start }, { width: to }], {
        delay: Math.max(0, this.ghostHoldUntil - now), duration: GHOST_DRAIN, fill: 'backwards', easing: EASING,
      });
    } else {
      const gain = percent(current - previous);
      this.recovery.animate([
        { left: from, width: '0%', opacity: 1, easing: EASING },
        { left: from, width: gain, opacity: 1, offset: HEAL_GROW / (HEAL_GROW + HEAL_FADE) },
        { left: from, width: gain, opacity: 0 },
      ], HEAL_GROW + HEAL_FADE);
    }
  }
}
