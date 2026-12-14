# 10. 스왑 샌즈 / 블루베리 (Underswap!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `swap` | 테마곡: Mweh Heh Heh! / Starlight Showdown (C · 150BPM) | KARMA: `미적용`

---

## 1. 원작 고증 핵심 요약

원작 파피루스의 포지션을 맡은 쾌활한 '위대한 스왑 샌즈(블루베리)'입니다. 살의가 넘치기보다는 **파란 뼈 규칙**, **별 모양 뼈 투사체**, **대칭형 뼈/블래스터**, 그리고 **자비(SPARE) 루트**가 매력입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Mweh Heh Heh!* | 하늘색 눈이 반짝이며 자신만만한 포즈 | 기본 파란 소울 점프 + 대칭 뼈 웨이브 + 별 모양 회전 뼈 |
| **Phase 2** | *Royal Guard Training!* | 두 눈이 하늘색 별(★)로 빛남 | 플랫폼 점프 코스 + 파랑/주황 교차 뼈 + 별빛 대칭 블래스터 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **경쾌한 바운스**: 150BPM 박자에 맞춰 위아래로 톡톡 튀는 활기찬 모션.
- **눈동자 별빛**: Phase 2에서 눈이 하늘색 별 모양으로 빛나며 스카프가 펄럭임.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`swap_p1_blue_lesson`** (`box`: `420 x 160`, `soul`: `blue`)
   - 파피루스 오마주처럼 점프해야 하는 흰 뼈와 가만히 있어야 하는 하늘색 뼈가 리듬감 있게 번갈아 등장.
2. **`swap_p1_star_bones`** (`box`: `260 x 210`, `soul`: `red`)
   - 중앙에서 회전하는 4각/5각 하늘색 별 뼈들이 방사형으로 퍼지며 틈새 회피 유도.
### P2
1. **`swap_p2_symmetrical_blasters`** (`box`: `250 x 220`, `soul`: `red`)
   - 좌우 완벽 대칭으로 배치된 하늘색 가스터 블래스터들이 교차 발사 → 마지막엔 4모서리 동시 발사.
2. **`swap_p2_taco_platform`** (`box`: `440 x 180`, `soul`: `blue`)
   - 이동 플랫폼을 타고 올라가 상단·하단 대칭 뼈 웨이브를 넘는 스왑 샌즈 특유의 경쾌한 장애물 코스.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `swap`(스왑 샌즈 블루베리)을 파피루스 오마주 + 별빛 대칭 패턴으로 개선해줘.
- `swap_p1_blue_lesson`: 파랑 소울 상태에서 리드미컬한 흰 뼈/파란 뼈 교차 점프 코스 구현.
- `swap_p1_star_bones`, `swap_p2_symmetrical_blasters`: 좌우 대칭 별 뼈 및 하늘색 블래스터 콤보 구현.
- 보스 모션이 150BPM에 맞춰 경쾌하게 바운스하고, `ACT -> 타코 칭찬하기` 후 자비(SPARE)가 쉽게 열리도록 연출을 다듬어줘.
```
