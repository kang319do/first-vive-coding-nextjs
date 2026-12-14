# 01. 불신 파피루스 (Disbelief Papyrus) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 원작 기준: FlamesAtGames *Undertale: Disbelief* (Phase 1 ~ Phase 4)

---

## 1. 원작 고증 핵심 요약 (현재 구현과의 차이)

현재 `auBossData.js`의 `disbelief`는 2페이즈(`patternsP1`, `patternsP2`)로 축약되어 있고, 소울 모드도 `red`/`blue`만 사용합니다. 원작에 가까운 손맛을 내기 위해 아래 4페이즈 흐름과 핵심 기믹을 반영합니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Interstellar Retribution* | 눈물, 오른쪽 눈 주황빛, 긴 뼈 스태프 보유 | **공격 막기(BLOCK)**: 플레이어가 FIGHT를 눌러도 `MISS`가 아니라 뼈 스태프로 쳐냄. 주황(이동)/파랑(정지) 뼈와 회전 십자 뼈, 가스터 블래스터. |
| **Phase 2** | *Megalo Strike Back* | **뼈 스태프가 반으로 부러져 양손에 쥠**, 눈물이 멈추고 분노한 눈동자 | 공격 속도 대폭 상승, **동적 전투 박스 축소**, 플랫폼 + 바닥 뼈 웨이브, 다중 조준 주황/파랑 블래스터, 4방향 중력 슬램. |
| **Phase 3** | *Backbone* | 파피루스 좌우에 **샌즈·언다인 환각(반투명 실루엣)** 합동 출현 | **초록 소울(방패)** 도입! 언다인 창(파랑=직진, 노랑=반대편으로 회오리 반전) + 샌즈 본 존/블래스터 + 파피루스 스피닝 본 복합 공세. |
| **Phase 4** | *Final Chance* | 환각 소멸, 주황빛 눈 꺼짐, 두 팔을 내린 지친 표정 | 극한 탄막 후 점점 느려지는 마지막 공세. 공격하지 않고 **SPARE(자비)** 선택 시 감동 엔딩으로 클리어 가능. |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

`auBattleEngine.js`의 `drawAuBossSprite` 및 전투 루프에 아래 상태를 추가해 "보스가 직접 공격을 시전한다"는 느낌을 강화합니다.

1. **페이즈별 스프라이트 상태 (`b.bossAnimState`)**
   - `phase 0 (P1)`: 느린 호흡(±3px 상하 부유), 오른쪽 눈 주황색 잔상 글로우, 공격받을 때 `BLOCK!` 팝업과 함께 뼈를 가로로 세워 막는 흔들림.
   - `phase 1 (P2)`: 부러진 뼈 2개를 양손에 들고 거친 진동(±2px 고속 떨림), 중력 슬램 시 팔을 해당 방향(`up/down/left/right`)으로 0.25초 먼저 휘두르는 텔레그래프.
   - `phase 2 (P3)`: 좌측에 반투명 하늘색 **샌즈 실루엣**, 우측에 반투명 파랑/초록 **언다인 실루엣** 배치. 샌즈 패턴 틱에는 샌즈 실루엣이 점멸·상승하고, 언다인 패턴 틱에는 언다인 실루엣이 창을 겨눔.
   - `phase 3 (P4)`: 빛나는 눈 효과 OFF, 진폭이 큰 거친 숨소리(느린 상하 4px), 턴이 지날수록 알파값이 미세하게 떨리며 지쳐가는 연출.

2. **전투 박스 동적 보간 (`b.targetBox`)**
   - 현재 `syncAuBox()`의 고정 크기 대신 `b.box`가 `b.targetBox`를 `lerp(0.14)`로 따라가게 변경:
     - **초록 소울 패턴**: `150 x 150` 정사각형 (중앙 고정)
     - **본 웨이브/플랫폼 패턴**: `440 x 170` 가로형 직사각형
     - **P2 극한 회피/블래스터 교차**: `220 x 220` 좁은 정사각형

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

기존 `spawnPatternTick`의 무한 랜덤 루프 대신, 패턴 진입 시 **타임라인 큐(`{ at, action }`)**를 실행하도록 구성합니다.

### Phase 1: Interstellar Retribution (`patternsP1`)
1. **`disbelief_p1_block_opener`** (오프닝)
   - `box`: `380 x 180`, `soul`: `red`
   - `0.0s`: 좌우에서 주황 뼈 벽(`rule: 'orange'`, 속도 `220`)과 파랑 뼈 벽(`rule: 'blue'`, 속도 `220`)이 0.65초 간격으로 교차 진입.
   - `2.0s`: 중앙 상단에 `spinWheel`(주황/파랑 4날 회전 뼈) 소환, 동시에 소울 위치를 겨냥하는 작은 가스터 블래스터 2기(`charge: 0.65s`) 발사.
2. **`disbelief_p1_color_corridor`** (색상 규칙 통로)
   - `box`: `420 x 160`, `soul`: `blue` (하단 중력)
   - 바닥에서 낮은 흰 뼈가 연속으로 지나가며 점프를 유도하는 사이, 중간마다 **전체 높이 파랑/주황 뼈**가 섞여 등장 (점프 중 정지 vs 계속 이동 판단 유도).
3. **`disbelief_p1_cross_blaster`** (십자 뼈 & 블래스터)
   - `box`: `240 x 220`, `soul`: `red`
   - 상하좌우 모서리에서 X자 가스터 블래스터 2연타 → 직후 수직/수평(+) 블래스터 2연타, 그 사이 틈으로 느린 회전 뼈 4개 발사.

### Phase 2: Megalo Strike Back (`patternsP2`)
- **페이즈 전환 컷신**: 플레이어가 P1 마지막 타격을 가하면 파피루스의 긴 뼈가 중앙에서 **두 동강(Snap!)** 나며 화면 암전 → 붉은/주황 섬광과 함께 Phase 2 시작.
1. **`disbelief_p2_broken_barrage`** (쌍검 뼈 난무)
   - `box`: `210 x 210` (점점 좁아짐), `soul`: `red`
   - 부러진 뼈 투사체들이 사방 외곽에서 소울을 향해 회전하며 날아옴(`0.22s` 간격) + 1.2초마다 소울 이동 경로를 자르는 주황/파랑 슬래시 빔.
2. **`disbelief_p2_platform_inferno`** (플랫폼 + 주황/파랑 블래스터)
   - `box`: `420 x 190`, `soul`: `blue`
   - 좌우로 교차 이동하는 발판 3개 생성 → 1.0초 후 바닥 전체에 뼈 가시(`wallWarnings` 하단 전체) 솟아오름 → 발판 위 플레이어를 노리는 **주황색/파란색 대형 블래스터** 교차 발사.
3. **`disbelief_p2_four_slam_combo`** (4방향 슬램 + 반전 뼈)
   - `box`: `240 x 240`, `soul`: `blue`
   - `down → right → up → left` 순으로 중력 슬램(`slamDir`) 직후 해당 벽면 뼈 솟구침 + 반대편에서 빠른 뼈 벽 돌진.

### Phase 3: Backbone (`patternsP3` — 샌즈 & 언다인 합동)
- **신규 시스템 필요**: `b.soul.mode = 'green'` (초록 소울 방패: `ArrowUp/Down/Left/Right` 또는 `WASD`로 방패 방향 회전, 소울 위치는 박스 중앙 고정).
1. **`disbelief_p3_undyne_green_spears`** (언다인 초록 소울 방어전)
   - `box`: `150 x 150`, `soul`: `green`
   - **파란 창(Normal Spear)**: 상/하/좌/우에서 중앙을 향해 직진 → 방패로 막아야 함.
   - **노란 창(Reverse Spear)**: 처음에 한쪽 방향에서 다가오다가 중앙 근처(거리 55px)에서 **소울 반대편으로 180도 회전해 돌아와 찌름**! (원작 언다인 핵심 기믹)
2. **`disbelief_p3_sans_bone_zone`** (샌즈 본 존 & 다중 블래스터)
   - `box`: `360 x 180`, `soul`: `blue`
   - 화면 하단/좌측에 빨간 경고 사각형(Bone Zone) 0.7초 예고 후 뼈 기둥 돌출 + 소울을 추적하는 6연속 소형 가스터 블래스터.
3. **`disbelief_p3_backbone_finale`** (3인 합동 웨이브)
   - `0~2.5s`: 초록 소울(언다인 창 방어) → `2.5s`: 박스 확장 + 파랑 소울 전환(샌즈 중력 슬램) → `4.0~6.0s`: 빨강 소울 전환(파피루스 회전 뼈 + 대각선 블래스터).

### Phase 4: Final Chance (`patternsP4`)
1. **`disbelief_p4_desperation`** (최후의 반격)
   - `box`: `280 x 180`, `soul`: `red`
   - 클램핑 뼈(위아래에서 좁혀오는 뼈) 사이를 통과하는 웨이브 → 마지막 1.5초 동안 뼈 투사체 속도가 급격히 느려지며 멈춤.
   - 이 패턴 종료 후 보스 대사: `"...이제... 그만 싸우자... 난 아직도... 네가 변할 수 있다고 믿어..."` 출력 및 **MERCY(자비) 버튼 황금색 강조**.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

아래 블록을 복사해 Antigravity에 그대로 붙여넣어 작업을 지시하세요.

```text
다음 요구사항에 맞춰 `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`의 `disbelief`(불신 파피루스) 보스전을 원작 언더테일 AU(Disbelief Papyrus Phase 1~4) 스타일로 대폭 고도화해줘.

1. `auBossData.js` (`id: 'disbelief'` 수정)
- 기존 2페이즈를 4페이즈 구조로 확장해줘:
  - `dodgesPerPhase: [3, 3, 4, 2]`, `hpPerPhase: [360, 480, 580, 220]`
  - `patternsP1`: `['disbelief_p1_block_opener', 'disbelief_p1_color_corridor', 'disbelief_p1_cross_blaster']`
  - `patternsP2`: `['disbelief_p2_broken_barrage', 'disbelief_p2_platform_inferno', 'disbelief_p2_four_slam_combo']`
  - `patternsP3`: `['disbelief_p3_undyne_green_spears', 'disbelief_p3_sans_bone_zone', 'disbelief_p3_backbone_finale']`
  - `patternsP4`: `['disbelief_p4_desperation']`
- 각 페이즈에 맞는 `phaseDialog`와 `phaseCinematicText`를 추가해줘 (P2 진입: 긴 뼈가 반으로 부러짐 / P3 진입: 샌즈와 언다인의 환각 등장 / P4 진입: 지쳐서 빛이 꺼지고 마지막 기회를 줌).

2. `auBattleEngine.js`에 원작 핵심 메커니즘 추가
- **동적 전투 박스(`b.targetBox`)**: 패턴마다 목표 박스 크기(`w, h`)를 지정하면 `updateAuBattle`에서 `b.box`가 부드럽게 보간(lerp)되도록 수정하고, `b.soul.x/y`가 박스 경계를 벗어나지 않게 클램프해줘.
- **초록 소울(`b.soul.mode === 'green'`) 구현**:
  - `green` 모드일 때는 소울을 박스 중앙에 고정하고, 방향키(상/하/좌/우) 또는 WASD(모바일 조이스틱 포함) 입력으로 4방향 방패(`b.soul.shieldDir`)를 회전시켜줘.
  - `spear` 투사체(파란 창: 직진, 노란 창: 중앙 거리 55px 이내에서 반대편으로 180도 회전 후 돌진)를 추가하고, 방패 방향과 일치하면 튕겨내며 방어 SFX를 재생, 일치하지 않으면 피격 처리해줘.
- **Phase 1 뼈 막기(BLOCK) 연출**: `disbelief`의 Phase 1에서는 플레이어가 FIGHT로 공격할 때 `MISS` 대신 `BLOCK!` 텍스트가 뜨고 뼈 스태프로 막는 짧은 이펙트가 나오게 해줘. Phase 1 마지막 타격 시 뼈가 두 동강 나는 컷신 후 Phase 2로 넘어가게 해줘.
- **타임라인 기반 패턴 구현**: 위 1번에 적은 10개 신규 패턴(`disbelief_p1_*`, `disbelief_p2_*`, `disbelief_p3_*`, `disbelief_p4_desperation`)을 단순 랜덤 스폰이 아닌 시간(`b.patternTimer`) 기반 시퀀스로 정확히 구현해줘.
- **Phase 4 자비(SPARE) 루트**: Phase 4 패턴 종료 후 `MERCY` 버튼을 황금색으로 강조하고, 이때 `MERCY`를 선택하면 즉시 감동적인 화해 엔딩(`spareText`)으로 클리어되게 해줘.

3. `auSprites.js` / 보스 모션 연출
- `disbelief` 렌더링 시 페이즈(`phase`)에 따라:
  - P1: 오른쪽 눈 주황빛 글로우
  - P2: 양손에 부러진 뼈를 쥔 듯한 진동 + 공격 방향 텔레그래프
  - P3: 파피루스 좌우 배경에 반투명한 샌즈(하늘색)와 언다인(파랑/초록) 실루엣을 함께 렌더링
  - P4: 눈의 주황빛이 꺼지고 팔이 처진 듯 느리게 흔들리는 연출
을 추가해줘. 모바일 화면 비율과 기존 다른 보스들의 동작이 깨지지 않도록 주의해서 구현해줘.
```
