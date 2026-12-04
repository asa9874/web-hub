import Phaser from 'phaser';
import { BUSES, BUS_NAMES, CUES, DEFAULT_LEVELS, LOOPS, LOOP_IDS, MAX_SHOT_VOICES } from './audio/catalog';
import type { Bus, CueId, LoopId } from './audio/catalog';
import { SFXManager, preloadAudio } from './audio/SFXManager';
import './soundboard.css';

const controls = document.querySelector<HTMLFieldSetElement>('#board-controls')!;
const status = document.querySelector<HTMLParagraphElement>('#status')!;
const voiceCount = document.querySelector<HTMLOutputElement>('#voice-count')!;
const levels = document.querySelector('#levels')!;
const cues = document.querySelector('#cues')!;
const loops = document.querySelector('#loops')!;
const loopButtons = new Map<LoopId, HTMLButtonElement>();

function button(label: string) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  return element;
}

function createCard(label: string, category: string) {
  const card = document.createElement('article');
  const heading = document.createElement('h3');
  heading.textContent = label;
  const detail = document.createElement('p');
  detail.textContent = category;
  const actions = document.createElement('div');
  actions.className = 'card-actions';
  card.append(heading, detail, actions);
  return { card, actions };
}

function setupBoard(audio: SFXManager) {
  const sliders = new Map<Bus, HTMLInputElement>();
  for (const bus of BUSES) {
    const label = document.createElement('label');
    const name = document.createElement('span');
    name.textContent = BUS_NAMES[bus];
    const output = document.createElement('output');
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.id = `level-${bus}`;
    slider.setAttribute('aria-label', BUS_NAMES[bus]);
    output.htmlFor = slider.id;
    slider.value = String(Math.round(audio.getLevel(bus) * 100));
    output.value = slider.value + '%';
    slider.addEventListener('input', () => {
      audio.setLevel(bus, Number(slider.value) / 100);
      output.value = slider.value + '%';
    });
    slider.addEventListener('change', () => audio.saveLevels());
    sliders.set(bus, slider);
    label.append(name, output, slider);
    levels.append(label);
  }

  for (const id of Object.keys(CUES) as CueId[]) {
    const cue = CUES[id];
    const category = [BUS_NAMES[cue.bus], cue.layers.length > 1 ? `${cue.layers.length}개 레이어` : null].filter(Boolean).join(' · ');
    const { card, actions } = createCard(cue.label, category);
    const play = button('재생');
    play.setAttribute('aria-label', cue.label + ' 재생');
    const variant = document.createElement('select');
    variant.setAttribute('aria-label', cue.label + ' 테이크');
    if (cue.count > 1) {
      variant.add(new Option('무작위', '0'));
      for (let i = 1; i <= cue.count; i++) variant.add(new Option(`테이크 ${i}`, String(i)));
      actions.append(variant);
    }
    play.addEventListener('click', async () => {
      if (!await audio.unlock()) {
        status.textContent = '브라우저에서 소리를 시작할 수 없습니다.';
        return;
      }
      const played = audio.play(id, { variant: Number(variant.value) || undefined });
      status.textContent = played
        ? `${cue.label} · 테이크 ${played} / ${cue.count}`
        : `${cue.label} 재생 대기 중 · 재생 제한 또는 파일 상태를 확인하세요.`;
    });
    actions.append(play);
    cues.append(card);
  }

  for (const id of LOOP_IDS) {
    const { label } = LOOPS[id];
    const { card, actions } = createCard(label, BUS_NAMES[id]);
    const play = button('반복 재생');
    play.setAttribute('aria-label', label + ' 반복 재생');
    play.setAttribute('aria-pressed', 'false');
    loopButtons.set(id, play);
    play.addEventListener('click', async () => {
      if (play.getAttribute('aria-pressed') === 'true') {
        audio.stopLoop(id);
        setLoopState(play, false);
        status.textContent = label + ' 정지';
        return;
      }
      const started = await audio.unlock() && audio.startLoop(id);
      setLoopState(play, started);
      status.textContent = label + (started ? ' 반복 재생 중' : ' 재생 불가');
    });
    actions.append(play);
    loops.append(card);
  }

  document.querySelector('#reset-levels')!.addEventListener('click', () => {
    for (const [bus, slider] of sliders) {
      slider.value = String(Math.round(DEFAULT_LEVELS[bus] * 100));
      slider.dispatchEvent(new Event('input'));
    }
    audio.saveLevels();
    status.textContent = '기본 볼륨으로 되돌렸습니다.';
  });
  document.querySelector('#stop')!.addEventListener('click', () => {
    audio.stopAll();
    for (const play of loopButtons.values()) setLoopState(play, false);
    status.textContent = '모든 재생을 정지했습니다.';
  });
  controls.disabled = false;
}

function setLoopState(play: HTMLButtonElement, on: boolean) {
  play.setAttribute('aria-pressed', String(on));
  play.textContent = on ? '정지' : '반복 재생';
}

class Soundboard extends Phaser.Scene {
  private audio?: SFXManager;
  private readonly missing = new Set<string>();

  preload() {
    this.load.on('loaderror', (file: Phaser.Loader.File) => this.missing.add(file.key));
    preloadAudio(this);
  }

  create() {
    this.audio = new SFXManager(this.sound, this.cache.audio);
    setupBoard(this.audio);
    status.textContent = this.missing.size
      ? `${this.missing.size}개 파일을 불러오지 못했습니다.`
      : '재생할 효과음을 선택하세요.';
  }

  update() {
    const text = `${this.audio?.activeVoices ?? 0} / ${MAX_SHOT_VOICES + LOOP_IDS.length}`;
    if (voiceCount.value !== text) voiceCount.value = text;
  }
}

new Phaser.Game({
  type: Phaser.HEADLESS,
  width: 1,
  height: 1,
  input: { keyboard: false, mouse: false, touch: false },
  scene: [Soundboard],
});
