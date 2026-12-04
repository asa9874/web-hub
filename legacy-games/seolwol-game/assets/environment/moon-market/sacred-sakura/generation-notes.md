# 수호 벚나무 v1

2026-11-07. 사용자가 요청한 마을의 거대하고 웅장한 벚꽃나무 한 그루. 줄로 묶인 부적들과 분홍색으로 빛나는 벚꽃을 포함한 **현재 선택된 정적 원본**이다. 최신 요청으로 모든 나무 애니메이션을 제거하고 이 이미지로 되돌렸다. 아래 띠 변형 메모와 [이미지 3장 대기](idle-v1/generation-notes.md)는 거절된 시안 기록이며 현재는 낙화 입자만 움직인다.

## 생성과 저장

- 내장 `image_gen` 도구를 사용했다. CLI/API 폴백은 사용하지 않았다. 새 이미지이며 입력 참조 이미지는 전달하지 않았다. 기존 찻집 에셋을 눈으로 확인하여 프로젝트의 픽셀 스타일을 프롬프트에 기술했다.
- 원본: 이 폴더의 `source-v1.png`, 1610×977 RGBA, 실제 투명 알파.
- 런타임 기본 이미지: 상위 폴더의 `sacred-sakura-v1.png`, 560×340.
- 파생 입력: `sacred-sakura-v1-emission.png`, `sacred-sakura-v1-occlusion.png`, 모두 기본 이미지와 같은 크기·정렬.
- 알파 128을 기준으로 외곽을 자르고 원본의 (8,4)~(1606,975)를 최근접으로 560×340에 정규화했다. 기본 이미지 알파는 이진화했다. 그림을 코드로 새로 그리지 않았다.
- 발광 마스크는 윗부분 78%에서 r>145, r>1.18g, b>0.57r인 꽃색 픽셀만 추출한다. 색 (255,140,207), 알파 min(200, (r-110)×1.4)로 저장했다. 나무껍질·종이 부적 전체가 발광하지 않도록 분리했다. 차폐 마스크는 불투명 실루엣이다.

## 배치와 연출

마을 폭을 5200px로 늘리고, 기존 가옥·노점·주민 배치를 유지한 동쪽 광장 x=4820, 뿌리 y=300에 한 그루만 배치했다. 보행면 y=304는 연속이다. 나무는 배경, 설월은 그 앞에 렌더링한다. 분홍 발광 마스크·다섯 분홍 광원·계단식 후광·작은 낙화가 있다. 광원은 바닥과 캐릭터의 색에 반영된다. 원본에는 부드러운 외부 광륜을 구워 넣지 않았다. 움직임 감소 설정에서는 낙화와 밝기 흔들림을 끈다. 일시정지·설정집에서는 꽃잎과 밝기 시간도 멈춘다.

## 최종 생성 프롬프트

2026-11-07 바람 연출 추가: 같은 PNG를 런타임 4px 가로 띠로 나누어 뿌리는 고정하고 위쪽만 약하게 흔든다. 꽃 발광도 같은 띠 변형을 사용한다. 새 그림을 생성하지 않았다. 꽃 발광 마스크에서 발생 위치를 읽고, 순수 입자 상태로 42개의 꽃잎이 서로 다른 방향·속도·회전으로 휘돌며 떨어지게 했다.

2026-11-07 접지 후속 수정: 생성 이미지는 유지했다. 실제 배치는 하단 y=300에서 y=324로 내려 지면 y=304 아래에 뿌리 20px를 묻혔다. 원형 테두리는 제거하고 접촉 그림자와 기존 지면 레이어로 뿌리 하단을 가린다. 발광 마스크와 광원·낙화 위치도 함께 내렸다. 위 제작 당시 y=300은 초기 배치 기록이다.

```text
Create ONE production-ready transparent PNG environment sprite for an existing 2D SIDE-SCROLLING PIXEL ART game. A truly immense, majestic ancient cherry blossom sacred tree, with a massive gnarled trunk, great spreading branches, exposed roots, and a broad layered canopy of luminous pink sakura blossoms. Sacred straw ropes are visibly tied around the trunk and suspended between several low branches, with many hanging ivory paper ofuda talismans, small dark red sacred ink marks and zigzag shide strips. The rope and paper talismans must be very clearly readable as silhouettes, especially across the trunk. Elegant, awe-inspiring, serene old Japanese night-market fantasy mood. EXACT VIEW: straight front/side elevation, seen at player eye level for a horizontal platform game, NO isometric view, NO top-down ground ellipse. Whole tree isolated, root base centered at bottom, complete canopy and every branch visible, modest transparent padding. Tree silhouette is wider than tall, about 1.65:1, a huge umbrella crown. Strong readable pixel clusters, deliberately limited palette, hard stepped edges, clear pixel art rather than a painting shrunk down. Dark plum and desaturated violet-brown bark, deep mauve canopy shadows, dusty rose through bright pink and warm pale pink-white blossom highlights, cream paper and straw ropes. The blossom clusters are self-luminous in pink, but do NOT bake a blurry aura outside the silhouette; surrounding emission is added in the engine. Plenty of contrasting dark branch gaps under the canopy. Roots alone, NO large ground platform, NO scenery background, NO buildings, NO characters, NO lanterns, NO title, NO labels, NO watermark, NO border. Genuine transparent alpha background, not black or checkerboard. Wide landscape asset composition. Intended runtime about 560 pixels wide by 340 pixels tall.
```
