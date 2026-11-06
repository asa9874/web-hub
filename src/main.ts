import Phaser from 'phaser';
import './style.css';
import { GameInput } from './game/input.ts';
import { TrainingScene } from './game/TrainingScene.ts';
import { CharacterCodex } from './ui/characterCodex.ts';
import { DialogueUI } from './ui/dialogueUI.ts';

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing game UI element ${id}`);
  return found as T;
}

let scene: TrainingScene;
let codex: CharacterCodex;
let dialogue: DialogueUI | undefined;
let pausedBeforeCodex = false;
function togglePause(): void { dialogue?.close(); scene?.setPaused(!scene.paused); }
const controls = new GameInput({
  pause: togglePause,
  reset: () => { dialogue?.close(); scene?.resetPlayer(); },
  blur: () => { dialogue?.close(); scene?.setPaused(true); },
  blocked: () => (codex?.isOpen ?? false) || (dialogue?.blocksGameplay ?? false) || document.activeElement?.id === 'map-select',
});

const help = element('help-panel');
const helpButton = element<HTMLButtonElement>('help-button');
scene = new TrainingScene(controls, {
  loading: element('loading'), action: element('action'), hits: element('hits'),
  hint: element('context-hint'), pause: element('pause-overlay'), help, helpButton,
  pauseButton: element<HTMLButtonElement>('pause-button'), error: element('error'),
});
element('map-title').textContent = scene.map.name;
element('pause-map-title').textContent = scene.map.name;
element<HTMLSelectElement>('map-select').value = scene.map.id;
document.title = `설월 — ${scene.map.name}`;
if (scene.map.id === 'village') element('context-hint').textContent = '등불을 따라, 물길 너머의 야시장까지 걸어보세요.';
element('map-select').addEventListener('change', event => {
  const url = new URL(window.location.href);
  url.searchParams.set('map', (event.target as HTMLSelectElement).value);
  window.location.assign(url.href);
});

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 640,
  height: 360,
  backgroundColor: '#1a2032',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  banner: false,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [scene],
  audio: { noAudio: true },
  input: { keyboard: false },
});

codex = new CharacterCodex(
  () => { dialogue?.close(); pausedBeforeCodex = scene.paused; scene.setPaused(true); },
  () => { controls.clear(); scene.setPaused(pausedBeforeCodex || document.hidden); },
);

dialogue = new DialogueUI({
  context: () => scene.dialogueContext(),
  setActive: value => scene.setDialogueActive(value),
  setTalking: value => { scene.npcTalking = value; },
  available: () => !codex.isOpen && !document.hidden,
});
element('codex-button').addEventListener('click', () => codex.open());
element('pause-codex-button').addEventListener('click', () => codex.open());

helpButton.addEventListener('click', () => {
  help.hidden = !help.hidden;
  helpButton.setAttribute('aria-expanded', String(!help.hidden));
});
element('pause-button').addEventListener('click', togglePause);
element('resume-button').addEventListener('click', () => scene.setPaused(false));
element('reset-button').addEventListener('click', () => scene.resetPlayer());
document.addEventListener('visibilitychange', () => { if (document.hidden) { dialogue?.close(); scene.setPaused(true); } });
window.addEventListener('error', event => {
  const error = element('error');
  error.hidden = false;
  error.textContent = `게임을 실행하는 중 문제가 생겼어요. ${event.message}`;
});
