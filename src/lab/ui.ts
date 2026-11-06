import { patternLibrary, categoryNames } from "../library/registry";
import type { RunOptions, Difficulty } from "../library/types";
import type { LaboratoryWorld } from "./world";
import { preview } from "./previews";
interface Actions {
  start: (o: Partial<RunOptions>) => void;
  restart: () => void;
  adjacent: (n: number) => void;
  gallery: () => void;
  home: () => void;
  pause: () => void;
  frame: () => void;
  speed: (n: number) => void;
  repeat: (on: boolean) => void;
  damage: (on: boolean) => void;
}
const levels =
  '<option value="easy">Easy</option><option value="normal" selected>Normal</option><option value="hard">Hard</option><option value="expert">Expert</option>';
const modes =
  '<option value="practice">자유 연습 · 무적</option><option value="challenge">실전 · HP 5</option><option value="debug">디버그</option>';
export class LaboratoryUI {
  readonly root = document.createElement("div");
  debug = false;
  trace = false;
  inGallery = true;
  private lastMode = "";
  private elapsed = 0;
  private readonly get = (id: string) =>
    this.root.querySelector<HTMLElement>("#" + id)!;
  constructor(
    parent: HTMLElement,
    private actions: Actions,
  ) {
    this.root.id = "lab-ui";
    this.root.innerHTML = `<section class="lab-gallery"><div class="lab-gallery-top"><div><span class="eyebrow">MOON GARDEN · GRIMOIRE XVIII</span><h1>패턴 연구소</h1><p>공격의 모양을 읽고, 나만의 회피 경로를 찾아보세요.</p></div><button data-action="home">메인 메뉴</button></div><div class="lab-filters"><label>분류 <select id="filter-category"><option value="all">전체 18종</option>${Object.entries(
      categoryNames,
    )
      .map(([v, n]) => `<option value="${v}">${n}</option>`)
      .join(
        "",
      )}</select></label><label>별점 <select id="filter-stars"><option value="all">전체 난이도</option>${[1, 2, 3, 4, 5].map((n) => `<option value="${n}">${"★".repeat(n)}</option>`).join("")}</select></label><label>플레이 <select id="gallery-mode">${modes}</select></label><label>설정 난이도 <select id="gallery-level">${levels}</select></label></div><div class="lab-cards">${patternLibrary.map((p) => `<article class="pattern-card" data-category="${p.category}" data-stars="${p.stars}"><div class="pattern-preview">${preview(p.id, "#" + p.color.toString(16).padStart(6, "0"))}<span>${p.id}</span></div><div class="pattern-card-title"><h2>${p.name}</h2><span class="stars">${"★".repeat(p.stars)}</span></div><small>${categoryNames[p.category]} · ${(p.telegraph + p.active + p.recovery).toFixed(1)}초${p.parry ? " · 패링 가능" : ""}</small><p>${p.description}</p><button data-pattern="${p.id}">${p.id} 시작 <span>→</span></button></article>`).join("")}</div><div class="lab-demos"><span>재사용 시연</span><button data-demo="sequence">연속 P01 → P03 → P08</button><button data-demo="composite">복합 P01 ＋ P03</button><small>시간·시드·반복은 실행 후 도구에서 조절할 수 있습니다.</small></div></section>
 <section class="lab-play" hidden><div class="lab-play-top"><div><span class="eyebrow">PATTERN LABORATORY <b id="lab-run-id"></b></span><h2 id="lab-name"></h2><p id="lab-hint"></p></div><div class="lab-readout"><strong id="lab-health"></strong><span id="lab-stage"></span><b id="lab-timer"></b><small id="lab-ability"></small></div></div><div class="lab-toolbar"><button data-action="previous" title="이전 패턴">← 이전</button><button data-action="restart">재시작 R</button><button data-action="next" title="다음 패턴">다음 →</button><button data-action="pause" id="lab-pause">일시정지 ESC</button><button data-action="tools">도구 F3</button><button data-action="gallery">패턴 선택</button><button data-action="home">메인 메뉴</button></div>
 <aside id="lab-tools" hidden><div class="eyebrow">실험 도구 <button data-action="tools">닫기</button></div><label>모드 <select id="lab-mode">${modes}</select></label><label>난이도 <select id="lab-level">${levels}</select></label><label>활성 구간 길이 <select id="lab-duration"><option value=".75">0.75배</option><option value="1" selected>1.0배</option><option value="1.25">1.25배</option><option value="1.5">1.5배</option></select></label><label>시뮬레이션 배속 <select id="lab-speed"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1.0×</option><option value="1.5">1.5×</option><option value="2">2.0×</option></select></label><label>재현 시드 <input id="lab-seed" type="number" min="1" max="4294967295" value="9874"></label><div class="lab-tool-buttons"><button data-action="apply">동일 시드 재시작</button><button data-action="random">랜덤 시드</button></div><label><input id="lab-repeat" type="checkbox"> 자동 반복</label><label><input id="lab-trace" type="checkbox"> 이동 궤적</label><label id="damage-option"><input id="lab-damage" type="checkbox"> 디버그 피격 허용</label><button data-action="frame">일시정지 중 1 프레임</button><pre id="lab-metrics"></pre><small>흰 점 r=5 · 점선은 무해한 예고<br>실선/영역의 윤곽이 실제 위험 범위입니다.<br>민트 발판은 위에서 내려올 때 착지합니다.</small></aside>
 <div id="lab-result" hidden><span class="eyebrow">OBSERVATION RECORD</span><h2></h2><p></p><pre id="lab-result-stats"></pre><div><button data-action="restart">다시 도전 R</button><button data-action="next">다음 패턴</button><button data-action="gallery">선택 화면</button></div></div></section>`;
    parent.append(this.root);
    this.root.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
      if (!b) return;
      if (b.dataset.pattern) this.startFromGallery(b.dataset.pattern, "single");
      else if (b.dataset.demo)
        this.startFromGallery("P01", b.dataset.demo as RunOptions["demo"]);
      else {
        const a = b.dataset.action;
        if (a === "home") actions.home();
        if (a === "gallery") actions.gallery();
        if (a === "restart") actions.restart();
        if (a === "previous") actions.adjacent(-1);
        if (a === "next") actions.adjacent(1);
        if (a === "pause") actions.pause();
        if (a === "frame") actions.frame();
        if (a === "tools") this.toggleDebug();
        if (a === "apply") actions.start(this.options());
        if (a === "random") {
          this.input("lab-seed").value = String(
            crypto.getRandomValues(new Uint32Array(1))[0] || 1,
          );
          actions.start(this.options());
        }
      }
      b.blur();
    });
    for (const id of ["filter-category", "filter-stars"])
      this.get(id).onchange = () => this.filter();
    for (const id of ["lab-level", "lab-duration", "lab-mode"])
      this.get(id).onchange = () => {
        const options = this.options();
        if (id === "lab-mode") options.repeat = options.mode === "practice";
        actions.start(options);
      };
    this.get("lab-speed").onchange = () =>
      actions.speed(Number(this.input("lab-speed").value));
    this.get("lab-repeat").onchange = () =>
      actions.repeat(this.input("lab-repeat").checked);
    this.get("lab-trace").onchange = () => {
      this.trace = this.input("lab-trace").checked;
    };
    this.get("lab-damage").onchange = () =>
      actions.damage(this.input("lab-damage").checked);
  }
  private input(id: string) {
    return this.root.querySelector<HTMLInputElement>("#" + id)!;
  }
  private options(): Partial<RunOptions> {
    return {
      mode: this.input("lab-mode").value as RunOptions["mode"],
      difficulty: this.input("lab-level").value as Difficulty,
      durationScale: Number(this.input("lab-duration").value),
      seed: Number(this.input("lab-seed").value) >>> 0 || 1,
      repeat: this.input("lab-repeat").checked,
    };
  }
  private startFromGallery(id: string, demo: RunOptions["demo"]) {
    const mode = this.input("gallery-mode").value as RunOptions["mode"];
    this.actions.start({
      id,
      demo,
      mode,
      difficulty: this.input("gallery-level").value as Difficulty,
      durationScale: 1,
      repeat: mode === "practice",
    });
  }
  private filter() {
    const category = this.input("filter-category").value,
      stars = this.input("filter-stars").value;
    this.root
      .querySelectorAll<HTMLElement>(".pattern-card")
      .forEach(
        (c) =>
          (c.hidden =
            !(category === "all" || c.dataset.category === category) ||
            !(stars === "all" || c.dataset.stars === stars)),
      );
  }
  gallery() {
    this.inGallery = true;
    this.get("lab-result").hidden = true;
    this.root.querySelector<HTMLElement>(".lab-gallery")!.hidden = false;
    this.root.querySelector<HTMLElement>(".lab-play")!.hidden = true;
  }
  prepare(w: LaboratoryWorld) {
    this.inGallery = false;
    this.root.querySelector<HTMLElement>(".lab-gallery")!.hidden = true;
    this.root.querySelector<HTMLElement>(".lab-play")!.hidden = false;
    const s = w.settings;
    for (const [id, value] of [
      ["lab-mode", s.mode],
      ["lab-level", s.difficulty],
      ["lab-duration", s.durationScale],
      ["lab-seed", s.seed],
    ])
      this.input(String(id)).value = String(value);
    this.input("lab-repeat").checked = s.repeat;
    this.input("lab-damage").checked = !w.god;
    if (this.lastMode !== s.mode) {
      this.debug = this.trace = s.mode === "debug";
      this.lastMode = s.mode;
    }
    this.get("lab-tools").hidden = !this.debug;
    this.input("lab-trace").checked = this.trace;
    this.get("damage-option").hidden = s.mode !== "debug";
    this.get("lab-result").hidden = true;
  }
  toggleDebug() {
    this.debug = !this.debug;
    this.get("lab-tools").hidden = !this.debug;
  }
  fit(canvas: HTMLCanvasElement) {
    const c = canvas.getBoundingClientRect(),
      p = this.root.parentElement!.getBoundingClientRect();
    Object.assign(this.root.style, {
      left: c.left - p.left + "px",
      top: c.top - p.top + "px",
      width: c.width + "px",
      height: c.height + "px",
    });
  }
  sync(w: LaboratoryWorld, fps: number, dt: number, force = false) {
    if (this.inGallery) return;
    this.elapsed += dt;
    if (this.elapsed < 0.08 && !force) return;
    this.elapsed = 0;
    const r = w.director.runners[0],
      demo = w.settings.demo;
    this.get("lab-run-id").textContent =
      demo === "single"
        ? r.definition.id
        : demo === "sequence"
          ? `SEQUENCE ${w.director.sequenceIndex + 1}/3`
          : "COMPOSITE";
    this.get("lab-name").textContent = w.director.runners
      .map((r) => r.definition.name)
      .join(" ＋ ");
    this.get("lab-hint").textContent = r.definition.hint;
    this.get("lab-health").textContent =
      "♥".repeat(Math.max(0, w.player.hp)) +
      "♡".repeat(5 - Math.max(0, w.player.hp));
    this.get("lab-health").className = w.god ? "practice-health" : "";
    this.get("lab-stage").textContent =
      w.mode === "paused"
        ? "PAUSED"
        : w.status === "success"
          ? "COMPLETE"
          : w.status === "defeat"
            ? "DEFEAT"
            : r.stage;
    this.get("lab-timer").textContent =
      Math.max(
        ...w.director.runners.map((r) => r.snapshot().remaining),
      ).toFixed(1) + "s";
    this.get("lab-ability").textContent =
      `${w.god ? "무적 연습" : "실전 HP"} · 대시 ${w.player.dashReady ? "준비" : "회복"} · 패링 ${w.parries}`;
    this.get("lab-pause").textContent =
      w.mode === "paused" ? "재개 ESC" : "일시정지 ESC";
    const stats = `생존 ${w.time.toFixed(2)}s · ${w.status}\n피격 접촉 ${w.stats.hits} · 대시 ${w.stats.dashes}\n패링 시도 ${w.stats.parryAttempts} / 성공 ${w.parries}\n평균 FPS ${fps.toFixed(1)}\n최대 탄환 ${w.stats.maxBullets} · 위험체 ${w.stats.maxHazards}`;
    if (this.debug)
      this.get("lab-metrics").textContent =
        `${r.definition.id} ${r.stage} ${r.stageAge.toFixed(2)}s\n${w.settings.difficulty} · 길이 ${w.settings.durationScale}× · seed ${w.settings.seed}\n탄환 ${w.bullets.count} / ${w.bullets.capacity}\n위험체 ${w.director.hazardPool.count} / 128\n위치 ${w.player.x.toFixed(1)}, ${w.player.y.toFixed(1)}\n속도 ${w.player.vx.toFixed(1)}, ${w.player.vy.toFixed(1)}\n점프 ${w.player.jumps}/2 · 공중대시 ${w.player.airDashUsed}\n${stats}`;
    const result = w.status === "success" || w.status === "defeat";
    this.get("lab-result").hidden = !result;
    if (result) {
      this.get("lab-result").querySelector("h2")!.textContent =
        w.status === "success" ? "PATTERN CLEAR" : "TRY AGAIN";
      this.get("lab-result").querySelector("p")!.textContent =
        w.settings.repeat && w.status === "success"
          ? "잠시 후 같은 시드로 다시 연습합니다."
          : "기록을 보고 다시 도전하거나 다음 패턴을 선택하세요.";
      this.get("lab-result-stats").textContent = stats;
    }
  }
  destroy() {
    this.root.remove();
  }
}
