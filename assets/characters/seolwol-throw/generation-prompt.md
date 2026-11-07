# 설월 투척 모션 제작 기록

현재 재생(2026-11-07): 사용자 요청으로 게임·설정집을 **3배속**으로 변경했다. 원본 PNG·JSON은 아래 제작 당시 타이밍을 보존하며, `THROW.playbackRate=3`으로 발사 80ms·전체 175ms에 동작한다. 도트·투사체 속도·사거리는 변경하지 않았다.

생성 방식은 내장 `image_gen` 편집 도구다. 기존 대기 스프라이트를 4배 확대한 투명 3×2 참조 캔버스를 사용했다. 생성된 여섯 자세를 공통 4:1 비율로 64×96 프레임에 맞췄으며, 발 기준점은 (32, 92)다. 기존 캐릭터 팔레트로 정리하고 반투명 테두리를 제거했다. 첫 자세와 마지막 자세는 기존 대기 프레임 그대로다.

표창은 시트에 포함되지 않는다. `throw-right.json`의 `releaseFrame: 3`과 `releaseTime: 240`은 별도 투사체를 생성하는 시점이다. 프레임 인덱스는 0부터 센다.

## 사용한 생성 프롬프트

Use case: precise-object-edit. Asset type: production pixel-art character animation spritesheet for an existing 2D game. EDIT the supplied six-slot reference canvas into ONE complete six-frame throwing animation, in the same 3-column by 2-row slot layout (1536 x 1024 canvas, six equal 512-square cells). Read frames left to right on the top row, then left to right on the bottom row. The repeated original sprite is the strict identity, palette, proportions, pixel density and registration reference. All characters face RIGHT. Preserve exactly the short fluffy silver-lavender bob, half-lidded violet eye, one upright rabbit ear and one drooping ear, human body, ivory asymmetric shoulder cloth with red crescent, dark plum kimono and pleated hakama, red waist ribbon behind her, ankle wraps and tabi shoes. Katana stays SHEATHED at the hip in every frame. Same head size, same body scale, same boot baseline. Keep root centered at x256 within each slot, foot baseline y464. Keep crisp large square pixel clusters like the reference, not a detailed illustration. Each image should correspond to an approximately 64x96 native sprite enlarged four times, with ample transparent space for the arm extension.

ACTION: a compact ninja throwing gesture, drawing an imaginary small throwing star from the waist and flicking it forward. NOT a baseball throw, NOT an overhead windup. The throwing hand stays BELOW face level. NO shuriken, NO throwing star, NO projectile, NO kunai, NO ball, NO visible object held in the fingers at any point: the game spawns the projectile separately.

Frame 1 top-left: original exact idle stance. Frame 2 top-middle: front throwing hand reaches inward across the waist to the obi as if retrieving a small concealed throwing star, elbow kept low. Frame 3 top-right: hand comes to the upper chest, wrist cocked in a compact pinch gesture, elbow low, body turned only slightly. Frame 4 bottom-left: sharp forward wrist flick, throwing arm straightens forward toward RIGHT at upper-chest height, fingers open; clear release silhouette, other hand stays near waist, knees subtly flexed. Frame 5 bottom-middle: short follow-through, extended arm lowered slightly, sleeve and ribbon settle, feet do not shift. Frame 6 bottom-right: exact original idle pose again. The four middle frames MUST show distinct clear arm positions and form one fluid retrieve -> chest preparation -> forward release -> follow-through sequence.

Transparent RGBA background throughout. Exactly SIX full-body characters in the six prescribed equal cells, no overlap, no clipping, rabbit ear tips and feet visible. No text, labels, grids, floor, shadows, scenery, particles, motion streaks, white background or checkerboard. Do not detach the head or change the costume.
