# 18. 언더펠 샌즈 (Fell!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `fell` | 테마곡: Megalovania (Underfell Ver.) (Dm · 138BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

붉은 스웨터와 금니, 머스타드를 좋아하는 거칠고 공격적인 Underfell 샌즈입니다. 클래식 샌즈보다 **더 공격적인 붉은 가스터 블래스터**, **날카로운 가시형 뼈**, **빠른 4방향 슬램**이 핵심입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Edge & Fury* | 붉은 외눈 불꽃, 험악한 표정 | 공격적인 붉은 블래스터 콤보 + 빠른 주황/파랑 뼈 웨이브 |
| **Phase 2** | *No Holding Back* | 전신 붉은 오라, 연쇄 슬램 | 크림슨 블래스터 포위 사격 + 고속 플랫폼 뼈 통로 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **공격적 턱/손 제스처**: 붉은 눈빛이 길게 꼬리를 그리며 타오르고, 슬램 시 강하게 손을 내리침.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`fell_p1_crimson_opener`** (`box`: `360 x 170`, `soul`: `blue → red`)
   - 고속 하단 슬램 직후 붉은 뼈 기둥 솟구침 + 크림슨 블래스터 4연타.
2. **`fell_p1_spiky_corridor`** (`box`: `420 x 160`, `soul`: `red`)
   - 날카로운 가시 형태의 붉은/흰 뼈들이 빠른 속도로 교차하는 통로.
### P2
1. **`fell_p2_crimson_ring`** (`box`: `220 x 220`, `soul`: `red`)
   - 붉은 가스터 블래스터 8기가 순차 회전 사격하며 중앙에 주황/파랑 뼈 교차.
2. **`fell_p2_hell_slam`** (`box`: `230 x 230`, `soul`: `blue`)
   - 초고속 4방향 연속 슬램 + 벽면 뼈 가시.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `fell`(언더펠 샌즈)을 공격적인 붉은 블래스터와 가시 뼈 중심으로 다듬어줘.
- `fell_p1_crimson_opener`와 `fell_p2_crimson_ring`을 타임라인 기반 고속 콤보로 구현해줘.
- 붉은 눈빛 잔상과 강한 화면 흔들림(`screenShake`)을 추가해 클래식 샌즈보다 거친 손맛을 살려줘.
```
