import Phaser from 'phaser';
import { Arena } from './game/Arena';
import { GAME_VIEW, START_REGION_ID, WORLD_REGIONS } from './game/maps/world';
import type { Action, ArenaUI } from './game/Arena';
import type { MapTravel } from './game/MapTravel';
import { Dialogue } from './ui/Dialogue';
import { WorldMap } from './ui/WorldMap';
import { RoomSlide } from './ui/RoomSlide';
import { BossSelect } from './ui/BossSelect';
import { AimGuide } from './ui/AimGuide';
import { BOSS_BATTLE_MODE, bossChallenge } from './game/bossChallenges';
import type { BossChallengeId } from './game/bossChallenges';
import './style.css';

const element = (id: string) => document.getElementById(id)!;
const stage = element('stage');
const game = element('game');
const aimGuide=new AimGuide(game);
const roomSlide = new RoomSlide(stage);
let traveling = false;
const hearts = element('hearts');
const healthPortrait = element('health-portrait');
const score = element('score');
const objective = element('objective');
const hud = element('hud');
const bossHud = element('boss-hud');
const bossName = element('boss-name');
const bossCount = element('boss-count');
const bossMeter = element('boss-meter');
const bossGlint = element('boss-glint');
const bossSparks = element('boss-sparks');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const result = element('result');
const loading = element('loading');
const replay = element('replay');
const deathScreen = element('death-screen');
const deathFigure = element('death-figure');
const rewind = document.querySelector<HTMLButtonElement>('#rewind')!;
const giveUp = document.querySelector<HTMLButtonElement>('#give-up')!;
const titleScreen = element('title-screen');
const start = document.querySelector<HTMLButtonElement>('#start')!;
const bossMenu = element('boss-menu');
const resultBossSelect = element('result-boss-select');
const bossSelect = new BossSelect(titleScreen, start);
let selectedBoss: BossChallengeId = 'nekotama';
let startingBattle = false;
stage.classList.toggle('boss-battle-mode', BOSS_BATTLE_MODE);

let bossHitAnimations: Animation[] = [];
let portraitHit: Animation | undefined;
let rewindAnimation: Animation | undefined;

const setBossHealth = (hp: number, max: number) => {
  bossHud.style.setProperty('--boss-life', String(hp / max));
  bossMeter.setAttribute('aria-valuenow', String(hp));
  bossCount.textContent = `${hp} / ${max}`;
};

const hideBossHealth = () => {
  for (const animation of bossHitAnimations) animation.cancel();
  bossHitAnimations = [];
  bossHud.hidden = true;
  bossHud.classList.remove('arriving', 'awakened', 'spear-form', 'blood-winged', 'ink-dragon', 'paper-realm', 'memory-realm','black-thunder');
};

const ui: ArenaUI = {
  reset(max, hp = max) {
    worldMap.close(true);
    worldMap.setLocation(arena.regionId);
    dialogue.cancel();
    hideBossHealth();
    portraitHit?.cancel();
    rewindAnimation?.cancel();
    rewindAnimation = undefined;
    rewind.disabled = giveUp.disabled = false;
    stage.classList.remove('life-ended', 'blood-realm');
    result.hidden = true;
    deathScreen.hidden = titleScreen.hidden = true;
    loading.hidden = true;
    hud.hidden = false;
    objective.hidden = BOSS_BATTLE_MODE || arena.regionId !== 'shrine';
    bossMenu.hidden = !BOSS_BATTLE_MODE;
    game.inert = false;
    score.textContent = '0 / 1';
    objective.classList.remove('cleared');
    hearts.replaceChildren(...Array.from({ length: max }, (_, index) => {
      const heart = document.createElement('i');
      heart.className = index < hp ? 'heart full' : 'heart empty';
      heart.setAttribute('aria-hidden', 'true');
      return heart;
    }));
    hearts.setAttribute('aria-label', `체력 ${hp} / ${max}`);
  },
  travel(request) { travelTo(request); },
  health(hp, max) {
    hearts.setAttribute('aria-label', `체력 ${hp} / ${max}`);
    const spent = hearts.children[hp];
    spent.className = 'heart empty spent';
    if (hp === 0) stage.classList.add('life-ended');
    portraitHit?.cancel();
    if (!reducedMotion.matches) {
      portraitHit = healthPortrait.animate([
        { transform: 'translateX(-2px) rotate(-7deg) scale(1.1)', filter: 'brightness(1.28)' },
        { transform: 'translateX(1px) rotate(3deg) scale(.96)', offset: .32 },
        { transform: 'none', filter: 'none' },
      ], { duration: 310, easing: 'ease-out' });
    }
  },
  cleared() {
    score.textContent = '1 / 1';
    objective.classList.add('cleared');
  },
  bossAppeared(name, max, introMs, phase = 1, theme) {
    bossName.textContent = name;
    bossMeter.setAttribute('aria-valuemax', String(max));
    setBossHealth(max, max);
    bossHud.style.setProperty('--boss-intro-time', `${introMs}ms`);
    bossHud.classList.toggle('awakened', phase === 2);
    bossHud.classList.toggle('ink-dragon', theme === 'ink-dragon');
    bossHud.classList.toggle('paper-realm', theme === 'paper');
    bossHud.classList.toggle('memory-realm', theme === 'memory');
    bossHud.classList.toggle('spear-form', phase === 3 && theme !== 'memory' && theme !== 'black-thunder');
    bossHud.classList.toggle('black-thunder',theme==='black-thunder'&&phase===3);
    bossHud.classList.add('arriving');
    bossHud.hidden = false;
  },
  bossHealth(hp, max) {
    const previous = Number(bossMeter.getAttribute('aria-valuenow'));
    bossHud.classList.remove('arriving');
    setBossHealth(hp, max);
    for (const animation of bossHitAnimations) animation.cancel();
    bossHitAnimations = [];
    if (reducedMotion.matches) return;

    bossHud.style.setProperty('--boss-damage', String((previous - hp) / max));
    bossHitAnimations = [
      bossMeter.animate([
        { transform: 'translate(-3px, 1px) scaleY(1.21)', filter: 'brightness(1.32)' },
        { transform: 'translate(2px, -1px) scaleY(.89)', offset: .23 },
        { transform: 'translateX(-1px) scaleY(1.05)', offset: .52 },
        { transform: 'none', filter: 'none' },
      ], { duration: 240, easing: 'ease-out' }),
      bossGlint.animate([
        { opacity: 1, transform: 'scaleX(.22)' },
        { opacity: .9, transform: 'scaleX(1)', offset: .26 },
        { opacity: 0, transform: 'scaleX(1)' },
      ], { duration: 260, easing: 'ease-out' }),
      bossSparks.animate([
        { opacity: .9, transform: 'scale(.25)' },
        { opacity: .85, transform: 'scale(.9) translateY(-3px)', offset: .24 },
        { opacity: 0, transform: 'scale(1.42) translate(7px, -8px)' },
      ], { duration: 355, easing: 'cubic-bezier(.17,.63,.32,1)' }),
    ];
  },
  bossBloodAwakened() {
    bossName.textContent = '네코타마 · 핏빛 날개';
    bossHud.classList.add('blood-winged');
    stage.classList.add('blood-realm');
  },
  bossCleared() {
    hideBossHealth();
    result.hidden = true;
    stage.focus({ preventScroll: true });
  },
  dialogue(lines) {
    dialogue.play(lines);
  },
  result(won, direction) {
    hideBossHealth();
    bossMenu.hidden = true;
    resetInput();
    if (won) {
      if (BOSS_BATTLE_MODE) element('result-title').textContent = `${bossChallenge(selectedBoss).name} 격파`;
      result.hidden = false;
      resultBossSelect.hidden = !BOSS_BATTLE_MODE;
      replay.focus({ preventScroll: true });
    } else {
      hud.hidden = true;
      deathFigure.classList.toggle('flipped', direction < 0);
      deathScreen.hidden = false;
      rewind.focus({ preventScroll: true });
    }
  },
  error() {
    startingBattle = false;
    bossMenu.hidden = !BOSS_BATTLE_MODE;
    loading.textContent = '게임 그림을 불러오지 못했습니다. 페이지를 새로고침해 주세요.';
  },
};

const held = new Map<string, Action>();
const pressed = new Set<Action>();
const physicalKeys = new Set<string>();
const mouseLeft = 'MouseLeft';
const mouseRight = 'MouseRight';
let pointer: { x: number; y: number } | undefined;
let pointerOverCanvas=false;
const moveKeys: Partial<Record<string, Action>> = {
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ArrowDown: 'down', KeyS: 'down',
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
  pointer: () => pointer,
};
const press = (token: string, action: Action) => {
  if (held.has(token)) return;
  held.set(token, action);
  pressed.add(action);
  void arena.activateAudio();
};
const resetInput = (clearPhysical = true) => {
  held.clear();
  pressed.clear();
  pointer = undefined;
  pointerOverCanvas=false;
  aimGuide.clear();
  if (clearPhysical) physicalKeys.clear();
};

const areas: Record<string, Arena> = Object.fromEntries(WORLD_REGIONS.map(region =>
  [region.id, new Arena(input, ui, region.id, BOSS_BATTLE_MODE)]));
let arena = areas[START_REGION_ID];
const dialogueBand = document.querySelector<HTMLElement>('.dialogue-band')!;
const dialogue = new Dialogue({
  root: element('dialogue'),
  speaker: element('dialogue-speaker'),
  text: element('dialogue-text'),
  readable: element('dialogue-readable'),
  next: document.querySelector<HTMLButtonElement>('#dialogue-next')!,
}, {
  open() {
    resetInput();
    stage.classList.add('conversing');
    updateDialogueLayout();
    arena.scene.pause();
  },
  close() {
    resetInput();
    stage.classList.remove('conversing');
    updateDialogueLayout();
    if (arena.sys.isPaused()) arena.scene.resume();
    stage.focus({ preventScroll: true });
  },
  advance() {
    arena.audio?.play('click', { strength: .35 });
  },
});
let mapPausedScene = false;
const worldMap = new WorldMap(stage, START_REGION_ID, {
  position: () => arena.mapPosition(),
  canOpen: () => !BOSS_BATTLE_MODE && !traveling && (arena.status === 'playing' || arena.status === 'won'),
  open() {
    resetInput();
    dialogue.pause();
    mapPausedScene = !dialogue.active && arena.sys.isActive();
    if (mapPausedScene) arena.scene.pause();
  },
  close() {
    resetInput();
    dialogue.resume();
    if (mapPausedScene) arena.scene.resume();
    mapPausedScene = false;
  },
  sound() {
    void arena.activateAudio().then(() => arena.audio?.play('click', { strength: .45 }));
  },
});
worldMap.setEnabled(!BOSS_BATTLE_MODE);
async function travelTo(request: MapTravel) {
  if (BOSS_BATTLE_MODE) return;
  const destination = Object.values(areas).find(area => area.regionId === request.to);
  if (traveling || !destination || arena.regionId !== request.from || !arena.canExitRoom(request.direction)) return;
  const source = arena;
  traveling = true;
  resetInput(false);
  worldMap.close(true);
  dialogue.cancel();
  source.holdForTravel();
  source.scene.pause();
  let activated = false;
  const activate = () => new Promise<void>(resolve => {
    destination.holdForTravel();
    destination.events.once(destination.sys.isSleeping() ? Phaser.Scenes.Events.WAKE : Phaser.Scenes.Events.CREATE, () => resolve());
    destination.audio = source.audio;
    arena = destination;
    // Capture can finish before the queued pause runs; resume must precede sleep in the same queue.
    source.scene.resume();
    source.scene.sleep();
    source.scene.run(destination.sys.settings.key, request);
    activated = true;
  });
  try {
    const before = await roomSlide.capture(source, true);
    roomSlide.begin(before, request.direction);
    const hold = new Promise<void>(resolve => window.setTimeout(resolve, 90));
    await activate();
    destination.scene.pause();
    const after = await roomSlide.capture(destination);
    await hold;
    await roomSlide.play(after, request.direction);
  } catch {
    // If a renderer cannot capture its frame, enter the neighbor without an overlay.
    if (!activated) await activate();
  } finally {
    roomSlide.clear();
    destination.releaseAfterTravel();
    if (destination.sys.isPaused()) destination.scene.resume();
    resetInput(false);
    for (const code of physicalKeys) {
      const action = moveKeys[code];
      if (action === 'left' || action === 'right') held.set(code, action);
    }
    traveling = false;
    stage.focus({ preventScroll: true });
  }
}

function updateDialogueLayout() {
  if (!arena.sys.isActive() && !arena.sys.isPaused()) return;
  if (arena.status === 'loading' || arena.status === 'error') return;
  // Reserve the dialogue's space so the speaker remains visible above it.
  game.style.bottom = dialogue.active ? `${dialogueBand.offsetHeight}px` : '0px';
  arena.scale.setParentSize(game.clientWidth, game.clientHeight);
  arena.drawAmbience();
}
const dialogueLayout = new ResizeObserver(updateDialogueLayout);
dialogueLayout.observe(stage);
dialogueLayout.observe(dialogueBand);

const restart = () => {
  if (BOSS_BATTLE_MODE) { startBossBattle(selectedBoss); return; }
  if (traveling) return;
  dialogue.cancel();
  resetInput();
  stage.focus({ preventScroll: true });
  if ((!arena.sys.isActive() && !arena.sys.isPaused()) || arena.status === 'error') return;
  arena.audio?.stopEffects();
  void arena.activateAudio().then(() => arena.audio?.play('click'));
  const control = arena.scene;
  for (const area of Object.values(areas)) control.stop(area.sys.settings.key);
  arena = areas[START_REGION_ID];
  control.start(arena.sys.settings.key);
};

function showBossSelection() {
  if (startingBattle) return;
  resetInput();
  worldMap.close(true);
  dialogue.cancel();
  arena.audio?.stopAll();
  for (const area of Object.values(areas)) engine.scene.stop(area.sys.settings.key);
  portraitHit?.cancel(); rewindAnimation?.cancel(); rewindAnimation = undefined;
  rewind.disabled = giveUp.disabled = false;
  hideBossHealth();
  stage.classList.remove('life-ended', 'blood-realm');
  loading.hidden = result.hidden = deathScreen.hidden = hud.hidden = bossMenu.hidden = true;
  game.inert = true;
  bossSelect.open(selectedBoss);
}

function startBossBattle(id: BossChallengeId) {
  if (startingBattle || traveling) return;
  startingBattle = true; selectedBoss = id;
  resetInput(); dialogue.cancel(); worldMap.close(true);
  const audio = arena.audio;
  audio?.stopEffects();
  // Unlock from the button/key gesture, including the first load before Arena exists.
  if (engine.sound instanceof Phaser.Sound.WebAudioSoundManager) void engine.sound.context.resume();
  for (const area of Object.values(areas)) engine.scene.stop(area.sys.settings.key);
  engine.scene.stop('boss-lobby');
  arena = areas[bossChallenge(id).regionId];
  if (audio) arena.audio = audio;
  bossSelect.close();
  result.hidden = deathScreen.hidden = hud.hidden = bossMenu.hidden = true;
  loading.textContent = `${bossChallenge(id).name}에게 향하는 중…`;
  loading.hidden = false;
  game.inert = false;
  arena.events.once(Phaser.Scenes.Events.CREATE, () => {
    startingBattle = false;
    if (arena.status === 'error') return;
    void arena.activateAudio();
    stage.focus({ preventScroll: true });
  });
  engine.scene.start(arena.sys.settings.key);
}

const rewindRound = () => {
  if (rewindAnimation) return;
  if (reducedMotion.matches) {
    restart();
    return;
  }
  rewind.disabled = giveUp.disabled = true;
  rewindAnimation = deathScreen.animate([
    { opacity: 1, filter: 'none' },
    { opacity: 1, filter: 'brightness(.55)', offset: .62 },
    { opacity: 0, filter: 'brightness(.4)' },
  ], { duration: 370, easing: 'cubic-bezier(.28,.03,.42,1)', fill: 'forwards' });
  void rewindAnimation.finished.then(restart, () => {});
};

window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  physicalKeys.add(event.code);
  if (BOSS_BATTLE_MODE && (!titleScreen.hidden || startingBattle)) return;
  if (traveling) return;
  if (BOSS_BATTLE_MODE && event.code === 'Escape' && !event.repeat && !dialogue.active) {
    event.preventDefault(); showBossSelection(); return;
  }
  if (event.code === 'KeyR' && !event.repeat) {
    event.preventDefault();
    if (deathScreen.hidden) restart();
    else rewindRound();
    return;
  }
  if (dialogue.active) {
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) {
        void arena.activateAudio();
        dialogue.advance();
      }
    } else if (event.code === 'Tab') {
      event.preventDefault();
      element('dialogue').focus({ preventScroll: true });
    }
    return;
  }
  const action = moveKeys[event.code];
  if (event.code === 'Space' && event.target instanceof Element && event.target.closest('button')) return;
  if (event.code === 'KeyV' && !event.repeat && arena.audio?.toggleMute() === false &&
      (arena.status === 'playing' || arena.status === 'won')) {
    void arena.activateAudio();
  }
  if (!action) return;
  event.preventDefault();
  if (!event.repeat && arena.status === 'playing') press(event.code, action);
});
window.addEventListener('keyup', event => { held.delete(event.code); physicalKeys.delete(event.code); });
game.addEventListener('mousedown', event => {
  if ((event.button !== 0 && event.button !== 2) || !titleScreen.hidden || startingBattle || traveling || dialogue.active || worldMap.active || arena.status !== 'playing' ||
      !(event.target instanceof HTMLCanvasElement)) return;
  event.preventDefault();
  pointer = { x: event.clientX, y: event.clientY };
  pointerOverCanvas=true;
  press(event.button === 2 ? mouseRight : mouseLeft, event.button === 2 ? 'dodge' : 'aimThrow');
  updateAimGuide();
});
game.addEventListener('contextmenu', event => {
  if (event.target instanceof HTMLCanvasElement) event.preventDefault();
});
window.addEventListener('mousemove', event => {
  pointerOverCanvas=event.target instanceof HTMLCanvasElement&&game.contains(event.target);
  if (titleScreen.hidden && !startingBattle && !dialogue.active && !worldMap.active && arena.status === 'playing' &&
      (event.target instanceof HTMLCanvasElement || held.has(mouseLeft) || held.has(mouseRight))) {
    pointer = { x: event.clientX, y: event.clientY };
  }
  if (!(event.buttons & 1)) held.delete(mouseLeft);
  if (!(event.buttons & 2)) held.delete(mouseRight);
  updateAimGuide();
});
game.addEventListener('mouseleave',()=>{pointerOverCanvas=false;aimGuide.clear();});
window.addEventListener('mouseup', event => {
  if (event.button !== 0 && event.button !== 2) return;
  if (!held.delete(event.button === 2 ? mouseRight : mouseLeft)) return;
  pointer = { x: event.clientX, y: event.clientY };
  updateAimGuide();
});
window.addEventListener('blur', () => resetInput());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) resetInput();
});

replay.addEventListener('click', restart);
rewind.addEventListener('click', rewindRound);
giveUp.addEventListener('click', () => {
  if (BOSS_BATTLE_MODE) { showBossSelection(); return; }
  resetInput();
  arena.audio?.stopAll();
  deathScreen.hidden = true;
  titleScreen.hidden = false;
  start.focus({ preventScroll: true });
});
start.addEventListener('click', () => BOSS_BATTLE_MODE ? startBossBattle(bossSelect.selected) : restart());
bossMenu.addEventListener('click', showBossSelection);
resultBossSelect.addEventListener('click', showBossSelection);

class BossLobby extends Phaser.Scene {
  constructor() { super('boss-lobby'); }
  create() { showBossSelection(); }
}
const lobby = new BossLobby();
const engine = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_VIEW.width,
  height: GAME_VIEW.height,
  backgroundColor: '#f2eee8',
  scale: { mode: Phaser.Scale.RESIZE },
  render: { antialias: true, roundPixels: false },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 1510 }, fps: 60, fixedStep: true, debug: false },
  },
  input: { keyboard: false, mouse: false, touch: false },
  scene: BOSS_BATTLE_MODE ? [lobby, ...Object.values(areas)] : Object.values(areas),
});
function updateAimGuide(){
  const active=pointerOverCanvas&&titleScreen.hidden&&!startingBattle&&!traveling&&!dialogue.active&&!worldMap.active&&arena.status==='playing'&&!document.hidden;
  aimGuide.draw(active?pointer:undefined,active?arena.aimOrigin():undefined,held.has(mouseLeft));
}
engine.events.on(Phaser.Core.Events.POST_RENDER,updateAimGuide);
