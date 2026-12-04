export const BUS_NAMES = {
  ui: 'UI',
  sfx: 'SFX',
  ambience: 'Ambience',
  music: 'Music',
} as const;

export type Bus = keyof typeof BUS_NAMES;
export const BUSES = Object.keys(BUS_NAMES) as Bus[];
export const DEFAULT_LEVELS: Record<Bus, number> = { ui: .85, sfx: .94, ambience: .66, music: .74 };

type Layer = { file: string; gain: number; delay?: number; body?: boolean };
export type Cue = {
  label: string;
  bus: Bus;
  count: number;
  cooldown: number;
  limit: number;
  priority: number;
  pitch: number;
  layers: Layer[];
};

const single = (file: string, gain: number): Layer[] => [{ file, gain }];

export const CUES = {
  footstep: { label: '발소리', bus: 'sfx', count: 4, cooldown: 105, limit: 2, priority: 1, pitch: 48, layers: single('footstep', .92) },
  jump: { label: '점프', bus: 'sfx', count: 3, cooldown: 95, limit: 2, priority: 2, pitch: 38, layers: single('jump', .95) },
  airJump: { label: '2단 점프', bus: 'sfx', count: 3, cooldown: 95, limit: 1, priority: 2, pitch: 34, layers: [
    { file: 'jump', gain: .90 },
    { file: 'swing', gain: .48, delay: .012 },
  ] },
  playerDodge: { label: '돌진 회피', bus: 'sfx', count: 3, cooldown: 165, limit: 1, priority: 2, pitch: 40, layers: [
    { file: 'swing', gain: .57 },
    { file: 'footstep', gain: .45, delay: .012 },
  ] },
  land: { label: '착지', bus: 'sfx', count: 3, cooldown: 110, limit: 2, priority: 2, pitch: 44, layers: single('land', .97) },
  swing: { label: '공격 · 대나무', bus: 'sfx', count: 4, cooldown: 120, limit: 2, priority: 2, pitch: 46, layers: single('swing', .94) },
  knightRush: { label: '전사 인형 · 돌격', bus: 'sfx', count: 2, cooldown: 280, limit: 1, priority: 3, pitch: 22, layers: [
    { file: 'wind', gain: .85 }, { file: 'swing', gain: .95, delay: .015 },
    { file: 'hit-body', gain: .32, delay: .035, body: true },
  ] },
  knightCut: { label: '전사 인형 · 검격', bus: 'sfx', count: 3, cooldown: 300, limit: 1, priority: 4, pitch: 20, layers: [
    { file: 'hit-edge', gain: .86 }, { file: 'swing', gain: .95, delay: .012 },
    { file: 'hit-body', gain: .5, delay: .025, body: true }, { file: 'hit-tail', gain: .48, delay: .065 },
  ] },
  mageCharge: { label: '마법사 인형 · 불꽃 응축', bus: 'sfx', count: 2, cooldown: 500, limit: 1, priority: 3, pitch: 18, layers: [
    { file: 'wind', gain: .8 }, { file: 'hit-tail', gain: .34, delay: .12 },
  ] },
  mageFire: { label: '마법사 인형 · 화염구 발사', bus: 'sfx', count: 2, cooldown: 280, limit: 1, priority: 3, pitch: 25, layers: [
    { file: 'swing', gain: 1 }, { file: 'wind', gain: .6, delay: .018 },
    { file: 'hit-edge', gain: .36, delay: .03 },
  ] },
  mageBlast: { label: '마법사 인형 · 화염 폭파', bus: 'sfx', count: 2, cooldown: 300, limit: 1, priority: 4, pitch: 15, layers: [
    { file: 'hit-body', gain: .95, body: true }, { file: 'slime-land', gain: .65, delay: .022 },
    { file: 'hit-edge', gain: .5, delay: .012 }, { file: 'hit-tail', gain: .7, delay: .07 },
  ] },
  humanWind: { label: '인간 전사 · 검세 응축', bus: 'sfx', count: 2, cooldown: 500, limit: 1, priority: 3, pitch: 16, layers: [
    { file: 'wind', gain: .8 }, { file: 'swing', gain: .35, delay: .15 },
  ] },
  humanCut: { label: '인간 전사 · 난무 검격', bus: 'sfx', count: 3, cooldown: 75, limit: 3, priority: 4, pitch: 35, layers: [
    { file: 'hit-edge', gain: .72 }, { file: 'swing', gain: .85, delay: .01 },
    { file: 'hit-body', gain: .28, delay: .02, body: true }, { file: 'hit-tail', gain: .32, delay: .045 },
  ] },
  memoryGather: { label: '엘리스 · 과거의 기억', bus: 'sfx', count: 2, cooldown: 900, limit: 1, priority: 4, pitch: 8, layers: [
    { file: 'wind', gain: .95 }, { file: 'hit-tail', gain: .65, delay: .18 },
  ] },
  memorySeal: { label: '엘리스 · 얼음 봉인', bus: 'sfx', count: 2, cooldown: 700, limit: 1, priority: 4, pitch: 18, layers: [
    { file: 'hit-edge', gain: .85 }, { file: 'hit-body', gain: .6, body: true, delay: .02 },
    { file: 'wind', gain: .65, delay: .04 }, { file: 'hit-tail', gain: .7, delay: .12 },
  ] },
  iceCharge: { label: '마법사 인형 · 서리 응축', bus: 'sfx', count: 2, cooldown: 500, limit: 1, priority: 3, pitch: 30, layers: [
    { file: 'wind', gain: .7 }, { file: 'hit-tail', gain: .5, delay: .1 },
  ] },
  iceRise: { label: '마법사 인형 · 빙창 파열', bus: 'sfx', count: 3, cooldown: 80, limit: 3, priority: 3, pitch: 55, layers: [
    { file: 'hit-edge', gain: .72 }, { file: 'swing', gain: .48, delay: .01 },
    { file: 'hit-body', gain: .28, delay: .018, body: true }, { file: 'hit-tail', gain: .3, delay: .04 },
  ] },
  saintPrayer: { label: '성녀 인형 · 기도', bus: 'sfx', count: 2, cooldown: 600, limit: 1, priority: 3, pitch: 12, layers: [
    { file: 'wind', gain: .7 }, { file: 'hit-tail', gain: .4, delay: .1 },
  ] },
  paperGather: { label: '엘리스 · 종이 세계 응축', bus: 'sfx', count: 2, cooldown: 800, limit: 1, priority: 4, pitch: 10, layers: [
    { file: 'wind', gain: 1 }, { file: 'hit-tail', gain: .7, delay: .16 },
    { file: 'swing', gain: .55, delay: .3 },
  ] },
  paperUnfold: { label: '엘리스 · 세계 펼치기', bus: 'sfx', count: 2, cooldown: 700, limit: 1, priority: 5, pitch: 8, layers: [
    { file: 'swing', gain: 1 }, { file: 'hit-body', gain: .85, delay: .015, body: true },
    { file: 'wind', gain: .9, delay: .045 }, { file: 'hit-tail', gain: .6, delay: .12 },
  ] },
  paperEvolve: { label: '엘리스 · 종이 인형 각성', bus: 'sfx', count: 2, cooldown: 250, limit: 2, priority: 4, pitch: 13, layers: [
    { file: 'hit-edge', gain: .75 }, { file: 'swing', gain: .65, delay: .012 },
    { file: 'hit-body', gain: .5, delay: .025, body: true }, { file: 'hit-tail', gain: .6, delay: .065 },
  ] },
  saintLock: { label: '성녀 인형 · 빛의 봉인', bus: 'sfx', count: 2, cooldown: 300, limit: 1, priority: 3, pitch: 16, layers: [
    { file: 'hit-edge', gain: .4 }, { file: 'swing', gain: .32, delay: .025 },
  ] },
  saintBeam: { label: '성녀 인형 · 신성 광선', bus: 'sfx', count: 2, cooldown: 450, limit: 1, priority: 4, pitch: 12, layers: [
    { file: 'swing', gain: 1 }, { file: 'wind', gain: .72, delay: .015 },
  ] },
  saintImpact: { label: '성녀 인형 · 신성 강림', bus: 'sfx', count: 2, cooldown: 450, limit: 1, priority: 4, pitch: 10, layers: [
    { file: 'hit-edge', gain: .55 }, { file: 'hit-body', gain: .9, delay: .018, body: true },
    { file: 'slime-land', gain: .55, delay: .035 }, { file: 'hit-tail', gain: .65, delay: .08 },
  ] },
  talisman: { label: '부적 투척', bus: 'sfx', count: 3, cooldown: 180, limit: 2, priority: 2, pitch: 28, layers: [
    { file: 'swing', gain: .68 },
    { file: 'jump', gain: .38, delay: .019 },
  ] },
  moonSealCast: { label: '무녀 · 월광부 발사', bus: 'sfx', count: 2, cooldown: 130, limit: 2, priority: 2, pitch: 24, layers: [
    { file: 'swing', gain: .48 }, { file: 'wind', gain: .25, delay: .008 },
    { file: 'hit-edge', gain: .15, delay: .015 },
  ] },
  moonSealHit: { label: '무녀 · 월광 봉인 파열', bus: 'sfx', count: 2, cooldown: 90, limit: 2, priority: 4, pitch: 20, layers: [
    { file: 'hit-edge', gain: .67 }, { file: 'hit-body', gain: .48, delay: .012, body: true },
    { file: 'hit-tail', gain: .34, delay: .037 },
  ] },
  hit: { label: '슬라임 명중', bus: 'sfx', count: 3, cooldown: 95, limit: 1, priority: 4, pitch: 30, layers: [
    { file: 'hit-edge', gain: .92 },
    { file: 'hit-body', gain: .85, delay: .014, body: true },
    { file: 'hit-tail', gain: .72, delay: .04 },
  ] },
  hurt: { label: '플레이어 피격', bus: 'sfx', count: 3, cooldown: 115, limit: 1, priority: 4, pitch: 34, layers: [
    { file: 'hurt-edge', gain: .92 },
    { file: 'hurt-body', gain: .90, delay: .014, body: true },
    { file: 'hurt-tail', gain: .60, delay: .039 },
  ] },
  wind: { label: '슬라임 움츠림', bus: 'sfx', count: 2, cooldown: 220, limit: 1, priority: 1, pitch: 35, layers: single('wind', .72) },
  swordRushWind: {label:'검성 · 돌진 전조',bus:'sfx',count:2,cooldown:500,limit:1,priority:3,pitch:24,layers:[
    {file:'wind',gain:.45},{file:'hit-edge',gain:.18,delay:.08},
  ]},
  swordBladeWind: {label:'검성 · 검술 예고',bus:'sfx',count:2,cooldown:180,limit:2,priority:3,pitch:18,layers:[
    {file:'wind',gain:.35},{file:'hit-edge',gain:.21,delay:.055},
  ]},
  swordBladeCut: {label:'검성 · 연풍 검격',bus:'sfx',count:3,cooldown:100,limit:2,priority:4,pitch:40,layers:[
    {file:'swing',gain:.95},{file:'hit-edge',gain:.58,delay:.009},{file:'hit-tail',gain:.34,delay:.036},
  ]},
  swordBladeRise: {label:'검성 · 승월',bus:'sfx',count:2,cooldown:250,limit:1,priority:4,pitch:28,layers:[
    {file:'swing',gain:1},{file:'wind',gain:.42,delay:.025},{file:'hit-edge',gain:.7,delay:.012},
  ]},
  swordBladeLeap: {label:'검성 · 도약',bus:'sfx',count:2,cooldown:250,limit:1,priority:2,pitch:22,layers:[
    {file:'footstep',gain:.5},{file:'wind',gain:.42,delay:.02},
  ]},
  swordBladeLand: {label:'검성 · 낙엽 착검',bus:'sfx',count:2,cooldown:250,limit:1,priority:4,pitch:12,layers:[
    {file:'hit-edge',gain:.86},{file:'hit-body',gain:.63,delay:.012,body:true},{file:'slime-land',gain:.38,delay:.024},{file:'hit-tail',gain:.5,delay:.045},
  ]},
  swordRushCut: {label:'검성 · 질풍 베기',bus:'sfx',count:2,cooldown:400,limit:1,priority:4,pitch:28,layers:[
    {file:'swing',gain:1},{file:'hit-edge',gain:.68,delay:.012},{file:'hit-tail',gain:.5,delay:.045},
  ]},
  swordRushBrake: {label:'검성 · 돌진 제동',bus:'sfx',count:2,cooldown:400,limit:1,priority:2,pitch:12,layers:[
    {file:'footstep',gain:.55},{file:'wind',gain:.22,delay:.02},
  ]},
  iaiFocus: {label:'검성 · 초집중',bus:'sfx',count:2,cooldown:1800,limit:1,priority:3,pitch:12,layers:[
    {file:'wind',gain:.48},{file:'hit-tail',gain:.2,delay:.45},
    {file:'wind',gain:.38,delay:1.15},{file:'hit-body',gain:.18,delay:1.85,body:true},
  ]},
  iaiLock: {label:'검성 · 발도 직전',bus:'sfx',count:2,cooldown:600,limit:1,priority:3,pitch:26,layers:[
    {file:'hit-edge',gain:.4},{file:'wind',gain:.35,delay:.04},
  ]},
  iaiCut: {label:'검성 · 단천 발도',bus:'sfx',count:2,cooldown:1000,limit:1,priority:4,pitch:18,layers:[
    {file:'swing',gain:1},{file:'hit-edge',gain:.95},{file:'hit-body',gain:.9,delay:.02,body:true},{file:'hit-tail',gain:.8,delay:.07},
  ]},
  iaiClose: {label:'검성 · 공간 복원',bus:'sfx',count:2,cooldown:800,limit:1,priority:2,pitch:12,layers:[
    {file:'wind',gain:.3},{file:'swing',gain:.25,delay:.03},
  ]},
  blackThunderLock: { label:'검성 · 흑뢰 예고',bus:'sfx',count:2,cooldown:300,limit:1,priority:3,pitch:16,layers:[
    {file:'wind',gain:.52},{file:'hit-edge',gain:.18,delay:.1},
  ] },
  blackThunderCharge: { label:'검성 · 흑뢰 각성',bus:'sfx',count:2,cooldown:600,limit:1,priority:4,pitch:12,layers:[
    {file:'wind',gain:.8},{file:'hit-tail',gain:.7,delay:.28},{file:'hit-body',gain:.8,delay:.36,body:true},
  ] },
  blackThunderStrike: { label:'검성 · 흑뢰 낙하',bus:'sfx',count:2,cooldown:200,limit:2,priority:4,pitch:18,layers:[
    {file:'hit-edge',gain:1},{file:'hit-body',gain:.92,delay:.012,body:true},
    {file:'slime-land',gain:.5,delay:.035},{file:'hit-tail',gain:.8,delay:.065},
  ] },
  blackKnifeWind: { label: '용소녀 · 흑염칼 응축', bus: 'sfx', count: 2, cooldown: 500, limit: 1, priority: 3, pitch: 16, layers: [
    { file: 'wind', gain: .75 }, { file: 'hit-tail', gain: .5, delay: .1 },
  ] },
  blackKnifeThrow: { label: '용소녀 · 흑염칼 투척', bus: 'sfx', count: 2, cooldown: 300, limit: 1, priority: 3, pitch: 28, layers: [
    { file: 'swing', gain: .95 }, { file: 'hit-edge', gain: .45, delay: .015 },
  ] },
  blackKnifeBlast: { label: '용소녀 · 흑염 폭발', bus: 'sfx', count: 2, cooldown: 350, limit: 1, priority: 4, pitch: 12, layers: [
    { file: 'hit-body', gain: .95, body: true }, { file: 'hit-edge', gain: .7, delay: .012 },
    { file: 'wind', gain: .8, delay: .025 }, { file: 'hit-tail', gain: .8, delay: .07 },
  ] },
  dragonInhale: { label: '용소녀 브레스 전조', bus: 'sfx', count: 2, cooldown: 500, limit: 1, priority: 3, pitch: 12, layers: [
    { file: 'wind', gain: .9 },
    { file: 'hit-body', gain: .22, delay: .2, body: true },
  ] },
  dragonBreath: { label: '용소녀 브레스 분출', bus: 'sfx', count: 2, cooldown: 950, limit: 1, priority: 4, pitch: 14, layers: [
    { file: 'hit-body', gain: .68, body: true },
    { file: 'swing', gain: .86, delay: .015 },
    { file: 'wind', gain: .87, delay: .11 },
    { file: 'swing', gain: .45, delay: .35 },
    { file: 'wind', gain: .52, delay: .56 },
    { file: 'hit-tail', gain: .35, delay: .8 },
  ] },
  dragonTailLaunch: { label: '용소녀 도약 꼬리 회전', bus: 'sfx', count: 2, cooldown: 650, limit: 1, priority: 3, pitch: 24, layers: [
    { file: 'jump', gain: .8 },
    { file: 'swing', gain: .65, delay: .15 },
    { file: 'swing', gain: .95, delay: .32 },
    { file: 'wind', gain: .4, delay: .4 },
  ] },
  dragonInkCharge: { label: '용소녀 묵용 각성 응축', bus: 'sfx', count: 1, cooldown: 1000, limit: 1, priority: 4, pitch: 0, layers: [
    { file: 'wind', gain: .9 },
    { file: 'hit-body', gain: .38, delay: .2, body: true },
    { file: 'wind', gain: .65, delay: .42 },
  ] },
  dragonInkBurst: { label: '용소녀 묵용 진심 해방', bus: 'sfx', count: 1, cooldown: 1000, limit: 1, priority: 5, pitch: 0, layers: [
    { file: 'hit-body', gain: 1, body: true },
    { file: 'swing', gain: .9, delay: .025 },
    { file: 'land', gain: .75, delay: .08 },
    { file: 'hit-tail', gain: .8, delay: .16 },
  ] },
  mukhwaGather: { label: '묵화 · 먹빛 세계 소환', bus: 'sfx', count: 1, cooldown: 1500, limit: 1, priority: 4, pitch: 0, layers: [
    { file: 'wind', gain: .8 },
    { file: 'hit-body', gain: .35, delay: .3, body: true },
    { file: 'wind', gain: .6, delay: .6 },
    { file: 'hit-tail', gain: .38, delay: .95 },
  ] },
  mukhwaRush: { label: '묵화 · 거대 묵룡 돌진', bus: 'sfx', count: 1, cooldown: 1400, limit: 1, priority: 5, pitch: 0, layers: [
    { file: 'hit-body', gain: .95, body: true },
    { file: 'swing', gain: 1, delay: .025 },
    { file: 'wind', gain: .95, delay: .18 },
    { file: 'swing', gain: .8, delay: .42 },
    { file: 'hit-tail', gain: .65, delay: .76 },
    { file: 'wind', gain: .48, delay: 1.05 },
  ] },
  dragonTailLand: { label: '용소녀 꼬리치기 착지', bus: 'sfx', count: 2, cooldown: 500, limit: 1, priority: 3, pitch: 18, layers: [
    { file: 'land', gain: .92 },
    { file: 'hit-body', gain: .64, delay: .018, body: true },
    { file: 'hit-tail', gain: .4, delay: .08 },
  ] },
  bossDash: { label: '네코타마 돌진', bus: 'sfx', count: 3, cooldown: 150, limit: 1, priority: 3, pitch: 25, layers: [
    { file: 'swing', gain: 1 },
    { file: 'footstep', gain: .56, delay: .016 },
  ] },
  bossSkid: { label: '네코타마 미끄러짐', bus: 'sfx', count: 3, cooldown: 150, limit: 1, priority: 2, pitch: 25, layers: [
    { file: 'land', gain: .70 },
    { file: 'footstep', gain: .32, delay: .061 },
  ] },
  fishThrow: { label: '물고기 투척', bus: 'sfx', count: 3, cooldown: 130, limit: 2, priority: 2, pitch: 44, layers: [
    { file: 'swing', gain: .68 },
    { file: 'jump', gain: .30, delay: .022 },
  ] },
  fishLand: { label: '물고기 착탄', bus: 'sfx', count: 2, cooldown: 105, limit: 2, priority: 2, pitch: 42, layers: single('slime-land', .73) },
  bossAwaken: { label: '네코타마 각성', bus: 'sfx', count: 2, cooldown: 440, limit: 1, priority: 4, pitch: 17, layers: [
    { file: 'hit-body', gain: .73, body: true },
    { file: 'wind', gain: .76, delay: .043 },
    { file: 'swing', gain: .41, delay: .218 },
  ] },
  spearAwaken: { label: '네코타마 적창 각성', bus: 'sfx', count: 1, cooldown: 500, limit: 1, priority: 4, pitch: 0, layers: [
    { file: 'wind', gain: .83 },
    { file: 'hit-body', gain: 1, delay: .48, body: true },
    { file: 'swing', gain: .83, delay: .53 },
    { file: 'hit-tail', gain: .72, delay: .61 },
  ] },
  bloodCharge: { label: '핏빛 날개 각성 전조', bus: 'sfx', count: 1, cooldown: 900, limit: 1, priority: 4, pitch: 0, layers: [
    { file: 'wind', gain: .88 },
    { file: 'hit-body', gain: .55, delay: .23, body: true },
  ] },
  bloodUnfurl: { label: '핏빛 날개 펼치기', bus: 'sfx', count: 1, cooldown: 900, limit: 1, priority: 5, pitch: 0, layers: [
    { file: 'hit-body', gain: 1, body: true },
    { file: 'swing', gain: .94, delay: .025 },
    { file: 'slime-land', gain: .71, delay: .072 },
    { file: 'hit-tail', gain: .84, delay: .118 },
  ] },
  bloodFeathers: { label: '핏빛 깃털 날갯짓', bus: 'sfx', count: 2, cooldown: 700, limit: 1, priority: 4, pitch: 25, layers: [
    { file: 'swing', gain: .94 },
    { file: 'hit-body', gain: .75, delay: .035, body: true },
    { file: 'hit-tail', gain: .54, delay: .235 },
    { file: 'slime-land', gain: .52, delay: .36 },
  ] },
  heartPulse: { label: '핏빛 심박', bus: 'sfx', count: 1, cooldown: 800, limit: 1, priority: 4, pitch: 0, layers: [
    { file: 'hit-body', gain: .70, body: true },
    { file: 'hit-body', gain: .40, delay: .16, body: true },
    { file: 'wind', gain: .47, delay: .30 },
  ] },
  tendrilLaunch: { label: '핏빛 촉수 발사', bus: 'sfx', count: 3, cooldown: 300, limit: 1, priority: 3, pitch: 32, layers: [
    { file: 'swing', gain: .50 },
    { file: 'hit-body', gain: .31, delay: .012, body: true },
  ] },
  tendrilPin: { label: '핏빛 촉수 내려찍기', bus: 'sfx', count: 3, cooldown: 200, limit: 1, priority: 3, pitch: 32, layers: [
    { file: 'hit-edge', gain: .43 },
    { file: 'hit-body', gain: .33, delay: .012, body: true },
  ] },
  worldScratch: { label: '네코타마 세상긁기', bus: 'sfx', count: 3, cooldown: 420, limit: 1, priority: 4, pitch: 20, layers: [
    { file: 'swing', gain: .94 },
    { file: 'hit-body', gain: .76, delay: .088, body: true },
    { file: 'hit-tail', gain: .62, delay: .171 },
  ] },
  clawFlurry: { label: '네코타마 연속 베기', bus: 'sfx', count: 4, cooldown: 440, limit: 1, priority: 3, pitch: 53, layers: [
    { file: 'swing', gain: .54 },
    { file: 'swing', gain: .42, delay: .117 },
    { file: 'swing', gain: .58, delay: .232 },
    { file: 'swing', gain: .47, delay: .351 },
    { file: 'swing', gain: .61, delay: .446 },
  ] },
  spearSlam: { label: '네코타마 지면 창', bus: 'sfx', count: 2, cooldown: 500, limit: 1, priority: 4, pitch: 20, layers: [
    { file: 'hit-body', gain: .78, body: true },
    { file: 'slime-land', gain: .54, delay: .036 },
    { file: 'swing', gain: .45, delay: .081 },
  ] },
  bossSpearThrow: { label: '네코타마 창 투척', bus: 'sfx', count: 3, cooldown: 95, limit: 2, priority: 3, pitch: 50, layers: [
    { file: 'swing', gain: .83 },
    { file: 'hit-edge', gain: .19, delay: .018 },
  ] },
  spearStick: { label: '창 박힘', bus: 'sfx', count: 2, cooldown: 75, limit: 2, priority: 2, pitch: 47, layers: [
    { file: 'hit-edge', gain: .48 },
    { file: 'footstep', gain: .37, delay: .021, body: true },
  ] },
  chainCast: { label: '네코타마 사슬창', bus: 'sfx', count: 2, cooldown: 330, limit: 1, priority: 3, pitch: 24, layers: [
    { file: 'swing', gain: .97 },
    { file: 'hit-edge', gain: .46, delay: .026 },
  ] },
  chainBlast: { label: '사슬창 폭발', bus: 'sfx', count: 2, cooldown: 430, limit: 1, priority: 4, pitch: 18, layers: [
    { file: 'hit-body', gain: 1, body: true },
    { file: 'slime-land', gain: .70, delay: .023 },
    { file: 'hit-tail', gain: .75, delay: .068 },
  ] },
  slimeLand: { label: '슬라임 착지', bus: 'sfx', count: 2, cooldown: 145, limit: 1, priority: 1, pitch: 40, layers: single('slime-land', .76) },
  death: { label: '쓰러짐', bus: 'sfx', count: 2, cooldown: 400, limit: 1, priority: 3, pitch: 25, layers: single('death', .89) },
  clear: { label: '승리', bus: 'ui', count: 1, cooldown: 600, limit: 1, priority: 3, pitch: 0, layers: single('clear', .87) },
  click: { label: 'UI 클릭', bus: 'ui', count: 3, cooldown: 95, limit: 1, priority: 3, pitch: 32, layers: single('click', .86) },
} satisfies Record<string, Cue>;

export type CueId = keyof typeof CUES;
export const MAX_SHOT_VOICES = 12;
export const LOOPS = {
  ambience: { label: '신사의 숲', file: 'shrine-forest', gain: .86 },
  music: { label: 'Deep Blue Ambient Piano', file: 'shrine-piano', gain: .94 },
} as const;
export type LoopId = keyof typeof LOOPS;
export const LOOP_IDS = Object.keys(LOOPS) as LoopId[];

export const clipKey = (layer: Layer, variant: number) => `${layer.file}-${variant}`;
