---
name: seolwol-sprite-pipeline
description: 설월 프로젝트에서 승인된 도트를 기준으로 전체 픽셀 동작 스트립을 생성하고 공통 배율·팔레트·발 앵커를 정규화할 때 사용한다. 새 인물 콘셉트만 구상하는 작업에는 적용하지 않는다.
---

# 픽셀 애니메이션 파이프라인

기존 `sprite-pipeline`의 이식본이다. [현재 선택본](../../../docs/codex/ASSETS.md), [이미지 생성 절차](../seolwol-imagegen/SKILL.md)를 읽는다. 명령은 프로젝트 루트 기준이다.

1. 승인된 기준 프레임을 고른다. 모모는 얼굴 수정 도트 v2가 아니라 v1이다.
2. 정수 배율로 키운 투명 참조 캔버스를 만든다.
3. 전체 동작을 한 번의 이미지 편집 요청으로 만든다. 프레임별 독립 생성은 얼굴·옷·크기가 흔들리기 쉽다.
4. 같은 인물·방향·팔레트·체격, 정확한 프레임 수·그리드·발 기준선·투명을 요청한다. 슬롯별 포즈와 루프 연결도 설명한다.
5. 공통 크롭·배율로 분할한다. 프레임마다 바운드에 맞춰 따로 확대하지 않는다. 팔레트·알파·발 앵커를 정규화한다.
6. 대기는 필요하면 첫·끝을 기준 도트로 고정한다. 걷기의 접지 자세를 서 있는 도트로 무조건 덮어쓰지 않는다.
7. 시트·GIF/APNG·실제 게임을 확인한 뒤 import를 교체한다. 머리/몸 분리·등 뒤 돌출·팔/손 과장·발 미끄러짐·루프 튐을 본다.
8. 생성 원본·프롬프트·규격·선택 버전·미완성 동작을 기록한다.

## 로컬 도구

[tools/sprite_pipeline.py](../../../tools/sprite_pipeline.py)는 Pillow 기반 기계적 보조 도구다. 그림 자체는 이미지 생성 도구로 만든다. 출력은 비어 있는 새 버전 폴더를 쓰고, 기존 결과 교체가 의도된 경우만 `--overwrite`를 지정한다.

8프레임 참조:

```sh
python tools/sprite_pipeline.py reference --seed assets/characters/pink-rabbit-npc/idle-right-v1-64x96.png --frames 8 --columns 4 --cell 384 512 --scale 4 --offset 64 96 --out .tmp/new-motion-reference.png
```

생성된 1536×1024 이미지가 위 배치일 때 정규화:

```sh
python tools/sprite_pipeline.py normalize --input .tmp/new-motion-generated.png --seed assets/characters/pink-rabbit-npc/idle-right-v1-64x96.png --out-dir .tmp/new-motion-export --clip walk --frames 8 --columns 4 --cell 384 512 --crop 64 96 256 384 --size 64 96 --anchor 32 92 --durations 100
```

6프레임 대기는 3열·2행, 셀 512×512, 오프셋 128·96, 크롭 128·96·256·384를 사용할 수 있다. 현재 모모 대기 시간은 `1350,260,180,100,260,650`ms다. 생성 배치가 다르면 예시대로 무조건 자르지 않는다.

`--durations`는 공통값 하나 또는 프레임 수만큼의 쉼표 구분 값이다. `--lock-first`, `--lock-last`는 기준 프레임 고정이 필요한 경우만 쓴다. 출력은 개별 PNG·시트·JSON·접촉 시트·GIF·APNG와 바운드 요약이다.

일반 규격은 64×96 / (32,92), 설월 베기는 96×96 / (48,92)다. 새 동작은 manifest·설정집·장면에 연결하고 관련 브라우저 검사를 한다. 미제작 동작을 다른 인물 애니메이션으로 채우지 않는다.
