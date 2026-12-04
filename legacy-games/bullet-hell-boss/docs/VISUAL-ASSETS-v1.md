# Visual Asset Production v1.0 완료 보고

2026-10-29 · MINT & MOON / 달빛 정원의 보스전

기존 전투를 유지한 채 실제 생성 캐릭터와 애니메이션을 적용했습니다. 단위 테스트 29개, 브라우저 테스트 15개와 프로덕션 하위 경로 검사를 통과했습니다. 대표 화면은 [실제 인게임](../artifacts/gameplay.png), [고밀도 탄막](../artifacts/benchmark-300.png)입니다.

## 1. 제작 이미지 목록

내장 image_gen 도구로 **6번 실제 생성**했습니다. 출력 PNG를 기본 생성 폴더에서 프로젝트로 복사해 보존했습니다. 생성 실패를 도형으로 대체한 항목은 없습니다.

| 생성 원본 | 내용 |
|---|---|
| [player-reference.png](../assets/source/player-reference.png) | 플레이어 기준 이미지 |
| [boss-reference.png](../assets/source/boss-reference.png) | 동일 화풍의 보스 기준 이미지 |
| [player-atlas-raw.png](../assets/source/player-atlas-raw.png) | 플레이어 4열×6행, 24포즈 일괄 생성 |
| [boss-atlas-raw.png](../assets/source/boss-atlas-raw.png) | 보스 4열×6행, 24포즈 일괄 생성 |
| [fx-atlas-raw.png](../assets/source/fx-atlas-raw.png) | 탄환·별빛 타격·달 마법 인장 8종 |
| [arena-raw.png](../assets/source/arena-raw.png) | 달빛 천문대와 정원 배경 |

최종 프롬프트·참조 이미지 역할·제약은 [prompts.json](../assets/source/prompts.json)에 모두 기록했습니다. 원본은 약 11.9MB이며 배포 경로 밖에 있습니다.

| 실제 배포 이미지 | 크기 | 용량 |
|---|---|---:|
| public/assets/characters/player.png | 512×768, 128px 셀 24개 | 88,852B |
| public/assets/boss/boss.png | 768×1152, 192px 셀 24개 | 249,755B |
| public/assets/fx/magic.png | 256×128, 64px 셀 8개 | 11,923B |
| public/assets/environment/moon-garden.webp | 1600×900 | 125,952B |
| characters/frames/00.png, 16.png, 23.png | HUD·결과 화면 재사용 | 합계 45,224B |

**런타임 이미지 7개 합계 521,706B, 약 522KB.** 불필요한 개별 프레임은 public에서 제외했고 정규화 결과 48장은 `assets/processed/`에 보존했습니다. [파일별 SHA-256·알파·정렬 검사](../artifacts/visual-v1/asset-validation.json)

## 2. 플레이어와 보스 디자인

**별 마법사 미오**: 아이보리 단발과 민트색 끝머리, 고양이 귀 형태의 베레모, 산호색 별 장식, 민트 안감의 네이비 케이프, 별 지팡이. 밝은 민트·아이보리와 진한 외곽선으로 작은 표시 크기에서도 머리와 방향을 읽게 했습니다.

**달빛 마녀 루네**: 라벤더색 양갈래, 네이비 마녀 모자와 금색 초승달, 아이보리·라벤더 드레스, 달 지팡이와 긴 리본. 플레이어보다 큰 실루엣이며 2페이즈에서 마법 인장과 오라가 강화됩니다.

둘 다 동일한 굵은 자주색 계열 선, 파스텔 배색, 평면 셀 셰이딩의 오리지널 2D SD 캐릭터입니다. 기존 게임 캐릭터나 에셋을 복제하지 않았습니다. 실제 표시 프레임 박스는 플레이어 80×80, 보스 144×144 게임 좌표입니다. 투명 여백 때문에 실제 색이 있는 실루엣은 이보다 작습니다.

## 3. 애니메이션과 정렬

기준 이미지를 먼저 생성하고 인게임 크기 보드로 검토했습니다. 같은 기준을 참조해 캐릭터별 전체 24프레임을 한 번에 생성했습니다. 개별 프레임마다 새 캐릭터를 생성하지 않았습니다.

| 플레이어 상태 | 프레임 ID | 재생 |
|---|---|---|
| Idle | 0–3 | 자연스러운 눈깜박임 간격을 위해 열린 눈 프레임을 길게 유지 |
| Run | 4–7 | 12FPS 반복, 실제 이동 방향에 맞춰 좌우 반전 |
| Jump / Double Jump | 8–9 / 10–11 | 8 / 10FPS, 실제 점프 횟수와 상승 상태 연동 |
| Fall / Dash | 12–13 / 14–15 | 6 / 12FPS, 낙하·대시 전용 자세 |
| Shoot | 16–19 | 12FPS 반복, 정지 사격 자세 |
| Hurt / Defeat | 20–21 / 22–23 | 짧은 피격과 주저앉는 패배 동작 |

이동·공중 사격은 이동/점프 동작을 우선하고 별빛 발광을 함께 표시합니다. 사격 때문에 달리기나 공중 자세가 끊기지 않습니다.

| 보스 상태 | 프레임 ID | 연결 |
|---|---|---|
| Idle / Hover | 0–3 / 4–7 | 대기·이동 |
| Attack Prepare / Release | 8–9 / 10–11 | Telegraph와 실제 volley 시점 |
| Special Prepare / Parry Release | 12–13 / 14–15 | 지팡이를 위로 올리는 특수 예고 / 금색 탄 발사 |
| Hurt / Phase Transition | 16–17 / 18–19 | 피격 피드백 / 기존 PhaseTransition |
| Defeat | 20–23 | 균형을 잃고 내려앉는 종료 동작 |

정렬은 캐릭터별 전체 상태에 **공통 스케일 하나**를 사용합니다. 플레이어 스케일 0.40143, 보스 0.60432. 정규화된 발밑 기준은 각각 (64,120), (96,180)이며 프레임 바깥 여백을 확보했습니다. 프레임별로 따로 확대해 앉은 자세를 키우는 처리를 하지 않았습니다. 셀별 잘림·빈 프레임·알파를 확인하고 공통 팔레트로 압축했습니다.

검토 자료: [플레이어 24프레임](../artifacts/visual-v1/player-contact.png), [보스 24프레임](../artifacts/visual-v1/boss-contact.png), [실제 표시 크기 보드](../artifacts/visual-v1/in-game-size-board.png). 생성된 자세 사이의 작은 디테일 차이는 남아 있으므로 수작업 원화 수준의 완전한 프레임 일치를 보장한다고 보고하지 않습니다.

## 4. Skill과 생성 도구

| Skill | 실제 사용 |
|---|---|
| imagegen | 기준 이미지·24프레임 시트·배경·마법 이미지 생성 |
| sprite-pipeline | 이번 작업에서 공식 저장소로부터 설치. 기준 프레임·참조 캔버스·묶음 생성·공통 스케일·기준점·프리뷰 절차 적용 |
| phaser-2d-game | 상대 경로 로딩, 얇은 Scene, 스프라이트와 상태·뷰 연결 |
| game-ui-frontend | 판타지 DOM HUD, 플레이 공간 보호, 모달과 F3 유지 |
| game-playtest | 실제 키 입력, 상태별 화면, 이미지 누락, 좌표, 전체 전투, 성능 검증 |

이미지 생성은 **내장 image_gen 도구**를 사용했습니다. CLI/API 우회나 별도 모델 사용은 하지 않았습니다. sprite-pipeline 설치에는 skill-installer를 사용했습니다. 공식 출처는 [openai/plugins](https://github.com/openai/plugins/tree/main/plugins/game-studio)입니다.

원본 보존 → 공식 build_sprite_edit_canvas → 전체 시트 생성 → 연결 성분으로 프레임·액세서리 분리 → 공통 스케일/Lanczos 축소 → 공식 normalize_sprite_strip 교차 검사 → 공식 render_sprite_preview_sheet → 공통 256색 아틀라스 순서로 처리했습니다. 공식 스크립트는 `scripts/vendor/game-studio/`에 출처와 함께 그대로 보존했습니다. 최종 프레임·시트·JSON은 `python scripts/process_assets.py`로 재현할 수 있습니다. 게임 실행에는 Python이 필요하지 않습니다.

## 5. 게임 통합

- `src/assets.ts`: 안정적인 에셋 키, 상대 경로, 스프라이트시트와 18종 애니메이션 정의.
- `src/visual-state.ts`: 기존 전투 상태를 읽어 애니메이션을 고르는 순수 어댑터.
- `src/render.ts`: 플레이어·보스 도형을 실제 스프라이트로 교체. 1600개 탄환 이미지, 72개 마법 이미지, 16개 잔상 이미지를 풀로 재사용.
- 아군 별탄은 청록색, 부채꼴은 분홍 원형과 결정, 조준탄은 붉은 긴 탄, 나선은 나선 마력탄, 특수탄은 금색 다이아몬드와 링입니다. 장식 링보다 실제 금색 코어가 충돌 범위를 읽는 기준입니다.
- 대시 잔상·착지 먼지·재점프 인장·사격 발광·타격 별·피격 틴트·패링 충격파·반격 궤적·페이즈 인장·격파 파편을 적용했습니다. 광량과 크기를 제한하고 적탄을 아군탄·장식보다 앞에 그립니다.
- 달빛 정원은 생성 배경 이미지와 저대비 색조, 별도의 평평한 바닥 타일 계층으로 구성됩니다. 지형 판정은 계속 y=638입니다. 이번에는 독립된 원경/중경 이미지나 추가 패럴랙스를 만들지 않았습니다. 배경은 manifest 키로 교체할 수 있습니다.
- 새 HUD에는 미오 이미지, 하트 HP, 루네 이름과 달 모양 HP바, 대시/패링 상태, 특수탄 알림이 있습니다. 일시정지·결과 화면도 동일 배색으로 맞췄고 F3 기능을 유지했습니다.
- 모든 필수 텍스처를 preload에서 검사합니다. 누락 시 대상 이름을 표시하고 게임 시작을 막습니다. 조용히 도형 캐릭터로 대체하지 않습니다.

**게임플레이 보존:** `src/core/*.ts` 9개 파일은 작업 시작 전과 SHA-256이 모두 동일합니다. 체력·이동·점프·대시·사격·탄막·패링·충돌·시드 로직을 변경하지 않았습니다. [검증 기록](../artifacts/visual-v1/core-integrity.json)

## 6. 실제 게임 화면

| 상황 | 실제 브라우저 증거 |
|---|---|
| 일반 전투 | [인게임](../artifacts/gameplay.png) |
| Idle / 이동 | [대기](../artifacts/visual-v1/idle.png), [달리기](../artifacts/visual-v1/run.png) |
| 점프 / 2단 점프 / 대시 | [점프](../artifacts/visual-v1/jump.png), [2단](../artifacts/visual-v1/double-jump.png), [대시](../artifacts/visual-v1/dash.png) |
| 반유도 사격 | [사격 자세](../artifacts/visual-v1/shoot.png) |
| 일반 공격 / 장판 | [부채 발사](../artifacts/visual-v1/fan-release.png), [장판](../artifacts/visual-v1/ground-active.png) |
| 고밀도 탄막 | [300발](../artifacts/benchmark-300.png), [나선](../artifacts/visual-v1/spiral-density.png) |
| 패링 예고 / 성공 | [특수 준비](../artifacts/visual-v1/parry-prepare.png), [패링 성공](../artifacts/visual-v1/parry-success.png) |
| 피격 / 페이즈 | [피격](../artifacts/visual-v1/hurt.png), [페이즈](../artifacts/visual-v1/phase.png) |
| 보스 격파 / 게임 오버 | [승리](../artifacts/visual-v1/victory.png), [패배](../artifacts/visual-v1/defeat.png) |
| 정렬 / 로딩 실패 | [960 화면](../artifacts/visual-v1/resize-960.png), [작은 화면](../artifacts/visual-v1/resize-390.png), [누락 오류](../artifacts/visual-v1/asset-load-error.png) |

키 입력과 테스트 인터페이스를 조합해 실제 Phaser 렌더링을 캡처했습니다. 이 표의 이미지를 이미지 생성 도구로 만든 가상 게임 화면으로 대체하지 않았습니다.

## 7. 테스트 결과

**Vitest 29/29 통과, Playwright 15/15 통과, TypeScript/Vite 빌드 성공, 프로덕션 하위 경로 검사 통과.** [브라우저 전체 결과 JSON](../artifacts/visual-v1/browser-results.json)

확인한 내용:

- 실제 A/D·Space·Shift·Z·X 입력과 좌우 반전, 2단 점프 제한, 대시와 피격 무적.
- 플레이어 9종, 보스 9종 애니메이션 선택과 실제 프레임 진행. 일시정지 중 프레임 정지.
- 일반 공격과 특수 공격 준비의 별도 자세, 실제 발사 시점의 release 상태.
- 5패턴, 패링 성공·실패·일반탄 처리, 반격 피해, 페이즈, 승패·재시작, F3 반복 테스트.
- 390×844, 960×720, 1440×1000, 1600×900 화면에서 FIT 좌표와 HUD. 스프라이트 x와 보스 중심은 게임 상태와 일치하고 플레이어 발밑은 p.y+17을 유지.
- 이미지 정상 로딩과 고의 이미지 차단 시 명시적 오류 화면. PNG 투명 모서리·빈 프레임·셀 여백 검사.
- 무적 OFF 일반 입력을 재생해 **54.783초, HP 5, 패링 없이 동일하게 승리**. 자동 재생이며 인간 클리어라고 보고하지 않습니다.
- 실제 Z 홀드를 유지한 실시간 전투도 무적 디버그에서 보스 격파를 확인했습니다.
- 빌드된 dist를 `/games/bullet-hell/`에서 실행하고 이미지·사격·일시정지·R 재시작을 검사했습니다. 페이지·리소스 오류 0. 기본 프로덕션 URL에는 테스트 API가 없습니다.

프로덕션 증거: [production.json](../artifacts/production.json). 정규화 보드와 일반/고밀도/특수 공격/피격/페이즈/결과 이미지를 직접 열어 실루엣, 탄환 우선순위, 발 위치, 프레임 여백, 패널 가림을 검수했습니다.

## 8. 성능과 남은 문제

환경: Chromium 156.0.8078.4 / Intel Arc 140V / ANGLE D3D11, 뷰포트 1440×1000, 게임 좌표 1280×720. F3를 표시하고 화면 안에서 이동하는 적탄 300발을 약 11초 유지했습니다. 마지막 실제 프레임 간격 600개를 집계했습니다.

| 항목 | 기존 도형 기준 | 비주얼 적용 후 |
|---|---:|---:|
| 평균 FPS | 59.12 | **60.00** |
| 평균 프레임 시간 | 16.915ms | **16.666ms** |
| 프레임 시간 p95 | 20.600ms | **17.100ms** |
| Scene 내부 CPU p95 | 0.900ms | **1.000ms** |
| 풀 초과 | 0 | **0** |

[기준 측정](../artifacts/visual-v1/baseline-performance.json), [새 측정](../artifacts/visual-v1/performance.json). 같은 장치의 서로 다른 시점 측정이므로 확정적인 성능 향상을 주장하지 않습니다. 이번 조건에서 뚜렷한 성능 저하는 관찰하지 않았고 60FPS 목표에 도달했습니다. Scene CPU 수치는 시뮬레이션·뷰 명령·HUD 갱신을 측정하며 GPU 완료 시간 전체는 아닙니다.

남은 제한과 다음 개선:

- 캐릭터는 2~4개 고유 포즈의 짧은 애니메이션입니다. 모든 요청 상태는 구현했지만, 긴 손그림 애니메이션이나 완전한 의상 디테일 일치 수준은 아닙니다. 차후 원화 정리와 중간 프레임 보강 여지가 있습니다.
- 정지 사격은 전용 포즈, 달리기/공중 사격은 이동 자세와 발광을 조합합니다. 별도의 모든 이동×사격 조합 시트는 만들지 않았습니다.
- 배경은 한 장의 생성 원경·중경 합성 플레이트와 별도 바닥입니다. 독립된 다중 배경 이미지 및 이동 패럴랙스는 이번에 추가하지 않았습니다.
- 터치 조작은 기존과 동일하게 지원하지 않습니다. 작은 화면 좌표는 유지되지만 데스크톱 키보드 플레이가 대상입니다.
- 성능 결과는 한 Chromium/GPU 조건입니다. 다른 브라우저와 저사양 장치의 추가 검증이 필요합니다.
- Phaser 엔진 청크의 약 1.48MB 크기 안내는 남습니다. 빌드는 성공했고 런타임 이미지 용량은 별도로 약 522KB입니다.
- 조작감·탄막 난이도·패링 만족도에 대한 사용자 직접 플레이 평가는 별도로 필요합니다.

실행은 프로젝트 폴더의 `start-game.cmd` 또는 `npm run dev -- --open`입니다. 검증용 서버는 테스트 도구가 종료 시 정리합니다.
