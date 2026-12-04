# 코드 구조와 변경 지점

## 실행 구조

`index.html` → `src/main.ts` → Phaser `TrainingScene`과 DOM `CharacterCodex`·`DialogueUI`를 생성한다. 이름은 TrainingScene이지만 마을·연무장도 처리한다. 기준 화면은 **640×360**, 픽셀 아트·최근접 표시, 화면에는 비율을 유지해 표시한다.

| 파일 | 책임 |
| --- | --- |
| `src/game/controller.ts` | 플레이어의 순수 상태·가감속·가변 점프·이단점프·8방향 돌진·공격/투척 전환 |
| `src/game/input.ts` | 키 입력, 한 번 누르기와 유지 구분, 입력 차단·해제 |
| `src/game/TrainingScene.ts` | 로딩, 고정 1/120초 시뮬레이션 연결, 보간·카메라·효과·HUD 갱신 |
| `src/game/assets.ts` | 설월 스트립·시간별 프레임과 여우 무녀 Idle·걷기·초상화·발 앵커 연결 |
| `src/game/combat.ts` | 3연격의 프레임 순서·타격 구간·연결 시점 |
| `src/game/movingMelee.ts` | 독립 보행 위상·걷기/달리기 전용 전신 공격 PNG의 프레임 선택 |
| `src/game/jumpMelee.ts` | 게임·설정집 공통 점프 상태 프레임·점프 전용 전신 공격 선택 |
| `src/game/movingThrow.ts` | 걷기/달리기/점프 전용 투척 전신 PNG의 상태·보행 위상 프레임 선택 |
| `src/game/throwing.ts` | 기본 표창 손끝 위치·타이밍·조준 방향 비행·2차원 스윕 충돌·사거리 |
| `src/game/shurikenImpactEffects.ts` | 지형 먼지·적 핏방울 PixelFX 시트의 피벗·프레임 재생 및 정리 |
| `src/game/movementEffects.ts` | 돌진 도트 파동·잔상·반동과 이단점프 발밑 파동의 시트 재생 |
| `src/game/swingArc.ts` | 1·2·3격의 서로 다른 원호형 베기 효과 |
| `src/game/damageNumbers.ts` | 명중 위치에서 튀어 오르는 피해 숫자와 3격 반짝임 |
| `src/game/playerHurt.ts` | 지상·공중 피격 포즈와 그림 이동·은백색 섬광 샘플링 |
| `src/game/groundDust.ts` | 달리기·점프·착지와 바닥 재질별 먼지 |
| `src/game/gameSfx.ts` | 효과음 로딩·재질별 발소리·재생 음량과 속도 |
| `src/game/villageMusic.ts` | 마을 MP3 스트리밍·첫 입력 재생·맵 전환 페이드와 재생 위치 유지 |
| `src/ui/pauseVolume.ts`, `src/main.ts` | 일시정지 소리 슬라이더·브라우저 저장·배경음과 Phaser 효과음 음량 연결 |
| `src/game/world.ts`, `maps.ts` | 충돌면·재질·시작점·맵 선택 |
| `src/game/mapTravel.ts` | 연결된 경계의 근접·바깥 방향 이동 판정 |
| `src/game/bossEncounter.ts`, `bossScenery.ts` | 여우 무녀 설정·대사·자율 보행 범위, 대화/접지 시작 조건, 체력바 충전·피해 잔상, 보스존 배경·포탈 |
| `src/game/kohakuMovement.ts`, `foxFirePattern.ts`, `kohakuSpirit.ts` | 코하쿠와 분신의 발판 이동, 본체와 고급식신의 독립된 시전 순서·투사체, 분신 팔레트와 일반 식신의 수명·공격. 장면은 고정 스텝에서 피격 범위·그림자와 소환을 연결 |
| `src/game/cameraFraming.ts` | 화면 배율과 월드 초점 전환, 가시 범위 계산, 화면 고정 레이어 |
| `src/game/plainScenery.ts` | 단차 없는 테스트 맵 배경 |
| `src/game/monsters.ts` | 몬스터 종류별 체력·접촉 피해·몸체·그림 설정 |
| `src/game/monsterAttack.ts`, `monsterAttackVisual.ts` | 몬스터의 공격 시간·방향·판정과 상태별 도트·바닥 예고 |
| `src/game/testZones.ts` | 테스트 존 스탠드·이름표·카메라에 맞춘 클릭 영역과 정리 |
| `src/game/questTestFloor.ts`, `questTestScenery.ts` | 테스트 맵 2층의 공유 보행면·위치 표식 데이터와 Phaser 표시 |
| `src/game/locationQuest.ts`, `src/main.ts` | 접지·위치 기반 퀘스트 순서 판정, 세션 진행 및 목표 HUD 연결 |
| `src/ui/playerHealthHUD.ts` | 플레이어 체력선·숫자와 피격 잔상·회복 빛 |
| `src/ui/bossHealth.css`, `src/main.ts` | 하단 보스 체력바·원형 프로필·이름 표시, 입장 대화 완료 연결 |
| `src/main.ts`, `src/ui/mapTransition.ts` | 맵 이동 시 장면 수명·입력 차단·암전·도착 지역명 |
| `src/game/scenery.ts` | 연무장 배경과 공통 텍스처 |
| `src/game/villageData.ts` | 가옥·노점·주민·광원 입력, 모모 범위와 대기 시간 |
| `src/game/villageAssets.ts` | 환경 이미지 주소·크기·발 위치 |
| `src/game/villageScenery.ts` | 마을 시각 요소, 주민 배치, 자율 행동 상태를 이미지에 반영 |
| `src/game/sacredSakura.ts` | 동쪽 광장 벚나무 한 그루·꽃 발광·분홍 광원·꽃잎 |
| `src/game/sakuraMotion.ts` | 바람/관성/회전이 다른 독립 꽃잎의 순수 상태 |
| `src/game/npcRoam.ts` | UI·Phaser와 독립된 모모 대기/걷기·목표·대화 정지 상태 |
| `src/game/npcAssets.ts` | 모모 대기·현재 걷기 v2의 공통 리소스 |
| `src/game/pixelLighting.ts` | 월드 조도 굽기, 발광, 인물 틴트·현재 프레임 바닥 그림자 |
| `src/game/lightField.ts`, `lightTest.ts`, `lightTestScenery.ts` | 테스트 맵의 국소 조도·석판 차폐, 월드 곱셈·발광 합성, 등과 비교 사물 |
| `src/game/waterReflections.ts` | 마을 수면에 현재 인물 프레임·경관·등롱의 상하 반전, 물결 띠 왜곡과 깊이 감쇠 |
| `src/game/lanternWorkshop.ts`, `villageData.ts` | 공방의 후경·플레이층·전경, 등롱과 회벽의 배치, 벽면 실루엣 투영 |
| `src/game/rainMotion.ts`, `villageRain.ts` | 계층별 빗줄기와 지붕·바닥 충돌 판정, 화면에 보이는 비와 물튀김 표시 |
| `src/game/controller.ts`, `wallPractice.ts` | `solid` 충돌면의 옆면·천장 판정, 벽 미끄러짐·벽 점프, 테스트 석판과 쌍벽 좌표 |
| `src/game/footProjection.ts` | 마을과 테스트 맵이 공유하는 현재 프레임 실루엣 캐시·바닥 투영 |
| `src/game/actorSurfaceLight.ts` | 현재 도트의 알파에 맞춘 월드 방향 반사광과 자체 음영 |
| `src/game/dialogue.ts` | 대사·화자·표정·타이핑·진행 상태 |
| `src/game/characterIdentity.ts` | 설월·모모 표시 이름 |
| `src/ui/characterRecords.ts` | 설정집 데이터와 현재 원화 목록 |
| `src/ui/characterCodex.ts`, `codex.css` | 설정집 UI·탭·확대·포커스·일시정지 연결 |
| `src/ui/animationPreview.ts` | 설월 동작 16항목 미리보기, 기본 1번과 이동/점프 표창 포함 |
| `src/ui/spritePreview.ts` | 모모 대기·걷기 미리보기 및 재생 조작 |
| `src/ui/dialogueUI.ts`, `dialogue.css` | 두 대화 방식·초상화·입력·화면 좌표 변환 |

## 유지할 게임 규칙

- 걷기 105px/초, 달리기 250px/초. 다른 값은 `MOVEMENT`를 확인한다.
- `A`·`D`는 기본 달리기이며 `Ctrl`을 누르면 걷는다. `W`·`Space` 유지 시간으로 점프 높이를 조절한다. 이단점프는 새로 누른 입력이 필요하다.
- 점프 JSON을 시간대로 끝까지 재생하지 않는다. 상승·정점·낙하·접지 상태로 프레임을 고른다. 땅에 닿기 전 착지 프레임을 재생하면 안 된다.
- 현재 베기 스트립은 4프레임이다. `combat.ts`가 이를 다른 순서와 시간으로 사용한다. 새 2프레임 공격 시안은 선택되지 않았다.
- 근접공격은 이동 속도를 줄이지 않는다. 공격 타이머와 보행 위상으로 전용 전신 PNG 32장 중 하나를 고른다. 런타임 신체 합성은 하지 않는다. 이동 중 근접 타격 정지를 생략한다. [이동 베기](../moving-melee.md)를 참고한다.
- 공중 공격은 `jumpSlash` 32장의 전신 그림 중 현재 점프 상태·공격 포즈를 선택한다. 공중 명중으로 중력을 멈추지 않고 착지 프레임은 접지 후에만 재생한다. [점프 베기](../jump-melee.md)를 참고한다.
- 표창 6프레임은 원본 타이밍의 3배속이다. 네 번째 프레임 시작인 80ms에 별도 투사체를 만들고 전체 모션은 175ms다. `THROW.playbackRate`를 게임·설정집이 함께 사용한다. 투사체 속도 1,300px/초·사거리 650px, 얇은 충돌체도 통과하지 않게 스윕 검사한다.
- `GameInput`은 좌클릭 베기, 우클릭의 첫 조준 좌표와 유지 중의 조준 좌표를 구분한다. 회복 시 컨트롤러는 예약된 새 클릭을 우선 사용하고, 예약이 없으면 누르는 동안 현재 조준점으로 투척을 이어간다. [현재 연속 투척](../throw-cycle.md)을 참고한다.
- `Shift`를 누르는 순간 `WASD` 방향을 저장한다. 컨트롤러는 대각선 길이를 정규화하고 중립 입력에는 캐릭터가 보는 방향을 적용한다. 돌진 방향을 고정한 채 1/120초마다 남은 이동 거리와 지형 접촉을 검사한다. 수직 이동과 착지는 일반 점프의 판정을 공유한다.
- 돌진 재사용 대기 0.6초는 컨트롤러가 돌진 시작부터 시뮬레이션 시간으로 계산한다. 벽에 일찍 닿아도 대기 시간은 유지하고, 대기 중 누른 `Shift`는 소비한다.
- 표창도 완전한 이동 제어를 유지한다. walkThrow·runThrow·jumpThrow는 기본 1번 기법을 이동 자세에 맞춘 전용 전신 48프레임이다. 보행·점프 상태를 이어받고 JSON releaseHands의 현재 손끝에서 발사한다. 이동/공중의 표창 명중은 타격 정지로 플레이어를 멈추지 않는다. [이동 투척](../moving-throw.md)을 참고한다.
- 기본 프레임 64×96, 발 앵커 (32,92). 설월 정지·이동·점프 베기는 96×96, 앵커 (48,92)다. 이동·점프 베기 시트는 8열×4행이므로 가로 한 줄로 읽지 않는다.
- 마을의 보행면은 y=304. 다리 그림의 아치가 실제 보행 높이를 바꾸지 않는다.

## 일시정지와 대화

| 상태 | 플레이어 | 모모 | 배경·광원 |
| --- | --- | --- | --- |
| 평상시 | 조작 가능 | 자율 대기/걷기 | 갱신 |
| 하단 대화 | 이동·전투·카메라 고정 | 이동 중단, 대기로 설월 바라봄 | 계속 갱신 |
| 짧은 대화 | 조작 가능 | 이동 중단, 대기로 설월 바라봄 | 계속 갱신 |
| 일시정지·설정집 | 멈춤 | 시간·프레임도 멈춤 | 멈춤 |

`DialogueUI.host.setActive`는 하단 대화의 플레이어 잠금, `setTalking`은 두 방식 공통 NPC 대화 상태다. 둘을 합치면 짧은 대화에서 플레이어까지 멈추는 회귀가 생긴다. 설정집은 닫을 때 열기 전의 일시정지 상태를 복원한다.

## 조명에서 주의할 점

정적 광원장은 월드 좌표에 한 번 굽는다. 카메라 이동마다 전체 광원장을 다시 계산하지 않는다. 그림자는 캐릭터의 현재 프레임 알파를 캐시하고, 발을 기준으로 바닥에 투영한다. 움직이는 모모의 위치·접지 그림자·차폐물 위치를 함께 갱신한다.

테스트 맵은 2px 월드 조도 텍스처를 바닥·사물·캐릭터가 그려진 뒤 곱하고, 공기 중 빛과 등 발광을 더한다. 피격 섬광·전투 표시·HUD는 이후에 그린다. 종이등 아래 차폐물의 윗면에서 퍼지는 반그림자는 물체 조도와 공기 중 발광에 서로 다른 강도로 적용한다. 지면에서는 차폐물 밑동을 기준으로 짧은 투영을 만들어 부드럽게 감쇠시킨다. 청옥등과 환경광은 독립적이다. 마을 건물 차폐 데이터는 기존 배치를 유지한다.

테스트 맵의 설월은 조도장에서 같은 광원과 강도를 샘플링해 자체 음영과 바닥 투영에 사용한다. 애니메이션의 현재 프레임 알파를 뒤집은 뒤 월드 방향의 명암을 입힌다. 프레임·반전·명암 표본이 바뀔 때만 작은 텍스처를 다시 그린다.

## 맵 이동

맵 이동은 `maps.ts`의 출구·포탈·도착점과 `mapTravel.ts`의 경계 판정을 따른다. 포탈은 접지 상태에서 `E`로 작동하며 경계 걷기 없이 공통 암전을 사용한다. 기존 장면은 **stop 후 remove**하여 조명 SHUTDOWN 정리를 실행한다. 새 장면을 등록한 뒤 CREATE를 기다린다. 장면 등록 전에는 주입된 `scene.events`를 사용하지 않는다. 정적 생성 텍스처는 재사용한다. 상세는 [맵 이동](../map-travel.md)에 있다.

## 카메라 연출

장면 이벤트에서 `setCameraShot({ zoom, focus: { x, y } }, seconds)`로 배율과 월드 중심을 함께 바꾼다. `focus`를 생략하면 플레이어 추적을 유지하며, `FOLLOW_SHOT`은 기본 추적과 1배율로 복귀한다. 전환은 장면 시간으로 진행하고, 진행 중 목표를 바꾸면 현재 구도에서 이어진다. `cameraView`로 마우스·월드 표식·가시 범위를 계산하고, 하늘·비네트처럼 화면에 붙는 레이어는 `keepInScreenSpace`에 등록한다.

`LOGICAL_VIEW`는 구도와 UI 좌표의 기준이다. 줌 전환과 1배 이외의 구도는 가로·세로 4배 캔버스에 원본 텍스처를 최근접으로 그린다. 줌을 움직일 때는 배율을 선형으로 보간하고, 월드 좌표 반올림을 풀고 최종 캔버스의 화면 표시에만 보간을 허용한다. 전환이 끝나면 최근접 표시로 돌아간다. 보스전 50% 구도에서는 원본 픽셀 하나가 렌더 픽셀 2×2를 차지하며, 1배 구도로 돌아오면 기준 캔버스 크기로 복귀한다.

## 개발용 관측값

개발 서버에서 `window.__seolwol.snapshot()`으로 플레이어·카메라·광원·주민 상태를, `window.__dialogue.snapshot()`으로 대화를 확인할 수 있다. `namedResidents[0].roam`에는 모모의 현재 행동·목표·범위·속도·대화 상태가 있다. 프로덕션 빌드에서 이 개발 훅이 존재한다고 가정하지 않는다.
