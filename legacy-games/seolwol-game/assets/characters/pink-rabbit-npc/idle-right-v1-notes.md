# 분홍 머리 토끼 NPC — 기본 인게임 도트

2026-11-06. 요청: 승인된 전신 디자인으로 인게임 픽셀 캐릭터를 제작. 설월보다 키 작은 꼬마라는 조건을 우선했다.

- 생성: 내장 image_gen 도구. 승인된 전신과 현재 설월 스프라이트를 각각 디자인·도트 배율 참조로 제공했다.
- 게임용 파일: `idle-right-v1-64x96.png`.
- 원본 생성물: `idle-right-source-v1.png`. 원본은 그대로 보존했다.
- 기본 대기 자세 한 장, 오른쪽 방향, 64×96 프레임. 동작 애니메이션은 후속 작업.
- 실제 실루엣: 26×62px. 귀 끝부터 발바닥까지 설월 80px에 대해 77.5% 높이.
- 두 인물의 발바닥은 동일한 y=92에 맞췄다. 발 기준 앵커는 (32,92).
- 30색, 알파는 0/255. 도트 클러스터를 유지하기 위해 최근접 축소와 디더링 없는 팔레트 내보내기를 적용했다.
- 6배 확대: `idle-right-v1-preview-6x.png`.
- 동일 배율 크기 비교: `idle-scale-comparison-v1.png`.
- 내보내기·검증: `.tmp/export-pink-rabbit-seed.py`. 프레임 크기, 접지선, 높이 비율, 알파와 색상 수 검증을 통과했다.
- 후속 배치(2026-11-06): 얼굴 수정본 롤백 이후 이 v1을 마을 입구 찻집 앞 x=405에 원본 배율로 연결했다. 설정집·동작 애니메이션은 후속 작업이다.

## 최종 생성 프롬프트

```text
Create exactly ONE production-ready 2D PIXEL ART game sprite of the little pink-haired rabbit village girl, adapting Image 1 into pixel art.

REFERENCE ROLES:
IMAGE 1 is the approved FULL-BODY CHARACTER DESIGN. Preserve this specific pink-haired child, gentle innocent face, small rounded amber eyes, peach-pink fluffy bob with two short low side bunches, teal hair cords and one tiny gold bell, long asymmetrical rabbit ears (one upright, one bent), apricot scarf, coral-pink haori with a tiny simplified blossom motif, ivory kimono collar and sleeves, teal waist ties and calf-length teal pleated hakama, ivory tabi and little teal shoes with coral accents. Human face and body with rabbit ears only. No weapon.
IMAGE 2 is the EXISTING PLAYER SPRITE, provided ONLY as the strict pixel-density, side-scrolling camera angle and in-world scale reference. Do not reproduce its silver hair, sword, purple clothing or identity. The new child must be CLEARLY SHORTER AND SMALLER than this player, not merely the same-size sprite recolored pink.

NATIVE GAME GRID AND SCALE:
Design on a native 64 by 96 logical pixel transparent frame, and present enlarged with clean nearest-neighbor scaling. The existing player is 80 logical pixels tall from ear tips to soles. The CHILD sprite should occupy only about 60–62 logical pixels from ear tips to soles, approximately 77 percent of the player's total visible height, with feet aligned to logical y=92 and horizontal anchor x=32. Leave more transparent space above the smaller child. Keep the character about 26–29 logical pixels wide.
A small child body with compact torso, shorter arms and legs, narrow shoulders, round cheeks, and a somewhat larger head-to-body ratio, around 3.5 heads tall without the ears. Keep a genuine anime game character personality and a readable gentle eye, rather than a generic oversized-head baby mascot. The child has short body proportions, not the tall leg proportions of an adult scaled down.

POSE:
Single full-body idle standing seed frame for a side-scrolling action game, FACING SCREEN RIGHT, mostly side-on with a slight three-quarter face so one gentle amber eye is clearly visible. Upright relaxed posture, both shoes planted at the SAME horizontal floor baseline, feet close together but separated enough to read, arms hanging naturally by the sides. Neutral friendly closed-mouth expression. No front-facing model pose. Entire ear tips and soles visible.

PIXEL ART QUALITY:
Premium handcrafted low-resolution sprite art. Match the logical one-pixel size of the player reference: firm angular stair-step edges, well-placed opaque pixel clusters, a small coordinated palette (approximately 24–32 colors), 2–3 shade groups per material. Coral-pink hair and haori, soft ivory, apricot scarf, deep teal clothing, warm gold eye and bell, dark muted plum outline. Simplify embroidery to a few intentional pixels. Avoid dense tiny detail. Each logical pixel is a clean square with no anti-aliasing, gradients, semi-transparent fringes or smooth brush rendering.

DELIVERABLE:
One single sprite, one idle pose, GENUINELY TRANSPARENT background. Tall 2:3 canvas representing the 64x96 native frame enlarged at an integer scale. No floor shadow, glow, halo, ambient lighting, ground, backdrop, scenery, labels, text, sprite sheet, animation frames, duplicate character, protagonist comparison or inset.
```
