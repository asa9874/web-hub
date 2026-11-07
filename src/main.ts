import Phaser from 'phaser';
import './style.css';
import { GameInput } from './game/input.ts';
import { TrainingScene } from './game/TrainingScene.ts';
import { CharacterCodex } from './ui/characterCodex.ts';
import { DialogueUI } from './ui/dialogueUI.ts';
import { MapTransition } from './ui/mapTransition.ts';
import { PlayerHealthHUD } from './ui/playerHealthHUD.ts';
import { MAPS, selectedMap } from './game/maps.ts';
import type { GameMap, MapExit } from './game/maps.ts';

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing game UI element ${id}`);
  return found as T;
}

let scene: TrainingScene;
let codex: CharacterCodex;
let dialogue: DialogueUI | undefined;
let pausedBeforeCodex = false;
const transition = new MapTransition(document.querySelector<HTMLElement>('.game-shell')!);
function togglePause(): void { dialogue?.close(); scene?.setPaused(!scene.paused); }
const controls = new GameInput({
  pause: togglePause,
  reset: () => { dialogue?.close(); scene?.resetPlayer(); },
  blur: () => { dialogue?.close(); scene?.setPaused(true); },
  blocked: () => transition.active || (codex?.isOpen ?? false) || (dialogue?.blocksGameplay ?? false) || document.activeElement?.id === 'map-select',
});

const help = element('help-panel');
const helpButton = element<HTMLButtonElement>('help-button');
const healthHUD = new PlayerHealthHUD(element('hp-track'), element('hp-current'), element('hp-max'));
const healthTest = element('health-test');

const hud = {
  loading: element('loading'), action: element('action'), hits: element('hits'),
  updateHealth: (current: number, instant?: boolean) => healthHUD.update(current, instant),
  hint: element('context-hint'), pause: element('pause-overlay'), help, helpButton,
  pauseButton: element<HTMLButtonElement>('pause-button'), error: element('error'),
};
function createScene(map: GameMap, arrival?: MapExit['arrival']): TrainingScene {
  return new TrainingScene(controls, hud, map, { arrival, onExit: exit => { void travelTo(exit); } });
}
function syncMapUI(): void {
  element('map-title').textContent = scene.map.name;
  element('pause-map-title').textContent = scene.map.name;
  element<HTMLSelectElement>('map-select').value = scene.map.id;
  element('location-label').textContent = [...scene.map.zones].reverse().find(zone => scene.player.state.x >= zone.from)!.name;
  healthTest.hidden = scene.map.id !== 'plain';
  document.title = `설월 — ${scene.map.name}`;
  element('context-hint').textContent = scene.map.id === 'village'
    ? `왼쪽 길 끝을 지나면 ${MAPS.plain.name}으로 이어집니다.`
    : scene.map.id === 'plain' ? '오른쪽 길 끝은 달맞이 마을로 이어집니다.' : '달빛이 닿는 곳까지, 가볍게 발을 옮겨보세요.';
  element('context-hint').classList.remove('quiet');
}
scene = createScene(selectedMap());
syncMapUI();
function testHealth(amount: number): void {
  if (scene.map.id !== 'plain' || !scene.ready || scene.paused || transition.active) return;
  scene.player.changeHealth(amount);
  healthHUD.update(scene.player.state.hp);
}
element('test-heal').addEventListener('click', () => testHealth(10));
element('test-damage').addEventListener('click', () => testHealth(-10));
element('map-select').addEventListener('change', event => {
  const url = new URL(window.location.href);
  url.searchParams.set('map', (event.target as HTMLSelectElement).value);
  window.location.assign(url.href);
});

const game = new Phaser.Game({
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

async function travelTo(exit: MapExit): Promise<void> {
  if (transition.active) return;
  dialogue?.close();
  controls.clear();
  const hudElement = document.querySelector<HTMLElement>('.hud')!;
  hudElement.inert = true;
  healthTest.inert = true;
  help.hidden = true;
  helpButton.setAttribute('aria-expanded', 'false');
  try {
    await transition.run(MAPS[exit.destination].name, () => scene.walkOut(exit.side), async () => {
      const paused = scene.paused;
      const hp = scene.player.state.hp;
      game.scene.stop('TrainingGround');
      game.scene.remove('TrainingGround');
      scene = createScene(MAPS[exit.destination], exit.arrival);
      scene.player.state.hp = hp;
      scene.traveling = true;
      game.scene.add('TrainingGround', scene, false);
      const created = new Promise<void>(resolve => scene.events.once(Phaser.Scenes.Events.CREATE, resolve));
      game.scene.start('TrainingGround');
      await created;
      scene.setPaused(paused || document.hidden);
      syncMapUI();
      const url = new URL(location.href);
      url.searchParams.set('map', scene.map.id);
      history.replaceState(null, '', url);
    }, () => scene.walkIn(exit.arrival));
  } catch (error) {
    element('error').hidden = false;
    element('error').textContent = `맵을 이동하지 못했어요. 새로고침해 주세요. ${String(error)}`;
  } finally {
    scene.traveling = false;
    controls.clear();
    hudElement.inert = false;
    healthTest.inert = false;
  }
}

codex = new CharacterCodex(
  () => { dialogue?.close(); pausedBeforeCodex = scene.paused; scene.setPaused(true); },
  () => { controls.clear(); scene.setPaused(pausedBeforeCodex || document.hidden); },
);

dialogue = new DialogueUI({
  context: () => scene.dialogueContext(),
  setActive: value => scene.setDialogueActive(value),
  setTalking: value => { scene.npcTalking = value; },
  available: () => !transition.active && !codex.isOpen && !document.hidden,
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
