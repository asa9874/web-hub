# MINT & MOON — PixelFX Spell Rebuild

Phaser 3.90 + TypeScript + Vite로 실행하는 독립 2D 보스전입니다. React나 web-hub 의존성이 없습니다.

2026-11-02의 후속 요청에 따라 **기존 보스 공격을 전부 폐기**했습니다. 앞선 그래픽 교체의 전투 보존 제한은 해제됐습니다. 기본 보스전의 5개 발사기와 연구소의 18개 공격 함수, 적 탄환 그래픽, 위험 영역 렌더러와 판정 코드를 새 PixelFX 주문 체계로 교체했습니다. 플레이어 이동·점프·대시·입력·기본 능력 설정과 캐릭터 원본은 유지했습니다.

- 새 주문18종: 서리빗, 거울의 호흡, 겨울의 창, 서리 성소, 용광로, 불씨, 낙뢰, 전압, 불파도, 공허, 성광, 석왕, 태양창과 대관식
- 보스전과 실험실이 같은 주문 데이터·런타임·판정을 사용
- 실제 창 몸체의 캡슐, 빈 중심이 안전한 환형, 연속 원·선분·둥근 모서리 사각형 충돌
- 개별 예고 → 경로 고정 → 실제 발사/발동 → 무해한 잔광 → 회복
- 새 PixelFX 주문 시트17종, 원소 탄환48프레임, 실제 시뮬레이션으로 만든18개 미리보기
- 패링·명중·피격·보스 응축·페이즈·격파 효과 교체
- 실험실0.25배속에서 단발 입력이 소실되던 문제 수정

[교체 보고서](docs/PIXELFX-SPELLS-V2.md)

GitHub에는 실행 소스, 게임 에셋, PixelFX 원본·라이선스와 재현용 테스트 fixture를 포함합니다. `node_modules`, `dist`, 폐기한 구형 그래픽, 로컬 검증 화면·영상(`artifacts`)은 제외합니다. 보고서의 `artifacts` 링크는 원래 작업 PC의 검증 기록이며, 테스트를 실행하면 새 검증 산출물이 생성됩니다.

## 실행

`start-game.cmd`를 더블클릭하거나 프로젝트 폴더에서 실행합니다.

```powershell
npm ci
npm run dev -- --open
```

메뉴에서 보스전 또는 패턴 연구소를 선택합니다. 연구소는 자유 연습/실전, 난이도·시드·배속·반복, 단일/연속/복합 재생을 제공합니다. F3 보스전 메뉴에서도 새18종을 개별 선택할 수 있습니다.

| 키 | 동작 |
|---|---|
| A/D 또는 ←/→ | 이동 |
| Space | 2단 점프 |
| Shift | 지상/공중 대시 |
| Z 홀드 | 반유도 사격 |
| X | 금색 창 접촉 패링 |
| Esc / R / F3 | 일시정지 / 재시작 / 디버그 |

점선은 무해한 예고, 밝은 실선 내부는 활성 위험입니다. 보스의 금색 창만 패링할 수 있으며, 일반 주문은 이동·점프·대시로 피합니다. 창의 흐릿한 꼬리는 장식이고 밝은 몸체가 실제 판정입니다.

```powershell
npm run build
npm run preview -- --open
npm test
npm run test:browser
node tests/production.mjs
```

브라우저 검증은 Playwright Chromium을 사용합니다. 새 환경은 `npx playwright install chromium`이 필요하며 `CHROME_PATH`를 지정할 수 있습니다. `base: './'`로 하위 경로에 배포합니다.

## 아트 재생성

```powershell
node scripts/build-pixel-art.mjs
$env:SPELL_ROUND='3'
node scripts/build-spell-art.mjs
node node_modules/vite-node/vite-node.mjs scripts/build-spell-previews.ts
```

Node18+를 사용합니다. 이미지 생성 API·Python·외부 아트 도구는 필요하지 않습니다. 마지막 명령은 새 주문을 실제 실행하여 썸네일을 만듭니다.

원본은 `assets/pixel-source`, 주문은 `src/spells`, 공용 실행기는 `src/library`, 보스 어댑터는 `src/core/patterns.ts`, 표현 계층은 `src/pixel`에 있습니다. 게임용 파일은 `public/assets/pixel`과 그 하위 `spells`에 보존합니다. 배포에는 `dist/`만 있으면 됩니다.

PixelFX Skill과 vendored MIT 소스/NOTICE를 유지하며, 별도 라이선스의 Patch Pixel 폰트는 사용하지 않습니다.

## 검증 기록

단위91개, 전체 브라우저25개 및 후속 영향 검사에 통과했습니다. 적탄300발 실측은 평균60.00FPS입니다. 정확한 테스트·브라우저·성능 결과는 [보고서](docs/PIXELFX-SPELLS-V2.md)에 있습니다. 과거 픽셀 그래픽 교체 보고서의72개 테스트, 24개 브라우저 시나리오, 로직18파일 보존 주장은 **이전 작업의 기록**입니다. 이번에는 보스 공격과 판정을 의도적으로 교체했습니다.

폐기한 공격·렌더러·시각 전용 테스트는 `archive/attacks-v1`, 이전 일러스트는 `archive/graphics-v1`에 보관하며 빌드와 활성 테스트에서 제외합니다. 원본 `UI,UX디자인/bullet-hell-boss`는 수정하지 않았습니다.
