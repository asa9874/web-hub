# 코하쿠 꼬마 여우령 달리기

2026-11-12. PixelFX 커밋 `044e12a45dc9cc312cec50ee606dfc98afe5adc2`에서 다리 네 개의 발 위치를 포즈별로 잡고 몸과 꼬리를 청보라색 다각형으로 그렸다. 앞발 접지, 뒷발 밀기, 공중에서 다시 몸을 펴는 순서로 반복한다.

- 우향, 80×48px, 8프레임, 16fps, 0.5초 루프. 발 기준점은 (40,40)이다.
- [투명 시트](kohaku-fox-spirit-run.png), [메타데이터](kohaku-fox-spirit-run.json), [GIF](preview.gif), [PixelFX 소스](kohaku-fox-spirit-run.js), [라이선스](LICENSE). GIF의 바닥선은 움직임 확인용이다.
- 소스를 PixelFX 체크아웃의 `src/fx/critters/`에 복사하고 `node tools/check.mjs critters/kohaku-fox-spirit-run`, `node tools/render.mjs critters/kohaku-fox-spirit-run --sheet --no-actor`를 실행해 다시 내보낸다.
