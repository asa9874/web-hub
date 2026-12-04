# P16 황금빛 심판 — VFX Remaster v1.0

2026-10-29. **P16 한 패턴의 응축 → 예고 → 발사 → 패링 → 반격 → 소멸만 개선했다.** 기존 전투 규칙과 나머지 17종의 디자인을 유지했다. 새 보스·스테이지·전투 시스템·음악은 추가하지 않았다.

## 실행과 결과물

프로젝트 루트에서 `npm run dev -- --open` 또는 `start-game.cmd`를 실행한다. **패턴 연구소 → P16 황금빛 심판**을 선택한다. 실전 HP로 확인하려면 실전 모드를 선택하고, 도구 F3에서 1 / 0.5 / 0.25배속을 전환한다. 금색 공격이 플레이어에게 닿기 직전에 X, 대시 회피는 Shift다.

- [동일 시점 전후 비교 및 영상](../artifacts/p16-remaster/review.html)
- [실제 1× → 0.5× → 0.25× 재생 영상, 51.44초](../artifacts/p16-remaster/p16-speed-review.webm)
- [패링 피크](../artifacts/p16-remaster/after/10-impact-peak.png), [300발 중첩](../artifacts/p16-remaster/after/16-dense-overlap.png), [배포 빌드 화면](../artifacts/p16-remaster/after/19-production-nested.png)
- [레퍼런스와 사전 스토리보드](P16-STORYBOARD.md)

## 기존 분석과 시각적 변경

기존 P16의 준비는 얇은 동심원/삼각형, 이동은 공용 다이아몬드와 직선, 충돌은 작은 공용 섬광이었다. 준비·이동·충돌의 형태 변화가 적고, 공용 링의 반복 때문에 고유한 공격으로 읽히는 힘이 약했다. `before/`에 실제 실행 화면 9장을 먼저 보존했다.

새 형태 언어는 **접힌 태양 깃날 / Solar Verdict**다. 아이보리 중심, amber 가장자리, 낮은 명도의 plum 틈을 사용한다.

| 구간 | 최종 표현 | 실제 전투와의 연결 |
|---|---|---|
| 응축 | 3개의 비대칭 곡선 깃날이 삼차 가속으로 접힘 | 실제 sigil의 위치·경고 시간 관찰. 무해한 장식은 캐릭터 뒤 |
| 마지막 신호 | 어두운 테두리를 둔 아이보리 십자와 작은 중심 인장 | 기존 경고 마지막 180ms만 사용. VFX OFF에서도 유지 |
| 발사 | 발사점에서 반대 방향으로 벌어지는 짧은 깃날 반동 | 실제 special 생성이 확인된 뒤 180ms 이내 소멸 |
| 비행 | 작은 금빛 창 코어, 뒤로 접힌 지느러미, 흐르는 리본 | 실제 탄 위치·방향과 최근 16개 위치 샘플 사용. 장식은 판정 없음 |
| 패링 | 전용 4프레임 깃날 파열, 열린 충격 cusp, 감속 파편 | 실제 parry 증가와 접촉 effect 기준. 기존 65ms 히트스톱 유지 |
| 반격 | 실제 counter 방향의 같은 형태 언어 | 기존 반격 생성·유도·65 피해 유지 |
| 반격 명중 | 접촉점의 더 작은 2차 파열 | 실제 명중과 피해 관찰. 명중하지 않으면 발생하지 않음 |
| 소멸 | 분리된 조각, 비선형 감속, 작은 잔광으로 종료 | 파열 최대 400ms, 파편 최대 430ms. 탄 제거 시 리본 즉시 회수 |

공용 P16 링·공용 고우선 충돌 파티클·중복 trail·전면 섬광은 전용 표현과 겹치지 않게 렌더 소비 단계에서 제외한다. 이 선택은 P16 단독 실행에만 적용된다. 기존 플레이어 점프·대시·피격 및 결과 연출은 유지한다. 새 카메라 변환·Bloom·화면 전체 왜곡·효과음은 추가하지 않았다.

## 실제 반복 개선

| 검수 | 발견한 문제 | 반영 |
|---|---|---|
| `iteration-1/01-condense.png` | 작은 윤곽 6개가 배경에 묻히고 중심 형태가 분산됨 | 3개의 더 큰 깃날로 정리, 금색 면과 중심 vein 대비 보강 |
| `iteration-1/10-impact-peak.png` | 파열이 플레이어 몸과 얼굴 위에 겹침 | 파열/파편 depth를 24→19로 이동, 플레이어 depth20 유지. 파열128px, 2차94px로 축소 |
| `iteration-1/04-flight.png` | 코어와 꼬리 사이가 떨어져 보이고 내부 흐름이 약함 | 코어 뒤 작은 깃날로 연결, 리본 내부 filament 대비 보강 |
| 최종 `after/` | 얼굴·발밑 중심이 유지되고 방향성 파열/반격이 구분됨 | 같은 9개 논리 시점을 다시 캡처하고 원래 전투 상태와 비교 통과 |

단순히 빌드 성공으로 채택하지 않았다. 첫 구현과 최종 선택본, 패링 실패·대시 회피·잔광 종료·중첩·Canvas·접근성 화면도 보존했다. 연속 영상에서 각 배속 구간을 Chromium으로 디코딩해 확인했다. 정지 캡처는 테스트 수동 스텝을 이용한 자료이며, 영상·FPS는 실제 Phaser/rAF 재생 자료다.

## Skill 설치와 실제 사용

공식 `skill-installer`의 GitHub 경로 설치 스크립트로 다음 두 Skill을 프로젝트 로컬 `.agents/skills/`에 설치했다. 기존 설치는 중복하지 않았다. 외부 SKILL.md와 사용 스크립트를 읽고 검토했다.

| Skill | 출처 / 이번 적용 |
|---|---|
| [game-art-2d](../.agents/skills/game-art-2d/SKILL.md) | [woliveiras/geremmyas](https://github.com/woliveiras/geremmyas/tree/main/content/skills/game-art-2d). 에셋 계약, 원본/실사용 분리, alpha·여백 QA, 인게임 크기 확인 |
| [juice-vfx](../.agents/skills/juice-vfx/SKILL.md) | [jammyfu/open-game-skills](https://github.com/jammyfu/open-game-skills/tree/main/skills/disciplines/juice-vfx). 실제 이벤트 관찰, 고정 풀, 탄 생존 집합과 reconciliation, 접근성, teardown |
| [phaser-vfx-artist](../.agents/skills/phaser-vfx-artist/SKILL.md) | 프로젝트 전용으로 작성하고 skill-creator validator 통과. 한 요소 범위·형태·계층·전후 검수 기준 보완 |
| imagegen | 내장 `image_gen`으로 실제 투명 RGBA 4프레임 원본 생성 |
| sprite-pipeline | 한 장의 시간 순서 스트립, 공통 스케일과 접촉 pivot 정렬, 셀별 개별 확대 금지 |
| phaser-2d-game | Phaser 3.90 설치 소스/타입에 맞춰 texture·Shader·mask·씬 소유권 통합 |
| game-playtest | 실제 Chromium 입력·장면·스크린샷·세 배속·성능·접근성 검수 |

`game-ui-frontend` 등 기존 Game Studio Skill의 설치 상태도 확인했다. 이번에는 HUD 디자인을 변경하지 않았다. 설치 도구와 skill-creator는 설치/워크플로 검증에 사용했으며 게임 실행 의존성이 아니다. 설치 Skill 해시는 `skills-installed.json`에 보존했다. 외부 Skill 전체의 선택 참고문서를 모두 실행한 것은 아니다.

## 신규 에셋과 구현 구조

| 파일 | 역할 |
|---|---|
| `assets/source/p16-remaster/impact-source-v1.png` | 실제 생성 원본1254×1254 RGBA, 약1.55MiB |
| `assets/source/p16-remaster/prompt.json` | 생성 도구·투명 설정·전체 프롬프트 |
| `assets/source/p16-remaster/impact-manifest.json` | 원본/프레임 크기·공통 스케일·접촉점·alpha bbox |
| `public/assets/fx/p16-impact-v1.png` | 실사용512×512, 256px 셀4개, 167,854bytes |
| `scripts/process-p16.py` | Pillow로 공유 스케일·투명 여백·접촉 pivot 정규화 재현 |
| `src/p16/model.ts` | 전투를 변경하지 않는 이벤트 관찰·고정 풀·소멸 시계 |
| `src/p16/view.ts` | 전용 텍스처·곡선 깃날·필수 코어/신호·품질별 출력 |
| `src/p16/shader.ts` | 작은 WebGL quad의 UV 노이즈·흐름·taper·erosion·색 램프 |
| `src/lab/{scene,view}.ts` | 로딩·관찰·렌더·정리 연결. 개발 전용 비교/부하 도구 |
| `src/{render,polish/view}.ts` | 기본값은 기존 동작인 P16 전용 렌더 선택 인자 |
| `tests/p16.test.ts`, `tests/browser/p16-*.spec.ts` | 관찰 순수성·전후·장면·접근성·실시간 검증 |

원본은 수정하지 않고 보존한다. 출력은 공통0.3444976 배율, origin `(0.34375,0.5)`를 쓴다. 프레임별 접촉 위치만 정렬하고 프레임을 개별 크기로 맞추지 않는다. 실제 출력은 alpha0~255, 투명 픽셀80.78%, 전체/셀 여백 및 잘림 QA 통과. 프롬프트의1024 요청과 실제1254 출력 차이도 manifest에 그대로 기록했다.

정규화는 `python scripts/process-p16.py`로 재현한다. Python/Pillow는 에셋 재처리에만 필요하고 게임 실행에는 필요하지 않다. 의도치 않은 matte를 줄이기 위해 alpha<3의 RGB를 지운다.

리본 셰이더는 최대4개의 작은 quad만 사용한다. 현재 P16에서 동시 활성은1개다. Canvas/Low/모션 감소에서는 간소화한 리본과 동일 필수 코어를 사용한다. 매 명중마다 Shader·Image·이벤트 리스너·타이머를 생성하지 않는다.

## 검증 결과

- **빌드 통과**: `npm run build`. Phaser vendor chunk가500kB 이상이라는 기존 크기 경고는 남는다.
- **단위73개 통과**: `npm test`. P16 신규4개, 기존 이동·패링·보스전·타이밍·폴리시·라이브러리 포함. 공정성 테스트는18종×4난이도×6출발 조건=432개 생존 사례를 재생한다.
- **브라우저26개 통과**: P16 capture/focused + laboratory + polish + art. 18종 실행/재시도·격리, 기존 캐릭터, 정상 패링/일반탄 피격·대시, 씬 전환, 접근성, 누락 에셋 검사 포함.
- **실시간2개 통과**: `p16-realtime.spec.ts`. 1/.5/.25배속 모두 패링2·반격 명중2·HP5·성공 종료. 별도4가지 성능 비교.
- **전투 보존**: `src/core`와 `src/library`의18파일 SHA256 전부 동일. 변경 전/후9개 named-event의 전체 world JSON과 최종 상태가 일치한다. VFX OFF/Low/Medium/High/legacy도 같은 입력이면 같은 최종 상태다.
- **P17 시각 보존**: 새 P16 렌더를 켠/끈 P17 정지 화면이 픽셀 단위로 동일하다. 다른17종의 일괄 리마스터는 하지 않았다.
- **실제 판정**: 패링 성공 HP5, 놓친 특수탄 HP4/패링0, 대시 회피 HP5/패링0. 준비 신호만으로 성공을 만들지 않는다.
- **접근성**: VFX OFF에도 경고1·실제 탄 코어1 유지, optional 파편/리본 출력0. 모션 감소 파편≤4·흐름 Shader0. Canvas fallback 정상. pause가 표현 시계를 동결하고 재개가 이어진다.
- **정리**:80회 P16 재시작/취소 후 활성0, 고정 풀/DisplayList·프로그램·버퍼·리스너 수 동일.4회 씬 종료/재진입 후 warm baseline인 children1906 / Shader4 / program35 / buffer14 / restore listener4 / texture5로 복귀. 새 풀 cap은 파열4 / 파편48 / 리본4 / Image4 / Graphics3이다.
- **배포 검사 통과**: 최종dist를 `/games/bullet-hell/`에서 실행. 기존 보스전 사격·일시정지·재시작, 연구소 P15/P16, 새 상대경로 PNG 로딩, 기본 프로덕션 테스트 API 비공개, 페이지/리소스 오류0 확인.

검증 자료: `gameplay-verified.json`, `before/trace.json`, `after/trace.json`, `cleanup-accessibility.json`, `scene-resources.json`, `speed-review.json`, `performance.json`, `video-verified.json`, `artifacts/production.json`.

## 실제 성능

Chromium156.0.8078.4, Windows, ANGLE/Direct3D11, **Intel Arc140V**,1440×1000 viewport. Medium80%, adaptive OFF, flash 감소 ON. 각 경우 P16 전체1회, 영상 녹화 없이 실제 rAF 간격 측정. CI 하한45FPS와 목표60FPS를 구분한다.

| 경우 | 평균 FPS | p95 프레임 | p99 프레임 | >33.34ms | 최대 탄 |
|---|---:|---:|---:|---:|---:|
| 기존 표현 / 기본 |60.07|16.9ms|17.0ms|0|1|
| 개선 표현 / 기본 |60.10|17.0ms|17.1ms|0|1|
| 기존 표현 / 일반탄300 추가 |60.08|17.0ms|17.1ms|0|301|
| 개선 표현 / 일반탄300 추가 |60.18|16.9ms|17.1ms|0|301|

부하용300발은 테스트 API로 주입한 느린 일반탄이며 P16 원래 패턴의 발사 수가 아니다. 실제 이동/렌더/충돌을 실행하고 두 특수탄의 패링·반격과 겹쳤다.0.1FPS 정도 차이는 측정 변동이므로 성능 향상으로 해석하지 않는다. 이 PC에서는 목표를 충족했고 다른 GPU·기기의 보장은 아니다. 영상 녹화 중 세 배속도 각각60.14/60.03/60.01FPS였다.

## 자체 품질 평가

상용 품질의 객관적 인증이 아닌 이번 작업의 자체 평가다. 전후 실제 자료와 가독성/판정 검증을 함께 판단했다.

| 항목 | /5 | 근거와 남은 여지 |
|---|---:|---|
| Shape Design |4|깃날 파열·작은 창·열린 잔광으로 구별됨. 코어 자체는 의도적으로 단순함 |
| Animation |4|가속 응축·발사 반동·비균일 flipbook·감속 파편.4프레임 사이의 미세한 형태 변화는 추가 정제 가능 |
| Impact |4|실제 접촉 파열과 기존 히트스톱의 연결. 전용 사운드 없음 |
| Layering |4|배경→깃날/리본→파열→플레이어→위험 코어. 보스 명중 때의 금빛 피드백은 짧게 겹침 |
| Color & Lighting |4|금/아이보리와 낮은 plum 틈. 큰 Bloom 없이 명도 차 확보. 축소 화면에서는 질감이 단순화됨 |
| Readability |5|플레이어 얼굴·작은 코어·십자 유지,300발 중첩·OFF·Canvas·좁은 화면 확인 |
| Integration |5|실제 생성/충돌/명중 기준, 원래 규칙 해시·전후 상태 일치, 취소/일시정지/씬 정리 통과 |
| Performance |5|해당 측정 환경에서300발 포함60FPS, 풀/자원 안정. 모바일·다른 GPU 검수는 미실시 |
| **합계** |**35/40**|Readability / Integration 모두3점 초과 |

## 남아 있는 문제와 한계

1. 기존 연구소의0.25배속 입력 샘플링은 고정 스텝이 없는 렌더 프레임에서 단발 edge를 소비할 수 있다. 첫 자동 재생에서 패링 누락을 확인했다. 이번 작업은 전투/입력 코드를 보존했으며 자동 검수는 `parryAttempts`가 실제 증가하기 전까지 키 전달을 재시도한다. 따라서 영상은 인간이 한 번씩 눌러 성공한 기록이 아니다. 별도 입력 버퍼 작업에서 다루는 편이 적절하다.
2. 전용 사운드·음악은 제작하지 않았다.4프레임 원본의 마지막 단계는 희미한 조각보다 다소 큰 깃날이어서 런타임 alpha/시간 분배로 잔광을 제한했다. 향후 더 섬세한 breakup 프레임은 제작 가능하다.
3. 성능은 한 데스크톱 GPU의 한 전체 실행씩이다. 모바일·브라우저별 GPU 매트릭스와 사람의 장시간 조작감 평가는 하지 않았다.
4. 최초 장시간 자동 검수 중 개발 파일 포맷 변경이 Vite reload를 유발해 해당 측정은 폐기했다. 최종 재생·성능은 파일을 수정하지 않은 별도 실행에서 통과했다. 내장 ffmpeg에 VP9 decoder가 없어 영상 확인은 Chromium HTMLVideoElement 디코딩/seek로 수행했다.

## 다음 개선 후보 — 구현하지 않음

현재18종 실제 화면과 registry를 확인해 아래3개만 추천한다. P16의 금빛 정체성을 모든 패턴에 복사하지 않고 각 요소의 다른 형태 언어를 먼저 정한다.

| 우선순위 / 대상 | 현재 문제 | 추천 방향 | 예상 효과 / 추천 이유 |
|---|---|---|---|
| **1 / P12 천상의 기둥 — 가장 추천** | [현재 화면](../artifacts/pattern-lab/P12.png)은 긴 사각형·수직선과 바닥 타원의 비중이 큼. 응축과 실제 기둥의 물성이 약함 | 바닥 봉인→축 방향으로 끌리는 띠→좁은 명확한 광주→분리되는 천 조각/광편. 실제 폭 경계는 고정하고 외곽 흐름만 변화 | 큰 공격의 준비/발동 차이가 뚜렷해짐. 화면을 많이 차지하는 패턴이라 단일 요소 개선의 체감 효과가 큼 |
| 2 / P14 공간 절단 | [현재 화면](../artifacts/pattern-lab/P14.png)은 두꺼운 직선 beam처럼 보여 순간 참격의 속도·절단 정체성이 약함 | 얇은 균열 응축→기존 판정 시각에 한 번의 날카로운 smear→엇갈린 틈과 짧은 침식. 흔들림/전면 flash는 절제 | 레이저와 참격을 형태·시간으로 구분. 예고와 대시 타이밍의 읽는 맛을 강화 |
| 3 / P06 유성우 | [현재 화면](../artifacts/pattern-lab/P06.png)은 공용 결정 탄과 원형 착지 파동이라 질량·낙하 속도 차가 약함 | 운석 머리 전용 texture·찢기는 꼬리·짧은 지면 파열. 실제 착지 시점/파동 판정은 유지 | 낙하→착지→양방향 파동의 인과가 선명해짐. 작은 유성과 큰 운석의 위험도를 외형으로 구분 |

후속 지시 전에는 위 후보를 수정하지 않는다. 이번에 정한 계약·Skill·스토리보드·원본/실사용 규칙·검수 절차만 다음 작업에 재사용한다.
