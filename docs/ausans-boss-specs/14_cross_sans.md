# 14. 크로스 샌즈 (Cross!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `cross` | 테마곡: X-Tale / OVERWRITE (F#m · 146BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

X-Tale의 생존자이자 반쪽 영혼(몬스터+인간)을 지닌 전사입니다. 거대한 **해킹 나이프(X-Blade)**와 **보라색 `[OVERWRITE]` 버튼**으로 전투 규칙 자체를 덮어씁니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *TIMELINE X* | 흑백 대비 복장, 거대한 붉은/보라 X자 대검 | 대검 X자 참격 + 뼈+칼날 혼합 웨이브 + 4방향 슬램 |
| **Phase 2** | *OVERWRITE PROTOCOL* | 보라색 OVERWRITE 버튼 발동, X-차라 교대 공명 | OVERWRITE 발동 시 박스 크기·소울 모드·배경 흑백 반전 강제 덮어쓰기 + 초거대 검기 + X-블래스터 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **흑백 반전 & OVERWRITE 버튼**: 공격 전환 시 보스 상단에 거대한 보라색 `[OVERWRITE]` 버튼이 떠서 눌리는 컷신 연출.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`cross_p1_xblade_slash`** (`box`: `260 x 220`, `soul`: `red`)
   - 거대 X-Blade가 박스를 대각선으로 가른 뒤, 베인 자리에서 0.4초 후 흰/붉은 칼날 투사체가 양옆으로 퍼짐.
2. **`cross_p1_royal_guard_combo`** (`box`: `380 x 180`, `soul`: `blue`)
   - 중력 슬램 + 바닥 뼈 웨이브 위로 공중 회전 칼날이 날아오는 근접+원거리 복합 패턴.
### P2
1. **`cross_p2_overwrite_reality`** (`box`: `320→180 변형`, `soul`: `blue ↔ red`)
   - 1.5초마다 `[OVERWRITE]` 효과음과 함께 화면 흑백 반전 + 소울 색상(빨강↔파랑)과 박스 크기가 강제 덮어써지며 X-블래스터 연사.
2. **`cross_p2_xchara_resonance`** (`box`: `230 x 230`, `soul`: `red`)
   - 보라색/붉은색 교차 참격 폭풍과 4모서리 X-블래스터 피날레.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `cross`(크로스 샌즈)를 X-Blade 검기와 `[OVERWRITE]` 기믹 중심으로 고도화해줘.
- `cross_p2_overwrite_reality`: 패턴 도중 `[OVERWRITE]` 배너가 번쩍이며 박스 크기, 소울 모드(`red`/`blue`), 배경 색상이 강제로 전환되는 현실 조작 기믹을 구현해줘.
- `cross_p1_xblade_slash`: 대각선 참격 후 베인 선상에서 2차 칼날 파편이 퍼지는 연출 추가.
```
