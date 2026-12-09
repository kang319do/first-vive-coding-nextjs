/**
 * UMRPG Ch.1 ~ Ch.4 초대형 2.5배 확장 월드 (각 챕터 9,500 ~ 10,500px 대장정 + 챕터당 4개 필수 옆면 점프맵!)
 *
 * - 모든 방은 탑다운 ↔ 옆면이 동일한 X 좌표계(0 ~ width)를 공유합니다.
 * - 각 단절 지형(마력 틈새 · 공원 연못 · 산악 협곡 · 아지트 심연) 양옆의 [🔄 시점 전환 프리즘]에서
 *   [Enter]를 누르면 같은 방이 그 자리에서 옆면(점프맵)으로 전환됩니다!
 */

export { CHAPTER_INFO, CUTSCENES } from './chapters1to4';

// Automatically builds perfectly aligned floor landmasses around every chasm (zero gaps!)
function buildFloorSegments(width, chasms) {
  const sorted = [...chasms].sort((a, b) => a.x - b.x);
  const floors = [];
  let cursor = 0;
  for (const c of sorted) {
    if (c.x > cursor) {
      floors.push({ x: cursor, y: 520, w: c.x - cursor, h: 80, kind: 'floor' });
    }
    cursor = c.x + c.w;
  }
  if (width > cursor) {
    floors.push({ x: cursor, y: 520, w: width - cursor, h: 80, kind: 'floor' });
  }
  return floors;
}

// Automatically builds paired left/right Flip Prisms on safe ground next to every chasm!
function buildChasmPrisms(prefix, chasms) {
  const prisms = [];
  chasms.forEach((c, idx) => {
    const n = idx + 1;
    prisms.push({
      id: `prism_${prefix}_${n}l`,
      x: c.x - 65,
      y: 380,
      sideY: 472,
      label: `${c.shortName || `구간 ${n}`} 진입 프리즘`,
    });
    prisms.push({
      id: `prism_${prefix}_${n}r`,
      x: c.x + c.w + 65,
      y: 380,
      sideY: 472,
      label: `${c.shortName || `구간 ${n}`} 복귀 프리즘`,
    });
  });
  return prisms;
}

// Automatically builds matching bottom hazards under every chasm!
function buildChasmHazards(chasms) {
  return chasms.map((c) => ({ x: c.x, y: 552, w: c.w, h: 48, kind: 'spike' }));
}

// Builds guaranteed-clearable stepping platforms & moving platforms across any chasm!
function buildCrossingPlatforms(c, style = 'mixed') {
  const x0 = c.x;
  const w = c.w;
  if (style === 'wave') {
    return [
      { x: x0 + 25, y: 440, w: 120, h: 22, kind: 'platform' },
      { x: x0 + Math.round(w * 0.3), y: 375, w: 125, h: 22, kind: 'moving', moveAxis: 'y', moveRange: 50, moveSpeed: 1.55 },
      { x: x0 + Math.round(w * 0.56), y: 355, w: 125, h: 22, kind: 'platform' },
      { x: x0 + w - 150, y: 430, w: 125, h: 22, kind: 'platform' },
    ];
  }
  if (style === 'slide') {
    return [
      { x: x0 + 25, y: 440, w: 120, h: 22, kind: 'platform' },
      { x: x0 + Math.round(w * 0.31), y: 385, w: 125, h: 22, kind: 'moving', moveAxis: 'x', moveRange: 52, moveSpeed: 1.65 },
      { x: x0 + Math.round(w * 0.6), y: 325, w: 130, h: 22, kind: 'platform' },
      { x: x0 + w - 155, y: 430, w: 130, h: 22, kind: 'platform' },
    ];
  }
  return [
    { x: x0 + 25, y: 440, w: 120, h: 22, kind: 'platform' },
    { x: x0 + Math.round(w * 0.27), y: 375, w: 120, h: 22, kind: 'platform' },
    { x: x0 + Math.round(w * 0.52), y: 325, w: 125, h: 22, kind: 'moving', moveAxis: 'y', moveRange: 55, moveSpeed: 1.6 },
    { x: x0 + w - 155, y: 425, w: 130, h: 22, kind: 'platform' },
  ];
}

// =====================================================================
// CHAPTER 1 HOME (9,500px — 2.5x expanded!)
// =====================================================================
const CH1_CHASMS = [
  {
    id: 'chasm_ch1_1',
    x: 1180,
    y: 48,
    w: 580,
    h: 724,
    kind: 'magic',
    shortName: '거실 틈새①',
    label: '거실 마력 틈새 ① (옆면 시점으로 점프!)',
    hint: '⚡ 거실 바닥이 갈라졌다! [🔄 프리즘]에서 [Enter]로 옆면 시점으로 바꿔 건너자!',
  },
  {
    id: 'chasm_ch1_2',
    x: 3150,
    y: 48,
    w: 620,
    h: 724,
    kind: 'magic',
    shortName: '주방 균열②',
    label: '주방 지하 균열 ② (옆면 시점으로 점프!)',
    hint: '⚡ 부엌 바닥이 무너졌다! [🔄 프리즘]에서 [Enter]로 옆면 점프로 건너자!',
  },
  {
    id: 'chasm_ch1_3',
    x: 5350,
    y: 48,
    w: 640,
    h: 724,
    kind: 'magic',
    shortName: '안방 균열③',
    label: '안방 복도 대균열 ③ (옆면 시점으로 점프!)',
    hint: '⚡ 안방으로 가는 복도가 찢어졌다! [🔄 프리즘]에서 [Enter]로 옆면 시점으로 전환!',
  },
  {
    id: 'chasm_ch1_4',
    x: 7550,
    y: 48,
    w: 660,
    h: 724,
    kind: 'magic',
    shortName: '베란다 심연④',
    label: '베란다 마력 균열 ④ (옆면 점프로 다용도실 돌파!)',
    hint: '⚡ 다용도실 앞 마지막 균열이다! [🔄 프리즘]에서 [Enter]로 옆면 점프 돌파!',
  },
];

// =====================================================================
// CHAPTER 2 PARK (10,000px — 2.5x expanded!)
// =====================================================================
const CH2_CHASMS = [
  {
    id: 'chasm_ch2_1',
    x: 920,
    y: 48,
    w: 660,
    h: 744,
    kind: 'water',
    shortName: '공원 연못①',
    label: '넓은 공원 연못 ① (옆면 달리기로 점프 돌파!)',
    hint: '💧 넓은 연못이 가로막고 있다! [🔄 프리즘]에서 [Enter]로 옆면 시점으로 전환!',
  },
  {
    id: 'chasm_ch2_2',
    x: 3120,
    y: 48,
    w: 680,
    h: 744,
    kind: 'water',
    shortName: '장미 수로②',
    label: '장미 정원 수로 ② (옆면 점프로 돌파!)',
    hint: '💧 장미 정원 앞 깊은 수로다! [🔄 프리즘]에서 [Enter]로 옆면 시점으로 건너자!',
  },
  {
    id: 'chasm_ch2_3',
    x: 5450,
    y: 48,
    w: 700,
    h: 744,
    kind: 'water',
    shortName: '음악당 호수③',
    label: '야외 음악당 대호수 ③ (옆면 시점으로 돌파!)',
    hint: '💧 야외 음악당 대호수다! [🔄 프리즘]에서 [Enter]로 옆면 점프로 넘어가자!',
  },
  {
    id: 'chasm_ch2_4',
    x: 7850,
    y: 48,
    w: 700,
    h: 744,
    kind: 'water',
    shortName: '시계탑 운하④',
    label: '시계탑 운하 수로 ④ (옆면 점프로 정원 돌입!)',
    hint: '💧 시계탑 정원 앞 마지막 운하다! [🔄 프리즘]에서 [Enter]로 옆면 전환!',
  },
];

// =====================================================================
// CHAPTER 3 MOUNTAIN (10,500px — 2.5x expanded!)
// =====================================================================
const CH3_CHASMS = [
  {
    id: 'chasm_ch3_1',
    x: 960,
    y: 48,
    w: 720,
    h: 744,
    kind: 'cliff',
    shortName: '산악 협곡①',
    label: '깎아지른 산악 협곡 ① (옆면 더블점프 돌파!)',
    hint: '🏔️ 깊은 협곡이다! [🔄 프리즘]에서 [Enter]로 옆면으로 바꿔 더블점프로 넘자!',
  },
  {
    id: 'chasm_ch3_2',
    x: 3320,
    y: 48,
    w: 720,
    h: 744,
    kind: 'cliff',
    shortName: '폭포 절벽②',
    label: '지하 폭포 절벽 ② (옆면 더블점프·대시 돌파!)',
    hint: '🏔️ 지하 폭포 위 절벽이다! [🔄 프리즘]에서 [Enter]로 옆면 점프로 건너자!',
  },
  {
    id: 'chasm_ch3_3',
    x: 5750,
    y: 48,
    w: 740,
    h: 744,
    kind: 'cliff',
    shortName: '안개 능선③',
    label: '안개 능선 대협곡 ③ (옆면 총력 점프 돌파!)',
    hint: '🏔️ 짙은 안개 속 협곡이다! [🔄 프리즘]에서 [Enter]로 옆면 전환!',
  },
  {
    id: 'chasm_ch3_4',
    x: 8250,
    y: 48,
    w: 760,
    h: 744,
    kind: 'cliff',
    shortName: '뇌전 절벽④',
    label: '뇌전 절벽 협곡 ④ (옆면 돌파로 산 정상 돌입!)',
    hint: '⚡ 번개가 치는 정상 절벽이다! [🔄 프리즘]에서 [Enter]로 옆면 시점 전환!',
  },
];

// =====================================================================
// CHAPTER 4 HIDEOUT (10,250px — 2.5x expanded!)
// =====================================================================
const CH4_CHASMS = [
  {
    id: 'chasm_ch4_1',
    x: 980,
    y: 48,
    w: 700,
    h: 724,
    kind: 'magic',
    shortName: '1차 심연①',
    label: '1차 마법 심연 ① (옆면 시점으로 돌파!)',
    hint: '🔥 보라빛 마법 심연이다! [🔄 프리즘]에서 [Enter]로 옆면 시점으로 바꿔 돌파하자!',
  },
  {
    id: 'chasm_ch4_2',
    x: 3250,
    y: 48,
    w: 720,
    h: 724,
    kind: 'magic',
    shortName: '차원 심연②',
    label: '2차 차원 심연 ② (옆면 시점으로 돌파!)',
    hint: '🔥 거울 대전당 앞 차원 심연이다! [🔄 프리즘]에서 [Enter]로 옆면 전환!',
  },
  {
    id: 'chasm_ch4_3',
    x: 5650,
    y: 48,
    w: 720,
    h: 724,
    kind: 'magic',
    shortName: '대결계 심연③',
    label: '3차 대결계 심연 ③ (옆면 시점으로 돌파!)',
    hint: '🔥 마법 실험실로 가는 대결계 심연이다! [🔄 프리즘]에서 [Enter]로 돌파!',
  },
  {
    id: 'chasm_ch4_4',
    x: 8050,
    y: 48,
    w: 740,
    h: 724,
    kind: 'magic',
    shortName: '알현실 심연④',
    label: '최종 알현실 대심연 ④ (옆면 총력 점프 돌파!)',
    hint: '🔥 괴한의 알현실 앞 마지막 심연이다! [🔄 프리즘]에서 [Enter]로 옆면 전환!',
  },
];

// =====================================================================
// CHAPTER 5 TRAINING GROUND (10,400px — Full-Scale 2.5x Chapter!)
// =====================================================================
const CH5_CHASMS = [
  {
    id: 'chasm_ch5_1',
    x: 1020,
    y: 48,
    w: 720,
    h: 724,
    kind: 'cliff',
    shortName: '1관문 낭떠러지',
    label: '수련 1관문: 허수아비 낭떠러지 ① (옆면 점프 돌파!)',
    hint: '🥋 첫 번째 수련 관문이다! [🔄 프리즘]에서 [Enter]로 옆면 시점으로 바꿔 돌파하자!',
  },
  {
    id: 'chasm_ch5_2',
    x: 3340,
    y: 48,
    w: 720,
    h: 724,
    kind: 'cliff',
    shortName: '2관문 계곡',
    label: '수련 2관문: 중력 기둥 계곡 ② (옆면 더블점프 돌파!)',
    hint: '🥋 두 번째 수련 관문이다! [🔄 프리즘]에서 [Enter]로 옆면 시점으로 전환!',
  },
  {
    id: 'chasm_ch5_3',
    x: 5720,
    y: 48,
    w: 740,
    h: 724,
    kind: 'magic',
    shortName: '3관문 유성협곡',
    label: '수련 3관문: 유성 발판 협곡 ③ (옆면 총력 점프 돌파!)',
    hint: '✨ 세 번째 수련 관문이다! [🔄 프리즘]에서 [Enter]로 옆면 점프 돌파!',
  },
  {
    id: 'chasm_ch5_4',
    x: 8140,
    y: 48,
    w: 760,
    h: 724,
    kind: 'magic',
    shortName: '최종관문 심연',
    label: '수련 최종관문: 한계 돌파의 심연 ④ (옆면 점프 돌파!)',
    hint: '🔥 진실의 거울 제단 앞 마지막 심연이다! [🔄 프리즘]에서 [Enter]로 돌파하자!',
  },
];

// =====================================================================
// CHAPTER 6 SECRET LAB (8,600px — Forced Experiment & Monsterization!)
// =====================================================================
const CH6_CHASMS = [
  {
    id: 'chasm_ch6_1',
    x: 1120,
    y: 48,
    w: 680,
    h: 724,
    kind: 'magic',
    shortName: '시약 수조①',
    label: '실험실 보라빛 시약 수조 ① (옆면 점프 돌파!)',
    hint: '🧪 마력 시약 수조가 가로막고 있다! [🔄 프리즘]에서 [Enter]로 옆면 점프 전환!',
  },
  {
    id: 'chasm_ch6_2',
    x: 3820,
    y: 48,
    w: 720,
    h: 724,
    kind: 'magic',
    shortName: '고압 배양구덩이②',
    label: '고압 배양 수조 ② (옆면 더블점프·대시 돌파!)',
    hint: '🧪 배양 구덩이다! [🔄 프리즘]에서 [Enter]로 옆면 점프 돌파!',
  },
  {
    id: 'chasm_ch6_3',
    x: 6520,
    y: 48,
    w: 740,
    h: 724,
    kind: 'magic',
    shortName: '코어 심연③',
    label: '마력 주입 코어 심연 ③ (옆면 총력 점프 돌파!)',
    hint: '⚡ 중앙 마력 주입실 앞 심연이다! [🔄 프리즘]에서 [Enter]로 옆면 전환!',
  },
];

// =====================================================================
// CHAPTER 7 MIRROR WORLD (7,800px — Fight Your Monsterized Reflection!)
// =====================================================================
const CH7_CHASMS = [
  {
    id: 'chasm_ch7_1',
    x: 1220,
    y: 48,
    w: 700,
    h: 724,
    kind: 'magic',
    shortName: '거울 균열①',
    label: '깨진 거울 차원 균열 ① (옆면 점프 돌파!)',
    hint: '🪞 깨진 거울 틈새다! [🔄 프리즘]에서 [Enter]로 옆면 점프로 건너자!',
  },
  {
    id: 'chasm_ch7_2',
    x: 4220,
    y: 48,
    w: 740,
    h: 724,
    kind: 'magic',
    shortName: '심연의 거울②',
    label: '진실의 거울 대균열 ② (옆면 점프로 나아가자!)',
    hint: '🪞 거울 속 [괴물화된 나]가 기다리고 있다! [🔄 프리즘]에서 [Enter]로 옆면 돌파!',
  },
];

export const TOPDOWN_ROOMS = {
  // ================= CHAPTER 1: 집 (총 9,500px + 지하실 4,050px!) =================
  ch1_home: {
    id: 'ch1_home',
    chapter: 1,
    code: '1-1',
    name: '우리 집 대탐험 (9,500px)',
    theme: 'home',
    sideTheme: 'bedroom',
    bgm: 'ch1_home',
    width: 9500,
    height: 820,
    defaultSpawn: { x: 140, y: 260 },
    isTutorialRoom: true,
    rugs: [
      { x: 75, y: 110, w: 380, h: 290, color: '#312e81', border: '#6366f1', label: '내 방' },
      { x: 540, y: 240, w: 540, h: 280, color: '#3b2459', border: '#8b5cf6', label: '2층 긴 복도' },
      { x: 1840, y: 130, w: 1200, h: 540, color: '#164e63', border: '#38bdf8', label: '넓은 부엌 & 식당' },
      { x: 3860, y: 140, w: 1380, h: 520, color: '#312e81', border: '#818cf8', label: '아빠 서재 & 공부방' },
      { x: 6080, y: 140, w: 1360, h: 520, color: '#1e3a5f', border: '#34d399', label: '안방 복도 & 베란다 정원' },
      { x: 8300, y: 140, w: 1120, h: 540, color: '#3b0764', border: '#f43f5e', label: '다용도실 & 지하실 입구' },
    ],
    walls: [
      { x: 0, y: 0, w: 9500, h: 48, kind: 'wall' },
      { x: 0, y: 772, w: 9500, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 820, kind: 'wall' },
      { x: 9452, y: 0, w: 48, h: 820, kind: 'wall' },
      // 내 방 벽 + 문
      { x: 480, y: 48, w: 36, h: 260, kind: 'wall' },
      { x: 480, y: 440, w: 36, h: 332, kind: 'wall' },
      // 구역별 가구
      { x: 660, y: 120, w: 130, h: 48, kind: 'furniture', label: '책장' },
      { x: 860, y: 580, w: 140, h: 48, kind: 'furniture', label: '거실 소파' },
      { x: 2080, y: 150, w: 220, h: 52, kind: 'furniture', label: '주방 식탁' },
      { x: 2560, y: 560, w: 190, h: 52, kind: 'furniture', label: '아일랜드 조리대' },
      { x: 4160, y: 150, w: 220, h: 52, kind: 'furniture', label: '서재 대책장' },
      { x: 4680, y: 560, w: 180, h: 52, kind: 'furniture', label: '공부 책상' },
      { x: 6380, y: 150, w: 200, h: 52, kind: 'furniture', label: '베란다 화분대' },
      { x: 6920, y: 560, w: 180, h: 52, kind: 'furniture', label: '안방 장롱' },
      { x: 8540, y: 160, w: 160, h: 48, kind: 'furniture', label: '세탁 바구니' },
    ],
    chasms: CH1_CHASMS,
    flipPrisms: buildChasmPrisms('ch1', CH1_CHASMS),
    barriers: [
      {
        id: 'bar_ch1_basement',
        x: 9240,
        y: 630,
        w: 160,
        h: 32,
        requiredDefeated: ['ambush_vacuum'],
        hint: '🔒 폭주 청소기의 마력이 지하실 문을 막고 있다!',
      },
    ],
    chests: [
      {
        id: 'td_ch1_bandage',
        x: 260,
        y: 135,
        reward: { type: 'item', itemId: 'bandage', count: 2 },
        msg: '책상 위 상자에서 [구급 반창고 ×2]를 얻었다!',
      },
      {
        id: 'td_ch1_onigiri',
        x: 2150,
        y: 230,
        reward: { type: 'item', itemId: 'onigiri', count: 2 },
        msg: '식탁 위에서 [엄마표 주먹밥 ×2]를 챙겼다!',
      },
      {
        id: 'td_ch1_tape',
        x: 2880,
        y: 620,
        reward: { type: 'item', itemId: 'insulation_tape', count: 2 },
        msg: '부엌 서랍에서 [절연 테이프 ×2]를 발견했다!',
      },
      {
        id: 'td_ch1_study_noodle',
        x: 4460,
        y: 170,
        reward: { type: 'item', itemId: 'cup_noodle', count: 2 },
        msg: '서재 비상식량 [따끈한 컵라면 ×2] 발견!',
      },
      {
        id: 'td_ch1_veranda_soda',
        x: 6680,
        y: 610,
        reward: { type: 'item', itemId: 'park_soda', count: 2 },
        msg: '베란다 아이스박스에서 [시원한 사이다 ×2] 획득!',
      },
      {
        id: 'td_ch1_util_drink',
        x: 8460,
        y: 615,
        reward: { type: 'item', itemId: 'energy_drink', count: 1 },
        msg: '다용도실 선반에서 [파워 에너지드링크 ×1] 획득!',
      },
    ],
    savePoints: [
      { id: 'sv_ch1_hall', x: 960, y: 200 },
      { id: 'sv_ch1_kit', x: 2960, y: 210 },
      { id: 'sv_ch1_study', x: 5120, y: 210 },
      { id: 'sv_ch1_veranda', x: 7320, y: 210 },
      { id: 'sv_ch1_util', x: 8480, y: 210 },
    ],
    relics: [],
    ambushes: [
      {
        id: 'ambush_clock',
        enemyId: 'clock',
        x: 580,
        y: 280,
        w: 140,
        h: 180,
        warningText: '⚡ 앗!! 복도 선반 위 탁상시계가 예고 없이 괴물로 변해 덮쳐왔다!!',
      },
      {
        id: 'ambush_toaster',
        enemyId: 'toaster',
        x: 2080,
        y: 330,
        w: 150,
        h: 180,
        warningText: '⚡ 앗!! 주방 구석에서 분노한 토스터기가 튀어나왔다!!',
      },
      {
        id: 'ambush_toaster_2',
        enemyId: 'clock',
        x: 2660,
        y: 310,
        w: 140,
        h: 190,
        warningText: '⚡ 앗!! 주방 벽시계마저 미쳐 날뛰며 덤벼든다!!',
      },
      {
        id: 'ambush_study_clock',
        enemyId: 'clock',
        x: 4220,
        y: 310,
        w: 150,
        h: 200,
        warningText: '⚡ 앗!! 서재 책상 위 알람시계가 울부짖으며 덮쳐왔다!!',
      },
      {
        id: 'ambush_study_toast',
        enemyId: 'toaster',
        x: 4820,
        y: 310,
        w: 150,
        h: 200,
        warningText: '⚡ 앗!! 야식용 미니 토스터기가 불꽃을 튀며 돌진한다!!',
      },
      {
        id: 'ambush_veranda_1',
        enemyId: 'toaster',
        x: 6520,
        y: 300,
        w: 150,
        h: 210,
        warningText: '⚡ 앗!! 베란다 전기그릴 토스터가 붉게 달아오르며 습격했다!!',
      },
      {
        id: 'ambush_vacuum',
        enemyId: 'vacuum_boss',
        x: 8880,
        y: 280,
        w: 200,
        h: 240,
        bossX: 9040,
        bossY: 380,
        bossSprite: 'vacuum',
        sightRange: 240,
        warningText: '🔥 [중간보스] 폭주 청소기가 다용도실 앞을 가로막고 있다!!',
        isBoss: true,
        preBattleDialog: [
          {
            speaker: '폭주 청소기',
            portrait: 'vacuum',
            expr: 'evil',
            text: '우우우웅—!! 거기 멈춰라, 꼬마! 이 다용도실의 먼지는 하나도 남김없이 빨아들여주마!!',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'angry',
            text: '비켜! 엄마를 구하러 지하실로 내려가야 해! 고작 청소기한테 막힐 순 없어!!',
          },
        ],
      },
    ],
    portals: [
      {
        id: 'to_ch1_laundry',
        x: 9265,
        y: 690,
        w: 110,
        h: 58,
        label: '지하 세탁실 (Ch.1 보스) ▼',
        targetRoom: 'ch1_laundry',
        targetSpawn: { x: 140, y: 380 },
      },
    ],
    sideView: {
      height: 600,
      platforms: [
        ...buildFloorSegments(9500, CH1_CHASMS),
        // Hidden Left Bookshelf near Chasm #1 -> Olivia's Lid!
        { x: 860, y: 490, w: 130, h: 30, kind: 'bounce' },
        { x: 640, y: 320, w: 160, h: 22, kind: 'platform' },
        { x: 420, y: 235, w: 165, h: 22, kind: 'platform' },
        // Crossing #1..#4
        ...buildCrossingPlatforms(CH1_CHASMS[0], 'wave'),
        ...buildCrossingPlatforms(CH1_CHASMS[1], 'slide'),
        // High Kitchen Fridge Shelf above Chasm #2 -> Frying Pan weapon!
        { x: 3420, y: 215, w: 155, h: 22, kind: 'platform' },
        ...buildCrossingPlatforms(CH1_CHASMS[2], 'mixed'),
        ...buildCrossingPlatforms(CH1_CHASMS[3], 'wave'),
        // Bonus high veranda shelf above Chasm #4
        { x: 7810, y: 225, w: 150, h: 22, kind: 'platform' },
      ],
      hazards: buildChasmHazards(CH1_CHASMS),
      chests: [
        {
          id: 'sv_ch1_pan',
          x: 3475,
          y: 185,
          reward: { type: 'weapon', weaponId: 'frying_pan' },
          msg: '옆면 높은 냉장고 선반에서 [무쇠 프라이팬] 발견!! (정중앙 특대 치명타!)',
        },
        {
          id: 'sv_ch1_veranda_heal',
          x: 7865,
          y: 195,
          reward: { type: 'item', itemId: 'cup_noodle', count: 2 },
          msg: '베란다 높은 선반에서 [따끈한 컵라면 ×2] 발견!',
        },
      ],
      relics: [
        { id: 'relic_olivia', relicId: 'parry', x: 495, y: 196, hidden: true },
      ],
    },
  },

  // ================= CHAPTER 1-2: 지하 세탁실 (4,050px — 2.5x expanded!) =================
  ch1_laundry: {
    id: 'ch1_laundry',
    chapter: 1,
    code: '1-2',
    name: '지하 세탁실 대통로 · Ch.1 보스',
    theme: 'laundry',
    sideTheme: 'laundry',
    bgm: 'ch1_home',
    width: 4050,
    height: 760,
    defaultSpawn: { x: 140, y: 380 },
    rugs: [
      { x: 90, y: 240, w: 860, h: 280, color: '#1e1b4b', border: '#6366f1', label: '지하 계단 통로' },
      { x: 1060, y: 180, w: 940, h: 400, color: '#172554', border: '#38bdf8', label: '지하 세제 창고' },
      { x: 2120, y: 180, w: 720, h: 400, color: '#3b0764', border: '#a855f7', label: '보일러실 통로' },
      { x: 2940, y: 140, w: 940, h: 480, color: '#2e1065', border: '#f0abfc', label: '거대 세탁실 결전장' },
    ],
    walls: [
      { x: 0, y: 0, w: 4050, h: 48, kind: 'wall' },
      { x: 0, y: 712, w: 4050, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 760, kind: 'wall' },
      { x: 4002, y: 0, w: 48, h: 760, kind: 'wall' },
      { x: 520, y: 140, w: 120, h: 64, kind: 'furniture', label: '빨래 바구니' },
      { x: 1440, y: 540, w: 160, h: 64, kind: 'furniture', label: '대형 세제 선반' },
      { x: 2380, y: 140, w: 140, h: 64, kind: 'furniture', label: '보일러 탱크' },
    ],
    chasms: [],
    flipPrisms: [],
    barriers: [
      {
        id: 'bar_ch1_exit',
        x: 3860,
        y: 300,
        w: 32,
        h: 170,
        requiredDefeated: ['ambush_washer'],
        hint: '🔒 거대 드럼세탁기 골렘을 정화해야 집 밖으로 나갈 수 있다!',
      },
    ],
    chests: [
      {
        id: 'td_ch1_boss_noodle',
        x: 420,
        y: 550,
        reward: { type: 'item', itemId: 'cup_noodle', count: 2 },
        msg: '지하 통로 보급 [따끈한 컵라면 ×2] 획득!',
      },
      {
        id: 'td_ch1_laundry_tape',
        x: 1520,
        y: 170,
        reward: { type: 'item', itemId: 'insulation_tape', count: 2 },
        msg: '세제 창고에서 [절연 테이프 ×2] 발견!',
      },
      {
        id: 'td_ch1_boss_drink',
        x: 2660,
        y: 560,
        reward: { type: 'item', itemId: 'energy_drink', count: 2 },
        msg: '결전 직전 [파워 에너지드링크 ×2] 획득!',
      },
    ],
    savePoints: [
      { id: 'sv_ch1_laundry_mid', x: 1180, y: 220 },
      { id: 'sv_ch1_boss', x: 2820, y: 380 },
    ],
    relics: [],
    ambushes: [
      {
        id: 'ambush_laundry_clock',
        enemyId: 'clock',
        x: 1320,
        y: 280,
        w: 150,
        h: 210,
        warningText: '⚡ 앗!! 세제 창고 타이머 시계가 미쳐 날뛰며 덮쳐왔다!!',
      },
      {
        id: 'ambush_laundry_toast',
        enemyId: 'toaster',
        x: 2260,
        y: 280,
        w: 150,
        h: 210,
        warningText: '⚡ 앗!! 보일러실 옆 과열된 토스터기가 튀어나왔다!!',
      },
      {
        id: 'ambush_washer',
        enemyId: 'washer_boss',
        x: 3320,
        y: 220,
        w: 220,
        h: 320,
        bossX: 3500,
        bossY: 365,
        bossSprite: 'washer',
        isChapterBoss: true,
        sightRange: 265,
        warningText: '👑 [Ch.1 보스] 거대 드럼세탁기 골렘이 눈앞에 우뚝 서 있다!!',
        isBoss: true,
        preBattleDialog: [
          {
            speaker: '거대 드럼세탁기 골렘',
            portrait: 'washer',
            expr: 'evil',
            text: '쿠우웅—!! 괴한의 위대한 보라빛 마력이 나를 깨웠다! 불순물은 모두 1400RPM으로 세탁해주마!!',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'shock',
            text: '우와... 우리 집 드럼세탁기가 저렇게 거대한 골렘으로 변하다니...!',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'determined',
            text: '하지만 넌 매일 엄마 앞치마를 빨아주던 세탁기잖아! [돌돌이]로 네 마력을 꼭 정화해주겠어!!',
          },
        ],
      },
    ],
    portals: [
      {
        id: 'back_ch1_home',
        x: 56,
        y: 320,
        w: 44,
        h: 120,
        label: '◀ 1층 집',
        targetRoom: 'ch1_home',
        targetSpawn: { x: 9240, y: 560 },
      },
      {
        id: 'to_ch2_park',
        x: 3930,
        y: 315,
        w: 62,
        h: 140,
        label: '★ Ch.2 밤의 공원으로 ▶',
        targetRoom: 'ch2_park',
        targetSpawn: { x: 140, y: 380 },
        cutsceneBefore: 'ch1_to_ch2',
      },
    ],
    sideView: null,
  },

  // ================= CHAPTER 2: 밤의 공원 (총 10,000px — 2.5x expanded!) =================
  ch2_park: {
    id: 'ch2_park',
    chapter: 2,
    code: '2-1',
    name: '밤의 공원 대탐험 (10,000px)',
    theme: 'park',
    sideTheme: 'park_gate',
    bgm: 'ch2_park',
    width: 10000,
    height: 840,
    defaultSpawn: { x: 140, y: 380 },
    rugs: [
      { x: 80, y: 200, w: 740, h: 400, color: '#064e3b', border: '#34d399', label: '공원 정문 산책로' },
      { x: 1680, y: 140, w: 1320, h: 540, color: '#1e3a5f', border: '#38bdf8', label: '중앙 분수대 광장' },
      { x: 3900, y: 150, w: 1440, h: 520, color: '#14532d', border: '#4ade80', label: '장미 정원 & 공원 매점' },
      { x: 6250, y: 150, w: 1480, h: 520, color: '#1e1b4b', border: '#818cf8', label: '야외 음악당 & 가로등 길' },
      { x: 8660, y: 150, w: 1220, h: 520, color: '#2e236c', border: '#facc15', label: '시계탑 대정원' },
    ],
    walls: [
      { x: 0, y: 0, w: 10000, h: 48, kind: 'wall' },
      { x: 0, y: 792, w: 10000, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 840, kind: 'wall' },
      { x: 9952, y: 0, w: 48, h: 840, kind: 'wall' },
      { x: 2240, y: 330, w: 150, h: 150, kind: 'water', label: '중앙 분수대' },
      { x: 4320, y: 160, w: 96, h: 96, kind: 'pillar', label: '장미 아치' },
      { x: 4320, y: 560, w: 96, h: 96, kind: 'pillar', label: '장미 아치' },
      { x: 6880, y: 160, w: 120, h: 80, kind: 'pillar', label: '야외 무대 기둥' },
      { x: 6880, y: 570, w: 120, h: 80, kind: 'pillar', label: '야외 무대 기둥' },
      { x: 8960, y: 160, w: 90, h: 90, kind: 'pillar', label: '시계 기둥' },
      { x: 8960, y: 560, w: 90, h: 90, kind: 'pillar', label: '시계 기둥' },
    ],
    chasms: CH2_CHASMS,
    flipPrisms: buildChasmPrisms('ch2', CH2_CHASMS),
    barriers: [],
    chests: [
      {
        id: 'td_ch2_soda',
        x: 280,
        y: 620,
        reward: { type: 'item', itemId: 'park_soda', count: 2 },
        msg: '벤치 옆에서 [공원 사이다 ×2]를 찾았다!',
      },
      {
        id: 'td_ch2_fountain_noodle',
        x: 2680,
        y: 180,
        reward: { type: 'item', itemId: 'cup_noodle', count: 2 },
        msg: '분수 광장 가판대에서 [따끈한 컵라면 ×2] 발견!',
      },
      {
        id: 'td_ch2_rose_onigiri',
        x: 4160,
        y: 620,
        reward: { type: 'item', itemId: 'onigiri', count: 2 },
        msg: '장미 정원 벤치에서 [엄마표 주먹밥 ×2] 획득!',
      },
      {
        id: 'td_ch2_stage_tape',
        x: 7160,
        y: 620,
        reward: { type: 'item', itemId: 'insulation_tape', count: 2 },
        msg: '야외 음악당 뒤에서 [절연 테이프 ×2] 발견!',
      },
      {
        id: 'td_ch2_drink',
        x: 8820,
        y: 630,
        reward: { type: 'item', itemId: 'energy_drink', count: 2 },
        msg: '시계탑 정원에서 [파워 에너지드링크 ×2] 획득!',
      },
    ],
    savePoints: [
      { id: 'sv_ch2_1', x: 220, y: 180 },
      { id: 'sv_ch2_2', x: 2900, y: 190 },
      { id: 'sv_ch2_3', x: 4480, y: 190 },
      { id: 'sv_ch2_4', x: 7520, y: 190 },
      { id: 'sv_ch2_5', x: 8820, y: 190 },
    ],
    relics: [
      { id: 'relic_alex', relicId: 'sprint', x: 520, y: 380, storyEvent: true },
    ],
    ambushes: [
      {
        id: 'ambush_bench',
        enemyId: 'bench',
        x: 1860,
        y: 300,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 공원 나무 벤치가 네 다리로 벌떡 일어나 돌진한다!!',
      },
      {
        id: 'ambush_park_bench_2',
        enemyId: 'bench',
        x: 2660,
        y: 310,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 분수대 옆 철제 벤치가 굉음을 내며 덤벼든다!!',
      },
      {
        id: 'ambush_park_clock',
        enemyId: 'clock',
        x: 4120,
        y: 300,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 정원 화단 시계가 보라빛을 뿜으며 튀어 올랐다!!',
      },
      {
        id: 'ambush_vending',
        enemyId: 'vending_boss',
        x: 4920,
        y: 280,
        w: 180,
        h: 240,
        bossX: 5060,
        bossY: 380,
        bossSprite: 'vending',
        sightRange: 235,
        warningText: '🔥 [중간보스] 폭격 자판기가 공원 매점 앞을 가로막고 있다!!',
        isBoss: true,
        preBattleDialog: [
          {
            speaker: '폭격 자판기',
            portrait: 'vending',
            expr: 'evil',
            text: '철컥— 삐빅! 공원 매점을 통과하려면 내 777 슬롯 탄산캔 폭격을 4방향으로 전부 막아내 보거라!!',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'determined',
            text: '좋아! 사방에서 날아오는 캔 따위, 방향키로 싹 다 튕겨내 주겠어!',
          },
        ],
      },
      {
        id: 'ambush_park_stage_1',
        enemyId: 'bench',
        x: 6560,
        y: 300,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 음악당 객석 벤치가 박수를 치며 돌진한다!!',
      },
      {
        id: 'ambush_park_stage_2',
        enemyId: 'toaster',
        x: 7260,
        y: 300,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 공원 푸드트럭 토스터기가 화염을 뿜으며 습격했다!!',
      },
      {
        id: 'ambush_clockknight',
        enemyId: 'clockknight_boss',
        x: 9420,
        y: 230,
        w: 190,
        h: 340,
        bossX: 9580,
        bossY: 370,
        bossSprite: 'clockknight',
        isChapterBoss: true,
        sightRange: 265,
        warningText: '👑 [Ch.2 보스] 시계탑 톱니 기사가 검을 짚고 기다리고 있다!!',
        isBoss: true,
        preBattleDialog: [
          {
            speaker: '시계탑 톱니 기사',
            portrait: 'clockknight',
            expr: 'evil',
            text: '댕—!! 댕—!! 밤의 공원 시계탑을 지키는 시간의 기사가 너를 심판하리라!',
          },
          {
            speaker: '시계탑 톱니 기사',
            portrait: 'clockknight',
            expr: 'shock',
            text: '...잠깐. 네 오른쪽 눈동자에 스며든 그 보라빛 기운은... 설마 너 자신도 모르고 있는 것이냐?!',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'angry',
            text: '무슨 헛소리야?! 엄마가 저녁 같이 먹자고 약속했단 말이야! 시간 없어, 길을 비켜!!',
          },
          {
            speaker: '시계탑 톱니 기사',
            portrait: 'clockknight',
            expr: 'smug',
            text: '자신이 변해가는 줄도 모르는군... 좋다! 중력을 뒤집는 내 시련을 이겨내 보아라!!',
          },
        ],
        genocideDialog: [
          {
            speaker: '불멸의 시계탑 톱니 기사',
            portrait: 'clockknight',
            expr: 'evil',
            text: '...멈춰라. 집 안의 모든 물건과 공원의 동료들까지 단 한 방에 부숴버리고 왔더군.',
          },
          {
            speaker: '불멸의 시계탑 톱니 기사',
            portrait: 'clockknight',
            expr: 'evil',
            text: '나는 다른 녀석들처럼 한 방에 쓰러지지 않는다!! 모든 물건의 의지를 짊어지고... 지금 여기서 너를 끝장내겠다!!',
          },
        ],
      },
    ],
    portals: [
      {
        id: 'back_ch1',
        x: 52,
        y: 330,
        w: 44,
        h: 120,
        label: '◀ Ch.1 집',
        targetRoom: 'ch1_laundry',
        targetSpawn: { x: 3780, y: 380 },
      },
      {
        id: 'to_ch3_mountain',
        x: 9885,
        y: 330,
        w: 56,
        h: 140,
        label: '★ Ch.3 산으로 ▶',
        targetRoom: 'ch3_mountain',
        targetSpawn: { x: 140, y: 380 },
        cutsceneBefore: 'ch2_to_ch3',
        requiredDefeated: ['ambush_clockknight'],
      },
    ],
    sideView: {
      height: 600,
      platforms: [
        ...buildFloorSegments(10000, CH2_CHASMS),
        // Bounce pad & Hidden Lucas Paper Plane on high left park tree branch!
        { x: 640, y: 490, w: 120, h: 30, kind: 'bounce' },
        { x: 430, y: 330, w: 155, h: 22, kind: 'platform' },
        { x: 260, y: 245, w: 170, h: 22, kind: 'platform' },
        // Crossing #1..#4
        ...buildCrossingPlatforms(CH2_CHASMS[0], 'wave'),
        ...buildCrossingPlatforms(CH2_CHASMS[1], 'slide'),
        ...buildCrossingPlatforms(CH2_CHASMS[2], 'mixed'),
        ...buildCrossingPlatforms(CH2_CHASMS[3], 'wave'),
        // High Clocktower Canal Shelf above Chasm #4 -> Umbrella Sword!
        { x: 8140, y: 225, w: 160, h: 22, kind: 'platform' },
      ],
      hazards: buildChasmHazards(CH2_CHASMS),
      chests: [
        {
          id: 'sv_ch2_umbrella',
          x: 8200,
          y: 195,
          reward: { type: 'weapon', weaponId: 'umbrella_sword' },
          msg: '시계탑 운하 꼭대기에서 [장우산 검] 획득!! (3연타 콤보 무기!)',
        },
      ],
      relics: [
        { id: 'relic_lucas', relicId: 'flightBoost', x: 335, y: 205, hidden: true },
      ],
    },
  },

  // ================= CHAPTER 3: 험준한 산 (총 10,500px — 2.5x expanded!) =================
  ch3_mountain: {
    id: 'ch3_mountain',
    chapter: 3,
    code: '3-1',
    name: '험준한 산 대탐험 (10,500px)',
    theme: 'mountain',
    sideTheme: 'mountain_trail',
    bgm: 'ch3_mountain',
    width: 10500,
    height: 840,
    defaultSpawn: { x: 140, y: 380 },
    rugs: [
      { x: 85, y: 200, w: 760, h: 400, color: '#1e293b', border: '#64748b', label: '등산로 초입' },
      { x: 1780, y: 150, w: 1420, h: 520, color: '#1e1b4b', border: '#22d3ee', label: '수정 동굴 광장' },
      { x: 4160, y: 150, w: 1480, h: 520, color: '#0f172a', border: '#38bdf8', label: '고산 약수터 & 폭포 쉼터' },
      { x: 6600, y: 150, w: 1520, h: 520, color: '#1e293b', border: '#a855f7', label: '안개 산장 & 능선 전망대' },
      { x: 9120, y: 150, w: 1260, h: 520, color: '#312e81', border: '#fde047', label: '산 정상 송전탑 제단' },
    ],
    walls: [
      { x: 0, y: 0, w: 10500, h: 48, kind: 'wall' },
      { x: 0, y: 792, w: 10500, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 840, kind: 'wall' },
      { x: 10452, y: 0, w: 48, h: 840, kind: 'wall' },
      { x: 2240, y: 170, w: 96, h: 96, kind: 'rock', label: '수정 바위' },
      { x: 2240, y: 540, w: 96, h: 96, kind: 'rock', label: '수정 바위' },
      { x: 4720, y: 170, w: 110, h: 96, kind: 'rock', label: '폭포 바위' },
      { x: 4720, y: 540, w: 110, h: 96, kind: 'rock', label: '폭포 바위' },
      { x: 7260, y: 170, w: 110, h: 96, kind: 'rock', label: '산장 돌기둥' },
      { x: 7260, y: 540, w: 110, h: 96, kind: 'rock', label: '산장 돌기둥' },
    ],
    chasms: CH3_CHASMS,
    flipPrisms: buildChasmPrisms('ch3', CH3_CHASMS),
    barriers: [],
    chests: [
      {
        id: 'td_ch3_noodle',
        x: 1960,
        y: 620,
        reward: { type: 'item', itemId: 'cup_noodle', count: 2 },
        msg: '수정 동굴 상자에서 [따끈한 컵라면 ×2] 발견!',
      },
      {
        id: 'td_ch3_spring_onigiri',
        x: 4520,
        y: 190,
        reward: { type: 'item', itemId: 'onigiri', count: 2 },
        msg: '약수터 쉼터에서 [엄마표 주먹밥 ×2] 획득!',
      },
      {
        id: 'td_ch3_lodge_drink',
        x: 7020,
        y: 620,
        reward: { type: 'item', itemId: 'energy_drink', count: 2 },
        msg: '안개 산장에서 [파워 에너지드링크 ×2] 발견!',
      },
      {
        id: 'td_ch3_tape',
        x: 9320,
        y: 620,
        reward: { type: 'item', itemId: 'insulation_tape', count: 2 },
        msg: '번개 대비 [절연 테이프 ×2] 획득!',
      },
    ],
    savePoints: [
      { id: 'sv_ch3_1', x: 220, y: 190 },
      { id: 'sv_ch3_2', x: 2620, y: 190 },
      { id: 'sv_ch3_3', x: 5420, y: 190 },
      { id: 'sv_ch3_4', x: 7920, y: 190 },
      { id: 'sv_ch3_5', x: 9320, y: 190 },
    ],
    relics: [
      { id: 'relic_emma', relicId: 'doubleJump', x: 520, y: 380, storyEvent: true },
      { id: 'relic_sophia', relicId: 'wallJump', x: 5180, y: 610, storyEvent: true },
    ],
    ambushes: [
      {
        id: 'ambush_lantern',
        enemyId: 'lantern',
        x: 1980,
        y: 300,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 어두운 수정 동굴에서 캠핑 랜턴 망령이 푸른 불꽃을 뿜으며 나타났다!!',
      },
      {
        id: 'ambush_tent',
        enemyId: 'tent_boss',
        x: 2860,
        y: 280,
        w: 180,
        h: 240,
        bossX: 3010,
        bossY: 380,
        bossSprite: 'tent',
        sightRange: 235,
        warningText: '🔥 [중간보스] 강철 말뚝 텐트가 동굴 출구를 막고 있다!!',
        isBoss: true,
        preBattleDialog: [
          {
            speaker: '강철 말뚝 텐트',
            portrait: 'tent',
            expr: 'evil',
            text: '철컹—!! 이 산길을 넘으려는 자여, 내 지퍼 장막과 도미노 말뚝을 뛰어넘을 수 있겠느냐!',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'determined',
            text: 'Emma의 [더블점프]와 Daniel의 [공중 대시]가 있어! 단숨에 돌파해주마!',
          },
        ],
      },
      {
        id: 'ambush_mtn_lantern_2',
        enemyId: 'lantern',
        x: 4480,
        y: 300,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 폭포 물안개 속에서 캠핑 랜턴 망령이 날아들었다!!',
      },
      {
        id: 'ambush_mtn_bench',
        enemyId: 'bench',
        x: 5060,
        y: 300,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 등산로 쉼터 통나무 벤치가 돌진해온다!!',
      },
      {
        id: 'ambush_mtn_lodge_1',
        enemyId: 'lantern',
        x: 6960,
        y: 300,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 안개 산장 처마의 랜턴이 푸른 불길로 변해 습격했다!!',
      },
      {
        id: 'ambush_mtn_lodge_2',
        enemyId: 'lantern',
        x: 7620,
        y: 300,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 능선 전망대의 도깨비불 랜턴이 길을 가로막는다!!',
      },
      {
        id: 'ambush_pylon',
        enemyId: 'pylon_boss',
        x: 9820,
        y: 220,
        w: 190,
        h: 360,
        bossX: 9980,
        bossY: 370,
        bossSprite: 'pylon',
        isChapterBoss: true,
        sightRange: 265,
        warningText: '👑 [Ch.3 보스] 송전탑 뇌전 거인이 정상에 우뚝 서 있다!!',
        isBoss: true,
        preBattleDialog: [
          {
            speaker: '송전탑 뇌전 거인',
            portrait: 'pylon',
            expr: 'evil',
            text: '우르릉— 콰앙!! 100만 볼트 천둥의 수호자 앞에 서다니... 잠깐, 네 머리 위로 솟아오른 그 보라빛 뿔은 무엇이냐?!',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'shock',
            text: '뿔이라니 무슨 헛소리야?! 난 마법도 못 쓰는 평범한 인간이라고! 그냥 모험하면서 좀 강해졌을 뿐이야!!',
          },
          {
            speaker: '송전탑 뇌전 거인',
            portrait: 'pylon',
            expr: 'evil',
            text: '아직도 눈치채지 못했구나... 괴한의 잔여 마력이 네 몸을 잠식하며 괴물로 바꾸고 있다!! 여기서 멈춰주마!!',
          },
        ],
      },
    ],
    portals: [
      {
        id: 'back_ch2',
        x: 52,
        y: 330,
        w: 44,
        h: 120,
        label: '◀ Ch.2 공원',
        targetRoom: 'ch2_park',
        targetSpawn: { x: 9740, y: 380 },
      },
      {
        id: 'to_ch4_tv_studio',
        x: 10385,
        y: 330,
        w: 56,
        h: 140,
        label: '★ Ch.4 TV 스튜디오로 ▶',
        targetRoom: 'ch9_tv_studio',
        targetSpawn: { x: 150, y: 340 },
        requiredDefeated: ['ambush_pylon'],
      },
    ],
    sideView: {
      height: 600,
      platforms: [
        ...buildFloorSegments(10500, CH3_CHASMS),
        // Crossing #1..#4
        ...buildCrossingPlatforms(CH3_CHASMS[0], 'wave'),
        // Hidden Upper Secret Crystal Cave above Chasm #1 -> Daniel's Air Dash + Titanium Spear!
        { x: 1080, y: 175, w: 260, h: 22, kind: 'platform' },
        ...buildCrossingPlatforms(CH3_CHASMS[1], 'slide'),
        ...buildCrossingPlatforms(CH3_CHASMS[2], 'mixed'),
        ...buildCrossingPlatforms(CH3_CHASMS[3], 'slide'),
      ],
      hazards: buildChasmHazards(CH3_CHASMS),
      chests: [
        {
          id: 'sv_ch3_spear',
          x: 1130,
          y: 145,
          reward: { type: 'weapon', weaponId: 'hiking_spear' },
          msg: '절벽 최상단 비밀 선반에서 [티타늄 등산 스틱] 획득!! (3연타 무기!)',
        },
      ],
      relics: [
        { id: 'relic_daniel', relicId: 'airDash', x: 1280, y: 135, hidden: true },
      ],
    },
  },

  // ================= CHAPTER 5: 괴한의 아지트 (총 10,250px — 2.5x expanded!) =================
  ch4_hideout: {
    id: 'ch4_hideout',
    chapter: 5,
    code: '5-1',
    name: '괴한의 아지트 대성채 (10,250px)',
    theme: 'hideout',
    sideTheme: 'hideout_hall',
    bgm: 'ch4_hideout',
    width: 10250,
    height: 820,
    defaultSpawn: { x: 140, y: 380 },
    rugs: [
      { x: 85, y: 220, w: 790, h: 340, color: '#3b0764', border: '#e879f9', label: '아지트 1회랑' },
      { x: 1780, y: 160, w: 1360, h: 480, color: '#2e1065', border: '#c084fc', label: '마력 도서관 회랑' },
      { x: 4080, y: 160, w: 1460, h: 480, color: '#1e1b4b', border: '#a855f7', label: '거울의 대전당' },
      { x: 6480, y: 160, w: 1460, h: 480, color: '#3b0764', border: '#f472b6', label: '보라빛 시계 실험실' },
      { x: 8900, y: 150, w: 1240, h: 500, color: '#4c0519', border: '#f43f5e', label: '괴한의 알현실' },
    ],
    walls: [
      { x: 0, y: 0, w: 10250, h: 48, kind: 'wall' },
      { x: 0, y: 772, w: 10250, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 820, kind: 'wall' },
      { x: 10202, y: 0, w: 48, h: 820, kind: 'wall' },
      { x: 420, y: 160, w: 64, h: 64, kind: 'pillar' },
      { x: 420, y: 560, w: 64, h: 64, kind: 'pillar' },
      { x: 2340, y: 170, w: 64, h: 64, kind: 'pillar' },
      { x: 2340, y: 560, w: 64, h: 64, kind: 'pillar' },
      { x: 4540, y: 170, w: 64, h: 64, kind: 'pillar' },
      { x: 4540, y: 560, w: 64, h: 64, kind: 'pillar' },
      { x: 7040, y: 170, w: 64, h: 64, kind: 'pillar' },
      { x: 7040, y: 560, w: 64, h: 64, kind: 'pillar' },
      { x: 9240, y: 170, w: 64, h: 64, kind: 'pillar' },
      { x: 9240, y: 560, w: 64, h: 64, kind: 'pillar' },
    ],
    chasms: CH4_CHASMS,
    flipPrisms: buildChasmPrisms('ch4', CH4_CHASMS),
    barriers: [],
    chests: [
      {
        id: 'td_ch4_onigiri',
        x: 240,
        y: 620,
        reward: { type: 'item', itemId: 'onigiri', count: 2 },
        msg: '[엄마표 주먹밥 ×2] 획득!',
      },
      {
        id: 'td_ch4_lib_noodle',
        x: 2560,
        y: 620,
        reward: { type: 'item', itemId: 'cup_noodle', count: 2 },
        msg: '마력 도서관에서 [따끈한 컵라면 ×2] 획득!',
      },
      {
        id: 'td_ch4_lab_drink',
        x: 7260,
        y: 620,
        reward: { type: 'item', itemId: 'energy_drink', count: 2 },
        msg: '보라빛 실험실에서 [파워 에너지드링크 ×2] 발견!',
      },
      {
        id: 'td_ch4_heal',
        x: 9120,
        y: 620,
        reward: { type: 'item', itemId: 'energy_drink', count: 2 },
        msg: '최종 결전 보급 [파워 에너지드링크 ×2] 획득!',
      },
    ],
    savePoints: [
      { id: 'sv_ch4_1', x: 240, y: 190 },
      { id: 'sv_ch4_2', x: 2960, y: 190 },
      { id: 'sv_ch4_3', x: 4320, y: 190 },
      { id: 'sv_ch4_4', x: 7720, y: 190 },
      { id: 'sv_ch4_5', x: 9120, y: 190 },
    ],
    relics: [],
    ambushes: [
      {
        id: 'ambush_ch4_guard',
        enemyId: 'lantern',
        x: 560,
        y: 290,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 아지트 입구를 지키던 보라빛 랜턴 망령이 습격했다!!',
      },
      {
        id: 'ambush_ch4_lib_1',
        enemyId: 'lantern',
        x: 2060,
        y: 290,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 마력 도서관의 보라빛 등불이 불타오르며 덮쳐왔다!!',
      },
      {
        id: 'ambush_ch4_lib_2',
        enemyId: 'bench',
        x: 2740,
        y: 290,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 도서관 흑요석 장의자가 벌떡 일어나 돌진한다!!',
      },
      {
        id: 'ambush_mirror',
        enemyId: 'mirror_boss',
        x: 4920,
        y: 280,
        w: 180,
        h: 240,
        bossX: 5080,
        bossY: 380,
        bossSprite: 'mirror',
        sightRange: 235,
        warningText: '🔥 [중간보스] 환영 거울 기사가 전당 중앙에 서 있다!!',
        isBoss: true,
        preBattleDialog: [
          {
            speaker: '환영 거울 기사',
            portrait: 'mirror',
            expr: 'shock',
            text: '쨍그랑—! 제발 멈춰서 이 거울 속에 비친 네 모습을 똑바로 보아라!! 보라빛 뿔에... 빛나는 눈동자... 넌 이미 반쯤 괴물이 되어버렸단 말이다!!',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'determined',
            text: '거울이 괴한 마법에 오염돼서 이상하게 비치는 거잖아! 속지 않아! 난 그냥 엄마를 구하러 온 평범한 리키가야!!',
          },
        ],
      },
      {
        id: 'ambush_ch4_lab_1',
        enemyId: 'lantern',
        x: 6820,
        y: 290,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 실험실 마력 램프가 폭주하며 덤벼든다!!',
      },
      {
        id: 'ambush_ch4_lab_2',
        enemyId: 'toaster',
        x: 7440,
        y: 290,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 괴한의 마력 화로가 불길을 뿜으며 덮쳐왔다!!',
      },
      {
        id: 'ambush_villain',
        enemyId: 'villain_ch4',
        x: 9600,
        y: 220,
        w: 190,
        h: 360,
        bossX: 9800,
        bossY: 375,
        bossSprite: 'villain',
        isChapterBoss: true,
        sightRange: 270,
        warningText: '💀 마침내 만났다...! 수수께끼의 마법 괴한이 엄마 앞에서 기다리고 있다!!',
        isBoss: true,
        preBattleDialog: [
          {
            speaker: '수수께끼의 마법 괴한',
            portrait: 'villain',
            expr: 'smug',
            text: '크하하하!! 어리석고도 기특하구나! 마법 없는 꼬마가 내 잔여 마력을 온몸으로 버티며 챕터를 넘을 때마다... 너 자신이 괴물로 변해가고 있었다는 걸 아직도 몰랐느냐?!',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'angry',
            text: '무슨 말도 안 되는 거짓말이야!! 난 그저 엄마를 구하려고 강해졌을 뿐이야! 당장 엄마를 돌려줘!!',
          },
          {
            speaker: '수수께끼의 마법 괴한',
            portrait: 'villain',
            expr: 'evil',
            text: '끝까지 모르는 척인가, 아니면 진짜 모르는 것인가... 재미있군! 진짜 [대마법]의 절망을 맛보거라!!',
          },
        ],
        genocideDialog: [
          {
            speaker: '최후의 심판자 마법 괴한',
            portrait: 'villain',
            expr: 'shock',
            text: '...믿기지 않는군. 집의 물건도, 불멸의 시계탑 기사도, 산의 거인도... 전부 부숴버리고 왔어.',
          },
          {
            speaker: '최후의 심판자 마법 괴한',
            portrait: 'villain',
            expr: 'evil',
            text: '진짜 괴물은 내가 아니라... 바로 너였군. 나만은 절대 한 방에 당하지 않는다. [최후의 심판]을 받아라!!',
          },
        ],
        pacifistDialog: [
          {
            speaker: '수수께끼의 마법 괴한',
            portrait: 'villain',
            expr: 'smug',
            text: '흥... 단 하나의 물건도 부수지 않고 여기까지 왔다고? 어리석고 순진한 꼬마로군!',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'determined',
            text: '아무도 다치게 하지 않고 엄마를 구할 거야! 내가 정화한 모두의 마음이 지금 나와 함께 있어!!',
          },
        ],
      },
    ],
    portals: [
      {
        id: 'back_ch4_tv',
        x: 52,
        y: 330,
        w: 44,
        h: 120,
        label: '◀ Ch.4 TV 스튜디오',
        targetRoom: 'ch9_tv_studio',
        targetSpawn: { x: 2380, y: 340 },
      },
    ],
    sideView: {
      height: 600,
      platforms: [
        ...buildFloorSegments(10250, CH4_CHASMS),
        // Crossing #1..#4
        ...buildCrossingPlatforms(CH4_CHASMS[0], 'slide'),
        // Hidden Ryan's Watch above Chasm #1!
        { x: 1230, y: 175, w: 210, h: 22, kind: 'platform' },
        ...buildCrossingPlatforms(CH4_CHASMS[1], 'wave'),
        ...buildCrossingPlatforms(CH4_CHASMS[2], 'mixed'),
        ...buildCrossingPlatforms(CH4_CHASMS[3], 'slide'),
        // Ultimate Realistic Weapon (Wrench Hammer) above Chasm #4!
        { x: 8330, y: 175, w: 220, h: 22, kind: 'platform' },
      ],
      hazards: buildChasmHazards(CH4_CHASMS),
      chests: [
        {
          id: 'sv_ch4_wrench',
          x: 8420,
          y: 145,
          reward: { type: 'weapon', weaponId: 'wrench_hammer' },
          msg: '최종 심연 상단 보관실에서 최강 무기 [특대 공구 스패너] 획득!! (파워 차지!)',
        },
      ],
      relics: [
        { id: 'relic_ryan', relicId: 'timeFocus', x: 1335, y: 135, hidden: true },
      ],
    },
  },

  // ================= CHAPTER 0: 평화로운 아침 (불살 엔딩 추가 챕터!) =================
  ch0_epilogue: {
    id: 'ch0_epilogue',
    chapter: 0,
    code: '0-1',
    name: '평화로운 우리 집 · 불살 에필로그',
    theme: 'home',
    sideTheme: 'bedroom',
    bgm: 'victory',
    width: 2100,
    height: 760,
    defaultSpawn: { x: 180, y: 380 },
    rugs: [
      { x: 90, y: 160, w: 620, h: 420, color: '#312e81', border: '#fde047', label: '따뜻한 아침 거실' },
      { x: 820, y: 160, w: 1120, h: 420, color: '#064e3b', border: '#4ade80', label: '정화된 친구들의 파티장' },
    ],
    walls: [
      { x: 0, y: 0, w: 2100, h: 48, kind: 'wall' },
      { x: 0, y: 712, w: 2100, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 760, kind: 'wall' },
      { x: 2052, y: 0, w: 48, h: 760, kind: 'wall' },
    ],
    chasms: [],
    flipPrisms: [],
    barriers: [],
    chests: [],
    savePoints: [{ id: 'sv_ch0', x: 300, y: 220 }],
    relics: [],
    ambushes: [],
    npcs: [
      {
        id: 'npc_mom_epilogue',
        x: 520,
        y: 360,
        sprite: 'mom',
        name: '엄마',
        portrait: 'mom',
        expr: 'warm',
        text: '우리 리키 덕분에 괴한의 아지트도 사라지고 집이 원래대로 돌아왔구나! 아침 밥상 차려놨으니 친구들이랑 인사하고 먹으렴!',
      },
      {
        id: 'npc_washer_epilogue',
        x: 1050,
        y: 340,
        sprite: 'washer',
        name: '정화된 드럼세탁기',
        portrait: 'washer',
        expr: 'happy',
        text: '부릉부릉—♪ 이제 폭주하지 않고 엄마 앞치마를 뽀송뽀송하게 빨아주고 있어! 살려줘서 정말 고마워, 소년!',
      },
      {
        id: 'npc_clock_epilogue',
        x: 1380,
        y: 340,
        sprite: 'clockknight',
        name: '시계탑 톱니 기사',
        portrait: 'clockknight',
        expr: 'happy',
        text: '약속을 지킨 작은 영웅이여! 네 자비의 빛 덕분에 너를 잠식하던 보라빛 기운도 완전히 사라졌구나. 경의를 표한다!',
      },
      {
        id: 'npc_pylon_epilogue',
        x: 1700,
        y: 340,
        sprite: 'pylon',
        name: '송전탑 뇌전 거인',
        portrait: 'pylon',
        expr: 'happy',
        text: '찌릿—! 이제 우리 집 전기세 걱정 없게 깨끗한 전기를 보내주고 있지! 💛 진·불살 엔딩 달성을 축하한다!',
      },
    ],
    portals: [],
    sideView: null,
  },

  // ================= CHAPTER 6: 숨겨진 수련장 (10,400px — 정식 2.5배 풀 스케일 챕터!) =================
  ch5_training: {
    id: 'ch5_training',
    chapter: 6,
    code: '6-1',
    name: '숨겨진 수련장 대성역 (10,400px)',
    theme: 'mountain',
    sideTheme: 'mountain_trail',
    bgm: 'ch5_training',
    width: 10400,
    height: 820,
    defaultSpawn: { x: 160, y: 390 },
    rugs: [
      { x: 85, y: 190, w: 830, h: 420, color: '#1e293b', border: '#38bdf8', label: '수련장 입구 · 8번째 유물 제단' },
      { x: 1820, y: 150, w: 1420, h: 520, color: '#1e1b4b', border: '#f59e0b', label: '나무 인형 무도장' },
      { x: 4140, y: 150, w: 1480, h: 520, color: '#3b0764', border: '#f97316', label: '무한의 거울 도장 · 사범 링' },
      { x: 6540, y: 150, w: 1500, h: 520, color: '#0f172a', border: '#22d3ee', label: '각성의 폭포 명상실' },
      { x: 8980, y: 150, w: 1300, h: 520, color: '#2e1065', border: '#fde047', label: '진실의 거울 제단 · Ch.5 보스' },
    ],
    walls: [
      { x: 0, y: 0, w: 10400, h: 48, kind: 'wall' },
      { x: 0, y: 772, w: 10400, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 820, kind: 'wall' },
      { x: 10352, y: 0, w: 48, h: 820, kind: 'wall' },
      { x: 2380, y: 160, w: 96, h: 96, kind: 'pillar', label: '무도장 기둥' },
      { x: 2380, y: 550, w: 96, h: 96, kind: 'pillar', label: '무도장 기둥' },
      { x: 4620, y: 160, w: 96, h: 96, kind: 'pillar', label: '도장 기둥' },
      { x: 4620, y: 550, w: 96, h: 96, kind: 'pillar', label: '도장 기둥' },
      { x: 7180, y: 160, w: 110, h: 96, kind: 'rock', label: '폭포 명상 바위' },
      { x: 7180, y: 550, w: 110, h: 96, kind: 'rock', label: '폭포 명상 바위' },
      { x: 9320, y: 160, w: 96, h: 96, kind: 'pillar', label: '진실의 기둥' },
      { x: 9320, y: 550, w: 96, h: 96, kind: 'pillar', label: '진실의 기둥' },
    ],
    chasms: CH5_CHASMS,
    flipPrisms: buildChasmPrisms('ch5', CH5_CHASMS),
    barriers: [],
    chests: [
      {
        id: 'td_ch5_onigiri',
        x: 260,
        y: 620,
        reward: { type: 'item', itemId: 'onigiri', count: 2 },
        msg: '수련장 입구에서 [엄마표 주먹밥 ×2] 획득!',
      },
      {
        id: 'td_ch5_noodle',
        x: 2620,
        y: 190,
        reward: { type: 'item', itemId: 'cup_noodle', count: 2 },
        msg: '무도장 보급함에서 [따끈한 컵라면 ×2] 발견!',
      },
      {
        id: 'td_ch5_drink',
        x: 4460,
        y: 615,
        reward: { type: 'item', itemId: 'energy_drink', count: 2 },
        msg: '거울 도장에서 [파워 에너지드링크 ×2] 획득!',
      },
      {
        id: 'td_ch5_tape',
        x: 7420,
        y: 615,
        reward: { type: 'item', itemId: 'insulation_tape', count: 2 },
        msg: '폭포 명상실에서 [절연 테이프 ×2] 획득!',
      },
      {
        id: 'td_ch5_boss_drink',
        x: 9160,
        y: 615,
        reward: { type: 'item', itemId: 'energy_drink', count: 3 },
        msg: '결전 직전 보급 [파워 에너지드링크 ×3] 획득!',
      },
    ],
    savePoints: [
      { id: 'sv_ch5_1', x: 240, y: 200 },
      { id: 'sv_ch5_2', x: 3060, y: 200 },
      { id: 'sv_ch5_3', x: 4460, y: 200 },
      { id: 'sv_ch5_4', x: 7860, y: 200 },
      { id: 'sv_ch5_5', x: 9160, y: 200 },
    ],
    relics: [
      { id: 'relic_mia', relicId: 'soulStrike', x: 560, y: 390, storyEvent: true },
    ],
    ambushes: [
      {
        id: 'ambush_ch5_dummy_1',
        enemyId: 'dummy',
        x: 2060,
        y: 290,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 나무 인형이 기합을 지르며 수련 대련을 걸어왔다!!',
      },
      {
        id: 'ambush_ch5_dumbbell_1',
        enemyId: 'dumbbell',
        x: 2760,
        y: 290,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 100kg 강철 아령 골렘이 공중에서 덮쳐왔다!!',
      },
      {
        id: 'ambush_punchbag',
        enemyId: 'punchbag_boss',
        x: 5040,
        y: 270,
        w: 190,
        h: 260,
        bossX: 5210,
        bossY: 385,
        bossSprite: 'punchbag',
        sightRange: 245,
        warningText: '🔥 [Ch.5 중간보스] 백전노장 펀칭백 사범이 링 중앙에서 기다리고 있다!!',
        isBoss: true,
        preBattleDialog: [
          {
            speaker: '백전노장 펀칭백 사범',
            portrait: 'punchbag',
            expr: 'smug',
            text: '댕—!! 호오, 산기슭 수련장까지 기어 올라온 제자여! 네 머리 위 보라빛 뿔에서 엄청난 투기가 느껴지는군!!',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'shock',
            text: '사범님까지 왜 자꾸 뿔 이야기를 하시는 거예요?! 난 그냥 엄마를 구하려고 강해지러 온 건데...!',
          },
          {
            speaker: '백전노장 펀칭백 사범',
            portrait: 'punchbag',
            expr: 'evil',
            text: '크하하! 말보다 주먹으로 부딪혀보면 알겠지! 내 100연타 카운터 펀치를 4방향으로 전부 막아내 보거라!!',
          },
        ],
      },
      {
        id: 'ambush_ch5_dummy_2',
        enemyId: 'dummy',
        x: 6860,
        y: 290,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 폭포 아래 수련 나무인형이 고속 연격으로 덤벼든다!!',
      },
      {
        id: 'ambush_ch5_dumbbell_2',
        enemyId: 'dumbbell',
        x: 7540,
        y: 290,
        w: 150,
        h: 220,
        warningText: '⚡ 앗!! 명상실의 초대형 강철 아령 골렘이 중량 궤도를 전개했다!!',
      },
      {
        id: 'ambush_shadow_self',
        enemyId: 'shadow_self_boss',
        x: 9660,
        y: 220,
        w: 200,
        h: 360,
        bossX: 9860,
        bossY: 380,
        bossSprite: 'shadow_self',
        isChapterBoss: true,
        sightRange: 270,
        warningText: '👑 [Ch.5 보스] 진실의 거울 속에서 [괴물화된 나]가 걸어 나왔다!!',
        isBoss: true,
        preBattleDialog: [
          {
            speaker: '거울 속 괴물화된 나',
            portrait: 'shadow_self',
            expr: 'evil',
            text: '...마침내 여기까지 왔구나. 챕터가 끝날 때마다 이상하리만큼 강해졌던 이유... 이제는 똑바로 마주할 시간이다.',
          },
          {
            speaker: '리키 (주인공)',
            portrait: 'hero',
            expr: 'shock',
            text: '거울 속... 보라빛 뿔에 붉은 눈을 한 괴물이... 정말 나였다고?! 나, 정말 괴물이 되어가고 있었던 거야...?!',
          },
          {
            speaker: '거울 속 괴물화된 나',
            portrait: 'shadow_self',
            expr: 'smug',
            text: '두려워할 필요 없다. 마법 없는 인간이 괴한의 마력을 견디며 강해진 대가일 뿐! 이 시련을 넘겨 내 힘까지 완전히 다스려 보아라!!',
          },
        ],
        genocideDialog: [
          {
            speaker: '거울 속 괴물화된 나',
            portrait: 'shadow_self',
            expr: 'evil',
            text: '...네가 걸어온 피투성이 길 덕분에 난 이미 완성되었다. 이제 인간 따위는 필요 없다. 내가 너를 삼켜주마!!',
          },
        ],
      },
    ],
    portals: [
      {
        id: 'back_ch4',
        x: 52,
        y: 330,
        w: 44,
        h: 120,
        label: '◀ Ch.5 아지트',
        targetRoom: 'ch4_hideout',
        targetSpawn: { x: 9380, y: 380 },
      },
      {
        id: 'to_ch6_lab',
        x: 10285,
        y: 330,
        w: 58,
        h: 140,
        label: '★ 수련장 끝 비밀 통로 (Ch.7 실험실) ▶',
        targetRoom: 'ch6_lab',
        targetSpawn: { x: 160, y: 380 },
        cutsceneBefore: 'ch5_to_ch6_abduct',
        requiredDefeated: ['ambush_punchbag'],
      },
    ],
    sideView: {
      height: 600,
      platforms: [
        ...buildFloorSegments(10400, CH5_CHASMS),
        // Crossing #1..#4
        ...buildCrossingPlatforms(CH5_CHASMS[0], 'wave'),
        // Secret High Dojo Shelf above Chasm #1 -> Awakening Golden Doldoli!
        { x: 1260, y: 175, w: 220, h: 22, kind: 'platform' },
        ...buildCrossingPlatforms(CH5_CHASMS[1], 'slide'),
        ...buildCrossingPlatforms(CH5_CHASMS[2], 'mixed'),
        ...buildCrossingPlatforms(CH5_CHASMS[3], 'slide'),
        // High Supply Shelf above Chasm #3
        { x: 5980, y: 185, w: 190, h: 22, kind: 'platform' },
      ],
      hazards: buildChasmHazards(CH5_CHASMS),
      chests: [
        {
          id: 'sv_ch5_golden_doldoli',
          x: 1350,
          y: 145,
          reward: { type: 'weapon', weaponId: 'golden_doldoli' },
          msg: '수련 1관문 최상단에서 전설 무기 [각성한 황금 돌돌이] 획득!! (ATK 44 · 3연타!)',
        },
        {
          id: 'sv_ch5_supply',
          x: 6055,
          y: 155,
          reward: { type: 'item', itemId: 'energy_drink', count: 2 },
          msg: '유성 협곡 상단에서 [파워 에너지드링크 ×2] 발견!',
        },
      ],
      relics: [],
    },
  },

  // ================= CHAPTER 7: 비밀 마력 실험실 (8,600px — 강제 실험 & 괴물화!) =================
  ch6_lab: {
    id: 'ch6_lab',
    chapter: 7,
    code: '7-1',
    name: '비밀 마력 실험실 (8,600px)',
    theme: 'hideout',
    sideTheme: 'hideout_hall',
    bgm: 'ch6_lab',
    width: 8600,
    height: 820,
    defaultSpawn: { x: 160, y: 380 },
    rugs: [
      { x: 85, y: 190, w: 940, h: 420, color: '#1e1b4b', border: '#22d3ee', label: '강제 마력 실험실 · 실험대 구역' },
      { x: 1880, y: 150, w: 1840, h: 520, color: '#0f172a', border: '#a855f7', label: '생체 배양 캡슐 회랑' },
      { x: 4620, y: 150, w: 1800, h: 520, color: '#3b0764', border: '#f43f5e', label: '수석 박사 드론 관제실' },
      { x: 7340, y: 150, w: 1160, h: 520, color: '#2e1065', border: '#e879f9', label: '거대 마력 주입기 코어실' },
    ],
    walls: [
      { x: 0, y: 0, w: 8600, h: 48, kind: 'wall' },
      { x: 0, y: 772, w: 8600, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 820, kind: 'wall' },
      { x: 8552, y: 0, w: 48, h: 820, kind: 'wall' },
      { x: 2480, y: 160, w: 96, h: 96, kind: 'pillar', label: '배양 탱크' },
      { x: 2480, y: 550, w: 96, h: 96, kind: 'pillar', label: '배양 탱크' },
      { x: 5180, y: 160, w: 96, h: 96, kind: 'pillar', label: '실험 제어기' },
      { x: 5180, y: 550, w: 96, h: 96, kind: 'pillar', label: '실험 제어기' },
    ],
    chasms: CH6_CHASMS,
    flipPrisms: buildChasmPrisms('ch6', CH6_CHASMS),
    barriers: [],
    chests: [
      { id: 'td_ch6_1', x: 320, y: 615, reward: { type: 'item', itemId: 'energy_drink', count: 2 }, msg: '실험실 구급함에서 [파워 에너지드링크 ×2] 획득!' },
      { id: 'td_ch6_2', x: 2980, y: 180, reward: { type: 'item', itemId: 'cup_noodle', count: 2 }, msg: '연구원 책상에서 [따끈한 컵라면 ×2] 발견!' },
      { id: 'td_ch6_3', x: 7520, y: 615, reward: { type: 'item', itemId: 'energy_drink', count: 3 }, msg: '코어실 앞 [파워 에너지드링크 ×3] 획득!' },
    ],
    savePoints: [
      { id: 'sv_ch6_1', x: 260, y: 200 },
      { id: 'sv_ch6_2', x: 3480, y: 200 },
      { id: 'sv_ch6_3', x: 7520, y: 200 },
    ],
    relics: [],
    ambushes: [
      { id: 'ambush_ch6_syr1', enemyId: 'lab_syringe', x: 2120, y: 290, w: 150, h: 220, warningText: '⚡ 앗!! 보라빛 시약이 가득 찬 폭주 주사기가 튀어 올랐다!!' },
      { id: 'ambush_ch6_cap1', enemyId: 'lab_capsule', x: 2960, y: 290, w: 150, h: 220, warningText: '⚡ 앗!! 배양 캡슐이 깨지며 괴물이 되어 습격했다!!' },
      {
        id: 'ambush_lab_drone',
        enemyId: 'lab_drone_boss',
        x: 5620,
        y: 260,
        w: 190,
        h: 260,
        bossX: 5790,
        bossY: 380,
        bossSprite: 'lab_drone',
        sightRange: 245,
        warningText: '🔥 [Ch.6 중간보스] 실험실 수석 박사 드론이 실험체 탈주를 막고 있다!!',
        isBoss: true,
        preBattleDialog: [
          { speaker: '실험실 수석 박사 드론', portrait: 'lab_drone', expr: 'evil', text: '삐빅—!! 실험체 탈주 감지! 현재 괴물화 진행률 92%! 여기서 포획하여 실험을 완료하겠다!!' },
          { speaker: '리키 (주인공)', portrait: 'hero', expr: 'angry', text: '괴물화라니... 몸이 불타는 것처럼 뜨거워! 하지만 여기서 갇혀 있을 순 없어!! 비켜!!' },
        ],
      },
      {
        id: 'ambush_lab_core',
        enemyId: 'lab_core_boss',
        x: 7860,
        y: 220,
        w: 200,
        h: 360,
        bossX: 8050,
        bossY: 380,
        bossSprite: 'lab_core',
        isChapterBoss: true,
        sightRange: 270,
        warningText: '👑 [Ch.6 보스] 거대 마력 주입기 코어가 실험실 출구를 가로막고 있다!!',
        isBoss: true,
        preBattleDialog: [
          { speaker: '거대 마력 주입기 코어', portrait: 'lab_core', expr: 'evil', text: '위이잉—!! 최종 괴물화 시약 주입 개시! 이제 너는 완전히 괴물로 각성할 것이다!!' },
          { speaker: '리키 (주인공)', portrait: 'hero', expr: 'hurt', text: '으극... 손끝에서 보라빛 불꽃이 뿜어져 나와...! 이 기계를 부수고 나가야 해!!' },
        ],
      },
    ],
    portals: [
      { id: 'back_ch5', x: 52, y: 330, w: 44, h: 120, label: '◀ Ch.6 수련장', targetRoom: 'ch5_training', targetSpawn: { x: 10120, y: 380 } },
      {
        id: 'to_ch7_mirror',
        x: 8485,
        y: 330,
        w: 58,
        h: 140,
        label: '★ 깨진 거울 벽 (Ch.8 거울 세계로) ▶',
        targetRoom: 'ch7_mirror',
        targetSpawn: { x: 160, y: 380 },
        cutsceneBefore: 'ch6_to_ch7_mirror',
        requiredDefeated: ['ambush_lab_core'],
      },
    ],
    sideView: {
      height: 600,
      platforms: [
        ...buildFloorSegments(8600, CH6_CHASMS),
        ...buildCrossingPlatforms(CH6_CHASMS[0], 'wave'),
        ...buildCrossingPlatforms(CH6_CHASMS[1], 'slide'),
        ...buildCrossingPlatforms(CH6_CHASMS[2], 'mixed'),
      ],
      hazards: buildChasmHazards(CH6_CHASMS),
      chests: [],
      relics: [],
    },
  },

  // ================= CHAPTER 8: 거울 세계 (7,800px — 거울 속 괴물화된 나와 사투!) =================
  ch7_mirror: {
    id: 'ch7_mirror',
    chapter: 8,
    code: '8-1',
    name: '거울 세계 · 괴물화된 나 (7,800px)',
    theme: 'hideout',
    sideTheme: 'hideout_hall',
    bgm: 'ch7_mirror',
    width: 7800,
    height: 820,
    defaultSpawn: { x: 160, y: 380 },
    rugs: [
      { x: 85, y: 190, w: 1020, h: 420, color: '#0f172a', border: '#bae6fd', label: '거울 세계 입구 · 비치는 진실' },
      { x: 2020, y: 150, w: 2080, h: 520, color: '#1e1b4b', border: '#c084fc', label: '끝없는 기억의 거울 회랑' },
      { x: 5060, y: 150, w: 2600, h: 520, color: '#2e1065', border: '#f43f5e', label: '진실의 거울 심연 · 괴물화된 나' },
    ],
    walls: [
      { x: 0, y: 0, w: 7800, h: 48, kind: 'wall' },
      { x: 0, y: 772, w: 7800, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 820, kind: 'wall' },
      { x: 7752, y: 0, w: 48, h: 820, kind: 'wall' },
      { x: 2820, y: 170, w: 90, h: 90, kind: 'pillar', label: '거울 기둥' },
      { x: 2820, y: 550, w: 90, h: 90, kind: 'pillar', label: '거울 기둥' },
      { x: 5840, y: 170, w: 90, h: 90, kind: 'pillar', label: '깨진 거울' },
      { x: 5840, y: 550, w: 90, h: 90, kind: 'pillar', label: '깨진 거울' },
    ],
    chasms: CH7_CHASMS,
    flipPrisms: buildChasmPrisms('ch7', CH7_CHASMS),
    barriers: [],
    chests: [
      { id: 'td_ch7_1', x: 340, y: 610, reward: { type: 'item', itemId: 'energy_drink', count: 3 }, msg: '거울 조각 옆에서 [파워 에너지드링크 ×3] 획득!' },
      { id: 'td_ch7_2', x: 6260, y: 610, reward: { type: 'item', itemId: 'onigiri', count: 3 }, msg: '기억 속 [엄마표 주먹밥 ×3] 발견!' },
    ],
    savePoints: [
      { id: 'sv_ch7_1', x: 260, y: 200 },
      { id: 'sv_ch7_2', x: 6260, y: 200 },
    ],
    relics: [],
    ambushes: [
      { id: 'ambush_ch7_cap', enemyId: 'lab_capsule', x: 2560, y: 290, w: 150, h: 220, warningText: '⚡ 앗!! 거울 속 실험 기억이 배양 괴물로 튀어나왔다!!' },
      { id: 'ambush_ch7_syr', enemyId: 'lab_syringe', x: 3420, y: 290, w: 150, h: 220, warningText: '⚡ 앗!! 악몽 속 마력 주사기가 거울을 뚫고 덮쳐왔다!!' },
      {
        id: 'ambush_mirror_monster_self',
        enemyId: 'mirror_monster_self',
        x: 6960,
        y: 220,
        w: 220,
        h: 360,
        bossX: 7180,
        bossY: 380,
        bossSprite: 'shadow_self',
        isChapterBoss: true,
        sightRange: 280,
        warningText: '🪞 [Ch.8 보스] 거울에 비친 [괴물화된 내 모습]이 눈앞에 서 있다...!',
        isBoss: true,
        preBattleDialog: [
          { speaker: '리키 (주인공)', portrait: 'hero', expr: 'shock', text: '거울에 비친 저 뿔과 붉은 눈... 설마... 진짜 내 모습이 이렇게 괴물이 되어버린 거야...?!' },
          { speaker: '거울 속 괴물화된 나', portrait: 'shadow_self', expr: 'evil', text: '그래. 실험실의 마력까지 삼키며 강해진 네 진짜 모습이다. ...나를 없애고 싶다면 자비 따윈 버리고 직접 죽여야 할 거다!' },
          { speaker: '거울 속 괴물화된 나', portrait: 'shadow_self', expr: 'smug', text: '하지만 기억해. 나를 벨 때마다 너 자신도 찢어질 듯 아플 테고... 나를 죽이면 그동안 강해졌던 힘을 전부 잃고 약해질 것이다!!' },
        ],
      },
    ],
    portals: [
      { id: 'back_ch6', x: 52, y: 330, w: 44, h: 120, label: '◀ Ch.7 실험실', targetRoom: 'ch6_lab', targetSpawn: { x: 8320, y: 380 } },
      {
        id: 'to_ch8_finale',
        x: 7685,
        y: 330,
        w: 58,
        h: 140,
        label: '★ 최후의 문 (Ch.9 최종 결전장) ▶',
        targetRoom: 'ch8_finale',
        targetSpawn: { x: 180, y: 380 },
        cutsceneBefore: 'ch7_to_ch8',
        requiredDefeated: ['ambush_mirror_monster_self'],
      },
    ],
    sideView: {
      height: 600,
      platforms: [
        ...buildFloorSegments(7800, CH7_CHASMS),
        ...buildCrossingPlatforms(CH7_CHASMS[0], 'slide'),
        ...buildCrossingPlatforms(CH7_CHASMS[1], 'wave'),
      ],
      hazards: buildChasmHazards(CH7_CHASMS),
      chests: [],
      relics: [],
    },
  },

  // ================= CHAPTER 9: 최후의 결전장 (2,600px — 루트별 최종 보스전!) =================
  ch8_finale: {
    id: 'ch8_finale',
    chapter: 9,
    code: '9-FINAL',
    name: '최후의 심판장 · 최종 보스전',
    theme: 'hideout',
    sideTheme: 'hideout_hall',
    bgm: 'ch8_finale',
    width: 2600,
    height: 780,
    defaultSpawn: { x: 180, y: 390 },
    rugs: [
      { x: 90, y: 210, w: 860, h: 360, color: '#1e1b4b', border: '#facc15', label: '최후의 심판 회랑' },
      { x: 1080, y: 140, w: 1380, h: 500, color: '#4c0519', border: '#f43f5e', label: '운명의 최종 결전장 (Ch.9)' },
    ],
    walls: [
      { x: 0, y: 0, w: 2600, h: 48, kind: 'wall' },
      { x: 0, y: 732, w: 2600, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 780, kind: 'wall' },
      { x: 2552, y: 0, w: 48, h: 780, kind: 'wall' },
      { x: 760, y: 160, w: 72, h: 72, kind: 'pillar' },
      { x: 760, y: 550, w: 72, h: 72, kind: 'pillar' },
      { x: 1420, y: 160, w: 72, h: 72, kind: 'pillar' },
      { x: 1420, y: 550, w: 72, h: 72, kind: 'pillar' },
    ],
    chasms: [],
    flipPrisms: [],
    barriers: [],
    chests: [
      { id: 'td_ch8_heal', x: 520, y: 580, reward: { type: 'item', itemId: 'energy_drink', count: 3 }, msg: '최종 결전 보급 [파워 에너지드링크 ×3] 획득!' },
      { id: 'td_ch8_onigiri', x: 520, y: 180, reward: { type: 'item', itemId: 'onigiri', count: 3 }, msg: '최종 결전 보급 [엄마표 주먹밥 ×3] 획득!' },
    ],
    savePoints: [{ id: 'sv_ch8_final', x: 860, y: 390 }],
    relics: [],
    ambushes: [
      {
        id: 'ambush_ryuna_monster',
        enemyId: 'ryuna_monster_boss',
        x: 1160,
        y: 220,
        w: 190,
        h: 340,
        bossX: 1320,
        bossY: 390,
        bossSprite: 'ryuna_monster',
        sightRange: 250,
        warningText: '😈 [최후의 시련] 류나의 반괴 혈통이 완전히 각성해 괴물화했다!!',
        isBoss: true,
        preBattleDialog: [
          { speaker: '폭주한 반괴 류나', portrait: 'ryuna_monster', expr: 'scared', text: '으아아악... 안 돼!! 최후의 결전장 마력이 너무 강해서... 내 안의 [괴물의 피]가 완전히 깨어나 버렸어!!' },
          { speaker: '리키 (주인공)', portrait: 'hero', expr: 'shock', text: '류나!! 뿔이 두 개로 커지고 날개까지—!! 정신 차려, 류나!!' },
          { speaker: '폭주한 반괴 류나', portrait: 'ryuna_monster', expr: 'evil', text: '미안해... 몸이 내 말을 안 들어!! 제발 날 막아서 제정신으로 되돌려줘!!' },
        ],
        pacifistDialog: [
          { speaker: '폭주한 반괴 류나', portrait: 'ryuna_monster', expr: 'sad', text: '흐윽... 미안해, 리키... 카이... 결전장의 마력에 공명해서 내 반괴의 피가 폭주하고 있어!!' },
          { speaker: '카이', portrait: 'ally_archer', expr: 'determined', text: '걱정 마, 류나! 우린 널 다치게 하지 않을 거야! 이름을 불러서 반드시 원래의 류나로 되돌려 줄게!!' },
        ],
        genocideDialog: [
          { speaker: '심판의 반괴 류나', portrait: 'ryuna_monster', expr: 'evil', text: '...네가 지나온 길을 전부 봤어. 집의 물건도, 시계탑 기사도, 모두를 가차 없이 부숴버렸잖아...!!' },
          { speaker: '심판의 반괴 류나', portrait: 'ryuna_monster', expr: 'evil', text: '인간과 괴물의 피를 이어받은 반괴로서... 더 이상 널 동료라고 부를 수 없어!! 내가 진짜 [괴물]이 되어서라도 여기서 널 멈추겠다!!' },
        ],
      },
      {
        id: 'ambush_ch8_final',
        enemyId: 'villain_ch8_normal', // Dynamically swapped by route in umrpg.js! (Pacifist -> mana_boss_pacifist, Genocide -> mom_boss_genocide!)
        isRouteDynamicFinal: true,
        x: 1840,
        y: 200,
        w: 220,
        h: 380,
        bossX: 2060,
        bossY: 390,
        bossSprite: 'villain',
        isChapterBoss: true,
        sightRange: 290,
        warningText: '👑 [Ch.9 최종 보스] 운명의 최종 결전이 시작된다!!',
        isBoss: true,
        preBattleDialog: [
          { speaker: '진·수수께끼의 마법 괴한', portrait: 'villain', expr: 'smug', text: '크하하하!! 실험실의 괴물화도 버리고 약해진 몸으로 끝까지 기어 올라왔구나!!' },
          { speaker: '리키 (주인공)', portrait: 'hero', expr: 'determined', text: '괴물의 힘은 버렸어! 약해졌어도 엄마를 구하겠다는 마음 하나로 너를 쓰러뜨리겠어!!' },
        ],
        pacifistDialog: [
          { speaker: '???', portrait: 'mana_entity', expr: 'happy', text: '...드디어 직접 만났구나! 처음 네 방에서 [WASD로 걸어보자], [Enter로 상자를 열자]며 말을 걸었던 목소리... 바로 나, [마력]이야.' },
          { speaker: '리키 (주인공)', portrait: 'hero', expr: 'shock', text: '계속 내 곁에서 길을 알려주던 그 목소리가... 바로 [마력] 그 자체였다고?!' },
          { speaker: '???', portrait: 'mana_entity', expr: 'happy', text: '괴한은 이미 네 자비의 빛에 물러났어. 이제 단 한 명도 죽이지 않은 네 영혼을... 나 [마력]이 마지막으로 시험해 볼 차례야!!' },
        ],
        genocideDialog: [
          { speaker: '엄마 (절망에 삼켜진 괴물)', portrait: 'mom_boss', expr: 'scared', text: '얘야... 제발 거기 서거라... 네가 모두를 부수는 절망이 엄마까지 이런 괴물로 바꿔 버렸잖니...' },
          { speaker: '엄마 (절망에 삼켜진 괴물)', portrait: 'mom_boss', expr: 'evil', text: '네 눈빛이 너무 차가워... 뿔이 돋고 어둠에 삼켜져도 넌 내 아들 리키야! 이 게임의 시스템을 부숴서라도 널 멈추겠다!!' },
        ],
      },
    ],
    portals: [
      { id: 'back_ch7', x: 52, y: 330, w: 44, h: 120, label: '◀ Ch.7 거울 세계', targetRoom: 'ch7_mirror', targetSpawn: { x: 7520, y: 380 } },
    ],
    sideView: null,
  },

  // ================= CHAPTER ???: 침묵의 공허 (몰살 엔딩 세계 — Ch.1~8 소멸!) =================
  ch_void: {
    id: 'ch_void',
    chapter: 'void',
    code: '???',
    name: '침묵의 공허 · 아무도 남지 않았다',
    theme: 'hideout',
    sideTheme: 'hideout_hall',
    bgm: 'cutscene',
    width: 1900,
    height: 760,
    defaultSpawn: { x: 180, y: 380 },
    rugs: [
      { x: 100, y: 240, w: 1680, h: 280, color: '#1f0514', border: '#991b1b', label: '...아무도 남지 않은 공허...' },
    ],
    walls: [
      { x: 0, y: 0, w: 1900, h: 48, kind: 'wall' },
      { x: 0, y: 712, w: 1900, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 760, kind: 'wall' },
      { x: 1852, y: 0, w: 48, h: 760, kind: 'wall' },
    ],
    chasms: [],
    flipPrisms: [],
    barriers: [],
    chests: [],
    savePoints: [],
    relics: [],
    ambushes: [],
    npcs: [
      {
        id: 'npc_void_echo',
        x: 920,
        y: 380,
        sprite: 'mirror',
        name: '깨진 거울의 메아리',
        portrait: 'hero',
        expr: 'angry',
        text: '집도, 공원도, 산도, 아지트도... 네가 모두 부숴버려 사라졌다. 이제 남은 건 괴물이 된 너와 이 끝없는 침묵뿐이다.',
      },
      {
        id: 'npc_void_restore',
        x: 1580,
        y: 380,
        sprite: 'relic_orb',
        name: '✨ 세계 복원 제단 (TRUE RESET)',
        portrait: 'relic',
        expr: 'happy',
        isWorldRestore: true,
        text: '사라진 Ch.1 ~ Ch.4의 세계를 다시 되돌리고 타이틀로 돌아갑니다...',
      },
    ],
    portals: [],
    sideView: null,
  },

  // ================= 🏪 신비한 차원 상점 (특정 공간에 들어가면 등장하는 아늑한 비밀 상점!) =================
  shop_room: {
    id: 'shop_room',
    chapter: 'shop',
    code: 'SHOP',
    name: '신비한 차원 상점 · 미스터 별빛의 가게',
    theme: 'home',
    sideTheme: 'bedroom',
    bgm: 'ch1_home',
    width: 1080,
    height: 660,
    defaultSpawn: { x: 540, y: 520 },
    rugs: [
      { x: 110, y: 95, w: 860, h: 480, color: '#27123d', border: '#facc15', label: '🏪 신비한 차원 상점 — 미스터 별빛' },
      { x: 340, y: 260, w: 400, h: 170, color: '#3b175c', border: '#fde047', label: '✨ 어서 오세요! 상인 앞에서 [Enter]!' },
    ],
    walls: [
      { x: 0, y: 0, w: 1080, h: 48, kind: 'wall' },
      { x: 0, y: 612, w: 1080, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 660, kind: 'wall' },
      { x: 1032, y: 0, w: 48, h: 660, kind: 'wall' },
      // Cozy wooden shop counter & display shelves
      { x: 310, y: 210, w: 460, h: 44, kind: 'furniture', label: '✨ 별빛 상점 카운터' },
      { x: 110, y: 120, w: 140, h: 52, kind: 'furniture', label: '🧪 물약 진열대' },
      { x: 830, y: 120, w: 140, h: 52, kind: 'furniture', label: '🔨 무기 진열대' },
      { x: 110, y: 450, w: 120, h: 52, kind: 'furniture', label: '🎁 보급 상자 더미' },
      { x: 850, y: 450, w: 120, h: 52, kind: 'furniture', label: '🕯️ 차원 등불' },
    ],
    chasms: [],
    flipPrisms: [],
    barriers: [],
    chests: [],
    savePoints: [{ id: 'sv_shop_rest', x: 240, y: 360 }],
    relics: [],
    ambushes: [],
    npcs: [
      {
        id: 'npc_shopkeeper',
        isShopkeeper: true,
        x: 540,
        y: 178,
        interactY: 282,
        sprite: 'shopkeeper',
        name: '🎩 차원 상인 미스터 별빛',
        portrait: 'shopkeeper',
        expr: 'happy',
        text: '허허, 어서 오게! 여긴 신비한 차원 상점이라네. 필요한 물건이 있나?',
      },
    ],
    portals: [
      {
        id: 'exit_shop_door',
        isShopExit: true,
        x: 470,
        y: 562,
        w: 140,
        h: 46,
        label: '◀ 원래 있던 공간으로 나가기 [Enter]',
        targetRoom: 'ch1_home',
        targetSpawn: { x: 350, y: 140 },
      },
    ],
    sideView: null,
  },
  // ===== 동료 1 (류나) 전용 영입 비밀 맵 =====
  ryuna_sanctuary: {
    id: 'ryuna_sanctuary',
    chapter: 'side_ryuna',
    code: 'STAR',
    name: '별빛 경계 다락방 · 류나의 비밀 쉼터',
    theme: 'hideout',
    sideTheme: 'hideout_hall',
    bgm: 'ch4_hideout',
    width: 1480,
    height: 740,
    defaultSpawn: { x: 150, y: 370 },
    rugs: [
      { x: 90, y: 110, w: 1300, h: 520, color: '#1e1036', border: '#c084fc', label: '✨ 별빛 경계 다락방 — 은은한 마력이 감도는 비밀 공간' },
      { x: 960, y: 245, w: 340, h: 250, color: '#3b175c', border: '#f0abfc', label: '🌙 별빛 제단 · 신비한 소녀가 기다리고 있다!' },
    ],
    walls: [
      { x: 0, y: 0, w: 1480, h: 48, kind: 'wall' },
      { x: 0, y: 692, w: 1480, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 740, kind: 'wall' },
      { x: 1432, y: 0, w: 48, h: 740, kind: 'wall' },
      { x: 310, y: 115, w: 180, h: 52, kind: 'furniture', label: '📚 고대 별빛 서가' },
      { x: 310, y: 565, w: 180, h: 52, kind: 'furniture', label: '🔮 수정 촛대' },
      { x: 760, y: 115, w: 150, h: 52, kind: 'furniture', label: '✨ 마력 약초 선반' },
      { x: 760, y: 565, w: 150, h: 52, kind: 'furniture', label: '🕯️ 보라빛 등불' },
    ],
    chasms: [],
    flipPrisms: [],
    barriers: [],
    conveyors: [],
    lasers: [
      { id: 'lz_ryuna_blue', kind: 'blue', x: 540, y: 185, w: 18, h: 370, moveAxis: 'x', moveRange: 55, moveSpeed: 1.2 },
      { id: 'lz_ryuna_orange', kind: 'orange', x: 710, y: 185, w: 18, h: 370 },
    ],
    hookPoints: [],
    strikeObjects: [],
    bowTargets: [],
    bridges: [],
    chests: [
      {
        id: 'chest_ryuna_sanctuary',
        x: 1290,
        y: 185,
        reward: { type: 'item', itemId: 'energy_drink', count: 1 },
        gold: 65,
        msg: '별빛 다락방 상자에서 [파워 에너지드링크] + 65G 발견!',
      },
    ],
    savePoints: [{ id: 'sv_ryuna_sanctuary', x: 260, y: 240 }],
    relics: [],
    ambushes: [],
    npcs: [
      {
        id: 'npc_ryuna_room_sp1',
        sprite: 'npc_spirit',
        x: 340,
        y: 470,
        name: '별빛 안내 정령',
        text: '호오... 이 비밀 다락방을 찾아내다니! 파랑 레이저(멈춰 통과)와 주황 레이저(움직여 통과) 너머에 마법을 쓰는 소녀가 기다리고 있어!',
      },
      {
        id: 'npc_ryuna_room_cat1',
        sprite: 'npc_cat',
        x: 840,
        y: 480,
        name: '다락방 별고양이',
        text: '냐옹~ 저기 별빛 제단에 있는 류나는 마음씨가 정말 따뜻해냥! 가서 말 걸고 같이 모험하자고 해봐냥!',
      },
      {
        id: 'npc_recruit_ryuna',
        recruitMember: 'mage',
        x: 1120,
        y: 370,
        sprite: 'ally_mage',
        name: '류나 (마도사 동료)',
        portrait: 'ally_mage',
        expr: 'happy',
        text: '어머, 이 별빛 다락방까지 찾아왔구나! 난 마법을 쓰는 소녀 [류나]야. 너도 엄마를 찾고 있구나?\n전투에선 마법 공격과 치유로 도와줄게! 게다가 같은 턴에 내 스킬과 네 스킬을 조합해보면... 신기한 시너지가 깨어날지도 몰라!\n필드에선 [Q]로 나로 바꾸고 [F]를 누르면 ✨ 짧은 순간이동도 할 수 있어! ...내 뿔이랑 눈 얘기는 나중에 친해지면 들려줄게!',
      },
    ],
    portals: [
      {
        id: 'exit_ryuna_sanctuary',
        x: 56,
        y: 310,
        w: 44,
        h: 120,
        label: '◀ 우리 집으로 돌아가기 [Enter]',
        targetRoom: 'ch1_home',
        targetSpawn: { x: 2455, y: 155 },
      },
    ],
    sideView: null,
  },
  // ===== 동료 2 (카이) 전용 영입 비밀 맵 =====
  kai_mirror_grove: {
    id: 'kai_mirror_grove',
    chapter: 'side_kai',
    code: 'MIRROR',
    name: '거울 호수 쉼터 · 카이의 숨겨진 사격장',
    theme: 'park',
    sideTheme: 'park_gate',
    bgm: 'ch2_park',
    width: 1580,
    height: 740,
    defaultSpawn: { x: 150, y: 370 },
    rugs: [
      { x: 90, y: 110, w: 1400, h: 520, color: '#0d2b26', border: '#34d399', label: '💎 거울 호수 쉼터 — 달빛이 수면에 반사되는 비밀 숲' },
      { x: 640, y: 260, w: 290, h: 220, color: '#134e4a', border: '#6ee7b7', label: '🏹 거울 호수 사격대 · 활잡이 소년이 서 있다!' },
    ],
    walls: [
      { x: 0, y: 0, w: 1580, h: 48, kind: 'wall' },
      { x: 0, y: 692, w: 1580, h: 48, kind: 'wall' },
      { x: 0, y: 0, w: 48, h: 740, kind: 'wall' },
      { x: 1532, y: 0, w: 48, h: 740, kind: 'wall' },
      { x: 290, y: 120, w: 140, h: 52, kind: 'furniture', label: '🌲 에메랄드 소나무' },
      { x: 290, y: 560, w: 140, h: 52, kind: 'furniture', label: '🪑 호숫가 벤치' },
    ],
    chasms: [
      {
        id: 'chasm_kai_practice',
        kind: 'pond',
        x: 1020,
        y: 70,
        w: 180,
        h: 600,
        shortName: '거울 호수',
        hint: '💎 거울 호수 너머 [🎯 과녁]을 카이(Q)의 [F] 마력 화살로 맞추면 ✨ 빛의 다리가 열린다!',
      },
    ],
    flipPrisms: [],
    barriers: [],
    conveyors: [],
    lasers: [],
    hookPoints: [],
    strikeObjects: [],
    bowTargets: [
      {
        id: 'tgt_kai_practice',
        x: 1270,
        y: 250,
        msg: '🎯 [거울 호수 과녁] 명중!! 카이의 화살로 ✨ 빛의 다리가 열렸다!!',
      },
    ],
    bridges: [
      {
        id: 'br_kai_practice',
        requiredTarget: 'tgt_kai_practice',
        x: 1010,
        y: 205,
        w: 200,
        h: 96,
      },
    ],
    chests: [
      {
        id: 'chest_kai_mirror',
        x: 1380,
        y: 370,
        reward: { type: 'item', itemId: 'park_soda', count: 1 },
        gold: 500,
        msg: '💰 동료(카이) 능력으로 못 갔던 비밀 구역 돌파!! +500G & [공원 사이다] 획득!',
      },
    ],
    savePoints: [{ id: 'sv_kai_mirror', x: 250, y: 245 }],
    relics: [],
    ambushes: [],
    npcs: [
      {
        id: 'npc_kai_room_sp1',
        sprite: 'npc_spirit',
        x: 390,
        y: 470,
        name: '거울 호수 정령',
        text: '반짝반짝... 저기 호숫가에서 활을 다듬는 소년 보여? 어쩐지 너랑 엄청 닮지 않았니?!',
      },
      {
        id: 'npc_kai_room_cat1',
        sprite: 'npc_cat',
        x: 560,
        y: 230,
        name: '호수 길냥이',
        text: '냥! 카이를 동료로 맞은 뒤 [Q]로 바꿔서 오른쪽 호수 너머 [🎯 과녁]에 [F] 화살을 쏴봐냥! 숨겨진 보물 다리가 열린다냥!',
      },
      {
        id: 'npc_recruit_kai',
        recruitMember: 'archer',
        x: 780,
        y: 370,
        sprite: 'ally_archer',
        name: '카이 (활잡이 동료)',
        portrait: 'ally_archer',
        expr: 'happy',
        text: '어? 이 숨겨진 거울 호수까지 어떻게 찾아온 거야?! ...잠깐, 너 나랑 머리 모양이랑 반다나가 엄청 닮았네?! 난 활을 다루는 [카이]야!\n탑다운 필드에서 [Q]로 나로 교체하고 [F]로 화살을 쏴 저기 [🎯 활 과녁]을 맞추면 호수 위로 ✨ 빛의 다리가 열릴 거야!\n전투에선 셋이 같은 턴에 스킬을 맞춰 쓰면 숨겨진 합동 시너지도 깨어날지 모르니 꼭 시험해보자!',
      },
    ],
    portals: [
      {
        id: 'exit_kai_mirror_grove',
        x: 56,
        y: 310,
        w: 44,
        h: 120,
        label: '◀ 밤의 공원으로 돌아가기 [Enter]',
        targetRoom: 'ch2_park',
        targetSpawn: { x: 1855, y: 155 },
      },
    ],
    sideView: null,
  },
  // ===== 📺 Ch.4 생방송 TV 스튜디오: 쇼타임 호스트 [비전(VISION-TV)]의 미니게임 TV 방송국!! =====
  ch9_tv_studio: {
    id: 'ch9_tv_studio',
    chapter: 4,
    code: '4-1',
    name: '생방송 TV 스튜디오 · 쇼타임 무대!',
    bgm: 'ch4_hideout',
    topTheme: 'hideout',
    sideTheme: 'hideout',
    width: 2600,
    height: 660,
    defaultSpawn: { x: 150, y: 340 },
    zones: [
      { x: 0, y: 0, w: 820, h: 660, label: '🎬 1구역 · 대기실 & 레드카펫', fill: '#1a0a24' },
      { x: 820, y: 0, w: 920, h: 660, label: '🎥 2구역 · 촬영 카메라 복도', fill: '#220b2e' },
      { x: 1740, y: 0, w: 860, h: 660, label: '📺 3구역 · 생방송 ON-AIR 메인 무대!', fill: '#2d0b24' },
    ],
    walls: [
      { x: 0, y: 0, w: 2600, h: 52 },
      { x: 0, y: 608, w: 2600, h: 52 },
      { x: 0, y: 0, w: 52, h: 660 },
      { x: 2548, y: 0, w: 52, h: 660 },
      { x: 640, y: 52, w: 36, h: 170 },
      { x: 640, y: 440, w: 36, h: 168 },
      { x: 1560, y: 52, w: 36, h: 170 },
      { x: 1560, y: 440, w: 36, h: 168 },
    ],
    chasms: [],
    flipPrisms: [],
    chests: [
      { id: 'ch9_chest_cookie', x: 380, y: 120, isDroppedChest: true, reward: { type: 'item', itemId: 'star_cookie', count: 2 }, gold: 80, msg: '방송국 대기실 상자에서 [별빛 수제 쿠키 ×2] + 80G 획득!!' },
      { id: 'ch9_chest_candy', x: 1180, y: 520, isDroppedChest: true, reward: { type: 'item', itemId: 'prism_candy', count: 2 }, gold: 120, msg: '촬영 세트장 상자에서 [무지개 프리즘 사탕 ×2] + 120G 획득!!' },
    ],
    savePoints: [
      { id: 'sv_ch9_1', x: 240, y: 210 },
      { id: 'sv_ch9_2', x: 1760, y: 210 },
    ],
    ambushes: [
      { id: 'ambush_ch9_cam', enemyId: 'tv_camera', x: 960, y: 260, w: 80, h: 200 },
      { id: 'ambush_ch9_mic', enemyId: 'tv_mic', x: 1320, y: 240, w: 80, h: 200 },
      { id: 'ambush_ch9_spot', enemyId: 'tv_spotlight', x: 1660, y: 260, w: 80, h: 200 },
    ],
    npcs: [
      {
        id: 'npc_ch9_pd',
        x: 460,
        y: 340,
        sprite: 'npc_robot',
        name: '🎬 방송국 조연출 로봇',
        portrait: 'npc_robot',
        expr: 'happy',
        text: '삐빅! 생방송 3분 전!! 오른쪽 메인 무대에서 [📺 쇼타임 호스트 비전(VISION-TV)]이 여러분을 기다리고 있습니다!!',
      },
      {
        id: 'npc_ch9_fan',
        x: 1960,
        y: 165,
        sprite: 'npc_kid',
        name: '⭐ 방청객 꼬마',
        portrait: 'npc_kid',
        expr: 'happy',
        text: '와아!! 진짜 생방송 미니게임 TV 쇼다!! 퀴즈랑 요리 캐치랑 리듬 포즈 쇼를 다 찍으면 시청률이 폭발한대!!',
      },
      {
        id: 'npc_tv_show_host',
        isTvShowHost: true,
        x: 2220,
        y: 330,
        sprite: 'tv_host',
        name: '📺 [쇼타임 호스트] 비전(VISION-TV)',
        portrait: 'tv_host',
        expr: 'happy',
        text: '레이디스 앤 젠틀멘!! 생방송 미니게임 TV 쇼타임에 오신 걸 환영합니다!! 지금 바로 카메라 돌립니다!!',
      },
    ],
    portals: [
      {
        id: 'ch9_back_home',
        x: 70,
        y: 280,
        w: 44,
        h: 110,
        label: '◀ Ch.3 산 정상으로 [Enter]',
        targetRoom: 'ch3_mountain',
        targetSpawn: { x: 10220, y: 380 },
      },
      {
        id: 'ch4_tv_to_hideout',
        x: 2475,
        y: 280,
        w: 56,
        h: 140,
        label: '★ Ch.5 괴한의 아지트로 ▶',
        targetRoom: 'ch4_hideout',
        targetSpawn: { x: 140, y: 380 },
        cutsceneBefore: 'ch3_to_ch4',
      },
    ],
    sideView: null,
  },
};

export const TOPDOWN_ORDER = ['ch0_epilogue', 'ch1_home', 'ch1_laundry', 'ch2_park', 'ch3_mountain', 'ch9_tv_studio', 'ch4_hideout', 'ch5_training', 'ch6_lab', 'ch7_mirror', 'ch8_finale', 'ch_void'];

// =====================================================================
// MASSIVE MAP LENGTH EXPANSION + 22 INTERACTIVE PUZZLE CHAMBERS (Ch.1 ~ Ch.8)
// =====================================================================
function buildLightsOutInitial(count, linksList, solutionPresses) {
  const st = Array(count).fill(true);
  for (const idx of solutionPresses) {
    for (const t of linksList[idx]) {
      st[t] = !st[t];
    }
  }
  return st;
}

function makePuzzleSpec(kind, id, title, cx, cy, chapterNum = 1) {
  const seed = id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  if (kind === 'sequence') {
    const riddles = [
      {
        order: [1, 0, 4, 2, 3], // 노랑 → 빨강 → 보라 → 파랑 → 초록
        hint: '📜 암호 수수께끼 (5개 순서 추리!)\n① [별(노랑)]이 가장 먼저 깨어난다.\n② [어둠(보라)]은 정확히 한가운데(3번째)다.\n③ [숲(초록)]은 맨 마지막이며, [하늘(파랑)] 바로 다음이다.\n④ [불꽃(빨강)]은 남은 자리를 채운다!',
      },
      {
        order: [2, 3, 0, 4, 1], // 파랑 → 초록 → 빨강 → 보라 → 노랑
        hint: '📜 암호 수수께끼 (5개 순서 추리!)\n① [별(노랑)]은 맨 마지막(5번째)에 빛난다.\n② [하늘(파랑)]이 시작을 열고, 바로 뒤에 [숲(초록)]이 따른다.\n③ [불꽃(빨강)]은 정확히 3번째이며, [어둠(보라)]은 별 바로 앞이다!',
      },
      {
        order: [4, 2, 1, 3, 0], // 보라 → 파랑 → 노랑 → 초록 → 빨강
        hint: '📜 암호 수수께끼 (5개 순서 추리!)\n① [어둠(보라)]이 1번째, [불꽃(빨강)]이 5번째다.\n② [별(노랑)]은 정확히 3번째에 자리한다.\n③ [숲(초록)]은 불꽃 바로 앞이고, [하늘(파랑)]은 별 바로 앞이다!',
      },
      {
        order: [3, 4, 2, 1, 0], // 초록 → 보라 → 파랑 → 노랑 → 빨강
        hint: '📜 암호 수수께끼 (5개 순서 추리!)\n① [숲(초록)]이 맨 처음이고, [불꽃(빨강)]은 맨 끝이다.\n② [하늘(파랑)]은 정중앙(3번째)에 있다.\n③ [어둠(보라)]은 하늘보다 앞이고, [별(노랑)]은 하늘보다 뒤다!',
      },
    ];
    const picked = riddles[(seed + chapterNum) % riddles.length];
    return {
      id,
      type: 'sequence',
      title,
      hint: picked.hint,
      sign: { x: cx - 380, y: cy - 175 },
      order: picked.order,
      switches: [
        { id: `${id}_r`, x: cx - 210, y: cy - 140, label: '🔥 빨강', color: '#ef4444' },
        { id: `${id}_y`, x: cx, y: cy - 180, label: '⭐ 노랑', color: '#facc15' },
        { id: `${id}_b`, x: cx + 210, y: cy - 140, label: '💧 파랑', color: '#38bdf8' },
        { id: `${id}_g`, x: cx - 135, y: cy + 155, label: '🌿 초록', color: '#4ade80' },
        { id: `${id}_p`, x: cx + 135, y: cy + 155, label: '🔮 보라', color: '#c084fc' },
      ],
    };
  }

  if (kind === 'pushbox') {
    // Grid-aligned (48px) Dual-Crate Maze Sokoban!
    const isHardMaze = chapterNum >= 4;
    if (isHardMaze) {
      return {
        id,
        type: 'pushbox',
        title,
        hint: '📜 2상자 교차 미로 퍼즐!\n[📦 마력 상자 2개]를 돌벽 사이 중앙 통로로 차례대로 밀어 오른쪽 [목표 발판 2개]에 모두 올리자!\n※ 한 상자가 통로를 막지 않게 순서를 잘 계획하자! (막히면 🔄 초기화)',
        sign: { x: cx - 390, y: cy - 180 },
        boxes: [
          { x: cx - 144, y: cy - 96 },
          { x: cx - 144, y: cy + 96 },
        ],
        pads: [
          { x: cx + 192, y: cy - 96 },
          { x: cx + 192, y: cy + 96 },
        ],
        obstacles: [
          { x: cx - 24, y: cy - 168, w: 48, h: 120, kind: 'pillar', label: '봉인 석벽' },
          { x: cx + 72, y: cy + 48, w: 48, h: 120, kind: 'pillar', label: '봉인 석벽' },
        ],
        resetPad: { x: cx - 370, y: cy + 180 },
      };
    }
    return {
      id,
      type: 'pushbox',
      title,
      hint: '📜 2상자 우회 미로 퍼즐!\n가운데 돌벽에 막히지 않도록 [📦 마력 상자 2개]를 위·아래로 우회시켜 오른쪽 [목표 발판 2개]에 모두 올리자! (막히면 🔄 초기화)',
      sign: { x: cx - 390, y: cy - 180 },
      boxes: [
        { x: cx - 144, y: cy - 48 },
        { x: cx - 144, y: cy + 48 },
      ],
      pads: [
        { x: cx + 144, y: cy - 144 },
        { x: cx + 144, y: cy + 144 },
      ],
      obstacles: [
        { x: cx - 24, y: cy - 72, w: 48, h: 144, kind: 'pillar', label: '봉인 석벽' },
      ],
      resetPad: { x: cx - 370, y: cy + 180 },
    };
  }

  if (kind === 'toggleAll') {
    if (chapterNum >= 5) {
      // 6-Crystal 3x2 2D Grid Lights-Out (flips self + up/down/left/right neighbors!)
      const linksList = [
        [0, 1, 3],
        [0, 1, 2, 4],
        [1, 2, 5],
        [0, 3, 4],
        [1, 3, 4, 5],
        [2, 4, 5],
      ];
      const presets = [
        [0, 1, 3],
        [1, 2, 3],
      ];
      const sol = presets[(seed + chapterNum) % presets.length];
      const initialStates = buildLightsOutInitial(6, linksList, sol);
      return {
        id,
        type: 'toggleAll',
        title,
        hint: '📜 6-크리스탈 2D 반전 퍼즐!\n크리스탈을 누르면 [선으로 연결된 상·하·좌·우 크리스탈]의 빛이 함께 뒤집힌다!\n6개를 모두 황금빛(ON)으로 밝혀라! (막히면 🔄 초기화)',
        sign: { x: cx - 390, y: cy - 180 },
        resetPad: { x: cx - 370, y: cy + 180 },
        initialStates,
        switches: [
          { id: `${id}_0`, x: cx - 170, y: cy - 105, label: '💎 A1', color: '#e879f9', links: linksList[0] },
          { id: `${id}_1`, x: cx, y: cy - 105, label: '💎 A2', color: '#fde047', links: linksList[1] },
          { id: `${id}_2`, x: cx + 170, y: cy - 105, label: '💎 A3', color: '#38bdf8', links: linksList[2] },
          { id: `${id}_3`, x: cx - 170, y: cy + 105, label: '💎 B1', color: '#4ade80', links: linksList[3] },
          { id: `${id}_4`, x: cx, y: cy + 105, label: '💎 B2', color: '#fb923c', links: linksList[4] },
          { id: `${id}_5`, x: cx + 170, y: cy + 105, label: '💎 B3', color: '#f43f5e', links: linksList[5] },
        ],
      };
    }

    // 5-Crystal Lights-Out (Ch.1~3 linear, Ch.4 cyclic ring!)
    const isRing = chapterNum >= 4;
    const linksList = isRing
      ? [
          [4, 0, 1],
          [0, 1, 2],
          [1, 2, 3],
          [2, 3, 4],
          [3, 4, 0],
        ]
      : [
          [0, 1],
          [0, 1, 2],
          [1, 2, 3],
          [2, 3, 4],
          [3, 4],
        ];
    const presets = isRing
      ? [
          [0, 1, 2, 3],
          [0, 1, 3, 4],
          [0, 2, 3, 4],
        ]
      : [
          [0, 1, 2],
          [0, 2, 3],
          [1, 2, 3],
        ];
    const sol = presets[(seed + chapterNum) % presets.length];
    const initialStates = buildLightsOutInitial(5, linksList, sol);
    return {
      id,
      type: 'toggleAll',
      title,
      hint: isRing
        ? '📜 5-크리스탈 고리 반전 퍼즐!\n양 끝이 고리로 이어져 있다! 크리스탈을 누르면 선으로 연결된 이웃 빛이 반전된다.\n5개를 모두 황금빛(ON)으로 밝혀라! (막히면 🔄 초기화)'
        : '📜 5-크리스탈 연쇄 반전 퍼즐!\n크리스탈을 누르면 자신과 선으로 이어진 양옆 빛이 함께 뒤집힌다!\n5개를 모두 황금빛(ON)으로 밝혀라! (막히면 🔄 초기화)',
      sign: { x: cx - 390, y: cy - 180 },
      resetPad: { x: cx - 370, y: cy + 180 },
      initialStates,
      switches: [
        { id: `${id}_0`, x: cx - 230, y: cy - 35, label: '💎 1번', color: '#e879f9', links: linksList[0] },
        { id: `${id}_1`, x: cx - 115, y: cy + 55, label: '💎 2번', color: '#fde047', links: linksList[1] },
        { id: `${id}_2`, x: cx, y: cy - 55, label: '💎 3번', color: '#38bdf8', links: linksList[2] },
        { id: `${id}_3`, x: cx + 115, y: cy + 55, label: '💎 4번', color: '#4ade80', links: linksList[3] },
        { id: `${id}_4`, x: cx + 230, y: cy - 35, label: '💎 5번', color: '#fb923c', links: linksList[4] },
      ],
    };
  }

  // 'allSwitch' -> Timed 5-Switch Speedrun + Patrolling Laser Gauntlet!
  const timeLimit = chapterNum <= 2 ? 15 : chapterNum <= 5 ? 13 : 12;
  return {
    id,
    type: 'allSwitch',
    title,
    timeLimit,
    hint: `📜 제한시간 ${timeLimit}초 5-전원 타임어택!\n첫 번째 스위치를 켜는 순간 ${timeLimit}초 카운트다운이 시작된다!\n레이저를 피하며 최단 경로로 5개의 [🔌 전원]을 시간 안에 모두 켜라!`,
    sign: { x: cx - 390, y: cy - 180 },
    switches: [
      { id: `${id}_nw`, x: cx - 230, y: cy - 185, label: '🔌 북서 전원', color: '#4ade80' },
      { id: `${id}_ne`, x: cx + 220, y: cy - 185, label: '🔌 북동 전원', color: '#38bdf8' },
      { id: `${id}_c`, x: cx, y: cy, label: '🔌 중앙 코어', color: '#e879f9' },
      { id: `${id}_sw`, x: cx - 230, y: cy + 185, label: '🔌 남서 전원', color: '#facc15' },
      { id: `${id}_se`, x: cx + 220, y: cy + 185, label: '🔌 남동 전원', color: '#fb923c' },
    ],
    lasers: [
      {
        id: `lz_puz_${id}`,
        kind: chapterNum % 2 === 0 ? 'blue' : 'orange',
        x: cx - 115,
        y: 110,
        w: 18,
        h: cy * 2 - 220,
        moveAxis: 'x',
        moveRange: 65,
        moveSpeed: 1.45 + Math.min(0.6, chapterNum * 0.06),
      },
    ],
  };
}

function expandRoomWithPuzzleChambers(roomId, cuts) {
  const room = TOPDOWN_ROOMS[roomId];
  if (!room || !cuts || cuts.length === 0) return;

  const sortedCuts = [...cuts].sort((a, b) => a.atX - b.atX);
  const oldWidth = room.width;
  const totalAdded = sortedCuts.reduce((s, c) => s + c.padW, 0);
  const newWidth = oldWidth + totalAdded;
  const shiftAt = (x) => sortedCuts.reduce((acc, c) => (x >= c.atX ? acc + c.padW : acc), 0);

  room.width = newWidth;
  room.name = room.name.replace(/\(\d[\d,]*px\)/, `(${newWidth.toLocaleString()}px)`);
  if (!room.name.includes('px)')) {
    room.name = `${room.name} (${newWidth.toLocaleString()}px)`;
  }

  // Shift walls (preserve perimeter top/bottom/right cleanly)
  for (const w of room.walls || []) {
    if (w.x === 0 && w.w >= oldWidth - 10) {
      w.w = newWidth;
    } else if (w.x >= oldWidth - 60) {
      w.x = newWidth - 48;
    } else {
      w.x += shiftAt(w.x);
    }
  }

  // Shift rugs (stretch if spanning a cut)
  for (const r of room.rugs || []) {
    const startShift = shiftAt(r.x);
    const endShift = shiftAt(r.x + r.w);
    r.x += startShift;
    r.w += endShift - startShift;
  }

  for (const c of room.chasms || []) c.x += shiftAt(c.x);
  for (const p of room.flipPrisms || []) p.x += shiftAt(p.x);
  for (const b of room.barriers || []) b.x += shiftAt(b.x);
  for (const ch of room.chests || []) ch.x += shiftAt(ch.x);
  for (const sv of room.savePoints || []) sv.x += shiftAt(sv.x);
  for (const rl of room.relics || []) rl.x += shiftAt(rl.x);
  for (const npc of room.npcs || []) npc.x += shiftAt(npc.x);
  for (const pt of room.portals || []) pt.x += shiftAt(pt.x);
  for (const amb of room.ambushes || []) {
    amb.x += shiftAt(amb.x);
    if (amb.bossX !== undefined) amb.bossX += shiftAt(amb.bossX);
  }

  // Shift Side-View platforms, hazards, chests, relics & rebuild exact continuous floor landmasses!
  if (room.sideView) {
    const nonFloor = (room.sideView.platforms || []).filter((p) => p.kind !== 'floor');
    for (const p of nonFloor) p.x += shiftAt(p.x);
    for (const ch of room.sideView.chests || []) ch.x += shiftAt(ch.x);
    for (const rl of room.sideView.relics || []) rl.x += shiftAt(rl.x);
    room.sideView.platforms = [...buildFloorSegments(newWidth, room.chasms || []), ...nonFloor];
    room.sideView.hazards = buildChasmHazards(room.chasms || []);
  }

  // Update return portals in other rooms that target this room!
  for (const other of Object.values(TOPDOWN_ROOMS)) {
    for (const pt of other.portals || []) {
      if (pt.targetRoom === roomId && pt.targetSpawn && pt.targetSpawn.x > 300) {
        pt.targetSpawn.x += shiftAt(pt.targetSpawn.x);
      }
    }
  }

  // Insert the brand-new Puzzle Chambers (rug + puzzle + locked barrier + bonus supply chest)!
  room.puzzles = room.puzzles || [];
  let runningPad = 0;
  for (const cut of sortedCuts) {
    const chamberX = cut.atX + runningPad;
    const cx = chamberX + Math.round(cut.padW * 0.48);
    const cy = Math.round(room.height / 2);

    room.rugs.push({
      x: chamberX + 60,
      y: 120,
      w: cut.padW - 180,
      h: room.height - 240,
      color: '#172554',
      border: '#facc15',
      label: `🧩 ${cut.title}`,
    });

    const chapterNum = typeof room.chapter === 'number' ? room.chapter : 1;
    const pz = makePuzzleSpec(cut.kind, cut.id, cut.title, cx, cy, chapterNum);
    room.puzzles.push(pz);
    if (pz.obstacles && pz.obstacles.length) {
      room.walls.push(...pz.obstacles);
    }
    if (pz.lasers && pz.lasers.length) {
      room.lasers = room.lasers || [];
      room.lasers.push(...pz.lasers);
    }

    room.barriers.push({
      id: `bar_${cut.id}`,
      x: chamberX + cut.padW - 92,
      y: 48,
      w: 36,
      h: room.height - 96,
      requiredPuzzle: cut.id,
      hint: `🔒 [${cut.title}] 퍼즐을 풀어야 마력 문이 열린다! 표지판 [📜 수수께끼]를 확인하자!`,
    });

    if (cut.bonusItem) {
      room.chests.push({
        id: `chest_${cut.id}`,
        x: chamberX + 120,
        y: room.height - 150,
        reward: { type: 'item', itemId: cut.bonusItem, count: 1 },
        msg: `퍼즐 방 보급 상자 획득!`,
      });
    }

    runningPad += cut.padW;
  }
}

// Apply massive length expansion (+3,600 ~ +6,000px per chapter) & 22 Puzzle Chambers across Ch.1 ~ Ch.8!
expandRoomWithPuzzleChambers('ch1_home', [
  { atX: 980, padW: 1500, kind: 'sequence', id: 'puz_ch1_seq', title: 'Ch.1 거실 색깔 순서 퍼즐', bonusItem: 'bandage' },
  { atX: 2980, padW: 1550, kind: 'pushbox', id: 'puz_ch1_box', title: 'Ch.1 주방 마력 상자 밀기', bonusItem: 'onigiri' },
  { atX: 5150, padW: 1550, kind: 'allSwitch', id: 'puz_ch1_sw', title: 'Ch.1 서재 3-전원 차단기', bonusItem: 'cup_noodle' },
  { atX: 7350, padW: 1500, kind: 'toggleAll', id: 'puz_ch1_crys', title: 'Ch.1 베란다 크리스탈 반전' },
]);

expandRoomWithPuzzleChambers('ch1_laundry', [
  { atX: 1020, padW: 1550, kind: 'sequence', id: 'puz_ch1l_seq', title: '지하실 보일러 밸브 순서 퍼즐', bonusItem: 'cup_noodle' },
  { atX: 2080, padW: 1550, kind: 'toggleAll', id: 'puz_ch1l_crys', title: '세탁실 전력 크리스탈 반전' },
]);

expandRoomWithPuzzleChambers('ch2_park', [
  { atX: 2920, padW: 1600, kind: 'sequence', id: 'puz_ch2_seq', title: 'Ch.2 분수대 수문 순서 퍼즐', bonusItem: 'park_soda' },
  { atX: 5280, padW: 1600, kind: 'pushbox', id: 'puz_ch2_box', title: 'Ch.2 장미 정원 석상 밀기', bonusItem: 'onigiri' },
  { atX: 7680, padW: 1600, kind: 'toggleAll', id: 'puz_ch2_crys', title: 'Ch.2 시계탑 크리스탈 반전', bonusItem: 'energy_drink' },
]);

expandRoomWithPuzzleChambers('ch3_mountain', [
  { atX: 3120, padW: 1650, kind: 'sequence', id: 'puz_ch3_seq', title: 'Ch.3 수정 동굴 공명 순서 퍼즐', bonusItem: 'cup_noodle' },
  { atX: 5560, padW: 1650, kind: 'allSwitch', id: 'puz_ch3_sw', title: 'Ch.3 폭포 쉼터 3-전원 퍼즐', bonusItem: 'insulation_tape' },
  { atX: 8060, padW: 1650, kind: 'pushbox', id: 'puz_ch3_box', title: 'Ch.3 산 정상 피뢰침 상자 밀기', bonusItem: 'energy_drink' },
]);

expandRoomWithPuzzleChambers('ch4_hideout', [
  { atX: 3060, padW: 1650, kind: 'toggleAll', id: 'puz_ch4_crys', title: 'Ch.4 마력 도서관 크리스탈 퍼즐', bonusItem: 'onigiri' },
  { atX: 5460, padW: 1650, kind: 'sequence', id: 'puz_ch4_seq', title: 'Ch.4 거울 대전당 봉인 순서', bonusItem: 'cup_noodle' },
  { atX: 7860, padW: 1650, kind: 'pushbox', id: 'puz_ch4_box', title: 'Ch.4 시계 실험실 상자 밀기', bonusItem: 'energy_drink' },
]);

expandRoomWithPuzzleChambers('ch5_training', [
  { atX: 3140, padW: 1650, kind: 'allSwitch', id: 'puz_ch5_sw', title: 'Ch.5 무도장 3-기합 스위치', bonusItem: 'onigiri' },
  { atX: 5520, padW: 1650, kind: 'sequence', id: 'puz_ch5_seq', title: 'Ch.5 거울 도장 품새 순서 퍼즐', bonusItem: 'cup_noodle' },
  { atX: 7940, padW: 1650, kind: 'pushbox', id: 'puz_ch5_box', title: 'Ch.5 폭포 명상실 돌상자 밀기', bonusItem: 'energy_drink' },
]);

expandRoomWithPuzzleChambers('ch6_lab', [
  { atX: 3600, padW: 1700, kind: 'sequence', id: 'puz_ch6_seq', title: 'Ch.6 실험실 보안 코드 순서', bonusItem: 'energy_drink' },
  { atX: 6320, padW: 1700, kind: 'pushbox', id: 'puz_ch6_box', title: 'Ch.6 배양 탱크 상자 밀기', bonusItem: 'cup_noodle' },
]);

expandRoomWithPuzzleChambers('ch7_mirror', [
  { atX: 4000, padW: 1750, kind: 'toggleAll', id: 'puz_ch7_crys', title: 'Ch.7 거울 차원 반전 퍼즐', bonusItem: 'onigiri' },
  { atX: 6420, padW: 1750, kind: 'allSwitch', id: 'puz_ch7_sw', title: 'Ch.7 진실의 거울 3-봉인 해제', bonusItem: 'energy_drink' },
]);

expandRoomWithPuzzleChambers('ch8_finale', [
  { atX: 1020, padW: 1850, kind: 'allSwitch', id: 'puz_ch8_sw', title: 'Ch.8 최후의 심판 3-결계 해제', bonusItem: 'energy_drink' },
  { atX: 1320, padW: 1750, kind: 'toggleAll', id: 'puz_ch8_crys', title: 'Ch.8 운명의 문 크리스탈 반전', bonusItem: 'onigiri' },
]);

// =====================================================================
// TOP-DOWN ACTION GIMMICKS (BLUE/ORANGE LASERS + CONVEYOR FLOORS)
// & EXPANDED SIDE-VIEW PLATFORMER ELEMENTS (CRUMBLE, WIND, ORBS, SAWS, BOUNCE)
// =====================================================================
function decorateWorldWithActionGimmicks() {
  const TARGET_IDS = [
    'ch1_home',
    'ch1_laundry',
    'ch2_park',
    'ch3_mountain',
    'ch4_hideout',
    'ch5_training',
    'ch6_lab',
    'ch7_mirror',
    'ch8_finale',
  ];

  for (const roomId of TARGET_IDS) {
    const room = TOPDOWN_ROOMS[roomId];
    if (!room) continue;
    room.conveyors = room.conveyors || [];
    room.lasers = room.lasers || [];
    room.hookPoints = room.hookPoints || [];
    room.strikeObjects = room.strikeObjects || [];
    room.bowTargets = room.bowTargets || [];
    room.bridges = room.bridges || [];
    room.blinkZones = room.blinkZones || [];
    room.npcs = room.npcs || [];
    room.portals = room.portals || [];

    // Place a glowing Secret Shop Entrance Space along the upper wall of every main chapter!
    const shopDoorXMap = {
      ch1_home: 340,
      ch1_laundry: 420,
      ch2_park: 440,
      ch3_mountain: 440,
      ch4_hideout: 560,
      ch5_training: 480,
      ch6_lab: 480,
      ch7_mirror: 480,
      ch8_finale: 420,
    };
    const shopDoorX = shopDoorXMap[roomId];
    if (shopDoorX) {
      room.portals.push({
        id: `to_shop_${roomId}`,
        isShopEntrance: true,
        x: shopDoorX,
        y: 52,
        w: 96,
        h: 48,
        label: '🏪 신비한 상점 공간 [Enter]',
        targetRoom: 'shop_room',
        targetSpawn: { x: 540, y: 515 },
      });
    }

    // 1. Handcrafted Showcase right outside Ch.1 Bedroom + Wide Edge-to-Edge Conveyor + Ryuna Blink Secret 500G Vault!
    if (roomId === 'ch1_home') {
      room.conveyors.push({
        id: 'cv_ch1_intro',
        x: 610,
        y: 52,
        w: 240,
        h: room.height - 104,
        dx: 1,
        dy: 0,
        speed: 115,
      });
      // Ryuna Blink-Only Secret Walled Vault (+500G reward once Ryuna is recruited!)
      room.walls.push(
        { x: 1580, y: 98, w: 185, h: 16, kind: 'wall', label: '✨ 순간이동 비밀 금고' },
        { x: 1580, y: 218, w: 185, h: 16, kind: 'wall' },
        { x: 1580, y: 98, w: 16, h: 136, kind: 'wall' },
        { x: 1749, y: 98, w: 16, h: 136, kind: 'wall' }
      );
      room.blinkZones.push({ id: 'bz_ch1_vault', x: 1515, y: 74, w: 310, h: 210 });
      room.chests.push({
        id: 'chest_companion_500_ch1',
        x: 1656,
        y: 148,
        gold: 500,
        msg: '💰 류나의 순간이동으로 못 갔던 비밀 금고 돌파!! 보너스 +500G 획득!!',
      });
      room.lasers.push(
        {
          id: 'lz_ch1_intro_blue',
          kind: 'blue',
          x: 970,
          y: 190,
          w: 18,
          h: 370,
          moveAxis: 'x',
          moveRange: 75,
          moveSpeed: 1.35,
        },
        {
          id: 'lz_ch1_intro_orange',
          kind: 'orange',
          x: 1155,
          y: 190,
          w: 18,
          h: 370,
        }
      );
      // Showcase Hero's Strike Launch Object & Grapple Hook right in early Ch.1!
      room.strikeObjects.push({
        id: 'so_ch1_intro',
        x: 565,
        y: 260,
        launchDx: 1,
        launchDy: 0,
        speed: 640,
        duration: 0.45,
      });
      room.hookPoints.push({
        id: 'hk_ch1_intro',
        x: 1265,
        y: 260,
      });
      // Ch.1 Mid-Chapter Portal -> Ryuna's Separate Companion Recruitment Map (ryuna_sanctuary)!
      room.portals.push({
        id: 'to_ryuna_sanctuary',
        isSideMapEntrance: true,
        x: 2420,
        y: 52,
        w: 110,
        h: 48,
        label: '🌙 별빛 다락방 (동료의 기운!) [Enter]',
        targetRoom: 'ryuna_sanctuary',
        targetSpawn: { x: 150, y: 370 },
      });
    }

    if (roomId === 'ch2_park') {
      // Ch.2 Mid-Chapter Portal -> Kai's Separate Companion Recruitment Map (kai_mirror_grove)!
      room.portals.push({
        id: 'to_kai_mirror_grove',
        isSideMapEntrance: true,
        x: 1820,
        y: 52,
        w: 110,
        h: 48,
        label: '💎 거울 호수 쉼터 (동료의 기운!) [Enter]',
        targetRoom: 'kai_mirror_grove',
        targetSpawn: { x: 150, y: 370 },
      });
    }

    // Place Top-Down Bow Targets (🎯) + Light Bridges (✨ 빛의 다리) + Grapple Hooks (🪝) across chasms!
    (room.chasms || []).forEach((chasm, cIdx) => {
      const targetId = `tgt_${roomId}_${cIdx}`;
      room.bowTargets.push({
        id: targetId,
        x: chasm.x + chasm.w + 42,
        y: 220,
        msg: `[${chasm.shortName || `구간 ${cIdx + 1}`}] 과녁 명중!! 틈새 위로 [✨ 빛의 다리]가 열렸다!!`,
      });
      room.bridges.push({
        id: `br_${roomId}_${cIdx}`,
        requiredTarget: targetId,
        x: chasm.x - 10,
        y: 175,
        w: chasm.w + 20,
        h: 96,
      });
      // Companion-Gated Secret +500G Bonus Chest right past the first Kai Bow-Bridge in each chapter!
      if (cIdx === 0 && roomId !== 'ch1_home') {
        room.chests = room.chests || [];
        room.chests.push({
          id: `chest_companion_500_${roomId}`,
          x: chasm.x + chasm.w + 38,
          y: 142,
          gold: 500,
          msg: '💰 동료 능력으로 못 갔던 비밀 구역 돌파!! 보너스 +500G 획득!!',
        });
      }
      // Top-Down Strike Object before every odd chasm & Grapple Hook across chasms!
      if (cIdx % 2 === 1) {
        room.strikeObjects.push({
          id: `so_${roomId}_chasm_${cIdx}`,
          x: chasm.x - 110,
          y: 560,
          launchDx: 1,
          launchDy: 0,
          speed: 780,
          duration: Math.min(1.05, (chasm.w + 180) / 780),
        });
      }
      room.hookPoints.push(
        { id: `hk_${roomId}_${cIdx}_mid`, x: Math.round(chasm.x + chasm.w * 0.48), y: 580 },
        { id: `hk_${roomId}_${cIdx}_far`, x: chasm.x + chasm.w + 48, y: 580 }
      );
    });

    // 2. Scan guaranteed collision-free open corridors across the entire room!
    const blocked = [];
    for (const c of room.chasms || []) blocked.push({ x1: c.x - 100, x2: c.x + c.w + 100 });
    for (const b of room.barriers || []) blocked.push({ x1: b.x - 65, x2: b.x + b.w + 65 });
    for (const w of room.walls || []) {
      if (w.w < room.width - 120 && w.x > 60 && w.x < room.width - 120) {
        blocked.push({ x1: w.x - 28, x2: w.x + w.w + 28 });
      }
    }
    for (const p of room.puzzles || []) {
      if (p.sign) blocked.push({ x1: p.sign.x - 90, x2: p.sign.x + 780 });
    }
    for (const a of room.ambushes || []) {
      if (a.isBoss) blocked.push({ x1: a.x - 130, x2: (a.bossX || a.x) + 190 });
    }
    for (const sv of room.savePoints || []) blocked.push({ x1: sv.x - 75, x2: sv.x + 75 });
    for (const ch of room.chests || []) blocked.push({ x1: ch.x - 45, x2: ch.x + 75 });
    for (const rl of room.relics || []) blocked.push({ x1: rl.x - 60, x2: rl.x + 60 });

    blocked.sort((a, b) => a.x1 - b.x1);
    const merged = [];
    for (const iv of blocked) {
      if (!merged.length || iv.x1 > merged[merged.length - 1].x2) merged.push({ x1: iv.x1, x2: iv.x2 });
      else merged[merged.length - 1].x2 = Math.max(merged[merged.length - 1].x2, iv.x2);
    }

    const freeCorridors = [];
    let cursor = roomId === 'ch1_home' ? 1320 : 280;
    for (const m of merged) {
      if (m.x1 - cursor >= 250) freeCorridors.push([Math.round(cursor), Math.round(m.x1)]);
      cursor = Math.max(cursor, m.x2);
    }
    if (room.width - 240 - cursor >= 250) {
      freeCorridors.push([Math.round(cursor), Math.round(room.width - 240)]);
    }

    const chapterNum = typeof room.chapter === 'number' ? room.chapter : 1;
    const baseSpeed = 115 + Math.min(70, chapterNum * 9);
    const laserTopY = 82;
    const laserH = room.height - 164;
    const midY = Math.round(room.height / 2);

    freeCorridors.forEach(([x1, x2], idx) => {
      const span = x2 - x1;
      const midX = Math.round((x1 + x2) / 2);
      const pattern = (idx + chapterNum) % 4;

      if (pattern === 0) {
        // Sweeping Blue Laser (stop to pass!) + Wide Full-Corridor Forward Conveyor (no sideways bypass!)
        const convW = Math.min(220, Math.max(130, Math.floor(span * 0.44)));
        room.conveyors.push({
          id: `cv_${roomId}_${idx}`,
          x: x1 + 16,
          y: 52,
          w: convW,
          h: room.height - 104,
          dx: 1,
          dy: 0,
          speed: baseSpeed,
        });
        room.lasers.push({
          id: `lz_${roomId}_${idx}_b`,
          kind: 'blue',
          x: x2 - 80,
          y: laserTopY,
          w: 18,
          h: laserH,
          moveAxis: 'x',
          moveRange: Math.min(60, Math.floor((span - convW) * 0.35)),
          moveSpeed: 1.3 + chapterNum * 0.08,
        });
      } else if (pattern === 1) {
        // Orange Laser Gate (keep moving!) + Wide Full-Corridor Backward Push Conveyor (no sideways bypass!)
        room.conveyors.push({
          id: `cv_${roomId}_${idx}`,
          x: x1 + 24,
          y: 52,
          w: Math.min(250, span - 48),
          h: room.height - 104,
          dx: -1,
          dy: 0,
          speed: Math.min(135, 85 + chapterNum * 6),
        });
        room.lasers.push({
          id: `lz_${roomId}_${idx}_o`,
          kind: 'orange',
          x: midX - 9,
          y: laserTopY,
          w: 18,
          h: laserH,
        });
      } else if (pattern === 2) {
        // Alternating Blue + Orange Twin Laser Gauntlet!
        const leftX = x1 + Math.round(span * 0.3);
        const rightX = x1 + Math.round(span * 0.72);
        room.lasers.push(
          {
            id: `lz_${roomId}_${idx}_b2`,
            kind: 'blue',
            x: leftX,
            y: laserTopY,
            w: 18,
            h: laserH,
            moveAxis: 'x',
            moveRange: Math.min(48, Math.floor(span * 0.14)),
            moveSpeed: 1.45 + chapterNum * 0.08,
          },
          {
            id: `lz_${roomId}_${idx}_o2`,
            kind: 'orange',
            x: rightX,
            y: laserTopY,
            w: 18,
            h: laserH,
          }
        );
      } else {
        // Wide Full-Corridor Vertical Conveyor Belt (no sideways bypass!) + Sweeping Orange Laser!
        const dirY = idx % 2 === 0 ? 1 : -1;
        room.conveyors.push({
          id: `cv_${roomId}_${idx}_v`,
          x: x1 + 28,
          y: 52,
          w: Math.min(240, span - 56),
          h: room.height - 104,
          dx: 0,
          dy: dirY,
          speed: 105 + chapterNum * 6,
        });
        room.lasers.push({
          id: `lz_${roomId}_${idx}_os`,
          kind: 'orange',
          x: midX - 9,
          y: laserTopY,
          w: 18,
          h: laserH,
          moveAxis: 'x',
          moveRange: Math.min(55, Math.floor(span * 0.18)),
          moveSpeed: 1.2 + chapterNum * 0.07,
        });
      }
    });

    // 3. Expand Side-View Jump-Maps with Crumbling Platforms, Updraft Wind Zones,
    //    Mid-Air Jump/Dash Crystals, Oscillating Sawblades, and Extra Spring Bounce Pads!
    if (room.sideView && (room.chasms || []).length > 0) {
      const sv = room.sideView;
      sv.windZones = sv.windZones || [];
      sv.jumpOrbs = sv.jumpOrbs || [];
      sv.movingHazards = sv.movingHazards || [];
      sv.hookPoints = sv.hookPoints || [];
      sv.strikeObjects = sv.strikeObjects || [];

      room.chasms.forEach((chasm, cIdx) => {
        const cx1 = chasm.x;
        const cx2 = chasm.x + chasm.w;
        const cMid = Math.round(cx1 + chasm.w / 2);

        // Side-View Grapple Hook Anchor overhead + Strike Launch Object on approach ledge!
        sv.hookPoints.push({
          id: `sv_hk_${roomId}_${cIdx}`,
          x: cMid,
          y: 225,
        });
        sv.strikeObjects.push({
          id: `sv_so_${roomId}_${cIdx}`,
          x: cx1 - 125,
          y: 492,
          dir: 1,
        });

        // Convert 1 static crossing platform inside this chasm into a Crumbling Platform (⏳)!
        const chasmStaticPlats = sv.platforms.filter(
          (p) => p.kind === 'platform' && p.x >= cx1 - 10 && p.x + p.w <= cx2 + 20
        );
        if (chasmStaticPlats.length >= 2) {
          const targetPlat = chasmStaticPlats[Math.min(1, chasmStaticPlats.length - 1)];
          targetPlat.kind = 'crumble';
        }

        // Add an Updraft Wind Zone (💨 상승기류) lifting the player across the chasm!
        sv.windZones.push({
          id: `wz_${roomId}_${cIdx}`,
          x: cx1 + Math.round(chasm.w * (cIdx % 2 === 0 ? 0.24 : 0.62)),
          y: 195,
          w: 84,
          h: 350,
          lift: 2350,
        });

        // Add 1~2 Mid-Air Jump/Dash Reset Crystals (💎) floating over the chasm!
        sv.jumpOrbs.push({
          id: `orb_${roomId}_${cIdx}_a`,
          x: cMid,
          y: 295,
        });
        if (chasm.w >= 620) {
          sv.jumpOrbs.push({
            id: `orb_${roomId}_${cIdx}_b`,
            x: cx1 + Math.round(chasm.w * 0.78),
            y: 335,
          });
        }

        // Add an Oscillating Spinning Sawblade (⚙️) patrolling above/across the chasm!
        sv.movingHazards.push({
          id: `saw_${roomId}_${cIdx}`,
          x: cx1 + Math.round(chasm.w * (cIdx % 2 === 0 ? 0.54 : 0.42)),
          y: cIdx === 0 && roomId === 'ch1_home' ? 248 : 300,
          r: 16,
          moveAxis: cIdx % 2 === 0 ? 'y' : 'x',
          moveRange: cIdx === 0 && roomId === 'ch1_home' ? 42 : 68,
          moveSpeed: 1.65 + Math.min(0.85, chapterNum * 0.1),
        });

        // Add a Spring Bounce Pad inside the chasm (above the bottom spikes) for thrilling high-arc leaps!
        if (cIdx % 2 === 0) {
          sv.platforms.push({
            x: cx1 + Math.round(chasm.w * 0.44),
            y: 478,
            w: 56,
            h: 20,
            kind: 'bounce',
          });
        }
      });
    }
  }
}

decorateWorldWithActionGimmicks();

// =====================================================================
// CHAPTER TOWN / ADVENTURE NPCS (6 ~ 9 LIVELY NPCS PER CHAPTER, Ch.1 ~ Ch.8!)
// =====================================================================
function populateChapterNpcs() {
  const CHAPTER_NPCS = {
    ch1_home: [
      { id: 'npc_ch1_cat1', sprite: 'npc_cat', name: '치즈 고양이 야옹이', text: '야옹~! 방 위쪽 황금 문으로 들어가면 [신비한 차원 상점]이 나온다냥! 골드 모아서 방어구 사 입어라냥!' },
      { id: 'npc_ch1_nb1', sprite: 'npc_neighbor', name: '옆집 아저씨', text: '어이구, 보라색 망토 괴한이 번쩍 지나가던데! 파란 레이저는 딱 멈춰 서면 안 맞고, 주황 레이저는 움직여야 통과된다네!' },
      { id: 'npc_ch1_kid1', sprite: 'npc_kid', name: '길 잃은 동네 아이', text: '형아! Shift나 R 키를 누르고 뛰면 엄청 빨리 달릴 수 있대! 난 무서워서 여기서 기다릴래...' },
      { id: 'npc_ch1_bot1', sprite: 'npc_robot', name: '졸린 배달 로봇', text: '삐빅— 거실 바닥이 찢어져 배송 불가! 보라빛 프리즘 앞에서 [Enter]를 누르면 옆면 점프맵으로 건널 수 있습니다!' },
      { id: 'npc_ch1_sp1', sprite: 'npc_spirit', name: '부엌 요정 촛불', text: '후훗, 퍼즐 방 표지판의 수수께끼를 꼼꼼히 추리하면 암호가 풀린단다! 틀려도 다시 도전할 수 있어.' },
      { id: 'npc_ch1_cat2', sprite: 'npc_cat', name: '베란다 길고양이', text: '냐옹... 아까 보라빛 지팡이를 든 신비한 소녀 마도사가 지나갔어. 말 걸어보면 같이 가줄지도 몰라냥!' },
    ],
    ch1_laundry: [
      { id: 'npc_ch1l_bot', sprite: 'npc_robot', name: '지하실 관리 로봇', text: '경고! 세탁실 안쪽 거대 드럼세탁기가 1400RPM으로 폭주 중! 상점에서 방어구를 사 입고 가면 훨씬 든든합니다!' },
      { id: 'npc_ch1l_sp', sprite: 'npc_spirit', name: '겁먹은 양말 요정', text: '으아앙~ 내 짝꿍 양말이 세탁기 안에 갇혔어! 제발 마력을 진정시켜서 구해줘!' },
    ],
    ch2_park: [
      { id: 'npc_ch2_nb1', sprite: 'npc_neighbor', name: '강아지 산책 이웃', text: '밤 공원에 웬 보라색 안개가 꼈지? 연못 너머에 과녁이 보이는데... 활 쏘는 친구가 있으면 빛의 다리를 열 수 있을 것 같아!' },
      { id: 'npc_ch2_kid1', sprite: 'npc_kid', name: '야간 순찰 꼬마', text: '우와!! 형아랑 똑같이 생긴 초록 반다나 형이 공원 안쪽에 서 있었어! 거울 보고 있는 줄 알았다니까?' },
      { id: 'npc_ch2_cat1', sprite: 'npc_cat', name: '공원 고양이 대장', text: '냥! 갈고리 앵커(🪝) 근처에서 리키로 F키를 누르면 그래플링 훅으로 휙 스윙할 수 있다냥!' },
      { id: 'npc_ch2_sp1', sprite: 'npc_spirit', name: '분수대 물의 정령', text: '밤 공원의 자판기가 마력에 물들어 캔을 쏘아대고 있어... 4방향 방어 타이밍에 집중해 보렴.' },
      { id: 'npc_ch2_nb2', sprite: 'npc_neighbor', name: '벤치 지킴이 아저씨', text: '허허, 동료가 모이면 전투에서 한 명은 공격, 한 명은 스킬, 한 명은 회복처럼 각자 행동을 따로 정할 수 있지!' },
      { id: 'npc_ch2_bot1', sprite: 'npc_robot', name: '고장 난 공원 드론', text: '삐빅— 시계탑 꼭대기 기사가 시간을 멈추는 기술을 사용합니다. 붉은 궤도 점선을 보고 회피하세요!' },
      { id: 'npc_ch2_kid2', sprite: 'npc_kid', name: '별 구경하는 꼬마', text: '신비한 상점의 모자 쓴 상인 아저씨한테 말 걸어봤어? 류나 누나랑 카이 형에 대해 엄청 잘 알던데!' },
    ],
    ch3_mountain: [
      { id: 'npc_ch3_hk1', sprite: 'npc_hiker', name: '등산 동호회 대장', text: '야호!! 이 산 절벽엔 탄성 오브제(🔨)가 군데군데 있어! 리키로 F키 쳐서 날아가면 시원하게 건널 수 있지!' },
      { id: 'npc_ch3_cat1', sprite: 'npc_cat', name: '길 잃은 산고양이', text: '야옹~ 산 정상 송전탑이 번개를 뿜고 있어! 상점에서 [절연 테이프]나 튼튼한 방어구를 챙겨가라냥!' },
      { id: 'npc_ch3_sp1', sprite: 'npc_spirit', name: '수정 동굴 정령', text: '동굴 속 크리스탈 반전 퍼즐은 선으로 이어진 이웃 빛이 함께 뒤집혀. 막히면 초기화 발판을 밟아보렴.' },
      { id: 'npc_ch3_nb1', sprite: 'npc_neighbor', name: '캠핑 나온 이웃', text: '텐트 치고 라면 끓이려는데 내 텐트가 갑자기 일어나서 걸어가 버렸어!! 저 괴한 녀석 때문인가 봐!' },
      { id: 'npc_ch3_bot1', sprite: 'npc_robot', name: '산악 구조 로봇', text: '삐빅— 정상까지 기온 급하강! 옆면 점프맵의 상승기류(💨)와 공중 크리스탈(💎)을 적극 활용하십시오!' },
      { id: 'npc_ch3_hk2', sprite: 'npc_hiker', name: '약초 캐는 산악인', text: '어라, 자네 눈빛이 1챕터 때보다 묘하게 깊어졌구먼... 힘을 쓸수록 어딘가 달라지는 느낌이지 않나?' },
      { id: 'npc_ch3_sp2', sprite: 'npc_spirit', name: '폭포수 요정', text: '폭포 너머 괴한의 아지트가 보여... 하지만 네 곁엔 든든한 동료들이 있으니 분명 해낼 거야!' },
      { id: 'npc_ch3_kid1', sprite: 'npc_kid', name: '꼬마 등산객', text: '정상 보스는 초록색 접지 안전 구역 안으로 들어가면 번개를 피할 수 있대! 화이팅!!' },
    ],
    ch4_hideout: [
      { id: 'npc_ch4_sp1', sprite: 'npc_spirit', name: '도망친 마력 정령', text: '조심해! 이 아지트 안에는 움직이는 바닥과 파란·주황 레이저가 겹쳐 있는 구간이 많아!' },
      { id: 'npc_ch4_bot1', sprite: 'npc_robot', name: '탈출 시도 로봇', text: '삐빅— 아지트 도서관의 2상자 교차 미로 퍼즐은 중앙 통로가 하나뿐입니다! 상자 순서를 먼저 계산하세요!' },
      { id: 'npc_ch4_nb1', sprite: 'npc_neighbor', name: '몰래 숨은 이웃', text: '괴한이 자네 어머니를 저 안쪽 알현실에 가둬둔 걸 봤네... 꼭 구해내게나!' },
      { id: 'npc_ch4_cat1', sprite: 'npc_cat', name: '아지트 길냥이', text: '냐옹... 여긴 보라색 마력이 너무 짙어서 털이 쭈뼛 서네냥. 류나가 옆에 있으면 마음이 좀 놓여냥!' },
      { id: 'npc_ch4_hk1', sprite: 'npc_hiker', name: '길 잃은 등산객', text: '산 정상에서 쫓아오다 여기까지 와버렸네! 여기 중간보스 거울 기사는 4방향 방어 타이밍이 핵심이야!' },
      { id: 'npc_ch4_sp2', sprite: 'npc_spirit', name: '속삭이는 빛 조각', text: '전투에서 류나가 포털을 열고 주인공이 때리는 [차원 워프 스매시] 시너지 콤보... 괴한도 깜짝 놀랄걸?' },
      { id: 'npc_ch4_kid1', sprite: 'npc_kid', name: '겁먹은 탐험 꼬마', text: '저 안쪽 문 너머가 괴한이 있는 곳이래... 상점에서 장비 단단히 맞추고 들어가!!' },
    ],
    ch5_training: [
      { id: 'npc_ch5_bot1', sprite: 'npc_robot', name: '도장 안내 로봇', text: '환영합니다! 이곳은 한계 돌파 수련장! 최강의 무기 [각성한 황금 돌돌이]와 8번째 유물이 잠들어 있습니다!' },
      { id: 'npc_ch5_hk1', sprite: 'npc_hiker', name: '수련 중인 산악인', text: '으라차차!! 펀칭백 사범님은 4방향 방어 리듬을 타야 해! 황금 글러브를 막으면 체력도 찬다네!' },
      { id: 'npc_ch5_cat1', sprite: 'npc_cat', name: '도장 마스코트 냥이', text: '야옹! 여기서 수련하면 엄청 강해지지만... 왠지 밤마다 이상한 실험실 소문이 들린다냥...' },
      { id: 'npc_ch5_sp1', sprite: 'npc_spirit', name: '폭포 명상 정령', text: '조용히 귀를 기울여 봐... 강해질수록 네 안의 보라빛 기운도 함께 커지고 있어.' },
      { id: 'npc_ch5_kid1', sprite: 'npc_kid', name: '열혈 꼬마 제자', text: '와! 형아 콤보 엄청 멋지다! 나도 커서 돌돌이랑 활 쓰는 영웅이 될래!!' },
      { id: 'npc_ch5_nb1', sprite: 'npc_neighbor', name: '수련장 구경꾼 이웃', text: '수련장 상점 입구에서 [전설의 수호 갑옷]이나 [유성 초합금 해머]를 맞춰두면 앞으로 큰 도움이 될 걸세!' },
      { id: 'npc_ch5_sp2', sprite: 'npc_spirit', name: '오래된 검의 정령', text: '수련장 끝의 거울 방에서는 너 자신의 그림자와 마주하게 될 거야. 두려워하지 마.' },
      { id: 'npc_ch5_bot2', sprite: 'npc_robot', name: '정비 중인 보조 로봇', text: '삐빅— 수련장 출구 너머에서 미확인 납치 신호 감지... 각별히 주의하십시오!' },
    ],
    ch6_lab: [
      { id: 'npc_ch6_bot1', sprite: 'npc_robot', name: '탈출한 실험실 로봇', text: '경고! 실험체 괴물화 수치가 임계점에 도달했습니다! 지금 당장 이 실험실을 탈출해야 합니다!' },
      { id: 'npc_ch6_sp1', sprite: 'npc_spirit', name: '갇혀 있던 빛 정령', text: '여긴 괴한이 몰래 만든 비밀 마력 실험실이야... 네가 끌려와 강제로 실험을 당했어!' },
      { id: 'npc_ch6_nb1', sprite: 'npc_neighbor', name: '창백한 연구원 이웃', text: '미안하네... 괴한에게 협박받아 기계를 돌렸네. 저 앞 보안 코드와 배양 탱크 퍼즐을 풀어야 나갈 수 있어...' },
      { id: 'npc_ch6_cat1', sprite: 'npc_cat', name: '실험실 고양이', text: '냐옹... 뿔이 커지고 눈빛이 변해도 넌 여전히 착한 주인님이야냥! 절대 포기하지 마냥!' },
      { id: 'npc_ch6_bot2', sprite: 'npc_robot', name: '오작동 경비 드론', text: '삐빅— 전방에 수석 박사 드론과 거대 마력 주입기 코어가 대기 중입니다. 류나의 [치유의 빛]으로 체력을 유지하세요!' },
      { id: 'npc_ch6_sp2', sprite: 'npc_spirit', name: '떨고 있는 어린 정령', text: '실험실 끝의 거대한 거울 벽에 금이 가고 있어... 그 너머엔 또 다른 세계가 펼쳐져 있대.' },
      { id: 'npc_ch6_hk1', sprite: 'npc_hiker', name: '구조대 산악인', text: '겨우 실험실까지 찾아왔다네! 조금만 더 힘내게, 탈출구가 코앞이야!' },
    ],
    ch7_mirror: [
      { id: 'npc_ch7_sp1', sprite: 'npc_spirit', name: '거울 속 떠도는 정령', text: '여긴 모든 진실이 비치는 [거울 세계]... 여기선 네가 괴물로 변한 진짜 모습이 눈앞에 나타날 거야.' },
      { id: 'npc_ch7_bot1', sprite: 'npc_robot', name: '부서진 거울 로봇', text: '삐빅— 거울 세계의 6-크리스탈 2D 반전 퍼즐은 상하좌우가 모두 연동됩니다! 신중히 계산하세요!' },
      { id: 'npc_ch7_cat1', sprite: 'npc_cat', name: '거울 고양이', text: '야옹... 거울에 비친 괴물화된 너를 쓰러뜨리면 몸이 아프고 약해지겠지만... 그래야 다시 인간으로 돌아올 수 있대냥.' },
      { id: 'npc_ch7_nb1', sprite: 'npc_neighbor', name: '기억 속 이웃', text: '거울 속에서 들리는 목소리에 흔들리지 말게. 네가 지금까지 걸어온 길은 전부 진짜라네.' },
      { id: 'npc_ch7_sp2', sprite: 'npc_spirit', name: '거울 세계의 어린 빛', text: '어라, 네 옆에 있는 초록 반다나 활잡이... 이 거울 세계의 빛을 닮았어! 드디어 고향에 돌아왔구나!' },
      { id: 'npc_ch7_kid1', sprite: 'npc_kid', name: '메아리 꼬마', text: '거울 보스한테는 자비가 안 통한대... 그래도 네 따뜻한 마음은 깨지지 않으니까 걱정 마!' },
      { id: 'npc_ch7_sp3', sprite: 'npc_spirit', name: '거울 문지기 정령', text: '저 끝 [최후의 문] 너머가 마지막 8챕터야. 약해진 몸이라도 동료들과 함께라면 반드시 이겨낼 수 있어!' },
    ],
    ch8_finale: [
      { id: 'npc_ch8_cat1', sprite: 'npc_cat', name: '응원 온 치즈 냥이', text: '야옹!! 여기까지 진짜 왔구나냥!! 마지막 결전 전에 위쪽 비밀 상점에서 물약 꽉꽉 채워가라냥!' },
      { id: 'npc_ch8_nb1', sprite: 'npc_neighbor', name: '응원 온 동네 이웃', text: '집에서부터 공원, 산, 실험실, 거울 세계까지... 정말 대단하네! 꼭 어머니와 함께 돌아오게나!' },
      { id: 'npc_ch8_kid1', sprite: 'npc_kid', name: '응원 온 꼬마', text: '형아! 류나 누나! 카이 형! 셋이서 힘 합치면 그 누구도 못 이길 거야!! 화이팅!!' },
      { id: 'npc_ch8_hk1', sprite: 'npc_hiker', name: '응원 온 등산 대장', text: '야호!! 약해졌어도 꺾이지 않는 마음이 진짜 최강의 무기지! 끝까지 버텨라!!' },
      { id: 'npc_ch8_sp1', sprite: 'npc_spirit', name: '응원 온 빛 정령', text: '이 문 너머에서 네 선택에 따른 운명의 마지막 상대가 기다리고 있어...' },
      { id: 'npc_ch8_bot1', sprite: 'npc_robot', name: '최종 보급 로봇', text: '삐빅— 최종 결전 전 마지막 세이브 별과 보급 상자가 앞에 있습니다! 행운을 빕니다!' },
    ],
  };

  function ov(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  for (const [roomId, list] of Object.entries(CHAPTER_NPCS)) {
    const room = TOPDOWN_ROOMS[roomId];
    if (!room) continue;
    room.npcs = room.npcs || [];

    const minX = roomId === 'ch1_home' ? 230 : 210;
    const maxX = room.width - 280;
    const span = Math.max(400, maxX - minX);

    list.forEach((spec, idx) => {
      const targetX = Math.round(minX + ((idx + 0.35) / list.length) * span);
      const yCandidates = idx % 2 === 0 ? [155, 640, 220, 560, 380] : [640, 155, 560, 220, 380];
      let placed = null;

      // Search cleanly around targetX for a 100% collision-free spot!
      for (let rad = 0; rad <= 900 && !placed; rad += 45) {
        for (const sign of rad === 0 ? [1] : [1, -1]) {
          const cx = Math.max(100, Math.min(room.width - 140, targetX + sign * rad));
          for (const cy of yCandidates) {
            if (cy < 110 || cy > room.height - 110) continue;
            const box = { x: cx - 34, y: cy - 34, w: 68, h: 68 };
            const hitWall = [...(room.walls || []), ...(room.chasms || []), ...(room.barriers || []), ...(room.conveyors || [])].some((ob) =>
              ov(box.x, box.y, box.w, box.h, ob.x, ob.y, ob.w, ob.h)
            );
            if (hitWall) continue;
            const hitLaser = (room.lasers || []).some((lz) => {
              const lx1 = lz.moveAxis === 'x' ? lz.x - (lz.moveRange || 0) : lz.x;
              const lx2 = lz.moveAxis === 'x' ? lz.x + lz.w + (lz.moveRange || 0) : lz.x + lz.w;
              return ov(box.x, box.y, box.w, box.h, lx1 - 12, lz.y - 12, lx2 - lx1 + 24, lz.h + 24);
            });
            if (hitLaser) continue;
            const nearOther = [
              ...(room.npcs || []),
              ...(room.chests || []),
              ...(room.savePoints || []),
              ...(room.relics || []),
              ...(room.flipPrisms || []),
              ...(room.strikeObjects || []),
              ...(room.hookPoints || []),
              ...(room.bowTargets || []),
            ].some((o) => Math.hypot(cx - o.x, cy - o.y) < 90);
            if (nearOther) continue;
            const nearPortal = (room.portals || []).some((pt) =>
              ov(box.x, box.y, box.w, box.h, pt.x - 24, pt.y - 24, pt.w + 48, pt.h + 48)
            );
            if (nearPortal) continue;
            const nearBoss = (room.ambushes || []).some(
              (a) => a.isBoss && Math.hypot(cx - (a.bossX || a.x), cy - (a.bossY || a.y)) < 260
            );
            if (nearBoss) continue;
            const nearPuzzle = (room.puzzles || []).some((pz) => {
              if (pz.sign && Math.hypot(cx - pz.sign.x, cy - pz.sign.y) < 85) return true;
              if (pz.resetPad && Math.hypot(cx - pz.resetPad.x, cy - pz.resetPad.y) < 85) return true;
              if ((pz.switches || []).some((sw) => Math.hypot(cx - sw.x, cy - sw.y) < 95)) return true;
              if ((pz.boxes || []).some((b) => Math.hypot(cx - b.x, cy - b.y) < 95)) return true;
              if ((pz.pads || []).some((p) => Math.hypot(cx - p.x, cy - p.y) < 95)) return true;
              return false;
            });
            if (nearPuzzle) continue;
            placed = { x: cx, y: cy };
            break;
          }
          if (placed) break;
        }
      }

      if (placed) {
        room.npcs.push({
          id: spec.id,
          x: placed.x,
          y: placed.y,
          sprite: spec.sprite,
          name: spec.name,
          portrait: spec.sprite,
          expr: 'happy',
          text: spec.text,
        });
      }
    });
  }
}

// =====================================================================
// 챕터별 히든 보스 8명 배치 (Ch.1 ~ Ch.8 · 깊은 비밀 조건 달성 시 봉인 해제!)
// =====================================================================
export const HIDDEN_BOSS_LIST = [
  {
    chapter: 1,
    roomId: 'ch1_home',
    id: 'hb_npc_ch1',
    enemyId: 'hb_ch1_roomba',
    sprite: 'vacuum',
    name: '👑 [Ch.1 히든] 황금 로봇청소기 Mk-0',
    preferRatio: 0.82,
    clueIcon: '✨',
    clueLabel: '숨겨진 황금 먼지봉인',
    clueColor: '#fde047',
    conditionHint: 'Ch.1 집 깊은 구석 3곳의 [✨ 황금 먼지봉인]을 모두 찾아 청소하라!',
    clueRatios: [0.34, 0.58, 0.78],
  },
  {
    chapter: 2,
    roomId: 'ch2_park',
    id: 'hb_npc_ch2',
    enemyId: 'hb_ch2_jester',
    sprite: 'clockknight',
    name: '🃏 [Ch.2 히든] 회전목마 광대 조커',
    preferRatio: 0.84,
    clueIcon: '🃏',
    clueLabel: '숨겨진 조커 카드',
    clueColor: '#f43f5e',
    conditionHint: 'Ch.2 공원 깊은 구석 3곳의 [🃏 조커 카드]를 모두 찾아 수집하라!',
    clueRatios: [0.35, 0.6, 0.8],
  },
  {
    chapter: 3,
    roomId: 'ch3_mountain',
    id: 'hb_npc_ch3',
    enemyId: 'hb_ch3_yeti',
    sprite: 'pylon',
    name: '❄️ [Ch.3 히든] 만년설 번개 설인',
    preferRatio: 0.82,
    clueIcon: '❄️',
    clueLabel: '고대 서리 비석',
    clueColor: '#38bdf8',
    conditionHint: 'Ch.3 산 깊은 곳 3곳의 [❄️ 고대 서리 비석]을 모두 공명시켜라!',
    clueRatios: [0.32, 0.57, 0.77],
  },
  {
    chapter: 4,
    roomId: 'ch4_hideout',
    id: 'hb_npc_ch4',
    enemyId: 'hb_ch4_puppet',
    sprite: 'mirror',
    name: '🎭 [Ch.4 히든] 마법사의 버려진 인형 NEO',
    preferRatio: 0.84,
    clueIcon: '🧵',
    clueLabel: '끊어진 꼭두각시 실',
    clueColor: '#c084fc',
    conditionHint: 'Ch.4 아지트 깊은 구석 3곳의 [🧵 꼭두각시 실 매듭]을 모두 끊어라!',
    clueRatios: [0.34, 0.59, 0.79],
  },
  {
    chapter: 5,
    roomId: 'ch5_training',
    id: 'hb_npc_ch5',
    enemyId: 'hb_ch5_grandmaster',
    sprite: 'punchbag',
    name: '🥋 [Ch.5 히든] 전설의 그림자 무도사범',
    preferRatio: 0.82,
    clueIcon: '🥋',
    clueLabel: '숨겨진 그림자 수련비',
    clueColor: '#fb923c',
    conditionHint: 'Ch.5 수련장 깊은 구석 3곳의 [🥋 그림자 수련비]를 모두 각성시켜라!',
    clueRatios: [0.33, 0.56, 0.76],
  },
  {
    chapter: 6,
    roomId: 'ch6_lab',
    id: 'hb_npc_ch6',
    enemyId: 'hb_ch6_glitch',
    sprite: 'lab_core',
    name: '👾 [Ch.6 히든] 실험체 000 · 버그 유령',
    preferRatio: 0.84,
    clueIcon: '👾',
    clueLabel: '숨겨진 오류 단말기',
    clueColor: '#22d3ee',
    conditionHint: 'Ch.6 실험실 깊은 구석 3곳의 [👾 오류 단말기]를 모두 해킹하라!',
    clueRatios: [0.36, 0.61, 0.8],
  },
  {
    chapter: 7,
    roomId: 'ch7_mirror',
    id: 'hb_npc_ch7',
    enemyId: 'hb_ch7_mirror_queen',
    sprite: 'shadow_self',
    name: '🪞 [Ch.7 히든] 거울 세계의 프리즘 여왕',
    preferRatio: 0.84,
    clueIcon: '🪞',
    clueLabel: '진실의 거울 프리즘',
    clueColor: '#e879f9',
    requireChar: 'archer',
    conditionHint: 'Ch.7 거울 세계에서 [카이(Q)]로 깊은 구석 3곳의 [🪞 진실의 프리즘]을 모두 공명시켜라!',
    clueRatios: [0.34, 0.58, 0.79],
  },
  {
    chapter: 8,
    roomId: 'ch8_finale',
    id: 'hb_npc_ch8',
    enemyId: 'hb_ch8_developer',
    sprite: 'mana_entity',
    name: '⭐ [Ch.8 히든] 차원 너머의 수수께끼 설계자',
    preferRatio: 0.78,
    clueIcon: '⭐',
    clueLabel: '숨겨진 창조의 파편',
    clueColor: '#facc15',
    conditionHint: 'Ch.8 최후의 성소 깊은 곳 3곳의 [⭐ 창조의 파편]을 모두 찾아내라!',
    clueRatios: [0.3, 0.54, 0.72],
  },
];

export const HIDDEN_BOSS_BY_ROOM = {};

{
  const ov = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  const findDeepSpot = (room, targetRatio, preferEdgeYs, existingSpots = []) => {
    const baseX = Math.max(260, Math.min(room.width - 260, Math.round(room.width * targetRatio)));
    for (let dx = 0; dx <= 1400; dx += 48) {
      for (const sign of dx === 0 ? [1] : [-1, 1]) {
        const cx = baseX + dx * sign;
        if (cx < 200 || cx > room.width - 220) continue;
        for (const cy of preferEdgeYs) {
          if (cy < 86 || cy > room.height - 86) continue;
          const box = { x: cx - 32, y: cy - 32, w: 64, h: 64 };
          const blocked = [...(room.walls || []), ...(room.chasms || []), ...(room.barriers || []), ...(room.conveyors || [])].some((ob) =>
            ov(box.x, box.y, box.w, box.h, ob.x, ob.y, ob.w, ob.h)
          );
          if (blocked) continue;
          const nearBoss = (room.ambushes || []).some((a) => a.isBoss && Math.hypot(cx - (a.bossX || a.x), cy - (a.bossY || a.y)) < 210);
          if (nearBoss) continue;
          const nearOther = [
            ...(room.npcs || []),
            ...(room.chests || []),
            ...(room.savePoints || []),
            ...(room.portals || []),
            ...existingSpots,
          ].some((o) => Math.hypot(cx - o.x, cy - o.y) < 84);
          if (nearOther) continue;
          return { x: cx, y: cy };
        }
      }
    }
    return { x: Math.min(room.width - 240, Math.max(260, baseX)), y: 120 };
  };

  for (const hb of HIDDEN_BOSS_LIST) {
    const room = TOPDOWN_ROOMS[hb.roomId];
    if (!room) continue;
    room.npcs = room.npcs || [];
    room.hiddenClues = room.hiddenClues || [];

    // 1) Place 3 deep secret trigger nodes tucked near the top/bottom outer edges!
    const placedClues = [];
    const ratios = hb.clueRatios || [0.35, 0.58, 0.78];
    ratios.forEach((ratio, idx) => {
      const edgeYs =
        idx % 2 === 0
          ? [102, 128, room.height - 102, room.height - 128, 170]
          : [room.height - 102, room.height - 128, 102, 128, room.height - 170];
      const pos = findDeepSpot(room, ratio, edgeYs, placedClues);
      const clueObj = {
        id: `${hb.enemyId}_clue_${idx + 1}`,
        hiddenBossId: hb.enemyId,
        hiddenNpcId: hb.id,
        chapter: hb.chapter,
        index: idx + 1,
        total: ratios.length,
        x: pos.x,
        y: pos.y,
        icon: hb.clueIcon,
        label: hb.clueLabel,
        color: hb.clueColor,
        requireChar: hb.requireChar || null,
        bossName: hb.name,
      };
      room.hiddenClues.push(clueObj);
      placedClues.push(clueObj);
    });

    // 2) Place the Hidden Boss deep in the chapter (remains SEALED until all 3 deep triggers are activated!)
    const bossYs = [126, room.height - 126, 168, room.height - 168, 220];
    const spot = findDeepSpot(room, hb.preferRatio, bossYs, placedClues);
    const placedNpc = {
      id: hb.id,
      isHiddenBoss: true,
      hiddenBossId: hb.enemyId,
      hiddenChapter: hb.chapter,
      conditionHint: hb.conditionHint,
      clueIds: placedClues.map((c) => c.id),
      x: spot.x,
      y: spot.y,
      sprite: hb.sprite,
      name: hb.name,
      portrait: hb.sprite,
      expr: 'evil',
      text: `${hb.name}에게 도전하시겠습니까?`,
    };
    room.npcs.push(placedNpc);
    HIDDEN_BOSS_BY_ROOM[hb.roomId] = { ...hb, x: spot.x, y: spot.y, clues: placedClues };
  }

  // Secret 4th Glitch Party Member [ERR-00] hidden deep inside Ch.6 Secret Lab!
  const labRoom = TOPDOWN_ROOMS.ch6_lab;
  if (labRoom) {
    labRoom.npcs = labRoom.npcs || [];
    const gPos = findDeepSpot(labRoom, 0.72, [labRoom.height - 110, 110, 175], []);
    labRoom.npcs.push({
      id: 'npc_secret_glitch',
      recruitMember: 'glitch',
      isSecretGlitchRecruit: true,
      x: gPos.x,
      y: gPos.y,
      sprite: 'ally_glitch',
      name: '👾 ??? [ERR-00]',
      portrait: 'ally_glitch',
      expr: 'evil',
      text: '⚠️ [FATAL_WARN] 깨진 코드 틈새에서 정체불명의 오류 개체가 손을 뻗고 있다...',
    });
  }

  // Scattered Dropped Treasure Chests across Ch.1 ~ Ch.8 (open to obtain unique illustrated items!)
  const DROPPED_CHEST_SPECS = [
    { roomId: 'ch1_home', id: 'drop_ch1_cookie', ratio: 0.16, reward: { type: 'item', itemId: 'star_cookie', count: 2 }, gold: 35, msg: '떨어진 보물상자에서 [별빛 수제 쿠키 ×2] + 35G 획득!!' },
    { roomId: 'ch1_home', id: 'drop_ch1_vest', ratio: 0.64, reward: { type: 'armor', armorId: 'padded_vest' }, gold: 25, msg: '구석에 떨어진 상자에서 방어구 [방풍 패딩 조끼] + 25G 획득!!' },
    { roomId: 'ch2_park', id: 'drop_ch2_candy', ratio: 0.24, reward: { type: 'item', itemId: 'prism_candy', count: 2 }, gold: 50, msg: '공원 구석 상자에서 [무지개 프리즘 사탕 ×2] + 50G 획득!!' },
    { roomId: 'ch3_mountain', id: 'drop_ch3_potion', ratio: 0.44, reward: { type: 'item', itemId: 'mega_potion', count: 1 }, gold: 70, msg: '산길에 떨어진 상자에서 [초마력 별빛 엘릭서] + 70G 획득!!' },
    { roomId: 'ch4_hideout', id: 'drop_ch4_candy', ratio: 0.38, reward: { type: 'item', itemId: 'prism_candy', count: 2 }, gold: 90, msg: '아지트 복도에 떨어진 상자에서 [무지개 프리즘 사탕 ×2] + 90G 획득!!' },
    { roomId: 'ch5_training', id: 'drop_ch5_potion', ratio: 0.42, reward: { type: 'item', itemId: 'mega_potion', count: 2 }, gold: 110, msg: '수련장 구석 상자에서 [초마력 별빛 엘릭서 ×2] + 110G 획득!!' },
    { roomId: 'ch6_lab', id: 'drop_ch6_drink', ratio: 0.48, reward: { type: 'item', itemId: 'energy_drink', count: 2 }, gold: 120, msg: '실험실에 떨어진 상자에서 [파워 에너지드링크 ×2] + 120G 획득!!' },
    { roomId: 'ch7_mirror', id: 'drop_ch7_candy', ratio: 0.36, reward: { type: 'item', itemId: 'prism_candy', count: 3 }, gold: 140, msg: '거울 세계에 떨어진 상자에서 [무지개 프리즘 사탕 ×3] + 140G 획득!!' },
    { roomId: 'ch8_finale', id: 'drop_ch8_elixir', ratio: 0.42, reward: { type: 'item', itemId: 'mega_potion', count: 2 }, gold: 180, msg: '성소에 떨어진 상자에서 [초마력 별빛 엘릭서 ×2] + 180G 획득!!' },
  ];
  for (const dc of DROPPED_CHEST_SPECS) {
    const rm = TOPDOWN_ROOMS[dc.roomId];
    if (!rm) continue;
    rm.chests = rm.chests || [];
    if (rm.chests.some((c) => c.id === dc.id)) continue;
    const pos = findDeepSpot(rm, dc.ratio, [rm.height - 135, 145, 220, rm.height - 200], []);
    rm.chests.push({
      id: dc.id,
      x: pos.x,
      y: pos.y,
      isDroppedChest: true,
      reward: dc.reward,
      gold: dc.gold,
      msg: dc.msg,
    });
  }
}

// =====================================================================
// 챕터 간 고속 이동수단: [🚂 별빛 차원 열차 정류장] (전 챕터 배치!)
// =====================================================================
export const TRANSPORT_STOPS = [
  { roomId: 'ch1_home', chapter: 1, icon: '🏠', name: 'Ch.1 우리 집 역', subtitle: '여정의 시작 · 거실과 다락방 입구', alwaysOpen: true },
  { roomId: 'ch1_laundry', chapter: 1, icon: '🫧', name: 'Ch.1 지하 세탁실 역', subtitle: '드럼세탁기 보스 구역' },
  { roomId: 'ryuna_sanctuary', chapter: 'side_ryuna', icon: '🌙', name: '별빛 다락방 역 (류나)', subtitle: '마도사 류나의 비밀 쉼터' },
  { roomId: 'ch2_park', chapter: 2, icon: '🌃', name: 'Ch.2 밤의 공원 역', subtitle: '분수대 · 시계탑 대탐험' },
  { roomId: 'kai_mirror_grove', chapter: 'side_kai', icon: '💎', name: '거울 호수 역 (카이)', subtitle: '활잡이 카이의 비밀 사격장' },
  { roomId: 'ch3_mountain', chapter: 3, icon: '⛰️', name: 'Ch.3 험준한 산 역', subtitle: '산악 절벽 · 송전탑 정상' },
  { roomId: 'ch9_tv_studio', chapter: 4, icon: '📺', name: 'Ch.4 생방송 TV 스튜디오 역', subtitle: '비전(VISION-TV) 미니게임 쇼타임!!', alwaysOpen: true },
  { roomId: 'ch4_hideout', chapter: 5, icon: '🏰', name: 'Ch.5 괴한의 아지트 역', subtitle: '마법 성채 대성채' },
  { roomId: 'ch5_training', chapter: 6, icon: '🥋', name: 'Ch.6 숨겨진 수련장 역', subtitle: '한계 돌파 수련 도장' },
  { roomId: 'ch6_lab', chapter: 7, icon: '🧪', name: 'Ch.7 비밀 마력 실험실 역', subtitle: '지하 마력 실험 구역' },
  { roomId: 'ch7_mirror', chapter: 8, icon: '🪞', name: 'Ch.8 거울 세계 역', subtitle: '진실의 거울 회랑' },
  { roomId: 'ch8_finale', chapter: 9, icon: '👑', name: 'Ch.9 최후의 결전장 역', subtitle: '최후의 심판장' },
  { roomId: 'shop_room', chapter: 'shop', icon: '🏪', name: '신비한 차원 상점 역', subtitle: '무기·방어구·회복 아이템 구매', alwaysOpen: true },
  { roomId: 'ch0_epilogue', chapter: 0, icon: '🌅', name: 'Ch.0 평화로운 아침 역', subtitle: '불살 에필로그 마을' },
];

{
  const ov = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  for (const stop of TRANSPORT_STOPS) {
    const room = TOPDOWN_ROOMS[stop.roomId];
    if (!room) continue;
    room.npcs = room.npcs || [];
    const sp = room.defaultSpawn || { x: 160, y: 360 };
    const candidates = [
      { x: sp.x + 88, y: Math.max(122, sp.y - 125) },
      { x: sp.x + 120, y: Math.min((room.height || 740) - 122, sp.y + 125) },
      { x: sp.x + 150, y: Math.max(122, sp.y - 95) },
      { x: sp.x + 70, y: Math.min((room.height || 740) - 122, sp.y + 145) },
    ];
    let chosen = null;
    for (const c of candidates) {
      const box = { x: c.x - 28, y: c.y - 28, w: 56, h: 56 };
      const blocked = [...(room.walls || []), ...(room.chasms || []), ...(room.barriers || []), ...(room.conveyors || [])].some((ob) =>
        ov(box.x, box.y, box.w, box.h, ob.x, ob.y, ob.w, ob.h)
      );
      if (blocked) continue;
      const nearOther = [...(room.npcs || []), ...(room.chests || []), ...(room.savePoints || []), ...(room.portals || [])].some(
        (o) => Math.hypot(c.x - o.x, c.y - o.y) < 62
      );
      if (nearOther) continue;
      chosen = c;
      break;
    }
    if (!chosen) chosen = { x: Math.min((room.width || 1200) - 180, sp.x + 110), y: 128 };
    room.npcs.push({
      id: `station_${stop.roomId}`,
      isTransportStation: true,
      x: chosen.x,
      y: chosen.y,
      sprite: 'npc_robot',
      name: '🚂 별빛 열차 정류장',
      portrait: 'npc_robot',
      expr: 'happy',
      text: '칙칙폭폭! 별빛 차원 열차에 오신 걸 환영합니다!',
    });
  }
}


// Apply dedicated rich OST tracks to special & sub-chapter rooms!
if (TOPDOWN_ROOMS.ch0_epilogue) TOPDOWN_ROOMS.ch0_epilogue.bgm = 'ch0_epilogue';
if (TOPDOWN_ROOMS.ch1_laundry) TOPDOWN_ROOMS.ch1_laundry.bgm = 'ch1_laundry';
if (TOPDOWN_ROOMS.shop_room) TOPDOWN_ROOMS.shop_room.bgm = 'shop_room';
if (TOPDOWN_ROOMS.ryuna_sanctuary) TOPDOWN_ROOMS.ryuna_sanctuary.bgm = 'ryuna_sanctuary';
if (TOPDOWN_ROOMS.kai_mirror_grove) TOPDOWN_ROOMS.kai_mirror_grove.bgm = 'kai_mirror_grove';
if (TOPDOWN_ROOMS.ch_void) TOPDOWN_ROOMS.ch_void.bgm = 'ch_void';

populateChapterNpcs();
