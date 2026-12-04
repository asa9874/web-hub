import { C } from "./core/config";
import { patterns } from "./core/patterns";
import type { World } from "./core/world";
import type { PerformanceProbe } from "./perf";
import type { PolishModel } from "./polish/model";
import { saveSettings } from "./polish/settings";
import { HudMotion } from "./polish/hud-motion";
interface Actions {
  menu: () => void;
  resume: () => void;
  restart: () => void;
  pattern: (id: string | null, seed: number) => void;
  heal: () => void;
  bossReset: () => void;
  god: (on: boolean) => void;
  benchmark: () => void;
}
export class Hud {
  readonly root = document.createElement("div");
  debug = false;
  private elapsed = 0;
  private previousMode = "";
  private motion = new HudMotion();
  private lastWorld: World | null = null;
  private previousHp = 5;
  private get = (id: string) => this.root.querySelector<HTMLElement>("#" + id)!;
  constructor(
    parent: HTMLElement,
    actions: Actions,
    private polish: PolishModel,
  ) {
    this.root.id = "hud";
    const base = import.meta.env.BASE_URL + "assets/pixel/";
    this.root.innerHTML = `<div class="combat-hud"><div class="player-hud"><img class="hud-portrait" src="${base}player-portrait.png" alt="별 마법사 미오"><div class="eyebrow">별 마법사 <b>미오</b> <span class="live-dot"></span></div><div id="hp" aria-label="플레이어 체력"></div><div class="ability-row"><span id="dash-status"></span><span id="parry-status"></span></div></div><div class="boss-hud"><div class="boss-title"><span><i class="moon-icon">☾</i> 달빛 마녀 <b>루네</b></span><span id="phase"></span></div><div class="boss-track" role="progressbar" aria-label="보스 체력" aria-valuemin="0" aria-valuemax="1000"><div id="boss-fill"></div><span class="midpoint"></span></div><div class="boss-sub"><span id="pattern-status"></span><span id="boss-value"></span></div></div></div><div id="combat-toast" aria-live="polite"></div><div id="modal" class="modal" hidden><div class="modal-card"><div class="eyebrow">MINT & MOON · 달빛 정원</div><img id="result-portrait" src="${base}player-portrait.png" alt="미오"><h1></h1><p></p><div class="modal-buttons"><button id="resume">재개 <kbd>ESC</kbd></button><button id="retry">재도전 <kbd>R</kbd></button></div><div class="modal-controls">이동 A/D · 2단 점프 SPACE · 대시 SHIFT<br>반유도 사격 Z 홀드 · 금색 특수탄 패링 X</div></div></div><aside id="dev" hidden><div class="dev-title">DEVELOPMENT LAB <span>F3 닫기</span></div><pre id="metrics"></pre><div class="dev-row"><label>패턴 <select id="pattern"><option value="">전체 순환</option>${patterns.map((p) => `<option value="${p.id}">${p.name}</option>`).join("")}</select></label></div><div class="dev-row"><label>SEED <input id="seed" type="number" value="9874" min="1" max="4294967295"></label><button id="apply">동일 시드 재시작</button></div><div class="dev-row"><label><input id="god" type="checkbox"> 무적 디버그</label><button id="heal">HP 회복</button><button id="boss-reset">보스 HP 초기화</button></div><button id="benchmark">적 탄환 300발 성능 측정</button><small>점선=예고 · 밝은 실선 내부=위험.<br>금색 특수탄만 패링 가능 · 흰 점 = 피격 원 5px</small></aside>`;
    parent.append(this.root);
    const home = document.createElement("button");
    home.id = "battle-home";
    home.textContent = "메인 메뉴";
    home.onclick = actions.menu;
    this.get("modal").querySelector(".modal-buttons")!.append(home);
    this.get("hp").innerHTML = Array.from(
      { length: 5 },
      () => '<span class="hp-pip filled"></span>',
    ).join("");
    const lag = document.createElement("div");
    lag.id = "boss-lag";
    this.get("boss-fill").before(lag);
    const intro = document.createElement("div");
    intro.id = "boss-entrance";
    intro.innerHTML =
      "<span>MOON GARDEN</span><b>달빛 마녀 · 루네</b><small>조작하면 바로 시작</small>";
    this.root.append(intro);
    const controls = document.createElement("details");
    controls.id = "vfx-settings";
    controls.innerHTML =
      '<summary>연출 설정</summary><div class="vfx-options"><label>품질 <select id="vfx-quality"><option value="low">Low · 핵심 효과</option><option value="medium">Medium · 기본</option><option value="high">High · 추가 마법광</option></select></label><label><input id="vfx-enabled" type="checkbox"> VFX 사용</label><label><input id="vfx-shake" type="checkbox"> 화면 흔들림</label><label><input id="vfx-flashes" type="checkbox"> 강한 섬광 줄이기</label><label><input id="vfx-ambient" type="checkbox"> 배경 입자</label><label><input id="vfx-adaptive" type="checkbox"> 성능에 맞춰 자동 조절</label><label class="intensity-option">효과 강도 <input id="vfx-intensity" type="range" min="0" max="100" step="10"></label><small>적탄·위험 경계·패링 신호는 모든 설정에서 유지됩니다.</small></div>';
    this.get("modal").querySelector(".modal-card")!.append(controls);
    this.get("vfx-quality").onchange = () => {
      this.polish.configure({
        quality: this.root.querySelector<HTMLSelectElement>("#vfx-quality")!
          .value as "low" | "medium" | "high",
      });
      saveSettings(this.polish.settings);
    };
    for (const [id, key] of [
      ["enabled", "enabled"],
      ["shake", "shake"],
      ["flashes", "reduceFlashes"],
      ["ambient", "ambient"],
      ["adaptive", "adaptive"],
    ] as const)
      this.get("vfx-" + id).onchange = () => {
        this.polish.configure({
          [key]: this.root.querySelector<HTMLInputElement>("#vfx-" + id)!
            .checked,
        });
        saveSettings(this.polish.settings);
      };
    this.get("vfx-intensity").oninput = () => {
      this.polish.configure({
        intensity:
          Number(
            this.root.querySelector<HTMLInputElement>("#vfx-intensity")!.value,
          ) / 100,
      });
      saveSettings(this.polish.settings);
    };
    this.syncSettings();
    this.get("resume").onclick = actions.resume;
    this.get("retry").onclick = actions.restart;
    const pattern = () => {
      const id = this.root.querySelector<HTMLSelectElement>("#pattern")!.value,
        seed =
          Number(this.root.querySelector<HTMLInputElement>("#seed")!.value) >>>
          0;
      actions.pattern(id || null, seed || 1);
    };
    this.get("pattern").onchange = pattern;
    this.get("apply").onclick = pattern;
    this.get("heal").onclick = actions.heal;
    this.get("boss-reset").onclick = actions.bossReset;
    this.get("god").onchange = () =>
      actions.god(this.root.querySelector<HTMLInputElement>("#god")!.checked);
    this.get("benchmark").onclick = actions.benchmark;
    this.root.addEventListener("click", (e) => {
      if (e.target instanceof HTMLButtonElement) e.target.blur();
    });
  }
  private syncSettings() {
    const s = this.polish.settings;
    this.root.querySelector<HTMLSelectElement>("#vfx-quality")!.value =
      s.quality;
    for (const [id, key] of [
      ["enabled", "enabled"],
      ["shake", "shake"],
      ["flashes", "reduceFlashes"],
      ["ambient", "ambient"],
      ["adaptive", "adaptive"],
    ] as const)
      this.root.querySelector<HTMLInputElement>("#vfx-" + id)!.checked = s[key];
    this.root.querySelector<HTMLInputElement>("#vfx-intensity")!.value = String(
      Math.round(s.intensity * 100),
    );
    this.root.dataset.reduced = String(s.reducedMotion || s.reduceFlashes);
    this.root.dataset.motion = String(!s.enabled || s.reducedMotion);
  }
  toggle() {
    this.debug = !this.debug;
    this.get("dev").hidden = !this.debug;
  }
  fit(canvas: HTMLCanvasElement) {
    const c = canvas.getBoundingClientRect(),
      p = this.root.parentElement!.getBoundingClientRect();
    this.root.style.cssText = `left:${c.left - p.left}px;top:${c.top - p.top}px;width:${c.width}px;height:${c.height}px;--hud-scale:${Math.max(0.65, Math.min(1, c.width / 1100))}`;
  }
  sync(w: World, perf: PerformanceProbe, dt: number, force = false) {
    this.elapsed += dt;
    if (this.elapsed < 0.075 && !force && this.previousMode === w.mode) return;
    this.elapsed = 0;
    const p = w.player,
      b = w.boss;
    if (this.lastWorld !== w) {
      this.lastWorld = w;
      this.motion.reset(b.hp, this.polish.time);
      this.previousHp = 5;
    }
    const pips = this.root.querySelectorAll<HTMLElement>(".hp-pip");
    pips.forEach((pip, i) => {
      pip.classList.toggle("filled", i < p.hp);
      pip.classList.toggle("lost", i >= p.hp && i < this.previousHp);
    });
    this.previousHp = p.hp;
    this.root
      .querySelector(".player-hud")!
      .classList.toggle("hp-hit", this.polish.time - this.polish.hitAt < 0.2);
    this.root
      .querySelector(".player-hud")!
      .classList.toggle("hp-low", p.hp <= 2 && p.hp > 0);
    this.get("hp").setAttribute("aria-label", `플레이어 체력 ${p.hp} / 5`);
    this.get("boss-fill").style.width =
      `${(Math.max(0, b.hp) / C.boss.hp) * 100}%`;
    this.get("boss-lag").style.width =
      `${(Math.max(0, this.motion.update(b.hp, this.polish.time)) / C.boss.hp) * 100}%`;
    this.get("boss-fill").parentElement!.classList.toggle(
      "counter-hit",
      this.polish.time - this.polish.counterAt < 0.3,
    );
    this.get("boss-fill").parentElement!.classList.toggle(
      "phase-charge",
      b.state === "PhaseTransition",
    );
    this.root.classList.toggle(
      "entering",
      this.polish.introVisible && w.mode === "playing",
    );
    this.get("boss-entrance").hidden = !(
      this.polish.introVisible && w.mode === "playing"
    );
    this.get("boss-fill").parentElement!.setAttribute(
      "aria-valuenow",
      String(Math.max(0, b.hp)),
    );
    this.get("boss-value").textContent =
      `${Math.ceil(Math.max(0, b.hp))} / ${C.boss.hp}`;
    this.get("phase").textContent = `PHASE 0${b.phase}`;
    const states: Record<string, string> = {
      Idle: "전투 준비",
      Telegraph: "마력 응축",
      Attack: "시전 중",
      Recovery: "회복 중",
      PhaseTransition: "달의 각성",
      Defeated: "격파",
    };
    this.get("pattern-status").textContent = w.benchmark
      ? "성능 측정 · 적탄 300발"
      : `${w.director.current.name} · ${states[b.state]}`;
    this.get("dash-status").textContent = p.dashReady
      ? "SHIFT 대시 준비"
      : `SHIFT ${p.dashCooldown > 0 ? p.dashCooldown.toFixed(1) + "s" : "착지 필요"}`;
    this.get("dash-status").className = p.dashReady ? "ready" : "";
    this.get("parry-status").textContent =
      p.parryLeft > 0
        ? "X 패링 활성"
        : p.parryCooldown > 0
          ? "X 회복 중"
          : "X 패링 준비";
    this.get("parry-status").className = p.parryLeft > 0 ? "gold" : "";
    this.get("combat-toast").textContent =
      b.state === "PhaseTransition"
        ? "PHASE 02 / 탄막 강화"
        : w.effects.some((e) => e.kind === "parry")
          ? "PARRY! · 별빛 반격"
          : b.state === "Telegraph"
            ? w.director.current.hint
            : "";
    this.get("combat-toast").className = ["P16", "P17", "P18"].includes(
      w.director.current.id,
    )
      ? "gold"
      : "";
    const showModal =
      w.mode === "paused" ||
      ((w.mode === "victory" || w.mode === "defeat") &&
        this.polish.resultReady);
    this.get("modal").hidden = !showModal;
    this.root.classList.toggle("is-modal", showModal);
    if (showModal) {
      this.root.querySelector<HTMLImageElement>("#result-portrait")!.src =
        import.meta.env.BASE_URL + `assets/pixel/player-portrait.png`;
      this.get("modal").querySelector("h1")!.textContent =
        w.mode === "paused"
          ? "PAUSED"
          : w.mode === "victory"
            ? "VICTORY"
            : "DEFEAT";
      this.get("modal").querySelector("p")!.textContent =
        w.mode === "paused"
          ? "숨을 고르고, 다음 틈을 읽으세요."
          : `${w.time.toFixed(1)}초 · 패링 ${w.parries}회 · 명중 ${w.hits}발`;
      this.get("resume").hidden = w.mode !== "paused";
      if (this.previousMode !== w.mode)
        this.root
          .querySelector<HTMLButtonElement>(
            w.mode === "paused" ? "#resume" : "#retry",
          )!
          .focus({ preventScroll: true });
    }
    this.previousMode = showModal ? w.mode : "playing";
    this.syncSettings();
    this.root.querySelector<HTMLInputElement>("#god")!.checked = w.god;
    if (this.debug) {
      const f = perf.stats();
      this.get("metrics").textContent =
        `FPS ${f.fps.toFixed(1)}  frame p95 ${f.frameP95Ms.toFixed(1)}ms\nScene CPU p95 ${f.workP95Ms.toFixed(2)}ms\n탄환 ${w.bullets.count} / 적 ${w.bullets.enemyCount} / drop ${w.bullets.dropped}\n위치 ${p.x.toFixed(1)}, ${p.y.toFixed(1)}\n속도 ${p.vx.toFixed(1)}, ${p.vy.toFixed(1)}\n점프 ${p.jumps}/2 · 지상 ${p.grounded}\n대시 ${p.dashReady ? "READY" : "LOCKED"} · 공중사용 ${p.airDashUsed}\n무적 ${p.invulnerable || w.god} · 피격 원 r=${C.player.radius}\n보스 P${b.phase} / ${b.state}\n패턴 ${w.director.current.id} · seed ${w.options.seed ?? 9874}\n패링 활성 ${p.parryLeft.toFixed(3)}s / 성공 ${w.parries}\n반유도 적중 ${w.hits}/${w.shots}\nVFX ${this.polish.settings.quality} → ${this.polish.effectiveQuality}\n강도 ${Math.round(this.polish.settings.intensity * 100)}% / 객체 풀 고정`;
    }
  }
  destroy() {
    this.root.remove();
  }
}
