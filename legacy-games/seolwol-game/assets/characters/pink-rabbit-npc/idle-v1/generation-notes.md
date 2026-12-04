# 모모 대기 애니메이션 v1

2026-11-06. 내장 image_gen 도구로 전체 6프레임을 한 번에 편집 생성했다. 사용자가 롤백으로 선택한 `../idle-right-v1-64x96.png`를 기준으로 하며, 새 얼굴 시안 v2는 사용하지 않는다.

## 출력과 정규화

- 인게임: `idle-right-sheet.png`, 투명 384×96, 64×96 프레임 6장.
- 메타데이터: `idle-right.json`. 발 기준 (32,92), 배율 1, 실루엣 높이 62px.
- 재생 시간: 1,350 / 260 / 180 / 100 / 260 / 650ms, 합계 2.8초 반복.
- 첫 프레임과 마지막 프레임은 승인된 기본 도트와 픽셀 단위로 동일하다.
- 전체 스트립에 같은 4:1 최근접 축소를 적용하고 기존 30색 팔레트, 이진 알파로 정리했다. 각 프레임은 같은 발 기준선에 정렬한다.
- `idle-right-preview.png`는 투명 APNG, `idle-right-preview.gif`는 어두운 배경의 4배 확대 반복 미리보기다. `idle-right-contact.png`는 프레임 비교용이다.
- 생성 원본은 `.tmp/momo-idle/idle-generated.png`, 재현용 참조 생성 및 정규화 스크립트는 `.tmp/build-momo-idle-reference.py`, `.tmp/normalize-momo-idle.py`에 보관했다.
- 마을과 설정집은 같은 스트립과 프레임 시간을 공유한다. 마을 일시정지 시 멈추며 설정집에서 별도로 재생·일시정지·한 장씩 보기·방향·속도 조절이 가능하다. 그림자는 현재 프레임의 실루엣을 사용한다.

## 최종 생성 프롬프트

```text
Edit the supplied transparent six-slot reference canvas into ONE production game animation sprite sheet for MOMO, the SAME small pink-haired rabbit-girl already present in every slot. This is an asset edit, NOT a new character design. Keep the canvas exactly 1536 x 1024 pixels, transparent RGBA. Exactly SIX frames, three columns by two rows in reading order, each cell 512x512. No labels, no grid, no text, no effects, no shadow or floor. Each character must stay at the exact same position and native pixel density as its corresponding reference copy.

STRICT identity: child-sized gentle rabbit girl, pink fluffy bob/short side bunches, long asymmetric pink rabbit ears, upright front ear and bent rear ear, small amber eye in profile, calm tiny smile, coral-pink haori with ivory sleeves and collar, apricot scarf, teal pleated hakama, tiny pale ankles and dark teal shoes. Face and body human except rabbit ears. Facing RIGHT, same mostly side-on posture as reference. Maintain the original 26x62-native-pixel silhouette and 4x nearest-neighbor presentation. No taller body, no new back appendage, no tail, no extra hair, no backpack, no weapon, no new limb. No turning, walking or arm waving.

Animation: extremely subtle calm IDLE breathing loop with a single soft blink. BOTH FEET remain precisely fixed in the same place in all six frames. Knees/skirt base stay stable; whole head and hair move together, always attached to neck. Breathing changes upper body height by at most ONE native pixel (4 output pixels), ears/hair tips sway only 1 native pixel.
Frame 1 top-left: exactly original reference neutral pose and open eye, unchanged.
Frame 2 top-middle: gentle start of inhale, upper chest/head lifted together a tiny bit, ear tip subtly follows.
Frame 3 top-right: fullest gentle inhale only ONE native pixel above neutral, soft half-closed eyelid, shoulders relaxed.
Frame 4 bottom-left: same attached head/neck pose, eye softly closed in a brief natural blink, no other facial redesign.
Frame 5 bottom-middle: eye opens, exhale softly returning to base, relaxed sleeve/hair tip follows.
Frame 6 bottom-right: returns to the EXACT first pose so looping has no jump.

Crisp hand-placed pixel clusters, same limited palette as the reference, flat 2-3 shades per material, uniformly blocky 4x4 pixels. No antialiasing, no gradients, no painterly detail, no rounded high-resolution outlines. Preserve the tiny character size in the spacious slots and keep full ear tips and feet visible. TRANSPARENT background.
```
