import Phaser from "phaser";
import {
  loadSettings,
  saveSettings,
  type VfxSettings,
} from "./polish/settings";
export class MenuScene extends Phaser.Scene {
  constructor() {
    super("menu");
  }
  create() {
    if (!this.registry.get("initialRouteHandled")) {
      this.registry.set("initialRouteHandled", true);
      const p = new URLSearchParams(location.search);
      if (p.get("battle") === "1") {
        this.scene.start("battle");
        return;
      }
      if (p.get("lab") === "1") {
        this.scene.start("laboratory");
        return;
      }
    }
    const root = document.createElement("section");
    root.id = "main-menu";
    root.style.setProperty(
      "--garden",
      `url("${new URL(import.meta.env.BASE_URL + "assets/pixel/menu.png", document.baseURI).href}")`,
    );
    root.innerHTML = `<div class="menu-copy"><span class="eyebrow">PIXELFX EDITION · ASTRAL DUEL</span><h1>MINT <em>&</em> MOON</h1><p>별빛을 따라 움직이고,<br>달빛의 틈으로 뛰어드세요.</p><nav><button id="menu-battle">보스전 시작 <span>→</span></button><button id="menu-lab">패턴 연구소 <small>18개의 마법, 18개의 회피 경로</small></button><button id="menu-settings">설정</button></nav><small>이동 A/D · 2단 점프 SPACE · 대시 SHIFT · 사격 Z · 패링 X</small></div><div class="menu-settings" hidden><span class="eyebrow">PRESENTATION</span><h2>연출 설정</h2><label>품질 <select id="menu-quality"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><label><input type="checkbox" id="menu-vfx"> VFX 사용</label><label><input type="checkbox" id="menu-shake"> 화면 흔들림</label><label><input type="checkbox" id="menu-flashes"> 강한 섬광 줄이기</label><label><input type="checkbox" id="menu-ambient"> 배경 입자</label><label>효과 강도 <input type="range" id="menu-intensity" min="0" max="100" step="10"></label><p>위험 경계와 패링 신호는 모든 설정에서 유지됩니다.</p><button id="menu-back">돌아가기</button></div>`;
    document.getElementById("game")!.append(root);
    const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
    const settings = loadSettings();
    q<HTMLSelectElement>("#menu-quality").value = settings.quality;
    for (const [id, key] of [
      ["vfx", "enabled"],
      ["shake", "shake"],
      ["flashes", "reduceFlashes"],
      ["ambient", "ambient"],
    ] as const)
      q<HTMLInputElement>("#menu-" + id).checked = settings[key];
    q<HTMLInputElement>("#menu-intensity").value = String(
      settings.intensity * 100,
    );
    root.onchange = () => {
      saveSettings({
        ...settings,
        quality: q<HTMLSelectElement>("#menu-quality")
          .value as VfxSettings["quality"],
        enabled: q<HTMLInputElement>("#menu-vfx").checked,
        shake: q<HTMLInputElement>("#menu-shake").checked,
        reduceFlashes: q<HTMLInputElement>("#menu-flashes").checked,
        ambient: q<HTMLInputElement>("#menu-ambient").checked,
        intensity: Number(q<HTMLInputElement>("#menu-intensity").value) / 100,
      });
    };
    const show = (on: boolean) => {
      q<HTMLElement>(".menu-copy").hidden = on;
      q<HTMLElement>(".menu-settings").hidden = !on;
    };
    q("#menu-battle").onclick = () => this.scene.start("battle");
    q("#menu-lab").onclick = () => this.scene.start("laboratory");
    q("#menu-settings").onclick = () => show(true);
    q("#menu-back").onclick = () => show(false);
    const key = (e: KeyboardEvent) => {
      if (e.code === "Escape") show(false);
    };
    window.addEventListener("keydown", key);
    this.events.once("shutdown", () => {
      root.remove();
      window.removeEventListener("keydown", key);
    });
  }
}
