import './mapTransition.css';

export class MapTransition {
  active = false;
  private readonly veil = document.createElement('div');
  private readonly title = document.createElement('div');
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(shell: HTMLElement) {
    this.veil.id = 'map-transition';
    this.veil.className = 'map-transition';
    this.veil.dataset.phase = 'idle';
    this.veil.hidden = true;
    this.veil.setAttribute('aria-hidden', 'true');
    this.title.className = 'map-arrival';
    this.title.setAttribute('role', 'status');
    this.title.hidden = true;
    shell.append(this.veil, this.title);
  }

  async run(name: string, depart: () => Promise<void>, swap: () => Promise<void>, arrive: () => Promise<void>): Promise<void> {
    if (this.active) return;
    this.active = true;
    this.title.getAnimations().forEach(animation => animation.cancel());
    this.title.hidden = true;
    this.veil.dataset.phase = 'walking-out';
    let fadeOut: Animation | undefined;
    try {
      await depart();
      this.veil.hidden = false;
      this.veil.dataset.phase = 'leaving';
      fadeOut = this.veil.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: this.reducedMotion ? 160 : 320, easing: 'ease-in', fill: 'forwards',
      });
      await fadeOut.finished;
      await swap();
      this.title.textContent = name;
      this.title.hidden = false;
      this.title.animate([{ opacity: 0 }, { opacity: 0.6 }], { duration: 180, fill: 'forwards' });
      this.veil.dataset.phase = 'entering';
      const fadeIn = this.veil.animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: this.reducedMotion ? 0 : 120,
        duration: this.reducedMotion ? 200 : 480, easing: 'ease-out', fill: 'forwards',
      });
      await Promise.all([fadeIn.finished, arrive()]);
      fadeIn.cancel();
      const titleFade = this.title.animate([{ opacity: 0.6 }, { opacity: 0 }], {
        delay: 1100, duration: 400, fill: 'forwards',
      });
      void titleFade.finished.then(() => { this.title.hidden = true; }).catch(() => {});
    } finally {
      this.veil.hidden = true;
      this.veil.dataset.phase = 'idle';
      fadeOut?.cancel();
      this.active = false;
    }
  }
}
