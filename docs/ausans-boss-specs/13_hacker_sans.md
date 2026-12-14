# 13. 해커 샌즈 (Hacker!Sans) 원작 패턴 설계서 & Antigravity 적용 가이드

> 대상 파일: `src/game/ausans/auBossData.js`, `src/game/ausans/auBattleEngine.js`, `src/game/ausans/auSprites.js`  
> 보스 ID: `hacker` | 테마곡: SYSTEM_OVERRIDE // TIME_FREEZE (Am · 155BPM) | KARMA: `적용`

---

## 1. 원작 고증 핵심 요약

게임 시스템과 시간을 해킹하는 사이버 샌즈입니다. 시그니처는 **시간 정지(TIME FREEZE — 화면이 회색으로 멈춘 사이 탄막이 깔리고 해제와 동시에 날아옴)**와 **조작 반전/코드 오버라이드**입니다.

| 페이즈 | 원작 테마곡 | 외형·모션 특징 | 핵심 기믹 & 공격 성격 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | *Firewall Breach* | 매트릭스 녹색 코드, 디지털 바이저 | 시간 정지 후 동시 사격 + 코드 명령어 빔 |
| **Phase 2** | *Root Access Granted* | 화면 상단 `[SYSTEM OVERRIDE]` 터미널 출력 | 조작키 좌우 반전 디버프(2초) + 픽셀 분해 탄막 + 녹색 사이버 블래스터 |

---

## 2. 캐릭터 움직임 & 연출(텔레그래프) 설계

- **홀로그램 스캔라인**: 보스 스프라이트 위에 녹색 스캔라인과 디지털 바이저 발광 효과.

---

## 3. 페이즈별 세부 공격 패턴 데이터 (타임라인 기반)

### P1
1. **`hacker_p1_time_freeze`** (`box`: `260 x 220`, `soul`: `red`)
   - `[ZA WARUDO / TIME FREEZE]` 1.0초간 화면이 흑백 정지하며 주변에 블래스터 5기와 뼈들이 배치 → 정지 해제 순간 일제히 발사!
2. **`hacker_p1_code_override`** (`box`: `360 x 180`, `soul`: `red`)
   - 우측에서 `sudo rm -rf`, `OVERFLOW` 같은 녹색 텍스트 히트박스가 가로질러 날아옴.
### P2
1. **`hacker_p2_reverse_input`** (`box`: `240 x 220`, `soul`: `red`)
   - 2.5초간 `[INPUT INVERTED]` 경고가 뜨며 소울 방향키가 반대로 작동하는 가운데 뼈 웨이브 회피.
2. **`hacker_p2_pixel_storm`** (`box`: `220 x 220`, `soul`: `red`)
   - 사방에서 픽셀 블록들이 모여들었다가 8방향으로 산개하는 사이버 블래스터 콤보.

---

## 4. Antigravity 적용용 프롬프트 (복사용)

```text
`auBossData.js`와 `auBattleEngine.js`의 `hacker`를 시간 정지·입력 반전 기믹으로 강화해줘.
- `hacker_p1_time_freeze`: 1초간 게임 내 투사체와 배경을 흑백 정지(소울만 미세 이동 가능)시킨 뒤 블래스터 여러 기를 미리 깔아두고, 정지 해제와 동시에 일제 발사하는 연출 구현.
- `hacker_p2_reverse_input`: 일정 시간 동안 플레이어 이동 입력을 반전시키고 박스 상단에 `[INPUT INVERTED]` 경고를 띄우는 기믹 추가.
```
