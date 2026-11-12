# 설월 제자리 표창 크게 던지기 v1

이 문서는 2프레임 시안 제작 기록이다. 현재 비교판에는 이 시안의 마지막 프레임을 첫 자세로 넣은 [완료 자세 3종](../seolwol-throw-release-v1/generation-notes.md)을 사용한다.

2026-11-12. 내장 이미지 생성 도구로 [생성 원본](generated-source.png)의 준비·발사 두 자세를 한 번에 만들었다. 기존 투척 시트는 캐릭터·도트 스타일 참조로, 대기 첫 프레임을 6배로 키운 2칸 캔버스는 크기와 바닥선 참조로 썼다.

- 두 프레임 모두 96×96, 발 앵커 (48,92), 실루엣 높이 80px다. 같은 크롭을 6분의 1 최근접 축소하고 대기 도트의 팔레트와 알파 경계에 맞췄다.
- 준비 80ms, 팔을 뻗는 발사 자세 95ms다. 표창은 발사 자세가 시작되는 순간 별도 투사체로 나온다. [JSON](throw-right.json)의 손끝 (30,-44)은 오른쪽 손의 외곽 픽셀을 기준으로 정했다. 왼쪽은 동일 좌표를 반전한다.
- [시트](throw-right-sheet.png), [두 자세](throw-right-contact.png), [반복 GIF](throw-right-preview.gif). GIF는 자세를 읽기 쉽게 600ms 대기 간격을 두고 10ms 단위에 맞춰 두 번째 자세를 100ms로 보여준다.
- 게임 확인 주소는 `/?map=training&throwMotion=wide`다. 제자리 우클릭에 적용하며 이동·공중 투척은 각 전용 시트를 쓴다. 설정집의 **표창 크게 던지기**에서도 볼 수 있다.
- 재내보내기는 프로젝트 루트에서 아래 명령을 실행한다. 이후 JSON의 `releaseFrame: 1`, `releaseTime: 80`, `releaseHand: {x: 30, y: -44}`, `projectileIncluded: false`를 복원한다.

```sh
python tools/sprite_pipeline.py normalize --input assets/characters/seolwol-throw-wide-v1/generated-source.png --seed assets/characters/seolwol-idle/idle-01.png --out-dir assets/characters/seolwol-throw-wide-v1 --clip throw --frames 2 --columns 2 --cell 768 1024 --crop 96 224 576 576 --size 96 96 --anchor 48 92 --durations 80,95 --alpha-threshold 180 --no-loop --overwrite
```

## 사용한 프롬프트

```text
Create a production two-frame pixel art animation of Seolwol doing a very fast, exaggerated shuriken toss. Image 1 is existing animation, strict design and coarse pixel cluster reference. Image 2 is the transparent 1536x1024 EDIT TARGET with two idle copies. Keep layout and pixel size. Replace them with exactly two strong contrasting poses. Same right-facing rabbit swordswoman, same height, silver-lavender bob, sleepy visible purple eye, one upright and one bent rabbit ear, white crescent shoulder drape, plum hakama, large red rear waist bow, sheathed katana with gold fittings, white tabi and dark sandals. Do not redesign. Match original chunky 6x6 logical pixel clusters, palette and compact proportions. Do not make higher resolution anime art.
LEFT: anticipation, compact strong silhouette. Back heel planted, knees slightly flexed, weight loaded back, torso coils away, near throwing elbow clearly bent and pulled behind torso, near hand drawn back just beside rear shoulder or ribs. Face remains looking to the right. Far hand stays near belt. No raised arm above head.
RIGHT: very large readable forward snap and held follow-through. Plant front foot, shift weight strongly forward, torso leans to the right, throwing shoulder rolls forward, same near arm fully extends in front at chest height, wrist flick and open visible fingers at far right. Clear continuous arm, normal anatomy, far hand stays near belt. Ears, shoulder drape and waist ribbon trail behind a little. Show a dramatic weight transfer and distinct body silhouette. Broom none, katana remains sheathed. This is a fast one-handed sidearm ninja throw.
Both frames share the template's root and ground line at global y776. Each 768-wide cell has an inner 576x576 content box (local x96 to 672, y224 to 800). Retain ~480px tall ear-to-feet silhouette and leave transparent margins. Frame 2 fingertips roughly local x600 at y500 to 530. Clean transparent RGBA outside characters. No shuriken or other thrown object in either frame, no effects, no shadow, no streak, no glow, no text or lines. Exactly two complete sprite poses.
```
