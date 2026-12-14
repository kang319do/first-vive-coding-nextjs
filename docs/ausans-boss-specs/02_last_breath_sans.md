# 02. 라스트 브레스 샌즈 (Last Breath Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 원작 기준: Zerjox *Undertale: Last Breath* (Phase 1 ~ Phase 3 + Phase 1.5 인터미션)

---

## 1. 원작 고증 핵심 요약 (현재 구현과의 차이)

현재 `auBossData.js`의 `last_breath`는 3페이즈와 180° 화면 반전(`ulb_screen_flip`)이 이미 있지만, **Phase 1.5 거절 컷신**, **Phase 2 뼈 막기(BLOCK) & 90° 화면 회전**, **Phase 3 가스터 본체 빙의·UI 버튼 파괴·윙딩(Wingdings) 탄막**이 빠져 있어 원작 특유의 압도감이 약합니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Not A Slacker Anymore* | 클래식 샌즈 외형, 양손 주머니 | 강화된 클래식 패턴 + **주황 뼈** 첫 도입 + 턴 중 **메뉴 창 뼈 공격**. 마지막 피격 시 `0.000001 HP`로 버팀(**Phase 1.5**). |
| **Phase 2** | *The Slaughter Continues* | 가슴 붉은 대각선 상처, 피 토함, **손에 뼈 1개 파지** | 회피 대신 **뼈로 공격 막기(BLOCK)**. **90° / 180° 화면 회전(Screen Manipulation)** + 회전 중 유도 블래스터. 마지막엔 가스터 손이 공격을 완전 차단. |
| **Phase 3** | *An Enigmatic Encounter* | 두개골에 **2줄 큰 균열**, 눈 흑백 고속 점멸 + 머리 고속 진동, 등 뒤 **가스터 실루엣 & 양손** | **UI 버튼(FIGHT/ACT/ITEM/MERCY) 파괴**, 가스터 양손 레이저 & 윙딩(Wingdings) 투사체, 90°/180° 연속 화면 회전 + 블래스터 폭풍. |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

1. **페이즈 전환 컷신 (Phase 1.5 & Phase 2.5)**
   - **P1 → P2 (`But He Refused To Give Up`)**: P1 마지막 공격 적중 시 샌즈가 피를 흘리며 쓰러지려다 뒤에서 **반투명 가스터 손**이 잠시 스쳐 지나가며 멈춤 → `"어라? ...아직 0.000001 남았네. 포기할 순 없지."` 대사와 함께 각성.
   - **P2 → P3 (`An Enigmatic Encounter`)**: P2 마지막 공격 시 샌즈가 지쳐 쓰러지려 하면 이번엔 **완전한 가스터 손**이 앞을 가로막아 데미지를 `0`으로 무효화 → 화면 암전 → 두개골 균열 + 가스터가 배후에서 조종하는 형태로 진입.

2. **페이즈별 스프라이트 상태 (`b.bossAnimState`)**
   - `phase 0 (P1)`: 공격 시 `DODGE!` 잔상 회피.
   - `phase 1 (P2)`: 피격 시 회피 대신 **뼈를 들어 막는 모션 + `BLOCK!` 팝업**. 화면을 돌릴 때마다 손/팔이 회전 방향으로 스냅.
   - `phase 2 (P3)`: 두개골 좌우 눈을 가로지르는 균열 강조, 눈동자 흑백 교차 점멸(`Math.sin(t * 45)`), 머리 고속 좌우 떨림(±3px), 등 뒤에 **거대한 검은 가스터 실루엣과 2개의 떠다니는 구멍 뚫린 손**이 실시간으로 움직이며 공격 패턴에 맞춰 박수/지시 모션.

3. **90° / 180° 화면 조작 (`b.screenAngle`)**
   - 현재 `b.screenFlip` (`boolean`, 180°만 지원)을 `b.screenAngle` (`0 | 90 | 180 | 270`, 목표 각도 `targetScreenAngle`로 부드럽게 회전)로 확장.
   - 화면이 `90°` 또는 `270°`로 돌아가면 시각적 캔버스 회전과 함께 **소울 이동/중력 방향도 직관적으로 동기화**되도록 처리.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### Phase 1: Not A Slacker Anymore (`patternsP1`)
1. **`ulb_p1_opening_slacker`** (오프닝)
   - `box`: `360 x 170`, `soul`: `blue` → `red`
   - `0.0s`: 하단 중력 슬램 + 바닥 뼈 솟구침(`0.55s` 예고).
   - `1.0s`: 파랑 뼈 + 주황 뼈가 교차하는 고속 웨이브(`2.2s`간).
   - `3.2s`: 4모서리 X자 가스터 블래스터 → 직후 십자(+) 가스터 블래스터.
2. **`ulb_p1_menu_bone_pressure`** (클래식 + 메뉴 압박)
   - `box`: `420 x 160`, `soul`: `blue`
   - 점프 뼈 통로 + 중간에 **메뉴 버튼 영역(전투 종료 후 선택창)**까지 뼈가 스쳐 지나가는 연출 추가(전투 턴 중엔 좁은 틈 점프 구간).
3. **`ulb_p1_karma_corridor`** (고속 뼈 & 블래스터 교차)
   - `box`: `260 x 200`, `soul`: `red`
   - 좌우 뼈 벽이 서로 엇갈려 좁은 대각선 틈을 만드는 사이, 소울 위치를 조준하는 4연속 소형 블래스터.

### Phase 2: The Slaughter Continues (`patternsP2`)
1. **`ulb_p2_screen_tilt_blaster`** (90° 화면 회전 & 유도 블래스터)
   - `box`: `240 x 220`, `soul`: `blue`
   - `0.0s`: 화면이 **오른쪽 90° 회전**하며 소울이 우측 벽으로 슬램!
   - `0.8s`: 회전된 상태의 바닥(우측 벽)을 따라 빠른 뼈가 지나가고, **소울을 조준하는 주황/파랑 블래스터**가 0.55초 간격으로 발사.
   - `3.2s`: 화면 **180° 반전**으로 전환되며 천장 쪽에서 뼈 낙하.
2. **`ulb_p2_bone_block_barrage`** (색상 베기 + 뼈 폭풍)
   - `box`: `220 x 220`, `soul`: `red`
   - 샌즈가 손에 쥔 뼈를 휘두르는 모션과 함께 **흰/파랑/주황 슬래시 빔** 3연타 → 직후 사방에서 회전 뼈 투사체.
3. **`ulb_p2_gravity_slam_storm`** (4방향 연속 슬램)
   - `box`: `230 x 230`, `soul`: `blue`
   - `down → left → up → right` 0.85초 간격 고속 슬램 + 매 슬램 직후 해당 벽에서 뼈 솟구침 + 중앙 X자 블래스터.

### Phase 3: An Enigmatic Encounter (`patternsP3`)
- **페이즈 시작 시 연출**: 기존 `buttonBreakCinematic`(`mode: 'delete_all'` 또는 `FIGHT`만 남기고 파괴)을 `last_breath` P3 진입 시 자동 발동!
1. **`ulb_p3_gaster_hands_wingdings`** (가스터 양손 & 윙딩 빔)
   - `box`: `260 x 210`, `soul`: `red`
   - 등 뒤 가스터 양손이 박스 좌우로 이동하며 **가로/세로 교차 레이저** 발사 + 손바닥에서 **윙딩 기호 투사체(☠, ✋, ✡ 등 폰트/도형)**가 부채꼴로 퍼짐.
2. **`ulb_p3_spin_screen_hell`** (연속 회전 + 블래스터 서클)
   - `box`: `210 x 210`, `soul`: `red`
   - 화면이 `0° → 90° → 180° → 270°`로 1.2초마다 회전하는 가운데 8방향 **블래스터 서클**이 시계방향으로 순차 발사.
3. **`ulb_p3_final_breath`** (최후의 발악)
   - `box`: `380 x 180`, `soul`: `blue` → `red`
   - 플랫폼 + 양방향 뼈 웨이브 → 마지막 2초간 거대 중앙 가스터 블래스터 2기 동시 발사 후 화면 서서히 암전.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`의 `last_breath`(라스트 브레스 샌즈) 보스전을 원작 *Undertale: Last Breath*(Phase 1~3)에 가깝게 고도화해줘.

1. `auBossData.js` (`id: 'last_breath'` 수정)
- `dodgesPerPhase: [3, 3, 4]`, `hpPerPhase: [360, 480, 650]`
- `patternsP1`: `['ulb_p1_opening_slacker', 'ulb_p1_menu_bone_pressure', 'ulb_p1_karma_corridor']`
- `patternsP2`: `['ulb_p2_screen_tilt_blaster', 'ulb_p2_bone_block_barrage', 'ulb_p2_gravity_slam_storm']`
- `patternsP3`: `['ulb_p3_gaster_hands_wingdings', 'ulb_p3_spin_screen_hell', 'ulb_p3_final_breath']`

2. `auBattleEngine.js` 핵심 메커니즘 추가/확장
- **90°/180°/270° 화면 회전(`b.screenAngle` / `b.targetScreenAngle`)**:
  - 기존 `b.screenFlip`(180° 전용)을 확장해서 0°, 90°, 180°, 270° 회전을 부드럽게 보간해줘.
  - 화면 회전 시 `b.soul.gravDir`과 시각적 방향이 어색하지 않게 맞춰줘.
- **Phase 1.5 & Phase 2.5 컷신 + 뼈 막기(BLOCK)**:
  - Phase 1 마지막 타격 시 바로 죽지 않고 반투명 가스터 손이 스쳐 지나가며 `0.000001 HP`로 버티고 Phase 2로 넘어가는 연출을 추가해줘.
  - Phase 2에서는 플레이어가 FIGHT로 공격할 때 회피(`DODGE`) 대신 손에 든 뼈로 막는 모션 + `BLOCK!` 텍스트를 표시하고, Phase 2 마지막 타격 시에는 완전한 가스터 손이 나타나 데미지를 막아낸 뒤 Phase 3로 진입하게 해줘.
- **Phase 3 UI 버튼 파괴**:
  - `last_breath`가 Phase 3에 진입할 때 기존 `buttonBreakCinematic`을 트리거해 하단 버튼들을 부수는 연출을 넣어줘(최소 `FIGHT` 1개만 남기거나 `delete_all` 후 긴급 공격 버튼으로 전환).
- **가스터 양손 & 윙딩(Wingdings) 투사체**:
  - `ulb_p3_gaster_hands_wingdings`에서 가스터 손 2개가 박스 양옆/위아래를 오가며 레이저와 윙딩 기호 투사체를 쏘도록 타임라인 기반으로 구현해줘.
- **신규 9개 패턴 타임라인 구현**: 위 `ulb_p1_*`, `ulb_p2_*`, `ulb_p3_*` 패턴들을 `b.patternTimer` 기반 타임라인 시퀀스로 구현하고, 패턴별로 `b.targetBox` 크기도 동적으로 변하게 해줘.

3. `auSprites.js` / 보스 연출
- `last_breath` 렌더링 시:
  - Phase 2: 가슴 붉은 대각선 상처, 입가 붉은 자국, 한 손에 뼈를 쥔 포즈 강조
  - Phase 3: 두개골 좌우 눈을 지나는 2줄 균열, 흑백으로 빠르게 점멸하는 눈동자, 머리 고속 진동, 등 뒤에 어두운 가스터 실루엣과 떠다니는 양손을 함께 그려줘.
```
