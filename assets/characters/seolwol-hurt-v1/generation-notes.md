# 설월 피격 도트 v1

내장 이미지 생성 도구로 만든 가벼운 접촉 피격 동작이다. [참조 배치](reference.png) 윗줄은 승인된 `idle-01.png`, 아랫줄은 `jump-04.png`를 각각 4배 최근접 확대했다. [생성 원본](source.png)에 두 동작의 전신 포즈를 한 번에 제작했다.

[런타임 시트](hurt-right-sheet.png)의 0–2번은 지상, 3–5번은 공중이다. 각 포즈는 64×96이며 [메타데이터](hurt-right.json)의 렌더링 기준점 (32,92)를 사용한다. 지상 발끝은 y=92에 정렬하고 공중의 접은 발은 점프 원본처럼 y=79까지 그려진다.

1536×1024 원본을 512×512 셀 3열·2행으로 분할했다. 각 셀에서 (128,64,256,384)를 공통 크롭하고, `tools/sprite_pipeline.py normalize`로 4분의 1 크기·알파 임계값 200·각 행 참조의 팔레트에 맞췄다. 행별 발끝 정렬 후 여섯 장을 한 줄로 합쳤다. 현재 재생 시간은 각 행 32·80·64ms다.

## 최종 프롬프트

```text
Edit the supplied transparent 1536×1024 sprite template. It is a strict grid of 3 columns and 2 rows, 512×512 pixels per cell. The input characters are precise production model references and positions, not poses to duplicate. Paint exactly six new complete animation sprites on their original cell centers, matching this particular silver-haired rabbit-eared samurai girl's actual 64×96 pixel art, nearest-neighbor 4× square-pixel scale, side view facing screen right in all six. Keep the exact face/eye, pale lavender choppy bob, one long ear angled up and one ear folded back, ivory shoulder cape with red crescent, red back bow, plum hakama, dark sandals and sheathed katana. Preserve head/body scale, palette, large crisp pixel clusters, dark outlines, and the sheet's negative space. Transparent alpha around all sprites, no floor, captions, dividers, particles, hit glow, blood, weapons drawn or extra art.

Top row grounded light contact hit, planted sandals with the same local baseline as the top source row. Left to right: 1 a sharp small flinch, chin tucked and near shoulder pulls back defensively; 2 peak recoil, torso leans about 10 degrees back toward screen left and knees bend slightly, one open hand checks her balance; 3 weight nearly recovered, body turns back toward the original ready profile, shoulder still a little raised. Keep the two shoes planted within a few logical pixels of reference, hips and head subtly changing. Bottom row midair version, left to right: the same short hit, peak, and recovery poses but with clearly tucked airborne knees and feet, keeping the original bottom row floating footprint and y placement. The torso recoils while the legs remain folded naturally. Preserve cell positions with generous transparent gutters. Keep the motion very small, a light contact hit for a fast game, and never translate the whole body across a cell. Match the reference silhouettes and cluster scale exactly; all sprites show from ear tips through sandals. True transparent PNG.
```
