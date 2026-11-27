import { MAP_CELL_SIZE, WORLD_REGIONS, mapPointForPosition, regionById, worldBounds, worldConnections } from '../game/maps/world';
import type { Direction } from '../game/maps/world';
import { mapRoom } from './mapRoom';
import './world-map.css';

type Hooks = { canOpen(): boolean; open(): void; close(): void; sound?(): void; position?(): { x: number; y: number } };
const NS = 'http://www.w3.org/2000/svg';
const KEY_DIRECTION: Record<string, Direction> = {
  ArrowUp: 'north', ArrowRight: 'east', ArrowDown: 'south', ArrowLeft: 'west',
};

export class WorldMap {
  private readonly root = document.createElement('section');
  private readonly trigger = document.createElement('button');
  private current: string;
  private selected: string;
  private visited = new Set<string>();
  private previousFocus: HTMLElement | SVGElement | null = null;
  private background: { element: HTMLElement; inert: boolean }[] = [];
  private closing?: Animation;
  private enabled = true;
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private readonly parent: HTMLElement, current: string, private readonly hooks: Hooks) {
    regionById(current);
    this.current = this.selected = current;
    try {
      const saved: unknown = JSON.parse(sessionStorage.getItem('moon-ink-visited') ?? '[]');
      if (Array.isArray(saved)) for (const id of saved) {
        if (typeof id === 'string' && WORLD_REGIONS.some(region => region.id === id)) this.visited.add(id);
      }
    } catch { /* Map rendering does not depend on storage access. */ }
    this.markVisited();
    this.root.className = 'world-map';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-labelledby', 'world-map-title');
    this.root.tabIndex = -1;
    this.root.innerHTML = `
      <h1 id="world-map-title" class="visually-hidden">월드맵</h1>
      <button class="wm-close" type="button" aria-label="지도 닫기"><span aria-hidden="true">×</span></button>
      <svg class="wm-chart" role="group" aria-label="지역과 연결된 길">
        <defs>
          <radialGradient id="wm-ink-wash"><stop stop-color="#494038" stop-opacity=".12"/><stop offset="1" stop-color="#494038" stop-opacity="0"/></radialGradient>
          <pattern id="wm-cell-grid" width="${MAP_CELL_SIZE.width}" height="${MAP_CELL_SIZE.height}" patternUnits="userSpaceOnUse"><path d="M${MAP_CELL_SIZE.width} 0H0V${MAP_CELL_SIZE.height}" class="wm-cell-line"/></pattern>
        </defs>
        <g class="wm-paths"></g><g class="wm-rooms"></g>
      </svg>`;
    this.buildChart();
    this.root.querySelector('.wm-close')!.addEventListener('click', () => this.close());
    this.root.addEventListener('contextmenu', event => event.preventDefault());
    this.root.addEventListener('click', event => {
      const room = event.target instanceof Element ? event.target.closest<SVGGElement>('[data-region]') : null;
      if (room?.dataset.region) this.select(room.dataset.region);
    });
    this.trigger.className = 'world-map-trigger';
    this.trigger.type = 'button';
    this.trigger.innerHTML = '<svg viewBox="0 0 28 24" aria-hidden="true"><path d="M2 5L10 2L18 5L26 2V19L18 22L10 19L2 22ZM10 2V19M18 5V22"/></svg>';
    this.trigger.setAttribute('aria-label', '월드맵 열기 (M)');
    this.trigger.setAttribute('aria-expanded', 'false');
    this.trigger.addEventListener('click', () => this.open());
    parent.append(this.trigger, this.root);
    window.addEventListener('keydown', this.keydown, { capture: true });
  }

  get active() { return !this.root.hidden; }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    this.trigger.hidden = !enabled;
    if (!enabled) this.close(true);
  }

  setLocation(id: string) {
    regionById(id);
    this.current = this.selected = id;
    this.markVisited();
    if (this.active) this.refresh();
  }

  open() {
    if (this.closing) { this.closing.cancel(); this.closing = undefined; return; }
    if (!this.enabled || this.active || !this.hooks.canOpen()) return;
    this.selected = this.current;
    this.refresh();
    this.previousFocus = document.activeElement instanceof HTMLElement || document.activeElement instanceof SVGElement
      ? document.activeElement : null;
    this.root.hidden = false;
    this.trigger.setAttribute('aria-expanded', 'true');
    this.background = Array.from(this.parent.children).filter((child): child is HTMLElement => child instanceof HTMLElement && child !== this.root)
      .map(element => ({ element, inert: element.inert }));
    for (const { element } of this.background) element.inert = true;
    this.parent.classList.add('reading-map');
    this.hooks.open();
    this.hooks.sound?.();
    this.room(this.current)?.focus({ preventScroll: true });
  }

  close(immediate = false) {
    if (!this.active) return;
    if (immediate || this.reducedMotion.matches) { this.finishClose(); return; }
    if (this.closing) return;
    const animation = this.root.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-5px)' }],
      { duration: 140, easing: 'ease-in', fill: 'forwards' });
    this.closing = animation;
    void animation.finished.then(() => { if (this.closing === animation) this.finishClose(); }, () => {});
  }

  private finishClose() {
    this.closing?.cancel();
    this.closing = undefined;
    this.root.hidden = true;
    this.trigger.setAttribute('aria-expanded', 'false');
    this.parent.classList.remove('reading-map');
    for (const { element, inert } of this.background) element.inert = inert;
    this.background = [];
    this.hooks.close();
    if (this.previousFocus?.isConnected && !this.previousFocus.closest('[inert]')) this.previousFocus.focus({ preventScroll: true });
  }

  private readonly keydown = (event: KeyboardEvent) => {
    if (!this.enabled) return;
    if (event.ctrlKey || event.altKey || event.metaKey || event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLElement && event.target.isContentEditable) return;
    if (event.code === 'KeyM') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) this.closing ? this.open() : this.active ? this.close() : this.open();
      return;
    }
    if (!this.active) return;
    event.stopImmediatePropagation();
    if (event.code === 'Escape') { event.preventDefault(); this.close(); return; }
    if (event.code === 'Tab') {
      event.preventDefault();
      const items = Array.from(this.root.querySelectorAll<HTMLElement | SVGElement>('button, [tabindex="0"]'));
      const index = items.findIndex(item => item === document.activeElement);
      items[(index + (event.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
    } else if (KEY_DIRECTION[event.code]) {
      event.preventDefault();
      const neighbor = regionById(this.selected).links[KEY_DIRECTION[event.code]];
      if (neighbor && !event.repeat) this.select(neighbor, true);
    } else if ((event.code === 'Space' || event.code === 'Enter') && event.target instanceof SVGElement) {
      event.preventDefault();
      const id = event.target.closest<SVGGElement>('[data-region]')?.dataset.region;
      if (id) this.select(id);
    } else if (event.code !== 'Space' && event.code !== 'Enter') event.preventDefault();
  };

  private markVisited() {
    this.visited.add(this.current);
    try { sessionStorage.setItem('moon-ink-visited', JSON.stringify([...this.visited])); } catch { /* Optional memory. */ }
  }

  private room(id: string) { return this.root.querySelector<SVGGElement>(`[data-region="${id}"]`); }

  private select(id: string, focus = false) {
    if (this.selected !== id) this.hooks.sound?.();
    this.selected = id;
    this.refresh();
    if (focus) this.room(id)?.focus({ preventScroll: true });
  }

  private refresh() {
    for (const region of WORLD_REGIONS) {
      const node = this.room(region.id)!;
      node.classList.toggle('is-current', region.id === this.current);
      node.classList.toggle('is-selected', region.id === this.selected);
      node.classList.toggle('is-visited', this.visited.has(region.id));
      node.setAttribute('aria-pressed', String(region.id === this.selected));
      if (region.id === this.current) node.setAttribute('aria-current', 'location');
      else node.removeAttribute('aria-current');
      node.setAttribute('aria-label', `${region.name || '이름 없는 구역'}${region.boss ? ', 보스 방' : ''}${region.id === this.current ? ', 현재 위치' : this.visited.has(region.id) ? ', 지나온 곳' : ', 미답'}`);
      if (region.id === this.current && this.hooks.position) {
        const point = mapPointForPosition(region.id, this.hooks.position());
        node.querySelector('.wm-you')!.setAttribute('transform', `translate(${point.x},${point.y})`);
      }
    }
  }

  private buildChart() {
    const bounds = worldBounds();
    this.root.querySelector('.wm-chart')!.setAttribute('viewBox', `${bounds.x - 20} ${bounds.y - 15} ${bounds.width + 80} ${bounds.height + 50}`);
    const paths = this.root.querySelector('.wm-paths')!;
    for (const connection of worldConnections()) {
      const corridor = document.createElementNS(NS, 'g');
      corridor.classList.add('wm-connection');
      corridor.dataset.from = connection.from;
      corridor.dataset.to = connection.to;
      const links = regionById(connection.from).links;
      const ratio = links.east === connection.to || links.west === connection.to ? MAP_CELL_SIZE.height / MAP_CELL_SIZE.width : 1;
      corridor.style.setProperty('--corridor-wall', String(32 * ratio));
      corridor.style.setProperty('--corridor-floor', String(24 * ratio));
      corridor.innerHTML = `<path class="wm-corridor-wall" d="${connection.path}"/><path class="wm-corridor-floor" d="${connection.path}"/>`;
      paths.append(corridor);
    }
    const rooms = this.root.querySelector('.wm-rooms')!;
    for (const [index, region] of WORLD_REGIONS.entries()) {
      const group = document.createElementNS(NS, 'g');
      group.dataset.region = region.id;
      group.dataset.grid = `${region.grid.x},${region.grid.y},${region.grid.width},${region.grid.height}`;
      group.setAttribute('role', 'button');
      group.setAttribute('tabindex', '0');
      group.classList.add('wm-region');
      if (region.boss) group.classList.add('is-boss');
      group.style.setProperty('--room-delay', `${index * 85}ms`);
      group.innerHTML = mapRoom(region, index);
      rooms.append(group);
    }
  }
}
