import { MOMO_ANIMATIONS, MOMO_WALK } from '../game/npcAssets.ts';
import type { MomoClip } from '../game/npcAssets.ts';
import { timedFrame } from '../game/assets.ts';

export const MOMO_PREVIEW_CLIPS = [
  { id: 'idle', label: '대기', note: '작은 호흡과 짧은 눈 깜빡임. 6프레임·2.8초 반복 동작이며, 발 위치와 작은 키를 유지한다.' },
  { id: 'walk', label: '걷기', note: '짧은 보폭으로 두 발을 번갈아 내딛는 8프레임·0.8초 반복 동작. 팔과 손은 몸 옆에 편하게 내리고 흔들림을 최소화했다.' },
] as const;

export class SpritePreview {
  private readonly images = new Map<MomoClip, HTMLImageElement>();
  private clip: MomoClip = 'idle';
  private readonly context: CanvasRenderingContext2D;
  private active = false;
  private playing = true;
  private facing = 1;
  private speed = 1;
  private elapsed = 0;
  private lastTime = 0;
  private request = 0;
  private readonly onVisibility = () => { this.lastTime = 0; };
  constructor(private readonly canvas: HTMLCanvasElement) {
    this.context = canvas.getContext('2d')!;
    for (const [key,asset] of Object.entries(MOMO_ANIMATIONS)) {
      const image = new Image();
      image.onload = () => { if (this.active) this.draw(); };
      image.src = asset.url;
      this.images.set(key as MomoClip,image);
    }
    document.addEventListener('visibilitychange',this.onVisibility);
  }
  setActive(value: boolean): void {
    this.active = value; this.lastTime = 0; cancelAnimationFrame(this.request);
    if (value) { this.draw(); this.request = requestAnimationFrame(this.tick); }
  }
  setPlaying(value: boolean): void { this.playing = value; this.lastTime = 0; this.draw(); }
  setSpeed(value: number): void { this.speed = value; }
  select(clip: MomoClip): void { this.clip = clip; this.restart(); }
  flip(): void { this.facing *= -1; this.draw(); }
  restart(): void { this.elapsed = 0; this.lastTime = 0; this.draw(); }
  advanceFrame(): void {
    const frames = MOMO_ANIMATIONS[this.clip].data.frames;
    const current = timedFrame(frames,this.elapsed,true);
    this.elapsed = current === frames.length-1 ? 0 : frames.slice(0,current+1).reduce((sum,frame)=>sum+frame.duration,0);
    this.draw();
  }
  destroy(): void {
    this.setActive(false);
    for (const image of this.images.values()) image.onload = null;
    this.images.clear();
    document.removeEventListener('visibilitychange',this.onVisibility);
  }
  private readonly tick = (time: number): void => {
    if (!this.active) return;
    if (this.lastTime && this.playing && !document.hidden) this.elapsed += Math.min(time-this.lastTime,50)*this.speed;
    this.lastTime = time; this.draw(); this.request = requestAnimationFrame(this.tick);
  };
  private draw(): void {
    const ctx = this.context, data = MOMO_ANIMATIONS[this.clip].data;
    const frame = timedFrame(data.frames,this.elapsed,true);
    ctx.fillStyle = '#1b2030'; ctx.fillRect(0,0,320,256);
    ctx.fillStyle = '#2b3142';
    for (let x=16;x<320;x+=16) for (let y=4;y<225;y+=16) ctx.fillRect(x,y,1,1);
    ctx.fillStyle = '#343b50'; ctx.fillRect(0,228,320,1);
    ctx.fillStyle = '#171d2c'; ctx.fillRect(0,229,320,27);
    ctx.fillStyle = '#293144';
    const distance = this.clip === 'walk' ? this.elapsed / 1000 * MOMO_WALK.data.speed * this.facing : 0;
    for (let x=-32;x<352;x+=32) ctx.fillRect(Math.round(x-distance%32),237,24,1);
    const image = this.images.get(this.clip);
    if (image?.complete && image.naturalWidth) {
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(160,228); ctx.scale(this.facing*2,2);
      ctx.drawImage(image,frame*data.frameWidth,0,data.frameWidth,data.frameHeight,
        -data.anchor.x,-data.anchor.y,data.frameWidth,data.frameHeight);
      ctx.restore();
    }
    this.canvas.dataset.clip = this.clip; this.canvas.dataset.frame = `${this.clip}-${frame}`;
    this.canvas.dataset.facing = String(this.facing); this.canvas.dataset.playing = String(this.playing);
    this.canvas.dataset.character = 'momo';
  }
}
