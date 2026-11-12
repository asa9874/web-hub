import Phaser from 'phaser';
import { LOGICAL_VIEW } from './game/cameraFraming.ts';
import './style.css';
import './ui/bossHealth.css';
import { GameInput } from './game/input.ts';
import { TrainingScene } from './game/TrainingScene.ts';
import { CharacterCodex } from './ui/characterCodex.ts';
import { DialogueUI } from './ui/dialogueUI.ts';
import { MapTransition } from './ui/mapTransition.ts';
import { PlayerHealthHUD } from './ui/playerHealthHUD.ts';
import { bindPauseVolume } from './ui/pauseVolume.ts';
import { VillageMusic } from './game/villageMusic.ts';
import { isRainyVillage, MAPS, selectedMap } from './game/maps.ts';
import type { GameMap, MapConnection } from './game/maps.ts';
import { TEST_BOSS } from './game/bossEncounter.ts';
import { LocationQuest } from './game/locationQuest.ts';
import type { QuestStage } from './game/locationQuest.ts';
import { QUEST_TEST_FLOOR } from './game/questTestFloor.ts';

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
const music = new VillageMusic();
function togglePause(): void { dialogue?.close(); scene?.setPaused(!scene.paused); }
const controls = new GameInput(element('game'), {
  pause: togglePause,
  reset: () => { dialogue?.close(); scene?.resetPlayer(); },
  blur: () => { dialogue?.close(); scene?.setPaused(true); },
  interact: () => scene?.enterPortal(),
  aimAt: position => scene?.aimAt(position) ?? null,
  blocked: () => transition.active || (codex?.isOpen ?? false) || (dialogue?.blocksGameplay ?? false) || document.activeElement?.id === 'map-select',
});

const help = element('help-panel');
const helpButton = element<HTMLButtonElement>('help-button');
const healthHUD = new PlayerHealthHUD(element('hp-track'), element('hp-current'), element('hp-max'));
const bossHUD = element('boss-health');
const bossPortrait = element<HTMLImageElement>('boss-portrait');
const bossFill = element('boss-health-fill');
const bossTrail = element('boss-health-trail');
const bossValue = element('boss-health-value');
element('boss-name').textContent = TEST_BOSS.name;
const bossTrack = element('boss-health-track');
bossTrack.setAttribute('aria-valuemin', '0');
bossTrack.setAttribute('aria-valuemax', String(TEST_BOSS.health));
function updateBoss(fill: number | null, health = TEST_BOSS.health, trailHealth = health): void {
  bossHUD.hidden = fill === null;
  const scale = (fill ?? 0) / TEST_BOSS.health;
  bossFill.style.transform = `scaleX(${health * scale})`;
  bossTrail.style.transform = `scaleX(${trailHealth * scale})`;
  const value = String(health);
  if (bossTrack.getAttribute('aria-valuenow') !== value) {
    bossTrack.setAttribute('aria-valuenow', value);
    bossValue.textContent = `${value}/${TEST_BOSS.health}`;
  }
}
const testZones = element('test-zones');
const quest = new LocationQuest(QUEST_TEST_FLOOR.triggers);
const showObjectivePreview = new URLSearchParams(window.location.search).get('objective') === 'preview';
const objectiveTracker = element('objective-tracker');
const objectivePreview = element('objective-preview');
const objectiveLive = element('objective-live');
const objectiveName = element('objective-name');
const objectiveCount = element('objective-count');
const objectiveHint = element('objective-hint');
objectiveName.textContent = QUEST_TEST_FLOOR.objective;

function updateObjective(stage: QuestStage): void {
  const accepted = stage !== 'available';
  objectiveTracker.hidden = !accepted && !showObjectivePreview;
  objectivePreview.hidden = accepted || !showObjectivePreview;
  objectiveLive.hidden = !accepted;
  objectiveCount.textContent = stage === 'active' ? '0/1' : '1/1';
  objectiveName.parentElement!.classList.toggle('objective-complete', stage === 'completed');
  objectiveHint.hidden = stage !== 'ready';
}
updateObjective(quest.stage);

const hud = {
  loading: element('loading'), hits: element('hits'), testZones,
  updateHealth: (current: number, instant?: boolean) => healthHUD.update(current, instant), updateObjective,
  hint: element('context-hint'), pause: element('pause-overlay'), help, helpButton,
  updateBoss, setBossPortrait: (src: string) => { bossPortrait.src = src; },
  pauseButton: element<HTMLButtonElement>('pause-button'), error: element('error'),
};
function createScene(map: GameMap, arrival?: MapConnection['arrival']): TrainingScene {
  const params = new URLSearchParams(location.search);
  const bossStart = params.get('bossStart') === 'trigger' ? 'trigger' : 'dialogue';
  return new TrainingScene(controls, hud, map, {
    arrival, onExit: exit => { void travelTo(exit); }, quest: map.id === 'plain' ? quest : undefined, bossStart,
    foxPreview: params.get('bossPreview') === 'fox',
    wideThrow: params.get('throwMotion') === 'wide',
    foxMotion: params.get('foxMotion') === 'walk' ? 'walk' : params.get('foxMotion') === 'idle' ? 'idle' : 'roam',
    onBossIntro: (portrait, complete) => dialogue?.openCinematic(TEST_BOSS.dialogue, { name: TEST_BOSS.name, portrait, complete }),
  });
}
function mapDisplayName(map: GameMap): string {
  return map.id === 'village' && isRainyVillage() ? '비 오는 달맞이 마을' : map.name;
}

function syncMapUI(): void {
  document.querySelector<HTMLElement>('.game-shell')!.dataset.map = scene.map.id;
  updateBoss(null);
  music.setInVillage(scene.map.id === 'village');
  const name = mapDisplayName(scene.map);
  element('pause-map-title').textContent = name;
  element<HTMLSelectElement>('map-select').value = scene.map.id === 'village' && isRainyVillage() ? 'village-rain' : scene.map.id;
  element('location-label').textContent = [...scene.map.zones].reverse().find(zone => scene.player.state.x >= zone.from)!.name;
  document.title = `설월 — ${name}`;
  element('context-hint').textContent = scene.map.id === 'village'
    ? `왼쪽 길 끝을 지나면 ${MAPS.plain.name}으로 이어집니다.`
    : scene.map.id === 'plain' ? '오른쪽 보스존 포탈은 E로 입장합니다. 길 끝은 달맞이 마을로 이어집니다.'
    : scene.map.id === 'boss' ? '왼쪽 포탈에서 E를 누르면 테스트 맵으로 돌아갑니다.'
    : '달빛이 닿는 곳까지, 가볍게 발을 옮겨보세요.';
  element('context-hint').classList.remove('quiet');
}
scene = createScene(selectedMap());
syncMapUI();
element('map-select').addEventListener('change', event => {
  const url = new URL(window.location.href);
  const selected = (event.target as HTMLSelectElement).value;
  url.searchParams.set('map', selected === 'village-rain' ? 'village' : selected);
  if (selected === 'village-rain') url.searchParams.set('weather', 'rain');
  else url.searchParams.delete('weather');
  window.location.assign(url.href);
});

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  ...LOGICAL_VIEW,
  backgroundColor: '#1a2032',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  banner: false,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [scene],
  input: { keyboard: false },
});
bindPauseVolume(element<HTMLInputElement>('music-volume'), element<HTMLOutputElement>('music-volume-value'),
  volume => music.setVolume(volume));
const effectsVolume = element<HTMLInputElement>('effects-volume');
bindPauseVolume(effectsVolume, element<HTMLOutputElement>('effects-volume-value'), volume => {
  const sound = game.sound;
  if (sound instanceof Phaser.Sound.WebAudioSoundManager) {
    // Apply to the current audio clock, including after earlier sounds have played.
    sound.masterVolumeNode.gain.setValueAtTime(volume, sound.context.currentTime);
  } else sound.setVolume(volume);
});
let previewTimer = 0;
effectsVolume.addEventListener('input', () => {
  window.clearTimeout(previewTimer);
  previewTimer = window.setTimeout(() => { if (scene.paused) scene.playUiSound(); }, 120);
});

async function travelTo(exit: MapConnection): Promise<void> {
  if (transition.active) return;
  music.setInVillage(false);
  dialogue?.close();
  controls.clear();
  const hudElement = document.querySelector<HTMLElement>('.hud')!;
  hudElement.inert = true;
  testZones.inert = true;
  help.hidden = true;
  helpButton.setAttribute('aria-expanded', 'false');
  const boundary = 'side' in exit;
  try {
    await transition.run(mapDisplayName(MAPS[exit.destination]), async () => { if (boundary) await scene.walkOut(exit.side); }, async () => {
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
    }, async () => { if (boundary) await scene.walkIn(exit.arrival); });
  } catch (error) {
    element('error').hidden = false;
    element('error').textContent = `맵을 이동하지 못했어요. 새로고침해 주세요. ${String(error)}`;
  } finally {
    music.setInVillage(scene.map.id === 'village');
    scene.traveling = false;
    controls.clear();
    hudElement.inert = false;
    testZones.inert = false;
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
function onUiClick(id: string, action: () => void): void {
  element(id).addEventListener('click', () => { scene.playUiSound(); action(); });
}
onUiClick('codex-button', () => codex.open());

onUiClick('help-button', () => {
  help.hidden = !help.hidden;
  helpButton.setAttribute('aria-expanded', String(!help.hidden));
  if (!help.hidden) help.scrollIntoView({ block: 'nearest' });
});
onUiClick('pause-button', togglePause);
onUiClick('resume-button', () => scene.setPaused(false));
onUiClick('reset-button', () => scene.resetPlayer());
document.addEventListener('visibilitychange', () => { if (document.hidden) { dialogue?.close(); scene.setPaused(true); } });
window.addEventListener('error', event => {
  const error = element('error');
  error.hidden = false;
  error.textContent = `게임을 실행하는 중 문제가 생겼어요. ${event.message}`;
});
