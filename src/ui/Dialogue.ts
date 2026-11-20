export type DialogueLine = { speaker: string; text: string };
type Elements = {
  root: HTMLElement; speaker: HTMLElement; text: HTMLElement;
  readable: HTMLElement; next: HTMLButtonElement;
};
type Hooks = { open(): void; close(): void; advance(): void };

export class Dialogue {
  private lines: readonly DialogueLine[] = [];
  private index = 0;
  private letters: string[] = [];
  private shown = 0;
  private nextLetterAt = 0;
  private frame = 0;

  constructor(private readonly elements: Elements, private readonly hooks: Hooks) {
    elements.root.addEventListener('click', () => this.advance());
  }

  get active() {
    return !this.elements.root.hidden;
  }

  play(lines: readonly DialogueLine[]) {
    this.cancel();
    if (!lines.length) return;
    this.lines = lines;
    this.index = 0;
    this.elements.root.hidden = false;
    this.hooks.open();
    this.showLine();
    this.elements.root.focus({ preventScroll: true });
  }

  advance() {
    if (!this.active) return;
    if (this.shown < this.letters.length) {
      this.finishLine();
      return;
    }
    this.hooks.advance();
    this.index++;
    if (this.index >= this.lines.length) this.cancel();
    else this.showLine();
  }

  pause() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  resume() {
    if (!this.active || this.shown >= this.letters.length || this.frame) return;
    this.nextLetterAt = performance.now() + 36;
    this.frame = requestAnimationFrame(time => this.type(time));
  }

  cancel() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.lines = [];
    this.elements.text.textContent = '';
    this.elements.readable.textContent = '';
    this.elements.speaker.textContent = '';
    if (!this.active) return;
    this.elements.root.hidden = true;
    this.hooks.close();
  }

  private showLine() {
    cancelAnimationFrame(this.frame);
    const line = this.lines[this.index];
    this.letters = Array.from(line.text);
    this.shown = 0;
    this.elements.speaker.textContent = line.speaker;
    this.elements.text.textContent = '';
    this.elements.readable.textContent = `${line.speaker}. ${line.text}`;
    this.elements.next.hidden = true;
    this.nextLetterAt = performance.now() + 70;
    this.frame = requestAnimationFrame(time => this.type(time));
  }

  private type(time: number) {
    if (!this.active) return;
    while (this.shown < this.letters.length && time >= this.nextLetterAt) {
      const letter = this.letters[this.shown++];
      const pause = /[.!?…。！？]/.test(letter) ? 210 : /[,，]/.test(letter) ? 105 : 36;
      this.nextLetterAt += pause;
    }
    this.elements.text.textContent = this.letters.slice(0, this.shown).join('');
    if (this.shown === this.letters.length) {
      this.elements.next.hidden = false;
      this.frame = 0;
    } else {
      this.frame = requestAnimationFrame(nextTime => this.type(nextTime));
    }
  }

  private finishLine() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.shown = this.letters.length;
    this.elements.text.textContent = this.letters.join('');
    this.elements.next.hidden = false;
  }
}
