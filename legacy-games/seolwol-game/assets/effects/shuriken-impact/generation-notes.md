# 표창 충돌 도트 효과

- 2026-11-10에 [PixelFX](https://github.com/patch-gg/pixelfx) 커밋 `044e12a45dc9cc312cec50ee606dfc98afe5adc2`의 렌더러로 제작했다. `impacts/ricochet`의 지면 분진과 `status/bleeding`의 핏방울을 비교하고, 표창에 맞게 작은 단발 효과 두 가지를 작성했다.
- `shuriken-dust.js`는 PixelFX의 `Particles`로 낮게 퍼지는 먼지와 흩어지는 모래알을 그린다. `shuriken-blood.js`는 PixelFX의 페인터·팔레트 도구로 피 몇 방울이 맞은 쪽으로 짧게 튀고 사라지게 그린다.
- 게임은 투명 PNG와 JSON을 불러온다. 60fps에서 먼지는 36×24px·19장·피벗 (18,19), 핏방울은 48×32px·16장·피벗 (24,15)이다. 마지막 프레임은 투명하다.
- PixelFX 렌더러와 파티클 도구의 [MIT 라이선스](LICENSE)를 보존했다. 파티클 도구는 Sprite Fusion의 Hugo Duprez 코드에서 유래했다. [PixelFX 원본 고지](https://github.com/patch-gg/pixelfx/blob/044e12a45dc9cc312cec50ee606dfc98afe5adc2/NOTICE.md).

## 다시 내보내기

PixelFX 체크아웃을 위 커밋에 맞추고, 이 폴더의 두 JS 파일을 체크아웃의 `src/fx/impacts/`에 복사한다. PixelFX 루트에서 아래 명령을 실행한다.

```sh
node tools/check.mjs "impacts/shuriken-*"
node tools/render.mjs "impacts/shuriken-*" --sheet
```

`records/impacts/shuriken-dust/`와 `records/impacts/shuriken-blood/`에서 각각 PNG·JSON을 복사한다. `contact.png`로 시안을 확인한다.
