# 코하쿠 여우불 v1

2026-11-12. PixelFX 커밋 `044e12a45dc9cc312cec50ee606dfc98afe5adc2`의 `fire/spirit-flame`을 시각 참조로 렌더한 뒤 작은 단일 여우불을 작성했다. 흰 심지에서 청보라 외곽으로 이어지는 네 가지 색과 위로 올라가는 불티를 사용한다.

- 40×44px, 16프레임, 16fps, 1초 반복. 피벗은 (20,34)다.
- [투명 시트](kohaku-fox-fire.png), [메타데이터](kohaku-fox-fire.json), [미리보기](preview.gif), [소스](kohaku-fox-fire.js), [라이선스](LICENSE).
- 재생성하려면 소스를 PixelFX 체크아웃의 `src/fx/fire/`에 복사하고 루트에서 `node tools/check.mjs fire/kohaku-fox-fire`와 `node tools/render.mjs fire/kohaku-fox-fire --sheet --no-actor`를 실행한다. 결과는 `records/fire/kohaku-fox-fire/`에 있다.
- 표창 소멸은 [PixelFX 소스](kohaku-fox-fire-pop.js)와 [시트](kohaku-fox-fire-pop.png)를 쓴다. 36×36px, 12프레임, 30fps 단발이다. 같은 검사와 렌더 명령에서 효과 ID를 `fire/kohaku-fox-fire-pop`으로 바꿔 재생성한다.
