import type Phaser from 'phaser';
import { cameraView } from './cameraFraming.ts';

const STAND_HEIGHT = 44;
const LABEL_HEIGHT = STAND_HEIGHT + 9;
const TITLE_HEIGHT = 100;
const PALETTES = {
  jade: { side: 0x426f68, top: 0x91c9ad, light: 0xd7ffe4, ink: 0x345c53 },
  rose: { side: 0x864d63, top: 0xda8fa3, light: 0xffcfda, ink: 0x773e56 },
  amber: { side: 0x846044, top: 0xe4b976, light: 0xffe6bc, ink: 0x73543f },
} as const;

interface Stand {
  offsetX: number;
  label: string;
  color: keyof typeof PALETTES;
  symbol?: '+' | '−';
  available?: () => boolean;
  press: () => void;
}

export interface TestZone {
  title?: string;
  titleHeight?: number;
  x: number;
  groundY: number;
  stands: readonly Stand[];
  notes?: readonly { offsetX: number; height: number; label: string }[];
}

interface Marker {
  node: HTMLElement;
  x: number;
  y: number;
  height?: number;
}

function drawStand(scene: Phaser.Scene, x: number, groundY: number, stand: Stand): Phaser.GameObjects.Graphics {
  scene.add.ellipse(x, groundY, 42, 7, 0x111622, 0.54).setDepth(2);
  const base = scene.add.graphics({ x, y: groundY }).setDepth(3);
  const paint = PALETTES[stand.color];
  base.fillStyle(0x292436); base.fillRect(-11, -37, 22, 32);
  base.fillStyle(0x52465c); base.fillRect(-9, -35, 16, 30);
  base.fillStyle(0x796a76); base.fillRect(-9, -34, 2, 26);
  base.fillStyle(0x3b3449); base.fillRect(6, -35, 3, 29);
  base.fillStyle(0x3d3446); base.fillRect(-16, -8, 32, 8);
  base.fillStyle(0x786675); base.fillRect(-16, -8, 32, 2);
  base.fillStyle(0x52465b); base.fillRect(-18, -3, 36, 3);
  base.fillStyle(0x8f777d); base.fillRect(-14, -39, 28, 4);
  base.fillStyle(0x625061); base.fillRect(-14, -36, 28, 2);
  base.fillStyle(0x967e83); base.fillRect(-5, -30, 10, 2);
  base.fillStyle(0x30283d); base.fillRect(-4, -26, 8, 14);
  base.fillStyle(paint.side); base.fillRect(-1, -23, 2, 8);
  base.fillStyle(paint.top); base.fillRect(-1, -23, 2, 2);

  const cap = scene.add.graphics({ x, y: groundY - STAND_HEIGHT }).setDepth(3.1);
  cap.fillStyle(paint.side); cap.fillRoundedRect(-14, 0, 28, 8, 2);
  cap.fillStyle(paint.top); cap.fillRoundedRect(-13, 0, 26, 5, 2);
  cap.fillStyle(paint.light); cap.fillRect(-10, 0, 20, 1);
  cap.fillStyle(paint.ink);
  if (stand.symbol) cap.fillRect(-3, 3, 6, 1);
  if (stand.symbol === '+') cap.fillRect(0, 1, 1, 5);
  return cap;
}

export class TestZoneStands {
  private readonly layer = document.createElement('div');
  private readonly groups: { group: HTMLElement; markers: Marker[] }[];
  private readonly refreshers: (() => void)[] = [];
  private scrollX = NaN;
  private scrollY = NaN;
  private zoom = NaN;

  constructor(scene: Phaser.Scene, host: HTMLElement, zones: readonly TestZone[], canPress: () => boolean, onPress: () => void) {
    this.layer.className = 'test-zone-layer';
    this.layer.style.setProperty('--stand-height', String(STAND_HEIGHT));
    this.layer.style.setProperty('--stand-label-height', String(LABEL_HEIGHT));
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.groups = zones.map(zone => {
      const group = document.createElement('div');
      group.className = 'test-zone';
      const markers: Marker[] = [];
      if (zone.title) {
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', zone.title);
        const node = document.createElement('span');
        node.className = 'test-zone-title';
        node.textContent = zone.title;
        node.setAttribute('aria-hidden', 'true');
        group.append(node);
        markers.push({ node, x: zone.x, y: zone.groundY - (zone.titleHeight ?? TITLE_HEIGHT) });
      }
      for (const note of zone.notes ?? []) {
        const node = document.createElement('span');
        node.className = 'test-zone-note';
        node.textContent = note.label;
        group.append(node);
        markers.push({ node, x: zone.x + note.offsetX, y: zone.groundY - note.height });
      }
      for (const stand of zone.stands) {
        const x = zone.x + stand.offsetX;
        const cap = drawStand(scene, x, zone.groundY, stand);
        const node = document.createElement('div');
        node.className = 'test-stand';
        node.dataset.color = stand.color;
        const label = document.createElement('span');
        label.className = 'test-stand-label';
        label.textContent = stand.label;
        label.setAttribute('aria-hidden', 'true');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'test-stand-button';
        button.setAttribute('aria-label', stand.label);
        const refresh = () => {
          const disabled = stand.available?.() === false;
          if (button.disabled === disabled) return;
          button.disabled = disabled;
          node.classList.toggle('disabled', disabled);
          cap.setAlpha(disabled ? 0.4 : 1);
        };
        if (stand.available) this.refreshers.push(refresh);
        button.addEventListener('click', () => {
          if (!canPress() || stand.available?.() === false) return;
          onPress();
          stand.press();
          refresh();
          if (reducedMotion.matches) return;
          scene.tweens.killTweensOf(cap);
          const raisedY = zone.groundY - STAND_HEIGHT;
          cap.y = raisedY + 2;
          scene.tweens.add({ targets: cap, y: raisedY, duration: 130, ease: 'Sine.easeOut' });
        });
        node.append(label, button);
        group.append(node);
        markers.push({ node, x, y: zone.groundY, height: LABEL_HEIGHT });
      }
      this.layer.append(group);
      return { group, markers };
    });
    host.append(this.layer);
    scene.events.once('shutdown', () => this.layer.remove());
    scene.events.once('destroy', () => this.layer.remove());
  }

  setPaused(paused: boolean): void {
    this.layer.inert = paused;
  }

  sync(camera: Phaser.Cameras.Scene2D.Camera): void {
    for (const refresh of this.refreshers) refresh();
    const { x: scrollX, y: scrollY, width, height: viewHeight } = cameraView(camera);
    if (scrollX === this.scrollX && scrollY === this.scrollY && this.zoom === camera.zoom) return;
    this.scrollX = scrollX;
    this.scrollY = scrollY;
    this.zoom = camera.zoom;
    const place = ({ node, x, y, height = 0 }: Marker) => {
      const left = x - scrollX;
      const top = y - scrollY;
      node.hidden = left < 0 || left > width || top < 0 || top - height > viewHeight;
      node.style.left = `${left / width * 100}%`;
      node.style.top = `${top / viewHeight * 100}%`;
    };
    for (const { group, markers } of this.groups) {
      for (const marker of markers) place(marker);
      group.hidden = markers.every(marker => marker.node.hidden);
    }
  }
}
