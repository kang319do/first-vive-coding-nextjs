# 03. 배드 타임 트리오 (Bad Time Trio) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `bad_time_trio` | 테마곡: Triple The Threat (C#m · 140BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

스왑 파피루스(Underswap), 클래식 샌즈(Undertale), 시프트 차라(Storyshift) 3인이 동시에 협공하는 보스전입니다. 현재 `buttonBreakCinematic`은 구현되어 있으나, 세 캐릭터가 **교대/합동으로 콤보를 연계**하는 시각적 연출과 3인 전용 패턴이 부족합니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Triple The Threat* | 3인이 나란히 서서 교대로 한 걸음씩 앞으로 나오며 공격 | 전투 시작 즉시 UI 버튼 4개 파괴(긴급 공격/아이템 유지), 3색(주황·하늘·빨강) 합동 웨이브, 양방향 플랫폼 |
| **Phase 2** | *Triple The Threat (Overdrive)* | 3인이 동시에 포즈를 취하며 화면 점멸·잔상 연출 강화 | 3중 블래스터 샌드위치(회전 블래스터 이중 나선), 주황/파랑 뼈 + 차라 붉은 대각선 참격 동시 투하, 4방향 중력 슬램 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **3인 포커스 줌/이동**: 현재 패턴의 주체가 되는 캐릭터(스왑 파피루스/클래식 샌즈/시프트 차라)가 `drawAuBossSprite`에서 1.08배 확대되거나 앞으로 살짝 전진(±8px)하며, 나머지 둘은 대기 호흡 모션 유지.
- **동시 회피(`DODGE!`)**: 플레이어가 FIGHT로 공격하면 3명이 서로 다른 방향(좌/우/상단 점프)으로 흩어지며 회피하는 잔상 연출.
- **화합 콤보 텔레그래프**: 합동 공격 직전 3명 머리 위에 동시에 `!` 표식과 각자 테마색(주황·하늘·빨강) 오라가 0.3초 점멸.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`btt_p1_triple_opener`** (`box`: `380 x 180`, `soul`: `blue → red`)
   - 0.0s 클래식 하단 슬램 + 바닥 뼈 → 1.0s 스왑 파피루스 주황/파랑 뼈 교차 → 2.2s 차라 X자 붉은 참격 2연타 → 3.4s 3인 동시 블래스터(주황·하늘·빨강).
2. **`btt_p1_dual_platform`** (`box`: `440 x 190`, `soul`: `blue`)
   - 양방향 교차 이동 플랫폼 4개 생성 + 바닥 전체 뼈 가시 → 차라가 플랫폼 위를 가로지르는 수평 붉은 참격 예고선 투하.
3. **`btt_p1_blaster_sandwich`** (`box`: `230 x 230`, `soul`: `red`)
   - 클래식 샌즈가 외곽 시계방향 블래스터 링을 소환한 직후, 스왑 파피루스가 내부 반시계방향 주황 블래스터를 연속 발사.
### P2
1. **`btt_p2_screen_flash_cross`** (`box`: `220 x 220`, `soul`: `red`)
   - 0.4초 화면 암전 점멸마다 차라 붉은 대각선 참격 + 3색 교차 뼈 + 중앙 X자 대형 블래스터가 박자에 맞춰 동시 폭발.
2. **`btt_p2_trio_overload`** (`box`: `320 x 200`, `soul`: `blue → red`)
   - 스왑 파피루스의 주황 소울 강제 이동 구간(멈추면 피해) 직후 클래식 4방향 슬램 + 차라 칼날 비가 쏟아지는 피날레.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`, `auBattleEngine.js`, `auSprites.js`의 `bad_time_trio`를 원작 *Bad Time Trio (Triple The Threat)*에 맞게 고도화해줘.
- `patternsP1`: `['btt_p1_triple_opener', 'btt_p1_dual_platform', 'btt_p1_blaster_sandwich']`
- `patternsP2`: `['btt_p2_screen_flash_cross', 'btt_p2_trio_overload']`
- `b.targetBox`를 패턴별로 동적 보간하고, `btt_p1_blaster_sandwich`에서 시계/반시계 이중 나선 블래스터를 구현해줘.
- 피격 회피(`DODGE!`) 시 3인이 각기 다른 방향으로 흩어지는 잔상 모션과, 현재 공격 담당 캐릭터의 테마색(주황/하늘/빨강) 텔레그래프를 추가해줘.
```
