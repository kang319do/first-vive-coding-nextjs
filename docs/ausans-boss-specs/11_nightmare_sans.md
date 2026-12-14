# 11. 나이트메어 샌즈 (Nightmare!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `nightmare` | 테마곡: Corrupted Negativity (Dm · 138BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

부정적인 감정을 먹고 자란 검은 액체 형태의 군주입니다. 등 뒤의 **4개 검은 촉수**, **유도 검은 사과**, **촉수 찌르기 및 바닥 웅덩이**가 핵심 무기입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Lord of Negativity* | 검은 점액질 몸체, 청록색 외눈, 등 뒤 4촉수 | 촉수 가로/세로 찌르기 + 유도 검은 사과 폭발 |
| **Phase 2** | *Abyssal Corruption* | 촉수 6개로 증가, 주변 어둠 심화 | 사방 촉수 포위망 + 바닥 검은 점액 장판(밟으면 슬로우/피해) + 4방향 슬램 + 청록 블래스터 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **촉수 일렁임**: `auSprites.js` 또는 보스 배경에 등 뒤 4개의 검은 촉수가 사인파로 꿈틀거리며, 촉수 공격 시 해당 방향 촉수가 화면 밖에서 박스 안으로 뻗어 들어옴.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`nightmare_p1_tentacle_stab`** (`box`: `280 x 210`, `soul`: `red`)
   - 박스 테두리 4방향에서 붉은/청록 경고선이 뜬 뒤 날카로운 검은 촉수가 박스 관통 찌르기(0.6s 유지 후 회수).
2. **`nightmare_p1_black_apple_homing`** (`box`: `260 x 220`, `soul`: `red`)
   - 소울을 천천히 추적하는 검은 사과 3개가 1.8초 후 사방 8방향 가시 파편으로 폭발.
### P2
1. **`nightmare_p2_slime_floor`** (`box`: `380 x 180`, `soul`: `blue`)
   - 바닥 일부 구간에 검은 점액 웅덩이 생성(밟으면 점프력 감소/지속 피해) + 공중 촉수 횡베기.
2. **`nightmare_p2_abyss_cage`** (`box`: `210 x 210`, `soul`: `red`)
   - 촉수 4개가 박스 네 모서리를 감싸며 좁히는 사이 청록색 가스터 블래스터 4연사.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `nightmare`를 4촉수 찌르기와 검은 사과 폭발 중심으로 강화해줘.
- `nightmare_p1_tentacle_stab`: 경고선 후 박스 내부를 관통해 뻗어 나왔다가 회수되는 굵은 검은 촉수 엔티티 구현.
- `nightmare_p1_black_apple_homing`: 추적 후 8방향 파편으로 터지는 검은 사과 구현.
- 보스 뒤편에 꿈틀거리는 4개의 검은 촉수 실루엣을 실시간으로 그려줘.
```
