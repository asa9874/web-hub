# 분홍 머리 토끼 NPC — 초상화 시안

## 현재 설정집 등록

2026-11-06. 사용자 작명 위임에 따라 이름을 **모모**로 정했다. 설정집에 성격·외형·말투, 배경 이야기 초안, 승인된 전신·기본 및 웃음 초상화·v1 도트·키 비교와 새 캐릭터 설정화를 연결했다. 대화 UI에서도 모모라는 이름을 공유한다. 설정화의 참조와 최종 프롬프트는 `momo-design-sheet-v1-notes.md`, 인물 기록은 `docs/characters/momo.md`에 있다. 대기는 6프레임·2.8초 반복으로 제작해 마을과 설정집에 연결했다. 제작 프롬프트와 정규화 기록은 idle-v1/generation-notes.md에 있다. 걷기도 8프레임·0.8초 반복으로 제작해 설정집에 연결했으며 현재는 팔 움직임을 줄인 v2를 사용하며 제작 기록은 walk-v2/generation-notes.md에 있다. 마을에서는 현재 지점 주변 x=375~435에서 대기와 걷기를 자율 전환한다. 두 대화 방식 모두 이동을 멈추며 대화 종료 후 재개한다. 달리기·점프는 아직 제작 전이며 설정집에 상태를 표시한다. 아래 기록은 각 시안 제작 당시의 이력이다.

## 현재 선택된 기본 도트

2026-11-06 사용자 요청으로 얼굴 수정본 v2를 롤백했다. 현재 기본 인게임 도트는 **`idle-right-v1-64x96.png`**, 메타데이터는 `idle-right-v1.json`이다. 후속 애니메이션은 v1을 기준 프레임으로 사용한다. v2 파일은 미사용 시안으로 보관한다. 초상화와 전신 일러스트는 이번 롤백 대상이 아니다.

같은 날 v1을 마을 등불 골목 찻집 앞 x=405, 지면 y=304에 배치했다. 실제 크기 62px, 프레임 64×96, 발 기준 (32,92), 배율 1을 유지하며 마을 조명과 바닥 그림자를 적용한다. 최초 배치는 정적인 기본 도트 한 장이었으며, 이후 이 도트를 기준으로 만든 idle-v1의 6프레임 대기 애니메이션으로 확장했다.

2026-11-06. 이름 미정. 사용자 콘셉트: 분홍 머리, 덧니가 매력적인 밝고 장난기 많은 토끼수인 소녀. 설월보다 작은 키. 이번 요청 범위는 초상화 한 장이다.

- 생성: 내장 image_gen 도구. CLI/API 대체 경로 사용 안 함.
- 파일: `portrait-v1.png`. 투명 배경 원본 보존.
- 설정집 등록, 전신 설정화, 인게임 스프라이트와 애니메이션은 후속 작업.

## 최종 생성 프롬프트

```text
Use case: stylized-concept.
Asset type: ONE square 1:1 anime illustration portrait for the dialogue window and character codex of a high-quality 2D side-scrolling fantasy game.

Create a new, appealing named NPC: a petite, short-statured rabbit-eared girl with fluffy pink hair, a charming little fang, and a bright, mischievous personality. She belongs to an old Japanese-style beastfolk village with a lantern-lit night market. Her face and body are completely human except for her two rabbit ears. Her design should feel like a memorable main supporting character in a polished anime action game.

Composition: a single chest-up portrait, slightly turned in three-quarter view toward the viewer, lively subtly tilted head, generous space so BOTH complete rabbit ears and hair silhouette fit comfortably inside the square. The face is the focal point and should remain readable as a small dialogue portrait. One character only, no inset panels, no full body, no lettering.

Appearance: youthful small soft face, lively large honey-amber eyes, expressive mischievous eyebrows, subtle rosy cheeks. A confident playful open smile with ONE small pointed upper canine just visible at one corner, cute and natural rather than a vampire mouth. Both eyes open and engaged with the viewer. Fluffy peach-pink layered bob at shoulder level, cherry-pink shadow accents, slightly tousled bangs framing both eyes, two small low side bunches tied with dark teal cords. Two soft pink-furred rabbit ears, cream-pink inner fur, perked up at charming slightly different angles, one tip lightly curling. Distinctively energetic and cheerful.

Outfit: modest practical old-Japanese fantasy village clothing, ivory kimono-style crossed collar, muted coral-pink short haori, deep teal collar trim and ties, a little apricot neck scarf, a small dark teal ribbon and brass bell at one hair tie. Restrained tiny plum-blossom embroidery on the haori. Clear simple color blocks that can later translate to a 64x96 game sprite. Everyday adventurous village girl, relaxed small shoulders, petite frame.

Style: premium anime-style 2D game character concept illustration, elegant crisp fine lineart, attractive Japanese anime facial design, clean cel-shaded rendering with soft controlled secondary shadows, polished hair highlights, high clarity, consistent anatomy. Warm pale skin, pink hair, coral and ivory clothing with dark teal accents. Gentle warm key light and subtle cool edge light, no heavy colored glow. Fully clothed age-appropriate design, focus on facial charm and personality.

Isolated portrait with genuinely transparent background. No scenery, no text, no labels, no watermarks, no decorative frame, no other character. No pixel art, no photorealism, no 3D, no chibi mascot proportions, no extra ears, no duplicate features, no cropped rabbit ear tips.
```
