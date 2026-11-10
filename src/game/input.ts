import type { PlayerInput } from './controller.ts';
import type { AimPoint } from './throwing.ts';

const JUMP_KEYS = new Set(['KeyW', 'Space']);

export class GameInput {
  private readonly down = new Set<string>();
  private jumpPressed = false;
  private jumpReleased = false;
  private attackPressed = false;
  private pointer: AimPoint | null = null;
  private throwAim: AimPoint | null = null;
  private dashAim: AimPoint | null = null;
  private readonly onKeyDown: (event: KeyboardEvent) => void;
  private readonly onKeyUp: (event: KeyboardEvent) => void;

  constructor(private readonly surface: HTMLElement, commands: { pause: () => void; reset: () => void; blur: () => void; interact: () => void; blocked?: () => boolean; aimAt: (position: AimPoint) => AimPoint | null }) {
    const captured = new Set(['KeyA', 'KeyD', ...JUMP_KEYS, 'ShiftLeft', 'ShiftRight', 'KeyZ', 'Escape', 'KeyR', 'KeyE']);
    this.onKeyDown = event => {
      if (commands.blocked?.()) { this.clear(); return; }
      if (!captured.has(event.code)) return;
      if (event.code === 'Space' && event.target instanceof HTMLElement
        && event.target.closest('button, input, select, textarea, [contenteditable=true]')) return;
      event.preventDefault();
      if (event.repeat || this.down.has(event.code)) return;
      this.down.add(event.code);
      if (JUMP_KEYS.has(event.code)) {
        this.jumpPressed = true;
        this.jumpReleased = false;
      }
      if (event.code === 'KeyZ') this.attackPressed = true;
      if (event.code === 'Escape') commands.pause();
      if (event.code === 'KeyR') commands.reset();
      if (event.code === 'KeyE') commands.interact();
    };
    this.onKeyUp = event => {
      if (commands.blocked?.()) { this.clear(); return; }
      if (!captured.has(event.code)) return;
      if (!this.down.delete(event.code)) return;
      event.preventDefault();
      if (JUMP_KEYS.has(event.code) && !this.jumpHeld) this.jumpReleased = true;
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    const trackPointer = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') this.pointer = { x: event.clientX, y: event.clientY };
    };
    surface.addEventListener('pointerenter', trackPointer);
    surface.addEventListener('pointermove', trackPointer);
    surface.addEventListener('pointerleave', () => { this.pointer = null; });
    surface.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || (event.button !== 0 && event.button !== 2) || commands.blocked?.()) return;
      trackPointer(event);
      const position = this.pointerPosition;
      const aim = position && commands.aimAt(position);
      if (!aim) return;
      if (event.button === 0) this.throwAim = aim;
      else this.dashAim = aim;
    });
    surface.addEventListener('contextmenu', event => event.preventDefault());
    window.addEventListener('blur', () => { this.pointer = null; this.clear(); commands.blur(); });
  }

  get pointerPosition(): AimPoint | null {
    if (!this.pointer) return null;
    const { left, top, right, bottom, width, height } = this.surface.getBoundingClientRect();
    const { x, y } = this.pointer;
    if (x < left || x >= right || y < top || y >= bottom) return null;
    return { x: (x - left) / width, y: (y - top) / height };
  }

  get movementAxis(): number {
    return Number(this.down.has('KeyD')) - Number(this.down.has('KeyA'));
  }

  private get jumpHeld(): boolean { return this.down.has('KeyW') || this.down.has('Space'); }
  get hasDashRequest(): boolean { return this.dashAim !== null; }

  consume(): PlayerInput {
    const snapshot = {
      axis: this.movementAxis,
      run: !this.down.has('ShiftLeft') && !this.down.has('ShiftRight'),
      jumpHeld: this.jumpHeld,
      jumpPressed: this.jumpPressed,
      jumpReleased: this.jumpReleased,
      attackPressed: this.attackPressed,
      throwPressed: this.throwAim !== null,
      throwAim: this.throwAim ?? undefined,
      dashAim: this.dashAim ?? undefined,
    };
    this.jumpPressed = false;
    this.jumpReleased = false;
    this.attackPressed = false;
    this.throwAim = null;
    this.dashAim = null;
    return snapshot;
  }

  clear(): void {
    this.down.clear();
    this.jumpPressed = false;
    this.attackPressed = false;
    this.throwAim = null;
    this.dashAim = null;
    this.jumpReleased = true;
  }
}
