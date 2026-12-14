# 04. 잉크 샌즈 (Ink!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `ink` | 테마곡: Tokyovania / Shanghaivania (Dm · 186BPM) | KARMA: `미적용`

---

## 1. 원작 고증 핵심 요약

거대 붓 브루미(Broomie)와 6색 감정 물감 병으로 싸우며 다른 AU 샌즈를 소환하는 수호자입니다. 현재 `ink_summon_sans`가 있으나, **잉크 웅덩이·붓 휘두르기 궤적·물감 색깔별 효과**와 Phase 3(*Shanghaivania*) 각성이 빠져 있습니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Tokyovania* | 별과 원으로 변하는 눈동자, 스카프 메모 확인, 브루미 파지 | 붓으로 잉크 웅덩이를 그려 다른 AU 샌즈(클래식·스왑·펠)의 시그니처 패턴 소환 + 무지개 물감 탄막 |
| **Phase 2** | *Tokyovania Overdrive* | 물감 병을 열어 감정 폭발, 빠른 붓놀림 | 잉크 스플래시(화면 일부 잉크 얼룩 경고 후 뼈/블래스터 돌출) + 다중 AU 연속 소환(프레시·에러·더스트) |
| **Phase 3** | *Shanghaivania (물감 파괴)* | 감정 병이 깨지며 무채색/과부하 상태 | 고속 브루미 참격 + 전방위 무지개 블래스터 폭풍, 6색 물감 파편 회피 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **붓 브루미 스윙**: 공격 시작 시 거대 붓을 좌→우 또는 위→아래로 크게 휘두르며 캔버스 위에 잉크 궤적과 물방울 파티클 생성.
- **눈동자 형태 변화**: 턴마다 눈동자가 노란 별(★), 파란 원(●), 붉은 과녁(◎)으로 실시간 전환.
- **잉크 포탈 소환 모션**: 바닥에 검은 잉크 웅덩이를 찍으면 0.4초 뒤 해당 AU 샌즈의 실루엣이 솟아올라 공격을 대신 시전.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`ink_p1_broomie_splash`** (`box`: `340 x 190`, `soul`: `red`)
   - 브루미가 박스를 가로지르며 남긴 잉크 선 위에서 0.6초 후 뼈/잉크 방울이 사방으로 튀어 오름.
2. **`ink_p1_vial_carousel`** (`box`: `240 x 240`, `soul`: `red`)
   - 빨강·파랑·주황·노랑·초록·보라 물감 병이 회전하며 각 색상에 맞는 탄막(파랑=정지, 주황=이동, 보라=추적)을 순차 발사.
3. **`ink_p1_summon_trio_au`** (`box`: `380 x 170`, `soul`: `blue → red`)
   - 잉크 웅덩이에서 클래식(블래스터), 스왑(파랑 뼈), 펠(붉은 슬램) 패턴이 1.5초씩 릴레이 소환.
### P2
1. **`ink_p2_ink_puddle_ambush`** (`box`: `260 x 220`, `soul`: `red`)
   - 박스 내부 랜덤 위치에 검은 잉크 웅덩이 3개 생성 → 0.55초 후 웅덩이에서 솟구치는 거대 붓기둥 + 유도 블래스터.
2. **`ink_p2_multiverse_army`** (`box`: `420 x 180`, `soul`: `blue`)
   - 플랫폼 위에서 에픽·더스트·에러 실루엣이 연속 등장해 뼈 웨이브와 글리치 탄막 투하.
### P3
1. **`ink_p3_shanghaivania_finale`** (`box`: `220 x 220`, `soul`: `red`)
   - 186BPM 템포에 맞춰 8방향 무지개 블래스터 + 브루미 대각선 교차 베기 + 중앙 잉크 폭발.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`, `auBattleEngine.js`, `auSprites.js`의 `ink`(잉크 샌즈)를 3페이즈(*Tokyovania* → *Overdrive* → *Shanghaivania*)로 확장해줘.
- `dodgesPerPhase: [2, 3, 3]`, `hpPerPhase: [360, 480, 560]` 및 `patternsP1`, `patternsP2`, `patternsP3` 정의.
- `ink_p1_broomie_splash`, `ink_p2_ink_puddle_ambush`처럼 박스 위에 잉크 웅덩이/붓 궤적 예고를 먼저 그린 뒤 탄막이 터지는 타임라인을 구현해줘.
- `auSprites.js`에서 잉크 샌즈의 눈동자가 턴마다 별/원/과녁으로 바뀌고, 소환 패턴 시 잉크 웅덩이에서 다른 AU 실루엣이 잠깐 올라오는 연출을 추가해줘.
```
