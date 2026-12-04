import './dialogue.css';
import childDefault from '../../assets/characters/pink-rabbit-npc/portrait-default-v1.png?url';
import childHappy from '../../assets/characters/pink-rabbit-npc/portrait-v5.png?url';
import seolwolPortrait from '../../assets/characters/rabbit-samurai-portrait.png?url';
import { DialogueSession, VILLAGE_GREETING, VILLAGE_SMALL_TALK } from '../game/dialogue.ts';
import type { DialogueContext, DialogueLine, DialogueMode, DialogueSpeaker } from '../game/dialogue.ts';
import { CHARACTER_NAMES } from '../game/characterIdentity.ts';

interface Host {
  context: () => DialogueContext | null;
  setActive: (value: boolean) => void;
  setTalking: (value: boolean) => void;
  available: () => boolean;
}

interface CinematicDialogue {
  name: string;
  portrait: string;
  complete: () => void;
}

export class DialogueUI {
  private readonly session = new DialogueSession();
  private readonly layer = document.createElement('div');
  private readonly panel: HTMLElement;
  private readonly prompt: HTMLButtonElement;
  private portrait: HTMLImageElement;
  private readonly portraits = new Map<string, HTMLImageElement>();
  private readonly participantPortraits = new Map<string, HTMLImageElement>();
  private readonly participants: Record<DialogueSpeaker, HTMLElement>;
  private readonly name: HTMLElement;
  private readonly text: HTMLElement;
  private villageMode: DialogueMode = 'floating';
  private cinematic: CinematicDialogue | null = null;
  private lastTime = performance.now();
  private shownLine = -1;
  private shortTalkAge = 0;
  private previousFocus: HTMLElement | null = null;

  constructor(private readonly host: Host) {
    const requested = new URLSearchParams(location.search).get('dialogue');
    let stored: string | null = null;
    try { stored = localStorage.getItem('seolwol-dialogue-mode'); } catch { /* Private browsing can disable storage. */ }
    if (requested === 'bottom' || requested === 'floating') this.villageMode = requested;
    else if (stored === 'bottom' || stored === 'floating') this.villageMode = stored;
    this.layer.className = 'dialogue-layer';
    this.layer.innerHTML = `
      <button class="talk-prompt" aria-label="${CHARACTER_NAMES.child}와 대화" hidden><kbd>E</kbd> 대화</button>
      <section class="dialogue-card" role="dialog" aria-modal="true" aria-label="마을 주민과 대화" aria-describedby="dialogue-instructions" tabindex="-1" hidden>
        <div class="dialogue-portrait dialogue-floating-portrait"><img alt="" draggable="false"></div>
        <div class="dialogue-portrait dialogue-participant" data-participant="seolwol" data-side="left"><img alt="설월" draggable="false"></div>
        <div class="dialogue-portrait dialogue-participant" data-participant="child" data-side="right"><img alt="${CHARACTER_NAMES.child}" draggable="false"></div>
        <div class="dialogue-portrait dialogue-participant" data-participant="boss" data-side="right" hidden><img alt="" draggable="false"></div>
        <div class="dialogue-content">
          <div class="dialogue-heading"><h2 class="dialogue-name"></h2></div>
          <p class="dialogue-text" aria-live="off"></p>
          <p class="dialogue-accessible" aria-live="polite"></p>
        </div>
        <div class="dialogue-continue" aria-hidden="true"><span>Z · Enter</span><i>▾</i></div>
        <p id="dialogue-instructions" class="dialogue-instructions">클릭, Z 또는 Enter로 대사를 진행합니다. Esc로 닫습니다.</p>
      </section>`;
    document.body.append(this.layer);
    this.panel = this.find('.dialogue-card'); this.prompt = this.find('.talk-prompt');
    this.portrait = this.find('.dialogue-floating-portrait img'); this.name = this.find('.dialogue-name');
    this.participants = {
      seolwol: this.find('[data-participant="seolwol"]'),
      child: this.find('[data-participant="child"]'),
      boss: this.find('[data-participant="boss"]'),
    };
    this.text = this.find('.dialogue-text');
    this.prompt.addEventListener('click', () => this.open());
    this.panel.addEventListener('click', event => {
      if (this.isOpen && !(event.target as HTMLElement).closest('a')) this.advance();
    });
    this.layer.addEventListener('click', event => {
      if (this.blocksGameplay && event.target === this.layer) this.advance();
    });
    window.addEventListener('keydown', event => this.keyDown(event), { capture: true });
    // Preload approved expressions so the first change does not flash an empty portrait.
    for (const url of [childDefault, childHappy, seolwolPortrait]) this.loadPortrait(url);
    this.setMode(this.villageMode);
    requestAnimationFrame(time => this.tick(time));
    if (import.meta.env.DEV) window.__dialogue = { snapshot: () => this.snapshot() };
  }

  private find<T extends HTMLElement>(selector: string): T { return this.layer.querySelector<T>(selector)!; }
  private get mode(): DialogueMode { return this.cinematic ? 'bottom' : this.villageMode; }
  get isOpen(): boolean { return this.session.active; }
  get blocksGameplay(): boolean { return this.isOpen && this.mode === 'bottom'; }

  private loadPortrait(url: string): void {
    if (this.portraits.has(url)) return;
    for (const portraits of [this.portraits, this.participantPortraits]) {
      const image = new Image(); image.decoding = 'sync'; image.draggable = false; image.src = url;
      portraits.set(url, image); void image.decode().catch(() => {});
    }
  }

  private open(): void {
    const context = this.host.context();
    if (!context?.canStart || !this.host.available() || this.isOpen) return;
    this.start(this.mode === 'floating' ? VILLAGE_SMALL_TALK : VILLAGE_GREETING, context);
  }

  openCinematic(lines: readonly DialogueLine[], cinematic: CinematicDialogue): void {
    const context = this.host.context();
    if (!context || context.paused || !this.host.available() || this.isOpen) return;
    this.loadPortrait(cinematic.portrait);
    this.cinematic = cinematic;
    this.applyMode('bottom');
    this.start(lines, context);
  }

  private start(lines: readonly DialogueLine[], context: DialogueContext): void {
    this.previousFocus = document.activeElement as HTMLElement;
    this.session.start(lines); this.shownLine = -1; this.shortTalkAge = 0;
    this.panel.hidden = false; this.prompt.hidden = true;
    this.syncInteraction();
    this.render(); this.position(context);
    this.focusCurrentMode();
  }

  close(): void {
    if (!this.isOpen) return;
    this.session.close(); this.finish();
  }

  private finish(completed = false): void {
    const cinematic = this.cinematic;
    this.panel.hidden = true; this.host.setActive(false); this.host.setTalking(false);
    this.layer.dataset.blocking = 'false';
    document.querySelector('.game-shell')?.classList.remove('talking');
    this.setHudInert(false);
    if (this.previousFocus?.isConnected && this.previousFocus !== document.body) this.previousFocus.focus({ preventScroll: true });
    else document.getElementById('game')?.focus({ preventScroll: true });
    if (cinematic) {
      this.cinematic = null;
      this.applyMode(this.villageMode);
      if (completed) cinematic.complete();
    }
  }

  private setHudInert(value: boolean): void {
    const hud = document.querySelector<HTMLElement>('.hud'); if (hud) hud.inert = value;
  }

  private advance(): void {
    this.shortTalkAge = 0;
    this.session.advance();
    if (!this.isOpen) this.finish(true); else this.render();
  }

  private setMode(mode: DialogueMode): void {
    const changed = this.mode !== mode;
    if (this.isOpen && mode === 'bottom' && !this.host.context()?.canStart) this.close();
    this.villageMode = mode;
    this.applyMode(mode);
    try { localStorage.setItem('seolwol-dialogue-mode', mode); } catch { /* Optional preference. */ }
    if (this.isOpen && changed) {
      this.session.start(mode === 'floating' ? VILLAGE_SMALL_TALK : VILLAGE_GREETING);
      this.shownLine = -1; this.shortTalkAge = 0;
      this.syncInteraction(); this.render(); this.focusCurrentMode();
    }
    const context = this.host.context(); if (context) this.position(context);
  }

  private applyMode(mode: DialogueMode): void {
    this.panel.dataset.mode = mode;
    this.panel.setAttribute('role', mode === 'floating' ? 'status' : 'dialog');
    const name = this.cinematic?.name;
    const finalCode = name?.charCodeAt(name.length - 1) ?? 0;
    const particle = finalCode >= 0xac00 && finalCode <= 0xd7a3 && (finalCode - 0xac00) % 28 === 0 ? '와' : '과';
    this.panel.setAttribute('aria-label', name ? `${name}${particle} 대화` : '마을 주민과 대화');
    if (mode === 'bottom') this.panel.setAttribute('aria-modal', 'true');
    else this.panel.removeAttribute('aria-modal');
    this.find('.dialogue-instructions').textContent = this.cinematic
      ? '화면을 클릭하거나 Z 또는 Enter로 대사를 진행합니다. Esc로 건너뜁니다.'
      : mode === 'bottom' ? '화면을 클릭하거나 Z 또는 Enter로 대사를 진행합니다. Esc로 닫습니다.'
      : '짧은 대화는 자동으로 진행됩니다. 클릭, E 또는 Enter로 진행하거나 Esc로 닫을 수 있습니다.';
  }

  private syncInteraction(): void {
    this.layer.dataset.blocking = String(this.blocksGameplay);
    this.host.setActive(this.blocksGameplay);
    this.host.setTalking(this.isOpen);
    document.querySelector('.game-shell')?.classList.toggle('talking', this.blocksGameplay);
    this.setHudInert(this.blocksGameplay);
  }

  private focusCurrentMode(): void {
    if (this.mode === 'bottom') this.panel.focus({ preventScroll: true });
    else document.getElementById('game')?.focus({ preventScroll: true });
  }

  private keyDown(event: KeyboardEvent): void {
    if (event.repeat || !this.host.available()) return;
    if (!this.isOpen) {
      if (event.code === 'KeyE' && !(event.target instanceof HTMLSelectElement) && this.host.context()?.canStart) {
        event.preventDefault(); this.open();
      }
      return;
    }
    const consume = () => { event.preventDefault(); event.stopImmediatePropagation(); };
    if (event.code === 'Escape') { consume(); this.session.close(); this.finish(true); }
    else if (['KeyE', 'Enter'].includes(event.code) || (this.mode === 'bottom' && ['KeyZ', 'Space'].includes(event.code))) {
      consume(); this.advance();
    }
    else if (event.code === 'Digit1' || event.code === 'Digit2') {
      consume();
      if (!this.cinematic) this.setMode(event.code === 'Digit1' ? 'bottom' : 'floating');
    } else if (event.code === 'Tab' && this.mode === 'bottom') {
      consume(); this.panel.focus({ preventScroll: true });
    }
  }

  private render(): void {
    const session = this.session;
    if (this.shownLine !== session.index) {
      this.shownLine = session.index;
      const { speaker, expression } = session.line;
      const src = speaker === 'boss' ? this.cinematic!.portrait
        : speaker === 'child' ? (expression === 'happy' ? childHappy : childDefault) : seolwolPortrait;
      const portrait = this.portraits.get(src)!;
      if (portrait !== this.portrait) { this.portrait.replaceWith(portrait); this.portrait = portrait; }
      const speakers = new Set(session.lines.map(line => line.speaker));
      this.panel.dataset.layout = speakers.size === 2 ? 'duo' : 'single';
      if (session.index === 0) {
        this.setParticipantPortrait('seolwol', seolwolPortrait);
        if (this.cinematic) this.setParticipantPortrait('boss', this.cinematic.portrait);
        else this.setParticipantPortrait('child', childDefault);
      }
      this.setParticipantPortrait(session.line.speaker, src);
      for (const participant of ['seolwol', 'child', 'boss'] as const) {
        const slot = this.participants[participant];
        slot.hidden = !speakers.has(participant);
        slot.dataset.speaking = String(participant === speaker);
      }
      this.name.textContent = this.speakerName(speaker);
      this.portrait.alt = `${this.name.textContent} ${session.line.expression === 'happy' ? '웃는' : '기본'} 표정`;
      this.panel.dataset.speaker = session.line.speaker;
      this.panel.dataset.expression = session.line.expression;
      this.find('.dialogue-accessible').textContent = `${this.name.textContent}. ${session.line.text}`;
      this.panel.classList.remove('dialogue-line-enter');
      void this.panel.offsetWidth;
      this.panel.classList.add('dialogue-line-enter');
    }
    this.text.textContent = session.text;
    this.panel.classList.toggle('is-typing', !session.complete);
  }

  private setParticipantPortrait(speaker: DialogueSpeaker, src: string): void {
    const slot = this.participants[speaker];
    const image = this.participantPortraits.get(src)!;
    const previous = slot.querySelector('img')!;
    if (previous !== image) previous.replaceWith(image);
    image.alt = `${this.speakerName(speaker)} ${src === childHappy ? '웃는' : '기본'} 표정`;
  }

  private speakerName(speaker: DialogueSpeaker): string {
    return speaker === 'boss' ? this.cinematic!.name : CHARACTER_NAMES[speaker];
  }

  private position(context: DialogueContext): void {
    const canvas = document.querySelector<HTMLCanvasElement>('#game canvas'); if (!canvas) return;
    const rect = canvas.getBoundingClientRect(), scale = rect.width / 640;
    const margin = rect.width < 700 ? 10 : 24;
    this.prompt.style.left = `${rect.left + context.child.x * scale}px`;
    this.prompt.style.top = `${rect.top + context.child.top * scale - 34}px`;
    if (!this.isOpen) return;
    const mobile = rect.width <= 700;
    // Contain the entire square illustration, including both ears. The portrait's root is
    // the panel bottom; it can extend upward beyond the gradient without a crop or mask.
    const portraitSize = mobile
      ? Math.min(118, rect.width * .24, rect.height * .70)
      : Math.min(360, rect.width * .28, rect.height * .74);
    this.panel.style.setProperty('--portrait-size', `${Math.round(portraitSize)}px`);
    // Move only the transparent PNG margins past the canvas edge, keeping the artwork visible.
    const requestedOutset = mobile ? Math.min(10, rect.width * .025) : Math.min(36, rect.width * .035);
    const portraitOutset = Math.max(0, Math.min(requestedOutset, portraitSize * .11 - 2));
    this.panel.style.setProperty('--portrait-outset', `${Math.floor(portraitOutset)}px`);
    const width = this.mode === 'floating'
      ? Math.min(mobile ? 330 : 390, innerWidth - margin * 2)
      : rect.width;
    this.panel.style.width = `${width}px`;
    const height = this.panel.getBoundingClientRect().height;
    const center = rect.left + context.child.x * scale;
    const left = this.mode === 'floating'
      ? Math.max(margin, Math.min(innerWidth - width - margin, center - width / 2))
      : rect.left;
    const desiredTop = this.mode === 'floating'
      ? rect.top + context.child.top * scale - height - Math.max(24, 24 * scale)
      : rect.bottom - height;
    const top = this.mode === 'floating' ? Math.max(margin, Math.min(innerHeight - height - margin, desiredTop)) : desiredTop;
    this.panel.style.left = `${Math.round(left)}px`; this.panel.style.top = `${Math.round(top)}px`;
  }

  private tick(time: number): void {
    const dt = Math.min(.05, (time - this.lastTime) / 1000); this.lastTime = time;
    const context = this.host.context();
    if (context && this.host.available()) {
      if (this.isOpen && !context.paused) {
        if (this.mode === 'floating' && Math.abs(context.player.x - context.child.x) > 140) this.close();
        else {
          this.session.update(dt);
          if (this.mode === 'floating' && this.session.complete) {
            this.shortTalkAge += dt;
            if (this.shortTalkAge >= 2.5) this.advance();
          }
          if (this.isOpen) this.render();
        }
      }
      this.prompt.hidden = this.isOpen || !context.canStart;
      this.position(context);
    } else this.prompt.hidden = true;
    requestAnimationFrame(next => this.tick(next));
  }

  private snapshot() {
    const s = this.session;
    return { active: s.active, mode: this.mode, blocksGameplay: this.blocksGameplay, lineCount: s.lines.length, index: s.index, complete: s.complete,
      speaker: s.line.speaker, expression: s.line.expression, text: s.text, fullText: s.line.text,
      portrait: this.portrait.getAttribute('src'), promptVisible: !this.prompt.hidden };
  }
}

declare global { interface Window { __dialogue?: { snapshot: () => ReturnType<DialogueUI['snapshot']> } } }
