import type { PlayerInput } from './controller.ts';
import type { AimPoint } from './throwing.ts';

const JUMP_KEYS = new Set(['KeyW', 'Space']);
const DROP_KEYS = new Set(['KeyS', 'ArrowDown']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight']);

export class GameInput {
  private readonly down = new Set<string>();
  private jumpPressed = false;
  private jumpReleased = false;
  private dropPressed = false;
  private attackPressed = false;
  private pointer: AimPoint | null = null;
  private throwAim: AimPoint | null = null;
  private throwHeld = false;
  private dashDirection: PlayerInput['dashDirection'];
  private readonly onKeyDown: (event: KeyboardEvent) => void;
  private readonly onKeyUp: (event: KeyboardEvent) => void;

  constructor(private readonly surface: HTMLElement, private readonly commands: { pause: () => void; reset: () => void; blur: () => void; interact: () => void; blocked?: () => boolean; aimAt: (position: AimPoint) => AimPoint | null }) {
    const captured = new Set(['KeyA', 'KeyD', ...DROP_KEYS, ...JUMP_KEYS, ...DASH_KEYS, 'ControlLeft', 'ControlRight', 'Escape', 'KeyR', 'KeyE']);
    this.onKeyDown = event => {
      if (commands.blocked?.()) { this.clear(); return; }
      if (!captured.has(event.code)) return;
      if (event.code === 'Space' && event.target instanceof HTMLElement
        && event.target.closest('button, input, select, textarea, [contenteditable=true]')) return;
      event.preventDefault();
      if (event.repeat || this.down.has(event.code)) return;
      this.down.add(event.code);
      if (DROP_KEYS.has(event.code)) this.dropPressed = true;
      if (JUMP_KEYS.has(event.code)) {
        this.jumpPressed = true;
        this.jumpReleased = false;
      }
      if (DASH_KEYS.has(event.code)) {
        this.dashDirection = { x: this.movementAxis, y: Number(this.down.has('KeyS')) - Number(this.down.has('KeyW')) };
      }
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
    surface.addEventListener('mousedown', event => {
      if ((event.button !== 0 && event.button !== 2) || commands.blocked?.()) return;
      this.pointer = { x: event.clientX, y: event.clientY };
      const position = this.pointerPosition;
      const aim = position && commands.aimAt(position);
      if (!aim) return;
      if (event.button === 0) this.attackPressed = true;
      else {
        this.throwAim = aim;
        this.throwHeld = true;
      }
    });
    window.addEventListener('mouseup', event => {
      if (event.button === 2) this.throwHeld = false;
    }, { capture: true });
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
  get hasDashRequest(): boolean { return this.dashDirection !== undefined; }

  consume(): PlayerInput {
    const pointer = this.throwHeld && !this.commands.blocked?.() ? this.pointerPosition : null;
    const snapshot = {
      axis: this.movementAxis,
      run: !this.down.has('ControlLeft') && !this.down.has('ControlRight'),
      jumpHeld: this.jumpHeld,
      jumpPressed: this.jumpPressed,
      jumpReleased: this.jumpReleased,
      dropPressed: this.dropPressed,
      attackPressed: this.attackPressed,
      throwPressed: this.throwAim !== null,
      throwAim: this.throwAim ?? undefined,
      throwHeldAim: pointer ? this.commands.aimAt(pointer) ?? undefined : undefined,
      dashDirection: this.dashDirection,
    };
    this.jumpPressed = false;
    this.jumpReleased = false;
    this.dropPressed = false;
    this.attackPressed = false;
    this.throwAim = null;
    this.dashDirection = undefined;
    return snapshot;
  }

  clear(): void {
    this.down.clear();
    this.jumpPressed = false;
    this.dropPressed = false;
    this.attackPressed = false;
    this.throwAim = null;
    this.throwHeld = false;
    this.dashDirection = undefined;
    this.jumpReleased = true;
  }
}
