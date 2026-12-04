# 사용한 스킬과 프로젝트 이식본

## 무엇을 동봉했는가

이전 PC의 글로벌 스킬 경로를 참조하는 대신 **프로젝트에 필요한 부분을 자급 가능한 지침으로 다시 정리**했다. 원본 패키지를 전부 복사한 것이 아니라, 이 게임에서 사용한 절차와 실제 코드·도구를 연결한 프로젝트 전용 이식본이다. 이름을 `seolwol-`로 구분해 새 PC의 글로벌 스킬과 충돌을 줄였다.

| 작업에 사용한 원본 스킬 | 동봉한 이식본 | 용도 |
| --- | --- | --- |
| `phaser-2d-game` | [seolwol-phaser](../../.agents/skills/seolwol-phaser/SKILL.md) | 상태·입력·장면·애니메이션·NPC 구현 |
| `sprite-pipeline` | [seolwol-sprite-pipeline](../../.agents/skills/seolwol-sprite-pipeline/SKILL.md) | 승인 도트에서 전체 스트립 생성·정규화 |
| `imagegen` | [seolwol-imagegen](../../.agents/skills/seolwol-imagegen/SKILL.md) | 실제 그림 생성·수정·투명 에셋·프롬프트 기록 |
| `game-ui-frontend` | [seolwol-game-ui](../../.agents/skills/seolwol-game-ui/SKILL.md) | 설정집·대화창·초상화·입력 분리·모바일 |
| `game-playtest` | [seolwol-playtest](../../.agents/skills/seolwol-playtest/SKILL.md) | 실제 Chrome 검증·화면·영상 확인 |
| `pixelfx` | [seolwol-pixelfx](../../.agents/skills/seolwol-pixelfx/SKILL.md) | 설월 스타일의 도트 효과 제작·시트 내보내기·Phaser 적용 |

이 표는 이 대화에서 사용이 확인되는 핵심 작업 스킬을 정리한 것이다. 환경에 나열되었던 모든 스킬을 사용했다는 뜻은 아니다. 이번 인수인계 정리에는 추가로 `skill-creator`를 참고해 구조·프런트매터를 정리하고, `openai-docs`로 프로젝트 스킬 배치 방식을 공식 문서와 대조했다. 이 두 관리용 스킬의 전체 패키지를 게임 의존성으로 복사하지는 않았다.

설월의 새 도트 효과는 `$seolwol-pixelfx`에서 색·형태 기준과 적용 절차를 확인한다. 다른 PC에서도 프로젝트 이식본을 바로 읽을 수 있다. 게임은 저장소에 포함된 PNG·JSON으로 실행되며, 효과를 다시 만들 때 PixelFX 체크아웃이 필요하다. [표창 효과 내보내기](../../assets/effects/shuriken-impact/generation-notes.md).

## 다른 PC에서 사용하기

`.agents/skills`를 프로젝트와 같이 복사한다. Codex가 발견하면 작업에 맞는 스킬을 선택하게 하거나 `$seolwol-sprite-pipeline`처럼 이름을 지정한다. 자동 발견 여부와 관계없이 아래처럼 직접 파일 읽기를 요청할 수 있다.

```text
모모의 다음 동작을 만들기 전에 .agents/skills/seolwol-sprite-pipeline/SKILL.md와
.agents/skills/seolwol-imagegen/SKILL.md를 읽고, 현재 선택본은 docs/codex/ASSETS.md에서 확인해라.
```

공식 배치 기준은 [OpenAI 공식 스킬 문서](https://learn.chatgpt.com/docs/build-skills)에서 확인했다. `SKILL.md`는 방법을 제공하며 이미지 생성·파일 시스템·브라우저 도구를 설치하거나 권한을 부여하지 않는다.

## 기존 스킬의 의존성을 해결한 부분

- 원본 `sprite-pipeline`의 `../../scripts/build_sprite_edit_canvas.py`, `normalize_sprite_strip.py`, `render_sprite_preview_sheet.py`는 현재 PC에서도 해당 상대 경로에 없었다. 이 경로를 그대로 이식하지 않았다.
- 대신 [tools/sprite_pipeline.py](../../tools/sprite_pipeline.py)에 입력 경로를 받는 참조 캔버스·정규화·시트/미리보기 출력을 통합했다. `.tmp`의 하드코딩된 생성 경로가 필요 없다.
- 원본 UI·게임 스킬에서 참조하던 외부 `references` 경로는 이식본에 남기지 않았다. 필요한 규칙은 본문과 이 인수인계 문서로 연결했다.
- 이미지 생성은 이전 작업에서 Codex의 내장 도구를 사용했다. CLI/API 폴백 스크립트와 인증 설정은 동봉하지 않았다. 새 환경에서 사용자 승인 없이 다른 모델·API 경로로 조용히 바꾸지 않는다.
- Playwright와 Phaser 의존성은 `package-lock.json`에 있다. 브라우저·Python/Pillow 설치는 [SETUP.md](SETUP.md)를 따른다.

## 이식본 수정 원칙

현재 에셋 버전·수치·작업 완료 여부는 전문 문서에 두고 스킬에는 재사용 절차를 둔다. 새로 생긴 반복 작업만 스킬에 추가한다. 사용자의 이번 지시를 영구 규칙으로 과도하게 일반화하지 않는다. 스킬을 수정하면 연결한 로컬 파일이 존재하는지, 스크립트 예시가 실제 실행되는지 확인한다.
