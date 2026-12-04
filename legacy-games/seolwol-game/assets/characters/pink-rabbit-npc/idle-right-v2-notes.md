# 꼬마 토끼 NPC — 기본 도트 얼굴 수정

**롤백됨:** 2026-11-06 사용자 요청으로 v2 사용을 취소했다. 현재 기본 스프라이트와 후속 동작 기준은 `idle-right-v1-64x96.png`다. 이 문서와 v2 이미지는 미사용 시안 기록이다.

2026-11-06. 요청: 기본 대기 도트의 뭉개진 얼굴을 개선한다.

- 게임용 파일: `idle-right-v2-64x96.png`. 이전 v1 보존.
- 내장 image_gen으로 얼굴·앞머리 영역을 수정했다. 첫 전체 프레임 편집 이후, 얼굴이 축소되어 눈 도트가 손실되는 문제를 줄이기 위해 머리 영역을 확대해 다시 편집했다.
- 최종 생성 원본: `idle-right-face-source-v2.png`. 32×32 논리 격자의 머리 확대 영역.
- 금색 눈동자와 흰자, 앞머리, 피부·볼과 입의 색을 분리했다. 얼굴 내보내기는 작은 눈 색상이 머리·피부 색에 합쳐지지 않도록 MAXCOVERAGE 팔레트 축소를 사용한다.
- 64×96 프레임, 실제 높이 62px, 발 기준 (32,92), 알파 0/255 유지.
- 수정 영역은 (29,48)–(43,64). 이 영역 밖은 기존 스프라이트와 픽셀 단위로 동일하다. 크기와 바깥 실루엣, 접지선도 동일함을 검증했다.
- 전체 전후 비교: `idle-face-comparison-v2.png`.
- 얼굴 확대 전후 비교: `idle-face-detail-comparison-v2.png`.
- 설월과 동일 배율 비교: `idle-scale-comparison-v2.png`.
- 재현 가능한 내보내기: `.tmp/export-pink-rabbit-face-v2.py`.
- 동작 애니메이션·게임 배치는 이번 작업에 포함하지 않는다.

## 첫 편집 프롬프트

```text
Edit Image 1, the ACTUAL GAME SPRITE enlarged exactly 16x. Repair its face for legibility at the NATIVE 64x96 game resolution. Image 2 is ONLY the approved anime portrait identity/expression reference for her gentle childlike face and amber eye.

The current face in Image 1 is unreadable: bangs, skin and eye collapse into a handful of ambiguous blocks. REBUILD THE FACE AND IMMEDIATELY ADJACENT BANGS with intentional native one-pixel clusters. This must be a clear noticeable facial readability improvement, not more blurred detail.

CANVAS AND POSITION LOCK:
Image 1 is a 1024x1536 nearest-neighbor enlargement of a 64x96 sprite, each logical pixel is a 16x16 square. Keep exactly this grid, transparent canvas, character position, right-facing pose, body, clothes, ears, 62-logical-pixel total height, and feet baseline logical y=92. The head is around logical x=19..44, y=45..64. Concentrate the edit on logical x=29..43, y=49..63, and otherwise preserve Image 1. The character must remain a clearly shorter child than the protagonist.

FACE DESIGN ON THE NATIVE GRID:
Make a clean contiguous warm ivory skin patch about 10–12 logical pixels wide and 10–12 pixels high, leaving a readable cheek, forehead and tiny rounded chin. Sweep the pink fringe aside enough to expose the near eye; separate the eye from dark-pink hair shadows with clear skin space.
Draw ONE clearly readable gentle near eye appropriate to a right-facing three-quarter sprite, about 3–4 logical pixels wide and 4 logical pixels tall. Use a controlled dark-plum upper lash of one-pixel thickness, a light eye-white pixel, amber/gold iris pixels, one dark pupil pixel and one tiny highlight pixel. Round kind eye shape, not an angry horizontal slash or a solid dark square. Do not squeeze in a second dark eye mark on the side of the face.
Leave a small uncluttered ivory cheek below the eye. A single subtle blush cluster and a tiny 1–2 pixel muted rose closed-mouth smile, separated from the iris and chin outline by skin. Keep the brow light and short and distinct from the bangs. The nose is at most one skin highlight, not a dark dot.

PIXEL DISCIPLINE:
The face details must be native ONE-pixel details, not 2x2 or 3x3 oversize mosaic blocks: use the 16x16 presentation squares precisely. Sharp flat-color clusters with no anti-aliasing, no smoothing, no gradients, no dithering. Keep face/eye/skin colors deliberately distinct so palette reduction will not merge them. Gentle innocent little girl's face faithful to Image 2, not a new character.

Keep coral-pink hair and haori, ivory kimono, teal hakama and ties, apricot scarf, single tiny gold bell, and rabbit ears unchanged. ONE sprite only, no text, no extra character, no decorative effects, no background or shadow. Genuine transparency.
```

## 최종 얼굴 확대 편집 프롬프트

```text
Repair ONLY the face in this magnified pixel-art HEAD CROP. Image 1 is the edit target, a 32x32 logical-pixel crop of a much smaller full-body game sprite, enlarged 16 times to 512x512. Image 2 is the girl's approved anime face reference, to translate into very simple readable pixel clusters.

This is NOT a request for finer illustration or smoother shading. Redesign the small pixel face so it actually reads as a cute innocent pink-haired child at 1x native resolution. The current eye looks like a broken black/brown smudge and the mouth is unclear. Make the eye, skin and fringe unambiguous.

Keep the same right-facing three-quarter head angle and head position. The hair silhouette, partial ear bases at the top and scarf at the bottom should stay aligned to the input. Change the face and immediately surrounding front fringe only.
Give the face a broad clean warm-ivory rounded skin area. Open the fringe on the forehead and eye side. ONE visible large, gentle amber eye occupies about 4x5 LOGICAL pixels: one thin dark-plum curved upper lash, a clear WHITE eye-white cluster (not skin-colored), golden amber iris, a single dark brown pupil and a SINGLE pure-white catchlight. Reserve distinct white/gold/dark pixels for these structures; do not merge them into the pink hair or ivory skin. The eye is open, round, soft and friendly, not a horizontal black slit, angular villain eye or black square.
Separate eyebrow above the eye with a light skin row. Skin cheek area below eye stays clear. Add a tiny one-pixel soft blush and a small, clean muted-rose curved mouth of just 1–2 logical pixels near the right side. Innocent relaxed friendly default expression with mouth closed. No extra far-eye black mark, no dark nose dot, no thick cheek outline. Keep short round chin and childlike cheeks.

Use only about 16 deliberately chosen flat colors for this face/head region. No texture, no gradients, no noisy shades, no anti-aliasing or faux-pixel painting. Every logical pixel is ONE square of flat color, now enlarged, on the same 32x32 grid. Small, readable 2D game sprite face, not an illustration. Preserve the original partial hair/ears/scarf in their crop positions and the transparent background. Square image, single cropped head, no text or labels, no added full-body view.
```
