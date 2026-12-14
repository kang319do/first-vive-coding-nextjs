# 07. 더스트더스트 샌즈 (DustDust!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `dustdust` | 테마곡: The Double Dust / Unstoppable Madness (Cm · 150BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

더스트테일에서 두 번의 몰살 루프를 겪으며 먼지와 증오에 완전히 삼켜진 최상위 광기 보스입니다. **암전된 시야·좁은 미로**, **피처럼 붉은 뼈 비**, **강제 넉백**이 특징입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Double Dust* | 짙은 핏빛 안개, 반쯤 부서진 두개골 | 어둠 속에서 다가오는 붉은 뼈 미로 + 핏빛 뼈 비 |
| **Phase 2** | *Unstoppable Madness* | 화면 주변 비네팅 암전, 전신 먼지 폭풍 | 좁아진 시야 내 초고속 블래스터 난사 + 붉은 벽면 압박 + 연속 중력 슬램 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **먼지 폭풍 & 비네팅**: 전투 박스 바깥쪽이 짙은 붉은색/검은색 먼지 안개로 일렁이며 시야를 압박.
- **글리치 텔레포트**: 보스가 매 2초마다 순간이동하며 잔상을 남김.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`dustdust_p1_crimson_maze`** (`box`: `260 x 260`, `soul`: `red`)
   - 상하좌우에서 좁은 지그재그 통로를 가진 붉은 뼈 벽이 순차적으로 밀려오며 경로 이탈 시 고데미지.
2. **`dustdust_p1_blood_bone_rain`** (`box`: `360 x 180`, `soul`: `blue`)
   - 플랫폼 없이 바닥을 좌우로 피하며 위에서 떨어지는 불규칙 붉은 뼈 비와 수평 파랑 뼈를 동시에 회피.
### P2
1. **`dustdust_p2_darkness_blasters`** (`box`: `210 x 210`, `soul`: `red`)
   - 박스 주변에 어두운 비네팅이 짙어지는 가운데 붉은/보라 가스터 블래스터가 사방에서 순차 발사.
2. **`dustdust_p2_double_slam_hell`** (`box`: `220 x 220`, `soul`: `blue`)
   - 이중 중력 슬램(한 방향 슬램 직후 0.3초 만에 반대편 슬램) + 중앙 회전 뼈 휠.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `dustdust` 패턴을 이중 먼지의 압박감에 맞게 강화해줘.
- `dustdust_p1_crimson_maze`: 지그재그 안전 통로가 있는 붉은 뼈 미로 웨이브 구현.
- `dustdust_p2_darkness_blasters`: Phase 2에서 화면 가장자리에 짙은 붉은/검정 비네팅 효과를 추가하고, 소형 고밀도 붉은 블래스터들이 연쇄 사격하도록 타임라인을 짜줘.
```
