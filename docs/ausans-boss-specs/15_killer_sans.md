# 15. 킬러 샌즈 (Killer!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `killer` | 테마곡: Target Acquired / Knife Party (Em · 152BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

가슴에 붉은 과녁(Target) 모양 영혼이 박혀 있고 눈에서 검은 액체가 흐르는 광기 어린 암살자입니다. **붉은 단검 추적 투척**, **과녁 록온**, **즉사급 피습 압박**이 특징입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Stage 1: Killer* | 눈에서 흐르는 검은 눈물, 가슴 붉은 과녁, 단검 파지 | 과녁 록온 단검 투척 + 핏빛 뼈 비 |
| **Phase 2** | *Stage 2: Pure Bloodlust* | 기괴한 미소와 붉은 오라 | 화면 사방에서 날아오는 붉은 칼날 링 + 소울 주변 과녁 포위 + 초고속 슬램 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **사선 돌진 잔상**: 칼을 휘두를 때마다 보스 스프라이트가 빠르게 앞으로 기울며 붉은 섬광.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`killer_p1_target_knives`** (`box`: `260 x 220`, `soul`: `red`)
   - 소울 주변 원형 궤도에 6개의 붉은 단검이 배치되어 조준선 표시 후 0.5초 간격으로 하나씩 중앙을 향해 날아옴.
2. **`killer_p1_knife_wave`** (`box`: `380 x 170`, `soul`: `red`)
   - 좌우에서 엇갈려 날아오는 단검 웨이브 사이로 수직 뼈 기둥 회피.
### P2
1. **`killer_p2_target_lock_slam`** (`box`: `220 x 220`, `soul`: `blue → red`)
   - 중력 슬램으로 벽에 몰아넣은 뒤 벽면을 따라 붉은 단검이 줄지어 휩쓸고 지나감.
2. **`killer_p2_bloodlust_spiral`** (`box`: `230 x 230`, `soul`: `red`)
   - 중앙에서 회전하며 퍼지는 단검 나선과 외곽 붉은 블래스터 동시 사격.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `killer` 패턴을 원형 과녁 단검 록온 중심으로 강화해줘.
- `killer_p1_target_knives`: 소울 주위를 둘러싼 6~8개의 단검이 예고선을 그린 뒤 순차 돌진하는 시그니처 패턴 구현.
- `killer_p2_bloodlust_spiral`: 단검 나선 탄막 + 붉은 블래스터 콤보 구현.
```
