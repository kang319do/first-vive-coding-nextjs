# 06. 더스트 트러스트 샌즈 (Dusttrust!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `dusttrust` | 테마곡: Maniac's Revenge / Slaughter In The Spotlight (Bm · 140BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

광기에 휩싸여 보라빛 쌍검을 휘두르는 Dustswap(Dusttrust) 샌즈입니다. 원작의 핵심은 **극한으로 좁아지는 전투 박스**, **칼날 패링(Parry)**, **보라/파랑/주황 심판의 참격(Judgement Slash)**입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *The Homicidal Lunatic* | 보라빛 쌍검 소환, 미친 듯한 미소 | 박스 축소 + 보라색 검기 교차 + 뼈 슬라이더 |
| **Phase 2** | *Maniac's Revenge* | 검을 쥔 채 20회 패링/회피, 보라색 오라 폭발 | 심판의 참격(화면 전체 경고 후 보라 vs 파랑/주황 안전지대 강제 이동), 고속 블래스터 복제, 4방향 슬램 |
| **Phase 3** | *Slaughter In The Spotlight* | 검이 부러지고 동공이 사라진 공허한 상태 | 파피루스 환영 보라색 뼈(실제로는 파랑 뼈 위장) + 7연속 색깔 뼈 벽 + 'DIE' 뼈 텍스트 돌진 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **쌍검 교차 스윙**: 참격 패턴 직전 보스 스프라이트가 좌우로 급속 텔레포트하며 보라색 X자 검기 잔상을 남김.
- **광기 떨림(Jitter)**: HP가 줄수록 보스 스프라이트 흔들림과 보라색 먼지 파티클 밀도가 증가.
- **P3 공허 눈**: Phase 3에서는 눈빛이 꺼진 채 검을 떨어뜨리고 고개를 숙인 포즈로 전환.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`dusttrust_p1_box_crush`** (`box`: `260→150 정사각`, `soul`: `red`)
   - 전투 중 박스가 서서히 150x150까지 줄어들며 사방에서 보라색 단검과 뼈 슬라이더가 압박.
2. **`dusttrust_p1_twin_slashes`** (`box`: `240 x 220`, `soul`: `red`)
   - 예고선(점선)이 0.45초 먼저 뜬 뒤 초고속 보라색 쌍검 참격이 X자·#자로 교차.
### P2
1. **`dusttrust_p2_judgement_slash`** (`box`: `380 x 190`, `soul`: `red`)
   - 박스가 좌우 절반으로 나뉘어 한쪽은 **보라색 즉사 참격**, 다른 한쪽은 **파랑/주황 참격** 예고 → 플레이어가 색깔 규칙에 맞는 안전지대로 급히 이동해야 함!
2. **`dusttrust_p2_clone_blasters`** (`box`: `230 x 230`, `soul`: `red`)
   - 보라색 가스터 블래스터 2기가 발사된 직후 분열(복제)하여 4기, 8기로 연속 사격.
3. **`dusttrust_p2_maniac_slam`** (`box`: `240 x 240`, `soul`: `blue`)
   - 4방향 초고속 슬램 + 슬램 방향과 반대편에서 주황/파랑 뼈 벽 5연타.
### P3
1. **`dusttrust_p3_spotlight_finale`** (`box`: `360 x 180`, `soul`: `blue → red`)
   - 스포트라이트 조명 아래 파피루스 환영 뼈 + 'DIE' 모양 뼈 투사체 + 마지막 대형 블래스터.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `dusttrust`를 원작 3페이즈(*Maniac's Revenge*, *Slaughter In The Spotlight*) 구조로 업그레이드해줘.
- `patternsP3`를 추가해 3페이즈로 확장 (`dodgesPerPhase: [2, 3, 3]`, `hpPerPhase: [400, 540, 620]`).
- `dusttrust_p2_judgement_slash`: 박스를 두 구역으로 나누어 한쪽은 보라색 고위험 참격, 반대쪽은 파랑(정지)/주황(이동) 참격 예고를 띄워 플레이어가 판단해 피하는 시그니처 패턴을 구현해줘.
- `dusttrust_p1_box_crush`에서 `b.targetBox`가 실시간으로 150px까지 줄어들었다가 복구되도록 해줘.
```
