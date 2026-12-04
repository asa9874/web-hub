import type { World } from "./core/world";
import { C } from "./core/config";
import type { playerAnimations, bossAnimations } from "./assets";

export function playerVisualState(w: World): keyof typeof playerAnimations {
  const p = w.player;
  if (w.mode === "defeat") return "defeat";
  if (p.hurtLeft > C.player.hurtInvuln - 0.18) return "hurt";
  if (p.dashLeft > 0) return "dash";
  if (!p.grounded) {
    if (p.vy > 50) return "fall";
    return p.jumps > 1 ? "double" : "jump";
  }
  if (Math.abs(p.vx) > 35) return "run";
  if (w.shotLeft > 0) return "shoot";
  return "idle";
}
export function bossVisualState(w: World): keyof typeof bossAnimations {
  const b = w.boss,
    d = w.director;
  const parry =
    d.current.id === "P18" || d.current.id === "P16" || d.current.id === "P17";
  if (b.state === "Defeated") return "defeat";
  if (b.state === "PhaseTransition") return "phase";
  if (b.state === "Telegraph") return parry ? "special" : "prepare";
  if (b.state === "Attack") {
    if (d.volley > 0 && w.time - d.releasedAt < 0.19)
      return parry ? "parryRelease" : "release";
    return "hover";
  }
  if (w.effects.some((e) => e.kind === "hit" && e.life > 0.08)) return "hurt";
  return b.state === "Idle" ? "idle" : "hover";
}
