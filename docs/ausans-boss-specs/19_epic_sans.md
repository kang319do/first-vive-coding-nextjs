# 19. 에픽 샌즈 (Epic!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `epic` | 테마곡: Epictale / BRUH MEGALOVANIA (Em · 148BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

`BRUH!` 유행어와 보라색 눈빛, 밈(Meme)과 압도적 전투력을 겸비한 에픽테일 샌즈입니다. **거대 보라색 Epic Blaster**, **고무 오리(Rubber Chicken) / BRUH 텍스트 투사체**, **초고속 콤보**가 매력입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *BRUH Moment* | 보라색 후드, 한쪽 눈 보라빛 섬광 | 보라색 Epic Blaster + `[BRUH]` 텍스트 탄막 + 고속 뼈 웨이브 |
| **Phase 2** | *MEME OVERDRIVE* | 보라색 오라 폭발, 선글라스/밈 연출 | 초대형 보라색 블래스터 레이저 + 4방향 슬램 + 전방위 별/뼈 폭풍 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **BRUH 팝업**: 강한 패턴 발동 시 보스 옆에 보라색 `BRUH!` 말풍선/이펙트가 0.5초간 튀어나옴.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`epic_p1_bruh_blasters`** (`box`: `260 x 220`, `soul`: `red`)
   - 보라색 Epic Blaster들이 `[BRUH]` 효과음과 함께 X자·십자·대각선으로 초고속 연사.
2. **`epic_p1_meme_rain`** (`box`: `360 x 180`, `soul`: `red`)
   - 상단에서 `BRUH`, 보라색 뼈, 네온 별이 리듬감 있게 쏟아지는 웨이브.
### P2
1. **`epic_p2_hyper_blaster_beam`** (`box`: `240 x 220`, `soul`: `red`)
   - 화면 절반을 덮는 초대형 보라색 Epic Blaster 2기가 좌우 교차 발사.
2. **`epic_p2_bruh_slam_combo`** (`box`: `230 x 230`, `soul`: `blue`)
   - 4방향 중력 슬램 + 주황/파랑 고속 뼈 벽 교차.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `epic`(에픽 샌즈)을 보라색 Epic Blaster와 `BRUH!` 밈 연출 중심으로 업그레이드해줘.
- `epic_p1_bruh_blasters`, `epic_p2_hyper_blaster_beam`에서 굵고 화려한 보라색 빔과 `BRUH!` 텍스트 탄막/팝업을 구현해줘.
```
