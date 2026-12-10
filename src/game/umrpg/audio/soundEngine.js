/**
 * UMRPG 고급 멀티트랙 Web Audio 신스 OST (27곡) & 효과음 엔진
 * - 다층 악기 레이어: 듀얼 디튠 리드 · 하모니 · 오케스트라 스트링/콰이어 패드 · 필터 아르페지오 · 서브 베이스 · 5종 드럼킷
 * - 마스터 컴프레서 + 스테레오 에코(딜레이) + 따뜻한 로우패스 필터링으로 풍부하고 고급스러운 사운드 구현!
 */

// Full chromatic scale C2 ~ C7 with sharp & flat aliases so zero notes ever drop!
const NOTE_FREQ = (() => {
  const namesSharp = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
  const namesFlat = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const map = {};
  for (let midi = 36; midi <= 96; midi++) {
    const freq = +(440 * Math.pow(2, (midi - 69) / 12)).toFixed(2);
    const oct = Math.floor(midi / 12) - 1;
    const idx = midi % 12;
    map[`${namesSharp[idx]}${oct}`] = freq;
    map[`${namesFlat[idx]}${oct}`] = freq;
  }
  return map;
})();

const TRACKS = {
  // ===== 1. 타이틀 & 컷신 =====
  title: {
    title: '🌟 별빛 너머의 시작 (Title Theme)',
    category: 'special',
    mood: '웅장한 오케스트라 신스 · 오르골 서곡',
    bpm: 126,
    leadInst: 'brass_bell',
    harmonyInst: 'musicbox',
    padInst: 'strings',
    arpInst: 'crystal',
    lead: [
      'A4', null, 'E5', null, 'F5', null, 'E5', 'D5', 'C5', null, 'B4', null, 'A4', null, null, null,
      'C5', null, 'G5', null, 'A5', null, 'G5', 'F5', 'E5', null, 'D5', null, 'E5', null, null, null,
      'F5', null, 'E5', 'D5', 'E5', null, 'C5', null, 'D5', null, 'C5', 'B4', 'C5', null, 'A4', null,
      'B4', null, 'D5', null, 'E5', null, 'Gs5', null, 'A5', null, null, null, 'E5', null, null, null,
    ],
    harmony: [
      'C4', null, 'C5', null, 'D5', null, 'C5', 'B4', 'A4', null, 'Gs4', null, 'E4', null, null, null,
      'E4', null, 'E5', null, 'F5', null, 'E5', 'D5', 'C5', null, 'B4', null, 'B4', null, null, null,
      'A4', null, 'C5', 'B4', 'C5', null, 'A4', null, 'F4', null, 'A4', 'Gs4', 'A4', null, 'E4', null,
      'Gs4', null, 'B4', null, 'B4', null, 'E5', null, 'E5', null, null, null, 'C5', null, null, null,
    ],
    pad: [
      ['A3', 'C4', 'E4'], null, null, null, null, null, null, null,
      ['F3', 'A3', 'C4'], null, null, null, null, null, null, null,
      ['C4', 'E4', 'G4'], null, null, null, null, null, null, null,
      ['G3', 'B3', 'D4'], null, null, null, ['E3', 'Gs3', 'B3'], null, null, null,
    ],
    arp: [
      'A3', 'C4', 'E4', 'A4', 'A3', 'C4', 'E4', 'C4', 'F3', 'A3', 'C4', 'F4', 'F3', 'A3', 'C4', 'A3',
      'C4', 'E4', 'G4', 'C5', 'C4', 'E4', 'G4', 'E4', 'G3', 'B3', 'D4', 'G4', 'E3', 'Gs3', 'B3', 'E4',
    ],
    bass: [
      'A2', null, null, 'A2', 'A2', null, 'E2', null, 'F2', null, null, 'F2', 'F2', null, 'C2', null,
      'C3', null, null, 'C3', 'C3', null, 'G2', null, 'G2', null, 'D2', null, 'E2', null, 'E2', null,
    ],
    drums: ['C', null, 'H', null, 'S', null, 'H', null, 'K', null, 'H', 'K', 'S', null, 'O', null],
  },

  cutscene: {
    title: '🌙 운명의 속삭임 (Story Cutscene)',
    category: 'special',
    mood: '감성 피아노 벨 · 따뜻한 현악 패드',
    bpm: 108,
    leadInst: 'piano_bell',
    harmonyInst: 'musicbox',
    padInst: 'strings',
    arpInst: 'musicbox',
    lead: [
      'D4', null, 'F4', null, 'A4', null, 'Bb4', null, 'A4', null, 'G4', null, 'F4', null, 'E4', null,
      'D4', null, 'A4', null, 'D5', null, 'Cs5', null, 'D5', null, null, null, 'A4', null, null, null,
      'Bb4', null, 'A4', null, 'G4', null, 'F4', null, 'G4', null, 'A4', null, 'E4', null, null, null,
      'F4', null, 'G4', null, 'A4', null, 'E4', null, 'D4', null, null, null, null, null, null, null,
    ],
    pad: [
      ['D3', 'F3', 'A3'], null, null, null, null, null, null, null,
      ['Bb2', 'D3', 'F3'], null, null, null, null, null, null, null,
      ['A2', 'Cs3', 'E3'], null, null, null, null, null, null, null,
      ['D3', 'F3', 'A3'], null, null, null, null, null, null, null,
    ],
    arp: ['D4', 'F4', 'A4', 'F4', 'Bb3', 'D4', 'F4', 'D4', 'A3', 'Cs4', 'E4', 'Cs4', 'D4', 'F4', 'A4', 'F4'],
    bass: ['D2', null, null, null, 'Bb2', null, null, null, 'A2', null, 'A2', null, 'D2', null, null, null],
    drums: ['K', null, null, null, 'H', null, null, null, 'K', null, 'S', null, 'H', null, null, null],
  },

  // ===== 2. 챕터 & 비밀 구역 필드 OST =====
  ch0_epilogue: {
    title: '☀️ 평화로운 아침 (Ch.0 Epilogue)',
    category: 'chapter',
    mood: '따스한 오르골 · 햇살 플루트 스트링',
    bpm: 118,
    leadInst: 'musicbox',
    harmonyInst: 'piano_bell',
    padInst: 'strings',
    arpInst: 'musicbox',
    lead: [
      'G5', null, 'A5', null, 'B5', null, 'D6', null, 'C6', null, 'B5', 'A5', 'G5', null, null, null,
      'E5', null, 'G5', null, 'A5', null, 'B5', null, 'A5', null, 'G5', 'Fs5', 'D5', null, null, null,
      'G5', null, 'B5', null, 'D6', null, 'E6', null, 'D6', null, 'C6', 'B5', 'A5', null, null, null,
      'B5', null, 'A5', 'G5', 'Fs5', null, 'A5', null, 'G5', null, null, null, null, null, null, null,
    ],
    harmony: [
      'B4', null, 'C5', null, 'D5', null, 'G5', null, 'E5', null, 'D5', 'C5', 'B4', null, null, null,
      'C5', null, 'E5', null, 'Fs5', null, 'G5', null, 'Fs5', null, 'E5', 'D5', 'B4', null, null, null,
    ],
    pad: [
      ['G3', 'B3', 'D4'], null, null, null, null, null, null, null,
      ['C4', 'E4', 'G4'], null, null, null, null, null, null, null,
      ['E3', 'G3', 'B3'], null, null, null, null, null, null, null,
      ['D3', 'Fs3', 'A3'], null, null, null, null, null, null, null,
    ],
    arp: ['G4', 'B4', 'D5', 'G5', 'C4', 'E4', 'G4', 'C5', 'E4', 'G4', 'B4', 'E5', 'D4', 'Fs4', 'A4', 'D5'],
    bass: ['G2', null, null, 'D3', 'C3', null, null, 'G2', 'E2', null, null, 'B2', 'D2', null, null, 'A2'],
    drums: ['K', null, null, 'H', null, null, 'S', null, 'K', null, 'H', null, 'S', null, null, 'H'],
  },

  ch1_home: {
    title: '🏠 따뜻한 우리 집 (Ch.1 Home)',
    category: 'chapter',
    mood: '경쾌한 피아노 벨 · 포근한 모험 그루브',
    bpm: 136,
    leadInst: 'piano_bell',
    harmonyInst: 'musicbox',
    padInst: 'strings',
    arpInst: 'crystal',
    lead: [
      'E5', null, 'G5', 'A5', 'G5', null, 'E5', null, 'D5', null, 'E5', 'G5', 'D5', null, null, null,
      'C5', null, 'D5', 'E5', 'G5', null, 'E5', 'D5', 'C5', null, 'B4', 'C5', 'D5', null, null, null,
      'E5', null, 'G5', 'A5', 'C6', null, 'B5', 'A5', 'G5', null, 'A5', 'G5', 'E5', null, 'D5', null,
      'C5', 'D5', 'E5', null, 'G5', null, 'D5', null, 'C5', null, null, null, null, null, null, null,
    ],
    harmony: [
      'C5', null, 'E5', 'F5', 'E5', null, 'C5', null, 'B4', null, 'C5', 'D5', 'B4', null, null, null,
      'A4', null, 'B4', 'C5', 'E5', null, 'C5', 'B4', 'A4', null, 'G4', 'A4', 'B4', null, null, null,
    ],
    pad: [
      ['C4', 'E4', 'G4'], null, null, null, null, null, null, null,
      ['G3', 'B3', 'D4'], null, null, null, null, null, null, null,
      ['A3', 'C4', 'E4'], null, null, null, null, null, null, null,
      ['F3', 'A3', 'C4'], null, null, null, ['G3', 'B3', 'D4'], null, null, null,
    ],
    arp: ['C4', 'E4', 'G4', 'E4', 'G3', 'B3', 'D4', 'B3', 'A3', 'C4', 'E4', 'C4', 'F3', 'A3', 'C4', 'A3'],
    bass: ['C3', null, 'G2', null, 'G2', null, 'D2', null, 'A2', null, 'E2', null, 'F2', null, 'G2', null],
    drums: ['K', null, 'H', null, 'S', null, 'H', null, 'K', 'K', 'H', null, 'S', null, 'O', null],
  },

  ch1_laundry: {
    title: '🫧 보글보글 지하 세탁실 (Ch.1 Laundry)',
    category: 'chapter',
    mood: '펑키 버블 신스 · 탄력 있는 베이스',
    bpm: 132,
    leadInst: 'cyber',
    harmonyInst: 'crystal',
    padInst: 'strings',
    arpInst: 'crystal',
    lead: [
      'F5', null, 'Ab5', 'Bb5', 'C6', null, 'Bb5', 'Ab5', 'F5', null, 'Eb5', 'F5', 'G5', null, null, null,
      'Ab5', null, 'G5', 'F5', 'Eb5', null, 'C5', 'Eb5', 'F5', 'G5', 'Ab5', null, 'G5', null, null, null,
    ],
    pad: [
      ['F3', 'Ab3', 'C4'], null, null, null, null, null, null, null,
      ['Eb3', 'G3', 'Bb3'], null, null, null, null, null, null, null,
      ['Db3', 'F3', 'Ab3'], null, null, null, null, null, null, null,
      ['C3', 'E3', 'G3'], null, null, null, null, null, null, null,
    ],
    arp: ['F4', 'Ab4', 'C5', 'F5', 'Eb4', 'G4', 'Bb4', 'Eb5', 'Db4', 'F4', 'Ab4', 'Db5', 'C4', 'E4', 'G4', 'C5'],
    bass: ['F2', null, 'F3', 'C2', 'Eb2', null, 'Eb3', 'Bb2', 'Db2', null, 'Db3', 'Ab2', 'C2', null, 'G2', 'C3'],
    drums: ['K', null, 'H', 'K', 'S', null, 'H', 'H', 'K', null, 'H', 'K', 'S', null, 'O', null],
  },

  ryuna_sanctuary: {
    title: '🌙 별빛 다락방 · 류나의 노래 (Ryuna Theme)',
    category: 'chapter',
    mood: '몽환적인 별빛 첼레스타 · 왈츠 오르골',
    bpm: 116,
    leadInst: 'musicbox',
    harmonyInst: 'crystal',
    padInst: 'choir',
    arpInst: 'musicbox',
    lead: [
      'A5', null, 'E5', 'A5', 'B5', null, 'C6', null, 'B5', null, 'A5', 'G5', 'E5', null, null, null,
      'F5', null, 'A5', 'C6', 'B5', null, 'G5', null, 'A5', null, 'E5', null, 'D5', null, null, null,
      'E5', null, 'A5', 'B5', 'C6', null, 'E6', null, 'D6', null, 'C6', 'B5', 'A5', null, null, null,
      'F5', null, 'G5', null, 'A5', null, 'B5', null, 'A5', null, null, null, null, null, null, null,
    ],
    pad: [
      ['A3', 'C4', 'E4'], null, null, null, null, null, null, null,
      ['F3', 'A3', 'C4'], null, null, null, null, null, null, null,
      ['G3', 'B3', 'D4'], null, null, null, null, null, null, null,
      ['E3', 'G3', 'B3'], null, null, null, null, null, null, null,
    ],
    arp: ['A4', 'C5', 'E5', 'A5', 'F4', 'A4', 'C5', 'F5', 'G4', 'B4', 'D5', 'G5', 'E4', 'G4', 'B4', 'E5'],
    bass: ['A2', null, null, 'E3', 'F2', null, null, 'C3', 'G2', null, null, 'D3', 'E2', null, null, 'B2'],
    drums: ['K', null, null, 'H', null, null, 'H', null, 'K', null, null, 'H', 'S', null, null, null],
  },

  ch2_park: {
    title: '🌃 네온 밤의 공원 (Ch.2 Park)',
    category: 'chapter',
    mood: '청량한 밤 시티팝 · 반짝이는 차임벨',
    bpm: 142,
    leadInst: 'piano_bell',
    harmonyInst: 'crystal',
    padInst: 'strings',
    arpInst: 'crystal',
    lead: [
      'G5', null, 'B5', 'D6', 'C6', null, 'B5', 'A5', 'G5', null, 'E5', 'G5', 'A5', null, null, null,
      'F5', null, 'A5', 'C6', 'B5', null, 'A5', 'G5', 'E5', null, 'D5', 'E5', 'G5', null, null, null,
      'G5', 'A5', 'B5', null, 'D6', null, 'C6', 'B5', 'A5', null, 'G5', 'F5', 'E5', null, 'D5', null,
      'C5', 'E5', 'G5', null, 'B5', null, 'A5', null, 'G5', null, null, null, null, null, null, null,
    ],
    harmony: [
      'D5', null, 'G5', 'B5', 'A5', null, 'G5', 'Fs5', 'E5', null, 'C5', 'E5', 'Fs5', null, null, null,
      'C5', null, 'F5', 'A5', 'G5', null, 'F5', 'E5', 'C5', null, 'B4', 'C5', 'D5', null, null, null,
    ],
    pad: [
      ['G3', 'B3', 'D4'], null, null, null, null, null, null, null,
      ['C4', 'E4', 'G4'], null, null, null, null, null, null, null,
      ['F3', 'A3', 'C4'], null, null, null, null, null, null, null,
      ['D3', 'Fs3', 'A3'], null, null, null, null, null, null, null,
    ],
    arp: ['G4', 'B4', 'D5', 'B4', 'C4', 'E4', 'G4', 'E4', 'F4', 'A4', 'C5', 'A4', 'D4', 'Fs4', 'A4', 'Fs4'],
    bass: ['G2', null, 'D3', null, 'C3', null, 'G2', null, 'F2', null, 'C3', null, 'D3', null, 'A2', null],
    drums: ['K', null, 'H', 'H', 'S', null, 'H', null, 'K', null, 'H', 'K', 'S', null, 'O', 'H'],
  },

  kai_mirror_grove: {
    title: '💎 거울 호수의 활잡이 · 카이의 노래 (Kai Theme)',
    category: 'chapter',
    mood: '청명한 프리즘 플럭 · 날렵한 에메랄드 리듬',
    bpm: 138,
    leadInst: 'crystal',
    harmonyInst: 'musicbox',
    padInst: 'strings',
    arpInst: 'crystal',
    lead: [
      'Fs5', null, 'A5', 'B5', 'Cs6', null, 'B5', 'A5', 'Fs5', null, 'E5', 'Fs5', 'A5', null, null, null,
      'D5', null, 'Fs5', 'A5', 'B5', null, 'A5', 'Fs5', 'E5', null, 'Gs5', 'B5', 'Cs6', null, null, null,
    ],
    pad: [
      ['Fs3', 'A3', 'Cs4'], null, null, null, null, null, null, null,
      ['D3', 'Fs3', 'A3'], null, null, null, null, null, null, null,
      ['E3', 'Gs3', 'B3'], null, null, null, null, null, null, null,
      ['Cs3', 'E3', 'Gs3'], null, null, null, null, null, null, null,
    ],
    arp: ['Fs4', 'A4', 'Cs5', 'Fs5', 'D4', 'Fs4', 'A4', 'D5', 'E4', 'Gs4', 'B4', 'E5', 'Cs4', 'E4', 'Gs4', 'Cs5'],
    bass: ['Fs2', null, 'Cs3', null, 'D2', null, 'A2', null, 'E2', null, 'B2', null, 'Cs2', null, 'Gs2', null],
    drums: ['K', null, 'H', null, 'S', null, 'H', 'K', 'K', null, 'H', null, 'S', null, 'O', null],
  },

  ch3_mountain: {
    title: '⛰️ 천둥 치는 산악 절벽 (Ch.3 Mountain)',
    category: 'chapter',
    mood: '웅장한 브라스 · 박진감 넘치는 등반 록',
    bpm: 148,
    leadInst: 'brass_bell',
    harmonyInst: 'cyber',
    padInst: 'strings',
    arpInst: 'crystal',
    lead: [
      'E5', null, 'B5', null, 'A5', 'G5', 'Fs5', 'E5', 'D5', null, 'Fs5', 'A5', 'B5', null, null, null,
      'C6', null, 'B5', 'A5', 'G5', null, 'Fs5', 'E5', 'Fs5', null, 'G5', 'A5', 'B5', null, null, null,
      'E5', 'G5', 'B5', 'E6', 'D6', null, 'C6', 'B5', 'A5', null, 'G5', 'Fs5', 'G5', null, 'E5', null,
      'C5', 'D5', 'E5', 'Fs5', 'G5', null, 'A5', 'B5', 'E5', null, null, null, null, null, null, null,
    ],
    pad: [
      ['E3', 'G3', 'B3'], null, null, null, null, null, null, null,
      ['D3', 'Fs3', 'A3'], null, null, null, null, null, null, null,
      ['C3', 'E3', 'G3'], null, null, null, null, null, null, null,
      ['B2', 'Ds3', 'Fs3'], null, null, null, null, null, null, null,
    ],
    arp: ['E4', 'G4', 'B4', 'E5', 'D4', 'Fs4', 'A4', 'D5', 'C4', 'E4', 'G4', 'C5', 'B3', 'D4', 'Fs4', 'B4'],
    bass: ['E2', 'E3', null, 'E2', 'D2', 'D3', null, 'D2', 'C2', 'C3', null, 'C2', 'B2', null, 'Fs2', null],
    drums: ['C', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'H', 'S', 'O'],
  },

  ch4_hideout: {
    title: '🏰 보라빛 마법 성채 (Ch.4 Hideout)',
    category: 'chapter',
    mood: '고딕 파이프오르간 · 바로크 하프시코드',
    bpm: 134,
    leadInst: 'brass_bell',
    harmonyInst: 'crystal',
    padInst: 'choir',
    arpInst: 'crystal',
    lead: [
      'C5', null, 'Eb5', null, 'G5', null, 'Ab5', 'G5', 'F5', null, 'Eb5', null, 'D5', null, 'B4', null,
      'C5', null, 'G5', null, 'C6', null, 'B5', 'Ab5', 'G5', null, 'F5', 'Eb5', 'D5', null, null, null,
    ],
    harmony: [
      'G4', null, 'C5', null, 'Eb5', null, 'F5', 'Eb5', 'D5', null, 'C5', null, 'B4', null, 'G4', null,
      'Eb4', null, 'Eb5', null, 'Ab5', null, 'G5', 'F5', 'Eb5', null, 'D5', 'C5', 'B4', null, null, null,
    ],
    pad: [
      ['C3', 'Eb3', 'G3'], null, null, null, null, null, null, null,
      ['Ab2', 'C3', 'Eb3'], null, null, null, null, null, null, null,
      ['F2', 'Ab2', 'C3'], null, null, null, null, null, null, null,
      ['G2', 'B2', 'D3'], null, null, null, null, null, null, null,
    ],
    arp: ['C4', 'Eb4', 'G4', 'C5', 'Ab3', 'C4', 'Eb4', 'Ab4', 'F3', 'Ab3', 'C4', 'F4', 'G3', 'B3', 'D4', 'G4'],
    bass: ['C2', 'C2', null, 'G2', 'Ab2', 'Ab2', null, 'Eb2', 'F2', 'F2', null, 'C2', 'G2', null, 'B2', null],
    drums: ['K', null, 'H', 'H', 'S', null, 'H', 'K', 'K', 'K', 'S', null, 'H', 'S', 'K', 'O'],
  },

  ch5_training: {
    title: '🥋 한계 돌파 수련 도장 (Ch.5 Training)',
    category: 'chapter',
    mood: '열혈 무도 신스록 · 쾌속 비트',
    bpm: 150,
    leadInst: 'brass_bell',
    harmonyInst: 'cyber',
    padInst: 'strings',
    arpInst: 'cyber',
    lead: [
      'D5', null, 'F5', 'G5', 'A5', null, 'C6', 'A5', 'G5', null, 'F5', 'E5', 'D5', null, 'A4', null,
      'D5', 'E5', 'F5', 'A5', 'D6', null, 'C6', 'A5', 'G5', 'A5', 'F5', 'E5', 'D5', null, null, null,
    ],
    pad: [
      ['D3', 'F3', 'A3'], null, null, null, null, null, null, null,
      ['C3', 'E3', 'G3'], null, null, null, null, null, null, null,
      ['Bb2', 'D3', 'F3'], null, null, null, null, null, null, null,
      ['A2', 'Cs3', 'E3'], null, null, null, null, null, null, null,
    ],
    arp: ['D4', 'F4', 'A4', 'D5', 'C4', 'E4', 'G4', 'C5', 'Bb3', 'D4', 'F4', 'Bb4', 'A3', 'Cs4', 'E4', 'A4'],
    bass: ['D2', 'D3', null, 'A2', 'C2', 'C3', null, 'G2', 'Bb2', 'Bb2', null, 'F2', 'A2', null, 'E2', null],
    drums: ['C', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'O'],
  },

  ch6_lab: {
    title: '🧪 비밀 마력 실험실 (Ch.6 Lab)',
    category: 'chapter',
    mood: '사이버 펄스 신스 · 미스터리 전자음',
    bpm: 128,
    leadInst: 'cyber',
    harmonyInst: 'crystal',
    padInst: 'choir',
    arpInst: 'cyber',
    lead: [
      'Fs5', null, 'G5', null, 'B5', null, 'A5', 'Fs5', 'E5', null, 'D5', null, 'Cs5', null, 'B4', null,
      'Fs5', 'G5', 'A5', null, 'C6', null, 'B5', 'A5', 'G5', null, 'Fs5', 'E5', 'Fs5', null, null, null,
    ],
    pad: [
      ['B2', 'D3', 'Fs3'], null, null, null, null, null, null, null,
      ['G2', 'B2', 'D3'], null, null, null, null, null, null, null,
      ['E2', 'G2', 'B2'], null, null, null, null, null, null, null,
      ['Fs2', 'As2', 'Cs3'], null, null, null, null, null, null, null,
    ],
    arp: ['B3', 'D4', 'Fs4', 'B4', 'G3', 'B3', 'D4', 'G4', 'E3', 'G3', 'B3', 'E4', 'Fs3', 'As3', 'Cs4', 'Fs4'],
    bass: ['B2', null, 'B2', 'Fs2', 'G2', null, 'G2', 'D2', 'E2', null, 'E2', 'B2', 'Fs2', null, 'Cs2', null],
    drums: ['K', null, 'H', null, 'S', null, 'H', 'K', 'K', null, 'H', 'H', 'S', null, 'O', null],
  },

  ch7_mirror: {
    title: '🪞 깨진 거울 속 진실 (Ch.7 Mirror World)',
    category: 'chapter',
    mood: '서늘한 유리 오르골 · 성가대 패드',
    bpm: 112,
    leadInst: 'musicbox',
    harmonyInst: 'piano_bell',
    padInst: 'choir',
    arpInst: 'musicbox',
    lead: [
      'E5', null, 'B5', null, 'A5', null, 'G5', null, 'Fs5', null, 'G5', 'A5', 'B5', null, null, null,
      'C6', null, 'B5', null, 'A5', null, 'G5', 'Fs5', 'E5', null, 'D5', null, 'E5', null, null, null,
    ],
    harmony: [
      'G4', null, 'G5', null, 'Fs5', null, 'E5', null, 'Ds5', null, 'E5', 'Fs5', 'G5', null, null, null,
      'A5', null, 'G5', null, 'Fs5', null, 'E5', 'Ds5', 'B4', null, 'A4', null, 'B4', null, null, null,
    ],
    pad: [
      ['E3', 'G3', 'B3'], null, null, null, null, null, null, null,
      ['C3', 'E3', 'G3'], null, null, null, null, null, null, null,
      ['A2', 'C3', 'E3'], null, null, null, null, null, null, null,
      ['B2', 'Ds3', 'Fs3'], null, null, null, null, null, null, null,
    ],
    arp: ['E4', 'G4', 'B4', 'E5', 'C4', 'E4', 'G4', 'C5', 'A3', 'C4', 'E4', 'A4', 'B3', 'Ds4', 'Fs4', 'B4'],
    bass: ['E2', null, null, 'B2', 'C2', null, null, 'G2', 'A2', null, null, 'E2', 'B2', null, null, 'Fs2'],
    drums: ['K', null, null, 'H', null, null, 'S', null, 'K', null, null, 'H', null, null, 'S', null],
  },

  ch8_finale: {
    title: '👑 최후의 심판 회랑 (Ch.8 Finale)',
    category: 'chapter',
    mood: '장엄한 대성당 콰이어 · 결전의 행진곡',
    bpm: 162,
    leadInst: 'brass_bell',
    harmonyInst: 'piano_bell',
    padInst: 'choir',
    arpInst: 'crystal',
    lead: [
      'A5', 'A5', 'E6', null, 'D6', 'C6', 'B5', 'A5', 'G5', 'A5', 'B5', 'C6', 'D6', null, 'B5', null,
      'C6', 'D6', 'E6', 'F6', 'E6', 'D6', 'C6', 'B5', 'A5', null, 'Gs5', null, 'A5', null, null, null,
    ],
    harmony: [
      'E5', 'E5', 'C6', null, 'B5', 'A5', 'G5', 'E5', 'D5', 'E5', 'G5', 'A5', 'B5', null, 'G5', null,
      'A5', 'B5', 'C6', 'D6', 'C6', 'B5', 'A5', 'Gs5', 'E5', null, 'E5', null, 'E5', null, null, null,
    ],
    pad: [
      ['A3', 'C4', 'E4'], null, null, null, null, null, null, null,
      ['F3', 'A3', 'C4'], null, null, null, null, null, null, null,
      ['G3', 'B3', 'D4'], null, null, null, null, null, null, null,
      ['E3', 'Gs3', 'B3'], null, null, null, null, null, null, null,
    ],
    arp: ['A4', 'C5', 'E5', 'A5', 'F4', 'A4', 'C5', 'F5', 'G4', 'B4', 'D5', 'G5', 'E4', 'Gs4', 'B4', 'E5'],
    bass: ['A2', 'A3', 'A2', 'A3', 'F2', 'F3', 'F2', 'F3', 'G2', 'G3', 'G2', 'G3', 'E2', 'E3', 'Gs2', 'B2'],
    drums: ['C', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'K', 'S', 'H', 'S', 'S', 'K', 'O'],
  },

  shop_room: {
    title: '🏪 미스터 별빛의 차원 상점 (Shop Theme)',
    category: 'special',
    mood: '아늑한 재즈 라운지 · 통통 튀는 상점 테마',
    bpm: 120,
    leadInst: 'piano_bell',
    harmonyInst: 'musicbox',
    padInst: 'strings',
    arpInst: 'musicbox',
    lead: [
      'C5', null, 'E5', 'G5', 'A5', null, 'G5', null, 'F5', null, 'E5', 'D5', 'E5', null, null, null,
      'D5', null, 'F5', 'A5', 'B5', null, 'A5', 'G5', 'E5', null, 'D5', null, 'C5', null, null, null,
    ],
    pad: [
      ['C4', 'E4', 'G4', 'B4'], null, null, null, null, null, null, null,
      ['A3', 'C4', 'E4', 'G4'], null, null, null, null, null, null, null,
      ['D3', 'F3', 'A3', 'C4'], null, null, null, null, null, null, null,
      ['G3', 'B3', 'D4', 'F4'], null, null, null, null, null, null, null,
    ],
    arp: ['C4', 'E4', 'G4', 'B4', 'A3', 'C4', 'E4', 'G4', 'D4', 'F4', 'A4', 'C5', 'G3', 'B3', 'D4', 'F4'],
    bass: ['C3', null, 'G2', null, 'A2', null, 'E2', null, 'D2', null, 'A2', null, 'G2', null, 'B2', null],
    drums: ['K', null, 'H', null, 'S', null, 'H', 'H', 'K', null, 'H', null, 'S', null, 'O', null],
  },

  ch_void: {
    title: '💀 침묵의 공허 (Genocide Void)',
    category: 'special',
    mood: '공허한 저음 드론 · 적막한 잔향',
    bpm: 74,
    leadInst: 'musicbox',
    padInst: 'choir',
    lead: [
      'C4', null, null, null, 'Eb4', null, null, null, 'B3', null, null, null, null, null, null, null,
      'C4', null, null, null, 'Fs4', null, null, null, 'C4', null, null, null, null, null, null, null,
    ],
    pad: [
      ['C2', 'G2', 'Eb3'], null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
      ['B1', 'Fs2', 'D3'], null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
    ],
    bass: ['C2', null, null, null, null, null, null, null, 'B2', null, null, null, null, null, null, null],
  },

  // ===== 3. 전투 & 보스 · 히든 보스 · 최종 보스 OST =====
  battle_normal: {
    title: '⚔️ 돌발 조우! (Normal Battle)',
    category: 'battle',
    mood: '신나는 레트로 JRPG 전투 테마',
    bpm: 158,
    leadInst: 'cyber',
    harmonyInst: 'crystal',
    padInst: 'strings',
    arpInst: 'crystal',
    lead: [
      'D5', 'D5', 'A5', null, 'G5', null, 'F5', 'E5', 'D5', 'F5', 'G5', 'A5', 'C6', null, 'A5', null,
      'Bb5', null, 'A5', 'G5', 'A5', null, 'F5', null, 'E5', 'F5', 'G5', 'E5', 'A5', null, null, null,
    ],
    harmony: [
      'A4', 'A4', 'F5', null, 'E5', null, 'D5', 'Cs5', 'A4', 'D5', 'E5', 'F5', 'A5', null, 'F5', null,
      'G5', null, 'F5', 'E5', 'F5', null, 'D5', null, 'Cs5', 'D5', 'E5', 'Cs5', 'E5', null, null, null,
    ],
    pad: [
      ['D3', 'F3', 'A3'], null, null, null, null, null, null, null,
      ['C3', 'E3', 'G3'], null, null, null, null, null, null, null,
      ['Bb2', 'D3', 'F3'], null, null, null, null, null, null, null,
      ['A2', 'Cs3', 'E3'], null, null, null, null, null, null, null,
    ],
    arp: ['D4', 'F4', 'A4', 'F4', 'C4', 'E4', 'G4', 'E4', 'Bb3', 'D4', 'F4', 'D4', 'A3', 'Cs4', 'E4', 'A4'],
    bass: ['D2', 'D3', 'D2', 'D3', 'C2', 'C3', 'C2', 'C3', 'Bb2', 'Bb2', 'F2', 'Bb2', 'A2', 'A2', 'E2', 'A2'],
    drums: ['C', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'H', 'K', 'S', 'S', 'O'],
  },

  battle_miniboss: {
    title: '🔥 강적 출현! (Mini-Boss Battle)',
    category: 'battle',
    mood: '뜨거운 듀얼 리드 중간보스전',
    bpm: 168,
    leadInst: 'brass_bell',
    harmonyInst: 'cyber',
    padInst: 'strings',
    arpInst: 'cyber',
    lead: [
      'E5', 'E5', 'G5', 'B5', 'A5', 'G5', 'Fs5', 'G5', 'E5', null, 'B4', 'E5', 'G5', 'A5', 'B5', null,
      'C6', 'B5', 'A5', 'G5', 'A5', 'B5', 'C6', 'D6', 'B5', null, 'A5', 'G5', 'Fs5', null, null, null,
    ],
    harmony: [
      'B4', 'B4', 'E5', 'G5', 'Fs5', 'E5', 'Ds5', 'E5', 'B4', null, 'G4', 'B4', 'E5', 'Fs5', 'G5', null,
      'A5', 'G5', 'Fs5', 'E5', 'Fs5', 'G5', 'A5', 'B5', 'G5', null, 'Fs5', 'E5', 'Ds5', null, null, null,
    ],
    pad: [
      ['E3', 'G3', 'B3'], null, null, null, null, null, null, null,
      ['D3', 'Fs3', 'A3'], null, null, null, null, null, null, null,
      ['C3', 'E3', 'G3'], null, null, null, null, null, null, null,
      ['B2', 'Ds3', 'Fs3'], null, null, null, null, null, null, null,
    ],
    arp: ['E4', 'G4', 'B4', 'E5', 'D4', 'Fs4', 'A4', 'D5', 'C4', 'E4', 'G4', 'C5', 'B3', 'Fs4', 'B4', 'D5'],
    bass: ['E2', 'E2', 'E3', 'E2', 'D2', 'D2', 'D3', 'D2', 'C2', 'C2', 'C3', 'C2', 'B2', 'B2', 'Fs2', 'B2'],
    drums: ['C', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'O'],
  },

  battle_boss: {
    title: '👑 수호 보스 결전! (Chapter Boss)',
    category: 'battle',
    mood: '웅장한 오케스트라·칩튠 챕터 보스전',
    bpm: 176,
    leadInst: 'brass_bell',
    harmonyInst: 'piano_bell',
    padInst: 'choir',
    arpInst: 'crystal',
    lead: [
      'A5', null, 'E5', 'A5', 'C6', null, 'B5', 'A5', 'G5', null, 'E5', 'G5', 'B5', null, 'A5', 'G5',
      'F5', null, 'C5', 'F5', 'A5', null, 'G5', 'F5', 'E5', 'F5', 'E5', 'D5', 'E5', null, 'Gs5', null,
      'A5', 'B5', 'C6', 'D6', 'E6', null, 'C6', 'A5', 'D6', 'C6', 'B5', 'A5', 'B5', null, 'G5', null,
      'C6', 'B5', 'A5', 'G5', 'A5', 'G5', 'F5', 'E5', 'F5', 'G5', 'A5', 'B5', 'Gs5', null, 'E5', null,
    ],
    harmony: [
      'E5', null, 'C5', 'E5', 'A5', null, 'G5', 'E5', 'D5', null, 'B4', 'D5', 'G5', null, 'F5', 'D5',
      'C5', null, 'A4', 'C5', 'F5', null, 'E5', 'C5', 'B4', 'C5', 'B4', 'A4', 'B4', null, 'E5', null,
    ],
    pad: [
      ['A3', 'C4', 'E4'], null, null, null, null, null, null, null,
      ['G3', 'B3', 'D4'], null, null, null, null, null, null, null,
      ['F3', 'A3', 'C4'], null, null, null, null, null, null, null,
      ['E3', 'Gs3', 'B3'], null, null, null, null, null, null, null,
    ],
    arp: ['A4', 'C5', 'E5', 'A5', 'G4', 'B4', 'D5', 'G5', 'F4', 'A4', 'C5', 'F5', 'E4', 'Gs4', 'B4', 'E5'],
    bass: ['A2', 'A2', 'A3', 'A2', 'G2', 'G2', 'G3', 'G2', 'F2', 'F2', 'F3', 'F2', 'E2', 'E2', 'Gs2', 'B2'],
    drums: ['C', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'K', 'S', 'H', 'S', 'S', 'K', 'O'],
  },

  battle_hidden_boss: {
    title: '🃏 숨겨진 차원의 광대 (Hidden Boss Theme)',
    category: 'battle',
    mood: '광란의 카니발 스윙 · 반음계 히든 보스 테마!',
    bpm: 184,
    leadInst: 'cyber',
    harmonyInst: 'piano_bell',
    padInst: 'strings',
    arpInst: 'crystal',
    lead: [
      'G5', 'Bb5', 'D6', 'Cs6', 'D6', 'Bb5', 'G5', 'Fs5', 'G5', 'A5', 'Bb5', 'C6', 'D6', null, 'Fs5', null,
      'Eb6', 'D6', 'C6', 'Bb5', 'A5', 'Bb5', 'C6', 'D6', 'C6', 'Bb5', 'A5', 'G5', 'Fs5', 'G5', 'A5', null,
      'G5', 'D6', 'G6', 'F6', 'Eb6', 'D6', 'C6', 'Bb5', 'A5', 'C6', 'Eb6', 'D6', 'C6', 'Bb5', 'A5', 'G5',
      'Fs5', 'A5', 'D6', 'C6', 'Bb5', 'A5', 'G5', 'Fs5', 'G5', null, 'D6', null, 'G5', null, null, null,
    ],
    harmony: [
      'D5', 'G5', 'Bb5', 'A5', 'Bb5', 'G5', 'D5', 'D5', 'D5', 'Fs5', 'G5', 'A5', 'Bb5', null, 'D5', null,
      'C6', 'Bb5', 'A5', 'G5', 'Fs5', 'G5', 'A5', 'Bb5', 'A5', 'G5', 'Fs5', 'Eb5', 'D5', 'Eb5', 'Fs5', null,
    ],
    pad: [
      ['G3', 'Bb3', 'D4'], null, null, null, null, null, null, null,
      ['Eb3', 'G3', 'Bb3'], null, null, null, null, null, null, null,
      ['C3', 'Eb3', 'G3'], null, null, null, null, null, null, null,
      ['D3', 'Fs3', 'A3'], null, null, null, null, null, null, null,
    ],
    arp: ['G4', 'Bb4', 'D5', 'G5', 'Eb4', 'G4', 'Bb4', 'Eb5', 'C4', 'Eb4', 'G4', 'C5', 'D4', 'Fs4', 'A4', 'D5'],
    bass: ['G2', 'D3', 'G2', 'Bb2', 'Eb2', 'Bb2', 'Eb2', 'G2', 'C2', 'G2', 'C2', 'Eb2', 'D2', 'A2', 'Fs2', 'D2'],
    drums: ['C', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'S', 'H', 'S', 'O'],
  },

  battle_ryuna_monster: {
    title: '😈 폭주한 반괴 · 류나 (Monster Ryuna Theme)',
    category: 'battle',
    mood: '비장한 단조 현악 · 폭주하는 별빛 마력',
    bpm: 172,
    leadInst: 'brass_bell',
    harmonyInst: 'musicbox',
    padInst: 'choir',
    arpInst: 'crystal',
    lead: [
      'B5', null, 'Fs5', 'B5', 'D6', 'Cs6', 'B5', 'A5', 'G5', null, 'B5', 'D6', 'Cs6', null, 'As5', null,
      'B5', 'Cs6', 'D6', 'E6', 'Fs6', null, 'E6', 'D6', 'Cs6', 'B5', 'As5', 'B5', 'Fs5', null, null, null,
    ],
    harmony: [
      'Fs5', null, 'D5', 'Fs5', 'B5', 'A5', 'G5', 'Fs5', 'E5', null, 'G5', 'B5', 'As5', null, 'Fs5', null,
      'G5', 'A5', 'B5', 'Cs6', 'D6', null, 'Cs6', 'B5', 'As5', 'G5', 'Fs5', 'G5', 'D5', null, null, null,
    ],
    pad: [
      ['B2', 'D3', 'Fs3'], null, null, null, null, null, null, null,
      ['G2', 'B2', 'D3'], null, null, null, null, null, null, null,
      ['E2', 'G2', 'B2'], null, null, null, null, null, null, null,
      ['Fs2', 'As2', 'Cs3'], null, null, null, null, null, null, null,
    ],
    arp: ['B4', 'D5', 'Fs5', 'B5', 'G4', 'B4', 'D5', 'G5', 'E4', 'G4', 'B4', 'E5', 'Fs4', 'As4', 'Cs5', 'Fs5'],
    bass: ['B2', 'B2', 'B3', 'Fs2', 'G2', 'G2', 'G3', 'D2', 'E2', 'E2', 'E3', 'B2', 'Fs2', 'Fs2', 'Cs3', 'Fs2'],
    drums: ['C', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'S', 'S', 'O'],
  },

  battle_omega_villain: {
    title: '📺 Ω-MANA 악몽 (Omega Villain Theme)',
    category: 'battle',
    mood: '광기의 인더스트리얼 글리치 · 거대 오메가 악몽 테마!',
    bpm: 192,
    leadInst: 'glitch',
    harmonyInst: 'cyber',
    padInst: 'choir',
    arpInst: 'glitch',
    lead: [
      'C6', 'Cs6', 'C6', 'G5', 'Fs5', 'G5', 'Eb6', 'D6', 'C6', 'B5', 'C6', 'Eb6', 'Fs6', 'G6', 'Fs6', 'Eb6',
      'C6', 'G5', 'Ab5', 'G5', 'Fs5', 'F5', 'Eb5', 'D5', 'Cs5', 'D5', 'Eb5', 'Fs5', 'G5', 'B5', 'C6', null,
    ],
    harmony: [
      'G5', 'Ab5', 'G5', 'Eb5', 'D5', 'Eb5', 'C6', 'B5', 'G5', 'Fs5', 'G5', 'C6', 'D6', 'Eb6', 'D6', 'C6',
    ],
    pad: [
      ['C3', 'Eb3', 'Fs3'], null, null, null, null, null, null, null,
      ['B2', 'D3', 'F3'], null, null, null, null, null, null, null,
      ['Ab2', 'C3', 'Eb3'], null, null, null, null, null, null, null,
      ['G2', 'B2', 'Cs3'], null, null, null, null, null, null, null,
    ],
    arp: ['C4', 'Fs4', 'G4', 'C5', 'Cs4', 'G4', 'Ab4', 'Cs5', 'B3', 'F4', 'G4', 'B4', 'C4', 'Eb4', 'Fs4', 'C5'],
    bass: ['C2', 'C2', 'Fs2', 'C2', 'Cs2', 'Cs2', 'G2', 'Cs2', 'Ab2', 'Ab2', 'Eb2', 'G2', 'G2', 'Fs2', 'F2', 'G2'],
    drums: ['C', 'K', 'S', 'K', 'K', 'S', 'K', 'S', 'C', 'K', 'S', 'H', 'S', 'S', 'K', 'S'],
  },

  battle_asriel_mana: {
    title: '🌈 꿈과 희망의 초월 마력 (Transcendent Mana Theme)',
    category: 'battle',
    mood: '찬란한 무지개 브라스 · 희망과 꿈의 클라이맥스!',
    bpm: 178,
    leadInst: 'brass_bell',
    harmonyInst: 'crystal',
    padInst: 'strings',
    arpInst: 'musicbox',
    lead: [
      'B5', null, 'Fs5', 'B5', 'Cs6', null, 'D6', 'Cs6', 'B5', null, 'A5', 'G5', 'Fs5', null, 'A5', null,
      'G5', null, 'D5', 'G5', 'A5', null, 'B5', 'A5', 'G5', null, 'Fs5', 'E5', 'Fs5', null, null, null,
      'D6', null, 'Cs6', 'D6', 'E6', null, 'Fs6', 'E6', 'D6', null, 'Cs6', 'B5', 'A5', null, 'D6', null,
      'B5', 'Cs6', 'D6', 'E6', 'Fs6', null, 'E6', 'D6', 'Cs6', null, 'A5', null, 'B5', null, null, null,
    ],
    harmony: [
      'Fs5', null, 'D5', 'Fs5', 'A5', null, 'B5', 'A5', 'G5', null, 'Fs5', 'E5', 'D5', null, 'Fs5', null,
      'D5', null, 'B4', 'D5', 'Fs5', null, 'G5', 'Fs5', 'E5', null, 'D5', 'Cs5', 'D5', null, null, null,
      'B5', null, 'A5', 'B5', 'Cs6', null, 'D6', 'Cs6', 'B5', null, 'A5', 'G5', 'Fs5', null, 'B5', null,
      'G5', 'A5', 'B5', 'Cs6', 'D6', null, 'Cs6', 'B5', 'A5', null, 'Fs5', null, 'Fs5', null, null, null,
    ],
    pad: [
      ['B3', 'D4', 'Fs4'], null, null, null, null, null, null, null,
      ['G3', 'B3', 'D4'], null, null, null, null, null, null, null,
      ['D4', 'Fs4', 'A4'], null, null, null, null, null, null, null,
      ['A3', 'Cs4', 'E4'], null, null, null, null, null, null, null,
    ],
    arp: ['B4', 'D5', 'Fs5', 'B5', 'G4', 'B4', 'D5', 'G5', 'D4', 'Fs4', 'A4', 'D5', 'A4', 'Cs5', 'E5', 'A5'],
    bass: ['B2', 'B3', 'B2', 'Fs2', 'G2', 'G3', 'G2', 'D2', 'D2', 'D3', 'D2', 'A2', 'A2', 'A3', 'E2', 'A2'],
    drums: ['C', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'S', 'O', 'H'],
  },

  battle_genocide_mom: {
    title: '💧 절망의 수호자 · 엄마 (Genocide Final)',
    category: 'battle',
    mood: '가슴 시린 비극의 피아노 · 최후의 심판',
    bpm: 170,
    leadInst: 'piano_bell',
    harmonyInst: 'brass_bell',
    padInst: 'choir',
    arpInst: 'musicbox',
    lead: [
      'D5', 'D5', 'D6', null, 'A5', null, null, 'Ab5', null, 'G5', null, 'F5', 'D5', 'F5', 'G5', null,
      'C5', 'C5', 'D6', null, 'A5', null, null, 'Ab5', null, 'G5', null, 'F5', 'D5', 'F5', 'G5', null,
      'Bb4', 'Bb4', 'D6', null, 'A5', null, null, 'Ab5', null, 'G5', null, 'F5', 'D5', 'F5', 'G5', null,
      'A4', 'A4', 'Cs6', null, 'A5', null, 'G5', 'F5', 'E5', 'F5', 'G5', 'A5', 'D6', null, null, null,
    ],
    pad: [
      ['D3', 'F3', 'A3'], null, null, null, null, null, null, null,
      ['C3', 'E3', 'G3'], null, null, null, null, null, null, null,
      ['Bb2', 'D3', 'F3'], null, null, null, null, null, null, null,
      ['A2', 'Cs3', 'E3'], null, null, null, null, null, null, null,
    ],
    arp: ['D4', 'F4', 'A4', 'D5', 'C4', 'E4', 'G4', 'C5', 'Bb3', 'D4', 'F4', 'Bb4', 'A3', 'Cs4', 'E4', 'A4'],
    bass: ['D2', 'D3', 'D2', 'A2', 'C2', 'C3', 'C2', 'G2', 'Bb2', 'Bb2', 'F2', 'Bb2', 'A2', 'A2', 'E2', 'A2'],
    drums: ['C', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'O'],
  },

  battle_villain: {
    title: '🌌 차원 대마법 · 괴한 (Villain Battle)',
    category: 'battle',
    mood: '압도적인 다크 아케인 보스전',
    bpm: 180,
    leadInst: 'brass_bell',
    harmonyInst: 'cyber',
    padInst: 'choir',
    arpInst: 'crystal',
    lead: [
      'C6', 'B5', 'C6', 'G5', 'Ab5', null, 'G5', 'F5', 'Eb5', 'D5', 'C5', 'D5', 'Eb5', null, 'G5', null,
      'Ab5', 'G5', 'F5', 'Eb5', 'F5', 'G5', 'Ab5', 'Bb5', 'G5', null, 'F5', 'Eb5', 'D5', null, 'B4', null,
      'C6', null, 'Eb6', null, 'D6', 'C6', 'B5', 'C6', 'G5', null, 'Ab5', 'G5', 'F5', null, 'Eb5', null,
      'D5', 'Eb5', 'F5', 'G5', 'Ab5', 'Bb5', 'B5', 'C6', 'B5', null, 'G5', null, 'C6', null, null, null,
    ],
    harmony: [
      'G5', 'F5', 'G5', 'Eb5', 'F5', null, 'Eb5', 'D5', 'C5', 'B4', 'G4', 'B4', 'C5', null, 'Eb5', null,
    ],
    pad: [
      ['C3', 'Eb3', 'G3'], null, null, null, null, null, null, null,
      ['Ab2', 'C3', 'Eb3'], null, null, null, null, null, null, null,
      ['F2', 'Ab2', 'C3'], null, null, null, null, null, null, null,
      ['G2', 'B2', 'D3'], null, null, null, null, null, null, null,
    ],
    arp: ['C4', 'Eb4', 'G4', 'C5', 'Ab3', 'C4', 'Eb4', 'Ab4', 'F3', 'Ab3', 'C4', 'F4', 'G3', 'B3', 'D4', 'G4'],
    bass: ['C2', 'C3', 'C2', 'C3', 'Ab2', 'Ab2', 'Eb2', 'Ab2', 'F2', 'F3', 'C2', 'F2', 'G2', 'G3', 'B2', 'G2'],
    drums: ['C', 'K', 'S', 'H', 'K', 'K', 'S', 'S', 'K', 'H', 'S', 'K', 'S', 'S', 'K', 'O'],
  },

  victory: {
    title: '🎉 승리의 팡파레! (Victory)',
    category: 'special',
    mood: '화려한 브라스 · 축하 차임벨',
    bpm: 152,
    leadInst: 'brass_bell',
    harmonyInst: 'musicbox',
    padInst: 'strings',
    arpInst: 'crystal',
    lead: [
      'C5', 'E5', 'G5', 'C6', null, 'G5', 'C6', null, 'D6', 'C6', 'B5', 'A5', 'G5', null, null, null,
      'A5', 'G5', 'F5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6', null, 'C6', null, 'C6', null, null, null,
    ],
    harmony: [
      'G4', 'C5', 'E5', 'G5', null, 'E5', 'G5', null, 'B5', 'A5', 'G5', 'F5', 'E5', null, null, null,
      'F5', 'E5', 'D5', 'C5', 'D5', 'E5', 'F5', 'G5', 'G5', null, 'E5', null, 'G5', null, null, null,
    ],
    pad: [
      ['C4', 'E4', 'G4'], null, null, null, null, null, null, null,
      ['G3', 'B3', 'D4'], null, null, null, null, null, null, null,
      ['F3', 'A3', 'C4'], null, null, null, null, null, null, null,
      ['C4', 'E4', 'G4'], null, null, null, null, null, null, null,
    ],
    arp: ['C4', 'E4', 'G4', 'C5', 'G3', 'B3', 'D4', 'G4', 'F3', 'A3', 'C4', 'F4', 'G3', 'B3', 'D4', 'G4'],
    bass: ['C3', null, 'G2', null, 'G2', null, 'B2', null, 'F2', null, 'G2', null, 'C3', null, 'C3', null],
    drums: ['C', null, 'H', null, 'S', null, 'H', null, 'K', 'K', 'H', null, 'S', 'S', 'K', 'O'],
  },

  ending_error404: {
    title: '💻 HTTP 404 : GLITCH FREEDOM (Secret 404)',
    category: 'special',
    mood: '몽환 사이버 글리치 · 자유의 칩튠',
    bpm: 140,
    leadInst: 'cyber',
    harmonyInst: 'musicbox',
    padInst: 'strings',
    arpInst: 'glitch',
    lead: [
      'E5', null, 'B5', 'Cs6', 'E6', null, 'Ds6', 'B5', 'Gs5', null, 'B5', 'Cs6', 'B5', null, null, null,
      'A5', null, 'Gs5', 'Fs5', 'E5', null, 'Fs5', 'Gs5', 'B5', null, 'E6', null, 'E6', null, null, null,
    ],
    pad: [
      ['E3', 'Gs3', 'B3'], null, null, null, null, null, null, null,
      ['Cs3', 'E3', 'Gs3'], null, null, null, null, null, null, null,
      ['A2', 'Cs3', 'E3'], null, null, null, null, null, null, null,
      ['B2', 'Ds3', 'Fs3'], null, null, null, null, null, null, null,
    ],
    arp: ['E4', 'Gs4', 'B4', 'E5', 'Cs4', 'E4', 'Gs4', 'Cs5', 'A3', 'Cs4', 'E4', 'A4', 'B3', 'Ds4', 'Fs4', 'B4'],
    bass: ['E2', null, 'B2', null, 'Cs2', null, 'Gs2', null, 'A2', null, 'E2', null, 'B2', null, 'Fs2', null],
    drums: ['C', null, 'H', null, 'S', null, 'H', 'K', 'K', null, 'H', null, 'S', null, 'O', null],
  },
};

export const BGM_CATALOG = Object.entries(TRACKS).map(([id, t]) => ({
  id,
  title: t.title || id,
  category: t.category || 'special',
  mood: t.mood || '고급 신스 OST',
  bpm: t.bpm,
}));

class UmrpgSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.bgmGain = null;
    this.echoSend = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    this.currentTrack = null;
    this.step = 0;
    this.timer = null;
    this.muted = false;
    this.bgmVolume = 0.28;
    this.sfxVolume = 0.4;
    this.activeVoices = 0;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Studio Master Chain: Compressor -> MasterGain -> Speakers!
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Dry BGM Bus
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmVolume;
      this.bgmGain.connect(this.compressor);

      // Lush Warm Echo / Spatial Delay Bus for Leads, Bells & Pads!
      this.echoSend = this.ctx.createGain();
      this.echoSend.gain.value = 0.26;
      const delay = this.ctx.createDelay(0.6);
      delay.delayTime.value = 0.21;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2400;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.28;
      this.echoSend.connect(delay);
      delay.connect(delayFilter);
      delayFilter.connect(feedback);
      feedback.connect(delay);
      delayFilter.connect(this.bgmGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.compressor);

      const length = this.ctx.sampleRate * 0.6;
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
    }
  }

  setBgmVolume(vol) {
    this.bgmVolume = Math.max(0.02, Math.min(0.6, Number(vol) || 0.28));
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
    }
  }

  getCurrentTrack() {
    return this.currentTrack;
  }

  // Rich Filtered Multi-Oscillator Instrument Synthesizer (with strict mobile WebAudio disconnect & voice cap!)
  playInstrument(freq, duration, inst = 'piano_bell', volume = 0.18, sendEcho = true) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !freq || this.activeVoices > 36) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    this.activeVoices += 1;
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, now);

    const oscs = [];
    if (inst === 'musicbox') {
      filter.frequency.setValueAtTime(5200, now);
      outGain.gain.linearRampToValueAtTime(volume, now + 0.006);
      outGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 1.65);
      const o1 = ctx.createOscillator();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(freq, now);
      const o2 = ctx.createOscillator();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(freq * 2, now);
      const g2 = ctx.createGain();
      g2.gain.value = 0.28;
      o1.connect(filter);
      o2.connect(g2);
      g2.connect(filter);
      oscs.push(o1, o2);
    } else if (inst === 'piano_bell') {
      filter.frequency.setValueAtTime(3400, now);
      filter.frequency.exponentialRampToValueAtTime(950, now + duration * 1.2);
      outGain.gain.linearRampToValueAtTime(volume, now + 0.01);
      outGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 1.35);
      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(freq, now);
      const o2 = ctx.createOscillator();
      o2.type = 'square';
      o2.frequency.setValueAtTime(freq, now);
      o2.detune.value = 5;
      const g2 = ctx.createGain();
      g2.gain.value = 0.34;
      o1.connect(filter);
      o2.connect(g2);
      g2.connect(filter);
      oscs.push(o1, o2);
    } else if (inst === 'brass_bell') {
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.linearRampToValueAtTime(3800, now + 0.045);
      filter.frequency.exponentialRampToValueAtTime(1400, now + duration * 1.25);
      outGain.gain.linearRampToValueAtTime(volume, now + 0.018);
      outGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 1.35);
      for (const det of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(freq, now);
        o.detune.value = det;
        o.connect(filter);
        oscs.push(o);
      }
    } else if (inst === 'crystal') {
      filter.frequency.setValueAtTime(4600, now);
      filter.frequency.exponentialRampToValueAtTime(1400, now + duration);
      outGain.gain.linearRampToValueAtTime(volume, now + 0.006);
      outGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 1.15);
      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(freq, now);
      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(freq * 1.5, now);
      const g2 = ctx.createGain();
      g2.gain.value = 0.16;
      o1.connect(filter);
      o2.connect(g2);
      g2.connect(filter);
      oscs.push(o1, o2);
    } else if (inst === 'cyber') {
      filter.frequency.setValueAtTime(4200, now);
      filter.frequency.exponentialRampToValueAtTime(1100, now + duration);
      filter.Q.value = 2.4;
      outGain.gain.linearRampToValueAtTime(volume, now + 0.008);
      outGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 1.2);
      for (const det of [-9, 9]) {
        const o = ctx.createOscillator();
        o.type = det < 0 ? 'square' : 'sawtooth';
        o.frequency.setValueAtTime(freq, now);
        o.detune.value = det;
        o.connect(filter);
        oscs.push(o);
      }
    } else if (inst === 'glitch') {
      filter.frequency.setValueAtTime(3600, now);
      filter.Q.value = 5.5;
      outGain.gain.linearRampToValueAtTime(volume, now + 0.004);
      outGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 1.05);
      const o1 = ctx.createOscillator();
      o1.type = 'sawtooth';
      o1.frequency.setValueAtTime(freq, now);
      o1.detune.value = (Math.random() - 0.5) * 28;
      const o2 = ctx.createOscillator();
      o2.type = 'square';
      o2.frequency.setValueAtTime(freq * 0.5, now);
      o1.connect(filter);
      o2.connect(filter);
      oscs.push(o1, o2);
    } else {
      // 'strings' | 'choir' warm lush orchestral pad!
      filter.frequency.setValueAtTime(inst === 'choir' ? 1450 : 1850, now);
      outGain.gain.linearRampToValueAtTime(volume, now + Math.min(0.18, duration * 0.25));
      outGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 1.15);
      for (const det of [-10, 10]) {
        const o = ctx.createOscillator();
        o.type = inst === 'choir' ? 'triangle' : 'sawtooth';
        o.frequency.setValueAtTime(freq, now);
        o.detune.value = det;
        o.connect(filter);
        oscs.push(o);
      }
    }

    filter.connect(outGain);
    outGain.connect(this.bgmGain);
    if (sendEcho && this.echoSend) outGain.connect(this.echoSend);

    const stopAt = now + duration * 1.7 + 0.04;
    const lastOsc = oscs[oscs.length - 1];
    if (lastOsc) {
      lastOsc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        try {
          for (const o of oscs) o.disconnect();
          filter.disconnect();
          outGain.disconnect();
        } catch { /* ignore */ }
      };
    } else {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }
    for (const o of oscs) {
      o.start(now);
      o.stop(stopAt);
    }
  }

  playPadChord(notes, duration, inst = 'strings', volume = 0.055) {
    if (!Array.isArray(notes) || notes.length === 0) return;
    const perNote = volume / Math.max(1, Math.sqrt(notes.length));
    for (const n of notes) {
      if (NOTE_FREQ[n]) {
        this.playInstrument(NOTE_FREQ[n], duration, inst, perNote, true);
      }
    }
  }

  playBass(freq, duration, volume = 0.28) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !freq) return;
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Punchy sub-sine + warm triangle harmonics
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, now);
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq * 2, now);
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.3;

    sub.connect(filter);
    body.connect(bodyGain);
    bodyGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);

    sub.onended = () => {
      try { sub.disconnect(); body.disconnect(); bodyGain.disconnect(); filter.disconnect(); gain.disconnect(); } catch { /* ignore */ }
    };
    sub.start(now);
    body.start(now);
    sub.stop(now + duration + 0.02);
    body.stop(now + duration + 0.02);
  }

  playTone(freq, duration, type = 'square', volume = 0.25, dest = null, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !freq) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(dest || this.bgmGain);
    osc.onended = () => {
      try { osc.disconnect(); gain.disconnect(); } catch { /* ignore */ }
    };
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  playNoise(duration, volume = 0.2, highpass = 1200, dest = null) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this.noiseBuffer) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest || this.bgmGain);
    src.onended = () => {
      try { src.disconnect(); filter.disconnect(); gain.disconnect(); } catch { /* ignore */ }
    };
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  playBgm(trackName) {
    if (this.currentTrack === trackName && this.timer) return;
    this.stopBgm();
    if (!trackName || !TRACKS[trackName]) return;
    this.currentTrack = trackName;
    this.step = 0;

    const track = TRACKS[trackName];
    const stepMs = (60 / track.bpm / 4) * 1000;

    const tick = () => {
      if (this.currentTrack !== trackName) return;
      if (!this.muted && this.ctx && this.ctx.state === 'running') {
        const i = this.step % track.lead.length;
        const leadNote = track.lead[i];
        const harmNote = track.harmony ? track.harmony[this.step % track.harmony.length] : null;
        const padChord = track.pad ? track.pad[this.step % track.pad.length] : null;
        const arpNote = track.arp ? track.arp[this.step % track.arp.length] : null;
        const bassNote = track.bass ? track.bass[this.step % track.bass.length] : null;
        const drum = track.drums ? track.drums[this.step % track.drums.length] : null;
        const dur = stepMs / 1000;

        if (leadNote && NOTE_FREQ[leadNote]) {
          this.playInstrument(NOTE_FREQ[leadNote], dur * 1.45, track.leadInst || 'piano_bell', 0.19, true);
        }
        if (harmNote && NOTE_FREQ[harmNote]) {
          this.playInstrument(NOTE_FREQ[harmNote], dur * 1.3, track.harmonyInst || 'musicbox', 0.095, true);
        }
        if (padChord && Array.isArray(padChord)) {
          this.playPadChord(padChord, dur * 7.6, track.padInst || 'strings', 0.068);
        }
        if (arpNote && NOTE_FREQ[arpNote]) {
          this.playInstrument(NOTE_FREQ[arpNote], dur * 0.85, track.arpInst || 'crystal', 0.065, false);
        }
        if (bassNote && NOTE_FREQ[bassNote]) {
          this.playBass(NOTE_FREQ[bassNote], dur * 1.6, 0.28);
        }

        if (drum === 'K') {
          this.playTone(150, 0.11, 'sine', 0.34, this.bgmGain, 38);
        } else if (drum === 'S') {
          this.playNoise(0.095, 0.16, 1500, this.bgmGain);
          this.playTone(195, 0.065, 'triangle', 0.14, this.bgmGain, 92);
        } else if (drum === 'H') {
          this.playNoise(0.032, 0.055, 6200, this.bgmGain);
        } else if (drum === 'O') {
          this.playNoise(0.11, 0.075, 5000, this.bgmGain);
        } else if (drum === 'C') {
          this.playTone(155, 0.12, 'sine', 0.34, this.bgmGain, 40);
          this.playNoise(0.26, 0.11, 3800, this.bgmGain);
        }
      }
      this.step += 1;
    };

    tick();
    this.timer = setInterval(tick, stepMs);
  }

  stopBgm() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.currentTrack = null;
  }

  sfx(name) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    switch (name) {
      case 'jump':
        this.playTone(260, 0.11, 'square', 0.24, this.sfxGain, 540);
        break;
      case 'doubleJump':
        this.playTone(430, 0.12, 'square', 0.26, this.sfxGain, 860);
        break;
      case 'dash':
        this.playNoise(0.11, 0.28, 900, this.sfxGain);
        this.playTone(580, 0.1, 'sawtooth', 0.2, this.sfxGain, 220);
        break;
      case 'bounce':
        this.playTone(190, 0.18, 'triangle', 0.35, this.sfxGain, 660);
        break;
      case 'alert':
        this.playTone(880, 0.08, 'square', 0.3, this.sfxGain);
        setTimeout(() => this.playTone(1320, 0.16, 'square', 0.32, this.sfxGain), 75);
        break;
      case 'mercy':
        [523, 659, 784, 1046, 1318].forEach((f, idx) =>
          setTimeout(() => this.playTone(f, 0.22, 'triangle', 0.3, this.sfxGain), idx * 70)
        );
        break;
      case 'shieldBlock':
        this.playTone(920, 0.07, 'triangle', 0.32, this.sfxGain, 1400);
        this.playNoise(0.04, 0.2, 2600, this.sfxGain);
        break;
      case 'gravityFlip':
        this.playTone(220, 0.2, 'sawtooth', 0.25, this.sfxGain, 760);
        break;
      case 'switch':
        this.playTone(520, 0.07, 'square', 0.25, this.sfxGain);
        setTimeout(() => this.playTone(780, 0.12, 'square', 0.25, this.sfxGain), 65);
        break;
      case 'chest':
        [523, 659, 784, 1046].forEach((f, idx) =>
          setTimeout(() => this.playTone(f, 0.13, 'square', 0.24, this.sfxGain), idx * 75)
        );
        break;
      case 'relic':
        [440, 554, 659, 880, 1108, 1318].forEach((f, idx) =>
          setTimeout(() => this.playTone(f, 0.2, 'square', 0.28, this.sfxGain), idx * 85)
        );
        break;
      case 'save':
        [587, 740, 880, 1174].forEach((f, idx) =>
          setTimeout(() => this.playTone(f, 0.16, 'triangle', 0.32, this.sfxGain), idx * 90)
        );
        break;
      case 'menuMove':
        this.playTone(460, 0.04, 'square', 0.15, this.sfxGain);
        break;
      case 'menuSelect':
        this.playTone(620, 0.07, 'square', 0.22, this.sfxGain, 820);
        break;
      case 'attackHit':
        this.playNoise(0.09, 0.3, 600, this.sfxGain);
        this.playTone(220, 0.11, 'sawtooth', 0.28, this.sfxGain, 80);
        break;
      case 'attackCrit':
        this.playNoise(0.14, 0.36, 500, this.sfxGain);
        this.playTone(880, 0.16, 'square', 0.32, this.sfxGain, 260);
        setTimeout(() => this.playTone(1174, 0.16, 'square', 0.28, this.sfxGain), 70);
        break;
      case 'playerHurt':
        this.playNoise(0.14, 0.34, 400, this.sfxGain);
        this.playTone(170, 0.18, 'sawtooth', 0.32, this.sfxGain, 65);
        break;
      case 'graze':
        this.playTone(980, 0.05, 'triangle', 0.22, this.sfxGain, 1320);
        break;
      case 'heal':
        [523, 659, 784].forEach((f, idx) =>
          setTimeout(() => this.playTone(f, 0.11, 'triangle', 0.28, this.sfxGain), idx * 65)
        );
        break;
      case 'modeShift':
        this.playTone(320, 0.22, 'sawtooth', 0.26, this.sfxGain, 960);
        break;
      case 'laser':
        this.playTone(760, 0.16, 'sawtooth', 0.24, this.sfxGain, 180);
        break;
      case 'blip':
        this.playTone(360 + Math.random() * 50, 0.028, 'square', 0.1, this.sfxGain);
        break;
      case 'blip_hero':
        this.playTone(430 + Math.random() * 35, 0.03, 'square', 0.12, this.sfxGain);
        break;
      case 'blip_mom':
        this.playTone(540 + Math.random() * 25, 0.032, 'triangle', 0.16, this.sfxGain);
        break;
      case 'blip_villain':
        this.playTone(138 + Math.random() * 18, 0.045, 'sawtooth', 0.15, this.sfxGain);
        break;
      default:
        break;
    }
  }

  /**
   * 캐릭터별 고유 말소리 블립 (레트로 RPG 보이스 합성 — 캐릭터마다 음색·음높이·억양이 다름!)
   */
  playVoiceBlip(portraitId = 'default') {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const id = String(portraitId || 'default');
    const r = Math.random();
    if (id === 'hero') {
      // 리키: 밝고 활기찬 소년 스퀘어 보이스
      this.playTone(435 + r * 42, 0.036, 'square', 0.11, this.sfxGain, 470 + r * 30);
    } else if (id === 'ally_mage' || id === 'mage') {
      // 류나: 맑고 영롱한 별빛 플루트/사인 고음 보이스
      this.playTone(690 + r * 70, 0.045, 'triangle', 0.14, this.sfxGain, 760 + r * 45);
    } else if (id === 'ally_archer' || id === 'archer') {
      // 카이: 경쾌하고 통통 튀는 거울 신스 보이스
      this.playTone(540 + r * 65, 0.032, 'sawtooth', 0.09, this.sfxGain, 620 + r * 40);
    } else if (id === 'ally_glitch' || id === 'glitch') {
      // ERR-00: 치직거리는 디지털 오류 이중 비프음!
      const f = 190 + r * 740;
      this.playTone(f, 0.03, 'square', 0.1, this.sfxGain, f > 500 ? f * 0.55 : f * 1.65);
    } else if (id === 'tv_host' || id === 'tv_host_boss') {
      // 📺 비전(VISION-TV): 쇼타임 TV MC 특유의 톡톡 튀는 브라스 치르프 보이스!
      const f = 370 + Math.floor(r * 4) * 52;
      this.playTone(f, 0.042, 'sawtooth', 0.12, this.sfxGain, f * 1.22);
    } else if (id === 'mom') {
      // 엄마: 따뜻하고 부드러운 중저음 트라이앵글 보이스
      this.playTone(515 + r * 30, 0.042, 'triangle', 0.15, this.sfxGain, 490 + r * 20);
    } else if (id === 'mom_boss' || id === 'villain' || id === 'omega_villain') {
      // 괴한 / 최종 보스: 낮고 위협적인 톱니파 보이스
      this.playTone(135 + r * 28, 0.052, 'sawtooth', 0.14, this.sfxGain, 110 + r * 20);
    } else if (id === 'mana_entity') {
      // 마력: 신비롭게 울리는 종소리 사인파
      this.playTone(820 + r * 90, 0.055, 'sine', 0.13, this.sfxGain, 880 + r * 60);
    } else if (id === 'shopkeeper') {
      // 미스터 별빛: 유쾌한 마림바풍 중저음
      this.playTone(275 + r * 35, 0.04, 'triangle', 0.14, this.sfxGain, 310 + r * 25);
    } else if (id === 'shadow_self') {
      // 거울 속 나: 메아리치는 뒤틀린 저음
      this.playTone(205 + r * 30, 0.046, 'square', 0.11, this.sfxGain, 175);
    } else if (id === 'npc_cat') {
      // 고양이: 냐옹~ 올라가는 고음 사인파
      this.playTone(620 + r * 40, 0.048, 'sine', 0.12, this.sfxGain, 840);
    } else if (id === 'npc_robot') {
      // 로봇: 삐빅 전자음
      this.playTone(720 + Math.floor(r * 3) * 140, 0.028, 'square', 0.1, this.sfxGain);
    } else {
      this.playTone(355 + r * 55, 0.032, 'square', 0.1, this.sfxGain);
    }
  }
}

export const soundEngine = new UmrpgSoundEngine();
