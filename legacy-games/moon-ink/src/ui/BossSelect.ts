import { BOSS_CHALLENGES, bossChallenge } from '../game/bossChallenges';
import type { BossChallengeId } from '../game/bossChallenges';
import './boss-select.css';

export class BossSelect {
  private selectedId: BossChallengeId = 'nekotama';
  private readonly buttons: HTMLButtonElement[];
  constructor(private readonly root: HTMLElement, private readonly start: HTMLButtonElement) {
    const choices = root.querySelector('#boss-choices')!;
    this.buttons = BOSS_CHALLENGES.map(boss => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'boss-choice'; button.dataset.boss = boss.id;
      button.style.setProperty('--boss-art', `url("${import.meta.env.BASE_URL}art/${boss.art}")`);
      button.style.setProperty('--boss-columns', String(boss.columns));
      button.style.setProperty('--boss-rows', String(boss.rows));
      const figure = document.createElement('span'); figure.className = 'boss-choice-figure'; figure.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span'); name.className = 'boss-choice-name'; name.textContent = boss.name;
      button.append(figure, name);
      button.addEventListener('click', () => this.select(boss.id));
      choices.append(button); return button;
    });
    root.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const index = BOSS_CHALLENGES.findIndex(boss => boss.id === this.selectedId);
      const offset = event.code === 'ArrowLeft' ? -1 : event.code === 'ArrowRight' ? 1 : 0;
      if (offset || event.code === 'Home' || event.code === 'End') {
        event.preventDefault();
        const next = event.code === 'Home' ? 0 : event.code === 'End' ? this.buttons.length - 1
          : (index + offset + this.buttons.length) % this.buttons.length;
        this.select(BOSS_CHALLENGES[next].id); this.buttons[next].focus();
      } else if (event.code === 'Tab') {
        const items = [...this.buttons, this.start];
        const current = items.indexOf(document.activeElement as HTMLButtonElement);
        if (event.shiftKey && current <= 0 || !event.shiftKey && current === items.length - 1) {
          event.preventDefault(); items[event.shiftKey ? items.length - 1 : 0].focus();
        }
      }
    });
    this.select(this.selectedId);
  }
  get selected() { return this.selectedId; }
  private select(id: BossChallengeId) {
    this.selectedId = id;
    this.buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.boss === id)));
    this.start.setAttribute('aria-label', `${bossChallenge(id).name}에게 도전`);
  }
  open(id = this.selectedId) {
    this.select(id); this.root.hidden = false;
    this.buttons.find(button => button.dataset.boss === id)?.focus({ preventScroll: true });
  }
  close() { this.root.hidden = true; }
}
