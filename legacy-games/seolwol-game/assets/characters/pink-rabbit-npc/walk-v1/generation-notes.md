# 모모 걷기 애니메이션 v1

현재 선택: 팔 움직임을 줄인 `../walk-v2/`를 사용한다. 이 폴더는 초기 걷기 시안 보관용이다.

2026-11-06. 내장 image_gen 도구로 전체 8프레임을 한 번에 편집 생성했다. 승인된 `../idle-right-v1-64x96.png`를 4열·2행 투명 참조 캔버스에 배치하고 같은 인물·얼굴·팔레트·체격을 유지했다.

- 인게임 스트립: `walk-right-sheet.png`, 투명 512×96, 프레임 64×96 8장.
- 메타데이터: `walk-right.json`. 발 기준 (32,92), 각 프레임 100ms, 0.8초 반복, 권장 이동 속도 48px/초.
- 가까운 발 접지 → 내려앉기 → 반대 발 통과 → 밀어내기 → 반대 발 접지의 두 걸음 주기. 팔과 옷자락이 번갈아 움직인다.
- 전체 스트립에 같은 4:1 최근접 축소를 적용하고 승인된 30색 팔레트와 이진 알파로 정리했다. 발 기준선은 92px, 실루엣 높이는 61~62px다.
- 걷기 접지 자세가 필요하므로 첫 프레임을 서 있는 대기 프레임으로 덮어쓰지 않았다. 기존 대기와 원본 도트는 유지한다.
- `walk-right-preview.png`: 투명 APNG. `walk-right-preview.gif`: 어두운 배경의 4배 확대 반복 미리보기. `walk-right-contact.png`: 프레임 비교용.
- 참조 생성과 정규화 스크립트: `.tmp/build-momo-walk-reference.py`, `.tmp/normalize-momo-walk.py`. 생성 원본: `.tmp/momo-walk/walk-generated.png`.
- 설정집의 모모 동작 탭에서 대기·걷기를 전환하며 재생·일시정지·한 장씩 보기·방향·속도 조절을 지원한다. 마을의 모모는 기존 대기를 유지한다.
- 별도 Phaser 미리보기에서 실제 좌우 이동과 8프레임 반복, 64×96 규격, 고정 발 기준선을 검증했다. 영상: `recordings/momo-walk-v1.mp4`.

## 최종 생성 프롬프트

```text
Edit the attached 8-slot sprite reference into a complete EIGHT FRAME WALK CYCLE for exactly the SAME character MOMO. This is a transparent pixel-art GAME ASSET edit, NOT a redesign or illustration. Produce ONE image exactly 1536x1024 RGBA with 4 columns by 2 rows in reading order. Each slot is exactly 384 pixels wide and 512 pixels tall. The reference is eight identical approved idle sprites; replace each pose with its assigned walking phase.

MANDATORY CHARACTER CONSISTENCY: tiny child-sized gentle rabbit girl, fluffy pink short bob/short side bunches, one upright pink rabbit ear and one bent ear, small open amber eye and tiny calm smile, coral pink haori, cream collar and sleeve cuffs, apricot scarf, teal pleated hakama, short pale lower legs, dark teal small shoes. Human anatomy except ears. Preserve the original face, round head, short neck, small kid body, original outfit colors and chunky clusters. Do not grow longer legs or taller torso. Keep the same roughly 62 native pixel tall character including ears. All eight frames face RIGHT in strict side view with the one original eye visible; do not rotate toward camera. No extra ears, tail, scarf ends on back, extra hair, weapons, bags, effects or text.

PIXEL GRID: native 64x96 character frame enlarged EXACTLY 4x nearest neighbor to 256x384, placed at x=64,y=96 inside each slot. Native pixel should correspond to a chunky square of about 4x4 output pixels. Same shared scale and root in all eight slots, body center fixed in place, shoe contact ground line at y=464 inside each slot. Both ear tips and feet entirely visible. No smooth shading or anti-aliasing. No tiny noise. Same controlled palette as reference.

MOTION: natural, readable, short-stride WALK, not running, hopping, shuffling or idle. Eight different sequential frames spanning a full TWO-STEP cycle. Clear alternating near/far leg positions and opposite arm swing; the teal hakama must open/swing in two pleated leg masses so the step is readable, without turning into a short skirt. Small hands relaxed beside hips. No raised waving hands. One foot always supports her; no airborne frames. Body bob only 1-2 native pixels, with head and neck moving together, never detached.
1 top-left CONTACT A: near leg forward RIGHT heel contacting ground, far leg back LEFT toe leaving ground, arms opposite legs. Modest full stride, feet separated horizontally.
2 top-second DOWN A: weight settles on front near foot, knees soften, far rear foot begins lifting to pass under.
3 top-third PASS A: near support foot under body, far knee/foot moving forward past it; feet overlap horizontally but far foot is clearly raised.
4 top-right UP A: near support heel rises, far leg extends forward for next contact; torso rises one pixel.
5 bottom-left CONTACT B: opposite stride, far leg forward RIGHT heel, near leg back LEFT toe; opposite arm swing and pleat shapes from frame 1.
6 bottom-second DOWN B: weight settles on far front foot, near rear foot lifts.
7 bottom-third PASS B: far support foot under body, near knee/foot passes forward raised.
8 bottom-right UP B: far heel rises, near leg extends into frame 1 contact. Seamlessly loop 8 back to 1.

Keep the hair, ears and scarf small secondary follow-through by 1 native pixel, no long floppy appendages. Upper-body identity must remain stable across all frames. The result must clearly walk when cycled at 10 frames/sec and remain visually compatible with the exact idle seed. Transparent background with genuinely empty alpha, no glow, no backdrop, no ground shadow, no grid, no labels.
```
