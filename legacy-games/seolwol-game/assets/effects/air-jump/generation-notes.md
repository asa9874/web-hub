# 설월 이단점프 파동

- [PixelFX](https://github.com/patch-gg/pixelfx) 커밋 `044e12a45dc9cc312cec50ee606dfc98afe5adc2`의 페인터로 은보라 타원과 아래로 흩어지는 픽셀 파편을 그렸다. [PixelFX MIT 라이선스](../shuriken-impact/LICENSE).
- 투명 PNG는 68×36px 프레임 14장, 60fps, 피벗 (34,8)이다. 이단점프가 시작된 발 위치에 고정하며 일반 점프와 벽 점프는 각자의 기존 동작을 사용한다. 움직임 감소 설정에서는 파동을 숨긴다.

## 다시 내보내기

`air-step.js`를 해당 PixelFX 체크아웃의 `src/fx/impacts/seolwol-air-step.js`로 복사하고 PixelFX 루트에서 실행한다.

```sh
node tools/check.mjs impacts/seolwol-air-step
node tools/render.mjs impacts/seolwol-air-step --sheet --max 6
```

`records/impacts/seolwol-air-step/`의 PNG와 JSON을 이 폴더로 복사한다.
