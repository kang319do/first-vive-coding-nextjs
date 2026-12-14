# 05. 프레시 샌즈 (Fresh!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `fresh` | 테마곡: 90s Radical Funk (Gm · 128BPM) | KARMA: `미적용`

---

## 1. 원작 고증 핵심 요약

90년대 네온 펑크와 스케이트보드, `[YOLO]` 선글라스로 무장한 코믹 호러 캐릭터입니다. Phase 2에서 선글라스가 금이 가거나 벗겨지며 **보라빛 기생충 눈**이 드러나는 반전 공포가 핵심입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *90s Radical Funk* | 네온 모자·스케이트보드, 선글라스 문구가 [YOLO]/[RAD]/[COOL]로 변환 | 128BPM 비트에 맞춘 디스코 바닥 타일 경고, 스케이트보드 돌진, 네온 별 탄막 |
| **Phase 2** | *UN-FRESH PARASITE* | 선글라스 파손 & 보라색 기생충 눈동자 노출, 배경 글리치 | 90s 검열 빔(UN-FRESH CENSOR), 고속 네온 블래스터 교차, 박스 좌우 강제 스크롤 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **스케이트보드 좌우 활주**: 전투 중 보스가 좌우로 미끄러지듯 이동하며 잔상(마젠타/시안)을 남김.
- **선글라스 텍스트 동기화**: 패턴 시작 시 선글라스 위 텍스트가 `[YOLO]` → `[NOPE]` → `[BRUH]`로 바뀌며 박자에 맞춰 바운스.
- **P2 기생충 각성**: P2 진입 시 선글라스 한쪽이 깨지며 보라색 촉수/눈빛이 번뜩이는 공포 컷신.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`fresh_p1_disco_beat_grid`** (`box`: `280 x 200`, `soul`: `red`)
   - 박스를 4x3 디스코 타일로 분할해 128BPM 박자마다 특정 타일들이 형광 핑크/시안으로 점멸 후 폭발.
2. **`fresh_p1_skate_driveby`** (`box`: `420 x 160`, `soul`: `blue`)
   - 프레시가 박스 상단을 스케이트보드로 가로지르며 바닥에 네온 뼈와 90년대 붐박스 음파 링을 떨어뜨림.
3. **`fresh_p1_neon_star_party`** (`box`: `250 x 220`, `soul`: `red`)
   - 회전하는 네온 별 투사체들이 벽에 튕기며 시안/마젠타 소형 블래스터와 교차.
### P2
1. **`fresh_p2_parasite_censor`** (`box`: `220 x 220`, `soul`: `red`)
   - 선글라스가 깨지며 화면에 `[CENSORED]` 붉은 검열 바가 박스 가로/세로를 봉쇄하고 남은 공간에 보라색 눈동자 레이저 발사.
2. **`fresh_p2_radical_overdrive`** (`box`: `340 x 180`, `soul`: `blue → red`)
   - 디스코 그리드 + 무지개 블래스터 링 + 스케이트 뼈 돌진이 쉼 없이 이어지는 피날레.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `fresh`(프레시 샌즈)를 128BPM 리듬 & 기생충 반전 컨셉으로 개선해줘.
- `fresh_p1_disco_beat_grid`: 박스 내부를 그리드 타일로 나눠 경고 점멸 후 터지는 리듬 장판 패턴 구현.
- `fresh_p2_parasite_censor`: Phase 2에서 `[CENSORED]` 검열 바가 박스의 1/3 영역을 주기적으로 차단하고 보라색 레이저를 쏘도록 구현.
- 보스 스프라이트가 좌우로 스케이트를 타듯 부드럽게 왕복하며 시안/마젠타 잔상을 남기게 해줘.
```
