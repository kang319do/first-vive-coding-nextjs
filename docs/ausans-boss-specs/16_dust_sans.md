# 16. 더스트 샌즈 (Dust!Sans / Murder!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `dust` | 테마곡: The Murder / Megalomaniac (Cm · 145BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

플레이어를 막기 위해 스스로 몬스터들을 죽여 LV을 올린 원조 Dusttale 샌즈입니다. **파피루스의 환영(Phantom Papyrus)**이 옆에서 함께 뼈 공격을 돕고, **보라·빨강 불꽃 눈**이 특징입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Dusttale* | 후드를 뒤집어쓴 모습, 보라/빨강 눈빛 | 파피루스 환영의 뼈 지원 + 먼지 회오리 뼈 + 붉은 뼈 비 |
| **Phase 2** | *LV 19 Overdrive* | 후드 너머 붉은 안광, 환각 심화 | 환영 파피루스와의 2인 콤보(파랑/주황 뼈 + 보라/빨강 블래스터) + 4방향 슬램 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **파피루스 환영 동행**: 보스 옆에 반투명 붉은 윤곽의 파피루스 머리/실루엣이 떠다니며 뼈 공격 시 함께 반응.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`dust_p1_phantom_support`** (`box`: `360 x 180`, `soul`: `blue`)
   - 더스트가 바닥에서 붉은 뼈를 올리는 사이, 파피루스 환영이 위에서 파랑/주황 뼈를 교차 투하.
2. **`dust_p1_dust_spiral`** (`box`: `250 x 220`, `soul`: `red`)
   - 회오리처럼 소용돌이치며 바깥으로 퍼지는 회색/붉은 먼지 뼈 탄막.
### P2
1. **`dust_p2_murder_combo`** (`box`: `230 x 230`, `soul`: `blue → red`)
   - 4방향 슬램 직후 보라색·붉은색 가스터 블래스터가 X자로 교차 사격.
2. **`dust_p2_determination_clash`** (`box`: `340 x 190`, `soul`: `red`)
   - 고속 좌우 뼈 웨이브와 추적 붉은 블래스터 6연타.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `dust`를 원조 Dusttale(파피루스 환영 합동) 컨셉으로 강화해줘.
- `dust_p1_phantom_support`: 파피루스 환영의 파랑/주황 뼈와 더스트의 붉은 뼈가 동시 압박하는 패턴 구현.
- 보스 스프라이트 옆에 반투명한 파피루스 환영 실루엣을 함께 그려 원작 분위기를 살려줘.
```
