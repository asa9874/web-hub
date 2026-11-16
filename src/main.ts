import Phaser from 'phaser';
import { Arena, HEIGHT, WIDTH } from './game/Arena';
import type { Action, ArenaUI } from './game/Arena';
import './style.css';

const element = (id: string) => document.getElementById(id)!;
const stage = element('stage');
const hearts = element('hearts');
const score = element('score');
const hud = element('hud');
const result = element('result');
const resultTitle = element('result-title');
const loading = element('loading');
const replay = element('replay');

const ui: ArenaUI = {
  reset(max) {
    result.hidden = true;
    loading.hidden = true;
    hud.hidden = false;
    score.textContent = '0 / 1';
    score.parentElement?.classList.remove('cleared');
    hearts.replaceChildren(...Array.from({ length: max }, () => {
      const heart = document.createElement('i');
      heart.className = 'heart full';
      heart.setAttribute('aria-hidden', 'true');
      return heart;
    }));
    hearts.setAttribute('aria-label', `체력 ${max} / ${max}`);
  },
  health(hp, max) {
    hearts.setAttribute('aria-label', `체력 ${hp} / ${max}`);
    const spent = hearts.children[hp];
    spent.className = 'heart empty spent';
  },
  cleared() {
    score.textContent = '1 / 1';
    score.parentElement?.classList.add('cleared');
  },
  result(won) {
    resultTitle.textContent = won ? '신사를 지켰어요' : '달빛이 저물었어요';
    result.hidden = false;
    replay.focus({ preventScroll: true });
  },
  error() {
    loading.textContent = '게임 그림을 불러오지 못했습니다. 페이지를 새로고침해 주세요.';
  },
};

const held = new Map<string, Action>();
const pressed = new Set<Action>();
const moveKeys: Partial<Record<string, Action>> = {
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyW: 'jump', ArrowUp: 'jump', Space: 'jump',
  KeyJ: 'attack', KeyX: 'attack',
  KeyK: 'throw',
};
const input = {
  held(action: Action) {
    for (const current of held.values()) {
      if (current === action) return true;
    }
    return false;
  },
  take: (action: Action) => pressed.delete(action),
};
const press = (token: string, action: Action) => {
  if (held.has(token)) return;
  held.set(token, action);
  pressed.add(action);
  void arena.activateAudio();
};
const resetInput = () => {
  held.clear();
  pressed.clear();
};

const arena = new Arena(input, ui);
const restart = () => {
  resetInput();
  stage.focus({ preventScroll: true });
  if (!arena.sys.isActive() || arena.status === 'error') return;
  arena.audio?.stopEffects();
  void arena.activateAudio().then(() => arena.audio?.play('click'));
  arena.scene.restart();
};

window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const action = moveKeys[event.code];
  if (event.code === 'Space' && event.target instanceof Element && event.target.closest('button')) return;
  if (event.code === 'KeyR' && !event.repeat) restart();
  if (event.code === 'KeyM' && !event.repeat && arena.audio?.toggleMute() === false) void arena.activateAudio();
  if (!action) return;
  event.preventDefault();
  if (!event.repeat && result.hidden) press(event.code, action);
});
window.addEventListener('keyup', event => held.delete(event.code));
window.addEventListener('blur', resetInput);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) resetInput();
});

replay.addEventListener('click', restart);

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: '#f2eee8',
  scale: { mode: Phaser.Scale.RESIZE },
  render: { antialias: true, roundPixels: false },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 1510 }, fps: 60, fixedStep: true, debug: false },
  },
  input: { keyboard: false, mouse: false, touch: false },
  scene: [arena],
});
