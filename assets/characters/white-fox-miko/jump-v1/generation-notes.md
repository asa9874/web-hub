# 코하쿠 점프 v1

2026-11-12. 내장 이미지 생성 도구로 [Idle 기준 도트](../idle-animation-v1/idle-01.png)를 4열·2행에 복제한 참조를 편집했다. [생성 원본](generated-source.png)은 1536×1024다. 빗자루를 한 손으로 세워 쥔 채 도약하고, 정점에서 발을 모은 뒤 무릎을 굽혀 착지한다.

- 준비, 도약, 상승, 정점, 하강 2장, 접지, 대기 복귀의 8프레임이다.
- 256×384, 공통 앵커 (125,375), Idle과 동일한 게임 배율 68/335. 대기 첫 프레임의 팔레트로 통일하고 원본을 공통 크롭했다. 발 기준선 보정은 수직 이동만 사용했다. 마지막 프레임은 Idle과 픽셀이 같다.
- [시트](jump-right-sheet.png), [JSON](jump-right.json), [접촉 시트](jump-right-contact.png), [GIF](jump-right-preview.gif). GIF의 상승·하강 이동은 재생 확인용이다. 실제 게임 연결 시 상승·정점·낙하는 이동 상태에 맞춰 선택하고 접지 후 착지 프레임을 재생한다.
- 내보내기는 `python tools/sprite_pipeline.py normalize --input assets/characters/white-fox-miko/jump-v1/generated-source.png --seed assets/characters/white-fox-miko/idle-animation-v1/idle-01.png --out-dir .tmp/kohaku-jump-export --clip jump --frames 8 --columns 4 --cell 384 512 --crop 64 96 256 384 --size 256 384 --anchor 125 375 --durations 130,70,110,130,130,110,120,490 --alpha-threshold 128 --lock-last --no-loop`로 재현한다.

## 생성 프롬프트

```text
Edit the provided 1536x1024 transparent eight-cell pixel sprite template into an eight-frame JUMP for exactly the same young white fox shrine maiden Kohaku. Match the input's coarse pixel clusters, original palette, sprite size and distinct half-lidded amber eye, fluffy silver bob, pointed fox ears, side braid and red ribbon, white kimono with red trim and vermilion long hakama, white tabi sandals, ONE white fox tail, ONE straight upright broom held with ONE hand in front. Right facing side view throughout. Keep face and head proportions identical across the strip, body connected. The broom lifts with her hand as part of her sprite; keep its rigid shaft upright, bristles below the hand and beside her feet. No second broom, no ground and no marks.
Exact grid 4 columns by 2 rows, cells 384x512. Read left to right top row then bottom. Keep each sprite in cell-local x64–320 y96–480. Use a fixed body root around local x189. Foot baseline local y471 for ALL poses: keep lowest shoe close to this line even for midair poses; game engine moves the entire sprite up and down. Never move the whole sprite up in a cell for height, never resize frames. Body height changes only by crouch/knee tuck. 
1 light crouch, body 5–12 pixels lower, toes firmly planted, preparing to jump. 2 extended toe push off, front knee leading, broom rises slightly with her hand. 3 rising, both knees bent, rear heel drawn back, skirt and tail trail slightly downward. 4 apex tuck, both feet pulled in clearly beneath shorter crouched silhouette and knees bent, broom held beside body, head stable. 5 falling, legs extend downward, rear foot slightly back, tail and hem lift slightly in the airflow. 6 pre-contact, feet point toward ground, knees soften, broom straight. 7 grounded landing compression with both sandals down, head/body dip smoothly, cloth follows. 8 straightens back to the supplied neutral stance. No extreme arms, broom swings, speech, extra objects, motion streaks, dust, fake grid, lighting halo, or shadows. Crisp game sprites with genuine alpha everywhere outside figures.
```
