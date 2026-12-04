import { CHARACTER_NAMES } from '../game/characterIdentity.ts';
import seolwolPortrait from '../../assets/characters/rabbit-samurai-portrait.png?url';
import seolwolBody from '../../assets/characters/rabbit-samurai-full-body-sheathed.png?url';
import seolwolSheet from '../../assets/characters/rabbit-samurai-design-sheet.png?url';
import seolwolOriginal from '../../assets/characters/rabbit-samurai-full-body.png?url';
import momoPortrait from '../../assets/characters/pink-rabbit-npc/portrait-default-v1.png?url';
import momoHappy from '../../assets/characters/pink-rabbit-npc/portrait-v5.png?url';
import momoBody from '../../assets/characters/pink-rabbit-npc/standing-default-v1.png?url';
import momoSheet from '../../assets/characters/pink-rabbit-npc/momo-design-sheet-v1.png?url';
import momoSprite from '../../assets/characters/pink-rabbit-npc/idle-right-v1-64x96.png?url';
import momoComparison from '../../assets/characters/pink-rabbit-npc/idle-scale-comparison-v1.png?url';

export interface CharacterArtwork { name: string; url: string; note: string; pixel?: boolean }
export interface CharacterRecord {
  id: 'seolwol' | 'momo'; name: string; role: string; tagline: string; portrait: string; body: string;
  summary: string; facts: { label: string; text: string }[];
  draft?: { title: string; paragraphs: string[] };
  palette: [string,string][]; artworks: CharacterArtwork[];
  motion: 'animated' | 'npc';
}

export const CHARACTER_RECORDS: CharacterRecord[] = [
  {
    id: 'seolwol', name: CHARACTER_NAMES.seolwol, role: '말수가 적은 토끼귀 검객',
    tagline: '고요한 표정, 선명한 칼끝.', portrait: seolwolPortrait, body: seolwolBody,
    summary: '반쯤 감긴 보랏빛 눈, 한쪽으로 늘어진 귀.\n설월은 작은 표정의 변화로 감정을 드러내는 차분한 검객이다.',
    facts: [
      { label: '성격과 표정', text: '말수가 적고 무뚝뚝하다. 무표정이 기본이며, 집중하거나 못마땅할 때도 감정은 절제되어 있다.' },
      { label: '외형', text: '은빛에 옅은 연보라가 섞인 짧고 폭신한 단발. 긴 토끼귀는 하나가 서 있고 하나가 늘어져 있다. 토끼귀를 제외한 얼굴과 몸은 인간과 같은 형상이다.' },
      { label: '복장', text: '짙은 자두색 교차 여밈 상의와 주름진 하카마. 한쪽 어깨에는 붉은 초승달 문양이 있는 상아색 겉옷을 걸친다. 커다란 주홍 허리 리본과 발목 띠, 타비 신발이 특징이다.' },
      { label: '무기와 모티프', text: '어두운 칼집과 무광 황동 장식의 카타나. 초승달, 비대칭 토끼귀, 주홍 리본이 설월의 실루엣을 만든다.' },
      { label: '전투와 움직임', text: '카타나로 1격·되베기·마무리의 3연격을 잇고, 걷거나 달리는 중에도 속도와 발걸음을 유지하며 벤다. 점프 중에도 상승·정점·낙하 자세에 맞춰 공격한다. 표창도 걷기·달리기·점프 동작을 유지하며 빠른 기본 손목 투척으로 연속해서 던진다. 높이를 조절하는 점프와 공중 이단점프가 가능하다. 벽에 등을 기대고 한 손을 어깨 위로 올려 짚은 채, 반대쪽을 보며 천천히 미끄러진다.' },
    ],
    palette: [['#e8e1e8','은빛 머리'],['#9873b3','보랏빛 눈'],['#49334f','짙은 자두'],['#eee0d7','상아색 겉옷'],['#b9434e','주홍 리본'],['#b79a57','황동 장식']],
    artworks: [
      { name: '캐릭터 설정화', url: seolwolSheet, note: '정면·측면·후면, 표정, 의상과 색상표' },
      { name: '전신 · 납도 자세', url: seolwolBody, note: '차렷 자세와 납도한 카타나' },
      { name: '초상화', url: seolwolPortrait, note: '무표정과 은빛 단발의 인상' },
      { name: '전신 원화', url: seolwolOriginal, note: '초기 전신 일러스트레이션' },
    ], motion: 'animated',
  },
  {
    id: 'momo', name: CHARACTER_NAMES.child, role: '달맞이 마을의 작은 길잡이',
    tagline: '작은 방울 소리, 해맑은 미소.', portrait: momoPortrait, body: momoBody,
    summary: '복숭아빛 머리와 둥근 호박색 눈, 웃을 때 살짝 보이는 덧니.\n모모는 설월보다 키가 작은, 밝고 순수한 토끼 수인 소녀다.',
    facts: [
      { label: '성격', text: '밝고 붙임성이 좋으며 작은 일에도 금세 눈을 반짝인다. 낯선 사람에게도 먼저 인사를 건네는 순수하고 호기심 많은 아이다.' },
      { label: '외형과 체격', text: '복숭아빛 분홍 단발과 낮게 묶은 양옆 머리. 둥근 볼과 작은 턱, 짧은 팔다리와 아담한 체격으로 설월보다 확연히 작다. 토끼귀 하나는 서 있고 하나는 구부러져 있으며, 귀를 제외한 얼굴과 몸은 인간과 같은 형상이다. 정확한 나이는 정하지 않았다.' },
      { label: '표정', text: '기본 표정은 둥글고 순한 호박색 눈에 옅은 미소. 기쁠 때에는 두 눈을 부드럽게 감고 덧니가 보이도록 환하게 웃는다.' },
      { label: '복장과 모티프', text: '매화 무늬가 있는 산호색 하오리, 상아색 교차 여밈 기모노와 청록색 하카마. 살구색 목도리와 작은 황동 방울이 달린 청록 머리끈을 착용한다. 상아색 버선과 산호색 끈의 청록 신발로 마무리한다.' },
      { label: '말투와 관계', text: '짧고 밝은 반말로 이야기하며, 설월을 “언니”라고 부른다. 들뜬 마음이 표정과 귀에 먼저 드러나는 작은 동행자다.' },
      { label: '현재의 모습', text: '달맞이 마을 입구의 찻집 앞에서 만날 수 있다. 그 주변의 작은 범위에서 잠시 쉬거나 짧게 걷는다. 말을 걸면 멈춰 설월을 바라보고, 대화가 끝나면 잠시 쉰 뒤 다시 움직인다. 무기는 정하지 않았다.' },
    ],
    draft: {
      title: '마을에서의 이야기 · 설정 초안',
      paragraphs: [
        '모모는 등불 골목과 야시장 사이를 오가며 어른들의 작은 심부름을 돕는다. 가게가 문을 여는 시간과 가장 맛있는 꼬치집, 물가에서 등불이 예쁘게 보이는 자리를 누구보다 잘 안다.',
        '처음 마을에 들른 설월에게 길잡이를 자청한다. 모모의 짧은 인사와 소소한 부탁을 따라가며 플레이어가 마을 사람들과 장소를 알아가는 역할로 설계한다. 이 배경과 역할은 다음 이야기 작업에서 다듬을 초안이다.',
      ],
    },
    palette: [['#f49cae','분홍 머리'],['#d5788d','산호색 하오리'],['#f6e5d2','상아색 기모노'],['#315f63','청록색 하카마'],['#efa76f','살구색 목도리'],['#d39b45','호박색 눈·방울']],
    artworks: [
      { name: '캐릭터 설정화', url: momoSheet, note: '모모 · 정면·측면·후면, 기본과 웃음, 복장 소품과 색상표' },
      { name: '전신 스탠딩', url: momoBody, note: '설월보다 작은 꼬마 비율과 자연스럽게 모은 두 발' },
      { name: '기본 초상화', url: momoPortrait, note: '순한 호박색 눈과 옅은 미소' },
      { name: '웃음 초상화', url: momoHappy, note: '두 눈을 감고 덧니가 보이도록 환하게 웃는 표정' },
      { name: '인게임 도트', url: momoSprite, note: '현재 마을에서 사용하는 기본 대기 기준 도트. 얼굴 수정 이전에 선택한 원본.', pixel: true },
      { name: '설월과 크기 비교', url: momoComparison, note: '같은 배율과 발바닥 기준선으로 본 키 차이', pixel: true },
    ], motion: 'npc',
  },
];
