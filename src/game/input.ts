import type { PlayerInput } from './controller.ts';

export class GameInput {
  private readonly down = new Set<string>();
  private jumpPressed = false;
  private jumpReleased = false;
  private attackPressed = false;
  private throwPressed = false;
  private readonly onKeyDown: (event: KeyboardEvent) => void;
  private readonly onKeyUp: (event: KeyboardEvent) => void;

  constructor(commands: { pause: () => void; reset: () => void; blur: () => void; blocked?: () => boolean }) {
    const captured = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight', 'KeyZ', 'KeyX', 'Escape', 'KeyR']);
    this.onKeyDown = event => {
      if (commands.blocked?.()) { this.clear(); return; }
      if (!captured.has(event.code)) return;
      event.preventDefault();
      if (event.repeat || this.down.has(event.code)) return;
      this.down.add(event.code);
      if (event.code === 'ArrowUp') this.jumpPressed = true;
      if (event.code === 'KeyZ') this.attackPressed = true;
      if (event.code === 'KeyX') this.throwPressed = true;
      if (event.code === 'Escape') commands.pause();
      if (event.code === 'KeyR') commands.reset();
    };
    this.onKeyUp = event => {
      if (commands.blocked?.()) { this.clear(); return; }
      if (!captured.has(event.code)) return;
      event.preventDefault();
      this.down.delete(event.code);
      if (event.code === 'ArrowUp') this.jumpReleased = true;
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', () => { this.clear(); commands.blur(); });
  }

  get movementAxis(): number {
    return Number(this.down.has('ArrowRight')) - Number(this.down.has('ArrowLeft'));
  }

  consume(): PlayerInput {
    const snapshot = {
      axis: this.movementAxis,
      run: this.down.has('ShiftLeft') || this.down.has('ShiftRight'),
      jumpHeld: this.down.has('ArrowUp'),
      jumpPressed: this.jumpPressed,
      jumpReleased: this.jumpReleased,
      attackPressed: this.attackPressed,
      throwPressed: this.throwPressed,
    };
    this.jumpPressed = false;
    this.jumpReleased = false;
    this.attackPressed = false;
    this.throwPressed = false;
    return snapshot;
  }

  clear(): void {
    this.down.clear();
    this.jumpPressed = false;
    this.attackPressed = false;
    this.throwPressed = false;
    this.jumpReleased = true;
  }
}
