import { CHARACTER, timedFrame } from '../game/assets.ts';
import { samplePlayerHurt } from '../game/playerHurt.ts';
import { COMBO } from '../game/combat.ts';
import type { ComboStep } from '../game/combat.ts';
import { PlayerController, MOVEMENT } from '../game/controller.ts';
import type { PlayerInput } from '../game/controller.ts';
import { renderSwingArc } from '../game/swingArc.ts';

export const PREVIEW_CLIPS = [
  { id: 'idle', label: '대기', note: '눈 깜빡임과 미세한 호흡.' },
  { id: 'hurt', label: '지상 피격', note: '발 기준점을 유지하며 움츠림과 복귀를 세 장으로 재생한다.' },
  { id: 'hurtAir', label: '공중 피격', note: '다리를 접은 세 장으로 공중에서 움찔하고 점프를 이어 간다.' },
  { id: 'walk', label: '걷기', note: '방향키로 가볍게 걷는 동작.' },
  { id: 'run', label: '달리기', note: '달리는 속도에 맞춘 빠른 발걸음.' },
  { id: 'jump', label: '점프', note: '도약 → 상승 → 정점 → 낙하 → 지면에 닿은 뒤 착지.' },
  { id: 'double', label: '이단점프', note: '공중에서 다시 도약한 뒤 착지하는 동작.' },
  { id: 'strike1', label: '1격', note: '기본 베기와 가로로 뻗는 초승달 궤적.' },
  { id: 'strike2', label: '2격', note: '되베기와 위로 감아 올리는 칼날 궤적.' },
  { id: 'strike3', label: '3격', note: '무게를 실은 마무리와 커다란 이중 반달.' },
  { id: 'combo', label: '3연격', note: '1격 → 2격 → 3격을 이어서 재생.' },
  { id: 'throw', label: '표창 투척', note: '허리에서 꺼내 가슴 앞으로 가져온 뒤 손목으로 튕기는 동작. 표창은 별도의 투사체로 처리한다.' },
] as const;
export type PreviewClip = typeof PREVIEW_CLIPS[number]['id'];

export class AnimationPreview {
  private readonly context: CanvasRenderingContext2D;
  private readonly images = new Map<string, HTMLImageElement>();
  private readonly player = new PlayerController([{ x: 0, y: 228, width: 10000, depth: 100, kind: 'ground' }], 10000, { x: 500, y: 228 });
  private clip: PreviewClip = 'idle';
  private elapsed = 0;
  private cycleTime = 0;
  private accumulator = 0;
  private active = false;
  private playing = true;
  private facing: 1 | -1 = 1;
  private speed = 1;
  private request = 0;
  private lastTime = 0;
  private readonly onVisibility = () => { this.lastTime = 0; };

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('애니메이션 미리보기를 열 수 없어요.');
    this.context = context;
    for (const [key, asset] of Object.entries(CHARACTER)) {
      const image = new Image();
      image.onload = () => { if (this.active) this.draw(); };
      image.src = asset.url;
      this.images.set(key, image);
    }
    document.addEventListener('visibilitychange', this.onVisibility);
    this.restart();
  }

  setActive(value: boolean): void {
    this.active = value;
    this.lastTime = 0;
    cancelAnimationFrame(this.request);
    if (value) { this.draw(); this.request = requestAnimationFrame(this.tick); }
  }

  destroy(): void {
    this.setActive(false);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.images.clear();
  }

  select(clip: PreviewClip): void { this.clip = clip; this.restart(); }
  setPlaying(value: boolean): void { this.playing = value; this.lastTime = 0; }
  setSpeed(value: number): void { this.speed = value; }
  flip(): void { this.facing = this.facing === 1 ? -1 : 1; this.draw(); }
  advanceFrame(): void {
    const before = this.pose();
    for (let step = 0; step < 360; step++) {
      this.advance(1 / 120);
      const after = this.pose();
      if (before.key !== after.key || before.frame !== after.frame) break;
    }
    this.draw();
  }

  restart(): void {
    this.elapsed = 0; this.cycleTime = 0; this.accumulator = 0;
    this.player.reset();
    if (this.clip.startsWith('strike')) {
      const stage = Number(this.clip.slice(-1)) as ComboStep;
      this.player.state.attack = { id: stage, time: 0, stage, facing: 1, queued: 0 };
      this.player.state.comboStep = stage;
    }
    this.draw();
  }

  private readonly tick = (time: number): void => {
    if (!this.active) return;
    if (this.lastTime && this.playing && !document.hidden) this.advance(Math.min((time - this.lastTime) / 1000, 0.05) * this.speed);
    this.lastTime = time;
    this.draw();
    this.request = requestAnimationFrame(this.tick);
  };

  private advance(delta: number): void {
    const dt = 1 / 120;
    this.accumulator += delta;
    while (this.accumulator >= dt) {
      const before = this.cycleTime;
      this.cycleTime += dt;
      this.elapsed += dt;
      const crosses = (time: number) => before <= time && this.cycleTime > time;
      const jumping = this.clip === 'jump' || this.clip === 'double';
      const airHurt = this.clip === 'hurtAir';
      const input: PlayerInput = {
        axis: 0, run: false,
        jumpPressed: (jumping || airHurt) && (crosses(0) || (this.clip === 'double' && crosses(0.42))),
        jumpHeld: (jumping || airHurt) && (this.cycleTime < 0.3 || (this.clip === 'double' && this.cycleTime >= 0.42 && this.cycleTime < 0.72)),
        jumpReleased: (jumping || airHurt) && (crosses(0.3) || (this.clip === 'double' && crosses(0.72))),
        attackPressed: this.clip === 'combo' && (crosses(0) || crosses(0.1) || crosses(0.18)),
        throwPressed: this.clip === 'throw' && crosses(0),
      };
      this.player.step(input, dt);
      this.accumulator -= dt;
      const duration = this.clip === 'double' ? 1.8 : this.clip === 'jump' ? 1.35 : this.clip === 'combo' ? 1.5 : this.clip === 'throw' ? 1.15 : this.clip.startsWith('strike') ? 1.1 : Infinity;
      if (this.cycleTime >= duration || ((this.clip === 'hurt' || airHurt) && this.cycleTime >= 1.25)) { this.restart(); break; }
    }
  }

  private previewHurt() {
    if (this.clip !== 'hurt' && this.clip !== 'hurtAir') return null;
    return samplePlayerHurt((this.cycleTime - 0.29) * 1000, this.player.state.grounded);
  }

  private pose(): { key: keyof typeof CHARACTER; frame: number } {
    const state = this.player.state;
    const hurt = this.previewHurt();
    if (hurt) return { key: 'hurt', frame: hurt.frame };
    if (state.throwAction) return { key: 'throw', frame: timedFrame(CHARACTER.throw.data.frames, state.throwAction.time * 1000, false) };
    if (state.attack) {
      const frames = COMBO[state.attack.stage].frames;
      return { key: 'slash', frame: frames[timedFrame(frames, state.attack.time * 1000, false)].index };
    }
    if (!state.grounded) {
      let frame = 2;
      if (state.airJumpsRemaining === 0 && state.airTime < 0.065) frame = 2;
      else if (state.airTime < 0.025) frame = 0;
      else if (state.airTime < 0.065) frame = 1;
      else if (Math.abs(state.vy) < 50) frame = 3;
      else if (state.vy > 0) frame = 4;
      return { key: 'jump', frame };
    }
    if (state.landTimer > 0) return { key: 'jump', frame: 6 };
    if (this.clip === 'walk' || this.clip === 'run') {
      const speed = this.clip === 'walk' ? MOVEMENT.walkSpeed : MOVEMENT.runSpeed;
      const cycle = this.clip === 'walk' ? 64 : 104;
      return { key: this.clip, frame: Math.floor(this.elapsed * speed / cycle * 8) % 8 };
    }
    return { key: 'idle', frame: timedFrame(CHARACTER.idle.data.frames, this.elapsed * 1000, true) };
  }

  private draw(): void {
    const context = this.context;
    context.globalAlpha = 1;
    context.clearRect(0, 0, 320, 256);
    context.fillStyle = '#1b2030'; context.fillRect(0, 0, 320, 256);
    context.fillStyle = '#242a3a';
    for (let x = 16; x < 320; x += 16) for (let y = 4; y < 225; y += 16) context.fillRect(x, y, 1, 1);
    context.fillStyle = '#343b50'; context.fillRect(0, 228, 320, 1);
    context.fillStyle = '#171d2c'; context.fillRect(0, 229, 320, 27);
    context.fillStyle = '#293144';
    const offset = this.clip === 'walk' || this.clip === 'run' ? this.elapsed * (this.clip === 'run' ? 250 : 105) * this.facing : 0;
    for (let x = -32; x < 352; x += 32) context.fillRect(Math.round(x - offset % 32), 237, 24, 1);
    const state = this.player.state;
    const x = 144;
    const y = state.y;
    const zoom = this.clip === 'jump' || this.clip === 'double' ? 1 : 2;
    const previewZoom = this.clip === 'hurtAir' ? 1 : zoom;
    context.save(); context.translate(x, 228); context.scale(previewZoom, previewZoom); context.translate(-x, -228);
    context.fillStyle = '#111727'; context.fillRect(x - 11, 228, 22, 3);
    const pose = this.pose();
    const asset = CHARACTER[pose.key];
    const image = this.images.get(pose.key);
    if (image?.complete && image.naturalWidth) {
      const width = asset.data.frameWidth;
      context.imageSmoothingEnabled = false;
      const recoil = this.previewHurt()?.offset ?? 0;
      context.save(); context.translate(x - recoil * this.facing, y); context.scale(this.facing, 1);
      context.drawImage(image, pose.frame * width, 0, width, 96, -width / 2, -92, width, 96);
      context.restore();
    }
    const adapter = {
      clear: () => {},
      fillStyle: (color: number, alpha = 1) => { context.fillStyle = `#${color.toString(16).padStart(6, '0')}`; context.globalAlpha = alpha; },
      fillPoints: (points: { x: number; y: number }[]) => {
        context.beginPath(); points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
        context.closePath(); context.fill();
      },
    };
    renderSwingArc(adapter, state.attack ? { ...state.attack, facing: this.facing } : null, x, y);
    context.restore();
    context.globalAlpha = 1;
    this.canvas.dataset.clip = this.clip;
    this.canvas.dataset.frame = `${pose.key}-${pose.frame}`;
    this.canvas.dataset.facing = String(this.facing);
    this.canvas.dataset.playing = String(this.playing);
  }
}
