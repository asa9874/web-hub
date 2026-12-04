# 4개 게임 통합 — 2026-12-05

원본 저장소의 기본 브랜치를 squash 없는 Git subtree로 `legacy-games/<repo>`에 병합했다. 원본 SHA·작성자·부모 관계를 재작성하지 않는다. 별도 이력의 보존 기준은 `docs/history-baseline.json`, 검사 명령은 `npm run test:history`다. PR도 반드시 **merge commit** 방식으로 병합한다.

| 게임 / 원본 저장소 | 실행 페이지 (`/web-hub` 기준) | 원본 기준 SHA | 원본 커밋 수 |
| --- | --- | --- | ---: |
| 달그늘 / moon-ink | `/games/moon-ink/` | `2fbe11c859cc4466c7fc949e82b4a0079cb0915e` | 3 |
| 설월 / seolwol-game | `/games/seolwol-game/` | `18b82e92dff4f50fdbbc3bb5d08c4b866cd9262b` | 114 |
| MINT & MOON / bullet-hell-boss | `/games/bullet-hell-boss/` | `516127340a2daf47c9d7720bb06b1dec120a3c77` | 1 |
| NULL VECTOR / null-vector | `/games/null-vector/` | `b95259e5820cfc97bd4cb3b024e22e2c311df0d5` | 1 |

설월의 `codex/features` (`d1f2f4138ea5299e4be199c6b3e3f76ec523a1f0`)도 기본 브랜치의 선조이며 함께 보존된다. 조사 시 4개 저장소에 다른 브랜치·태그는 없었다. 커밋 수는 각 원본의 도달 가능한 커밋 수이며 합계119개다. 이슈·PR 대화·Actions 실행 기록은 Git 이력에 포함되지 않는다.

## 연결 방식

- 프로젝트 레지스트리에 게임4개를 등록하여 허브 카드/검색/카테고리·개별 HTML·고유 OG PNG를 제공한다. 허브 총42개, 게임23개다.
- Phaser는 기존 허브의3.88.2/4.1.0을 유지하고, 원본에 맞는3.90.0(`phaser390`)과4.2.1(`phaser421`)을 별칭으로 추가했다. 게임 코드의 `phaser` import는 통합 Vite/타입 검사에서 해당 버전으로 해석한다.
- 기존 빌드가 원본 package/Vite 설정을 직접 실행하지 않고 통합 staging에서 묶는 구조를 재사용했다. 원본 package-lock/Vite 설정/테스트/문서·에셋·녹화·PixelFX 소스는 보존했다.
- `htmlEntries`로 배포할 실제 진입점만 지정한다. Moon Ink의 climb/soundboard/sword-saint 보조 화면은 포함하고 설월 원화 미리보기·PixelFX vendor 갤러리는 배포하지 않는다. 별도 라이선스의 Patch Pixel 폰트는 배포하지 않는다. PixelFX LICENSE/NOTICE는 실제 배포의 `games/bullet-hell-boss/licenses/`에도 포함한다.
- 타입 검사에서 드러난 Moon Ink `climb.ts`의 `HTMLElement.hidden` 반환 타입만 명시적 Boolean으로 정리했다. 게임 규칙/캐릭터/공격 패턴은 변경하지 않았다.
- 게임별 저장 키가 이미 구분되어 있어 로컬 저장 이름은 바꾸지 않았다.
- `node scripts/build-projects.mjs <id> ...`는 실패한 게임만 다시 빌드한다. 인자 없는 기존 전체 빌드 동작은 유지한다. `npm run build`가 최종 진입점이다.

## 실행한 검사

- 원본119커밋과 기존 모든 history-baseline SHA의 도달 가능성 통과.
- 루트 타입/Vite 및 기존 정적 프로젝트 빌드 후, 발견한 타입 오류 수정과 신규4게임 타입/서브경로 빌드 통과. HTML/OG/원본 public 에셋/로컬 참조224개 검사 통과. 기존 대형 청크/CSS 문법 경고는 남는다.
- 설월 기존58개, MINT & MOON 기존91개 단위 테스트 통과. 새 `npm run test:integrated-games`는 원본의 전체 테스트 목록을 실행하며 기존 CI에도 추가했다.
- 실제 Chrome에서 허브 카드로 Moon Ink 이동/보스 선택·시작, 설월 마을·이동 입력/일시정지·재개, MINT & MOON 메뉴→실제 전투 HUD/PixelFX 장면, NULL VECTOR 패턴 선택/키보드 이동(480→589) 확인. 각 게임 대표 화면에서 브라우저 오류 없음. PC 게임의 데스크톱 대표 흐름 검사이며 전체 보스/모든 패턴/모바일 완주 검증은 아니다.
- 원본 로그·화면·이력 검사: `test-results/integration/`. 장시간 정체한 원본 텍스트 검사 대신 일괄 Git 객체 조회로 이력의 텍스트1,662개를 확인했다. 알려진 자격증명 패턴은 검출되지 않았으나 완전한 보안 감사를 의미하지 않는다.
- 원격 CI는 기존 `ubuntu-latest`가26.04로 바뀌어 Playwright1.56.1 브라우저 설치 단계에서 실패했다. 해당 실행의 빌드/이력/신규149단위 테스트는 통과했다. 테스트·검증 목록을 줄이지 않고 Playwright가 지원하는 `ubuntu-24.04`로 실행 환경을 고정했다.
- 추가한 `@playwright/test`1.56.1 CLI가 기존 허브의 실제 잠금 버전인 Playwright1.64.0 대신 선택되는 충돌도 발견했다. 허브의 기존 해석 버전1.64.0에 두 개발 도구를 함께 고정해 브라우저 설치와 실행을 일치시켰다. 원본4게임의 package.json/lock과 Phaser 버전은 변경하지 않았다.

## 보존과 게시

기존 작업 폴더에 남아 있던 아카데미 미커밋 변경과 `ref.png`는 별도 작업 공간에서 그대로 보존했다. 원본 저장소 정리는 web-hub 원격 main의 이력 보존 및 실제 게시 검증 후에만 수행한다. 이슈/PR/릴리스 등 Git 외부 기록의 이동은 이번 통합 범위에 포함하지 않는다.
