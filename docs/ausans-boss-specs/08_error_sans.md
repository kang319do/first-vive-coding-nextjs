# 08. 에러 샌즈 (Error!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `error` | 테마곡: ERROR / Anti-Void Annihilation (F#m · 148BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

AU의 파괴자이자 안티보이드(Anti-Void)의 지배자입니다. 핵심 기믹은 **파란 꼭두각시 실(Blue Strings)로 소울을 끌어당겨 속박**, **윈도우 에러 팝업 창으로 시야/이동 방해**, **코드 삭제(DELETE)**입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Anomaly Detected* | 얼굴의 [ERROR] 텍스트, 붉은/노란/파란 눈 | 에러 팝업 창 생성 + 글리치 뼈 + 파란 실로 소울 끌어당기기 |
| **Phase 2** | *System Corruption* | 글리치 노이즈 심화, 실 다발 전개 | 거미줄 같은 파란 실 트랩 + 검은색 에러 블래스터 교차 사격 |
| **Phase 3** | *Anti-Void Deletion* | 백색 안티보이드 배경 전환, 버튼 강제 조작 | 화면 상단에서 `[DELETE]` / `[ERASE]` 텍스트 블록 낙하 + 전방위 실 속박 후 초대형 에러 블래스터 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **[ERROR] 잔상 & 좌표 떨림**: 보스 스프라이트 주변에 `ERROR` 문자열과 픽셀 깨짐 사각형이 랜덤하게 깜빡임.
- **꼭두각시 손짓**: 파란 실 공격 시 양손을 들어 올리며 실이 소울 쪽으로 뻗어나가는 텔레그래프.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`error_p1_popup_barrage`** (`box`: `340 x 200`, `soul`: `red`)
   - 박스 내부에 `[FATAL ERROR]` 작은 창들이 0.7초 경고 후 실체화되어 이동 공간을 막고 그 틈으로 글리치 뼈 발사.
2. **`error_p1_puppet_pull`** (`box`: `260 x 220`, `soul`: `red`)
   - 파란 실이 소울을 0.8초간 특정 방향(블래스터 조준선 쪽)으로 강제 견인 → 플레이어가 반대 방향키로 버티며 탈출해야 함!
### P2
1. **`error_p2_string_web`** (`box`: `240 x 240`, `soul`: `red`)
   - 박스 가로·세로에 파란 실 선들이 거미줄처럼 깔린 뒤, 실이 붉게 점멸하며 당겨지는 순간 절단 판정 + 검은 블래스터.
2. **`error_p2_glitch_corridor`** (`box`: `400 x 170`, `soul`: `blue`)
   - 일부 뼈가 순간이동(위치 글리치)하며 다가오는 변칙 뼈 통로.
### P3
1. **`error_p3_antivoid_erase`** (`box`: `280 x 200`, `soul`: `red`)
   - 배경이 하얀 안티보이드로 반전되며 `[DELETE]` 블록 낙하 + 중앙 실 속박 + 초대형 검은/붉은 에러 블래스터.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `error`(에러 샌즈)를 파란 실 속박과 안티보이드 삭제 기믹 중심으로 고도화해줘.
- `error_p1_puppet_pull`: 파란 실이 보스/벽에서 소울로 연결되어 0.8초 동안 소울에 강제 인력(`vx/vy` 당김)을 적용하고, 동시에 그 지점을 겨냥한 블래스터가 충전되는 긴장감 있는 패턴을 구현해줘.
- `error_p1_popup_barrage`: 박스 안에 `[ERROR]` 팝업 장애물이 생겨 이동 경로를 제한하는 기믹 추가.
- `error_p3_antivoid_erase`: Phase 3에서 배경을 안티보이드(백색/글리치)로 전환하고 `[DELETE]` 낙하 블록 + 대형 에러 블래스터를 구현해줘.
```
