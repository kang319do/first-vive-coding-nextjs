# 17. 호러 샌즈 (Horror!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `horror` | 테마곡: Starvation / Butcher's Knife (Dm · 124BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

두개골 한쪽이 크게 부서지고 거대한 **정육점 식칼(도끼/칼)**을 든 호러테일 샌즈입니다. 묵직하고 느리지만 **한 방이 치명적인 식칼 내려찍기**, **피 묻은 뼈**, **어둠 속 붉은 외눈**이 특징입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *One Head-Dog* | 깨진 두개골, 거대 식칼, 붉은 외눈 | 거대 식칼 수직 내려찍기(박스 분할 충격파) + 뾰족한 뼈 통로 |
| **Phase 2** | *Endless Hunger* | 피칠갑 오라, 더욱 굵은 식칼 | 좌우 교차 식칼 베기 + 벽면 뼈 감옥 + 무거운 중력 슬램 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **무거운 호흡 & 식칼 거치**: 느리지만 위협적인 상하 움직임, 식칼 내려찍기 직전 화면 전체가 붉게 번쩍이는 경고.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`horror_p1_cleaver_chop`** (`box`: `340 x 180`, `soul`: `red`)
   - 거대한 식칼이 박스 상단에서 0.7초 경고 후 쾅 내려찍으며 좌우로 뼈 파편 충격파를 흩뿌림.
2. **`horror_p1_meat_hook_bones`** (`box`: `280 x 200`, `soul`: `blue`)
   - 위아래에서 불규칙한 길이의 날카로운 뼈 이빨이 씹어 삼키듯 닫혔다 열림.
### P2
1. **`horror_p2_butcher_barrage`** (`box`: `240 x 220`, `soul`: `red`)
   - 가로·세로 연속 식칼 참격과 핏빛 뼈 비가 동시에 쏟아지는 고위험 웨이브.
2. **`horror_p2_heavy_slam`** (`box`: `230 x 230`, `soul`: `blue`)
   - 묵직한 화면 진동(`screenShake: 16`)이 동반되는 중력 슬램 + 붉은 블래스터.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `horror`를 묵직한 식칼 내려찍기와 이빨 뼈 패턴으로 강화해줘.
- `horror_p1_cleaver_chop`: 경고 영역이 뜬 뒤 거대한 식칼 이미지/도형이 내려찍히며 양옆으로 파편이 튀는 타격감 있는 패턴 구현.
- `horror_p1_meat_hook_bones`: 박스를 위아래 이빨처럼 조였다 푸는 뼈 턱 패턴 구현.
```
