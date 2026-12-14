# AU 샌즈 멀티버스 보스전 (21종) 원작 패턴 설계서

`src/game/ausans/auBossData.js`, `auBattleEngine.js`, `auSprites.js`의 전투 패턴과 캐릭터 움직임을 원작 언더테일 AU 보스전에 가깝게 고도화하기 위한 21종 전수 설계서입니다.

## 공통 엔진 업그레이드 권장사항 (`auBattleEngine.js`)
1. **동적 전투 박스(`b.targetBox`)**: 패턴마다 목표 크기(`w, h`)를 지정하고 `lerp`로 실시간 축소/확장/분할되도록 개선.
2. **타임라인 시퀀스 패턴**: 단순 반복 스폰 대신 `b.patternTimer` 기반 큐로 예고선 → 탄막 → 블래스터의 완급 조절 구현.
3. **신규 소울 모드**: 기존 `red`, `blue` 외에 `green`(불신 파피루스 3페이즈 방패) 추가.
4. **보스 모션·텔레그래프 연동**: 공격 방향 손짓, 실루엣 소환, `BLOCK!` 판정, 화면 회전(`screenAngle`) 등 보스 스프라이트와 탄막 동기화.

## 보스별 설계서 목록 (순서대로)
| # | 보스 ID | 이름 | 파일 |
| :---: | :--- | :--- | :--- |
| 01 | `disbelief` | 불신 파피루스 | [01_disbelief_papyrus.md](./01_disbelief_papyrus.md) |
| 02 | `last_breath` | 라스트 브레스 샌즈 | [02_last_breath_sans.md](./02_last_breath_sans.md) |
| 03 | `bad_time_trio` | 배드 타임 트리오 | [03_bad_time_trio.md](./03_bad_time_trio.md) |
| 04 | `ink` | 잉크 샌즈 | [04_ink_sans.md](./04_ink_sans.md) |
| 05 | `fresh` | 프레시 샌즈 | [05_fresh_sans.md](./05_fresh_sans.md) |
| 06 | `dusttrust` | 더스트 트러스트 샌즈 | [06_dusttrust_sans.md](./06_dusttrust_sans.md) |
| 07 | `dustdust` | 더스트더스트 샌즈 | [07_dustdust_sans.md](./07_dustdust_sans.md) |
| 08 | `error` | 에러 샌즈 | [08_error_sans.md](./08_error_sans.md) |
| 09 | `fatal_error` | 페이탈 에러 샌즈 | [09_fatal_error_sans.md](./09_fatal_error_sans.md) |
| 10 | `swap` | 스왑 샌즈 (블루베리) | [10_underswap_sans.md](./10_underswap_sans.md) |
| 11 | `nightmare` | 나이트메어 샌즈 | [11_nightmare_sans.md](./11_nightmare_sans.md) |
| 12 | `dream` | 드림 샌즈 | [12_dream_sans.md](./12_dream_sans.md) |
| 13 | `hacker` | 해커 샌즈 | [13_hacker_sans.md](./13_hacker_sans.md) |
| 14 | `cross` | 크로스 샌즈 | [14_cross_sans.md](./14_cross_sans.md) |
| 15 | `killer` | 킬러 샌즈 | [15_killer_sans.md](./15_killer_sans.md) |
| 16 | `dust` | 더스트 샌즈 | [16_dust_sans.md](./16_dust_sans.md) |
| 17 | `horror` | 호러 샌즈 | [17_horror_sans.md](./17_horror_sans.md) |
| 18 | `fell` | 언더펠 샌즈 | [18_underfell_sans.md](./18_underfell_sans.md) |
| 19 | `epic` | 에픽 샌즈 | [19_epic_sans.md](./19_epic_sans.md) |
| 20 | `error404` | 에러 404 샌즈 | [20_error404_sans.md](./20_error404_sans.md) |
| 21 | `reaper` | 리퍼 샌즈 | [21_reaper_sans.md](./21_reaper_sans.md) |
