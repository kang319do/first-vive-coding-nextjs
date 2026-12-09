/**
 * AU 샌즈 멀티버스 보스전 — 웹 검색 기반 정통 원곡 키(Key)·BPM·대표 멜로디 모티프 WebAudio OST 엔진
 * - 16분음표 그리드(stepsPerBeat = 4)로 정확한 원곡 리듬과 멜로디 간격 구현
 * - 라스트 브레스 3페이즈 개별 곡 전환(P1 Not A Slacker → P2 The Slaughter Continues 152BPM Am → P3 An Enigmatic Encounter 164BPM Cm+가스터)
 * - 불신(Interstellar Retribution G#m 144BPM), 배드타임 트리오(Triple The Threat C#m 140BPM),
 *   잉크(Tokyovania Dm/D#m 186BPM), 스왑(Mweh Heh Heh C 150BPM), 에러(Errorlovania Dm 136BPM),
 *   더스트트러스트(Maniac's Revenge Bm 140BPM), 나이트메어(Black Apple Am 105BPM) 등 12종 + 페이즈 곡 수록!
 */

const NOTE_FREQ = (() => {
  const sharp = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
  const flat = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const map = {};
  for (let midi = 33; midi <= 96; midi++) {
    const f = +(440 * Math.pow(2, (midi - 69) / 12)).toFixed(2);
    const oct = Math.floor(midi / 12) - 1;
    const i = midi % 12;
    map[`${sharp[i]}${oct}`] = f;
    map[`${flat[i]}${oct}`] = f;
  }
  return map;
})();

const AU_THEMES = {
  // 1. 불신 파피루스 — Interstellar Retribution (G# minor, 144 BPM · 6-5-6-676-6-6 / 4-8-7-6-7-6 / 5-8-8-7-6 모티프!)
  disbelief: {
    bpm: 144,
    stepsPerBeat: 4,
    leadInst: 'guitar_sq',
    harmInst: 'bell',
    lead: [
      // Phrase 1: G# minor iconic Interstellar Retribution motif (6-5-6-6-7-6-6-6)
      'Gs5', null, 'Fs5', null, 'Gs5', null, 'Gs5', 'As5', 'Gs5', null, 'Gs5', null, 'Gs5', null, null, null,
      // Phrase 2: (4-8-7-6-7-6)
      'E5', null, 'B5', null, 'As5', null, 'Gs5', null, 'As5', null, 'Gs5', null, 'Fs5', null, null, null,
      // Phrase 3: (5-8-8-7-6) + Bonetrousle heroic turn
      'Fs5', null, 'B5', null, 'B5', null, 'As5', null, 'Gs5', null, 'Fs5', 'Gs5', 'As5', null, 'Ds5', null,
      // Phrase 4: High dramatic G#m answer (3-8-7-6-7-6 / 6-6-6-5-5-6)
      'Ds5', null, 'B5', null, 'As5', null, 'Gs5', 'As5', 'Gs5', null, 'Gs5', 'Fs5', 'Fs5', 'Gs5', 'Fs5', null,
    ],
    harmony: [
      'Ds5', null, 'Cs5', null, 'Ds5', null, 'Ds5', null, 'Ds5', null, 'B4', null, 'Ds5', null, null, null,
      'B4', null, 'Gs5', null, 'Fs5', null, 'E5', null, 'Fs5', null, 'Ds5', null, 'Cs5', null, null, null,
      'Cs5', null, 'Fs5', null, 'Fs5', null, 'E5', null, 'Ds5', null, 'Cs5', null, 'Fs5', null, 'B4', null,
      'B4', null, 'Gs5', null, 'Fs5', null, 'E5', null, 'Ds5', null, 'Ds5', null, 'Cs5', null, 'B4', null,
    ],
    arp: ['Gs3', 'B3', 'Ds4', 'Gs4', 'E3', 'Gs3', 'B3', 'E4', 'Fs3', 'As3', 'Cs4', 'Fs4', 'Ds3', 'Fs3', 'As3', 'Ds4'],
    bass: ['Gs2', null, 'Gs2', 'Ds3', 'E2', null, 'E2', 'B2', 'Fs2', null, 'Fs2', 'Cs3', 'Ds2', 'Ds2', 'Fs2', 'Gs2'],
    drums: ['K', 'H', 'H', 'H', 'S', 'H', 'K', 'H', 'K', 'K', 'H', 'H', 'S', 'H', 'K', 'O'],
  },

  // 2A. 라스트 브레스 Phase 1 — Not A Slacker Anymore (D minor, 134 BPM · 정통 메갈로 16분음표 리프!)
  last_breath: {
    bpm: 134,
    stepsPerBeat: 4,
    leadInst: 'guitar_sq',
    harmInst: 'chip_sq',
    lead: [
      'D4', 'D4', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'C4', 'C4', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'B3', 'B3', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'Bb3', 'Bb3', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
    ],
    harmony: [
      'D5', 'D5', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
      'C5', 'C5', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
      'B4', 'B4', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
      'Bb4', 'Bb4', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
    ],
    arp: ['D3', 'A3', 'F3', 'A3', 'C3', 'G3', 'E3', 'G3', 'B2', 'G3', 'D3', 'G3', 'Bb2', 'F3', 'D3', 'F3'],
    bass: ['D2', null, 'D2', null, 'C2', null, 'C2', null, 'B1', null, 'B1', null, 'Bb1', null, 'A1', null],
    drums: ['K', null, 'H', null, 'S', null, 'H', 'K', 'K', null, 'H', null, 'S', null, 'K', 'H'],
  },

  // 2B. 라스트 브레스 Phase 2 — The Slaughter Continues (A minor, 152 BPM · 비장한 Am 오르간·기타!)
  last_breath_p2: {
    bpm: 152,
    stepsPerBeat: 4,
    leadInst: 'organ_lead',
    harmInst: 'guitar_sq',
    lead: [
      'A4', 'A4', 'A5', null, 'E5', null, null, 'Ds5', null, 'D5', null, 'C5', null, 'A4', 'C5', 'D5',
      'G4', 'G4', 'A5', null, 'E5', null, null, 'Ds5', null, 'D5', null, 'C5', null, 'A4', 'C5', 'D5',
      'F4', 'F4', 'A5', null, 'E5', null, 'G5', 'F5', 'E5', 'D5', 'C5', 'B4', 'C5', 'D5', 'E5', null,
      'E5', null, 'A5', null, 'B5', 'C6', 'B5', 'A5', 'Gs5', null, 'E5', null, 'B5', null, 'Gs5', null,
    ],
    harmony: [
      'E4', null, 'C5', null, 'B4', null, 'A4', null, 'A4', null, 'E4', null, 'C5', null, 'B4', null,
      'D4', null, 'B4', null, 'A4', null, 'G4', null, 'G4', null, 'D4', null, 'B4', null, 'A4', null,
      'C4', null, 'A4', null, 'G4', null, 'F4', null, 'E4', null, 'A4', null, 'G4', null, 'E4', null,
      'B4', null, 'E5', null, 'Gs5', null, 'E5', null, 'E5', null, 'B4', null, 'Gs4', null, 'E4', null,
    ],
    arp: ['A3', 'C4', 'E4', 'A4', 'G3', 'B3', 'D4', 'G4', 'F3', 'A3', 'C4', 'F4', 'E3', 'Gs3', 'B3', 'E4'],
    bass: ['A2', 'A2', 'A3', 'A2', 'G2', 'G2', 'G3', 'G2', 'F2', 'F2', 'F3', 'F2', 'E2', 'E2', 'E3', 'E2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'S', 'K', 'S', 'O'],
  },

  // 2C. 라스트 브레스 Phase 3 — An Enigmatic Encounter (C minor, 164 BPM · 가스터 4음 테마 + 광폭 16분음표!)
  last_breath_p3: {
    bpm: 164,
    stepsPerBeat: 4,
    leadInst: 'organ_lead',
    harmInst: 'metal_saw',
    lead: [
      // Haunting Gaster's Theme 4-note motif in C minor (C-D-Eb-C / G-F-Eb-D)
      'C5', 'D5', 'Eb5', 'C5', 'C5', 'D5', 'Eb5', 'G5', 'Ab5', 'G5', 'F5', 'Eb5', 'D5', 'C5', 'B4', 'G4',
      'C5', 'C5', 'C6', null, 'G5', null, 'Fs5', null, 'F5', null, 'Eb5', null, 'C5', 'Eb5', 'F5', null,
      'Ab5', 'G5', 'F5', 'Eb5', 'F5', 'G5', 'Ab5', 'Bb5', 'C6', 'Bb5', 'Ab5', 'G5', 'F5', 'Eb5', 'D5', 'C5',
      'G5', 'Fs5', 'G5', 'C6', 'B5', 'C6', 'D6', 'Eb6', 'D6', 'C6', 'B5', 'G5', 'C6', null, 'G5', null,
    ],
    harmony: [
      'C4', 'D4', 'Eb4', 'C4', 'Ab3', 'Bb3', 'C4', 'Ab3', 'F3', 'G3', 'Ab3', 'F3', 'G3', 'A3', 'B3', 'G3',
      'G4', 'G4', 'G5', null, 'Eb5', null, 'D5', null, 'C5', null, 'Bb4', null, 'G4', 'Bb4', 'C5', null,
      'Eb5', null, 'C5', null, 'D5', null, 'Eb5', null, 'Ab5', null, 'F5', null, 'D5', null, 'B4', null,
      'D5', null, 'G5', null, 'G5', null, 'B5', null, 'G5', null, 'D5', null, 'G5', null, 'B4', null,
    ],
    arp: ['C4', 'Eb4', 'G4', 'C5', 'Ab3', 'C4', 'Eb4', 'Ab4', 'F3', 'Ab3', 'C4', 'F4', 'G3', 'B3', 'D4', 'G4'],
    bass: ['C2', 'C3', 'C2', 'C3', 'Ab2', 'Ab2', 'F2', 'F2', 'G2', 'G3', 'G2', 'G3', 'C2', 'G2', 'B2', 'G2'],
    drums: ['K', 'K', 'S', 'K', 'K', 'K', 'S', 'K', 'K', 'K', 'S', 'K', 'S', 'S', 'K', 'O'],
  },

  // 3. 배드 타임 트리오 — Triple The Threat (C# minor, 140 BPM · 메갈로 + 스왑 본트루슬 + 시프트 차라 3인 메들리!)
  bad_time_trio: {
    bpm: 140,
    stepsPerBeat: 4,
    leadInst: 'guitar_sq',
    harmInst: 'chip_sq',
    lead: [
      // Bar 1: Classic Sans (Megalovania in C# minor!)
      'Cs4', 'Cs4', 'Cs5', null, 'Gs4', null, null, 'G4', null, 'Fs4', null, 'E4', null, 'Cs4', 'E4', 'Fs4',
      // Bar 2: Continuation in B -> A
      'B3', 'B3', 'Cs5', null, 'Gs4', null, null, 'G4', null, 'Fs4', null, 'E4', null, 'Cs4', 'E4', 'Fs4',
      // Bar 3: Underswap Sans (Bonetrousle / Mweh Heh Heh motif in C# minor!)
      'Gs5', null, 'Gs5', 'Fs5', 'E5', 'Ds5', 'E5', 'Fs5', 'Gs5', null, 'A5', null, 'Gs5', 'Fs5', 'E5', null,
      // Bar 4: Storyshift Chara (Sharp high harpsichord-synth slash run!)
      'Cs6', 'B5', 'A5', 'Gs5', 'Fs5', 'E5', 'Ds5', 'Cs5', 'Ds5', 'E5', 'Fs5', 'Gs5', 'A5', 'Gs5', 'Fs5', 'Ds5',
    ],
    harmony: [
      'Cs5', 'Cs5', 'Cs6', null, 'Gs5', null, null, 'G5', null, 'Fs5', null, 'E5', null, 'Cs5', 'E5', 'Fs5',
      'B4', 'B4', 'Cs6', null, 'Gs5', null, null, 'G5', null, 'Fs5', null, 'E5', null, 'Cs5', 'E5', 'Fs5',
      'E5', null, 'E5', null, 'Cs5', null, 'Ds5', null, 'E5', null, 'Fs5', null, 'E5', null, 'Cs5', null,
      'Gs5', null, 'E5', null, 'Cs5', null, 'B4', null, 'B4', null, 'Ds5', null, 'Fs5', null, 'B4', null,
    ],
    arp: ['Cs4', 'E4', 'Gs4', 'Cs5', 'B3', 'Ds4', 'Fs4', 'B4', 'A3', 'Cs4', 'E4', 'A4', 'Gs3', 'C4', 'Ds4', 'Gs4'],
    bass: ['Cs2', 'Cs3', 'Cs2', 'Cs3', 'B1', 'B2', 'B1', 'B2', 'A1', 'A2', 'A1', 'A2', 'Gs1', 'Gs2', 'Gs1', 'Ds2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'K', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'O'],
  },

  // 4. 잉크 샌즈 — Tokyovania (D# minor / D minor, 186 BPM · SharaX 정통 D4-D4-D5-A4-G#4-G4-F4-D4-F4-G4 → C#4-C#4-D5!)
  ink: {
    bpm: 186,
    stepsPerBeat: 2,
    leadInst: 'chip_sq',
    harmInst: 'bell',
    lead: [
      // Exact SharaX Tokyovania Phrase 1 (D minor / bright electro)
      'D5', 'D5', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
      // Exact SharaX Tokyovania Phrase 2 (C#4 shift!)
      'Cs5', 'Cs5', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
      // Phrase 3: SharaX soaring electro-strings chorus!
      'C5', 'C5', 'D6', null, 'A5', null, 'Bb5', 'A5', 'G5', null, 'F5', 'E5', 'F5', null, 'A5', null,
      'Bb5', 'A5', 'G5', 'F5', 'E5', 'F5', 'G5', 'A5', 'D6', null, 'C6', 'Bb5', 'A5', null, 'E5', null,
    ],
    harmony: [
      'A4', null, 'F5', null, 'E5', null, 'D5', null, 'D5', null, 'C5', null, 'A4', null, 'C5', null,
      'A4', null, 'E5', null, 'Cs5', null, 'A4', null, 'G4', null, 'A4', null, 'Cs5', null, 'E5', null,
      'G4', null, 'A5', null, 'F5', null, 'G5', null, 'E5', null, 'D5', null, 'C5', null, 'F5', null,
      'G5', null, 'F5', null, 'Cs5', null, 'E5', null, 'A5', null, 'G5', null, 'F5', null, 'Cs5', null,
    ],
    arp: ['D4', 'F4', 'A4', 'D5', 'Cs4', 'E4', 'A4', 'Cs5', 'C4', 'E4', 'G4', 'C5', 'Bb3', 'D4', 'F4', 'A4'],
    bass: ['D2', 'D3', 'D2', 'F2', 'Cs2', 'Cs3', 'Cs2', 'E2', 'C2', 'C3', 'C2', 'G2', 'Bb2', 'Bb2', 'A2', 'E2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'H', 'S', 'H', 'K', 'K', 'S', 'O'],
  },

  // 5. 프레시 샌즈 — 90s Radical Funk (G minor, 128 BPM · 90년대 펑크 슬랩 베이스 & 브라스!)
  fresh: {
    bpm: 128,
    stepsPerBeat: 4,
    leadInst: 'funk_brass',
    harmInst: 'bell',
    lead: [
      'G5', null, 'G5', 'Bb5', 'C6', null, 'Bb5', 'G5', 'F5', null, 'G5', null, 'D5', null, 'F5', null,
      'G5', 'G5', 'G6', null, 'D6', null, 'Cs6', 'C6', 'Bb5', 'G5', 'Bb5', 'C6', 'D6', null, 'Bb5', null,
      'C6', null, 'D6', 'Eb6', 'D6', 'C6', 'Bb5', 'G5', 'F5', 'G5', 'Bb5', 'G5', 'D5', null, 'F5', null,
      'G5', null, 'Bb5', null, 'C6', 'D6', 'F6', 'D6', 'C6', 'Bb5', 'G5', 'F5', 'G5', null, null, null,
    ],
    harmony: [
      'D5', null, 'D5', 'F5', 'G5', null, 'F5', 'D5', 'C5', null, 'D5', null, 'Bb4', null, null, null,
      'D5', null, 'Bb5', null, 'A5', null, 'G5', null, 'F5', null, 'G5', null, 'Bb5', null, 'G5', null,
      'G5', null, 'Bb5', null, 'Bb5', null, 'G5', null, 'C5', null, 'F5', null, 'Bb4', null, null, null,
      'D5', null, 'F5', null, 'G5', null, 'Bb5', null, 'A5', null, 'F5', null, 'D5', null, null, null,
    ],
    arp: ['G4', 'Bb4', 'D5', 'F5', 'C4', 'Eb4', 'G4', 'Bb4', 'F4', 'A4', 'C5', 'Eb5', 'D4', 'F4', 'A4', 'C5'],
    bass: ['G2', null, 'G3', 'F2', 'G2', null, 'Bb2', 'C3', 'C2', null, 'C3', 'Bb2', 'D2', 'F2', 'G2', 'D2'],
    drums: ['K', null, 'H', 'K', 'S', null, 'H', 'O', 'K', 'K', 'H', null, 'S', 'H', 'K', 'H'],
  },

  // 6. 더스트 트러스트 — Maniac's Revenge (B minor / F# minor, 140 BPM · 16분음표 광폭 본트루슬×스푹튠×더미!)
  dusttrust: {
    bpm: 140,
    stepsPerBeat: 4,
    leadInst: 'metal_saw',
    harmInst: 'guitar_sq',
    lead: [
      // Frantic twisted Bonetrousle/Maniac's Revenge 16th-note attack in B minor!
      'B4', 'B4', 'B5', 'Fs5', 'F5', 'E5', 'D5', 'B4', 'D5', 'E5', 'Fs5', 'A5', 'B5', 'A5', 'Fs5', 'E5',
      'G4', 'G4', 'B5', 'Fs5', 'F5', 'E5', 'D5', 'Cs5', 'D5', 'E5', 'Fs5', 'G5', 'Fs5', 'E5', 'D5', 'Cs5',
      // Twisted Spooktune / Dummy chromatic manic cascade!
      'B5', 'As5', 'B5', 'D6', 'Cs6', 'B5', 'A5', 'G5', 'Fs5', 'G5', 'A5', 'B5', 'Cs6', 'B5', 'A5', 'Fs5',
      'G5', 'Fs5', 'E5', 'D5', 'Cs5', 'D5', 'E5', 'Fs5', 'As5', 'B5', 'Cs6', 'D6', 'Fs6', 'D6', 'B5', 'Fs5',
    ],
    harmony: [
      'Fs4', null, 'D5', null, 'Cs5', null, 'B4', null, 'B4', null, 'D5', null, 'Fs5', null, 'D5', null,
      'D4', null, 'D5', null, 'Cs5', null, 'B4', null, 'A4', null, 'D5', null, 'Cs5', null, 'As4', null,
      'Fs5', null, 'Fs5', null, 'A5', null, 'Fs5', null, 'D5', null, 'Fs5', null, 'A5', null, 'D5', null,
      'E5', null, 'B4', null, 'As4', null, 'Cs5', null, 'Fs5', null, 'As5', null, 'B5', null, 'Fs5', null,
    ],
    arp: ['B3', 'D4', 'Fs4', 'B4', 'G3', 'B3', 'D4', 'G4', 'E3', 'G3', 'B3', 'E4', 'Fs3', 'As3', 'Cs4', 'Fs4'],
    bass: ['B1', 'B1', 'B2', 'B1', 'G1', 'G1', 'G2', 'G1', 'E2', 'E2', 'E2', 'D2', 'Fs2', 'Fs2', 'Fs2', 'Cs2'],
    drums: ['K', 'K', 'S', 'K', 'K', 'K', 'S', 'K', 'K', 'K', 'S', 'K', 'S', 'S', 'K', 'O'],
  },

  // 7. 더스트더스트 — Obsessed Monster / Omnicide (C# minor, 176 BPM · 육중한 이중 먼지 메탈!)
  dustdust: {
    bpm: 176,
    stepsPerBeat: 2,
    leadInst: 'metal_saw',
    harmInst: 'organ_lead',
    lead: [
      'Cs5', 'Cs5', 'Cs6', null, 'Gs5', null, 'G5', null, 'Fs5', null, 'E5', null, 'Cs5', 'E5', 'Fs5', null,
      'B4', 'B4', 'Cs6', null, 'Gs5', null, 'G5', null, 'Fs5', null, 'E5', null, 'Ds5', 'E5', 'Fs5', null,
      'A5', 'Gs5', 'Fs5', 'E5', 'Fs5', 'Gs5', 'A5', 'B5', 'Cs6', 'B5', 'A5', 'Gs5', 'Fs5', 'E5', 'Ds5', 'Cs5',
      'Gs5', 'Gs5', 'A5', 'Gs5', 'Fs5', 'E5', 'Ds5', 'Cs5', 'C5', 'Ds5', 'Gs5', 'C6', 'Gs5', null, 'Ds5', null,
    ],
    harmony: [
      'Gs4', null, 'E5', null, 'Ds5', null, 'Cs5', null, 'B4', null, 'A4', null, 'Gs4', null, 'B4', null,
      'Fs4', null, 'E5', null, 'Ds5', null, 'Cs5', null, 'B4', null, 'A4', null, 'Gs4', null, 'B4', null,
      'E5', null, 'Cs5', null, 'Ds5', null, 'E5', null, 'Gs5', null, 'E5', null, 'Cs5', null, 'A4', null,
      'Ds5', null, 'E5', null, 'Cs5', null, 'Gs4', null, 'Gs4', null, 'C5', null, 'Ds5', null, 'C5', null,
    ],
    arp: ['Cs4', 'E4', 'Gs4', 'Cs5', 'A3', 'Cs4', 'E4', 'A4', 'B3', 'Ds4', 'Fs4', 'B4', 'Gs3', 'C4', 'Ds4', 'Gs4'],
    bass: ['Cs2', 'Cs2', 'Cs3', 'Cs2', 'A2', 'A2', 'A2', 'E2', 'B2', 'B2', 'B2', 'Fs2', 'Gs2', 'Gs2', 'Gs2', 'Ds2'],
    drums: ['K', 'K', 'S', 'H', 'K', 'K', 'S', 'K', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'O'],
  },

  // 8. 에러 샌즈 — Errorlovania (D minor, 136 BPM · 원곡 D4-D4-D5-A4-G#4-G4-F4-D4-F4-G4 + 글리치 스킵!)
  error: {
    bpm: 136,
    stepsPerBeat: 4,
    leadInst: 'glitch_sq',
    harmInst: 'chip_sq',
    glitchChance: 0.25,
    lead: [
      'D4', 'D4', 'D5', 'Ds5', 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', 'E4', 'D4', 'F4', 'G4',
      'C4', 'C4', 'D5', null, 'A4', 'As4', null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'B3', 'B3', 'D5', null, 'A4', null, 'Gs4', 'A4', 'G4', null, 'F4', 'G4', 'A4', 'Bb4', 'A4', 'G4',
      'Bb3', 'Bb3', 'D5', 'Cs5', 'A4', null, 'Gs4', 'G4', 'F4', 'E4', 'Ds4', 'D4', 'Cs4', 'E4', 'A4', null,
    ],
    harmony: [
      'A4', null, 'A5', null, 'F5', null, 'E5', null, 'D5', null, 'C5', null, 'A4', null, 'D5', null,
      'G4', null, 'A5', null, 'F5', null, 'E5', null, 'D5', null, 'Bb4', null, 'A4', null, 'Cs5', null,
      'F4', null, 'Bb5', null, 'F5', null, 'D5', null, 'D5', null, 'F5', null, 'E5', null, 'Cs5', null,
      'E4', null, 'A5', null, 'E5', null, 'Cs5', null, 'A4', null, 'Cs5', null, 'E5', null, 'A5', null,
    ],
    arp: ['D4', 'Ds4', 'A4', 'D5', 'C4', 'E4', 'Gs4', 'C5', 'Bb3', 'D4', 'Fs4', 'Bb4', 'A3', 'Cs4', 'G4', 'A4'],
    bass: ['D2', null, 'D3', 'Ds2', 'C2', null, 'C3', 'B2', 'Bb2', null, 'Bb2', 'A2', 'A2', 'Cs2', 'E2', 'G2'],
    drums: ['K', 'S', 'H', 'K', 'S', 'K', 'H', 'S', 'K', 'H', 'S', 'K', 'S', 'H', 'K', 'S'],
  },

  // 8B. 에러 샌즈 Phase 3 — ANTI-VOID COLLAPSE (D minor, 168 BPM · 초고속 3페이즈 시스템 삭제 글리치코어!)
  error_p3: {
    bpm: 168,
    stepsPerBeat: 4,
    leadInst: 'metal_saw',
    harmInst: 'glitch_sq',
    glitchChance: 0.38,
    lead: [
      'D5', 'Ds5', 'D6', 'Cs6', 'A5', 'Gs5', 'G5', 'F5', 'D5', 'F5', 'G5', 'Gs5', 'A5', 'C6', 'D6', null,
      'C5', 'Cs5', 'D6', 'Cs6', 'A5', 'As5', 'G5', 'F5', 'E5', 'F5', 'G5', 'A5', 'Cs6', 'A5', 'E5', null,
      'Bb4', 'B4', 'D6', 'C6', 'Bb5', 'A5', 'G5', 'F5', 'G5', 'A5', 'Bb5', 'C6', 'D6', 'E6', 'F6', 'E6',
      'D6', 'Cs6', 'C6', 'B5', 'Bb5', 'A5', 'Gs5', 'G5', 'F5', 'E5', 'D5', 'Cs5', 'D5', 'A5', 'D6', null,
    ],
    harmony: [
      'A4', null, 'D5', null, 'F5', null, 'E5', null, 'D5', null, 'C5', null, 'F5', null, 'A5', null,
      'G4', null, 'E5', null, 'Cs5', null, 'A4', null, 'G4', null, 'A4', null, 'E5', null, 'Cs5', null,
      'F4', null, 'Bb5', null, 'G5', null, 'F5', null, 'D5', null, 'F5', null, 'Bb5', null, 'G5', null,
      'A5', null, 'G5', null, 'F5', null, 'E5', null, 'D5', null, 'Cs5', null, 'A4', null, 'D5', null,
    ],
    arp: ['D4', 'Ds4', 'A4', 'D5', 'C4', 'E4', 'Gs4', 'C5', 'Bb3', 'D4', 'Fs4', 'Bb4', 'A3', 'Cs4', 'G4', 'A4'],
    bass: ['D2', 'D2', 'D3', 'Ds2', 'C2', 'C2', 'C3', 'B2', 'Bb2', 'Bb2', 'A2', 'G2', 'A2', 'Cs2', 'E2', 'A2'],
    drums: ['K', 'K', 'S', 'K', 'S', 'K', 'S', 'K', 'K', 'S', 'K', 'S', 'S', 'S', 'K', 'O'],
  },

  // 9. 페이탈 에러 — FATAL_CODE.exe (C minor, 184 BPM · 깨진 코드 글리치코어!)
  fatal_error: {
    bpm: 184,
    stepsPerBeat: 2,
    leadInst: 'glitch_sq',
    harmInst: 'metal_saw',
    glitchChance: 0.35,
    lead: [
      'C5', 'Cs5', 'C6', 'B5', 'G5', 'Fs5', 'Eb5', 'C5', 'Eb5', 'Fs5', 'G5', 'B5', 'C6', 'Cs6', 'G5', 'Fs5',
      'B4', 'C5', 'G5', 'Fs5', 'F5', 'Eb5', 'D5', 'Cs5', 'C5', 'Eb5', 'G5', 'B5', 'C6', 'G5', 'Fs5', 'Eb5',
      'Ab5', 'G5', 'Fs5', 'F5', 'Eb5', 'D5', 'C5', 'B4', 'C5', 'D5', 'Eb5', 'F5', 'Fs5', 'G5', 'Ab5', 'B5',
      'C6', 'B5', 'Bb5', 'A5', 'Ab5', 'G5', 'Fs5', 'F5', 'Eb5', 'D5', 'Cs5', 'C5', 'G5', 'Fs5', 'C6', null,
    ],
    harmony: [
      'G4', null, 'Eb5', null, 'D5', null, 'C5', null, 'C5', null, 'D5', null, 'G5', null, 'Eb5', null,
      'F4', null, 'D5', null, 'C5', null, 'B4', null, 'G4', null, 'B4', null, 'D5', null, 'G5', null,
      'Eb5', null, 'C5', null, 'B4', null, 'G4', null, 'Ab4', null, 'C5', null, 'D5', null, 'F5', null,
      'G5', null, 'Fs5', null, 'F5', null, 'Eb5', null, 'D5', null, 'B4', null, 'G4', null, 'C5', null,
    ],
    arp: ['C4', 'Eb4', 'Fs4', 'B4', 'Cs4', 'E4', 'G4', 'C5', 'B3', 'D4', 'F4', 'Ab4', 'G3', 'B3', 'D4', 'Fs4'],
    bass: ['C2', 'C2', 'Cs2', 'C2', 'Ab2', 'Ab2', 'G2', 'Fs2', 'F2', 'F2', 'E2', 'Eb2', 'G2', 'G2', 'G2', 'Fs2'],
    drums: ['K', 'K', 'S', 'K', 'S', 'K', 'S', 'K', 'K', 'S', 'K', 'S', 'S', 'S', 'K', 'O'],
  },

  // 10. 스왑 샌즈 — Mweh Heh Heh! (C# major / C major, 150 BPM · 정통 E-E-E-C-E-G-G 경쾌한 모티프!)
  swap: {
    bpm: 150,
    stepsPerBeat: 4,
    leadInst: 'chip_sq',
    harmInst: 'bell',
    lead: [
      // Exact iconic "Mweh Heh Heh!" (Nyeh Heh Heh!) motif: E - E - E - C - E - G - G!
      'E5', null, 'E5', null, 'E5', null, 'C5', null, 'E5', null, 'G5', null, 'G5', null, null, null,
      'F5', null, 'E5', null, 'D5', null, 'C5', null, 'D5', null, 'E5', null, 'G5', null, null, null,
      'A5', null, 'G5', 'A5', 'C6', null, 'B5', null, 'A5', null, 'G5', 'F5', 'E5', null, 'C5', null,
      'D5', null, 'E5', null, 'F5', null, 'G5', null, 'C6', null, 'B5', 'G5', 'C6', null, null, null,
    ],
    harmony: [
      'C5', null, 'C5', null, 'C5', null, 'G4', null, 'C5', null, 'E5', null, 'E5', null, null, null,
      'A4', null, 'C5', null, 'B4', null, 'G4', null, 'B4', null, 'C5', null, 'D5', null, null, null,
      'F5', null, 'E5', null, 'A5', null, 'G5', null, 'F5', null, 'E5', null, 'C5', null, 'G4', null,
      'B4', null, 'C5', null, 'D5', null, 'D5', null, 'E5', null, 'D5', null, 'E5', null, null, null,
    ],
    arp: ['C4', 'E4', 'G4', 'C5', 'F3', 'A3', 'C4', 'F4', 'G3', 'B3', 'D4', 'G4', 'C4', 'E4', 'G4', 'C5'],
    bass: ['C2', null, 'C3', 'G2', 'F2', null, 'F3', 'C3', 'G2', null, 'G3', 'D3', 'C2', 'G2', 'C3', 'G2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'H', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'K', 'S', 'O'],
  },

  // 11. 나이트메어 샌즈 — Black Apple (A minor, 105 BPM · NyxTheShield 원곡 Am → E → Em → F 오케스트라 메탈!)
  nightmare: {
    bpm: 105,
    stepsPerBeat: 4,
    leadInst: 'organ_lead',
    harmInst: 'bell',
    lead: [
      // Am (bar 1) -> E major (bar 2) -> Em (bar 3) -> F major (bar 4)!
      'A4', null, 'C5', null, 'E5', null, 'D5', 'E5', 'F5', null, 'E5', 'D5', 'C5', null, 'B4', null,
      'Gs4', null, 'B4', null, 'E5', null, 'D5', 'C5', 'B4', null, 'E5', null, 'Gs5', null, 'E5', null,
      'G5', null, 'Fs5', 'G5', 'E5', null, 'D5', 'C5', 'B4', null, 'E5', null, 'G5', null, 'E5', null,
      'F5', null, 'E5', 'F5', 'A5', null, 'G5', 'F5', 'E5', null, 'D5', 'C5', 'B4', null, 'A4', null,
    ],
    harmony: [
      'E4', null, 'A4', null, 'C5', null, 'A4', null, 'A4', null, 'C5', null, 'A4', null, 'E4', null,
      'E4', null, 'Gs4', null, 'B4', null, 'Gs4', null, 'Gs4', null, 'B4', null, 'E5', null, 'B4', null,
      'E4', null, 'G4', null, 'B4', null, 'G4', null, 'G4', null, 'B4', null, 'E5', null, 'B4', null,
      'C5', null, 'A4', null, 'F5', null, 'C5', null, 'C5', null, 'A4', null, 'Gs4', null, 'E4', null,
    ],
    arp: ['A3', 'C4', 'E4', 'A4', 'E3', 'Gs3', 'B3', 'E4', 'E3', 'G3', 'B3', 'E4', 'F3', 'A3', 'C4', 'F4'],
    bass: ['A1', null, 'A2', 'E2', 'E2', null, 'E2', 'B2', 'E2', null, 'G2', 'B2', 'F2', null, 'F2', 'E2'],
    drums: ['K', null, 'H', 'K', 'S', null, 'H', 'H', 'K', 'K', 'H', null, 'S', null, 'K', 'O'],
  },

  // 12. 드림 샌즈 — Dreamtale / Starlight Guardian (G major, 152 BPM · 찬란한 황금 별빛 하프·벨!)
  dream: {
    bpm: 152,
    stepsPerBeat: 4,
    leadInst: 'bell',
    harmInst: 'chip_sq',
    lead: [
      'G5', null, 'B5', 'D6', 'E6', null, 'D6', 'B5', 'C6', null, 'B5', 'A5', 'B5', null, 'G5', null,
      'A5', 'B5', 'C6', 'D6', 'E6', null, 'Fs6', 'G6', 'D6', null, 'B5', 'A5', 'G5', null, 'D6', null,
      'E6', null, 'D6', 'E6', 'G6', null, 'Fs6', 'E6', 'D6', null, 'C6', 'B5', 'A5', null, 'B5', 'C6',
      'D6', null, 'E6', 'D6', 'C6', null, 'B5', 'A5', 'G5', null, 'B5', 'D6', 'G6', null, null, null,
    ],
    harmony: [
      'D5', null, 'G5', null, 'B5', null, 'G5', null, 'E5', null, 'G5', null, 'D5', null, 'B4', null,
      'E5', null, 'G5', null, 'C6', null, 'A5', null, 'B5', null, 'G5', null, 'D5', null, 'B5', null,
      'C6', null, 'B5', null, 'E6', null, 'D6', null, 'B5', null, 'A5', null, 'Fs5', null, 'A5', null,
      'B5', null, 'C6', null, 'A5', null, 'Fs5', null, 'D5', null, 'G5', null, 'B5', null, null, null,
    ],
    arp: ['G4', 'B4', 'D5', 'G5', 'E4', 'G4', 'B4', 'E5', 'C4', 'E4', 'G4', 'C5', 'D4', 'Fs4', 'A4', 'D5'],
    bass: ['G2', 'G3', 'D3', 'G2', 'E2', 'E3', 'B2', 'E2', 'C2', 'C3', 'G2', 'C2', 'D2', 'D3', 'A2', 'D2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'H', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'H', 'S', 'O'],
  },
};

class AuAudioEngine {
  constructor() {
    this.ctx = null;
    this.compressor = null;
    this.master = null;
    this.bgmGain = null;
    this.echoSend = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    this.timer = null;
    this.step = 0;
    this.currentId = null;
    this.muted = false;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.78;
      this.compressor.connect(this.master);
      this.master.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.3;
      this.bgmGain.connect(this.compressor);

      this.echoSend = this.ctx.createGain();
      this.echoSend.gain.value = 0.22;
      const delay = this.ctx.createDelay(0.5);
      delay.delayTime.value = 0.18;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.24;
      this.echoSend.connect(delay);
      delay.connect(lp);
      lp.connect(fb);
      fb.connect(delay);
      lp.connect(this.bgmGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.48;
      this.sfxGain.connect(this.compressor);

      const len = Math.floor(this.ctx.sampleRate * 0.5);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.78;
  }

  stopBgm() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.currentId = null;
  }

  playTheme(bossId, phase = 0) {
    // Last Breath (P1->P2->P3) & Error!Sans (P1->P2->P3 Anti-Void Collapse) phase track switching!
    let trackKey = bossId;
    if (bossId === 'last_breath') {
      trackKey = phase >= 2 ? 'last_breath_p3' : phase === 1 ? 'last_breath_p2' : 'last_breath';
    } else if (bossId === 'error' && phase >= 2) {
      trackKey = 'error_p3';
    }
    const theme = AU_THEMES[trackKey] || AU_THEMES.last_breath;
    const key = `${trackKey}_${phase}`;
    if (this.currentId === key && this.timer) return;
    this.stopBgm();
    this.ensureContext();
    this.currentId = key;
    this.step = 0;

    const spb = theme.stepsPerBeat || 4;
    const bpmBoost = bossId === 'last_breath' || trackKey === 'error_p3' ? 1.0 : phase >= 1 ? 1.1 : 1.0;
    const stepMs = Math.max(65, Math.round(60000 / (theme.bpm * bpmBoost * spb)));

    const tick = () => {
      const ctx = this.ctx;
      if (!ctx || this.muted || ctx.state !== 'running') return;
      const idx = this.step++;
      const dur = (stepMs / 1000) * 1.05;
      const lNote = theme.lead[idx % theme.lead.length];
      const hNote = theme.harmony ? theme.harmony[idx % theme.harmony.length] : null;
      const aNote = theme.arp[idx % theme.arp.length];
      const bNote = theme.bass[idx % theme.bass.length];
      const dHit = theme.drums[idx % theme.drums.length];

      const isGlitch = theme.glitchChance && Math.random() < theme.glitchChance;

      if (lNote && NOTE_FREQ[lNote]) {
        const f = NOTE_FREQ[lNote] * (isGlitch ? (Math.random() > 0.5 ? 1.06 : 0.94) : 1);
        this._playVoiceInst(f, dur * 1.25, theme.leadInst, 0.25, true);
      }
      if (hNote && NOTE_FREQ[hNote]) {
        this._playVoiceInst(NOTE_FREQ[hNote], dur * 1.1, theme.harmInst || 'bell', 0.12, true);
      }
      if (aNote && NOTE_FREQ[aNote]) {
        this._playVoiceInst(NOTE_FREQ[aNote], dur * 0.72, 'arp_tri', 0.095, false);
      }
      if (bNote && NOTE_FREQ[bNote]) {
        this._playBass(NOTE_FREQ[bNote], dur * 1.25, 0.28);
      }
      if (dHit === 'K') this._drumKick();
      else if (dHit === 'S') this._drumSnare();
      else if (dHit === 'H') this._drumHat(false);
      else if (dHit === 'O') this._drumHat(true);
    };

    tick();
    this.timer = setInterval(tick, stepMs);
  }

  _playVoiceInst(freq, dur, inst, vol, sendEcho) {
    const ctx = this.ctx;
    if (!ctx || this.muted || !freq) return;
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      inst === 'metal_saw' ? 4200 : inst === 'organ_lead' ? 2900 : inst === 'bell' ? 5200 : 3400,
      now
    );

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const oscs = [];
    if (inst === 'guitar_sq' || inst === 'metal_saw') {
      const w = inst === 'metal_saw' ? 'sawtooth' : 'square';
      for (const detune of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = w;
        o.frequency.setValueAtTime(freq, now);
        o.detune.value = detune;
        oscs.push(o);
      }
    } else if (inst === 'organ_lead') {
      for (const mul of [1, 2]) {
        const o = ctx.createOscillator();
        o.type = mul === 1 ? 'sawtooth' : 'triangle';
        o.frequency.setValueAtTime(freq * mul, now);
        oscs.push(o);
      }
    } else if (inst === 'bell') {
      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(freq, now);
      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(freq * 2, now);
      oscs.push(o1, o2);
    } else if (inst === 'funk_brass') {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(freq, now);
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(3400, now + 0.04);
      oscs.push(o);
    } else {
      const o = ctx.createOscillator();
      o.type = inst === 'arp_tri' ? 'triangle' : 'square';
      o.frequency.setValueAtTime(freq, now);
      oscs.push(o);
    }

    const merge = ctx.createGain();
    merge.gain.value = 1 / Math.sqrt(oscs.length);
    for (const o of oscs) o.connect(merge);
    merge.connect(filter);
    filter.connect(g);
    g.connect(this.bgmGain);
    if (sendEcho && this.echoSend) g.connect(this.echoSend);

    for (const o of oscs) {
      o.start(now);
      o.stop(now + dur + 0.025);
    }
  }

  _playBass(freq, dur, vol) {
    const ctx = this.ctx;
    if (!ctx || this.muted || !freq) return;
    const now = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(580, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, now);
    const body = ctx.createOscillator();
    body.type = 'sawtooth';
    body.frequency.setValueAtTime(freq * 2, now);
    const bg = ctx.createGain();
    bg.gain.value = 0.28;

    sub.connect(lp);
    body.connect(bg);
    bg.connect(lp);
    lp.connect(g);
    g.connect(this.bgmGain);
    sub.start(now);
    body.start(now);
    sub.stop(now + dur + 0.02);
    body.stop(now + dur + 0.02);
  }

  _tone(freq, dur, wave, vol, dest, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _drumKick() {
    this._tone(145, 0.095, 'sine', 0.34, this.bgmGain, 34);
  }

  _drumSnare() {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 1150;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.bgmGain);
    src.start(now);
    src.stop(now + 0.09);
  }

  _drumHat(open = false) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(open ? 0.085 : 0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (open ? 0.13 : 0.038));
    src.connect(filt);
    filt.connect(g);
    g.connect(this.bgmGain);
    src.start(now);
    src.stop(now + (open ? 0.14 : 0.045));
  }

  sfx(name) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    if (name === 'menuMove') {
      this._tone(520, 0.045, 'square', 0.16, this.sfxGain);
    } else if (name === 'menuSelect') {
      this._tone(660, 0.06, 'square', 0.2, this.sfxGain, 990);
    } else if (name === 'slash') {
      this._tone(880, 0.14, 'sawtooth', 0.28, this.sfxGain, 140);
    } else if (name === 'hit') {
      this._tone(190, 0.16, 'sawtooth', 0.34, this.sfxGain, 55);
    } else if (name === 'dodge') {
      this._tone(340, 0.11, 'triangle', 0.24, this.sfxGain, 760);
    } else if (name === 'guardClang') {
      // Crisp metallic/bone weapon parry CLANG!
      this._tone(1480, 0.08, 'square', 0.26, this.sfxGain, 980);
      this._tone(2210, 0.14, 'triangle', 0.22, this.sfxGain, 1320);
      this._drumSnare();
    } else if (name === 'hurt') {
      this._tone(160, 0.14, 'square', 0.3, this.sfxGain, 70);
    } else if (name === 'heal') {
      this._tone(523, 0.1, 'triangle', 0.24, this.sfxGain, 880);
    } else if (name === 'blasterCharge') {
      this._tone(220, 0.26, 'sawtooth', 0.18, this.sfxGain, 760);
    } else if (name === 'blasterFire') {
      this._tone(160, 0.32, 'sawtooth', 0.34, this.sfxGain, 48);
      this._drumSnare();
    } else if (name === 'slam') {
      this._tone(120, 0.2, 'square', 0.32, this.sfxGain, 38);
    } else if (name === 'glitch') {
      this._tone(920, 0.05, 'square', 0.2, this.sfxGain, 180);
    } else if (name === 'phase') {
      this._tone(240, 0.4, 'sawtooth', 0.32, this.sfxGain, 660);
    }
  }

  playVoice(voice = 'sans') {
    const profiles = {
      sans: { f: 145, w: 'square', d: 0.048 },
      papyrus: { f: 340, w: 'square', d: 0.052 },
      ink: { f: 420, w: 'triangle', d: 0.045 },
      fresh: { f: 310, w: 'triangle', d: 0.05 },
      dust: { f: 118, w: 'sawtooth', d: 0.052 },
      error: { f: 210 + Math.random() * 190, w: 'sawtooth', d: 0.04 },
      fatal: { f: 130 + Math.random() * 260, w: 'sawtooth', d: 0.04 },
      swap: { f: 460, w: 'square', d: 0.045 },
      nightmare: { f: 96, w: 'sawtooth', d: 0.062 },
      dream: { f: 520, w: 'triangle', d: 0.05 },
    };
    const p = profiles[voice] || profiles.sans;
    this._tone(p.f * (0.94 + Math.random() * 0.12), p.d, p.w, 0.18, this.sfxGain);
  }
}

export const auAudio = new AuAudioEngine();
