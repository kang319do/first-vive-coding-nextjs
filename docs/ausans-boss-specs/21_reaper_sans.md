# 21. 리퍼 샌즈 (Reaper!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `reaper` | 테마곡: Reapertale / Dance of Death (Em · 136BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

리퍼테일의 죽음의 신(사신) 샌즈입니다. **거대한 사신의 낫(Scythe) 회전 베기**, **소울 수확(Harvest — 닿으면 즉사급/고데미지 영혼 베기)**, **어둠의 뼈 웨이브**가 핵심입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *God of Death* | 검은 사신 로브, 거대한 낫 파지 | 회전하는 부메랑 낫 투척 + 수평 낫 휩쓸기 + 뼈 통로 |
| **Phase 2** | *Final Harvest* | 후드 너머 푸른/흰 안광, 쌍낫 각성 | 쌍낫 X자 교차 수확 + 영혼 흡수(중앙으로 끌어당기는 중력장) + 사신 블래스터 서클 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **부유하는 사신 로브**: 로브 자락이 어둠 속에 녹아들 듯 느리고 위엄 있게 부유하며, 낫 휘두름 시 큰 호(Arc) 잔상.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`reaper_p1_boomerang_scythe`** (`box`: `320 x 200`, `soul`: `red`)
   - 보스가 던진 거대한 낫이 회전하며 박스를 가로질러 날아간 뒤, 1.0초 후 반대편에서 부메랑처럼 되돌아옴.
2. **`reaper_p1_death_sweep`** (`box`: `380 x 170`, `soul`: `blue`)
   - 박스 상단 또는 하단 절반을 거대한 낫 궤적이 쓸고 지나가는 동안 점프/숙여 피하기.
### P2
1. **`reaper_p2_soul_harvest`** (`box`: `240 x 240`, `soul`: `red`)
   - 박스 중앙에 영혼 흡수 소용돌이가 생겨 소울을 끌어당기는 가운데 외곽에서 회전 낫 2개가 공전.
2. **`reaper_p2_reaper_finale`** (`box`: `220 x 220`, `soul`: `red`)
   - 쌍낫 X자 예고 참격 + 8방향 흰/푸른 가스터 블래스터 링.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `reaper`(리퍼 샌즈)를 거대한 사신의 낫 부메랑과 영혼 흡수 기믹 중심으로 강화해줘.
- `reaper_p1_boomerang_scythe`: 회전하며 날아갔다 되돌아오는 거대 낫 투사체를 그려주고 히트박스를 구현해줘.
- `reaper_p2_soul_harvest`: 박스 중앙으로 소울을 약하게 끌어당기는 중력장 + 공전하는 쌍낫 패턴을 구현해줘.
```
