# 달그늘 사운드 인수인계

게임 사운드는 Phaser Sound Manager가 `public/audio/`의 로컬 파일에서 재생합니다. 효과음 WAV 42개, 환경음 루프 1개, 음악 루프 1개를 포함합니다. 두 루프는 Ogg와 MP3로 제공하며 브라우저가 지원하는 형식을 선택합니다. [라이선스 및 출처](public/audio/CREDITS.md)

ElevenLabs 사운드 생성에는 계정과 API 키가 필요합니다. 이번 오디오에는 공개 다운로드가 가능한 CC0 원본을 사용했습니다. [ElevenLabs 스킬 요건](https://github.com/elevenlabs/skills/tree/main/sound-effects)

## 재생과 비교

`npm run dev`로 실행한 후 같은 주소의 `/soundboard.html`을 엽니다. 배포 빌드에도 독립 페이지로 포함됩니다. 사운드보드에서 효과음의 테이크 번호를 고르면 피치와 볼륨 랜덤화 없이 동일한 설정으로 비교할 수 있습니다. `무작위`는 게임과 같은 샘플 선택과 변화를 적용합니다.

믹서의 UI, SFX, Ambience, Music은 현재 재생 중인 소리에도 적용됩니다. 변경한 볼륨은 같은 브라우저의 저장소에 기록되며 게임을 다시 열 때 불러옵니다. 게임은 첫 키 입력에서 배경음을 시작하고 `V`로 전체 음소거를 전환합니다. `M`은 월드맵 키입니다.

## 구현

- `src/audio/catalog.ts`에서 테이크 수, 기본 볼륨, 버스, 레이어 재생 지연, 큐별 중첩 제한과 우선순위를 편집합니다.
- `src/audio/SFXManager.ts`가 Phaser 사운드를 생성, 시작, 종료합니다. Web Audio에서는 네 개의 GainNode를 사용하며 슬라이더 값은 제곱해 진폭으로 변환합니다. 최대 12개 원샷 레이어와 배경 루프 2개가 재생됩니다. 용량이 부족하면 높은 우선순위의 큐가 낮은 우선순위의 큐를 레이어 단위가 아닌 재생 단위로 교체합니다.
- 다음 테이크는 직전 파일을 제외하고 고릅니다. 무작위 재생의 피치는 큐별 최대 ±48센트, 진폭은 최대 ±0.85dB를 변동합니다. 풋스텝과 착지는 움직임의 세기에 따라 볼륨이 달라집니다.
- 전사 마리오네트의 `knightRush`는 바람·대나무 휘두름·낮은 충격음을 겹치고, `knightCut`은 검격 발동 프레임에 날카로운 첫 충격·휘두름·저역·잔향을 0/12/25/65ms 간격으로 겹칩니다. 기존 가공 WAV를 재사용하며 새 원본 파일은 추가하지 않습니다.
- 마법사 인형의 `mageCharge`·`mageFire`·`mageBlast`는 각각 불꽃 응축, 빠른 발사, 폭파 시점에 재생합니다. 기존 바람·휘두름·명중의 저역·첫 충격·잔향 WAV를 겹치며 폭발에는 짧은 음악 감쇠를 적용합니다.
- 성녀의 `saintPrayer`·`saintLock`·`saintBeam`·`saintImpact`는 기도 시작·조준 고정·빔 낙하·지면 충격에 맞춰 기존 바람·휘두름·명중·잔향을 겹칩니다. 빔의 지면 도착에만 낮은 충격과 짧은 음악 감쇠를 줍니다.
- 엘리스의 `paperGather`·`paperUnfold`·`paperEvolve`는 2페이즈 응축·종이 세계 펼치기·세 인형의 시차 각성에 맞춰 기존 바람·휘두름·충격·잔향을 혼합합니다. 원본 WAV 추가 없이 전환의 각 타격 정지와 박자를 맞췄습니다.
- 월광부의 `moonSealCast`는 짧은 휘두름·바람·작은 첫 충격을 0/8/15ms 간격으로 혼합합니다. `moonSealHit`는 날카로운 봉인 파열·작은 저역·잔향을 0/12/37ms에 겹칩니다. 기존 가공 WAV를 재사용하고 230ms 연사에 맞춰 발사음 쿨다운 130ms·명중음 90ms·동시 최대 각 2회로 제한합니다. 지형 명중은 작은 강도로 재생하며 새 음원 파일은 추가하지 않았습니다.
- 명중과 피격의 첫 충격은 즉시, 저역은 14ms 뒤, 잔향은 39~40ms 뒤에 시작합니다. 결정타는 저역을 올리고 피치를 약간 낮춥니다. 음악의 일시적인 감쇠는 음악 슬라이더와 별도 노드에서 처리합니다. 히트스톱 동안에도 사운드 레이어는 오디오 시간으로 진행됩니다.
- `src/game/Arena.ts`에서 발 디딤 프레임, 점프 시작, 바닥 충돌, 휘두름, 적 체력 변화에 맞춰 큐를 호출합니다. 씬을 다시 시작할 때 남은 효과음은 정리하고 배경 루프는 이어갑니다. 브라우저의 Phaser HTML5 Audio 대체 경로는 재생별 볼륨을 사용합니다.

## 오프라인 재가공

검성의 `blackThunderLock`(전조), `blackThunderCharge`(각성), `blackThunderStrike`(낙하)는 기존 CC0 가공 WAV를 재사용합니다. 전조는 바람과 작은 전기성 충격, 낙하는 날카로운 어택·12ms 뒤 저역·35ms 뒤 지면 충격·65ms 뒤 꼬리를 겹칩니다. 낙하 큐 쿨다운은 200ms라서 660ms 간격의 다섯 타격이 빠짐없이 들립니다. 새 음원 파일은 없습니다.

Python 3, NumPy, FFmpeg가 필요합니다. 원본 아카이브를 임의의 작업 폴더에 풀고 루프·옷감 원본을 아래의 이름으로 놓습니다. 압축 내부 경로는 유지합니다.

| 가공 입력 경로 | 원본 다운로드 |
|---|---|
| `steps/` | [Fantozzi-footsteps.7z](https://opengameart.org/sites/default/files/Fantozzi-footsteps.7z) |
| `bamboo/` | [swoshes.7z](https://opengameart.org/sites/default/files/swoshes.7z) |
| `towel/` | [wet_towel_on_floor.7z](https://opengameart.org/sites/default/files/wet_towel_on_floor.7z) |
| `hits/` | [independent_nu_ljudbank-hits_and_punches.7z](https://opengameart.org/sites/default/files/independent_nu_ljudbank-hits_and_punches.7z) |
| `wet/` | [independent_nu_ljudbank-wet_squish_slurp_impacts.7z](https://opengameart.org/sites/default/files/independent_nu_ljudbank-wet_squish_slurp_impacts.7z) |
| `buttons/` | [independent_nu_ljudbank-buttons_and_clicks.7z](https://opengameart.org/sites/default/files/independent_nu_ljudbank-buttons_and_clicks.7z) |
| `cloth.ogg` | [rustling.ogg](https://opengameart.org/sites/default/files/rustling.ogg) |
| `forest.mp3` | [Forest_Ambience.mp3](https://opengameart.org/sites/default/files/Forest_Ambience.mp3) |
| `piano.wav` | [yoiyami_core_theme_0.wav](https://opengameart.org/sites/default/files/yoiyami_core_theme_0.wav) |

```sh
python tools/prepare_audio.py --input ./audio-input --ffmpeg ffmpeg
```

스크립트가 FFmpeg로 원본을 디코딩하고 EQ를 적용합니다. Python이 시작 위치 탐지, 자르기, 페이드, 레이어 합성, 피크와 RMS 제한을 처리합니다. 루프는 끝과 처음을 크로스페이드한 뒤 EBU R128을 기준으로 레벨을 맞춥니다. 배포 Ogg 파일의 측정값은 환경음 −24.6 LUFS / −5.8 dBTP, 음악 −20.0 LUFS / −5.0 dBTP입니다. 이 수치는 믹서 적용 전 개별 루프에 해당합니다.

## 검증

Chrome에서 키보드로 이동, 점프, 전투, 승리, 사망 및 재시작을 진행했습니다. 사운드보드에서 WAV의 실제 출력, 연속 테이크 선택, SFX를 0으로 내렸을 때의 UI 독립 재생, 타격 레이어 3개, 쿨다운과 최대 동시 재생 14개를 확인했습니다.

2분 게임 출력 캡처에 최종 마스터 이득 변경(0.82 → 0.60)을 적용해 FFmpeg EBU R128로 재측정한 값은 **−23.9 LUFS / −7.8 dBTP**입니다. 실물 헤드폰이나 스피커의 청감 평가는 포함하지 않았습니다.

마법사 2페이즈 빙창은 `iceCharge`(바람·잔향)와 `iceRise`(날카로운 타격·휘두름·낮은 충격·잔향)를 기존 원본에서 혼합합니다. 빙창마다 좌우 위치를 반영하고 일반 빙창은 강도 0.55, 매 네 번째와 마지막은 강도 1로 강조합니다. 발생음 쿨다운은 80ms·동시 최대 3개이며, 100ms 간격의 파동을 따라가도록 했습니다. 전용 음원 파일은 추가하지 않았습니다.

엘리스의 과거 전환은 `memoryGather`(낮은 바람·지연 잔향), 봉인 형성은 `memorySeal`(날카로운 접촉·저역·바람·잔향)을 기존 음원에서 혼합합니다. 인간 복원 시 `paperEvolve`를 작은 강도로 사용하며 3페이즈의 얼음 명중은 일반 살점 타격 대신 `iceRise`를 재생합니다. 새 음원 파일은 추가하지 않았습니다.

인간 전사의 전역 난무는 `humanWind`(바람·작은 검 준비음), `humanCut`(날카로운 타격·검 바람·작은 저역·잔향)을 기존 음원에서 혼합합니다. 3개 참격을 묶어 100ms마다 한 번 재생하고 첫/마지막은 강도 1, 나머지는 0.7입니다. 검격 쿨다운은 75ms·동시 최대 3개이며 새 음원 파일은 추가하지 않았습니다.

용소녀 흑염칼은 `blackKnifeWind`(바람·지연 잔향), `blackKnifeThrow`(검 바람·날카로운 타격), `blackKnifeBlast`(저역·첫 충격·바람·잔향)를 기존 가공 WAV에서 혼합합니다. 발사음은 손에서 놓는 순간, 폭발음은 처음 충돌한 위치의 좌우 방향에 맞춰 한 번 재생합니다. 새 음원 파일은 추가하지 않았습니다.


검성 단천 발도는 `iaiFocus`(2.8초 집중 중 바람·저역 압력), `iaiLock`(최종 조준), `iaiCut`(발도·충격·잔향), `iaiClose`(공간 복원) 큐를 사용합니다. 기존 CC0 가공 WAV를 재사용하며 새 원본 음원 파일은 없습니다.

검성 1페이즈 돌진은 `swordRushWind`(짧은 바람·칼집 준비음), `swordRushCut`(검 바람·날카로운 어택·짧은 꼬리), `swordRushBrake`(발 디딤·낮은 바람)를 사용합니다. 전조·출발·제동 때 각각 한 번 재생하고 보스의 현재 좌우 위치를 반영합니다. 기존 CC0 WAV를 조합하며 새 음원 파일은 없습니다.

검성 1페이즈 검술은 `swordBladeWind`(검 준비·짧은 바람), `swordBladeCut`(연풍의 날카로운 검 바람·어택·짧은 꼬리), `swordBladeRise`(승월의 상승 바람), `swordBladeLeap`(발 디딤·도약), `swordBladeLand`(착검 어택·12ms 뒤 저역·잔향)를 사용합니다. 두 번째 검격은 강도를 높이고, 각 큐는 해당 위치의 좌우 방향을 반영합니다. 빠른 검격과 착검을 구분하여3페이즈 낙뢰·공간 절단과 다른 물리적인 검술 소리를 유지합니다. 기존 CC0 가공 WAV를 재조합하며 새 원본 파일은 없습니다.
