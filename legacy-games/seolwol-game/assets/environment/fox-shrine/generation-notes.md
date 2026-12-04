# 여우신 신사 후경 장식

2026-11-12. 내장 이미지 생성 도구로 [6칸 생성 원본](generated-source.png)을 만들었다. [달맞이 마을 주택](../moon-market/house-gabled.png)은 픽셀 질감과 색의 참조다.

- 1536×1024 원본을 512×512의 3열·2행으로 분할했다. 알파 165 미만은 투명 처리하고 각 장식의 알파 경계를 잘랐다. 지정 높이로 최근접 축소하고 96색으로 정리했다.
- [본전](sanctuary.png) 230px, [도리이](torii.png) 143px, [여우 석상](guardian.png) 69px, [돌등롱](stone-lantern.png) 51px, [정화대](purification.png) 91px, [에마 걸이](ema-rack.png) 80px.
- `src/game/bossScenery.ts`에서 도리이와 정화대는 왼쪽, 본전과 석상 한 쌍은 코하쿠 뒤, 에마 걸이는 오른쪽에 배치한다. 돌등롱은 마당에 나누어 놓는다. 후경 이미지로만 배치해 충돌이나 피격 판정을 부여하지 않는다. [실제 보스전 화면](../../../recordings/fox-shrine-arena-v1.png).

## 생성 프롬프트

```text
Generate one transparent PNG asset atlas for a premium 2D Japanese pixel art side scrolling game: six DISTINCT decorative structures of a mountain fox shrine at night. Attached house is a pixel rendering reference only, do not duplicate house. Output 1536×1024, exactly 3 columns by 2 rows, six square 512×512 cells. Keep each asset fully inside its own cell with at least 20px transparent padding and no crossing grid. TOP LEFT: broad frontal Shinto fox shrine main sanctuary, dark slate layered sweeping roof, aged cedar, muted cinnabar pillars, shimenawa rope with white paper zigzags across the porch, closed lattice doors and stone steps. TOP CENTER: front view weathered deep vermilion torii gate with open transparent gap between uprights, dark cap, stone footings. TOP RIGHT: one seated stone fox guardian facing left in profile, clearly pointed ears and a curled tail, on a carved gray stone plinth, faded red bib. BOTTOM LEFT: one short Japanese stone lantern with warm amber window, no bloom. BOTTOM CENTER: compact purification pavilion with a dark tiled roof, two front timber posts and a stone water trough, two wooden ladles. BOTTOM RIGHT: low wooden shrine ema rack with a small tiled awning and many hanging beige votive wood tablets, no writing. High-quality handcrafted game pixel art in the exact mood of the attachment, crisp deliberate square pixel clusters roughly 2–3px on source, limited muted purple-gray, aged wood, dull cinnabar and warm lantern accents. All assets front-facing except fox; consistent flat side-scroller perspective. Fully isolated transparent outside each object, no ground plane, scenic backdrop, characters, text, grid lines, shadows outside silhouettes, or glows.
```
