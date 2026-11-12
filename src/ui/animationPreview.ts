import { CHARACTER, timedFrame } from '../game/assets.ts';
import { samplePlayerHurt } from '../game/playerHurt.ts';
import { COMBO } from '../game/combat.ts';
import type { ComboStep } from '../game/combat.ts';
import { PlayerController } from '../game/controller.ts';
import type { PlayerInput } from '../game/controller.ts';
import { renderSwingArc } from '../game/swingArc.ts';
import { locomotionPose, movingMeleePose, strideAdvance } from '../game/movingMelee.ts';
import { jumpFrame, jumpMeleePose } from '../game/jumpMelee.ts';
import { THROW } from '../game/throwing.ts';
import { movingThrowPose } from '../game/movingThrow.ts';

export const PREVIEW_CLIPS = [
  { id: 'idle', label: '대기', note: '눈 깜빡임과 미세한 호흡.' },
  { id: 'hurt', label: '지상 피격', note: '발 기준점을 유지하며 움츠림과 복귀를 세 장으로 재생한다.' },
  { id: 'hurtAir', label: '공중 피격', note: '다리를 접은 세 장으로 공중에서 움찔하고 점프를 이어 간다.' },
  { id: 'walk', label: '걷기', note: '방향키로 가볍게 걷는 동작.' },
  { id: 'run', label: '달리기', note: '달리는 속도에 맞춘 빠른 발걸음.' },
  { id: 'walkSlash', label: '걸으며 베기', note: '걷는 발걸음과 속도를 유지하며 상체로 3연격.' },
  { id: 'runSlash', label: '달리며 베기', note: '달리기를 끊지 않고 별도로 3연격.' },
  { id: 'jump', label: '점프', note: '도약 → 상승 → 정점 → 낙하 → 지면에 닿은 뒤 착지.' },
  { id: 'double', label: '이단점프', note: '공중에서 다시 도약한 뒤 착지하는 동작.' },
  { id: 'wallSlide', label: '벽 미끄러짐', note: '한 손을 어깨 위로 올려 등과 함께 벽에 대고, 반대쪽을 보며 내려오는 자세.' },
  { id: 'jumpSlash', label: '점프 베기', note: '점프 전용 전신 도트로 공중에서 베고, 현재 상승·정점·낙하 자세로 복귀한다.' },
  { id: 'strike1', label: '1격', note: '기본 베기와 가로로 뻗는 초승달 궤적.' },
  { id: 'strike2', label: '2격', note: '되베기와 위로 감아 올리는 칼날 궤적.' },
  { id: 'strike3', label: '3격', note: '무게를 실은 마무리와 커다란 이중 반달.' },
  { id: 'combo', label: '3연격', note: '1격 → 2격 → 3격을 이어서 재생.' },
  { id: 'throw', label: '표창 투척', note: '기존 기본 손목 투척만 3배속으로 이어 재생한다. 표창은 별도 투사체다.' },
  { id: 'throwWide', label: '표창 크게 던지기', note: '한 발에 한 자세씩 수평·높게·낮게 순서로 던진다.' },
  { id: 'walkThrow', label: '걸으며 표창', note: '걷는 속도와 발걸음을 유지하며 기본 손목 투척을 잇는다.' },
  { id: 'runThrow', label: '달리며 표창', note: '달리는 자세와 속도를 유지하며 표창을 던진다.' },
  { id: 'jumpThrow', label: '점프 표창', note: '상승·정점·낙하 자세에 맞는 전신 도트로 표창을 던진다.' },
] as const;
export type PreviewClip = typeof PREVIEW_CLIPS[number]['id'];
const RELEASE_PREVIEW_INTERVAL = 0.44;

export class AnimationPreview {
  private readonly context: CanvasRenderingContext2D;
  private readonly images = new Map<string, HTMLImageElement>();
  private readonly player = new PlayerController([{ x: 0, y: 228, width: 10000, depth: 100, kind: 'ground' }], 10000, { x: 500, y: 228 });
  private clip: PreviewClip = 'idle';
  private elapsed = 0;
  private cycleTime = 0;
  private accumulator = 0;
  private stridePhase = 0;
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
    this.elapsed = 0; this.cycleTime = 0; this.accumulator = 0; this.stridePhase = 0;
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
    if (this.clip === 'wallSlide') return;
    if (this.clip === 'throwWide') {
      const duration = CHARACTER.throwWide.data.frameCount * RELEASE_PREVIEW_INTERVAL;
      this.cycleTime = (this.cycleTime + delta) % duration;
      this.elapsed += delta;
      return;
    }
    const dt = 1 / 120;
    this.accumulator += delta;
    while (this.accumulator >= dt) {
      const before = this.cycleTime;
      this.cycleTime += dt;
      this.elapsed += dt;
      const crosses = (time: number) => before <= time && this.cycleTime > time;
      const jumping = ['jump', 'double', 'jumpSlash', 'jumpThrow'].includes(this.clip);
      const moving = ['walk', 'run', 'walkSlash', 'runSlash', 'walkThrow', 'runThrow'].includes(this.clip);
      const movingAttack = this.clip === 'walkSlash' || this.clip === 'runSlash';
      const movingThrow = this.clip === 'walkThrow' || this.clip === 'runThrow';
      const airHurt = this.clip === 'hurtAir';
      const input: PlayerInput = {
        axis: moving ? 1 : 0, run: ['run', 'runSlash', 'runThrow'].includes(this.clip),
        jumpPressed: (jumping || airHurt) && (crosses(0) || (this.clip === 'double' && crosses(0.42))),
        jumpHeld: (jumping || airHurt) && (this.cycleTime < 0.3 || (this.clip === 'double' && this.cycleTime >= 0.42 && this.cycleTime < 0.72)),
        jumpReleased: (jumping || airHurt) && (crosses(0.3) || (this.clip === 'double' && crosses(0.72))),
        attackPressed: ((this.clip === 'combo' || movingAttack) && (crosses(0) || crosses(0.1) || crosses(0.18))) || (this.clip === 'jumpSlash' && crosses(0.12)),
        throwPressed: ((this.clip === 'throw' || movingThrow) && (crosses(0) || crosses(0.1) || crosses(0.25)))
          || (this.clip === 'jumpThrow' && crosses(0.12)),
      };
      this.player.step(input, dt);
      this.stridePhase += strideAdvance(this.player.state.vx, Math.abs(this.player.state.vx) * dt);
      this.accumulator -= dt;
      const duration = this.clip === 'double' ? 1.8
        : ['jump', 'jumpSlash', 'jumpThrow'].includes(this.clip) ? 1.35
        : this.clip === 'combo' || movingAttack || movingThrow ? 1.5
        : this.clip === 'throw' ? THROW.duration * 3 + 0.3
        : this.clip.startsWith('strike') ? 1.1 : Infinity;
      if (this.cycleTime >= duration || ((this.clip === 'hurt' || airHurt) && this.cycleTime >= 1.25)) { this.restart(); break; }
    }
  }

  private previewHurt() {
    if (this.clip !== 'hurt' && this.clip !== 'hurtAir') return null;
    return samplePlayerHurt((this.cycleTime - 0.29) * 1000, this.player.state.grounded);
  }

  private pose(): { key: keyof typeof CHARACTER; frame: number } {
    if (this.clip === 'wallSlide') return { key: 'wallSlide', frame: 0 };
    if (this.clip === 'throwWide' && this.cycleTime % RELEASE_PREVIEW_INTERVAL < THROW.releasePoseHold) {
      return { key: 'throwWide', frame: Math.floor(this.cycleTime / RELEASE_PREVIEW_INTERVAL) };
    }
    const state = this.player.state;
    const hurt = this.previewHurt();
    if (hurt) return { key: 'hurt', frame: hurt.frame };
    if (state.throwAction) {
      const frame = timedFrame(CHARACTER.throw.data.frames, state.throwAction.time * 1000 * THROW.playbackRate, false);
      return movingThrowPose(state, this.stridePhase, frame) ?? { key: 'throw', frame };
    }
    if (state.attack) {
      const frames = COMBO[state.attack.stage].frames;
      const frame = frames[timedFrame(frames, state.attack.time * 1000, false)].index;
      return jumpMeleePose(state, frame) ?? movingMeleePose(state.vx, state.grounded, this.stridePhase, frame, state.attack.facing) ?? { key: 'slash', frame };
    }
    if (!state.grounded || state.landTimer > 0) return { key: 'jump', frame: jumpFrame(state) };
    if (Math.abs(state.vx) > 8) return locomotionPose(state.vx, this.stridePhase);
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
    const offset = ['walk', 'run', 'walkSlash', 'runSlash', 'walkThrow', 'runThrow'].includes(this.clip) ? (this.player.state.x - 500) * this.facing : 0;
    for (let x = -32; x < 352; x += 32) context.fillRect(Math.round(x - offset % 32), 237, 24, 1);
    const state = this.player.state;
    const x = 144;
    const y = this.clip === 'wallSlide' ? 211 : state.y;
    const zoom = ['jump', 'double', 'jumpSlash', 'jumpThrow'].includes(this.clip) ? 1 : 2;
    const previewZoom = this.clip === 'hurtAir' ? 1 : zoom;
    context.save(); context.translate(x, 228); context.scale(previewZoom, previewZoom); context.translate(-x, -228);
    context.fillStyle = '#111727'; context.fillRect(x - 11, 228, 22, 3);
    const pose = this.pose();
    if (pose.key === 'wallSlide') {
      const { contact, anchor } = CHARACTER.wallSlide.data;
      const face = x + (contact.x - anchor.x) * this.facing;
      context.fillStyle = '#414052';
      context.fillRect(this.facing > 0 ? face - 29 : face, 133, 29, 95);
      context.fillStyle = '#676375';
      context.fillRect(this.facing > 0 ? face - 1 : face, 133, 1, 95);
    }
    const image = this.images.get(pose.key);
    if (image?.complete && image.naturalWidth) {
      const asset = CHARACTER[pose.key].data;
      const width = asset.frameWidth;
      context.imageSmoothingEnabled = false;
      const recoil = this.previewHurt()?.offset ?? 0;
      context.save(); context.translate(x - recoil * this.facing, y); context.scale(this.facing, 1);
      context.drawImage(image, pose.frame % asset.columns * width, Math.floor(pose.frame / asset.columns) * asset.frameHeight,
        width, 96, -width / 2, -92, width, 96);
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
