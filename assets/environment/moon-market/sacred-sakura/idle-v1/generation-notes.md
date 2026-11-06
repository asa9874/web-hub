# 수호 벚나무 — 이미지 3장 대기 v1

2026-11-07. 띠 변형 대신 요청받아 제작한 3프레임 시안이다. 이후 사용자 요청으로 나무 애니메이션 자체를 제거했다. **현재 사용하지 않는 제작 이력**이며 최초 정적 이미지와 낙화 입자만 사용한다. 아래는 제작 당시 기록이다.

## 생성과 정규화

- 내장 `image_gen` 편집 도구를 사용했다. CLI/API 폴백은 사용하지 않았다.
- 참조·편집 대상은 기존 `sacred-sakura-v1.png`를 정수 2배로 3번 놓은 `reference.png`다. 1248×2400, 1열 3행, 셀 1248×800, 나무 오프셋 (64,60), 나무 크기 1120×680이다.
- 편집 요청 전체 동작을 한 번에 생성했다. 원본 결과는 `generated-source.png` (819×1920)다. 셀 819×640의 각 행에 같은 크롭 (0,45)~(819,542), 같은 최근접 560×340 배율을 적용했다. 프레임별 바운드 맞춤 확대는 하지 않았다.
- 세 프레임 모두 y=220~339의 아래 120px를 기존 기본 이미지 픽셀로 복원했다. 따라서 줄기 아래와 뿌리는 모든 프레임에서 기존 원본과 **RGBA 바이트 단위로 동일**하다. 확인 해시는 `validation.json`에 있다.
- 결과는 `idle-0.png`, `idle-1.png`, `idle-2.png`, `idle-sheet.png` (1680×340), `idle.json`이다. 꽃색 픽셀을 추출한 `idle-emission-sheet.png`도 같은 3프레임 정렬이다.
- 고정 크기 560×340, 원점 (280,340), 월드 (4820,324), 뿌리 20px 묻힘을 유지한다. 재생은 **0→1→0→2**, 각각 850/650/850/650ms, 총 3초다. 이동·회전·확대·띠 변형은 사용하지 않는다. 움직임 감소에서는 0번 프레임을 고정한다.
- `contact-sheet.png`, `idle-preview.gif`, `idle-preview.png` (APNG)는 제작 확인용이다. 독립 낙화 입자는 게임에서 별도로 유지한다.

## 최종 편집 프롬프트

```text
EDIT THIS EXACT SPRITE SHEET, do not redesign it. The input is a 1248x2400 transparent canvas containing THREE identical ancient pink sakura trees in ONE COLUMN and THREE ROWS. Each cell is 1248x800; each tree is at x=64, y=row*800+60, width1120 height680. Maintain this exact grid, placement, scale and transparency. Make an extremely subtle THREE-IMAGE IDLE ANIMATION for this same tree. TOP ROW frame0: exactly the input neutral tree. MIDDLE ROW frame1: only a few upper branch tips and blossom clusters gently settle a tiny bit left/down, about 4-6 pixels on this enlarged canvas, with slight overlap changes of petals. BOTTOM ROW frame2: only the same upper branch tips and blossom clusters gently settle a tiny bit right/up, about 4-6 enlarged pixels. The heavy trunk, all lower branches, roots, central sacred straw rope and its hanging ofuda papers, colors, and silhouette scale MUST stay pixel-identical in every frame. The bottom 220 pixels of each drawn tree must be completely unchanged. Above this, most large branches also remain still; only delicate uppermost and outer blossom masses show restrained hand-drawn animation changes. Do not shift the entire canopy as a rigid object. Do not bend the whole image, rotate, stretch, scale, shear, wiggle stripes, or melt the bark. Keep the detailed pixel-art clusters and the same palette and light pink blossom colors. It should look like three adjacent frames of a professional hand-drawn 2D game's environment idle animation, not three different trees. No added floating particles, no external glow, no background scenery, no labels, no text, no border or grid lines. Keep a genuine transparent alpha background. Preserve the entire 1248x2400 canvas dimensions and all three cell alignments.
```
