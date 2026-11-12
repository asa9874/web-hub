# 설월 한 장씩 번갈아 던지는 표창 v1

2026-11-12. 한 번 던질 때 완료 자세 한 장을 사용한다. [직전 버전의 마지막 프레임](../seolwol-throw-wide-v1/throw-02.png)을 그대로 첫 번째로 쓰고, 이를 6배로 키운 2칸 캔버스를 편집해 [높은 투척과 낮은 투척](generated-source.png)을 내장 이미지 생성 도구로 만들었다.

- 순서는 수평 → 높게 → 낮게 → 수평이다. 우클릭 단발, 예약, 연사 모두 실제 발사할 때 한 칸씩 진행한다. R은 첫 자세로 돌아간다.
- 제자리 비교판은 `/?map=training&throwMotion=wide`다. 입력이 처리되는 시점에 발사하며 각 완료 자세는 95ms 표시한다. 남은 회복 시간에는 대기 자세로 돌아가고 다음 발사까지의 간격은 기존 175ms다. 움직이거나 공중에서 시작하는 투척은 각 전신 시트를 쓴다.
- 96×96, 공통 앵커 (48,92), 우향 기준이다. 손끝은 순서대로 (30,-44), (27,-64), (24,-16)이다. 캐릭터 방향에 따라 x를 반전하고 실제 조준점으로 날린다.
- [게임 시트](throw-right-sheet.png), [메타데이터](throw-right.json), [세 자세 비교](throw-right-contact.png), [반복 GIF](throw-right-preview.gif). GIF는 읽기 쉽도록 자세 사이에 340ms 간격을 둔다.
- 두 추가 자세는 각 768×1024 셀의 (96,224,576,576)을 잘라 96×96으로 최근접 축소했다. `tools/sprite_pipeline.py normalize`에서 대기 첫 프레임을 팔레트 참조로, 알파 임계값 180과 발 앵커 (48,92)를 적용했다. 첫 번째는 기존 완성 PNG를 복사했다. 세 장을 왼쪽부터 한 행으로 배치한다.

## 생성 프롬프트

```text
Edit this exact transparent pixel sprite template with TWO new, visibly distinct completed shuriken release poses. The supplied repeated pose is the approved Seolwol horizontal throw, which is a design and scale reference. DO NOT reproduce the reference pose in either output. Preserve Seolwol's chibi silhouette scale, sharp coarse 6px pixel clusters, silver-lavender short hair and half-lidded purple eye, one upright and one folded rabbit ear, white shoulder drape with red crescent, large red waist bow, plum hakama, white tabi, dark sandals, and gold-tipped sheathed katana. Same right-facing profile, same cool expression, same palette. The two full-body poses are both the instant AFTER release, empty hands with clear wrist flick.
LEFT: high diagonal overhand release. An upright posture, front foot planted almost under the hip, rear heel slightly raised. Throwing upper arm raised next to the head, forearm pointing diagonally UP and RIGHT at about 40 degrees above horizontal. Open empty throwing fingers distinctly higher than the character's eye and clearly to the right of the face. Contrasting narrow stance and tall body. Keep both ears clear, throwing arm on the opposite/right side of the head. Other hand is at the belt.
RIGHT: low scooping release. A much lower center of gravity and wide braced stance with both knees bent, torso dipped forward. Throwing arm swings down and forward toward the right at 35 degrees below horizontal. Empty hand and fingers clearly visible well below the waist knot at knee height, separated from the hakama silhouette. Other arm tucked close to the body. Keep the boots grounded and eyes visible. Katana stays sheathed behind the hip, away from the throwing hand.
Layout: preserve transparent 1536x1024 canvas, two cells each 768x1024. Both characters are contained in the same cell-local x96..672 y224..800 box, centered around root local x384 and soles on common global y776. Same body proportions and shared scale as input; low pose may be shorter by crouching. Do not enlarge the head or rescale each figure to fit. Same exact hand-pixel rendering quality. One completed pose per slot. Exactly two figures, no additional frames, text, ground, shadow, speed lines, swish, or projectile. Genuine transparent alpha.
```
