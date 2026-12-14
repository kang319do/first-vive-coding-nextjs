# 12. 드림 샌즈 (Dream!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `dream` | 테마곡: Radiant Hope / Golden Starlight (G · 142BPM) | KARMA: `미적용`

---

## 1. 원작 고증 핵심 요약

긍정적 감정의 수호자이자 나이트메어의 쌍둥이 형제입니다. 황금빛 활과 **빛의 화살(조준 레티클)**, **태양 고리(Sun Rings)**, **별빛 빔** 등 화려하고 정교한 탄막이 특징입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Guardian of Positivity* | 황금 왕관과 망토, 빛나는 금빛 활 | 조준 레티클 빛 화살 + 확장되는 황금 태양 고리 |
| **Phase 2** | *Shattered Hope (각성)* | 양손에 쌍검/황금 지팡이, 눈부신 후광 | 전방위 별빛 화살 비 + 교차 빛 기둥 + 황금빛 블래스터 링 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **부드러운 공중 부유**: 금빛 후광과 함께 우아하게 상하 부유하며 화살 발사 시 활을 당기는 듯한 기울기 모션.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`dream_p1_reticle_arrows`** (`box`: `280 x 210`, `soul`: `red`)
   - 소울 주변에 황금빛 조준선(레티클)이 0.55초간 수렴한 뒤 고속 빛의 화살이 3연발 관통.
2. **`dream_p1_sun_rings`** (`box`: `260 x 260`, `soul`: `red`)
   - 박스 중앙에서 틈새(빈 각도)가 있는 황금 원형 링이 연속으로 팽창해 틈 사이로 빠져나가야 함.
### P2
1. **`dream_p2_starlight_rain`** (`box`: `360 x 190`, `soul`: `red`)
   - 상단에서 대각선으로 쏟아지는 별 화살 비 + 바닥에서 솟아오르는 황금 빛 기둥(Light Beams).
2. **`dream_p2_golden_halo`** (`box`: `230 x 230`, `soul`: `red`)
   - 8방향 황금 블래스터와 회전 태양 링이 동시에 조여오는 클라이맥스.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `dream` 패턴을 빛의 화살·태양 고리 중심으로 다듬어줘.
- `dream_p1_sun_rings`: 틈새 각도가 있는 원형 고리가 중앙에서 바깥으로 커지며 통과 틈을 찾아 피하는 탄막 구현.
- `dream_p1_reticle_arrows`: 소울 위치에 십자 조준 마크가 수렴한 뒤 빛 화살이 날아오는 연출 구현.
```
