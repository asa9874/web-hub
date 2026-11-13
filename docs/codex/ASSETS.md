# 현재 사용하는 에셋과 버전

상대 경로는 프로젝트 루트 기준이다. **파일명에 v2가 있다고 무조건 최신 선택본은 아니다.** 최종 사용 여부는 이 목록과 코드 import를 함께 확인한다.

## 설월

토끼귀 이외에는 인간형인 여성 검객. 은빛·연보라 단발, 비대칭 토끼귀, 반쯤 감긴 보랏빛 눈, 무표정. 짙은 자두색 기모노·하카마, 주홍 허리 리본, 붉은 초승달 어깨천, 타비, 카타나를 유지한다. [선택 배경](DECISIONS.md)을 참고한다.

| 용도 | 현재 파일 또는 폴더 | 규격 |
| --- | --- | --- |
| 설정화 | `assets/characters/rabbit-samurai-design-sheet.png` | 설정집 첫 원화 |
| 전신 납도 자세 | `assets/characters/rabbit-samurai-full-body-sheathed.png` | 설정집 측면 패널 |
| 초상화 | `assets/characters/rabbit-samurai-portrait.png` | 대화·설정집·플레이어 HUD 프로필 |
| 초기 전신 | `assets/characters/rabbit-samurai-full-body.png` | 설정집 보조 원화 |
| 대기 | `assets/characters/seolwol-idle/idle-right-sheet.png`와 JSON | 64×96, 6장 |
| 피격 | `assets/characters/seolwol-hurt-v1/hurt-right-sheet.png`와 JSON | 64×96, 지상·공중 3장씩, 앵커 (32,92) |
| 걷기 | `assets/characters/seolwol-walk/walk-right-sheet.png`와 JSON | 64×96, 8장 |
| 달리기 | `assets/characters/seolwol-run/run-right-sheet.png`와 JSON | 64×96, 8장 |
| 점프 | `assets/characters/seolwol-jump/jump-right-sheet.png`와 JSON | 64×96, 8장, 실제 접지 연동 |
| 벽 미끄러짐 | `assets/characters/seolwol-wall-slide-v3/wall-slide-right-sheet.png`와 JSON | 64×96, 1장, 손바닥 기준 (9,42) |
| 점프 베기 | `assets/characters/seolwol-jump-slash-v1/jump-slash-right-sheet.png`와 JSON | 전용 전신 96×96·32장, 앵커 (48,92) |
| 베기 | `assets/characters/seolwol-slash/slash-right-sheet.png`와 JSON | **96×96**, 4장, 앵커 (48,92) |
| 이동 베기 | `assets/characters/seolwol-moving-slash-v2/`의 `walk-slash-right-sheet.png`·`run-slash-right-sheet.png`와 JSON | 전용 전신, 동작별 96×96·32장, 앵커 (48,92) |
| 투척 1 | `assets/characters/seolwol-throw/throw-right-sheet.png`와 JSON | 기존 손목 투척, 64×96·6장, 런타임 3배속 |
| 이동·점프 투척 | `assets/characters/seolwol-moving-throw-v1/`의 `walk-throw-right-sheet.png`·`run-throw-right-sheet.png`·`jump-throw-right-sheet.png`와 JSON | 전용 전신, 각각 96×96·48장, 앵커 (48,92) |

각 JSON은 같은 폴더에서 같은 접두사의 `.json`이다. 연결은 `src/game/assets.ts`, 3연격 시간·순서는 `combat.ts`가 관리한다. 원본 기준 설월의 실제 실루엣은 약 80px다. 반복 프레임 시간과 이동 기반 재생 시간을 구분한다.

벽 미끄러짐 v3는 등과 어깨 위로 올린 손바닥을 왼쪽 벽에 대고 오른쪽을 본다. 반대팔은 앞으로 굽히고 두 무릎을 몸 아래로 접는다. 오른쪽 벽에서는 같은 그림을 반전한다. [v3 제작 기록](../../assets/characters/seolwol-wall-slide-v3/generation-notes.md), [v2 제작 기록](../../assets/characters/seolwol-wall-slide-v2/generation-notes.md), [v1 제작 기록](../../assets/characters/seolwol-wall-slide-v1/generation-notes.md).

투척 JSON은 제작 당시 1배속 타이밍(발사 240ms·총 525ms)을 보존한다. 현재 게임·설정집은 `THROW.playbackRate=3`으로 재생하여 발사 80ms·총 175ms다. 원본 도트는 변경하지 않았다.

투척은 연속 입력에도 **기존 1번 모션만** 사용한다. 2·3번은 사용자 거절로 import·프리로드·게임·설정집에서 제외했다. `seolwol-throw-variants-v1/`의 그림·JSON·생성 원본은 미사용 시안으로 보존한다. [거절된 제작 이력](../../assets/characters/seolwol-throw-variants-v1/generation-notes.md), [현재 연속 투척 동작](../throw-cycle.md).

이동 투척은 같은 1번 손목 기법을 걷기·달리기·점프에 맞춰 내장 이미지 도구로 그린 전용 전신 시트를 사용한다. 8열×6행이며 시작·복귀는 기존 이동 전신 픽셀과 같다. JSON의 `releaseHands`를 현재 손끝 발사 위치로 사용한다. [제작·프롬프트](../../assets/characters/seolwol-moving-throw-v1/generation-notes.md), [이동 투척 상세](../moving-throw.md).

걷기·달리기 공격은 원래 보행을 기준으로 내장 이미지 생성 도구에서 제작한 전용 전신 시트다. `walkSlash`·`runSlash`로 불러오며 공격 4포즈·보행 8단계의 완성 프레임을 선택한다. 마지막 복귀 행 8장은 원래 보행 전신 도트와 동일하다. 사용자가 거절한 상하체 잘라 붙이기·부분 뒤집기를 제거했다. [제작 원본·선택·프롬프트](../../assets/characters/seolwol-moving-slash-v2/generation-notes.md), [현재 규격과 시연](../moving-melee.md)을 참고한다.

점프 베기도 기존 점프를 기준으로 제작한 전용 전신 PNG `jumpSlash`를 쓴다. 공격 4포즈×점프 8자세이며 접힌 다리·낙하 자세를 유지한다. 복귀 행은 원래 점프 전신 도트와 동일하다. [제작·프롬프트](../../assets/characters/seolwol-jump-slash-v1/generation-notes.md), [상태 연결·시연](../jump-melee.md)을 참고한다.

## 보스 디자인 — 흰여우 수인 무녀 코하쿠

- 보스전의 [코하쿠 달리기 v2](../../assets/characters/white-fox-miko/run-v2/generation-notes.md)는 256×384, 8장, 0.5초 반복이다. 기존 걷기와 발 앵커·배율·팔레트를 공유한다. [v1](../../assets/characters/white-fox-miko/run-v1/generation-notes.md)은 제작 기록으로 보존한다.

- 보스전의 [코하쿠 점프 v1](../../assets/characters/white-fox-miko/jump-v1/generation-notes.md)은 256×384, 8장, 발 앵커 (125,375)다. 공중 프레임은 속도, 착지 프레임은 접지 여부로 선택한다.
- 식신분신은 코하쿠의 대기·달리기·점프 시트에 게임에서 푸른 팔레트를 적용한다. 소환·피격·소멸은 기존 [여우불 불티](../../assets/effects/kohaku-fox-fire/generation-notes.md)를 재생한다.
- 고급식신분신은 같은 시트에 은백색 밝은 면과 보라색 윤곽·옷자락을 적용하고, 보라색 체력바와 시전 표식으로 구분한다.

- [여우신 신사 장식 6종](../../assets/environment/fox-shrine/generation-notes.md)은 보스존 후경에서 사용하는 투명 PNG다. 본전·도리이·여우 석상·돌등롱·정화대·에마 걸이가 있다.

- [직선 파란 여우불과 영혼 화염 폭발](../../assets/effects/kohaku-blue-bolt/generation-notes.md)은 코하쿠의 두 번째 패턴에서 공중 표시점으로 날아가 원형으로 터지는 효과다. [꼬마 여우령 달리기](../../assets/effects/kohaku-fox-spirit/generation-notes.md)는 이전 시안으로 보존한다.

- [여우불 v1](../../assets/effects/kohaku-fox-fire/generation-notes.md)은 코하쿠의 첫 패턴에 사용하는 반복 불꽃과 표창 명중 시의 소멸 효과다. PixelFX 소스, 투명 시트와 반복 미리보기가 있다.

- 코하쿠의 확정 기본 초상화는 [턱을 내린 v4](../../assets/characters/white-fox-miko/portrait-v4-default/portrait.png)이며 1254×1254 투명 PNG다. [제작 기록·프롬프트](../../assets/characters/white-fox-miko/portrait-v4-default/generation-notes.md).
- [전신 스탠딩 v1](../../assets/characters/white-fox-miko/full-body-v1/full-body.png)은 초상화를 기준으로 제작한 1024×1536 RGBA 검토본이다. [제작 기록·프롬프트](../../assets/characters/white-fox-miko/full-body-v1/generation-notes.md).
- 빗자루 스탠딩의 현재 수정본은 [곧은 자루의 v3](../../assets/characters/white-fox-miko/full-body-v3-straight-broom/full-body.png)이며 1024×1536 RGBA다. [제작 기록·프롬프트](../../assets/characters/white-fox-miko/full-body-v3-straight-broom/generation-notes.md). v2의 자루가 휘었다는 사용자 지적을 반영했다.
- 현재 도트 기준은 빗자루를 한 손으로 곧게 세운 [최초 생성 v1](../../assets/characters/white-fox-miko/idle-v1/generated-source.png)이다. 같은 폴더에 [64×96 내보내기](../../assets/characters/white-fox-miko/idle-v1/idle-right-64x96.png)도 있다. [제작 기록](../../assets/characters/white-fox-miko/idle-v1/generation-notes.md).
- [Idle 애니메이션 v1](../../assets/characters/white-fox-miko/idle-animation-v1/idle-right-sheet.png)은 256×384 프레임 6장, 공통 발 앵커 (125,375), 2.88초 루프다. 최초 도트 기준의 색상 보정과 공통 128색 팔레트를 적용했다. 기본 보스존에 높이 68px로 연결하고 자율 행동에 따라 걷기와 전환한다. [원본·내보내기·프롬프트](../../assets/characters/white-fox-miko/idle-animation-v1/generation-notes.md).
- [걷기 v1](../../assets/characters/white-fox-miko/walk-v1/walk-right-sheet.png)은 256×384 프레임 8장, 0.96초 루프로 Idle과 같은 배율·발 앵커·기준 팔레트를 유지한다. 미리보기 주소에 `&foxMotion=walk`를 붙인다. [원본·내보내기·프롬프트](../../assets/characters/white-fox-miko/walk-v1/generation-notes.md).
- 기본 보스존의 기존 목인을 코하쿠로 교체했으며 확정 v4 초상화를 대화·보스 HUD에도 사용한다. 전투 없는 확인은 `/?map=boss&bossPreview=fox`, 고정 Idle 확인은 여기에 `&foxMotion=idle`을 붙인다.
- 대각선 양손 자세 v2·v3는 사용자 요청으로 이미지와 메타데이터를 제거했다. 프롬프트와 제작 기록만 이력으로 남겼다.
- 사용자 요청으로 초상화의 이전 v1·v2·v3 이미지를 제거했다. 각 폴더의 생성 프롬프트와 제작 기록은 이력이다.

## 모모 — 선택된 원본

폴더: `assets/characters/pink-rabbit-npc/`. 세부 설정은 [모모 문서](../characters/momo.md).

| 용도 | 현재 선택 | 중요 사항 |
| --- | --- | --- |
| 기본 초상화 | `portrait-default-v1.png` | 순한 호박색 눈과 작은 미소 |
| 웃음 초상화 | `portrait-v5.png` | 눈을 감고 환하게 웃음, 작은 덧니 |
| 전신 | `standing-default-v1.png` | 설월보다 작은 꼬마 체형 |
| 설정화 | `momo-design-sheet-v1.png` | 정면·측면·후면, 표정·소품·색상표 |
| **기준 도트** | **`idle-right-v1-64x96.png`**와 `idle-right-v1.json` | 얼굴 수정 이전으로 롤백한 원본 |
| 키 비교 | `idle-scale-comparison-v1.png` | 원본 실루엣 모모 62px / 설월 80px |
| 대기 | `idle-v1/idle-right-sheet.png`와 JSON | 6장, 2.8초, 첫·끝은 기준 도트 |
| **걷기** | **`walk-v2/walk-right-sheet.png`**와 JSON | 8장, 0.8초, 팔·손 흔들림 최소화 |
| 달리기·점프 | 없음 | 설정집에서 준비 중 |

모모는 귀 외에 인간형이며 무기·정확한 나이·가족은 정하지 않았다. 분홍 단발·호박색 눈, 산호색 하오리·상아색 기모노·청록 하카마·살구 목도리·방울 장식을 유지한다.

공통 애니메이션 규격은 64×96, 앵커 (32,92), 팔레트 30색, 이진 알파다. JSON의 설계상 높이와 각 프레임 실제 불투명 바운드는 다를 수 있으므로 새 수정본은 이미지 바운드도 확인한다. `npcAssets.ts`를 통해 마을과 설정집이 같은 스트립을 사용한다. 내부 ID `pink-rabbit-child`, 대기 텍스처 키 `village-pink-rabbit-child`는 이름 확정 전부터 사용한 안정적인 식별자다.

### 선택되지 않은 시안

- `idle-right-v2-64x96.png`, 얼굴 수정용 소스·비교본: 사용자가 롤백했다. 기준 얼굴로 사용하지 않는다.
- `walk-v1/`: 팔·손 움직임이 부자연스러워 `walk-v2/`로 교체했다. 덮어쓰거나 삭제하지 않고 기록으로 보관한다.
- 초기 초상화 `portrait-v1`~`portrait-v4`: 순함·어린 인상·웃음 수정 전 이력이다. 기본·웃음 표정은 위 표대로 고른다.
- 기록 영상 `pink-rabbit-village-v1.mp4`는 정적인 NPC였던 시점이다. 최신 자율 행동의 증거로 쓰지 않는다.

## 마을

등롱 공방은 `lantern-workshop/rear.png`와 `lantern-workshop/porch.png`로 후경과 전경을 나눈다. [원화와 제작 기록](../../assets/environment/moon-market/lantern-workshop/generation-notes.md).

벚나무는 최신 요청에 따라 **최초 정적 이미지 `sacred-sakura-v1.png`**로 되돌렸다. 같은 크기의 `sacred-sakura-v1-emission.png`를 고정 밝기로 겹친다. 나무 프레임 교체·흔들림·밝기 맥동 없이 독립 꽃잎 낙화만 움직인다. `sacred-sakura/idle-v1/`의 3프레임 시트는 거절된 시안으로 보존하며 현재 import·프리로드에서 제외했다.

벚나무의 현재 접지는 기본 이미지 하단 y=324, 보행 지면 y=304로 뿌리 20px를 지면 아래에 묻힌 배치다. 래스터 에셋을 다시 그리지 않고 배치·기존 지면 가림·접촉 그림자를 수정했다.

현재 사용하는 정적 이미지·발광·차폐 입력은 `sacred-sakura-v1.png`·`sacred-sakura-v1-emission.png`·`sacred-sakura-v1-occlusion.png`다. 고해상도 최초 원본은 `sacred-sakura/source-v1.png`, 최초 프롬프트는 [정적 원본 제작 기록](../../assets/environment/moon-market/sacred-sakura/generation-notes.md)에 있다.

`assets/environment/moon-market/`의 `house-home`, `house-tea`, `house-gabled`, `house-merchant`, `stall-food`, `stall-tea`, `stall-produce`, `bridge`, `npc-rabbit`, `npc-fox`, `npc-cat`, `npc-tanuki` 이미지를 사용한다.

- `atlas.json`: 크기와 기준 정보.
- `light-regions.json`: 발광 영역.
- `*-emission.png`: 창문·등 발광 마스크. 모든 이미지에 존재하는 것은 아니다.
- `*-occlusion.png`: 차폐용 실루엣. 실제 건물 레이 차폐는 아직 없다.
- 배치와 충돌 지형은 이미지에 구워 넣지 않고 `villageData.ts`, `maps.ts`로 관리한다.

## 영상과 제작 기록

| 비교할 결과 | 권장 파일 |
| --- | --- |
| 현재 정적 나무·낙화만 유지 | `recordings/sacred-sakura-static-petals-v5.webm` |
| 거절된 이미지 3장 대기 시안 | `recordings/sacred-sakura-idle-v4.webm` |
| 거절된 띠 변형 연출 이력 | `recordings/sacred-sakura-wind-v3.webm` |
| 거대 벚나무·분홍 발광 | `recordings/sacred-sakura-v1.webm` |
| 현재 마을 자율 행동 | `recordings/momo-village-roam-v1.mp4` |
| 팔을 줄인 걷기 자체 | `recordings/momo-walk-v2.mp4` |
| 모모 대기 | `recordings/momo-idle-v1.mp4` |
| 현재 하단/짧은 대화 배치 | `recordings/dialogue-layouts-comparison-v5.mp4` |
| 마을 전체 분위기 | `recordings/moon-market-tour.mp4` |
| 도트 광원·그림자 | `recordings/pixel-lighting-demo.mp4` |
| 빠른 표창 | `recordings/seolwol-shuriken-fast.mp4` |

세부 프롬프트는 각 에셋 폴더의 `generation-notes.md`, `*-notes.md`, 투척의 `generation-prompt.md`에 있다. 생성 당시의 사용자 홈 경로는 제작 이력이며 새 PC의 입력 경로가 아니다.

## 공격형 목인

- [내려치기 시트](../../assets/enemies/seolwol-chop-dummy-v1/chop-right-sheet.png)는 96×96 전신 도트 4장이다. 접촉형과 구분되는 부적과 관절 팔을 쓰고, 앵커 (48,92)에 고정한다. [제작 기록과 프롬프트](../../assets/enemies/seolwol-chop-dummy-v1/generation-notes.md)

## 표창 충돌 효과

PixelFX에서 내보낸 투명 시트 두 장을 사용한다. 지형에는 작은 먼지와 모래알, 적에게는 짧은 붉은 핏방울을 표시한다. [규격·원본·내보내기 방법](../../assets/effects/shuriken-impact/generation-notes.md).

## 돌진 파동

출발과 끝에 은보라색 PixelFX 도트 파동 시트를 사용한다. [규격·원본·내보내기 방법](../../assets/effects/dash/generation-notes.md).

## 이단점프 파동

- [은보라 공중 발판 파동](../../assets/effects/air-jump/generation-notes.md)은 PixelFX로 그린 68×36px, 14프레임 시트다. 이단점프가 시작된 발 위치에 둔다.

## 효과음

- Kenney의 RPG Audio·Impact Sounds·Interface Sounds에서 고른 14개 OGG를 사용한다. 파일별 이름과 배포 출처는 [효과음 출처](../../assets/audio/kenney/credits.md)에 기록했다.

## 배경음악

- 달맞이 마을에는 사용자가 제공한 Suno 곡 **夜晚的村庄**을 쓴다. [게임의 MP3](../../assets/audio/music/moonlit-village.mp3)는 이름만 바꾼 원본이다.

## 플레이어 HUD

- 좌상단 플레이어 프로필은 [설월 기본 초상화](../../assets/characters/rabbit-samurai-portrait.png)를 사용한다. 모서리에 밀착한 ¼원 틀과 초상화 위치는 `src/style.css`의 `.identity-portrait`에 있다.
- 이전 HUD에 사용한 달의 인장 [초승달 장식](../../assets/ui/moon-jade-crest.webp)은 177×248 투명 WebP다. [제작 기록과 프롬프트](../../assets/ui/moon-jade-crest-notes.md)
