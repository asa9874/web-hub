# 분홍 머리 토끼 NPC — 초상화 수정본

2026-11-06. 최신 사용자 방향: 설월 초상화처럼 오른쪽을 향하는 차분한 3/4 상반신 구도. 장난기보다 순하고 순수한 표정. 분홍 머리와 작은 덧니, 기존 복장과 색상 유지.

- 결과: `portrait-v2.png`, 정사각형·투명 배경. v1은 보존했다.
- 방식: 내장 image_gen 편집 도구.
- 편집 대상·정체성 참조: `portrait-v1.png`.
- 구도·화풍 참조: `../rabbit-samurai-portrait.png`.
- 후속 설정집 등록 시 v2를 최신 시안으로 사용한다. 이번 요청에서는 초상화만 수정했다.

## 최종 편집 프롬프트

```text
Edit the pink-haired rabbit girl's portrait using the two supplied images with STRICTLY SEPARATE ROLES.
IMAGE 1 is the EDIT TARGET and identity/outfit reference: retain this pink-haired NPC, her pink bob and short low tied side bunches, two pink rabbit ears, amber eyes, small canine tooth, ivory and coral kimono/haori, deep teal ties, apricot neck scarf, brass bell and blossom embroidery.
IMAGE 2 is the STRICT PORTRAIT COMPOSITION, CAMERA ANGLE, and rendering-style reference: Seolwol's existing game portrait. Do not copy Seolwol's identity, hair color, clothing or expression.

PRIMARY CHANGE A — MATCH IMAGE 2'S COMPOSITION:
Recompose the pink girl into the same quiet, upright right-facing three-quarter bust pose as Image 2. Her torso and face both turn toward SCREEN RIGHT, with the nearer shoulder in the foreground, head upright without the playful sideways head tilt. The face should be at a very similar location and scale within the square as Image 2, with the upper torso anchored to the bottom edge and the ears filling the upper portion. Show the near amber eye clearly, the far eye naturally partially hidden by the nose/profile angle. Her gaze is gently directed to the right rather than directly addressing the viewer. This is a coordinated companion portrait for the exact same game's dialogue UI. Preserve a square 1:1 canvas with both entire ear tips visible and a small safe margin.

PRIMARY CHANGE B — GENTLE INNOCENT PERSONALITY:
Make her look sweet, pure-hearted, trusting and gentle. Soften the eye shape into kind rounded amber eyes, relaxed low gently curved eyebrows, delicate soft cheeks and a tiny natural blush. Replace the broad open teasing grin with a SMALL softly parted warm smile, only the tiniest single fang tip barely peeking naturally. Relaxed modest shoulders and quiet friendly posture. Avoid a smug, sly, teasing, flirtatious or mischievous expression. Keep her youthful petite appearance and charm, fully clothed and age-appropriate.

Maintain this NPC's established pink/coral/ivory/teal colors, hair ornaments, scarf, simple clothing design, and human facial anatomy with rabbit ears only. Match Image 2's crisp fine anime linework and clean restrained cel shading, less glossy and less volumetric than Image 1. Professional 2D anime game portrait illustration.

Exactly ONE pink-haired character in the final image. No Seolwol beside her, no comparison panels, no text, no labels, no background scenery. Genuine transparent background, preserving alpha. No extra limbs, duplicate ears or extra accessories, no cropped ear tips.
```
