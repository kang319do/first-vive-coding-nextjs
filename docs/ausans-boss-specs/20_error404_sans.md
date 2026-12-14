# 20. 에러 404 샌즈 (Error!404 Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `error404` | 테마곡: AlphaTale / Dark Blaster (Cm · 154BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

알파테일의 신적 존재이자 메인프레임의 지배자입니다. **다크 블래스터(Dark Blaster — 압도적 위력의 푸른/검은 빔)**, **갓 레이(God Ray — 화면 전체 레이저)**, **블루 마스터리 실**이 시그니처입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Mainframe Awakening* | 푸른색·흰색 코트, 창백한 안광 | 다크 블래스터 연속 사격 + 블루 마스터리 실 견인 |
| **Phase 2** | *B.U.T.T.E.R.F.L.Y / God Ray* | 빛나는 날개/오라, 메인프레임 각성 | 화면 전체를 쓸어버리는 God Ray(안전지대 1곳만 남김) + 안티보이드 삭제 + 다중 다크 블래스터 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **신적 부유 & 오라**: 바닥에 닿지 않고 위압적으로 공중 부유하며 푸른색 디지털 입자 발산.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`e404_p1_dark_blasters`** (`box`: `260 x 220`, `soul`: `red`)
   - 검은 외곽에 푸른 코어를 지닌 Dark Blaster가 소울 이동 경로를 예측(리드 샷)해 발사.
2. **`e404_p1_blue_mastery`** (`box`: `250 x 220`, `soul`: `blue`)
   - 에러의 실보다 강력한 블루 마스터리 텔레키네시스로 소울을 박스 벽에 강하게 고정 후 뼈 투하.
### P2
1. **`e404_p2_god_ray`** (`box`: `380 x 190`, `soul`: `red`)
   - 박스 80% 면적을 덮는 푸른 경고 영역 후 초고속 **God Ray** 발사 → 플레이어는 남은 20% 안전지대로 즉시 피신해야 함!
2. **`e404_p2_mainframe_collapse`** (`box`: `220 x 220`, `soul`: `red`)
   - 안티보이드 삭제 블록 + 8방향 다크 블래스터 서클 피날레.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `error404`를 다크 블래스터와 God Ray 중심으로 고도화해줘.
- `e404_p2_god_ray`: 박스 대부분을 덮는 푸른 빛의 예고 영역이 뜬 뒤 작은 안전 구역만 남기고 일제히 쓸어버리는 God Ray 패턴을 구현해줘.
- `e404_p1_dark_blasters`: 소울의 현재 속도를 계산해 앞길을 예측 사격하는 리드 샷 블래스터를 구현해줘.
```
