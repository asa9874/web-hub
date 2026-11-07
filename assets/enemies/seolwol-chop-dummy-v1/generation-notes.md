# 공격형 목인 v1

내장 이미지 생성 도구로 [기존 수련목 도트의 참조 배치](reference.png)를 편집해 대기·팔 들기·내려치기·복귀를 한 번에 제작했다. 참조는 게임이 생성하는 `training-dummy` 텍스처를 96×96 캔버스의 (30,26)에 얹고 4배 확대한 결과다.

[생성 원본](source.png)을 1024×1024로 최근접 정규화한 뒤 512×512 셀을 2열·2행으로 나눴다. 각 셀에서 (64,64,384,384)를 공통 크롭하고 `tools/sprite_pipeline.py normalize`로 96×96, 알파 임계값 200, 발 기준점 (48,92)에 맞췄다. 기존 목인 팔레트에 원본 부적에서 추출한 두 색을 더했다.

[런타임 시트](chop-right-sheet.png)와 [메타데이터](chop-right.json)의 프레임 0–3은 오른쪽 대기·예고·타격·복귀다. 게임이 공격 상태에 맞춰 프레임을 선택하고 왼쪽 공격은 같은 시트를 반전한다.

## 최종 프롬프트

```text
Edit this 1024×1024 transparent 2-by-2 sprite template into exactly four pixel-game animation keyframes of an enchanted wooden combat training dummy, retaining the supplied circular target-shaped head, simple stacked ochre wood planks, dark plum outline and fixed vertical wooden post foot. Add only a small warm red rectangular paper talisman tied to the chest and a clearly articulated thick wooden right-facing striking forearm with a blocky club-like end. A restrained Korean fantasy game pixel sprite, with the coarse 4× nearest-neighbor square pixel scale of the input, sparse hard-edged clusters, no smooth painting, wood texture lines, text, shadows, ground, magic VFX or scenery.

Each 512×512 cell is isolated with generous true alpha gutters. Body center stays at cell x=256, bottom of the same stationary post touches the same local y=432 baseline in every cell. Body size is the original template size, approximately 240 screen pixels from the post bottom to the target head. All poses are three-quarter side view looking toward screen RIGHT, drawn as complete sprites with the same colors, scale, head, post and talisman. Top left: ready, striking forearm down at its right side. Top right: unmistakable overhead wind-up, thick forearm hinged up above and just behind the round target head. Bottom left: decisive downward chop, striking forearm has traveled down and ends clearly extended forward to the screen right and lower than the chest, a sharp diagonal from the shoulder toward the right foot area. Bottom right: tired recovery after the chop, striking forearm is visibly drooped at a low diagonal near the right side, torso only slightly hunched, then ready to return to pose one. Keep the forward arm fully inside its cell even when extended. Four sprites only, true transparent PNG.
```
