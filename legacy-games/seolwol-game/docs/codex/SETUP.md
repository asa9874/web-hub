# 다른 PC에서 설치·실행·검증

## GitHub에서 가져오기

비공개 저장소: [asa9874/seolwol-game](https://github.com/asa9874/seolwol-game), 기본 브랜치 `main`. 해당 비공개 저장소에 접근할 수 있는 GitHub 계정으로 인증한 뒤 실행한다. 이전 PC의 로그인 정보는 저장소에 포함하지 않는다.

```sh
gh repo clone asa9874/seolwol-game
cd seolwol-game
npm ci
python tools/check_handoff.py
npm test
npm run build
npm run dev
```

GitHub CLI가 없다면 Git으로 `git clone https://github.com/asa9874/seolwol-game.git`을 사용할 수 있다. 인증은 새 PC의 GitHub 로그인·자격 증명 설정을 이용한다.

## 옮길 파일

작업 폴더는 어떤 드라이브·이름이어도 된다. 문서의 명령은 **프로젝트 루트에서 실행**한다.

| 구분 | 파일·폴더 |
| --- | --- |
| 필수 | `AGENTS.md`, `.agents/skills`, `docs`, `tools`, `assets`, `src`, `tests` |
| 필수 | `index.html`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore` |
| 결과 비교용 | `recordings`의 MP4·비교 이미지 |
| 재생성 가능 | `node_modules`, `dist`, `test-results` |
| 선택적 과거 이력 | `.tmp` — 기존 생성 원본·일회성 스크립트, 이전 PC 절대 경로 포함 |

숨김 폴더를 빼고 복사하면 `.agents/skills`가 빠질 수 있다. `.tmp`는 기본 Git 제외 대상이므로 이 안의 파일을 정식 기능의 필수 의존성으로 추가하지 않는다. `tools/sprite_pipeline.py`와 `tests/momo-roam-smoke.mjs`는 `.tmp` 없이 실행할 수 있게 만들었다.

## 실행 환경

기준 PC에서 확인한 환경: Windows PowerShell, Node **22.18.0**, npm **11.8.0**, Python **3.13.6**, 로컬 Google Chrome. 다른 OS는 별도 검증하지 않았다.

| 의존성 | 고정 버전 |
| --- | --- |
| Phaser | 3.90.0 |
| Vite | 8.3.6 |
| TypeScript | 7.0.2 |
| Playwright test | 1.64.1 |

`package-lock.json`을 유지하고 새 PC에서는 다음을 실행한다. 이식 작업만으로 버전을 업그레이드하지 않는다.

```sh
npm ci
npm test
npm run build
npm run dev
```

Windows PowerShell 실행 정책 때문에 `npm`이 차단되면 같은 명령의 `npm.cmd`를 사용한다. 개발 주소는 `http://127.0.0.1:5173`, 서버 포트는 고정이라 사용 중이면 먼저 충돌을 해결한다.

- 기본: `/?map=village`
- 비 오는 달맞이 마을: `/?map=village&weather=rain`
- 전투 연무장: `/?map=training`
- 테스트 맵 `/?map=plain`은 마을 왼쪽 끝과 연결된다. **체력 테스트** 존의 스탠드로 체력을 10씩 변경하고 위층에서 위치 트리거 퀘스트를 시험할 수 있다.
- 하단 대화부터 확인: `/?map=village&dialogue=bottom`
- 짧은 대화부터 확인: `/?map=village&dialogue=floating`

브라우저 대화 방식은 `localStorage`에도 저장된다. 재현 테스트에는 URL로 초기 방식을 지정하거나 새 브라우저 컨텍스트를 쓴다.

## 입력

`A`·`D`로 좌우 달리기, `Ctrl`을 누른 채 이동하면 걷기, `W`·`Space`로 가변 점프와 이단점프. `Shift`는 `WASD` 방향 돌진, 마우스 좌클릭은 베기와 3연격, 우클릭은 조준점 방향 표창, `E`는 대화·포탈, `Esc`는 닫기·일시정지, `R`은 시작 위치로 복귀한다. 마을 대화 중 `1`·`2`로 대화 방식을 전환한다.

발판 위에서 `S` 또는 `↓`를 누르면 한 층 아래로 내려간다.

## 검증 명령과 전용 포트

브라우저 테스트는 자체 Vite 서버를 열고 종료한다. `npm run dev`를 먼저 켤 필요 없다. 테스트는 현재 **`channel: 'chrome'`**으로 로컬 Google Chrome을 사용한다. Playwright 패키지 또는 Chromium만 설치했다고 Google Chrome 채널까지 설치된 것은 아니다.

| 명령 | 포트 | 확인 내용 |
| --- | --- | --- |
| `npm test` | 없음 | 순수 상태 37개: 플레이어·투척 연속 입력/이동/점프·이동/점프 베기·자율 행동·맵 이동·꽃잎 |
| `npm run build` | 없음 | 타입·프로덕션 빌드 |
| `npm run test:browser` | 5174 | 연무장 이동·가변 점프·공격·기본 입력 |
| `npm run test:codex` | 5176 | 설월 설정집·원화·동작·포커스·모바일 |
| `npm run test:throw` | 5177 | 우클릭 투척·별도 표창, Shift 지상·공중 돌진 |
| `npm run test:village` | 5179 | 마을·두 다리·맵 전환·모바일 |
| `npm run test:lighting` | 5181 | 조명 켜기/끄기·그림자 방향·점프 접지 |
| `npm run test:water` | 5202 | 물 반사 전후 픽셀·물가 경계·점프·두 다리·일시정지 |
| `npm run test:workshop` | 5203 | 공방 통로 접지·앞기둥 가려짐 캡처·등롱 양쪽 벽 투영·점프·조명 |
| `npm run test:rain` | 5204 | 날씨 맵 선택·처마 차단·바닥 물튀김·맵 왕복·일시정지·움직임 감소 |
| `npm run test:wall` | 5205 | 연습벽 아래 통과·공중 접촉·파티클·느린 하강·해제·착지 |
| `npm run test:boss` | 5206 | PC 보스존 왕복·코하쿠 발판 이동·여우불 두 패턴과 식신분신 소환·이동 피격·대화 정지·체력바·접지 트리거 |
| `npm run test:dialogue` | 5184 | 두 대화창·초상화·입력·모바일 |
| `npm run test:momo` | 5186 | 모모 원화·대기/걷기·마을·대화 이름 |
| `npm run test:roam` | 5188 | 모모 자율 행동·대화 정지·일시정지·실제 영상 |
| `npm run test:melee` | 5189 | 전용 전신 PNG·복귀 픽셀 일치·이동 3연격·명중 속도·반전·설정집 |
| `npm run test:travel` | 5190 | 맵 왕복·목적지·암전·입력 격리·모바일·실제 DOM 포함 WebM |
| `npm run test:monster` | 5197 | 목인 체력·근접/표창 피해·접촉 피해·피격 간격·초기화 |
| `npm run test:audio` | 5200 | Web Audio 활성화·발소리/착지·카타나/표창·피격·버튼 |
| `npm run test:quest` | 5201 | 2층 실제 점프·수락/조건/완료 HUD·일시정지·맵 왕복·초기화 |
| `npm run test:sakura` | 5192 | 정적 벚나무·고정 접지/발광·낙화·정지·모바일·움직임 감소·녹화 |
| `node tools/record-moving-melee.mjs` | 5194 | 실제 이동 베기 캔버스 시연·VP9 WebM 녹화 |
| `npm run test:jump-melee` | 5196 | 점프 전용 도트·상태/복귀/접지·이단점프·공중 명중·시연 녹화 |
| `npm run test:moving-throw` | 5199 | 걷기/달리기/점프 투척·속도/보행/접지·명중·원본 픽셀·시연 녹화 |

이동 베기 v2 도트 내보내기는 `python tools/export_moving_melee.py`다(Pillow 필요). 기존 생성 원본을 공통 크롭·배율·팔레트로 처리하며 새로운 그림을 생성하지 않는다. 전신 도트·원본·프롬프트는 [제작 기록](../../assets/characters/seolwol-moving-slash-v2/generation-notes.md), 최신 녹화는 `recordings/moving-melee-v2.webm`이다.

점프 베기는 `python tools/export_jump_melee.py`로 내보낸다(Pillow 필요). `test:jump-melee`는 Chrome VP9 MediaRecorder로 `recordings/jump-melee-v1.webm`을 만들며 별도 FFmpeg는 필요 없다. [점프 베기 상세](../jump-melee.md).

표창은 사용자 요청으로 기존 1번만 사용한다. 현재 검증은 `npm run test:throw`이며 2·3번 미로딩과 연속 투척의 기본 모션 고정도 검사한다. 이전 `test:throw-cycle` 명령은 제거했고 3모션 영상·내보내기 도구는 미사용 시안 이력이다. [현재 표창 동작](../throw-cycle.md).

이동 표창 도트는 `python tools/export_moving_throw.py`로 내보낸다(Pillow 필요). `test:moving-throw`는 실제 키보드 이동과 마우스 투척을 검증하고 Chrome VP9 MediaRecorder로 `test-results/moving-throw-aimed.webm`을 만든다. [현재 이동 투척](../moving-throw.md).

`test:travel`의 녹화에는 Playwright FFmpeg가 필요하다. 없으면 `npx playwright install ffmpeg`를 실행한다. 별도 `PLAYWRIGHT_BROWSERS_PATH`를 쓰는 환경은 설치와 실행에 같은 경로를 지정한다. 자세한 동작은 [맵 이동](../map-travel.md)을 참고한다.

일반 변경은 관련 검사만 실행하고, 이미 통과한 전체 검사를 이유 없이 반복하지 않는다. 사용자에게 통과를 보고할 때는 실제 실행한 명령만 적는다. 빌드의 큰 Phaser 청크 경고는 알려진 상태이며 빌드 실패와 구분한다.

## 최신 마을 영상 다시 찍기

```sh
npm run test:roam
```

실제 게임 캔버스를 기록해 `recordings/momo-village-roam-v1.mp4`와 비교 이미지를 저장하고 `test-results/momo-roam.json`을 만든다. 약 19초 영상은 마을 전체 → 확대 구도이며, 추가 대화·일시정지 검증 때문에 명령 실행은 영상보다 길다. 테스트를 다시 실행하면 이 결과 파일들을 갱신한다. 별도 보존본이 필요하면 먼저 다른 이름으로 복사하거나 출력 이름을 버전 올린다.

기존 `.tmp/record-dialogue-layouts.mjs`는 DOM 초상화·대화창까지 녹화하는 과거 스크립트다. **게임 캔버스만 캡처하면 DOM HUD·대화창은 찍히지 않는다.** 새 대화 영상 요청에서는 Playwright 화면 녹화 등 DOM 포함 경로를 사용한다. 현재 녹화는 Chrome의 H.264 `MediaRecorder` 지원에 의존하며, 다른 브라우저의 인코딩 가능 여부는 확인해야 한다. 녹화 파일은 메타데이터와 실제 여러 시점의 화면을 확인한 뒤 전달한다.

## 스프라이트 도구

게임 실행에는 Python이 필요 없다. 새 에셋 정규화 도구를 사용할 때만 Python과 Pillow가 필요하다.

```sh
python -m pip install Pillow
python tools/sprite_pipeline.py --help
```

이미지 생성 도구로 실제 그림을 만든 다음 정규화한다. 전체 절차와 예시는 [프로젝트 스프라이트 스킬](../../.agents/skills/seolwol-sprite-pipeline/SKILL.md)에 있다. 모든 입력·출력은 명령행 경로이므로 이전 PC 사용자 폴더가 필요 없다.

## Codex 스킬과 도구 이식

동봉한 `.agents/skills`는 문서와 로컬 보조 도구다. 이미지 생성 도구, 브라우저 접근 권한, 계정 로그인·API 키·MCP 연결은 복사되지 않는다. 게임 실행·검증에는 OpenAI API 키가 필요 없다. 새 그림 생성이 필요한데 해당 환경에 이미지 도구가 없으면 기존 에셋으로 가능한 작업을 진행하고 생성 부분의 부재를 알린다. 문서가 있다는 이유로 생성 완료를 주장하지 않는다.

프로젝트 스킬 배치와 자동 발견 기준은 2026-11-06에 [OpenAI 공식 스킬 문서](https://learn.chatgpt.com/docs/build-skills)와 [프로젝트 지침 문서](https://learn.chatgpt.com/docs/customization/overview)에서 확인했다. 프로젝트 루트에서 Codex를 열고 `.agents/skills`를 포함한다. 새 환경에서 목록에 보이지 않으면 새 세션을 열거나 `SKILL.md`를 직접 읽도록 지시한다. 글로벌 설정이나 기존 권한을 덮어쓸 필요는 없다.

## 인수인계 파일 점검

```sh
python tools/check_handoff.py
```

Python 표준 라이브러리만 사용한다. 인수인계 문서·프로젝트 스킬의 상대 링크, 필수 파일, 스킬 식별자, 런타임의 상대 import, 실제 PNG와 애니메이션 JSON의 크기를 검사한다. 복사 누락과 절대 경로 의존성 확인에 사용한다. 이 검사는 실제 게임 실행·시각 검증을 대신하지 않는다.
