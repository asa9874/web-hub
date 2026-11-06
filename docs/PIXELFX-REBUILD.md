# PixelFX 전면 그래픽 교체 완료 기록

2026-11-02. 사용자 지시: 기존 그래픽을 폐기하고 [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx)의 Skill을 기반으로 다시 제작.

## 적용 범위

기존 일러스트 캐릭터·보스·달빛 정원 배경·magic atlas·P16 이미지/셰이더·기존 VFX 뷰·메뉴/HUD 테마를 활성 게임에서 제거했다. 새 픽셀 캐릭터, 배경, 탄환, 전체 패턴 위험 표시, 이펙트, 메뉴, HUD, 결과 화면과 연구소 미리보기18종으로 교체했다.

게임의 이동·2단 점프·대시·사격·패링·보스 AI·피해·충돌·페이즈·18종 패턴 규칙은 보존했다. `src/core`와 `src/library`의18파일이 작업 전 SHA256과 전부 동일하다.

폐기 대상은 `archive/graphics-v1`에 옮겨 빌드와 활성 테스트에서 제외했다. 과거 보고서와 캡처는 과거 기록으로 남는다. 실제 배포 `dist/assets`에는 새로운 `pixel/` 에셋 디렉터리만 들어간다. 기존 `UI,UX디자인/bullet-hell-boss`는 수정하지 않았다.

## 실제 사용한 Skill / 출처

- **[pixelfx SKILL.md](../.agents/skills/pixelfx/SKILL.md)**: 공식 skill-installer 스크립트에 저장소/`skills/pixelfx` 경로를 지정해 프로젝트 로컬에 설치하고 전체 지침을 읽었다. 이번 턴은 직접 적용했으며 다음 턴부터 자동 발견 가능하다.
- **phaser-2d-game**: 엔진/상태 경계, 시트 로딩, nearest filtering, 실제 이벤트와 연출 연결.
- **game-ui-frontend**: 픽셀 테마, 체력·위험 정보 우선순위, 중앙 시야 보호, 반응형 메뉴/HUD.
- **game-playtest**: 실제 Chromium 입력, 스크린샷, Canvas, 재시도/정리, 실시간 성능과 배포 검사.
- **skill-installer**: 설치 경로와 도구 사용. 이미지 생성 도구나 AI 일러스트 생성은 이번 제작에 사용하지 않았다.

PixelFX 원본을 `vendor/pixelfx`에 가져왔다. 원본 기준 commit은 `a84159688af3ca37a4be05a0d422b94451b2e24e`, package version은0.3.0이다. 자체 캐릭터 검수 wrapper `src/fx/game/astral-mage.js`를 추가했다. 캐릭터·배경의 실제 원본은 프로젝트 `assets/pixel-source`에 있다.

Skill 지침대로 먼저 `fire/torch`를 렌더링해 도구가 실행되는 것을 확인했다. `impacts/parry`, `impacts/hit-spark`, `arcane/spell-charge`, `holy/feather-burst` 등의 코드와 contact sheet, `docs/AUTHORING.md`의 두 버퍼·좌표·수명·seed·pose 원칙을 읽고 선택했다.

## 새 비주얼

형태/팔레트: 어두운 천문 신전과 낮은 대비의 원경, 청록·아이보리 플레이어, 보라·금색 보스, 청색 아군탄, 분홍 적탄, 금색 패링탄. 일러스트식 부드러운 확대 대신 nearest-neighbour 픽셀 가장자리를 사용한다.

| 자산 | 구현 |
|---|---|
| 미오 | 후드·은빛 앞머리·청록 망토·별 지팡이.64×64 셀24프레임 |
| 루네 | 왕관·보라 망토·마법 장식.80×80 셀24프레임 |
| 캐릭터 동작 | 대기, 달리기, 점프, 재점프, 낙하, 대시, 사격, 피격, 패배 / 보스 준비·방출·특수·페이즈·패배 |
| 환경 |640×360 PixelFX Painter로 제작한 신전·원경 건물·달·픽셀 석재 바닥. 기존 바닥 y638 유지 |
| 탄환 | 새24px 셀8종. 작은 실제 판정 중심은 유지하고 후광·꼬리는 장식으로 처리 |
| VFX | PixelFX 기반 시트12종. 패링, 명중, 피격, 착지, 일반/금색 응축, 페이즈, 소멸, 폭발, 금빛 bolt, 대시 slash, 배경 flame |
| 위험 표시 | PixelFX Painter의 color/light 버퍼로 그린 beam·circle·ring·rect·wave·platform·sigil. 원본 hazard 크기/시간을 읽음 |
| UI | 픽셀 테마 메뉴·HP·보스바·대시/패링 상태·일시정지·결과·F3 도구. 기존 조작과 필터/재현 기능 유지 |

소스 프레임24개를 공유 기준점으로 직접 그린다. 플레이어 발 origin `(32,59)`에 세계 위치 `(player.x,player.y+17)`을 연결하고, 보스 중심 origin `(40,40)`을 보스 실제 좌표에 연결했다. 보스 자세는 실제 준비/발사 이벤트와 연결한다. 라이브러리 기본 act의 별도 전투 타이밍을 게임 로직에 도입하지 않았다.

새 게임용 자산은 총52파일(그 중 PNG37개), 약1.64MiB다. 시트에는 실제 RGBA와 투명 여백이 있다. 유효 프레임 수·셀 크기·pivot·fps·원본 effect ID는 manifest에 보존한다.

## 렌더 → 관찰 → 수정

| 단계 | 실제 검수 / 변경 |
|---|---|
| 1차 | 후드 마법사·장갑 정찰자·스카프 주자의 세 방향을 같은 크기로 렌더링. 후드 마법사 선택. 캐릭터/보스24프레임과 배경, native VFX contact sheet 확인 |
| 2차 | 얼굴·의상 하이라이트를 정리하고 원경의 불필요한 디더 면 제거. 실제 메뉴/게임/HUD/패턴 연결. 첫 인게임 캡처에서 패링 여백과 큰 위험 영역의 거친 채움 발견 |
| 3차 | 패링 원본 height/pivot을 접촉점에 맞춰 다시 정렬. 위험 영역을 실제 반투명 면과 선명한 경계로 수정. 링 폭도 실제 hazard 폭에 맞춤. 보스가 상대를 향하도록 좌우 반전 및 실제 방출 자세 연결 |
| 최종 인게임 조정 | 새 캐릭터의 몸 뒤에 가려지는 패링을 캐릭터 앞 depth23, 위험 탄환 아래로 조정. 첫 contact frame을 잠깐 유지하되 기존65ms 전투 히트스톱과 판정은 변경하지 않음. 다시 캡처/재검증 |

각 단계 결과는 `artifacts/pixel-rebuild/round-1`, `round-2`, `round-3`에 있다. PixelFX native check11종이 모두 통과했고 경고0이다. 자체 캐릭터도 native `game/astral-mage` wrapper로 contact sheet 및 check를 실행했다. 회전/피격/연결은 게임에서도 별도로 확인했다.

## 코드와 재생성

```text
.agents/skills/pixelfx/          설치한 Skill
vendor/pixelfx/                 원본 라이브러리·도구·문서·LICENSE
assets/pixel-source/actors.mjs  새 캐릭터 원본
assets/pixel-source/arena.mjs   새 환경 원본
scripts/build-pixel-art.mjs     모든 새 에셋·미리보기·manifest 생성
public/assets/pixel/            게임용 PNG/JSON/라이선스
src/pixel/manifest.json         셀·프레임·fps·pivot 계약
src/pixel/effects.ts            이벤트 관찰 / 고정 Sprite 풀
src/pixel/danger.ts             실제 위험 표시 / PixelFX 두 버퍼
src/pixel/style.css             새 게임 UI 테마
archive/graphics-v1/            폐기된 원본/뷰/시각 테스트/구 파이프라인
```

프로젝트에서 `node scripts/build-pixel-art.mjs`로 재생성한다. Python, 이미지 API key, AI 이미지 생성, 별도 스프라이트 에디터는 필요하지 않다. VFX는 라이브러리 코드를 오프라인으로 구운 PNG 프레임을 재생한다. 위험 표시만640×360 고정 버퍼를 실시간으로 갱신한다.

PixelFX의 MIT LICENSE와 NOTICE를 `public/assets/pixel`에도 포함했다. Patch/Hugo Duprez와 관련 notices를 보존하며 별도 라이선스의 `gallery/fonts` Patch Pixel 폰트는 사용하지 않는다.

## 검증 결과

- **빌드 통과**: `npm run build`. 기존 Phaser vendor chunk 크기 경고는 남는다.
- **단위72개 통과**: 전투·이동·타이밍·패링·보스전·폴리시 상태·18종 라이브러리, 새 atlas/파일/pivot 계약, 시뮬레이션 해시 포함.432개 생존 사례도 포함한다.
- **브라우저24개 시나리오 검증**: 최초 전체 실행22개 통과 후, 옛 객체 구성/Canvas 명칭을 기대하던 진단 assertion2개를 새 렌더러 계약으로 갱신했다. 마지막 영향 범위13개를 재실행해13/13 통과했다. 무관한11개의 통과 결과(실시간 전체 수명·300발·보스전 포함)는 유지한다. 최초 실패 기록을 숨기지 않고 `browser-full-initial.json`과 `verification-summary.json`에 보존했다.
- **실제 입력**: 이동·방향 전환·2단 점프·공중 대시·사격·패링, 일시정지·재개·재시작·승패, 실제 키 홀드 사격으로 보스 격파 통과.
- **판정 유지**: 실제 특수탄 패링 성공, 일반탄 피격, 대시 회피, P16/P17 충돌 기반 반격 확인. 보스 HP/페이즈와 일반 입력 무적 OFF 클리어 기록 재생도 통과.
- **18종 전체 검사**: 개별 완료/정리, 생존 입력 기록, 연속/복합, 지형 복원, 180회 재시도 통과. warm-up 이후 강제 GC heap 증가는442,104bytes로 검사 한도12MiB 이내이고 DOM/리스너 수가 안정적이다.
- **접근성/대체 경로**: VFX OFF에도 위험·금색 탄·마지막180ms 십자 신호 유지. 모션 감소 시 optional ghost0과 카메라 제한 확인. Canvas atlas 및 위험 버퍼 정상, 화면 크기 변경 후 세계 좌표 동일.
- **이미지 오류 검출**: 새 parry PNG 로딩 실패를 명시적으로 표시한다. 정상 실행에서 폐기된 PNG/WebP URL 요청0, 페이지/리소스 오류0.
- **배포 통과**: 최종dist를 `/games/bullet-hell/`에서 로드하여 실제 사격·P15/P16·새 상대경로 시트·일시정지·재시작·메뉴 전환 검사. 기본 프로덕션 테스트 API는 비공개.

기존 일러스트 크기/전용 P16 셰이더/Bloom 등을 검사하던 테스트는 구 그래픽과 함께 보관했다. 새 그래픽의 파일 로딩·정합성·상태·가독성·정리 검사를 추가했다. 게임플레이 테스트를 삭제해 통과시킨 것이 아니다.

## 실제 성능

Windows / Chromium156.0.8078.4 / Intel Arc140V / ANGLE Direct3D11 /1440×1000 viewport. Medium80%, adaptive OFF.

| 측정 | 결과 |
|---|---|
| 적탄300발 실제 이동·충돌·렌더 | 평균60.00FPS |
| 최근600 프레임 평균 / p95 / p99 |16.6665 /17.3 /17.5ms |
| 최대 프레임 /33ms 초과 |17.7ms /0 |
| Scene CPU p95 |1.90ms |
| 18종+복합 데모 전체 실시간 재생19회 | 평균 FPS 범위60.03~60.10, 최대 p95 17.0ms,33ms 초과0 |

FPS 차이는 측정 변동을 포함하므로 기존 버전보다 더 빠르다는 뜻은 아니다. 이 환경에서60FPS 목표를 충족했다. VFX 이미지48개, ghost4개, charge4개, ambient2개와 탄 이미지1600개를 재사용한다. Scene 종료 시 PixelFX 위험 CanvasTexture를 제거하며, 정적 PNG texture는 정상적인 공유 캐시로 유지한다.

## 확인할 결과물

- [새 그래픽 검수판](../artifacts/pixel-rebuild/review.html)
- [메뉴](../artifacts/pixel-rebuild/round-3/01-menu.png), [일반 보스전](../artifacts/pixel-rebuild/round-3/03-battle.png), [P01 탄막](../artifacts/pixel-rebuild/round-3/P01.png)
- [P08](../artifacts/pixel-rebuild/round-3/P08.png), [P12](../artifacts/pixel-rebuild/round-3/P12.png), [패링 피크](../artifacts/pixel-rebuild/round-3/05-parry.png), [Canvas](../artifacts/pixel-rebuild/round-3/08-canvas.png)
- [실제 P16 전체 재생 영상](../artifacts/pixel-rebuild/pixelfx-p16.webm), [배포 실행](../artifacts/pixel-rebuild/production-nested.png)
- [검증 요약](../artifacts/pixel-rebuild/verification-summary.json), [판정 코드 해시](../artifacts/pixel-rebuild/gameplay-verified.json), [300발 측정](../artifacts/performance.json), [전체 패턴 측정](../artifacts/pattern-lab/performance.json)

## 남은 범위 / 제한

이번 요청은 그래픽 교체이며 사운드·음악·새 보스·새 전투 규칙은 추가하지 않았다. 사람의 장시간 조작감 평가, 모바일 실기기, 다른 GPU 매트릭스는 미실시다. 기존 연구소0.25배속에서 고정 스텝 사이 단발 키 입력이 소모될 수 있는 문제는 유지되어 있으며 자동 영상 입력은 실제 시뮬레이션의 시도 수 증가를 확인하며 전달한다. 영상은 인간 플레이 기록이 아니다.

이전 일러스트/P16 자체 점수·스크린샷은 현재 버전의 품질 평가로 재사용하지 않는다. 새 원본 코드와 생성/검수 절차를 후속 작업의 기준으로 보존했다.
