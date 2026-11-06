import './codex.css';
import { AnimationPreview, PREVIEW_CLIPS } from './animationPreview.ts';
import type { PreviewClip } from './animationPreview.ts';
import { SpritePreview, MOMO_PREVIEW_CLIPS } from './spritePreview.ts';
import { CHARACTER_RECORDS } from './characterRecords.ts';
import type { CharacterRecord } from './characterRecords.ts';

const escape = (text: string) => text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const paragraphs = (text: string) => escape(text).replace(/\n/g,'<br>');

function detailMarkup(record: CharacterRecord): string {
  const first = record.artworks[0], animated = record.motion === 'animated';
  const clips = animated
    ? PREVIEW_CLIPS.map((clip,index)=>`<button type="button" data-clip="${clip.id}" aria-pressed="${index===0}">${clip.label}</button>`).join('')
    : MOMO_PREVIEW_CLIPS.map((clip,index)=>`<button type="button" data-clip="${clip.id}" aria-pressed="${index===0}">${clip.label}</button>`).join('')+'<button type="button" disabled>달리기 · 준비 중</button><button type="button" disabled>점프 · 준비 중</button>';
  return `
    <aside class="codex-profile-side">
      <button type="button" class="codex-back" data-back>← 인물 목록</button>
      <div class="codex-side-art"><img src="${record.body}" loading="lazy" alt="${record.name}의 전신"></div>
      <div class="codex-side-name"><span class="codex-eyebrow">${record.id==='momo'?'토끼 수인 소녀':'토끼귀 검객'}</span><h3>${record.name}</h3><p>${record.tagline}</p></div>
    </aside>
    <div class="codex-record">
      <div class="codex-tabs" role="tablist" aria-label="${record.name} 기록 분류">
        <button type="button" id="codex-tab-profile" role="tab" aria-selected="true" aria-controls="codex-profile" data-tab="profile">설정 텍스트</button>
        <button type="button" id="codex-tab-art" role="tab" aria-selected="false" aria-controls="codex-art" tabindex="-1" data-tab="art">설정화</button>
        <button type="button" id="codex-tab-motion" role="tab" aria-selected="false" aria-controls="codex-motion" tabindex="-1" data-tab="motion">동작 애니메이션</button>
      </div>
      <div class="codex-panel" id="codex-profile" role="tabpanel" aria-labelledby="codex-tab-profile" tabindex="0">
        <span class="codex-eyebrow">인물 설정</span><h3>${record.role}</h3>
        <p class="codex-lead">${paragraphs(record.summary)}</p>
        <dl class="codex-facts">${record.facts.map(fact=>`<div><dt>${escape(fact.label)}</dt><dd>${escape(fact.text)}</dd></div>`).join('')}</dl>
        ${record.draft ? `<section class="codex-draft"><span class="codex-eyebrow">이야기 구상</span><h4>${record.draft.title}</h4>${record.draft.paragraphs.map(text=>`<p>${escape(text)}</p>`).join('')}</section>` : ''}
        <h4 class="codex-palette-title">주요 색상</h4>
        <div class="codex-palette">${record.palette.map(([color,label])=>`<span><i style="background:${color}"></i>${label}</span>`).join('')}</div>
      </div>
      <div class="codex-panel codex-art-panel" id="codex-art" role="tabpanel" aria-labelledby="codex-tab-art" hidden>
        <div class="codex-panel-heading"><div><span class="codex-eyebrow">원화 모음 · ${record.artworks.length}장</span><h3 data-art-name>${first.name}</h3></div><button type="button" class="codex-text-button" data-enlarge>크게 보기 ↗</button></div>
        <button type="button" class="codex-art-stage" data-enlarge aria-label="선택한 설정화 크게 보기"><img data-art-image src="${first.url}" loading="lazy" alt="${record.name} ${first.name}"></button>
        <p class="codex-art-caption" data-art-note>${first.note}</p>
        <div class="codex-art-list" aria-label="설정화 선택">${record.artworks.map((art,index)=>`<button type="button" data-art="${index}" aria-pressed="${index===0}"><img src="${art.url}" class="${art.pixel?'codex-pixel':''}" loading="lazy" alt=""><span>${art.name}</span></button>`).join('')}</div>
      </div>
      <div class="codex-panel codex-motion-panel" id="codex-motion" role="tabpanel" aria-labelledby="codex-tab-motion" hidden>
        <div class="codex-panel-heading"><div><span class="codex-eyebrow">움직임 기록</span><h3>동작 애니메이션</h3></div><span class="codex-pixel-label">도트 원본</span></div>
        ${animated?'':'<p class="codex-motion-availability">대기 · 6프레임 / 걷기 · 8프레임 완성 / 달리기·점프는 제작 예정</p>'}
        <div class="codex-clip-list" aria-label="동작 선택">${clips}</div>
        <div class="codex-motion-stage"><canvas id="codex-animation" width="320" height="256" data-character="${record.id}" role="img" aria-label="${record.name} 대기 애니메이션 미리보기"></canvas><span class="codex-motion-name" data-motion-name>대기</span></div>
        <div class="codex-player-controls">
          <button type="button" data-play aria-label="애니메이션 일시정지">Ⅱ 일시정지</button>
          <button type="button" data-step>한 장씩</button>
          <button type="button" data-flip>방향 전환</button>
          <label>속도 <select data-speed aria-label="애니메이션 재생 속도"><option value="0.5">0.5배</option><option value="1" selected>1배</option><option value="1.5">1.5배</option></select></label>
        </div>
        <p class="codex-motion-note" data-motion-note>${animated?PREVIEW_CLIPS[0].note:MOMO_PREVIEW_CLIPS[0].note}</p>
      </div>
    </div>`;
}

export class CharacterCodex {
  private readonly dialog = document.createElement('dialog');
  private readonly lightbox = document.createElement('dialog');
  private preview?: AnimationPreview | SpritePreview;
  private record = CHARACTER_RECORDS[0];
  private artIndex = 0;
  private selectedTab = 'profile';
  private playing = true;
  private returnFocus: HTMLElement | null = null;

  get isOpen(): boolean { return this.dialog.open; }

  constructor(private readonly onOpen: () => void, private readonly onClose: () => void) {
    this.dialog.className = 'codex-dialog';
    this.dialog.setAttribute('aria-labelledby','codex-title');
    this.dialog.innerHTML = `
      <header class="codex-header">
        <div class="codex-heading"><span class="moon-mark" aria-hidden="true"></span><div><h2 id="codex-title">설정집</h2><p>달맞이 마을 · 인물 기록</p></div></div>
        <button type="button" class="codex-close" data-close aria-label="설정집 닫기">×</button>
      </header>
      <section class="codex-collection" data-collection aria-label="캐릭터 목록">
        <div class="codex-collection-intro"><span class="codex-eyebrow">인물 기록 · 둘</span><h3>달빛과<br>등불 사이</h3><p>인물을 선택해 설정과 원화,<br>움직임을 살펴보세요.</p><span class="codex-rule"></span></div>
        ${CHARACTER_RECORDS.map(record=>`<button type="button" class="codex-character" data-character="${record.id}" aria-label="${record.name} 상세 보기">
          <span class="codex-character-moon" aria-hidden="true"></span>
          <img src="${record.portrait}" loading="lazy" alt="${record.name}의 초상화">
          <span class="codex-character-copy"><small>${record.role}</small><strong>${record.name}</strong><span>인물 기록 열기 <b aria-hidden="true">↗</b></span></span>
        </button>`).join('')}
      </section>
      <section class="codex-detail" data-detail hidden aria-label="인물 상세 기록"></section>`;
    this.lightbox.className = 'codex-lightbox';
    this.lightbox.innerHTML = '<header><h3 data-lightbox-title></h3><div><a data-original target="_blank" rel="noopener">원본 열기 ↗</a><button type="button" class="codex-close" aria-label="확대 보기 닫기">×</button></div></header><div class="codex-lightbox-image"><img alt=""></div>';
    document.body.append(this.dialog,this.lightbox);
    this.dialog.addEventListener('click',event=>this.click(event));
    this.dialog.addEventListener('keydown',event=>{
      if (!(event.target instanceof Element) || !event.target.closest('[data-tab]')) return;
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const tabs=['profile','art','motion'],index=tabs.indexOf(this.selectedTab);
      const next=event.key==='Home'?0:event.key==='End'?2:(index+(event.key==='ArrowRight'?1:2))%3;
      this.selectTab(tabs[next]);this.find(`[data-tab="${tabs[next]}"]`).focus();
    });
    this.dialog.addEventListener('change',event=>{
      if (event.target instanceof HTMLSelectElement && event.target.matches('[data-speed]')) this.preview?.setSpeed(Number(event.target.value));
    });
    this.lightbox.querySelector('button')!.addEventListener('click',()=>this.lightbox.close());
    for(const dialog of [this.dialog,this.lightbox]) dialog.addEventListener('click',event=>{
      const rect=dialog.getBoundingClientRect();
      if(event.target===dialog && (event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom))dialog.close();
    });
    this.dialog.addEventListener('close',()=>{
      this.lightbox.close();this.preview?.setActive(false);document.body.classList.remove('codex-open');
      document.getElementById('codex-button')?.setAttribute('aria-expanded','false');
      this.onClose();this.returnFocus?.focus();
    });
  }

  private find<T extends HTMLElement>(selector: string): T { return this.dialog.querySelector<T>(selector)!; }

  private click(event: MouseEvent): void {
    const button=(event.target as Element).closest<HTMLButtonElement>('button');
    if(!button||button.disabled)return;
    if(button.hasAttribute('data-close'))this.dialog.close();
    else if(button.dataset.character)this.selectCharacter(button.dataset.character);
    else if(button.hasAttribute('data-back')){
      this.find('[data-detail]').hidden=true;this.find('[data-collection]').hidden=false;
      this.preview?.setActive(false);this.find(`[data-character="${this.record.id}"]`).focus();
    }else if(button.dataset.tab)this.selectTab(button.dataset.tab);
    else if(button.dataset.art!==undefined)this.selectArt(Number(button.dataset.art));
    else if(button.hasAttribute('data-enlarge'))this.enlarge();
    else if(button.dataset.clip && this.preview instanceof AnimationPreview){
      const clip=PREVIEW_CLIPS.find(item=>item.id===button.dataset.clip);if(!clip)return;
      this.preview.select(clip.id as PreviewClip);
      this.find('[data-motion-name]').textContent=clip.label;this.find('[data-motion-note]').textContent=clip.note;
      this.find('canvas').setAttribute('aria-label',`${this.record.name} ${clip.label} 애니메이션 미리보기`);
      this.dialog.querySelectorAll('[data-clip]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    }else if(button.dataset.clip&&this.preview instanceof SpritePreview){
      const clip=MOMO_PREVIEW_CLIPS.find(item=>item.id===button.dataset.clip);if(!clip)return;
      this.preview.select(clip.id);
      this.find('[data-motion-name]').textContent=clip.label;this.find('[data-motion-note]').textContent=clip.note;
      this.find('canvas').setAttribute('aria-label',`${this.record.name} ${clip.label} 애니메이션 미리보기`);
      this.dialog.querySelectorAll('[data-clip]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    }else if(button.hasAttribute('data-play'))this.setPlaying(!this.playing);
    else if(button.hasAttribute('data-step')&&this.preview){this.setPlaying(false);this.preview.advanceFrame();}
    else if(button.hasAttribute('data-flip'))this.preview?.flip();
  }

  private selectCharacter(id: string): void {
    const record=CHARACTER_RECORDS.find(item=>item.id===id);if(!record)return;
    this.preview?.destroy();this.preview=undefined;this.record=record;this.artIndex=0;this.playing=true;
    this.find('[data-collection]').hidden=true;
    const detail=this.find('[data-detail]');detail.hidden=false;detail.dataset.character=record.id;
    detail.setAttribute('aria-label',`${record.name} 캐릭터 기록`);detail.innerHTML=detailMarkup(record);
    this.selectTab('profile');this.find('[data-tab="profile"]').focus();
  }

  private selectArt(index: number): void {
    const art=this.record.artworks[index];if(!art)return;
    this.artIndex=index;
    const image=this.find<HTMLImageElement>('[data-art-image]');image.src=art.url;image.alt=`${this.record.name} ${art.name}`;
    image.classList.toggle('codex-pixel',!!art.pixel);
    this.find('[data-art-name]').textContent=art.name;this.find('[data-art-note]').textContent=art.note;
    this.dialog.querySelectorAll<HTMLElement>('[data-art]').forEach(item=>item.setAttribute('aria-pressed',String(Number(item.dataset.art)===index)));
  }

  private enlarge(): void {
    const art=this.record.artworks[this.artIndex];
    this.lightbox.setAttribute('aria-label',`${this.record.name} 설정화 확대 보기`);
    this.lightbox.querySelector('h3')!.textContent=`${this.record.name} · ${art.name}`;
    const image=this.lightbox.querySelector('img')!;image.src=art.url;image.alt=`${this.record.name} ${art.name} 원본`;
    image.classList.toggle('codex-pixel',!!art.pixel);this.lightbox.querySelector('a')!.href=art.url;this.lightbox.showModal();
  }

  open(): void {
    if(this.isOpen)return;
    this.returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
    this.onOpen();document.body.classList.add('codex-open');
    this.find('[data-collection]').hidden=false;this.find('[data-detail]').hidden=true;this.preview?.setActive(false);
    document.getElementById('codex-button')?.setAttribute('aria-expanded','true');
    this.dialog.showModal();this.find('[data-character]').focus();
  }

  private setPlaying(value: boolean): void {
    if(!this.preview)return;
    this.playing=value;this.preview.setPlaying(value);
    const button=this.find<HTMLButtonElement>('[data-play]');button.textContent=value?'Ⅱ 일시정지':'▶ 재생';
    button.setAttribute('aria-label',value?'애니메이션 일시정지':'애니메이션 재생');
  }

  private selectTab(tab: string): void {
    this.selectedTab=tab;
    this.dialog.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(button=>{
      const selected=button.dataset.tab===tab;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;
      this.find(`#codex-${button.dataset.tab}`).hidden=!selected;
    });
    if(tab==='motion'&&!this.preview){
      const canvas=this.find<HTMLCanvasElement>('canvas');
      this.preview=this.record.motion==='animated'?new AnimationPreview(canvas):new SpritePreview(canvas);
    }
    this.preview?.setActive(tab==='motion');
  }
}
