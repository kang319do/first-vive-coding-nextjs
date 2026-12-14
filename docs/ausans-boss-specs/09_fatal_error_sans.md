# 09. 페이탈 에러 샌즈 (Fatal_Error!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `fatal_error` | 테마곡: FATAL_CORRUPTION (Gm · 160BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

에러 샌즈에게 코드가 찢겨 탄생한 '살아있는 버그'입니다. **붉은 코드 균열(Code Tears)**, **데이터 스트림 비**, **전투 박스가 찢어져 어긋나는 화면 왜곡**이 시그니처입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Corrupted Code* | 붉은 글리치 실과 찢어진 신체 | 붉은 데이터 스트림 낙하 + 코드 균열 참격 + 팝업 충돌 |
| **Phase 2** | *FATAL_EXCEPTION* | 화면 절반이 붉게 노이즈 깨짐 | 박스 경계선이 찢어지며 좌우로 어긋남 + 붉은 실 포박 + 연쇄 글리치 블래스터 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **신체 분절 글리치**: 보스 스프라이트가 0.5초마다 상하로 슬라이스되어 어긋났다가 돌아오는 디지털 깨짐 효과.
- **붉은 코드 파편**: 보스 주변에 `0x00F4`, `NULL`, `ERR` 텍스트가 떠다님.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`fatal_p1_data_rain`** (`box`: `360 x 190`, `soul`: `red`)
   - 상단에서 `0/1/ERR` 붉은 코드 기둥이 고속 낙하하며 바닥에 닿으면 양옆으로 뼈 파편 비산.
2. **`fatal_p1_code_tears`** (`box`: `250 x 220`, `soul`: `red`)
   - 박스를 가로지르는 붉은 지그재그 공간 균열이 0.5초 예고 후 벌어지며 즉각 레이저 빔 폭발.
### P2
1. **`fatal_p2_box_split_glitch`** (`box`: `320 x 200`, `soul`: `red`)
   - 전투 박스 상단/하단이 잠시 어긋난 것처럼 흔들리는 가운데 붉은 실이 4방향에서 조여오며 블래스터 교차 사격.
2. **`fatal_p2_kernel_panic`** (`box`: `220 x 220`, `soul`: `blue → red`)
   - 4방향 슬램 직후 화면 전체에 붉은 횡선 노이즈가 스치며 다중 붉은 블래스터 동시 발사.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `fatal_error`를 붉은 코드 균열과 디지털 노이즈 컨셉으로 업그레이드해줘.
- `fatal_p1_code_tears`: 지그재그 형태의 붉은 균열 예고선이 뜬 뒤 폭이 넓은 붉은 레이저로 터지는 패턴 구현.
- `fatal_p2_box_split_glitch`: Phase 2에서 박스가 미세하게 수평 슬라이스 글리치로 흔들리고 붉은 실 + 블래스터가 교차하도록 구현해줘.
```
