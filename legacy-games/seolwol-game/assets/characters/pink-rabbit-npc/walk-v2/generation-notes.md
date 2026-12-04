# 모모 걷기 v2 — 팔 움직임 축소

2026-11-06. 사용자가 오른손·팔의 움직임이 부자연스럽다고 지적하여, 내장 image_gen 도구로 기존 걷기 8프레임 전체를 한 번에 수정했다.

- 두 팔을 몸 옆에 내려 손을 허리 아래에 두고, 팔의 큰 앞뒤 흔들림과 손이 앞으로 올라오는 자세를 줄였다. 손과 소매 형태를 프레임 사이에서 안정적으로 유지하도록 요청했다.
- 걷기 8단계와 100ms씩 총 0.8초 반복, 64×96 규격, 발 앵커 (32,92), 기존 30색 팔레트와 이진 알파를 유지한다.
- 기존 v1은 보관하고 `src/game/npcAssets.ts`의 현재 걷기 참조를 이 폴더의 v2로 변경했다. 대기 애니메이션은 변경하지 않았다.
- 인게임 스트립: `walk-right-sheet.png`. 메타데이터: `walk-right.json`. 개별 프레임: `walk-01.png`~`walk-08.png`.
- 미리보기: `walk-right-preview.gif`와 투명 APNG `walk-right-preview.png`. 프레임 비교: `walk-right-contact.png`.
- 참조 및 정규화: `.tmp/build-momo-walk-arm-reference.py`, `.tmp/normalize-momo-walk-v2.py`. 원본: `.tmp/momo-walk-v2/walk-generated.png`.
- 설정집의 좌우 재생과 프레임 전환, Phaser 실제 좌우 이동 및 발 기준선을 검증했다. 수정 영상: `recordings/momo-walk-v2.mp4`.

## 최종 수정 프롬프트

```text
TARGETED ANIMATION CORRECTION of the attached transparent 8-frame pixel-art walking sheet. The ONLY requested design change is to make the arms and hands very quiet, natural, and consistent. Preserve the exact existing eight walking phases, feet/legs/hakama hem, head/face/ears/hair, body height, palette and facing direction. Do not redesign the character or gait.

CRITICAL ARM FIX: in EVERY frame, BOTH arms hang relaxed down alongside the torso, almost like the original standing idle pose, with only a VERY TINY pendulum motion of at most ONE native pixel relative to the torso (4 output pixels). Especially the RIGHT HAND / forward visible arm must NOT pump upwards, punch forward, flap, bend sharply, cross the waist, switch sides, grow or shrink. No big fists. Keep the same small relaxed hand shape and the same sleeve length and elbow location in all 8 frames. Shoulders remain low. Wrist stays just below the waist beside the upper thigh, fingers pointing down. Forearm nearly vertical with a very slight natural elbow bend, always physically connected to shoulder and sleeve. The far arm is mostly behind the body, only a small consistent part visible beside the other hip, never projecting in front of the chest. Arm motion should be barely noticeable, so the WALK reads primarily through the alternating LEGS. Preserve the body bob; arms follow the torso as one connected structure. Remove all the existing exaggerated forward-raised hand poses.

STRICT PRODUCTION LAYOUT: image exactly 1536x1024 RGBA transparent, exactly eight frames in 4 columns by 2 rows reading order. Each cell 384x512. In each cell the 64x96 native frame is shown at EXACT 4x integer scale, positioned x=64,y=96, foot-contact baseline y=464. Keep character size and root identical to reference. Same chunky 4x4 pixel clusters and same limited pink/teal/ivory palette. No smooth anti-aliasing, no gradients, no added details, no text/labels/grid/scenery/effects/shadow/glow. Genuine transparent background. Whole ear tips and feet visible.

Character identity must remain the exact same small pink-haired rabbit girl with asymmetric rabbit ears, gentle amber eye, coral haori, ivory sleeve cuffs, teal pleated hakama and tiny teal shoes. Change ONLY arm/sleeve/hand poses. Keep the LEG motion and each shoe position in the corresponding frame as close to pixel-identical as possible. Preserve seamless 8-frame walk loop.
```
