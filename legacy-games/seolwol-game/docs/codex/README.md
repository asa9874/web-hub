# 다른 PC의 Codex를 위한 인수인계

최초 정리: 2026-11-06, 한국 시간. 이 폴더는 완료 보고서가 아니라 **후속 Codex도 계속 고치는 프로젝트 기억**이다.

## 처음 읽을 순서

| 문서 | 용도 |
| --- | --- |
| [루트 작업 지침](../../AGENTS.md) | 매 작업에 적용할 간단한 규칙 |
| [현재 상태](CURRENT_STATE.md) | 지금 완성된 것, 미완성, 최신 검증 |
| [다른 PC 설치·검증](SETUP.md) | 옮길 파일, 실행 환경, 테스트·영상 재현 |
| [코드 구조](ARCHITECTURE.md) | 어떤 기능을 어느 파일에서 고칠지 |
| [현재 에셋 목록](ASSETS.md) | 사용하는 버전과 롤백된 시안 구분 |
| [사용자 결정](DECISIONS.md) | 대화에서 반복 수정한 시각·동작 요구 |
| [사용한 스킬과 이식본](SKILLS.md) | 프로젝트에 동봉한 작업 절차 |
| [변경 기록](CHANGELOG.md) | 실제 완료·검증 이력 |

필요할 때 [모모 설정](../characters/momo.md), [마을·조명](../moon-market.md), [대화창](../dialogue.md)을 추가로 읽는다.

## 다른 PC로 옮기기

프로젝트 루트 전체를 옮기되 `node_modules`, `dist`는 재생성할 수 있다. **숨김 폴더 `.agents`와 루트 `AGENTS.md`, `assets`, `src`, `tests`, `tools`, `docs`, `package-lock.json`을 반드시 포함한다.** `recordings`는 최신 시각적 결과를 비교하려면 함께 옮긴다.

GitHub 비공개 저장소는 [asa9874/seolwol-game](https://github.com/asa9874/seolwol-game), 기본 브랜치는 `main`이다. 다른 PC에서는 저장소를 clone하는 방법을 권장하며 [설치 절차](SETUP.md)를 따른다. `.tmp`와 `test-results`는 `.gitignore`에 포함되어 있다. 이 둘을 빼도 게임과 정식 테스트는 동작한다. `.agents/skills`, 에셋, 문서, 영상 기록은 저장소에 포함한다.

## 새 Codex에 전달할 문장

```text
이 폴더는 설월·모모가 등장하는 Vite + TypeScript + Phaser 3 횡스크롤 게임이다.
AGENTS.md와 docs/codex/README.md, CURRENT_STATE.md, SETUP.md를 먼저 읽어라.
.agents/skills에 프로젝트용 스킬을 동봉했다. 자동 발견되지 않으면 필요한 SKILL.md를 직접 읽어라.
현재 선택된 에셋과 사용자 결정은 ASSETS.md와 DECISIONS.md를 따른다.
코드·에셋을 바꾸면 관련 문서와 현재 상태도 함께 갱신한다.
요청받지 않은 다음 기능을 임의로 구현하지 말고 이어지는 사용자 지시를 처리해라.
```

## 후속 작업에서 갱신하는 방법

| 바뀐 것 | 함께 갱신할 곳 |
| --- | --- |
| 기능 완료·미완성 상태 | `CURRENT_STATE.md`, `CHANGELOG.md` |
| 새 애니메이션·현재 버전·롤백 | `ASSETS.md`, 캐릭터 문서, 제작 기록, 코드 import |
| 맵·조명·대화 | 해당 전문 문서, 필요 시 `ARCHITECTURE.md` |
| 설치·테스트·포트·녹화 방법 | `SETUP.md`, `package.json`과 실제 테스트 |
| 새로 승인된 시각적 방향 | `DECISIONS.md` |
| 재사용 작업 절차·보조 도구 | 관련 `SKILL.md`, `SKILLS.md` |

사용자의 최신 지시와 실제 코드가 우선한다. 문서가 코드와 다르면 차이를 확인하고 둘을 맞춘다. 과거 제작 프롬프트의 “제작 예정”을 현재 상태로 오인하지 않는다. 예정 항목은 자동 실행 지시가 아니다.
