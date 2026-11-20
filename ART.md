# 달그늘 아트 가이드

첨부 1은 옅은 종이색과 먹선, 안개 속 신사, 평지 단면의 스타일 레퍼런스입니다. 첨부 2는 여우 무녀의 비율, 의상, 꼬리와 지팡이, 동작의 레퍼런스입니다. ImageGen 내장 도구로 원본 4종을 한 배치에서 생성했습니다. 아래 프롬프트는 생성 시 사용한 원문입니다.

## 원본과 배포용 변환

| 원본 | 런타임 파일 | 변환 |
|---|---|---|
| `art-source/shrine.png` | `public/art/shrine.webp` | 종횡비 유지, WebP |
| `art-source/ground.png` | `public/art/ground.webp` | 알파를 기준으로 지면선 검출 및 잘라내기, 투명 WebP |
| `art-source/fox.png` | `public/art/fox.png`, `public/art/portrait.webp` | 4×3 아틀라스, 발 기준 정렬, 대기 프레임에서 초상 크롭 |
| `art-source/fox-combo.png` | `public/art/fox-combo.png` | 3×2 공격 아틀라스, 발과 몸통 중심 정렬 |
| `art-source/nekotama.png` | `public/art/nekotama.png` | 4×3 아틀라스, 192×156px 셀, 발과 몸통 중심 정렬 |
| `art-source/dragon-maiden-idle-v2.png` | `public/art/dragon-maiden-idle-v2.png` | 용소녀 기본 대기 1프레임, SD 비율 보정, 192×156px, 발 기준선 151px |
| `art-source/elise-idle.png` | `public/art/elise-idle.png` | 엘리스 기본 디자인·대기 1프레임, 192×156px 셀, 122px 높이·발 기준선 151px |
| `art-source/elise-marionette.png` | `public/art/elise-marionette.png` | 십자 마리오네트 조종대를 양손으로 든 엘리스, 192×156px 대기 1장 |
| `art-source/elise-marionette-walk.png` | `public/art/elise-marionette-walk.png` | 조종대를 든 느린 걸음 2자세, 2×1 배열·192×156px 셀·122px 높이·발 기준선 151px |
| `art-source/elise-paper-knight.png` | `public/art/elise-paper-knight.png` | 종이 기사 인형, 접힌 투구·검·방패, 192×156px 대기 1장 |
| `art-source/elise-paper-knight-attack.png` | `public/art/elise-paper-knight-attack.png` | 전사 검 준비·돌격·베기·회수 4자세, 2×2 배열·288×192px 셀·발 기준선 187px |
| `art-source/elise-paper-mage.png` | `public/art/elise-paper-mage.png` | 종이 마법사 인형, 고깔모자·지팡이, 192×156px 대기 1장 |
| `art-source/elise-paper-saint-prayer.png` | `public/art/elise-paper-saint-prayer.png` | 성녀 기도·발동 2자세, 2×1 배열·192×156 셀·공통 배율·발 기준선 151px |
| `art-source/elise-paper-knight-royal.png` | `public/art/elise-paper-knight-royal.png` | 왕실 종이 기사 6자세, 3×2 배열·288×192 셀·발 기준선 187px |
| `art-source/elise-paper-mage-royal.png` | `public/art/elise-paper-mage-royal.png` | 종이 대마법사 대기·응축·발사 3자세, 3×1 배열·288×192 셀 |
| `art-source/elise-paper-saint-royal.png` | `public/art/elise-paper-saint-royal.png` | 종이 세라핌 대기·기도·발동 3자세, 3×1 배열·288×192 셀 |
| `art-source/elise-paper-world.png` | `public/art/elise-paper-world.webp` | 2페이즈 종이 세계 전체 배경, 불투명 WebP·비율 유지 |
| `art-source/elise-paper-saint.png` | `public/art/elise-paper-saint.png` | 종이 성녀 인형, 접힌 후광·베일·기도서, 192×156px 대기 1장 |
| `art-source/dragon-maiden.png` | `public/art/dragon-maiden.png` | 용소녀 기본 동작 12프레임, 4×3 배열, 192×156px 셀, 공통 배율·몸통 중심·발 기준 정렬 |
| `art-source/dragon-maiden-breath.png` | `public/art/dragon-maiden-breath.png` | 용소녀 숨 모으기·분출·회수, 3×1 배열, 192×156px 셀 |
| `art-source/dragon-maiden-tail.png` | `public/art/dragon-maiden-tail.png` | 용소녀 점프 회전 꼬리치기 6자세, 3×2 배열, 긴 꼬리 여백을 둔 288×156px 셀 |
| `art-source/dragon-maiden-ink.png` | `public/art/dragon-maiden-ink.png` | 묵용 진심 기본 12자세, 4×3 배열, 192×156px 셀 |
| `art-source/dragon-maiden-ink-breath.png` | `public/art/dragon-maiden-ink-breath.png` | 묵용 브레스 3자세, 3×1 배열, 192×156px 셀 |
| `art-source/dragon-maiden-ink-tail.png` | `public/art/dragon-maiden-ink-tail.png` | 묵용 회전 꼬리치기 6자세, 3×2 배열, 288×156px 셀 |
| `art-source/mukhwa-dragon.png` | `public/art/mukhwa-dragon.png` | 소환되는 거대 묵룡 전체 1장, 실제 알파 외곽 크롭·8px 여백·가로 최대 2048px, 종횡비 유지 |
| `art-source/dragon-maiden-mukhwa.png` | `public/art/dragon-maiden-mukhwa.png` | 묵화 소환 준비·지휘·회수 3자세, 3×1 배열, 192×156px 셀 |
| `art-source/nekotama-dash.png` | `public/art/nekotama-dash.png` | 3×2 돌진 아틀라스, 192×156px 셀, 기본 시트와 같은 발 기준선 |
| `art-source/nekotama-awakened.png` | `public/art/nekotama-awakened.png` | 각성 기본 아틀라스, 4×3 배열, 192×156px 셀 |
| `art-source/nekotama-awakened-dash.png` | `public/art/nekotama-awakened-dash.png` | 각성 돌진 아틀라스, 3×2 배열, 192×156px 셀 |
| `art-source/nekotama-world-scratch.png` | `public/art/nekotama-world-scratch.png` | 세상긁기 아틀라스, 2×2 배열, 192×156px 셀 |
| `art-source/nekotama-crimson-spear.png` | `public/art/nekotama-crimson-spear.png` | 지면 창 단일 스프라이트, 투명 여백 잘라내기 |
| `art-source/slime.png` | `public/art/slime.png` | 4×2 아틀라스, 지면 기준 정렬 |

몸체는 불투명한 아이보리, 외곽선은 짙은 먹색입니다. 배경의 윤곽과 명암은 캐릭터보다 옅게 유지합니다. 하트는 변환 스크립트에서 만들고, 베기와 입자, 먼지, 잔상은 Phaser에서 생성합니다.

재변환에는 Python 3과 Pillow가 필요합니다.

```sh
python tools/prepare_art.py --shrine art-source/shrine.png --ground art-source/ground.png --fox art-source/fox.png --slime art-source/slime.png
python tools/prepare_art.py --fox-combo art-source/fox-combo.png
python tools/prepare_art.py --nekotama art-source/nekotama.png
python tools/prepare_art.py --nekotama-dash art-source/nekotama-dash.png
python tools/prepare_art.py --nekotama-awakened art-source/nekotama-awakened.png --nekotama-awakened-dash art-source/nekotama-awakened-dash.png
python tools/prepare_art.py --nekotama-world-scratch art-source/nekotama-world-scratch.png
python tools/prepare_art.py --nekotama-crimson-spear art-source/nekotama-crimson-spear.png
```

## 엘리스 · 종이 병사의 지휘관

내장 ImageGen으로 기존 여우 무녀·네코타마를 비율과 먹선 참고로 삼아 만든 신규 보스의 기본 디자인입니다. 인간형 여성 캐릭터이며, 잿빛 금발의 둥근 단발과 작은 세 꼭짓점 종이 왕관, 접힌 칼라와 짧은 케이프, 각진 아코디언 주름 치맛단, 짧은 검은 부츠로 실루엣을 잡았습니다. 아이보리·웜그레이·먹색을 사용하고, 차분한 눈과 작은 미소로 인형 같은 지휘관의 인상을 줍니다. 한 손에는 작은 종이 병사를 올리고 다른 손은 지휘하듯 모았습니다. 손 위의 병사는 보스 디자인에 포함한 소품이며, 추후 전투용 병사의 별도 자산을 만들 때 기준으로 사용할 수 있습니다.

- 원본: `art-source/elise-idle.png`, 실제 알파 투명 배경의 오른쪽 3/4 방향 전신 대기 자세 1장.
- 게임용: `public/art/elise-idle.png`, 192×156 RGBA, 캐릭터 높이 122px, 발 기준선 151px, 원점 `(0.5, 151/156)`. 네코타마·용소녀와 같은 1.17 배율을 사용할 수 있습니다.
- [사용한 생성 프롬프트](art-source/elise-idle.prompt.txt).
- PC 게임 화면에서 주인공·네코타마와 크기와 발 정렬을 비교한 미리보기: 워크스페이스 `outputs/moon-ink-elise-ingame-size-pc.png`.

초기 디자인은 후속 애니메이션의 기준 프레임으로 보존합니다. 현재 인게임에는 아래 조종대 자세와 걷기를 사용합니다.

```sh
python tools/prepare_art.py --elise-idle art-source/elise-idle.png
```

### 엘리스의 마리오네트 구성

현재 기본 자세는 `elise-marionette.png`입니다. 승인된 엘리스 디자인을 유지하고, 손의 작은 병사를 십자 마리오네트 조종대로 바꿔 양손으로 잡게 했습니다. 초기의 `elise-idle.png`는 디자인 원본으로 보존합니다. 종이접기로 만든 기사·마법사·성녀는 각각 별도 RGBA 이미지입니다. 모두 아이보리·웜그레이·먹색의 접힌 면과 주름으로 만들고, 사람 얼굴 대신 접힌 가면이나 빈 투구·후드를 사용했습니다.

`src/game/EliseMarionettes.ts`가 엘리스 아래·세 인형 위의 기본 구도와 공중 대기를 담당합니다. 기본 엘리스 배율은 1.17, 인형 배율은 `1.17 × 1.75 = 2.0475`로 보스의 1.75배입니다. 대형 간격은 290px, 기본 높이는 엘리스 발 위 245px(마법사는 추가 18px)입니다. 서로 다른 주기의 사인파 두 개씩을 겹쳐 좌우 최대 ±32px·상하 최대 ±27px 범위를 부드럽게 떠다니고, 약한 기울임과 실의 곡률도 함께 바뀝니다. 네 자산은 공통 122px 높이·192×156 셀·발 기준선 151px이며, 기사는 낮게 든 검 끝이 아닌 몸통을 기준으로 가로 정렬합니다. 인형 세 개에 머리·양 어깨·양 손목을 향한 실 5가닥씩, 총 15가닥을 하늘에서 연결합니다. 실은 이미지에 굽지 않고 그래픽으로 그려 서로 다른 부유·회전에 맞춰 끝점을 갱신합니다. 동작 줄이기 설정에서는 흔들림을 멈춥니다.

클래스의 `preload(scene, artBase)`로 네 이미지를 로드하고 `new EliseMarionettes(scene, x, floor, sky)`로 배치합니다. `setPosition(x, y)`와 `setFacing(direction)` 뒤 `update(time, reducedMotion)`를 호출하면 엘리스의 현재 위치를 기준으로 세 인형의 대형을 함께 옮깁니다. 공중의 실 시작점도 같은 X만큼 이동하고, 좌우 반전 때는 인형 그림·실 끝점·시작점 순서를 함께 뒤집어 실이 꼬이지 않습니다. 엘리스의 높이가 바뀌어도 인형의 상대 높이는 유지합니다.

`src/game/EliseRoom.ts`가 용소녀 방 동쪽의 2×2 `elise-room`에서 바닥 순찰·잠깐 멈춤·방향 전환을 담당합니다. `elise-marionette-walk.png`는 조종대를 든 걸음과 다리를 모으는 통과 자세 2장입니다. 실제 이동 거리마다 자세를 바꾸고 작은 발걸음 반동을 더하며, 멈추면 기본 자세로 돌아옵니다. 생성 초안은 `art-source/elise-marionette-walk-draft.png`에 보존했고 최종 원본에는 오른쪽 자세의 부츠만 추가 보정했습니다. 걷기·방 배치 및 아래 전사 인형의 돌격 검격을 연결했습니다. 마법사의 폭발 화염구와 성녀의 신성 빔도 아래에 연결했습니다. PC 검토 미리보기는 워크스페이스 `outputs/moon-ink-elise-float-room.gif`, 지도는 `outputs/moon-ink-elise-room-map-pc.png`입니다.

사용한 내장 ImageGen 프롬프트:

- [엘리스 조종대](art-source/elise-marionette.prompt.txt)
- [엘리스 걷기·부츠 자세 보정](art-source/elise-marionette-walk.prompt.txt)
- [종이 기사](art-source/elise-paper-knight.prompt.txt)
- [전사 인형 돌격·검격 4자세](art-source/elise-paper-knight-attack.prompt.txt)
- [종이 마법사](art-source/elise-paper-mage.prompt.txt)
- [종이 성녀](art-source/elise-paper-saint.prompt.txt)
- [성녀 기도·발동 2자세](art-source/elise-paper-saint-prayer.prompt.txt)

```sh
python tools/prepare_art.py --elise-marionette art-source/elise-marionette.png --elise-paper-knight art-source/elise-paper-knight.png --elise-paper-mage art-source/elise-paper-mage.png --elise-paper-saint art-source/elise-paper-saint.png
python tools/prepare_art.py --elise-marionette-walk art-source/elise-marionette-walk.png
python tools/prepare_art.py --elise-paper-knight-attack art-source/elise-paper-knight-attack.png
python tools/prepare_art.py --elise-paper-saint-prayer art-source/elise-paper-saint-prayer.png
```

### 전사 마리오네트 돌격 검격

내장 ImageGen으로 승인된 전사 인형을 참조해 4자세 시트를 한 번에 만들었습니다. 원본은 `art-source/elise-paper-knight-attack.png`, 배포용은 `public/art/elise-paper-knight-attack.png`입니다. 검 준비·방패를 앞세운 돌격·오른쪽 아래 베기·회수 순서이며, 288×192 셀에 공통 배율로 맞추고 발 기준선 187px를 사용합니다. 긴 검에 맞춰 가로 여백을 늘리고 몸통 중심으로 정렬했으며, 분리된 작은 알파 점은 바운드 측정에서만 제외합니다. 기존 대기 이미지와 큰 투구·종이 왕관·갑옷 비율을 맞췄습니다.

`EliseMarionettes.update()`의 전사 자세 오버라이드가 전사의 그림과 실 다섯 가닥을 공격 위치에 그립니다. `EliseKnight.ts`의 `KNIGHT_ATTACK_PINS`에 각 자세의 손목·어깨·머리 실제 불투명 픽셀을 등록했습니다. 다른 두 인형의 부유 대형은 유지합니다. 검 이펙트는 비트맵에 굽지 않고 실제 피해 판정과 같은 검 끝의 궤적으로 먹색·금빛·아이보리 초승달을 그립니다. 돌격은 가속·몸 늘어남·9개 잔상·진행 방향 속도선, 도착은 제동 반동, 복귀는 빠른 당김과 도착 후 감쇠 진동을 사용합니다. 검격은 86ms 동안 휘두르고 두꺼운 4겹 검광과 국소 섬광·회전 낙하하는 종이 파편을 남깁니다. 발동 때 48ms 정지·화면 떨림·전용 혼합 효과음이 동시에 시작합니다. 자세 변형에 맞춰 실의 부착점도 변형하고 긴장한 실은 짧게 떨립니다. PC 검토 GIF는 워크스페이스 `outputs/moon-ink-elise-knight-juice.gif`입니다.

### 마법사 마리오네트 · 폭발 화염구

`EliseMage.ts`는 기존 종이 마법사 스프라이트의 지팡이 끝 `(136,77)`을 공통 발 앵커 `(96,151)`에서 변환해 불꽃을 붙입니다. 응축·발사 반동·회복 때 몸의 위치·기울임·배율과 실 부착점을 함께 바꿉니다. 화염구와 폭발은 기존 브레스처럼 Phaser 그래픽으로 먹선·적갈색·주황·금빛·아이보리 층을 그리며 별도 래스터 자산을 추가하지 않습니다. 빠른 탄에는 뾰족한 화염 꼬리와 잔류 불씨가 남고, 폭발은 불꽃 덩어리·뜨거운 핵·충격파·날리는 재와 불씨를 순서대로 표시합니다. 피해가 끝난 후 잔향만 사라지게 하며 시뮬레이션 시간으로 정지 상태를 공유합니다. PC 미리보기는 워크스페이스 `outputs/moon-ink-elise-mage-fireball.gif`입니다.

### 성녀 마리오네트 · 기도와 신성 빔

내장 ImageGen으로 승인된 종이 성녀를 참조해 두 손을 모아 기도하는 자세와 고개를 들고 팔을 여는 발동 자세를 한 시트로 생성했습니다. 원본은 `art-source/elise-paper-saint-prayer.png`, 배포용은 `public/art/elise-paper-saint-prayer.png`입니다. 기존 얼굴 없는 접힌 베일·종이 왕관·부채꼴 후광·기도서를 보존하고 192×156 셀·122px 높이·발 기준선 151px에 공통 배율로 맞췄습니다. 양 자세의 머리·어깨·손목 실제 불투명 픽셀 10곳을 `SAINT_PRAYER_PINS`에 등록합니다.

`EliseSaint.ts`는 기도서 주위의 별빛·후광과 바닥의 낙하 표식, 하늘에서 내려오는 먹선·금빛·아이보리 빛기둥을 그립니다. 빔은 반듯한 네모 대신 미세한 굴곡과 가는 빛줄기가 겹친 실루엣이며 하늘의 광환과 지면 충격파를 연결합니다. 착탄 섬광 뒤 별빛 조각이 퍼지고 잔광은 천천히 위로 흩어집니다. 캐릭터·실·예고·빔·잔광은 모두 시뮬레이션 시간에 맞춰 정지합니다. PC 미리보기는 워크스페이스 `outputs/moon-ink-elise-saint-beam.gif`입니다.

### 엘리스 2페이즈 · 종이왕국

내장 ImageGen으로 기존 세 인형을 각각 참조해 강화형 전체 동작 시트를 생성했습니다. 기사에는 왕관·겹쳐 접힌 중갑·망토·확장된 검과 방패, 마법사에는 다층 고깔·색지 안감·마도서·긴 별 지팡이, 성녀에는 이중 후광·부채꼴 종이 날개와 긴 겹베일을 더했습니다. 얼굴 없는 SD 종이접기 정체성, 아이보리·먹색을 유지하고 금빛 접힘선과 자주색 속지를 공통으로 사용합니다.

- 전사 원본/배포용: `art-source/elise-paper-knight-royal.png` → `public/art/elise-paper-knight-royal.png`. 3×2의 대기·검 준비·돌격·베기·회수·대기 변형, 공통 132px 기준 배율, 288×192 셀·발 187px.
- 마법사 원본/배포용: `art-source/elise-paper-mage-royal.png` → `public/art/elise-paper-mage-royal.png`. 대기·응축·발사 3자세. 초안의 배경 알파가 남아 내장 ImageGen으로 배경만 추출해 수정했습니다. 초안은 `elise-paper-mage-royal-draft.png`로 보존합니다.
- 성녀 원본/배포용: `art-source/elise-paper-saint-royal.png` → `public/art/elise-paper-saint-royal.png`. 대기·기도·발동 3자세. 마법사·성녀도 288×192 셀·발 187px·공통 132px 기준으로 맞춥니다.
- 배경 원본/배포용: `art-source/elise-paper-world.png` → `public/art/elise-paper-world.webp`. 기존 신사를 화풍 참고로 삼아 산·구름·달·궁전·나무까지 접힌 종이 디오라마로 다시 그렸습니다. 지면 단면과 접히는 장막·회오리 종이는 `ElisePaperWorld.ts`에서 그립니다.

`ElisePaperArt.ts`의 `PAPER_PINS`는 강화형 12자세의 실제 불투명 픽셀 60곳에 실을 연결하며 `PAPER_MAGE_STAFF`는 자세별 별 지팡이 끝을 정의합니다. 전환은 어두운 페이드 없이 중앙에서 종이 세계가 양옆으로 펼쳐지고, 세 인형이 시차를 두고 압축됐다가 강화형으로 팽창하며 종이 조각·환형 파문·국소 섬광을 남깁니다. 이후 종이 입자가 무대에 천천히 떠다닙니다. PC 미리보기는 워크스페이스 `outputs/moon-ink-elise-phase2-transform.gif`, 완료 화면은 `outputs/moon-ink-elise-paper-world-pc.png`입니다.

내장 ImageGen 프롬프트: [왕실 기사](art-source/elise-paper-knight-royal.prompt.txt) · [대마법사](art-source/elise-paper-mage-royal.prompt.txt) · [마법사 알파 추출](art-source/elise-paper-mage-royal-alpha.prompt.txt) · [종이 세라핌](art-source/elise-paper-saint-royal.prompt.txt) · [종이 세계](art-source/elise-paper-world.prompt.txt).

```sh
python tools/prepare_art.py --elise-paper-knight-royal art-source/elise-paper-knight-royal.png --elise-paper-mage-royal art-source/elise-paper-mage-royal.png --elise-paper-saint-royal art-source/elise-paper-saint-royal.png --elise-paper-world art-source/elise-paper-world.png
```

강화형 정규화는 원본의 분리된 작은 알파 점을 제외한 가장 큰 연결 영역으로 바운드를 측정하고, 포즈마다 같은 배율과 몸통 기준점을 사용합니다. 원본의 종이 그림은 보존하며 런타임 셀에만 정렬합니다. 전사의 상단 두 번째/세 번째 포즈 경계는 긴 검이 잘리지 않도록 원본 가로 63.5%에서 나눕니다.

### 2페이즈 전사 · 3연속 직선 참격

`EliseRoyalSlash.ts`가 왕실 기사 시트의 검 준비·베기·회수 자세를 사용합니다. 공중 발 앵커를 연계 시작 위치에 고정하고 각 참격에 맞춰 기울임·가로 늘어남·실의 긴장을 바꿉니다. 1페이즈 돌격의 위치 이동은 이 패턴에 사용하지 않습니다. 각 타격은 플레이어를 재조준하고 곧은 예고선과 폭 표시를 남긴 뒤 먹색·갈색·금빛·아이보리의 뾰족한 장거리 칼날로 빠르게 펼쳐집니다. 마지막 칼날은 더 굵고, 직선 주변에 짧은 균열과 색지 조각이 남아 흩어집니다. 전용 추가 래스터 자산 없이 기존 강화형 기사와 Phaser 그래픽을 사용합니다. PC 미리보기는 워크스페이스 `outputs/moon-ink-royal-slash-triple.gif`입니다.

### 성녀 2페이즈 · 세 차례의 천상 빛기둥

`EliseSaint.ts`가 기존 종이 세라핌의 기도·발동 자세로 일정 간격의 신성 빔을 세 차례 내립니다. 2×2 방에서 360px 간격의 일곱 기둥이 동시에 내려오고 다음 차례마다 배열을 120px 옮깁니다. 각 차례의 지면 고리·세로 예고선이 빈틈을 보여주며, 기도서 후광은 성녀 한 곳에만 그립니다. 착탄 섬광·지면 충격파·별 조각과 이전 차례의 무해한 잔광을 겹쳐 연속감을 만듭니다. 효과음·화면 떨림·순간 정지는 일곱 기둥을 묶어 차례당 한 번 재생합니다. 기존 강화형 성녀 시트와 Phaser 그래픽을 사용하며 새 래스터 자산은 없습니다. PC 미리보기는 워크스페이스 `outputs/moon-ink-royal-saint-triple.gif`입니다.

## 용소녀 기본 스프라이트

내장 ImageGen으로 생성한 신규 보스의 기본 대기 프레임입니다. 뒤로 휘어진 한 쌍의 용뿔, 은백색 긴 머리, 비늘이 있는 한 갈래 용 꼬리, 비늘 모양 어깨 장식과 겹기모노를 사용합니다. 기존 여우 무녀·네코타마의 먹선과 아이보리·회색·먹색 팔레트를 참고했습니다.

- 최종 원본: `art-source/dragon-maiden-idle-v2.png` · 실제 알파 투명 배경. 기존 캐릭터와 맞춰 얼굴을 키우고 몸통·다리를 짧게 정리했습니다.
- 게임용: `public/art/dragon-maiden-idle-v2.png` · 192×156 RGBA, 대기 1프레임, 오른쪽 방향.
- 프레임 내 캐릭터 높이 122px, 발 기준선 151px, 원점 `(0.5, 151/156)`. 기존 네코타마와 같은 프레임·발 기준입니다.
- [초안 생성 프롬프트](art-source/dragon-maiden-idle.prompt.txt) · [최종 비율 보정 프롬프트](art-source/dragon-maiden-idle-v2.prompt.txt). 초안은 여우 무녀·네코타마를 스타일·비율 참고로 사용했고, 최종본은 초안과 네코타마를 참조했습니다.

```sh
python tools/prepare_art.py --dragon-maiden-idle art-source/dragon-maiden-idle-v2.png --dragon-maiden-output public/art/dragon-maiden-idle-v2.png
python tools/prepare_art.py --dragon-maiden art-source/dragon-maiden.png
```

### 기본 인게임 동작 아틀라스

승인된 용소녀 대기 이미지를 캐릭터 기준으로, 네코타마 아틀라스를 자세·배열 기준으로 삼아 내장 ImageGen에서 전체 12장을 함께 생성했습니다. 달리기의 두 번째 자세는 무릎을 들어 올리는 통과 자세로, 마지막 프레임은 옆으로 완전히 누운 자세로 다듬었습니다. 원본과 수정 프롬프트는 [dragon-maiden.prompt.txt](art-source/dragon-maiden.prompt.txt)에 있습니다. `dragon-maiden-base-draft.png`와 `dragon-maiden-base-v2.png`는 수정 전 원본입니다.

| 프레임 | 동작 |
|---|---|
| 0–3 | 대기, 눈 깜빡임, 달리기 뻗기, 달리기 무릎 들기 |
| 4–7 | 점프 상승, 낙하, 맨손 공격 준비, 오른쪽 공격 |
| 8–11 | 공격 회수, 피격, 무릎 꿇기, 옆으로 쓰러짐 |

게임용 파일은 768×468 RGBA이며, 모든 셀은 192×156이고 발 기준선은 151px입니다. 첫 셀의 122px 높이에서 구한 배율을 12장 모두에 공통 적용하므로 무릎·쓰러짐 자세의 머리가 커지지 않습니다. `tools/prepare_art.py`의 `DRAGON_PIVOTS`는 발끝·꼬리 끝 대신 몸통을 정렬합니다. 종전 대기 원본은 보존하고 지도 얼굴은 승인된 대기 이미지의 머리를 계속 사용합니다.

`src/game/DragonSprites.ts`에서 프레임 번호와 대기·달리기·상승·낙하·공격·피격·쓰러짐 클립 7개를 정의합니다. 대기·눈 깜빡임과 작은 호흡, 피격과 쓰러짐을 게임에 적용하고, 브레스는 별도 전용 시트로 재생합니다.

### 용소녀 브레스

내장 ImageGen으로 기존 용소녀 디자인을 유지한 숨 모으기·입을 벌려 분출·회수 자세 3장을 생성했습니다. [생성 프롬프트](art-source/dragon-maiden-breath.prompt.txt)를 보존했습니다. 발 기준선은 151px이고 세 자세에 한 배율을 적용합니다. 입의 기준점은 분출 자세에서 몸통 중심 앞으로 42px, 발보다 55px 위입니다. 불꽃은 스프라이트에 그리지 않고 `DragonBreath.ts`의 먹선·적갈색 외곽, 황금색 흐름, 옅은 중심과 불티를 겹쳐 그립니다. 전조의 바닥선과 최대 620px 판정이 같은 입 기준점을 사용합니다.

```sh
python tools/prepare_art.py --dragon-maiden-breath art-source/dragon-maiden-breath.png
```

### 용소녀 점프 돌진·회전 꼬리치기

내장 ImageGen으로 같은 용소녀의 웅크림·도약·등을 보이는 회전 준비·꼬리 타격·공중 회수·착지 6자세를 한 시트로 만들었습니다. [생성·알파 정리 프롬프트](art-source/dragon-maiden-tail.prompt.txt)를 보존했습니다. 원본은 `art-source/dragon-maiden-tail.png`, 런타임은 `public/art/dragon-maiden-tail.png`입니다. 시트는 864×312 RGBA이고 셀당 288×156, 발 기준선 151px입니다. 웅크린 첫 자세의 112px 높이로 구한 한 배율을 전 프레임에 적용해 머리 크기를 유지하고, 긴 실제 꼬리가 타격 셀 안에 들어가도록 몸통 중심을 개별 정렬합니다.

`DragonTail.ts`가 실제 이동과 같은 곡선에 잔상 7장 이하를 두고 회전 꼬리 끝을 따라 짧고 뾰족한 먹선·금빛 궤적을 그립니다. 과거 잔상과 궤적은 피해를 주지 않습니다. 꼬리 끝의 프레임 간 경로를 8ms 이하 간격으로 나눠 판정하므로 빠른 이동에서도 플레이어를 통과해 놓치지 않습니다. 착지는 먼지·짧은 멈춤·카메라 떨림·웅크림 변형으로 힘을 줍니다.

```sh
python tools/prepare_art.py --dragon-maiden-tail art-source/dragon-maiden-tail.png
```

### 묵용 진심 모드

내장 ImageGen에서 기존 기본 시트를 편집해 검은 머리·아이보리 머리카락 줄기·흑요석 뿔·석판색 비늘·옅은 금빛 눈·관자놀이의 먹색 비늘 문양을 입혔습니다. 미소를 지우고 차분하게 좁힌 눈과 평평한 입으로 진지함을 표현했습니다. 생성된 기본 묵용 시트를 다시 디자인 기준으로 사용해 기존 브레스·꼬리치기 시트도 같은 모습으로 편집했습니다. 세 시트 모두 원래 프레임 순서·발 기준선 151px·원점·공통 배율을 유지합니다. 몸체의 팔레트 변경은 실제 PNG 자산이며 런타임 틴트만으로 대체하지 않았습니다.

- [기본 12자세 프롬프트](art-source/dragon-maiden-ink.prompt.txt)
- [브레스 3자세 프롬프트](art-source/dragon-maiden-ink-breath.prompt.txt)
- [꼬리치기 6자세 프롬프트](art-source/dragon-maiden-ink-tail.prompt.txt)

`DragonAwakening.ts`가 바닥에서 솟는 먹기운·응축 붓획·먹빛 파열·옅은 종이빛 섬광과 전장 명도 변화를 담당합니다. `DragonBreath.ts`는 같은 판정 범위에 짙은 먹색 외곽·청회색 흐름·금빛 중심을 겹쳐 그리고, `DragonTail.ts`는 묵용 시트의 잔상과 청회색·금빛 회전 궤적을 사용합니다. 동작 줄이기 설정에서는 섬광·화면 흔들림을 끄고 입자를 줄입니다.

```sh
python tools/prepare_art.py --dragon-maiden-ink art-source/dragon-maiden-ink.png --dragon-maiden-ink-breath art-source/dragon-maiden-ink-breath.png --dragon-maiden-ink-tail art-source/dragon-maiden-ink-tail.png
```

### 묵화 · 거대 묵룡 소환

내장 ImageGen으로 묵용 소녀의 팔레트·먹선을 참조한 동양 용 전체를 생성했습니다. 오른쪽을 향한 큰 머리, 두 뿔, 금빛 눈, 긴 수염, 흑색 비늘과 옅은 배, 낮은 두 굴곡의 긴 몸통과 꼬리가 하나의 투명 스프라이트에 들어갑니다. 같은 묵용 소녀에 손을 들어 인을 맺는 준비·손바닥을 펼쳐 지휘하는 분출·회수의 소환 전용 3자세도 생성했습니다.

- [묵룡 원본 프롬프트](art-source/mukhwa-dragon.prompt.txt)
- [소환 동작 프롬프트](art-source/dragon-maiden-mukhwa.prompt.txt)

`Mukhwa.ts`는 묵룡을 길이 1800 게임 단위로 비율을 유지해 그립니다. 이미지 높이의 70%에 척추 기준을 두어 뿔·갈기 때문에 몸통이 지면 밑에 묻히지 않게 합니다. 오른쪽 돌진은 이미지 우측 머리 끝을 원점으로, 왼쪽 돌진은 수평 반전한 좌측 머리를 원점으로 삼습니다. 두 경우 모두 머리와 몸 전체가 화면 밖에서 시작하며 잔상·수염·먹물 파편은 피해 판정에서 제외합니다. 배경을 덮는 먹물과 지면 도색은 코드로 그리며 플레이어·키 발판·보스 HUD의 가독성을 유지합니다.

```sh
python tools/prepare_art.py --mukhwa-dragon art-source/mukhwa-dragon.png --dragon-maiden-mukhwa art-source/dragon-maiden-mukhwa.png
```

## 네코타마

검은 단발, 초승달 머리핀, 목의 방울, 흰 끝이 달린 두 갈래 꼬리가 특징인 여성형 고양이 요괴 보스입니다. 짙은 기모노와 가느다란 꼬리로 여우 무녀 옆에서도 실루엣을 구별할 수 있습니다. 오른쪽을 바라보는 투명 스프라이트 12장이며, 프레임 순서와 발 기준선은 여우 무녀 아틀라스를 따릅니다.

| 프레임 | 동작 |
|---|---|
| 0–3 | 대기, 눈 깜빡임, 달리기 두 자세 |
| 4–7 | 점프, 낙하, 발톱 공격 준비, 발톱 휘두르기 |
| 8–11 | 공격 회복, 피격, 무릎 꿇기, 쓰러짐 |

<details>
<summary>ImageGen 프롬프트</summary>

입력 레퍼런스는 `public/art/fox.png`입니다.

```text
Create a new boss counterpart sprite atlas by EDITING the attached Moon Ink fox-maiden game atlas as a pose/layout template. Replace the character in ALL TWELVE cells with the same original character Nekotama, a pretty adult woman cat-yokai in a cute SD/chibi video-game proportion. The reference is for drawing style, apparent size, sprite silhouettes, facing and pose sequence only. Retain its four columns, three rows, all right-facing side/three-quarter-view poses, and true transparent background. This is an actual in-game sprite atlas, one isolated sprite per cell.
Design for Nekotama: short charcoal-black blunt bob with two rounded-triangular dark cat ears and light interiors, one small ivory crescent hairpin over the visible temple, ivory face with narrow half-lidded dark cat eyes and a restrained confident smile, two thin dark cat tails with light tips curving independently behind her. Charcoal short kimono with broad sleeves, one ivory sash and one round collar bell; keep hands and feet distinct. She fights with a swipe of her own fingers, no weapon. Keep exactly the same outfit and hair features in all twelve sprites. The black silhouette and slim split tails should read easily opposite the pale fluffy fox heroine. The base sprite looks like a young adult anime woman stylized into the same oversized head and tiny body of the reference, fully clothed.
Draw the same Moon Ink aesthetic: crisp slightly irregular dark bold ink contour, opaque field of ivory, warm mid gray, and charcoal, flat cartoon solids, extremely restrained shadows, no luminous effects or showy illustrations. All artwork is hand-inked sprite line art, readable after scaling to roughly 120 px high. Keep her head, body size, stroke weight, ground line, and pivot consistent across all cells, close to the provided reference. Do not stylize into bigger head, front-facing portraits, pixel art, or realistic painting.
Row 1 left to right: (1) upright relaxed idle slight smile, (2) exact same pose softly blinking with eyes shut, (3) run step near foot forward and sleeves springing, (4) run step far foot forward with the opposite arm and leg clearly visible.
Row 2: (5) jump with knees and heels tucked, (6) falling with feet down and long sleeves open, (7) anticipates a claw swipe drawing one hand behind her, body lowered, (8) full rightward claw swipe with lead arm visibly extended entirely within cell, no visual effect.
Row 3: (9) low swipe follow-through, (10) recoil with eyes squeezed shut, (11) kneels on both knees defeated, (12) lies sideways defeated with eyes closed. Keep two tapered cat tails curving BEHIND every full-body sprite, away from feet.
Strict production layout: landscape 4:3 or near 4:3, EXACTLY 4 equally spaced columns x 3 equally spaced rows, 12 total sprites. Align each in its own equal cell with generous empty margins on all four sides. All 12 sprites fully separated with absolutely nothing crossing between cells. All 12 face right. No labels, no numbers, no letters, no caption, no gridlines, no lighting halo, no detached effects, no ground, no shadows cast on a ground, no scenery, no border, no checkerboard, no opaque backdrop. Render genuine alpha transparency everywhere outside the sprite contours.
```

</details>

### 네코타마 돌진

오른쪽을 보는 준비, 깊게 웅크리기, 박차기, 전속력 돌진, 발을 뻗어 제동하기, 균형 잡기 순서입니다. `Nekotama.ts`에서 전조·돌진·미끄러짐 시간에 맞춰 프레임을 선택하고, `Arena.ts`에서 돌진 중 잔상을 추가합니다.

<details>
<summary>ImageGen 프롬프트</summary>

입력 레퍼런스는 `public/art/nekotama.png`입니다.

```text
Edit the attached transparent Moon Ink Nekotama sprite sheet into a NEW six-cel DASH animation atlas of the exact same woman cat-yokai boss. Use the attachment's character as a strict on-model reference: same short charcoal-black blunt bob, same dark triangular cat ears with ivory lining, same single pale crescent at the visible temple, half-lidded black eyes, short charcoal kimono with broad sleeves and ivory obi, small round ivory collar bell, exactly TWO thin cat tails with ivory tips. Same female chibi/SD scale, chunky hand-inked black contour and limited solid ink charcoal, warm gray and paper ivory. Copy the source character proportions especially the width and height of her head, and keep face, hairstyle, belt, and number of tails consistent. Keep all sprites facing right, same side three-quarter view, and drawn orthographic at the same scale. This is a game character animation sheet with strong silhouette changes and a planted foot baseline.

Exact layout: a landscape atlas containing ONLY 6 isolated drawings in an evenly spaced 3-column × 2-row grid, one character per cell, every sprite and both tails fully contained with ample transparent gutter. Head size and shape stays constant even in low poses. Foot contact baseline consistent. Draw distinct action poses at the left-to-right order below.

TOP ROW:
1. WINDUP — she lowers her weight from standing, one foot ahead to the right, hands drawn near chest, elbows bent and tails rise behind. Deliberate crouch, face still pointed right.
2. COIL — an even deeper tightly wound crouch, head distinctly lower, front hand almost touches the ground, rear leg bent under her, the two slender tails rise and curve separately behind her, ready to spring. Eyebrows focused, mouth closed.
3. PUSH-OFF — fast forward burst, torso strongly pitched toward the right, forward hand reaches with curved claw fingers, rear leg fully extends backwards with toe pushing against the baseline, front knee tucked, both tails stream behind toward the left. Readable pose with wide clear silhouette from fingertips to tails.
BOTTOM ROW:
4. FULL DASH — low fast rightward sprint with strongly pitched torso, lead hand open and far ahead, one trailing arm tucked in, garments pulled back by motion, front leg reaches slightly down and ahead and rear leg goes behind. Two narrow tails nearly horizontal streaming LEFT, distinct separated light tips. Keep the figure low and forceful, with the recognizable large head.
5. BRAKE — distinctly lean BACK while facing right, hips lowered, both feet extended forward to the right against the floor as if braking hard. Arms spread for balance with bent elbows, sleeves swung forward, cat tails flick up. Make the heels and toes visible and the torso pulling back visually opposite of acceleration. No crouching forward in this frame.
6. SKID SETTLE — a low braced finishing pose with right front foot still planted well ahead, rear knee bent, one hand lowered for balance and the other pulled close, torso more upright than the brake; tails relax into two curves. Face stays right. Right-facing all the way.
Sharp crisp ink shapes, warm monochrome. Sprites alone on real alpha transparency. No background, no floor line, no motion lines, no blur, no sparks, no shadows, no separate graphic elements, no text, no gridlines, no checkerboard and no cel overlap.
```

</details>

### 네코타마 각성

볼과 손등의 적붉은 문신, 꼬리 끝의 붉은 띠, 날카롭게 좁힌 눈을 기본 및 돌진 시트에 적용했습니다. 각성 시 쓰러짐, 무릎 자세, 대기 순서로 일어납니다. 두 시트 모두 원래 아틀라스의 프레임 순서와 발 기준선을 따릅니다.

<details>
<summary>ImageGen 프롬프트</summary>

기본 자세 레퍼런스는 `public/art/nekotama.png`입니다.

```text
Edit the attached Moon Ink 4x3 Nekotama spritesheet into the corresponding phase two AWAKENED spritesheet. Make the exact SAME adult woman cat-yokai Nekotama in a dangerous, intensely focused awakened form. The attached atlas is strict ground truth for identity, drawing style, character proportions, camera direction and per-cell poses. Keep short charcoal-black blunt bob, two pointed cat ears with pale inner ears, single silver crescent hairpin, distinct pale collar bell, charcoal short kimono with ivory sash, and exactly two dark narrow cat tails with pale tips. Keep the original chibi SD proportions, enormous clean readable head and small body, hand-inked dark outlines, solid warm gray and ivory colors. Apply the same NEW dark cinnabar red tattoos in every cel: a sharp hooked red arc on the visible cheek below the eye, a shorter slanted red slash beneath it, two slim red brush lines on the other cheek when visible, and small red fingerlike marks on the backs of open hands. Add a pair of muted cinnabar rings near each pale tail tip and a narrow red stitch on the kimono cuff for continuity. Her original black eyes become sharply narrowed, focused vermilion eyes with dark pupils and a tiny bright gleam; deeply angled eyebrows, tightly repressed ecstatic intensity, and a slight one-corner fang smirk only in active attack frames. Quiet ferocious confidence. Keep the hair charcoal and the silver crescent neutral. The red paint is clean, crisp, matte ritual tattoo markings visible at game scale, not glowing auras, not blood or wounds. No costume redesign, extra ornament, weapons, aura, ground, speed lines, blur, text, shadow or background. Genuine transparent alpha outside the contours, opaque interior. Each cel isolated and complete.
Strictly match all 12 reference cells and feet alignment: right facing throughout. EXACTLY four columns and three rows, equal cell sizes, ample transparent margins. Row 1 idle with ferocious intense eyes, blinking, run step A, run step B. Row 2 tucked jump, falling, claw wind-up, claw forward strike. Row 3 follow-through, painful hit recoil, hands on ground and kneeling with scarlet eyes glaring forward as if rising to fight again, lying sideways with closed eyes. Preserve the pose order directly from the input. No new visual effects.
```

돌진 자세 레퍼런스는 `public/art/nekotama-dash.png`입니다.

```text
Edit the attached Moon Ink 3x2 Nekotama DASH atlas into the exact corresponding phase two AWAKENED DASH atlas. Make the exact SAME adult woman cat-yokai Nekotama in a dangerous, intensely focused awakened form. The attached atlas is strict ground truth for identity, drawing style, character proportions, camera direction and per-cell poses. Keep short charcoal-black blunt bob, two pointed cat ears with pale inner ears, single silver crescent hairpin, distinct pale collar bell, charcoal short kimono with ivory sash, and exactly two dark narrow cat tails with pale tips. Keep the original chibi SD proportions, enormous clean readable head and small body, hand-inked dark outlines, solid warm gray and ivory colors. Apply the same NEW dark cinnabar red tattoos in every cel: a sharp hooked red arc on the visible cheek below the eye, a shorter slanted red slash beneath it, two slim red brush lines on the other cheek when visible, and small red fingerlike marks on the backs of open hands. Add a pair of muted cinnabar rings near each pale tail tip and a narrow red stitch on the kimono cuff for continuity. Her original black eyes become sharply narrowed, focused vermilion eyes with dark pupils and a tiny bright gleam; deeply angled eyebrows, tightly repressed ecstatic intensity, and a slight one-corner fang smirk only in active attack frames. Quiet ferocious confidence. Keep the hair charcoal and the silver crescent neutral. The red paint is clean, crisp, matte ritual tattoo markings visible at game scale, not glowing auras, not blood or wounds. No costume redesign, extra ornament, weapons, aura, ground, speed lines, blur, text, shadow or background. Genuine transparent alpha outside the contours, opaque interior. Each cel isolated and complete.
Keep six right-facing action silhouettes directly from this input: exactly three columns by two rows. Row 1 lowered stance / deep crouch with one hand on floor / long low forward launch with claw extended. Row 2 full speed forward sprint with both tails streaming left / sliding brake with torso unmistakably leaning backwards and feet out ahead / braced low settling pose. Copy the attached poses precisely so six cels can be used as an alternate skin in the same sprite animation. Every tail, claw, foot and ear fits completely WITHIN its allocated cell. A generous completely empty transparent gutter is mandatory, especially for the two wide sprint poses. No tiles or visible grid.
```

</details>

### 세상긁기

손을 들기, 머리 위로 손을 뻗기, 지면을 향해 긁기, 자세를 추스르기 순입니다. 세 줄의 발톱 자국은 `WorldScratch.ts`에서 맵 좌표에 그립니다.

<details>
<summary>ImageGen 프롬프트</summary>

레퍼런스는 `public/art/nekotama-awakened.png`입니다.

```text
Edit this attached Moon Ink awakened Nekotama reference into a NEW four-cel animation atlas for her signature overhead downward claw rake. Match the exact same female chibi cat-yokai design: charcoal bob, pale crescent hairpin, pointed dark cat ears, collar bell, charcoal short kimono and ivory obi, and exactly two thin forked cat tails with red bands and ivory tips. Keep her existing cinnabar cheek and hand tattoos, narrow excited red eyes, dark silhouette, ivory and charcoal fills, crisp heavy hand-inked game-sprite outline, and original proportions. She faces screen right in every drawing. Four isolated characters, arranged in an even 2-column by 2-row compact grid, transparent background, generous free space around each full sprite. Same head size and scale as other cels. Visible full feet, consistent ground baseline.
Top left: WIND-UP. Feet braced apart, torso rising, near arm lifts a clawed hand upward on the right of the frame to level with her cat ears, fingers clearly spread, eyes glowering down-range. Her opposite arm stays low.
Top right: POISED OVERHEAD. She extends that near arm straight up above both cat ears, with open splayed claws clearly visible beyond the top of her head. Shoulder high and drawn back, legs planted, gaze ferociously ahead. Do not crop the hand.
Bottom left: DOWNWARD RAKE. Dynamic very clear change from the two upright poses: she hinges strongly forward with a low lunge, near arm has swept down, open claw fingers now reaching diagonally toward the floor in front of her, far leg stretched behind, red glare and restrained small fang, two tails flick up behind. Grounded feet.
Bottom right: RECOVERY. Torso stays low just after the rake, near claw close to the leading knee, far arm drawn backward, both feet grounded. This phase should look quiet compared to impact.
The frame art is ONLY characters. No claw trails, no speed lines, no aura, no ground, no shadows, no texture backdrop, no border, no lettering, no grid lines, no extra fingers, no detached graphics. True transparent alpha outside each sprite.
```

</details>

### 각성 지면 창

`GroundSpears.ts`에서 단일 창 스프라이트를 바닥 전역에 반복 배치합니다. 각도에 맞춰 세로 크기를 보정해 최대 도달 높이를 일치시킵니다.

<details>
<summary>ImageGen 프롬프트</summary>

```text
Generate one standalone transparent-alpha game sprite for Moon Ink, a hand-inked Japanese shrine action platformer. Single upright crimson magic spear that erupts from the ground. Center it dead vertical with its sharp tip UP and its hard-cut base DOWN, entire spear in frame. One long tapering leaf-shaped steel point taking the upper 44% of its length, a slender dark lacquer shaft taking the lower 56%, and one small plain dark collar at the junction. Its most recognizable silhouette is the spear blade, not a trident, sword, flag, lightning bolt or spike cluster. Side/front orthographic game art. Loosely hand-inked charcoal contour with irregular ink texture, muted deep blood-red and cinnabar facets, one angular thin ivory-red highlight along the blade edge, simple large shapes readable at 30 pixels wide. Blade outline is warm near-black with dark red shadow and bright scarlet inside. Minimal ornament and absolutely no emanating effects, no ground, no fog, no blur, no outline outside the sprite, no shadows, no plain backdrop, no text, no watermark, no duplicate sprites. Transparent outside. Tall portrait frame, ample empty transparent margin; the actual spear silhouette itself has a height roughly six times its widest blade, e.g. a realistic tall narrow weapons sprite design.
```

</details>

## 추가 공격 자세

내장 ImageGen에 `art-source/fox.png`를 레퍼런스로 넣었습니다. 공격 시트의 첫 줄은 올려 베기의 준비, 공격, 회복 자세입니다. 두 번째 줄은 내려찍기의 준비, 공격, 회복 자세입니다.

Use the referenced transparent playing sprite atlas only as the design reference. Draw a NEW matching transparent-alpha game atlas for this same right-facing fox-eared shrine maiden. All poses exactly the same character: same thick dark clean hand-inked contours, block-like eyes, single white tail to screen left, white pointed fox ears and hair, dark flower ornament on screen left, oversized gray-white short kimono with tie, dark wooden gohei wand with two white zig-zag shide strips. Identical large head with small chibi body, monochrome ivory fills and charcoal darks. Screen-right facing. Precisely SIX full body separate cel drawings in a REGULAR 3 columns × 2 rows layout, wide 3:2 canvas, generous fully transparent cells and padding, centered in each cell and comparable head sizes and foot anchors. FIRST ROW is a rising sweep: first pose crouches low preparing, wand near ground held low in front; second pose lunges and sweeps up to screen right, arm extended high diagonally, wand pointing to upper-right and shide streaming down; third pose ends open with one foot forward and wand held back vertically near her upper shoulder after the rising sweep. SECOND ROW is a heavy overhead chop: first pose braces with both feet wide and raises wand behind and above both ears, clearly visible above head poised to chop; second pose stomps forward, leans deeply right, arms and wand point strongly down-right well ahead toward floor, shide stream behind wand; third pose ends crouched and braced with wand low and then pulled closer in. One unique readable silhouette in each cel. All 6 anchored to ground, whole feet visible. No lines of motion, shadows, magical effects, titles, labels, grids, checkerboard, logos or background. Transparent outside all contours. Continuity with the existing character and original clean ivory ink artwork is critical, this is ready to slice for actual gameplay.

## 신사 배경

Generate a production background painting for an illustrated monochrome 2D side-scrolling platformer. Use both attached images only as references, primarily image 1 for scenery style; create a new original composition. Extremely wide horizontal composition for 2:1 framing. Hand-drawn East Asian black-ink storybook game art, fine slightly irregular contours, paper ivory (#f4f2ee), desaturated warm gray washes, selective charcoal. Deep layered mountain valley, atmospheric gray hills, distant waterfalls and one pagoda on a high mountain shelf on the right. A pale full moon outlined thinly in the upper center-right with light clouds crossing it. At the far left a large arching plum blossom tree leaning in from the left frame with puffs of ivory blossoms and a small shrine gate with shide papers and stone lanterns at mid-left. Right has faint bamboo at the edge. The center and lower right remain unusually calm and mostly pale for the player and slime to be easily read. Establish a subtle low continuous mist horizon near the bottom 20% with no foreground ground, no cliff blocks or grassy platform, no playable collision plane, no characters or monsters; decorative left shrine props can end at exactly 78% down the image. A few outlined drifting petals, soft atmospheric depth, mostly light background especially behind the gameplay on lower third. Carefully arranged 2D orthographic flat front view, no perspective walkway. No text, no border, no UI, no lettering. Match the soft monochrome sense of image 1 and avoid busy details, modern photorealism or any colored accents. Opaque wide landscape background.

## 평지 지형

Produce one seamless horizontal ground platform strip for a monochrome hand-inked 2D platformer, referring to attached gameplay image 1. Wide horizontal image. Heads-on side-on terrain cross section, a single left-to-right long continuous level slab, extends exactly through canvas edges, no vertical side faces. TOP edge must be perfectly level horizontally at 28% down and visibly inked in one strong dark line, with extremely subtle grass tufts at intervals and no objects standing atop it. A scalloped pale ivory turf lip below the line with short small grass ticks and slightly irregular dark scallops; below this, grayscale cool warm-light-gray earth/cliff face fills image all the way to bottom. Scattered hairline cracks and a few inset flat pebbles, a little light texture. No deep foreground contrast or hatching. Tile ends blend by keeping the first and last 12% empty of cracks, shading differences or details. Nothing above the grass top, genuine transparent alpha above slab. No text, border, flowers, characters, additional tiles, sky, shadows, perspective, or floor below it. The silhouette of the topmost surface reads flat and usable for collision. Handmade bold fresh graphic ink contour as in the example. Ground artwork is mostly very light neutral gray, with precisely one dark top and scalloped contour.

## 여우 무녀

Make a game-ready 2D character sprite sheet with a genuine transparent alpha background. Reference image 2 is the visual design: original cute short white-haired fox-eared shrine maiden, oversized pointed fox ears, one fluffy white tail to the left, dark flower ribbon on the left side of her head, pale kimono with gray charcoal accents and a small wand with two zigzag paper streamers. Face the same direction, screen right, in every frame. Hand-drawn clean graphic charcoal outlines, pale warm ivory fill, restrained neutral gray, very readable when small, chibi silhouette. Match the appearance, outline weight, body size, and costume strictly across frames. Precisely use a 4-column by 3-row equally-spaced regular atlas grid of 12 isolated full-body sprites, same baseline and scale, centered on each equal cell, ample empty margin around ALL sprites, and absolutely no guides or captions or gridlines. Row 1 left to right: relaxed alert idle (both feet aligned), idle blink, run step left foot forward, run step right foot forward. Row 2 left to right: jumping up with feet tucked, falling with outfit spread, anticipation drawing wand left, wand slashing out to the right with strong posture and no VFX. Row 3 left to right: follow-through wand pointing down, recoiling with eyes squeezed shut, kneeling defeated, lying sideways defeated. Align foot contact at same per-cell height as possible. No shadows on ground, no effects separate from silhouettes, no border, no checkerboard, no text. Wide landscape atlas, 4 columns and 3 rows. Large readable characters without overlapping neighbor cells. KEEP THE BACKGROUND TRUE TRANSPARENT, keep ivory clothes opaque.

## 슬라임

Create a genuine transparent-alpha game asset atlas, an original monochrome chibi slime monster for the attached hand-drawn East Asian ink shrine platformer. Match image 1's tiny bouncy blob and the soft bold charcoal outlines and opaque ivory fills of image 2. Friendly but mischievous squat gelatinous teardrop/dome with two tall small black oval eyes, tiny subtle dark mouth and cheek; outline near black, slight light dove gray undersides, offwhite opaque inside, very readable at small size. Exactly 4 equal columns and 2 equal rows with each isolated sprite centered in its own cell. Consistent scale, same width by pose except squish and stretch, equal baseline as appropriate. Row 1: plain round idle, squash flat preparing hop, tall stretched hopping, round landing with leaned-forward body. Row 2: squeezed-eyes flinch, frowning tense lunge windup, flattened eyes-closed defeated blob with no detached droplets, tiny single irregular ink puddle for end of death. Full outlines, no shadows and no separate effects and no text, gridlines, objects, platforms, paper texture, or checkerboard. Transparent empty space between sprites, all cells full-contained. Use the same soft offwhite and charcoal visual system as both references.

## 네코타마 3페이즈 적창

Create a playable 2D pixel-art sprite sheet for the third boss form of Nekotama, using the attached existing boss atlas as the model sheet and the second image as the design of her crimson spear. Preserve the exact adult fantasy cat yokai character identity, chibi proportions, blunt charcoal bob, pale crescent hairpin, two cat ears and twin dark tails with pale tips, sharp red eyes, dark short kimono and pale sash, small warm gold bell, scarlet arcane cheek and arm markings. In every upright pose she visibly carries a single glowing deep crimson spear with black shaft, long scarlet leaf-shaped blade, and fine pale hot edge. The compact fighting spear is roughly 1.25 times her height, in a diagonal grip where practical. She wears the same outfit and looks intensely focused. Crisp clean pixel-clustered Japanese action platformer art, pixel contours, clean transparent background, zero floor shadows, zero typography, no scene FX. Render exactly 12 full-body independent non-touching poses on a regular 4-column by 3-row grid, nominal centers aligned within each cell, with plenty of transparent margins between cells and around the outer edges. Every pose faces screen right. Order is critical. ROW 1 left to right: armed idle with the blade visibly up-right, same idle blink, running with forward leg extended while carrying spear diagonally, alternate running stride with spear. ROW 2: leaping with knees tucked and spear drawn back, falling fast with a free palm reaching down and spear trailing behind, grounded pullback ready to thrust spear to the right, powerful grounded forward jab with horizontally aimed crimson spear. ROW 3: low kneeling landing with free palm reaching to the right and touching the floor, standing stagger but holding spear, head bowed kneeling down with spear as support beside her, and collapsed horizontally on her side with spear dropped beside her. Keep all twelve sprites completely visible and independent. Keep body and face size consistent. The most important pose is first cell, with the crimson spear clearly distinguished in silhouette and held securely in her hands.

## 네코타마 3-2페이즈 핏빛 날개와 신사

내장 ImageGen으로 다음 두 프롬프트를 각각 사용했습니다.

### 핏빛 날개

Asset type: transparent pixel art game sprite strip for Moon Ink. Reference image: Nekotama’s existing phase-three sprite atlas shows the art style, outline weight and chibi proportions only. Draw Wings ONLY for her final transformation. Three evenly spaced independent cels in a 3-column by 1-row horizontal strip, matching size and centered in each cell with ample true transparent gutters. Each cel is a bilateral pair of bright deep blood-crimson supernatural feathered wings, viewed head-on, joined at one narrow center root, black-ink feather outlines, deep burgundy inner feathers, saturated scarlet upper edges, tiny warm scarlet highlights. Think elegant serrated pinions painted with blood-red ink, readable at small screen sizes. Wing roots at same relative X and Y in every cell; roots sit around 55 percent height from each cell top. Left cell: wings swept sharply up like a narrow crown with downward-pointing inner feathers. Middle cell: majestic wings fully spread horizontally in a wide shallow V, longest pinions slightly upturned. Right cell: wide active downstroke with scythe-like feather tips curving down below the root. No character, no torso, no head, no hands, no halo, no flying particles, no text or guides, no drop shadow, no checkerboard. Crisp cluster-based dark-and-scarlet pixels, hard edges, real transparent RGBA. Every wing pair isolated, wholly visible, with matched scale.

### 핏빛 신사

Edit the supplied Moon Ink shrine background into the same location transformed into an intense blood-red spirit realm during the final game boss phase. Keep the reference’s landscape aspect ratio, camera, composition and recognizable ink outlines: giant tree and torii on the left, mountain layers and space in the center, pagoda on the right, moon high slightly right of center. Change the atmosphere and colors dramatically: dense blood-scarlet sky with dark wine-black bands of ink-clouds, very large hot vermilion blood moon with a red halo, crimson cherry blossoms, dark oxblood torii, black-plum temple silhouette, burgundy waterfalls under red mist, distant layers painterly in pink-red and ash maroon. Japanese ink-wash line art and subtle paper texture consistent with reference. Preserve a quiet, even, medium-dark warm rose mist across the lower playfield so small foreground black-clad and white-clad game sprites, ground, and red spell telegraphs remain readable. Bright moon and high-contrast ink decoration stay high and toward the outer edges. Flat side-scroller background with no character, no words or symbols, no blood or gore on people, no duplicate torii, no foreground floor texture, opaque image. Exact wide near-2:1 scene framing.

## 핏빛 날개 공중 창 투척

내장 ImageGen에 3페이즈 창 자세 시트를 레퍼런스로 넣었습니다.

Create three precise game animation keyframes of Nekotama in the middle of an aerial spear throw. The first input reference is her existing exact character model sheet. Clean hard-edge pixel art with the same dark ink outline thickness: adult fantasy cat yōkai chibi, black blunt bob, pale crescent hairpin, two black cat ears, scarlet cheek and arm tattoos, red eyes, black short kimono, pale sash, gold bell, two dark cat tails with pale tips. Preserve exact same identity, head size, color values and costume. Make a 3-column 1-row transparent sprite strip with exactly three clearly separated equally spaced full-body poses, all facing screen RIGHT. Both knees stay bent, heels lifted with toes pointing down or back, leg silhouette visibly suspended in every cel. No standing, sitting, stable footing, split-legged grounded lunge, implied ground baseline, ground, shadow, wings, capes, illustrations, labels, panels, extra projectiles or action effects. The game adds animated wings and a projectile as separate layers. Freeze a single continuous air throw, with her head and upper-spine acting as the animation anchor. LEFT CEL: compact airborne wind-up, knees tucked backwards below hips, torso twisted and leaning back a little, lifting a shorter dark-shaft crimson leaf spear above her shoulder pointed diagonally down-right. MIDDLE CEL: airborne release, sharply tilt the torso forward with a diagonal falling axis, extend open right palm toward lower right, fingers visible and completely empty as the spear already left her hand; both legs folded at different heights, heels lifted and drifting back, with flight momentum. RIGHT CEL: airborne follow-through, empty forward hand drawing back, torso beginning to recoil, knees still bent with one foot higher, two tails sweeping in balance, no weapon. Keep neck, head and body scale consistent. Include only these three cels in a straight row, with ample transparent gutters around each pose. True transparent RGBA background, do not render opaque checkerboard.

## 핏빛 살덩이

내장 ImageGen으로 제작한 공중 소환체입니다.

Make one isolated game-ready organic blood-crimson spherical spell core for a Japanese dark fantasy 2D action platformer. A massive round living flesh orb, slightly lobed like a closed organ with taut muscle ridges, dark oxblood seams and thin bright scarlet branching veins flowing over its surface, a deep burgundy round silhouette with warm vermilion illuminated bulges. At its lower side are several small retracted tendril roots folded into the sphere, ready to shoot outward. Stylized hand-inked pixel art, crisp black plum outlines, clean readable clustered shading, strong ornamental graphic silhouette matching cute chibi boss game aesthetics. Keep orb approximately circular, with empty margins around all edges. It is a magical summoned creature rather than realistic medical anatomy. No character, no eyes, no mouth, no teeth, no open wound, no leaking fluids, no floor, no shadow, no detached pieces, no long tentacles, no halo, no background, no type or labels. The game animates heartbeat scaling and tendrils separately. Full isolated object in the center of a square transparent RGBA canvas.

## 핏빛 촉수 스프라이트

내장 ImageGen에 핏빛 살덩이를 스타일 레퍼런스로 넣었습니다.

Create ONE isolated extremely elongated blood-red organic tentacle sprite for a Japanese dark fantasy 2D action game. The attached round living flesh spell core is a STYLE and PALETTE reference only. Draw a tentacle, not the round core. Portrait canvas approximately 1:6. A single very long straight tapering tentacle running vertically up the image, broad open root at bottom center, sharp soft fleshy narrow tip at top center. Root-to-tip axis perfectly vertical, every part remains within a narrow central strip. Total tentacle length about 9 times its widest body diameter, with a broad root and strong cylindrical thickness along most of its lower two-thirds, narrowing smoothly toward its top one-third. Its body is living deep-crimson burgundy flesh with overlapping muscular annular folds, subtle branching vermilion veins, well-defined dark-plum outline and shaded dark underside. A clearly visible continuous row of raised pale pink-red oval suction cups follows its right-facing edge, starting large near the base and shrinking toward the tip, about 18 cups total. The suction cups read as circular raised flesh rims with dark concave centers. Left flank has warm red specular ridges; maintain a round fleshy cylinder volume rather than flat ribbon. Chiseled graphic pixel-art shading and crisp confident ink contours matching the reference game asset. Taut thrusting pose with small organic irregularities in the edges, straight centerline suitable for rotating toward a target and sliding out of the creature. No background, no floor, no shadow, no disconnected particles, no round orb, no face, no teeth, no words, no panels, no frame. Whole tentacle fully visible with transparent margin around every edge. Genuine transparent RGBA background.

## 달오름 · 세로 등반 맵 배경

내장 ImageGen으로 생성했습니다. `public/art/shrine.webp`는 화풍 레퍼런스로 사용했습니다. 생성 원본은 `art-source/moonrise-background.png`(724×2172), 게임용 파일은 `public/art/moonrise-background.webp`(WebP 품질 92)입니다. 충돌 없는 배경이며 발판이나 소품을 포함하지 않습니다. 그림 비율을 유지하고, 격자로 정한 실제 월드를 이동할 때 천천히 스크롤해 위아래 끝에서 배경도 함께 끝나도록 합니다.

생성 프롬프트:

Use case: stylized-concept. Generate a NEW background illustration for the existing Moon Ink 2D SIDE-VIEW vertical climbing level; the attached shrine image is a STYLE REFERENCE ONLY, not an edit target. Save a usable project asset. Create a very tall portrait image, aspect ratio 1:3, ideally 1024x3072. Match the reference's warm off-white paper, black delicate wobbly ink outlines, pale grey ink-wash distant mountains, charming Japanese illustrated line art, mist. The image is an empty BACKGROUND ONLY for ascending a long narrow mountain ravine from bottom to top: at the lower section sparse pale distant mountain silhouettes, mid section tall distant ink-wash rock faces at the extreme left and right and open mists in the center, upper section opens into pale sky with a single softly outlined moon. The center 65% of the whole image must remain open, light, quiet negative space so future platform gameplay can be laid over it. Use fine irregular natural rocky contours and overlapping pale mountain silhouettes, elegant organic mist, restrained detail; avoid broad generic sine-wave ribbons. Absolutely NO foreground floor, NO horizontal walkable ledges, NO platforms, NO steps, NO ladders, NO characters, NO enemies, NO trees, NO torii gates, NO lanterns, NO props, NO UI, NO text, NO border. Show an endless sense of vertical height with gentle changes in atmospheric depth. NOT a level with placed objects, NOT a poster. Do not stretch or repeat the reference. A coherent new uninterrupted panoramic vertical environment.

### 마법사 2페이즈 · 양방향 빙창 파동

`EliseIce.ts`가 청회색 외곽·푸른 단면·밝은 얼음 능선으로 긴 빙창을 직접 그립니다. 기존 종이왕국의 접힌 면과 맞추면서 따뜻한 배경에서 구분되도록 차가운 색을 사용합니다. 지팡이의 여섯 서리 결정 → 지면의 가지형 균열·성장 방향 예고 → 빠르게 솟는 결정 → 흰 균열 → 얼음 파편·낮은 서리 안개로 이어집니다. 빙창의 결정 외곽은 실제 성장하는 피해 다각형과 공유하며, 지면 틈·예고·파편은 피해가 없습니다. 기존 강화형 마법사의 준비·발동 프레임과 지팡이 좌표를 재사용하고 새 래스터 자산은 추가하지 않습니다. PC 미리보기는 워크스페이스 `outputs/moon-ink-royal-ice-waves.gif`입니다.

### 엘리스 3페이즈 · 인간의 기억과 얼음 봉인

내장 ImageGen으로 강화형 세 인형과 엘리스를 참조해 새 래스터 자산 세 개를 생성했습니다. 기사(은발 청년·실제 금속 갑옷·검/방패), 마법사(갈색 머리 소녀·별 지팡이·고깔/로브), 성녀(금발 소녀·천 베일·기도서/후광)는 원래 역할·색·복장 실루엣을 이어가되 얼굴 없는 종이 가면과 종이 재질을 없앴습니다. 세 인물 각각 대기/호흡 2자세를 한 3×2 시트로 만들었습니다. 얼음 속 엘리스는 회색 단발·작은 왕관·고딕 의상을 보존하고 눈을 감고 팔을 모으며 조종대를 내려놓았습니다.

| 원본 | 게임 자산 | 사양 |
|---|---|---|
| `art-source/elise-past-human.png` | `public/art/elise-past-human.png` | 3×2, 288×192 셀, 공통 132px 기준 배율·발 187px, 위 행 기사/마법사/성녀, 아래 행 같은 순서 호흡 자세 |
| `art-source/elise-past-prison.png` | `public/art/elise-past-prison.png` | 투명 RGBA, 279×560px, 눈을 감은 엘리스와 거대한 얼음 결정 |
| `art-source/elise-past-world.png` | `public/art/elise-past-world.webp` | 16:9 옛 신사·호수·산·벚꽃, 자연 소재의 흐린 기억 풍경 |

`tools/prepare_elise_past.py`가 생성 원본의 알파를 보존하고 인물의 공통 배율·발 기준을 맞춥니다. 원본을 복구하려면 `python tools/prepare_elise_past.py`를 실행합니다. 실은 새 이미지에 포함하지 않으며 `drawPast()`에서도 기존 실 Graphics를 비우고 숨깁니다. 인간 대기는 발을 움직이지 않고 몸통만 호흡합니다. `ElisePastWorld.ts`의 캔버스 방사형 안개는 중앙 시야를 보존하고 가장자리를 부드럽게 흐립니다. 배경·석재 지면·얼음 균열·빛 조각·착지 파문·최종 파편은 게임 시간으로 그려 일시정지와 일치합니다. 룸 슬라이드는 기존 전체 장면 캡처를 사용합니다.

제작 도구: 내장 ImageGen. 최종 프롬프트: [인간형 6자세](art-source/elise-past-human.prompt.txt) · [얼음 속 엘리스](art-source/elise-past-prison.prompt.txt) · [과거의 신사](art-source/elise-past-world.prompt.txt). PC 화면은 워크스페이스 `outputs/moon-ink-elise-past-world-pc.png`, 전환·얼음 공격 미리보기는 `outputs/moon-ink-elise-memory-phase3.gif`입니다.

### 인간 전사 · 전역 난무 6자세

내장 ImageGen으로 `elise-human-knight-seed.png`의 승인된 인간 전사를 참조해 3×2 전체 공격 시트를 한 번에 생성했습니다. 은발 청년·작은 왕관·실제 금속 갑옷·자주색 망토·검과 방패를 보존하고 지상 준비/응축/내려베기/올려베기/수평베기/회수 6자세를 만듭니다. 원본은 `art-source/elise-human-knight-flurry.png`, 배포용은 `public/art/elise-human-knight-flurry.png`입니다. 알파 투명도를 보존하며 `tools/prepare_elise_flurry.py`가 288×192 셀·발 187px로 맞춥니다. 한 공통 배율을 사용하며, 첫 자세의 검 끝이 몸체 위로 14px 더 올라오는 만큼 146px 높이로 측정해 기존 인간형 몸체 132px와 크기를 맞춥니다. 발목 기준으로 정렬해 무기를 뻗어도 몸이 이동하거나 떠오르지 않습니다.

`EliseHumanKnight.ts`는 붉은 실선 → 먹빛/적갈색 외곽과 밝은 칼날 → 가는 균열과 파편의 효과를 직접 그립니다. 24개 예고선이 3개씩 빠르게 칼날로 바뀌며, 전사에게는 같은 프레임을 쓴 짧은 잔상과 국소 검 궤적을 더합니다. 생성한 시트에는 선·궤적·배경·실을 굽지 않았습니다. 기존 얼음 속 엘리스·과거 풍경·인간 마법사/성녀를 유지합니다. 제작 도구는 내장 ImageGen이며 [최종 프롬프트](art-source/elise-human-knight-flurry.prompt.txt)를 보존했습니다. 재가공은 `python tools/prepare_elise_flurry.py`입니다. PC 미리보기는 워크스페이스 `outputs/moon-ink-human-flurry.gif`, 전조와 발동 화면은 `outputs/moon-ink-human-flurry-warning-pc.png` / `outputs/moon-ink-human-flurry-cut-pc.png`입니다.
