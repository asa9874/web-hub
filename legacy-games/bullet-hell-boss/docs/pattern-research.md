# Pattern Library: 사전 조사와 변형 설계

조사일 2026-10-29. 공식 작품 소개와 설계자의 원문을 확인했다. 영상의 프레임별 타이밍을 재생/계측하지 않았으므로 **아래 게임의 특정 공격 지속 시간·탄속을 실측했다고 주장하지 않는다.** 이 프로젝트의 모든 초·px/s 값은 자체 설계와 테스트용 수치다. 원작의 캐릭터·공격 배치·이미지는 복제하지 않는다.

| 참고 작품 / 원문 | 확인한 구조와 적용할 해석 | 이번 프로젝트의 변형 |
|---|---|---|
| [Rabi-Ribi / 개발사 Steam 소개](https://store.steampowered.com/app/400910/RabiRibi/) | 횡스크롤 공간에서 탄환·미사일·레이저 회피와 원거리 사격을 함께 사용한다. | 상하 자유 이동 대신 점프 궤적·공중 대시를 계산한 커튼, 파도, 임시 발판을 설계한다. |
| [Furi / 개발사](https://www.thegamebakers.com/furi/), [개발자 인터뷰](https://www.camseyeview.biz/devtalk/2016/03/04/interview-with-the-game-bakers-the-creators-behind-furi) | 개발자가 탄막 슈팅의 영감을 설명한다. 결투의 타이밍 판단을 연구 방향으로 삼았다. | 원작의 공격을 옮기지 않고, 이 게임의 기존 160ms 패링 창·65ms 히트스톱에 황금 단발과 가속 연쇄를 연결한다. |
| [Cuphead / 개발사 Steam 소개](https://store.steampowered.com/app/268910/Cuphead/) | 보스전에 초점을 둔 run-and-gun 구성. | 보스 HP를 소진하는 기존 전투와 별도로, 패턴 단위 생존 목표와 즉시 재시도를 제공한다. |
| [Just Shapes & Beats / 개발사 Press Kit](https://berzerkstudio.com/presskit/jsbpresskit/) | 형태를 보고 회피하는 음악 기반 탄막이라는 공식 설명. | 음악 동기화는 범위 밖. 서로 다른 형태의 선·띠·파도·기둥과 반복 리듬으로 위험을 전달한다. |
| [Sparen 인덱스](https://sparen.github.io/ph3tutorials/danmakudesign.html), [A3: Ring/Spread/Stack](https://sparen.github.io/ph3tutorials/ddsga3.html) | 작은 발사 구조를 조합해 큰 기하학을 구성하는 접근. | 곡률을 가진 꽃잎, 틈이 번갈아 생기는 고리, 서로 반대로 도는 나선을 별개 모듈로 만든다. |
| [Sparen A4: Density](https://sparen.github.io/ph3tutorials/ddsga4.html) | 공간적/시간적 밀도, 미세 회피와 큰 이동, 빈 공간을 함께 고려한다. | 난이도는 탄속·발사 간격·경고·통로 폭을 바꾸며, 점프 자원이 소모된 시작도 검사한다. |
| [Boghog 101 / 저자 설계 문서](https://shmups.wiki/library/Boghog%27s_bullet_hell_shmup_101) | 정적·조준·제한된 무작위, 통로, 대비, 탄환을 장식보다 위에 그리는 원칙. | 조준탄은 발사 후 직진, 운석 위치는 시드로 제한, 장식은 위험 윤곽 아래에 둔다. 복합 시연은 개별 실행보다 별도 검증한다. |
| [shmupindex 개발 자료 색인](https://shmupindex.com/dev) | 설계 자료와 패턴 도구를 찾는 색인으로 사용. | 위 원문을 직접 읽었다. 색인 자체를 특정 게임의 공격 동작 증거로 사용하지 않는다. |
| [npaka: 아름다운 탄막 15종](https://note.com/npaka/n/n5d38b7d84173) | 꽃·나선·고리·커튼·교차·레이저 등 형태 분류를 참고했다. | 분류에서 출발하되 낙하/착지 파동, 위치 기록 폭발, 수정 지연 분열, 단방향 발판으로 실제 회피 동작을 차별화한다. |

## 18종의 독창적 회피 목표

P01 곡선 꽃잎의 빈 공간, P02 넓은/좁은 산탄의 박자, P03 현재 위치를 유도한 후 반전, P04 번갈아 바뀌는 고리의 틈, P05 공중/지상 통로, P06 낙하 위치와 착지 파동, P07 교차 나선, P08 회전 바늘의 각도, P09 저파/고파의 리듬, P10 과거 위치를 비워 두기, P11 예고된 분열점에서 거리 벌리기, P12 기둥 사이 통로, P13 움직이는 연결선, P14 짧은 참격 경로에서 이탈, P15 임시 발판과 위험 바닥, P16 패링 또는 자유 회피, P17 가속되는 개별 신호, P18 별탄→지면→레이저→붕괴의 순서 계획.

권장 시간은 사용자 명세의 기본값을 시작점으로 채택한다. 최종 실행 시간과 자동 플레이 결과는 `PATTERN-LAB-v1.md`, `artifacts/pattern-lab/`에 별도로 남긴다. 사람의 숙련도와 선호를 자동 생존 결과로 대신하지 않는다.
