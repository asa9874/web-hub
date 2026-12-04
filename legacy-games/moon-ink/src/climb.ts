import Phaser from 'phaser';
import { ClimbMap } from './game/ClimbMap';
import { WorldMap } from './ui/WorldMap';
import './style.css';
import './climb.css';

const progress = document.getElementById('map-progress')!;
const scene = new ClimbMap(value => {
  progress.style.setProperty('--ascent', String(value));
});
new WorldMap(document.querySelector<HTMLElement>('.stage')!, 'moonrise', {
  canOpen: () => Boolean(document.getElementById('map-loading')!.hidden),
  open() { scene.clearInput(); scene.scene.pause(); },
  close() { scene.clearInput(); scene.scene.resume(); },
});
new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'map',
  backgroundColor: '#f2eee8',
  scale: { mode: Phaser.Scale.RESIZE },
  render: { antialias: true },
  input: { keyboard: false, mouse: false, touch: false },
  scene: [scene],
});
