# 설월 돌진 파동

- [PixelFX](https://github.com/patch-gg/pixelfx) 커밋 `044e12a45dc9cc312cec50ee606dfc98afe5adc2`의 페인터로 은보라 파동과 뒤로 흐르는 도트 조각을 제작했다. [PixelFX MIT 라이선스](../shuriken-impact/LICENSE).
- 시트는 투명 PNG와 JSON으로 저장한다. 60fps, 80×64px, 15프레임, 피벗 (44,32)이다. 몸 중심에서 돌진 방향으로 회전하며, 끝에서는 작은 파동을 접점에 배치한다. 캐릭터 잔상은 현재 스프라이트 프레임에서 게임 중에 생성한다.

## 다시 내보내기

`dash-burst.js`를 해당 PixelFX 체크아웃의 `src/fx/impacts/seolwol-dash-burst.js`로 복사한다. PixelFX 루트에서 실행한다.

```sh
node tools/check.mjs impacts/seolwol-dash-burst
node tools/render.mjs impacts/seolwol-dash-burst --sheet
```

`records/impacts/seolwol-dash-burst/`의 PNG·JSON을 이 폴더로 복사한다.
