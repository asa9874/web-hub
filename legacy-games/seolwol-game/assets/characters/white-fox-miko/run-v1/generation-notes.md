# 코하쿠 달리기 v1

달리기 리듬을 다듬은 후속본은 [v2](../run-v2/generation-notes.md)다.

2026-11-13. 내장 이미지 생성 도구로 [Idle 기준 도트](../idle-animation-v1/idle-01.png)를 4열·2행에 배치한 참조를 편집했다. [생성 원본](generated-source.png)은 1536×1024다. 걷기보다 보폭을 크게 잡고, 하카마와 꼬리는 뒤로 흐르며 빗자루는 한 손으로 세워 든다.

- 우향 8프레임, 0.5초 반복. 프레임 시간은 70·65·60·55ms를 두 번 사용한다.
- 각 셀의 (64,96)부터 256×384를 공통 크롭한다. 알파 128 이상을 불투명으로 처리하고 첫 행은 아래로 2px, 둘째 행은 1px 옮긴다. 접지 프레임의 발 앵커 (125,375)를 맞추고 공중 프레임의 발 높이는 유지한다.
- 걷기와 동일하게 최초 도트의 불투명 RGB 분포와 원본 기준 128색 팔레트를 적용한다. 게임 표시 배율은 68/335다.
- [투명 시트](run-right-sheet.png), [메타데이터](run-right.json), [접촉 시트](run-right-contact.png), [반복 GIF](run-right-preview.gif). 달리기 에셋이며 보스 이동과의 연결은 별도다.

## 생성 프롬프트

```text
Edit this transparent template into an eight-frame right-facing RUN cycle of the exact same young fox shrine maiden Kohaku. Strictly retain chunky pixel clusters, palette, half-lidded amber eye, silver bob, red braid ribbon, pointed white ears, red hakama, white and red kimono, red strapped sandals and one white tail. She carries her single broom upright by the same hand in front, bristles lifted above the feet; straight rigid shaft, quiet grip and no swinging. Head attached to neck, consistent head size. Full side view looking RIGHT all frames. Make it an actual RUN, brisk wide stride with very distinct knees and sandals readable below the hem and clear airborne poses. Torso leans forward a little, hem trails and fans back, white tail bobs a little. Keep this a small elegant girl, not a redesign.
1536x1024 exact template layout, four columns two rows each 384x512. Every figure entirely within local x64..320 y96..480, hips centered at x189, nominal feet line y471. Keep scale roughly 335px ear-to-sole. Frames 1–4 top row, 5–8 bottom row: 1 near leg reaching forward making contact, far leg kicked far behind; 2 weight on front foot, far heel lifts high behind; 3 near leg pushes backward beneath body while far knee drives forward; 4 both feet airborne with far knee forward and near foot trailing; 5 far foot reaches forward and contacts, near leg kicked far behind; 6 far leg supports while near heel lifts behind; 7 far leg pushes backward and near knee comes forward; 8 both feet airborne with near knee forward and far foot trailing, smoothly back to frame 1. Show genuine staggered leg motion, alternate front and back legs with shade separation. The feet in airborne poses visibly lift above floor, do not plant broom on floor. True RGBA transparency, no backgrounds, text, borders, shadows, props besides broom, trails or effects.
```
