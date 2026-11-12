# 코하쿠 직선 파란 여우불

2026-11-12. PixelFX 커밋 `044e12a45dc9cc312cec50ee606dfc98afe5adc2`에서 수평 투사체를 제작했다. 밝은 둥근 심지와 뒤로 갈라지는 파란 꼬리를 다섯 색의 도트 다각형으로 그렸다.

- 우향, 64×24px, 10프레임, 20fps, 0.5초 루프. 불덩이 중심 피벗은 (47,12)다. [미리보기](preview.gif)의 직선 이동은 시트의 반복 동작을 확인하기 위한 것이다.
- [투명 시트](kohaku-blue-bolt.png), [메타데이터](kohaku-blue-bolt.json), [PixelFX 소스](kohaku-blue-bolt.js), [라이선스](LICENSE).
- 소스를 PixelFX 체크아웃의 `src/fx/fire/`에 복사하고 `node tools/check.mjs fire/kohaku-blue-bolt`와 `node tools/render.mjs fire/kohaku-blue-bolt --sheet --no-actor`를 실행해 다시 내보낸다.
- [영혼 화염 폭발 시트](kohaku-soul-burst.png)는 120×120px, 16프레임, 30fps다. [PixelFX 소스](kohaku-soul-burst.js)의 흰 섬광과 휘어진 불꽃 열네 갈래가 원형으로 퍼진다. 재생성할 때 위 명령의 ID를 `fire/kohaku-soul-burst`로 바꾼다.
