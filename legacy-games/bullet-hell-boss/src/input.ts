import { emptyInput, type Input } from "./core/types";
export class Keyboard {
  held = new Set<string>();
  edges = new Set<string>();
  constructor(private command: (code: string) => void) {
    window.addEventListener("keydown", this.down);
    window.addEventListener("keyup", this.up);
    window.addEventListener("blur", this.blur);
  }
  private codes = [
    "KeyA",
    "KeyD",
    "ArrowLeft",
    "ArrowRight",
    "Space",
    "ShiftLeft",
    "ShiftRight",
    "KeyZ",
    "KeyX",
    "Escape",
    "KeyR",
    "F3",
  ];
  private down = (e: KeyboardEvent) => {
    const globalKey =
      e.code === "Escape" ||
      e.code === "F3" ||
      (e.code === "KeyR" && e.target instanceof HTMLButtonElement);
    if (
      !this.codes.includes(e.code) ||
      (!globalKey &&
        e.target instanceof HTMLElement &&
        ["INPUT", "SELECT", "BUTTON"].includes(e.target.tagName))
    )
      return;
    e.preventDefault();
    if (!this.held.has(e.code)) {
      this.edges.add(e.code);
      this.command(e.code);
    }
    this.held.add(e.code);
  };
  private up = (e: KeyboardEvent) => {
    this.held.delete(e.code);
  };
  private blur = () => {
    this.clear();
    this.command("Blur");
  };
  clear() {
    this.held.clear();
    this.edges.clear();
  }
  sample(): Input {
    const i = emptyInput();
    i.move =
      Number(this.held.has("KeyD") || this.held.has("ArrowRight")) -
      Number(this.held.has("KeyA") || this.held.has("ArrowLeft"));
    i.jump = this.edges.has("Space");
    i.jumpHeld = this.held.has("Space");
    i.dash = this.edges.has("ShiftLeft") || this.edges.has("ShiftRight");
    i.shoot = this.held.has("KeyZ");
    i.parry = this.edges.has("KeyX");
    this.edges.clear();
    return i;
  }
  destroy() {
    window.removeEventListener("keydown", this.down);
    window.removeEventListener("keyup", this.up);
    window.removeEventListener("blur", this.blur);
  }
}
