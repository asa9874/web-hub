import trackUrl from '../../assets/audio/music/moonlit-village.mp3?url';

const FADE_MS = 550;

export class VillageMusic {
  private readonly track = new Audio();
  private inVillage = false;
  private activated = false;
  private volume = 0;
  private fadeFrame = 0;
  private fadeTarget?: number;

  constructor() {
    this.track.preload = 'auto';
    this.track.loop = true;
    this.track.volume = 0;
    const activate = () => {
      this.activated = true;
      if (this.inVillage && this.track.paused) this.sync();
    };
    window.addEventListener('keydown', activate);
    window.addEventListener('pointerup', activate);
    document.addEventListener('visibilitychange', () => this.sync());
    this.track.addEventListener('playing', () => this.sync());
  }

  setInVillage(value: boolean): void {
    this.inVillage = value;
    if (value && !this.track.hasAttribute('src')) this.track.src = trackUrl;
    this.sync();
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (!this.inVillage || this.track.paused || document.hidden) return;
    cancelAnimationFrame(this.fadeFrame);
    this.fadeTarget = volume;
    this.track.volume = volume;
  }

  private sync(): void {
    if (document.hidden || (!this.inVillage && this.track.volume === 0)) {
      cancelAnimationFrame(this.fadeFrame);
      this.fadeTarget = undefined;
      this.track.volume = 0;
      this.track.pause();
      return;
    }
    if (!this.inVillage) {
      this.fadeTo(0);
      return;
    }
    if (!this.activated) return;
    if (this.track.paused) {
      // Another user gesture can retry if browser playback permission was denied.
      void this.track.play().catch(() => {});
    } else if (this.track.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
      this.fadeTo(this.volume);
    }
  }

  private fadeTo(target: number): void {
    if (this.fadeTarget === target) return;
    this.fadeTarget = target;
    cancelAnimationFrame(this.fadeFrame);
    const start = this.track.volume;
    const began = performance.now();
    const step = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - began) / FADE_MS));
      this.track.volume = progress === 1 ? target : start + (target - start) * progress;
      if (progress < 1) this.fadeFrame = requestAnimationFrame(step);
      else if (!this.inVillage) this.track.pause();
    };
    this.fadeFrame = requestAnimationFrame(step);
  }
}
