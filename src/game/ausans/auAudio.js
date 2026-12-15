/**
 * AU 샌즈 멀티버스 보스전 — 웹 검색 기반 정통 원곡 키(Key)·BPM·대표 멜로디 모티프 WebAudio OST 엔진
 * - 16분음표 그리드(stepsPerBeat = 4)로 정확한 원곡 리듬과 멜로디 간격 구현
 * - 라스트 브레스 3페이즈 개별 곡 전환(P1 Not A Slacker → P2 The Slaughter Continues 152BPM Am → P3 An Enigmatic Encounter 164BPM Cm+가스터)
 * - 불신(Interstellar Retribution G#m 144BPM), 배드타임 트리오(Triple The Threat C#m 140BPM),
 *   잉크(Tokyovania Dm/D#m 186BPM), 스왑(Mweh Heh Heh C 150BPM), 에러(Errorlovania Dm 136BPM),
 *   더스트트러스트(Maniac's Revenge Bm 140BPM), 나이트메어(Black Apple Am 105BPM) 등 12종 + 페이즈 곡 수록!
 */

export const AU_YOUTUBE_TRACKS = {
  disbelief: {
    videoId: 'TbLJOfDXuIc',
    fallbackId: '1S3ekDrV9AM',
    title: 'Interstellar Retribution (Disbelief P1)',
    artist: 'DBOYD / Kommisar',
  },
  disbelief_p2: {
    videoId: 'NjeUyNJ8Nao',
    fallbackId: 'pIKAxdzVesw',
    title: 'Megalo Strike Back (Disbelief P2)',
    artist: 'Jimmy The Bassist',
  },
  disbelief_p3: {
    videoId: 'KokMR-gWT6M',
    fallbackId: 'NjeUyNJ8Nao',
    title: 'Backbone (Disbelief P3)',
    artist: 'Lone / Sean Evans',
  },
  disbelief_p4: {
    videoId: 'QNauBmhJOCE',
    fallbackId: 'TbLJOfDXuIc',
    title: 'Final Chance (Disbelief P4)',
    artist: 'FlamesAtGames',
  },
  last_breath: {
    videoId: 'p0ec4wEEETY',
    fallbackId: '78Lv0YHCf-c',
    title: 'Not A Slacker Anymore (Last Breath P1)',
    artist: 'Benlab',
  },
  last_breath_p2: {
    videoId: 'yPEyWzsDzw0',
    fallbackId: 'nf0zINcwnZA',
    title: 'The Slaughter Continues (Last Breath P2)',
    artist: 'Benlab',
  },
  last_breath_p3: {
    videoId: 'dIWNltBsq10',
    fallbackId: 'Ki3wYxWlohk',
    title: 'An Enigmatic Encounter (Last Breath P3)',
    artist: 'Benlab',
  },
  bad_time_trio: {
    videoId: 'oXmQ_4WKyP4',
    fallbackId: 'lYTLhXTPM4s',
    title: 'Triple The Threat (Bad Time Trio)',
    artist: 'Nick Nitro',
  },
  ink: {
    videoId: 'pJSmc19NSgI',
    fallbackId: 'Kc8PrSwcHrY',
    title: 'Tokyovania (Ink!Sans Theme)',
    artist: 'SharaX Official',
  },
  fresh: {
    videoId: 'ynanVVXQI-s',
    fallbackId: 'IHiLZgtu5oY',
    title: 'Fresh-alovania (Fresh!Sans Theme)',
    artist: 'Underfresh OST',
  },
  dusttrust: {
    videoId: 'XZf_u-IwZWI',
    fallbackId: 'LxZoDPtzL6M',
    title: "Maniac's Revenge (Dusttrust OST)",
    artist: 'DustSwap Archive',
  },
  dustdust: {
    videoId: 'XMdd463dPwg',
    fallbackId: 'XMdd463dPwg',
    title: 'OMNICIDE (DustDust!Sans Theme)',
    artist: 'Pump_Trickster',
  },
  error: {
    videoId: '9uqlQH96-tE',
    fallbackId: '9uqlQH96-tE',
    title: 'ERRORLOVANIA (Error!Sans Theme)',
    artist: 'Jeffrey Watkins',
  },
  error_p3: {
    videoId: '9uqlQH96-tE',
    fallbackId: 'ImPl082vsIk',
    title: 'ERRORLOVANIA — Anti-Void Phase 3',
    artist: 'Jeffrey Watkins',
  },
  fatal_error: {
    videoId: 'ImPl082vsIk',
    fallbackId: 'u7TYaQ4XeoI',
    title: 'SEG_FAULT (Fatal Error Theme)',
    artist: 'NyxTheShield OFFICIAL',
  },
  swap: {
    videoId: 'hZQ09EzyMQA',
    fallbackId: 'J1kR9Ku1ZHs',
    title: 'Mweh Heh Heh! (Underswap Sans OST)',
    artist: 'Underswap OST',
  },
  nightmare: {
    videoId: '3m-tgBDz7Aw',
    fallbackId: '3m-tgBDz7Aw',
    title: 'Black Apple (Nightmare!Sans Theme)',
    artist: 'NyxTheShield',
  },
  dream: {
    videoId: 'lFKpn02yHRI',
    fallbackId: 'lFKpn02yHRI',
    title: 'Wistfully (Dream!Sans Theme)',
    artist: 'NyxTheShield OFFICIAL',
  },
  hacker: {
    videoId: 'NAuoFRlO42w',
    fallbackId: 'hChKGyT4qYk',
    title: "Now You'll Never Leave (VHS/Hacker P1)",
    artist: 'Iamaboss0',
  },
  hacker_p2: {
    videoId: 'hChKGyT4qYk',
    fallbackId: 'NAuoFRlO42w',
    title: "Better Start Running (VHS/Hacker P2)",
    artist: 'Iamaboss0',
  },
  hacker_p3: {
    videoId: 'NAuoFRlO42w',
    fallbackId: 'ImPl082vsIk',
    title: "Inner Torment (VHS/Hacker P3)",
    artist: 'Iamaboss0',
  },
  cross: {
    videoId: '-4pzcxZ-6ws',
    fallbackId: 'JhUwhecRs0g',
    title: 'Cross Theme / Overwrite (X-Tale OST)',
    artist: 'NyxTheShield OFFICIAL',
  },
  killer: {
    videoId: 'IvF0klkEBpY',
    fallbackId: 'MdmMvCx9_zc',
    title: 'Lethal Deal (Killer!Sans Theme)',
    artist: 'Something New OST',
  },
  dust: {
    videoId: 'nMw-yTF34B0',
    fallbackId: '2BiKWrHYd-A',
    title: 'The Murder (Dusttale OST)',
    artist: 'kartrina 130',
  },
  horror: {
    videoId: 'knmNh84dUv0',
    fallbackId: '25G-QBkuQ-8',
    title: 'Horrorlovania (Horrortale OST)',
    artist: 'MrSebas25',
  },
  fell: {
    videoId: 'VPkwH7URP-E',
    fallbackId: '8cmwXvHwwIU',
    title: 'M.E.G.A.L.O.V.A.N.I.A V2 (Underfell)',
    artist: 'Nick Nitro',
  },
  epic: {
    videoId: 'Xilin4j_TAA',
    fallbackId: 'iFb_0wL_LNo',
    title: 'Casualty Reborn (Epic!Sans Theme)',
    artist: 'FrostFM',
  },
  error404: {
    videoId: 'Rd6poLxcMTw',
    fallbackId: 'R4dQYGLjHEA',
    title: 'Distortion (Error!404 Theme)',
    artist: 'Jinify Original',
  },
  reaper: {
    videoId: 'Irfv2lwbs2k',
    fallbackId: 'c7ys_b3sM8w',
    title: 'Decay (Reaper!Sans Theme)',
    artist: 'xXtha Original',
  },
  agem: {
    videoId: 'ElC5n24InTA',
    fallbackId: 'jEc2sfwiwuU',
    title: 'AGEM (No AU Sans Theme)',
    artist: 'Boiled / Astrivoxx',
  },
  satsujinki: {
    videoId: 'bSLAnRAsUNk',
    fallbackId: 's4iPD5hiFp8',
    title: 'The Satsujinki (Murder Time Trio Phase 3)',
    artist: 'ToukenKamui / Sad Times All Around',
  },
  transcend: {
    videoId: 'g6ekancnsPM',
    fallbackId: 'Duq5Bv_n3Ok',
    title: 'Geometric Never-Ending Crisis [GENESIS] (Void Time Trio P4)',
    artist: 'Tの二乗 / T squared',
  },
  insanity: {
    videoId: 'E7--uSsqehg',
    fallbackId: 'E7--uSsqehg',
    title: 'Your Fault / Insanity (Insanity!Sans Theme)',
    artist: 'Starvalight',
  },
  sudden_changes: {
    videoId: 'qoiv_vIHxh0',
    fallbackId: 'yyA6CKMW1Rc',
    title: 'Bullet Hell (Sudden Changes Sans Theme)',
    artist: 'NIC80 / UT: Gaiden',
  },
  green_sans: {
    videoId: '4_zH05abj40',
    fallbackId: '4_zH05abj40',
    title: 'Not So Serious / Green Sans Fight OST',
    artist: 'Green Sans Fangame',
  },
  alpha: {
    videoId: 'CuC6SEDeTyk',
    fallbackId: 'Rd6poLxcMTw',
    title: 'Alphatale Sovereign / Alpha!Sans Theme',
    artist: 'Alphatale OST',
  },
  omni: {
    videoId: 'qKHy5SrVpfI',
    fallbackId: 'Rd6poLxcMTw',
    title: 'Contrivance (Omnipotent!Sans Theme)',
    artist: 'Jinify Original',
  },
  hardmode: {
    videoId: 'V3SWSGP1rDg',
    fallbackId: '78Lv0YHCf-c',
    title: 'Hard Mode Megalovania (Undertale Hard Mode)',
    artist: 'Sans Play',
  },
  delta_sans: {
    videoId: 'aVAnHn6hrWI',
    fallbackId: 'aVAnHn6hrWI',
    title: 'Connected Force (Ultra!Tale Delta!Sans Theme)',
    artist: 'Spaceboi',
  },
  jevil: {
    videoId: 'cfxTZ0aw6iY',
    fallbackId: 'cfxTZ0aw6iY',
    title: 'THE WORLD REVOLVING (Deltarune Ch.1)',
    artist: 'Toby Fox',
  },
  spamton_neo: {
    videoId: 'V31PVkwzpEY',
    fallbackId: 'V31PVkwzpEY',
    title: 'BIG SHOT (Deltarune Ch.2)',
    artist: 'Toby Fox',
  },
  roaring_knight: {
    videoId: 'B8Us0DZgexw',
    fallbackId: 'B8Us0DZgexw',
    title: 'Black Knife (Deltarune Roaring Knight)',
    artist: 'Toby Fox',
  },
  undyne_undying: {
    videoId: 'xV4pZgTe94E',
    fallbackId: 'xV4pZgTe94E',
    title: 'Battle Against a True Hero (Undertale)',
    artist: 'Toby Fox',
  },
  asgore: {
    videoId: '42kI2lT0x6U',
    fallbackId: '42kI2lT0x6U',
    title: 'ASGORE (Undertale)',
    artist: 'Toby Fox',
  },
  mettaton_ex: {
    videoId: 'qeDIZCc6Cyo',
    fallbackId: 'qeDIZCc6Cyo',
    title: 'Death by Glamour (Undertale)',
    artist: 'Toby Fox',
  },
  asriel: {
    videoId: 'wbO3p7_Mf30',
    fallbackId: 'wbO3p7_Mf30',
    title: 'Hopes and Dreams (Undertale)',
    artist: 'Toby Fox',
  },
  geno: {
    videoId: 'p0ec4wEEETY',
    fallbackId: '9uqlQH96-tE',
    title: 'The One Left Behind (Aftertale Geno!Sans)',
    artist: 'Aftertale OST',
  },
  dustbelief: {
    videoId: 'TbLJOfDXuIc',
    fallbackId: 'NjeUyNJ8Nao',
    title: 'Interstellar Annihilation (Dustbelief Papyrus)',
    artist: 'Dustbelief OST',
  },
  king_multiverse: {
    videoId: 'Rd6poLxcMTw',
    fallbackId: 'lFKpn02yHRI',
    title: 'Royal Decree (King Multiverse!Sans)',
    artist: 'Alphatale OST',
  },
  seraphim: {
    videoId: 'wbO3p7_Mf30',
    fallbackId: 'lFKpn02yHRI',
    title: 'Seraphim Judgement (Seraphim!Sans)',
    artist: 'Seraphim OST',
  },
};

export function getAuTrackKey(bossId, phase = 0) {
  if (bossId === 'disbelief') {
    return phase >= 3 ? 'disbelief_p4' : phase === 2 ? 'disbelief_p3' : phase === 1 ? 'disbelief_p2' : 'disbelief';
  }
  if (bossId === 'last_breath') {
    return phase >= 2 ? 'last_breath_p3' : phase === 1 ? 'last_breath_p2' : 'last_breath';
  }
  if (bossId === 'hacker') {
    return phase >= 2 ? 'hacker_p3' : phase === 1 ? 'hacker_p2' : 'hacker';
  }
  if (bossId === 'error' && phase >= 2) {
    return 'error_p3';
  }
  return bossId;
}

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
  // 1. 불신 파피루스 — Interstellar Retribution (G# minor, 144 BPM · A절 6-5-6-676 + B절 영웅적 본트루슬 클라이맥스!)
  disbelief: {
    bpm: 144,
    stepsPerBeat: 4,
    leadInst: 'guitar_sq',
    harmInst: 'grand_piano',
    lead: [
      'Gs5', null, 'Fs5', null, 'Gs5', null, 'Gs5', 'As5', 'Gs5', null, 'Gs5', null, 'Gs5', null, null, null,
      'E5', null, 'B5', null, 'As5', null, 'Gs5', null, 'As5', null, 'Gs5', null, 'Fs5', null, null, null,
      'Fs5', null, 'B5', null, 'B5', null, 'As5', null, 'Gs5', null, 'Fs5', 'Gs5', 'As5', null, 'Ds5', null,
      'Ds5', null, 'B5', null, 'As5', null, 'Gs5', 'As5', 'Gs5', null, 'Gs5', 'Fs5', 'Fs5', 'Gs5', 'Fs5', null,
      'Gs5', 'As5', 'B5', null, 'Cs6', null, 'B5', null, 'As5', null, 'Gs5', 'Fs5', 'Gs5', null, 'Ds5', null,
      'E5', 'Fs5', 'Gs5', null, 'B5', null, 'As5', null, 'Gs5', 'Fs5', 'E5', 'Ds5', 'Fs5', null, null, null,
      'Fs5', 'Gs5', 'As5', null, 'B5', null, 'Cs6', null, 'Ds6', null, 'Cs6', 'B5', 'As5', null, 'Gs5', null,
      'B5', 'As5', 'Gs5', 'Fs5', 'Gs5', 'As5', 'B5', 'Cs6', 'Ds6', null, 'As5', null, 'Gs5', null, null, null,
    ],
    harmony: [
      'Ds5', null, 'Cs5', null, 'Ds5', null, 'Ds5', null, 'Ds5', null, 'B4', null, 'Ds5', null, null, null,
      'B4', null, 'Gs5', null, 'Fs5', null, 'E5', null, 'Fs5', null, 'Ds5', null, 'Cs5', null, null, null,
      'Cs5', null, 'Fs5', null, 'Fs5', null, 'E5', null, 'Ds5', null, 'Cs5', null, 'Fs5', null, 'B4', null,
      'B4', null, 'Gs5', null, 'Fs5', null, 'E5', null, 'Ds5', null, 'Ds5', null, 'Cs5', null, 'B4', null,
      'Ds5', null, 'Gs5', null, 'As5', null, 'Gs5', null, 'Fs5', null, 'Ds5', null, 'B4', null, 'Ds5', null,
      'B4', null, 'E5', null, 'Gs5', null, 'Fs5', null, 'E5', null, 'B4', null, 'Cs5', null, 'Ds5', null,
      'Cs5', null, 'Fs5', null, 'Gs5', null, 'As5', null, 'B5', null, 'As5', null, 'Fs5', null, 'Ds5', null,
      'Gs5', null, 'Ds5', null, 'E5', null, 'Fs5', null, 'As5', null, 'Fs5', null, 'Ds5', null, null, null,
    ],
    arp: ['Gs3', 'B3', 'Ds4', 'Gs4', 'E3', 'Gs3', 'B3', 'E4', 'Fs3', 'As3', 'Cs4', 'Fs4', 'Ds3', 'Fs3', 'As3', 'Ds4'],
    bass: ['Gs2', null, 'Gs2', 'Ds3', 'E2', null, 'E2', 'B2', 'Fs2', null, 'Fs2', 'Cs3', 'Ds2', 'Ds2', 'Fs2', 'Gs2'],
    drums: ['K', 'H', 'H', 'H', 'S', 'H', 'K', 'H', 'K', 'K', 'H', 'H', 'S', 'H', 'K', 'O'],
  },

  // 1B. 불신 파피루스 Phase 2 — Megalo Strike Back (E minor, 158 BPM · 분노의 부러진 쌍뼈 록 메탈!)
  disbelief_p2: {
    bpm: 158,
    stepsPerBeat: 4,
    leadInst: 'metal_saw',
    harmInst: 'guitar_sq',
    lead: [
      'E5', null, 'E5', 'G5', 'A5', null, 'Bb5', 'A5', 'G5', null, 'E5', 'D5', 'E5', null, 'B4', null,
      'E5', null, 'E5', 'G5', 'A5', null, 'B5', 'A5', 'G5', 'Fs5', 'E5', 'D5', 'B4', null, null, null,
      'C5', null, 'C5', 'E5', 'G5', null, 'Fs5', 'E5', 'D5', null, 'D5', 'Fs5', 'A5', null, 'G5', 'Fs5',
      'E5', 'G5', 'B5', 'E6', 'D6', 'C6', 'B5', 'A5', 'G5', 'Fs5', 'E5', 'Ds5', 'E5', null, null, null,
    ],
    harmony: [
      'B4', null, 'B4', 'D5', 'E5', null, 'F5', 'E5', 'D5', null, 'B4', 'A4', 'B4', null, 'G4', null,
      'B4', null, 'B4', 'D5', 'E5', null, 'Fs5', 'E5', 'D5', 'C5', 'B4', 'A4', 'G4', null, null, null,
      'G4', null, 'G4', 'B4', 'D5', null, 'C5', 'B4', 'A4', null, 'A4', 'C5', 'E5', null, 'D5', 'C5',
      'B4', 'D5', 'G5', 'B5', 'A5', 'G5', 'Fs5', 'E5', 'D5', 'C5', 'B4', 'A4', 'B4', null, null, null,
    ],
    arp: ['E3', 'G3', 'B3', 'E4', 'C3', 'E3', 'G3', 'C4', 'D3', 'Fs3', 'A3', 'D4', 'B2', 'Ds3', 'Fs3', 'B3'],
    bass: ['E2', 'E2', 'E3', 'E2', 'C2', 'C2', 'C3', 'C2', 'D2', 'D2', 'D3', 'D2', 'B1', 'B1', 'B2', 'B1'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'S', 'K', 'S', 'O'],
  },

  // 1C. 불신 파피루스 Phase 3 — Backbone (D minor, 166 BPM · 샌즈+언다인 환영 합동 결전!)
  disbelief_p3: {
    bpm: 166,
    stepsPerBeat: 4,
    leadInst: 'guitar_sq',
    harmInst: 'grand_piano',
    lead: [
      'D5', 'F5', 'A5', null, 'G5', 'F5', 'E5', 'D5', 'Bb4', 'D5', 'F5', null, 'E5', 'D5', 'Cs5', 'A4',
      'D5', 'F5', 'A5', 'D6', 'C6', 'Bb5', 'A5', 'G5', 'A5', null, 'E5', null, 'A5', null, null, null,
      'F5', 'A5', 'C6', null, 'Bb5', 'A5', 'G5', 'F5', 'G5', 'Bb5', 'D6', null, 'C6', 'Bb5', 'A5', 'G5',
      'A5', 'G5', 'F5', 'E5', 'D5', 'E5', 'F5', 'G5', 'A5', 'Cs6', 'E6', 'A6', 'D6', null, null, null,
    ],
    harmony: [
      'A4', 'D5', 'F5', null, 'E5', 'D5', 'Cs5', 'A4', 'F4', 'Bb4', 'D5', null, 'Cs5', 'Bb4', 'A4', 'E4',
      'A4', 'D5', 'F5', 'A5', 'G5', 'F5', 'E5', 'D5', 'E5', null, 'Cs5', null, 'E5', null, null, null,
      'C5', 'F5', 'A5', null, 'G5', 'F5', 'E5', 'C5', 'D5', 'G5', 'Bb5', null, 'A5', 'G5', 'F5', 'D5',
      'E5', 'D5', 'C5', 'Bb4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'A5', 'Cs6', 'E6', 'A5', null, null, null,
    ],
    arp: ['D3', 'F3', 'A3', 'D4', 'Bb2', 'D3', 'F3', 'Bb3', 'G2', 'Bb2', 'D3', 'G3', 'A2', 'Cs3', 'E3', 'A3'],
    bass: ['D2', null, 'D2', 'A2', 'Bb1', null, 'Bb1', 'F2', 'G1', null, 'G1', 'D2', 'A1', 'A1', 'Cs2', 'E2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'K', 'S', 'H', 'K', 'S', 'S', 'O'],
  },

  // 1D. 불신 파피루스 Phase 4 — Final Chance (A minor, 96 BPM · 지쳐버린 파피루스의 애절한 피아노·벨!)
  disbelief_p4: {
    bpm: 96,
    stepsPerBeat: 4,
    leadInst: 'grand_piano',
    harmInst: 'bell',
    lead: [
      'E5', null, null, null, 'C5', null, 'B4', null, 'A4', null, null, null, null, null, 'E4', null,
      'F4', null, null, null, 'A4', null, 'C5', null, 'B4', null, null, null, 'E4', null, null, null,
      'E5', null, 'D5', null, 'C5', null, 'B4', null, 'A4', null, 'G4', null, 'F4', null, 'E4', null,
      'D4', null, 'F4', null, 'E4', null, 'Gs4', null, 'A4', null, null, null, null, null, null, null,
    ],
    harmony: [
      'A4', null, null, null, 'E4', null, null, null, 'C4', null, null, null, null, null, null, null,
      'D4', null, null, null, 'F4', null, null, null, 'E4', null, null, null, null, null, null, null,
      'C5', null, 'B4', null, 'A4', null, 'G4', null, 'F4', null, 'E4', null, 'D4', null, 'C4', null,
      'B3', null, 'D4', null, 'B3', null, 'E4', null, 'E4', null, null, null, null, null, null, null,
    ],
    arp: ['A3', 'C4', 'E4', 'A4', 'F3', 'A3', 'C4', 'F4', 'D3', 'F3', 'A3', 'D4', 'E3', 'Gs3', 'B3', 'E4'],
    bass: ['A2', null, null, null, 'F2', null, null, null, 'D2', null, null, null, 'E2', null, null, null],
    drums: ['K', null, null, null, null, null, null, null, 'H', null, null, null, null, null, null, null],
  },

  // 2A. 라스트 브레스 Phase 1 — Not A Slacker Anymore (D minor, 136 BPM · 정통 메갈로 A+B절!)
  last_breath: {
    bpm: 136,
    stepsPerBeat: 4,
    leadInst: 'guitar_sq',
    harmInst: 'chip_sq',
    lead: [
      'D4', 'D4', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'C4', 'C4', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'B3', 'B3', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'Bb3', 'Bb3', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'F5', null, 'F5', 'F5', null, 'F5', null, 'F5', 'D5', null, 'D5', null, null, null, null, null,
      'F5', null, 'F5', 'F5', null, 'G5', null, 'Gs5', 'G5', 'F5', 'D5', 'F5', 'G5', null, null, null,
      'F5', null, 'F5', 'F5', null, 'G5', null, 'Gs5', null, 'A5', null, 'C6', null, 'A5', null, null,
      'D6', null, 'D6', null, 'D6', 'A5', 'D6', 'C6', null, 'A5', null, 'G5', 'F5', 'D5', 'F5', 'G5',
    ],
    harmony: [
      'D5', 'D5', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
      'C5', 'C5', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
      'B4', 'B4', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
      'Bb4', 'Bb4', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
      'A4', null, 'A4', 'A4', null, 'A4', null, 'A4', 'F4', null, 'F4', null, 'A4', null, 'D5', null,
      'C5', null, 'C5', 'C5', null, 'D5', null, 'Ds5', 'D5', 'C5', 'A4', 'C5', 'D5', null, null, null,
      'Bb4', null, 'Bb4', 'Bb4', null, 'C5', null, 'Cs5', null, 'D5', null, 'F5', null, 'D5', null, null,
      'A5', null, 'A5', null, 'A5', 'F5', 'A5', 'G5', null, 'E5', null, 'D5', 'C5', 'A4', 'C5', 'E5',
    ],
    arp: ['D3', 'A3', 'F3', 'A3', 'C3', 'G3', 'E3', 'G3', 'B2', 'G3', 'D3', 'G3', 'Bb2', 'F3', 'D3', 'F3'],
    bass: ['D2', null, 'D2', null, 'C2', null, 'C2', null, 'B1', null, 'B1', null, 'Bb1', null, 'A1', null],
    drums: ['K', null, 'H', null, 'S', null, 'H', 'K', 'K', null, 'H', null, 'S', null, 'K', 'H'],
  },

  // 2B. 라스트 브레스 Phase 2 — The Slaughter Continues (F# minor, 155 BPM · 원곡 키/템포 강렬한 오르간+오버드라이브 기타!)
  last_breath_p2: {
    bpm: 155,
    stepsPerBeat: 4,
    leadInst: 'metal_saw',
    harmInst: 'organ_lead',
    lead: [
      'Fs4', 'Fs4', 'Fs5', null, 'Cs5', null, null, 'C5', null, 'B4', null, 'A4', null, 'Fs4', 'A4', 'B4',
      'E4', 'E4', 'Fs5', null, 'Cs5', null, null, 'C5', null, 'B4', null, 'A4', null, 'Fs4', 'A4', 'B4',
      'D4', 'D4', 'Fs5', null, 'Cs5', null, 'E5', 'D5', 'Cs5', 'B4', 'A4', 'Gs4', 'A4', 'B4', 'Cs5', null,
      'Cs5', null, 'Fs5', null, 'Gs5', 'A5', 'Gs5', 'Fs5', 'F5', null, 'Cs5', null, 'Gs5', null, 'F5', null,
      'Fs5', null, 'A5', null, 'Cs6', null, 'B5', 'A5', 'Gs5', null, 'Fs5', null, 'E5', 'Fs5', 'Gs5', null,
      'A5', null, 'Gs5', null, 'Fs5', null, 'E5', 'D5', 'Cs5', null, 'B4', 'Cs5', 'D5', 'E5', 'Fs5', null,
      'D5', 'Fs5', 'A5', 'D6', 'Cs6', 'B5', 'A5', 'Gs5', 'Fs5', 'A5', 'Cs6', 'B5', 'A5', 'Gs5', 'Fs5', 'E5',
      'Cs6', null, 'B5', null, 'A5', 'Gs5', 'Fs5', 'F5', 'Cs5', 'F5', 'Gs5', 'B5', 'Cs6', null, null, null,
    ],
    harmony: [
      'Cs5', null, 'A4', null, 'Gs4', null, 'Fs4', null, 'Fs4', null, 'Cs4', null, 'A4', null, 'Gs4', null,
      'B4', null, 'Gs4', null, 'Fs4', null, 'E4', null, 'E4', null, 'B3', null, 'Gs4', null, 'Fs4', null,
      'A4', null, 'Fs4', null, 'E4', null, 'D4', null, 'Cs4', null, 'Fs4', null, 'E4', null, 'Cs4', null,
      'Gs4', null, 'Cs5', null, 'F5', null, 'Cs5', null, 'Cs5', null, 'Gs4', null, 'F4', null, 'Cs4', null,
      'Cs5', null, 'Fs5', null, 'A5', null, 'Gs5', null, 'E5', null, 'Cs5', null, 'B4', null, 'E5', null,
      'Fs5', null, 'E5', null, 'D5', null, 'B4', null, 'A4', null, 'Gs4', null, 'B4', null, 'Cs5', null,
      'A4', null, 'D5', null, 'Fs5', null, 'E5', null, 'Cs5', null, 'Fs5', null, 'E5', null, 'Cs5', null,
      'Gs5', null, 'F5', null, 'Cs5', null, 'B4', null, 'Gs4', null, 'Cs5', null, 'F5', null, null, null,
    ],
    arp: ['Fs3', 'A3', 'Cs4', 'Fs4', 'E3', 'Gs3', 'B3', 'E4', 'D3', 'Fs3', 'A3', 'D4', 'Cs3', 'F3', 'Gs3', 'Cs4'],
    bass: ['Fs2', 'Fs2', 'Fs3', 'Fs2', 'E2', 'E2', 'E3', 'E2', 'D2', 'D2', 'D3', 'D2', 'Cs2', 'Cs2', 'Cs3', 'Cs2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'S', 'K', 'S', 'O'],
  },

  // 2C. 라스트 브레스 Phase 3 — An Enigmatic Encounter (A minor, 158 BPM · 원곡 Am-F-E-G 진행 + 가스터 4음 + 피아노·기타 결전!)
  last_breath_p3: {
    bpm: 158,
    stepsPerBeat: 4,
    leadInst: 'metal_saw',
    harmInst: 'grand_piano',
    lead: [
      'A4', 'B4', 'C5', 'A4', 'A4', 'B4', 'C5', 'E5', 'F5', 'E5', 'D5', 'C5', 'B4', 'A4', 'Gs4', 'E4',
      'A4', 'A4', 'A5', null, 'E5', null, 'Ds5', null, 'D5', null, 'C5', null, 'A4', 'C5', 'D5', null,
      'F5', 'E5', 'D5', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5', 'B4', 'A4',
      'E5', 'Ds5', 'E5', 'A5', 'Gs5', 'A5', 'B5', 'C6', 'B5', 'A5', 'Gs5', 'E5', 'A5', null, 'E5', null,
      'A5', null, 'E5', null, 'F5', 'E5', 'D5', 'C5', 'B4', 'C5', 'D5', 'E5', 'C5', null, 'A4', null,
      'F5', null, 'C5', null, 'D5', 'C5', 'B4', 'A4', 'G4', 'A4', 'B4', 'C5', 'D5', null, 'G5', null,
      'A5', 'B5', 'C6', 'A5', 'F5', 'G5', 'A5', 'F5', 'E5', 'Gs5', 'B5', 'E6', 'D6', 'C6', 'B5', 'A5',
      'Gs5', 'A5', 'B5', 'Gs5', 'E5', 'Gs5', 'B5', 'E6', 'A5', null, 'E5', null, 'A5', null, null, null,
    ],
    harmony: [
      'A3', 'B3', 'C4', 'A3', 'F3', 'G3', 'A3', 'F3', 'D3', 'E3', 'F3', 'D3', 'E3', 'Fs3', 'Gs3', 'E3',
      'E4', 'E4', 'E5', null, 'C5', null, 'B4', null, 'A4', null, 'G4', null, 'E4', 'G4', 'A4', null,
      'C5', null, 'A4', null, 'B4', null, 'C5', null, 'F5', null, 'D5', null, 'B4', null, 'Gs4', null,
      'B4', null, 'E5', null, 'E5', null, 'Gs5', null, 'E5', null, 'B4', null, 'E5', null, 'Gs4', null,
      'C5', null, 'A4', null, 'A4', null, 'F4', null, 'Gs4', null, 'E4', null, 'A4', null, 'E4', null,
      'A4', null, 'F4', null, 'F4', null, 'D4', null, 'G4', null, 'B4', null, 'B4', null, 'D5', null,
      'E5', null, 'A5', null, 'C5', null, 'F5', null, 'B4', null, 'E5', null, 'Gs5', null, 'E5', null,
      'E5', null, 'B4', null, 'Gs4', null, 'B4', null, 'C5', null, 'A4', null, 'E5', null, null, null,
    ],
    arp: ['A3', 'C4', 'E4', 'A4', 'F3', 'A3', 'C4', 'F4', 'E3', 'Gs3', 'B3', 'E4', 'G3', 'B3', 'D4', 'G4'],
    bass: ['A2', 'A3', 'A2', 'A3', 'F2', 'F2', 'F3', 'F2', 'E2', 'E3', 'E2', 'E3', 'G2', 'G2', 'B2', 'G2'],
    drums: ['K', 'K', 'S', 'K', 'K', 'K', 'S', 'K', 'K', 'K', 'S', 'K', 'S', 'S', 'K', 'O'],
  },

  // 3. 배드 타임 트리오 — Triple The Threat (C# minor, 140 BPM · 메갈로바니아 + 스왑 파피루스 본트루슬 + 차라 스트라이크 백 3중 매시업!)
  bad_time_trio: {
    bpm: 140,
    stepsPerBeat: 4,
    leadInst: 'guitar_sq',
    harmInst: 'chip_sq',
    lead: [
      'Cs4', 'Cs4', 'Cs5', null, 'Gs4', null, null, 'G4', null, 'Fs4', null, 'E4', null, 'Cs4', 'E4', 'Fs4',
      'B3', 'B3', 'Cs5', null, 'Gs4', null, null, 'G4', null, 'Fs4', null, 'E4', null, 'Cs4', 'E4', 'Fs4',
      'Gs5', null, 'Gs5', 'Fs5', 'E5', 'Ds5', 'E5', 'Fs5', 'Gs5', null, 'A5', null, 'Gs5', 'Fs5', 'E5', null,
      'Cs6', 'B5', 'A5', 'Gs5', 'Fs5', 'E5', 'Ds5', 'Cs5', 'Ds5', 'E5', 'Fs5', 'Gs5', 'A5', 'Gs5', 'Fs5', 'Ds5',
      'Cs5', null, 'E5', 'Cs5', 'Fs5', null, 'G5', 'Fs5', 'E5', 'Cs5', 'B4', 'Cs5', 'E5', null, 'Gs5', null,
      'A5', 'Gs5', 'Fs5', 'E5', 'Ds5', 'Cs5', 'B4', 'Gs4', 'Fs4', 'Gs4', 'A4', 'B4', 'Cs5', null, 'Ds5', null,
      'Cs6', null, 'B5', 'A5', 'Gs5', null, 'Fs5', 'E5', 'Fs5', 'Gs5', 'A5', 'B5', 'Cs6', null, 'Gs5', null,
      'E6', 'Ds6', 'Cs6', 'B5', 'A5', 'Gs5', 'Fs5', 'E5', 'Ds5', 'E5', 'Fs5', 'Gs5', 'Cs6', null, null, null,
    ],
    harmony: [
      'Cs5', 'Cs5', 'Cs6', null, 'Gs5', null, null, 'G5', null, 'Fs5', null, 'E5', null, 'Cs5', 'E5', 'Fs5',
      'B4', 'B4', 'Cs6', null, 'Gs5', null, null, 'G5', null, 'Fs5', null, 'E5', null, 'Cs5', 'E5', 'Fs5',
      'E5', null, 'E5', null, 'Cs5', null, 'Ds5', null, 'E5', null, 'Fs5', null, 'E5', null, 'Cs5', null,
      'Gs5', null, 'E5', null, 'Cs5', null, 'B4', null, 'B4', null, 'Ds5', null, 'Fs5', null, 'B4', null,
      'Gs4', null, 'Cs5', null, 'Ds5', null, 'E5', null, 'Cs5', null, 'Gs4', null, 'B4', null, 'E5', null,
      'Fs5', null, 'Ds5', null, 'B4', null, 'Gs4', null, 'Ds4', null, 'Fs4', null, 'Gs4', null, 'B4', null,
      'E5', null, 'Cs5', null, 'Ds5', null, 'E5', null, 'Cs5', null, 'Fs5', null, 'E5', null, 'Ds5', null,
      'Gs5', null, 'E5', null, 'Cs5', null, 'B4', null, 'Gs4', null, 'B4', null, 'Gs5', null, null, null,
    ],
    arp: ['Cs4', 'E4', 'Gs4', 'Cs5', 'B3', 'Ds4', 'Fs4', 'B4', 'A3', 'Cs4', 'E4', 'A4', 'Gs3', 'C4', 'Ds4', 'Gs4'],
    bass: ['Cs2', 'Cs3', 'Cs2', 'Cs3', 'B1', 'B2', 'B1', 'B2', 'A1', 'A2', 'A1', 'A2', 'Gs1', 'Gs2', 'Gs1', 'Ds2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'K', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'O'],
  },

  // 4. 잉크 샌즈 — Tokyovania (D minor, 186 BPM · SharaX 정통 A절 메갈로 + B절 일렉트로 도쿄바니아 드롭!)
  ink: {
    bpm: 186,
    stepsPerBeat: 2,
    leadInst: 'chip_sq',
    harmInst: 'bell',
    lead: [
      'D5', 'D5', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
      'Cs5', 'Cs5', 'D6', null, 'A5', null, null, 'Gs5', null, 'G5', null, 'F5', null, 'D5', 'F5', 'G5',
      'C5', 'C5', 'D6', null, 'A5', null, 'Bb5', 'A5', 'G5', null, 'F5', 'E5', 'F5', null, 'A5', null,
      'Bb5', 'A5', 'G5', 'F5', 'E5', 'F5', 'G5', 'A5', 'D6', null, 'C6', 'Bb5', 'A5', null, 'E5', null,
      'F5', null, 'F5', 'F5', null, 'F5', null, 'F5', 'D5', null, 'D5', 'F5', 'G5', 'A5', 'Bb5', 'A5',
      'G5', null, 'G5', 'A5', null, 'Bb5', null, 'A5', 'G5', 'F5', 'E5', 'F5', 'G5', null, 'A5', null,
      'D6', 'C6', 'Bb5', 'A5', 'Bb5', 'A5', 'G5', 'F5', 'G5', 'F5', 'E5', 'D5', 'E5', 'F5', 'G5', 'A5',
      'D6', null, 'A5', null, 'F6', 'E6', 'D6', 'C6', 'D6', null, 'A5', null, 'D6', null, null, null,
    ],
    harmony: [
      'A4', null, 'F5', null, 'E5', null, 'D5', null, 'D5', null, 'C5', null, 'A4', null, 'C5', null,
      'A4', null, 'E5', null, 'Cs5', null, 'A4', null, 'G4', null, 'A4', null, 'Cs5', null, 'E5', null,
      'G4', null, 'A5', null, 'F5', null, 'G5', null, 'E5', null, 'D5', null, 'C5', null, 'F5', null,
      'G5', null, 'F5', null, 'Cs5', null, 'E5', null, 'A5', null, 'G5', null, 'F5', null, 'Cs5', null,
      'D5', null, 'A5', null, 'F5', null, 'D5', null, 'Bb4', null, 'F5', null, 'D5', null, 'F5', null,
      'C5', null, 'G5', null, 'E5', null, 'C5', null, 'A4', null, 'E5', null, 'Cs5', null, 'A4', null,
      'Bb4', null, 'F5', null, 'D5', null, 'Bb4', null, 'C5', null, 'G5', null, 'E5', null, 'C5', null,
      'A5', null, 'F5', null, 'D5', null, 'A4', null, 'A5', null, 'F5', null, 'D5', null, null, null,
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

  // 13. 해커 샌즈 — CODE_BREAKER.exe / Hackerlovania (E minor, 152 BPM · 사이버펑크 칩튠 + 글리치합 + 신스웨이브!)
  hacker: {
    bpm: 152,
    stepsPerBeat: 4,
    leadInst: 'chip_sq',
    harmInst: 'metal_saw',
    glitchChance: 0.14,
    lead: [
      'E4', 'E4', 'E5', null, 'B4', null, null, 'Bb4', null, 'A4', null, 'G4', null, 'E4', 'G4', 'A4',
      'D4', 'D4', 'E5', null, 'B4', null, null, 'Bb4', null, 'A4', null, 'G4', null, 'E4', 'G4', 'A4',
      'C4', 'C4', 'E5', null, 'B4', null, 'D5', 'C5', 'B4', 'A4', 'G4', 'Fs4', 'G4', 'A4', 'B4', null,
      'B4', 'C5', 'D5', 'E5', 'Fs5', 'G5', 'Fs5', 'E5', 'Ds5', null, 'B4', null, 'Fs5', null, 'Ds5', null,
      'E5', 'G5', 'B5', 'E6', 'D6', 'B5', 'A5', 'G5', 'Fs5', 'G5', 'A5', 'B5', 'G5', null, 'E5', null,
      'C5', 'E5', 'G5', 'C6', 'B5', 'A5', 'G5', 'Fs5', 'E5', 'Fs5', 'G5', 'A5', 'B5', null, 'G5', null,
      'A5', 'G5', 'Fs5', 'E5', 'Ds5', 'E5', 'Fs5', 'G5', 'A5', 'B5', 'C6', 'B5', 'A5', 'G5', 'Fs5', 'E5',
      'B5', null, 'Fs5', null, 'Ds5', 'Fs5', 'B5', 'Ds6', 'E6', null, 'B5', null, 'E6', null, null, null,
    ],
    harmony: [
      'B4', null, 'G5', null, 'Fs5', null, 'E5', null, 'D5', null, 'C5', null, 'B4', null, 'D5', null,
      'A4', null, 'G5', null, 'Fs5', null, 'E5', null, 'D5', null, 'C5', null, 'B4', null, 'D5', null,
      'G4', null, 'C5', null, 'E5', null, 'C5', null, 'B4', null, 'E5', null, 'D5', null, 'B4', null,
      'Fs4', null, 'B4', null, 'Ds5', null, 'B4', null, 'B4', null, 'Fs4', null, 'Ds4', null, 'B3', null,
      'G5', null, 'E5', null, 'B4', null, 'E5', null, 'D5', null, 'B4', null, 'G4', null, 'B4', null,
      'E5', null, 'C5', null, 'G4', null, 'C5', null, 'A4', null, 'D5', null, 'Fs5', null, 'D5', null,
      'C5', null, 'A4', null, 'B4', null, 'G4', null, 'A4', null, 'Fs4', null, 'G4', null, 'E4', null,
      'Fs5', null, 'Ds5', null, 'B4', null, 'Fs4', null, 'G5', null, 'E5', null, 'B5', null, null, null,
    ],
    arp: ['E3', 'G3', 'B3', 'E4', 'D3', 'Fs3', 'A3', 'D4', 'C3', 'E3', 'G3', 'C4', 'B2', 'Ds3', 'Fs3', 'B3'],
    bass: ['E2', 'E2', 'E3', 'E2', 'D2', 'D2', 'D3', 'D2', 'C2', 'C2', 'C3', 'C2', 'B1', 'B1', 'Fs2', 'B2'],
    drums: ['K', 'H', 'S', 'K', 'K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'S', 'S', 'O'],
  },

  // 14. 크로스 샌즈 — The X-Event / Overwrite (F# minor, 156 BPM · 웅장한 피아노 + 오버드라이브 기타!)
  cross: {
    bpm: 156,
    stepsPerBeat: 4,
    leadInst: 'metal_saw',
    harmInst: 'grand_piano',
    lead: [
      'Fs5', null, 'Cs5', null, 'D5', 'E5', 'Fs5', 'A5', 'Gs5', null, 'E5', null, 'Cs5', null, 'B4', null,
      'Fs5', 'Fs5', 'Fs6', null, 'Cs6', null, 'C6', 'B5', 'A5', 'Gs5', 'Fs5', 'E5', 'Fs5', 'A5', 'B5', null,
      'D5', null, 'Fs5', 'A5', 'B5', 'A5', 'Gs5', 'Fs5', 'E5', null, 'Gs5', 'B5', 'Cs6', null, 'B5', 'A5',
      'Gs5', 'Fs5', 'F5', 'Gs5', 'Cs6', null, 'B5', 'A5', 'Gs5', null, 'F5', null, 'Cs5', null, null, null,
      'Fs5', 'Gs5', 'A5', 'B5', 'Cs6', null, 'A5', null, 'D6', 'Cs6', 'B5', 'A5', 'Gs5', null, 'E5', null,
      'A5', 'Gs5', 'Fs5', 'E5', 'D5', 'E5', 'Fs5', 'A5', 'B5', null, 'Cs6', null, 'D6', null, 'Cs6', null,
      'Fs6', null, 'E6', 'D6', 'Cs6', 'B5', 'A5', 'Gs5', 'A5', 'B5', 'Cs6', 'D6', 'Cs6', null, 'A5', null,
      'Gs5', 'A5', 'B5', 'Cs6', 'F6', null, 'Cs6', null, 'Fs6', null, 'Cs6', null, 'Fs6', null, null, null,
    ],
    harmony: [
      'Cs5', null, 'A4', null, 'B4', null, 'Cs5', null, 'E5', null, 'B4', null, 'Gs4', null, 'E4', null,
      'A4', null, 'Cs5', null, 'Fs5', null, 'E5', null, 'Cs5', null, 'A4', null, 'Cs5', null, 'E5', null,
      'A4', null, 'D5', null, 'Fs5', null, 'D5', null, 'B4', null, 'E5', null, 'Gs5', null, 'E5', null,
      'Cs5', null, 'Gs5', null, 'F5', null, 'Cs5', null, 'B4', null, 'Gs4', null, 'F4', null, null, null,
      'A4', null, 'Cs5', null, 'Fs5', null, 'Cs5', null, 'B4', null, 'E5', null, 'Gs5', null, 'B4', null,
      'Fs5', null, 'D5', null, 'A4', null, 'D5', null, 'E5', null, 'Gs5', null, 'B5', null, 'Gs5', null,
      'Cs6', null, 'A5', null, 'Fs5', null, 'Cs5', null, 'D5', null, 'Fs5', null, 'A5', null, 'Fs5', null,
      'Cs5', null, 'F5', null, 'Gs5', null, 'F5', null, 'A5', null, 'Fs5', null, 'Cs6', null, null, null,
    ],
    arp: ['Fs3', 'A3', 'Cs4', 'Fs4', 'D3', 'Fs3', 'A3', 'D4', 'E3', 'Gs3', 'B3', 'E4', 'Cs3', 'F3', 'Gs3', 'Cs4'],
    bass: ['Fs2', 'Fs3', 'Fs2', 'Cs3', 'D2', 'D3', 'D2', 'A2', 'E2', 'E3', 'E2', 'B2', 'Cs2', 'Cs3', 'F2', 'Gs2'],
    drums: ['K', 'K', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'O'],
  },

  // 15. 킬러 샌즈 — Megalomaniac / Something New (D minor, 148 BPM · 광기의 심장박동 베이스 + 강렬한 기타!)
  killer: {
    bpm: 148,
    stepsPerBeat: 4,
    leadInst: 'guitar_sq',
    harmInst: 'grand_piano',
    lead: [
      'D5', 'D5', 'F5', 'D5', 'A5', null, 'Gs5', 'G5', 'F5', 'D5', 'C5', 'D5', 'F5', null, 'E5', null,
      'D5', 'D5', 'F5', 'D5', 'Bb5', null, 'A5', 'G5', 'F5', 'E5', 'D5', 'Cs5', 'E5', null, 'A4', null,
      'D5', 'E5', 'F5', 'G5', 'A5', null, 'Bb5', 'A5', 'G5', 'F5', 'E5', 'D5', 'Cs5', null, 'E5', null,
      'F5', 'E5', 'D5', 'C5', 'Bb4', 'C5', 'D5', 'E5', 'F5', null, 'E5', null, 'D5', null, null, null,
      'D6', null, 'A5', null, 'Bb5', 'A5', 'G5', 'F5', 'G5', 'F5', 'E5', 'D5', 'E5', null, 'A5', null,
      'Bb5', 'A5', 'G5', 'F5', 'G5', 'A5', 'Bb5', 'C6', 'D6', null, 'C6', 'Bb5', 'A5', null, 'E5', null,
      'F5', 'A5', 'D6', 'F6', 'E6', 'D6', 'C6', 'Bb5', 'A5', 'G5', 'F5', 'E5', 'D5', 'F5', 'A5', 'Cs6',
      'D6', null, 'A5', null, 'Gs5', 'G5', 'F5', 'D5', 'D6', null, 'A5', null, 'D6', null, null, null,
    ],
    harmony: [
      'A4', null, 'D5', null, 'F5', null, 'D5', null, 'A4', null, 'F4', null, 'A4', null, 'Cs5', null,
      'A4', null, 'D5', null, 'G5', null, 'E5', null, 'D5', null, 'A4', null, 'Cs5', null, 'E4', null,
      'Bb4', null, 'D5', null, 'F5', null, 'D5', null, 'G4', null, 'Bb4', null, 'A4', null, 'Cs5', null,
      'D5', null, 'A4', null, 'G4', null, 'Bb4', null, 'A4', null, 'G4', null, 'F4', null, null, null,
      'F5', null, 'D5', null, 'G5', null, 'D5', null, 'E5', null, 'C5', null, 'Cs5', null, 'E5', null,
      'G5', null, 'D5', null, 'E5', null, 'G5', null, 'A5', null, 'G5', null, 'E5', null, 'Cs5', null,
      'D5', null, 'A5', null, 'G5', null, 'E5', null, 'F5', null, 'D5', null, 'A4', null, 'G5', null,
      'A5', null, 'F5', null, 'D5', null, 'A4', null, 'F5', null, 'D5', null, 'A5', null, null, null,
    ],
    arp: ['D3', 'F3', 'A3', 'D4', 'Bb2', 'D3', 'F3', 'Bb3', 'G2', 'Bb2', 'D3', 'G3', 'A2', 'Cs3', 'E3', 'A3'],
    bass: ['D2', 'D2', 'A2', 'D2', 'Bb1', 'Bb1', 'F2', 'Bb1', 'G1', 'G1', 'D2', 'G1', 'A1', 'A1', 'E2', 'A2'],
    drums: ['K', 'K', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'K', 'S', 'K', 'K', 'S', 'S', 'O'],
  },

  // 16. 더스트 샌즈 — The Murder / Red Megalovania (D minor, 150 BPM)
  dust: {
    bpm: 150,
    stepsPerBeat: 4,
    leadInst: 'metal_saw',
    harmInst: 'grand_piano',
    lead: [
      'D4', 'D4', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'C4', 'C4', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'Bb3', 'Bb3', 'D5', null, 'A4', null, 'Bb4', 'A4', 'G4', null, 'F4', 'E4', 'F4', 'G4', 'A4', null,
      'A4', null, 'D5', null, 'E5', 'F5', 'E5', 'D5', 'Cs5', null, 'A4', null, 'E5', null, 'Cs5', null,
      'D5', null, 'A5', null, 'G5', 'F5', 'E5', 'D5', 'C5', null, 'G5', null, 'F5', 'E5', 'D5', 'C5',
      'Bb4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'Bb5', 'A5', null, 'G5', 'F5', 'E5', null, 'A4', null,
      'D6', null, 'C6', 'Bb5', 'A5', 'G5', 'F5', 'E5', 'F5', 'G5', 'A5', 'Bb5', 'A5', null, 'F5', null,
      'E5', 'F5', 'G5', 'A5', 'Cs6', null, 'A5', null, 'D6', null, 'A5', null, 'D6', null, null, null,
    ],
    harmony: [
      'A4', null, 'F5', null, 'D5', null, 'A4', null, 'G4', null, 'D5', null, 'A4', null, 'F4', null,
      'G4', null, 'E5', null, 'C5', null, 'G4', null, 'F4', null, 'C5', null, 'G4', null, 'E4', null,
      'F4', null, 'D5', null, 'Bb4', null, 'F4', null, 'G4', null, 'D5', null, 'Bb4', null, 'F4', null,
      'E4', null, 'A4', null, 'Cs5', null, 'A4', null, 'G4', null, 'E4', null, 'Cs4', null, 'A3', null,
      'F5', null, 'D5', null, 'A4', null, 'D5', null, 'E5', null, 'C5', null, 'G4', null, 'C5', null,
      'D5', null, 'Bb4', null, 'F4', null, 'Bb4', null, 'Cs5', null, 'A4', null, 'E4', null, 'A4', null,
      'A5', null, 'F5', null, 'D5', null, 'A4', null, 'D5', null, 'F5', null, 'A5', null, 'D5', null,
      'Cs5', null, 'E5', null, 'A5', null, 'E5', null, 'F5', null, 'D5', null, 'A5', null, null, null,
    ],
    arp: ['D3', 'F3', 'A3', 'D4', 'C3', 'E3', 'G3', 'C4', 'Bb2', 'D3', 'F3', 'Bb3', 'A2', 'Cs3', 'E3', 'A3'],
    bass: ['D2', 'D3', 'D2', 'A2', 'C2', 'C3', 'C2', 'G2', 'Bb1', 'Bb2', 'Bb1', 'F2', 'A1', 'A2', 'E2', 'A2'],
    drums: ['K', 'K', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'O'],
  },

  // 17. 호러 샌즈 — Horrorlovania (C minor, 132 BPM · 묵직한 오르간 + 피아노 공포 리프)
  horror: {
    bpm: 132,
    stepsPerBeat: 4,
    leadInst: 'organ_lead',
    harmInst: 'grand_piano',
    lead: [
      'C4', null, 'Eb4', null, 'Fs4', null, 'G4', null, 'Ab4', null, 'G4', 'Fs4', 'Eb4', null, 'D4', null,
      'C4', 'C4', 'C5', null, 'G4', null, 'Fs4', null, 'F4', null, 'Eb4', null, 'C4', 'Eb4', 'F4', null,
      'Ab4', null, 'G4', 'F4', 'Eb4', null, 'D4', 'C4', 'B3', null, 'D4', null, 'G4', null, 'Fs4', null,
      'G4', 'Ab4', 'G4', 'Fs4', 'F4', 'Eb4', 'D4', 'C4', 'B3', null, 'G3', null, 'C4', null, null, null,
      'C5', null, 'G4', null, 'Ab4', 'G4', 'Fs4', 'F4', 'Eb4', null, 'C4', null, 'G4', null, 'Fs4', null,
      'Ab4', null, 'C5', null, 'B4', 'Ab4', 'G4', 'F4', 'G4', null, 'D4', null, 'B4', null, 'G4', null,
      'C5', 'Eb5', 'Fs5', 'G5', 'Ab5', 'G5', 'Fs5', 'Eb5', 'D5', 'C5', 'B4', 'Ab4', 'G4', null, 'F4', null,
      'Eb4', 'G4', 'C5', 'Eb5', 'D5', null, 'B4', null, 'C5', null, 'G4', null, 'C5', null, null, null,
    ],
    harmony: [
      'G3', null, 'C4', null, 'Eb4', null, 'C4', null, 'F3', null, 'Ab3', null, 'C4', null, 'Ab3', null,
      'G3', null, 'C4', null, 'Eb4', null, 'C4', null, 'G3', null, 'B3', null, 'D4', null, 'G3', null,
      'Eb4', null, 'C4', null, 'Ab3', null, 'C4', null, 'D4', null, 'B3', null, 'G3', null, 'B3', null,
      'Eb4', null, 'C4', null, 'G3', null, 'Eb3', null, 'D3', null, 'G3', null, 'C4', null, null, null,
      'G4', null, 'Eb4', null, 'C4', null, 'Eb4', null, 'Ab4', null, 'F4', null, 'C4', null, 'F4', null,
      'Eb4', null, 'Ab4', null, 'G4', null, 'D4', null, 'B3', null, 'G3', null, 'D4', null, 'B3', null,
      'G4', null, 'C5', null, 'Eb5', null, 'C5', null, 'Ab4', null, 'F4', null, 'D4', null, 'B3', null,
      'C4', null, 'Eb4', null, 'G4', null, 'D4', null, 'Eb4', null, 'C4', null, 'G4', null, null, null,
    ],
    arp: ['C3', 'Eb3', 'G3', 'C4', 'Ab2', 'C3', 'Eb3', 'Ab3', 'F2', 'Ab2', 'C3', 'F3', 'G2', 'B2', 'D3', 'G3'],
    bass: ['C2', null, 'C2', 'G2', 'Ab1', null, 'Ab1', 'Eb2', 'F1', null, 'F1', 'C2', 'G1', 'G1', 'B1', 'G1'],
    drums: ['K', null, 'H', null, 'S', null, 'H', 'K', 'K', null, 'H', 'K', 'S', null, 'K', 'O'],
  },

  // 18. 언더펠 샌즈 — Underfell M.E.G.A.L.O.V.A.N.I.A (D minor, 144 BPM · 거친 메탈 기타!)
  fell: {
    bpm: 144,
    stepsPerBeat: 4,
    leadInst: 'metal_saw',
    harmInst: 'guitar_sq',
    lead: [
      'D4', 'D4', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'C4', 'C4', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'B3', 'B3', 'D5', null, 'A4', null, null, 'Gs4', null, 'G4', null, 'F4', null, 'D4', 'F4', 'G4',
      'Bb3', 'Bb3', 'D5', null, 'A4', null, 'G4', 'A4', 'Bb4', null, 'A4', 'G4', 'F4', 'E4', 'D4', null,
      'F5', null, 'F5', 'F5', null, 'F5', null, 'F5', 'D5', null, 'D5', null, 'A4', 'D5', 'F5', null,
      'G5', null, 'G5', 'F5', 'E5', 'D5', 'C5', 'D5', 'E5', null, 'A4', null, 'Cs5', 'E5', 'A5', null,
      'Bb5', 'A5', 'G5', 'F5', 'G5', 'A5', 'Bb5', 'C6', 'D6', null, 'A5', null, 'G5', 'F5', 'E5', 'D5',
      'Cs6', null, 'A5', null, 'G5', 'F5', 'E5', 'Cs5', 'D5', null, 'A5', null, 'D6', null, null, null,
    ],
    harmony: [
      'D5', 'D5', 'A5', null, 'F5', null, null, 'E5', null, 'D5', null, 'C5', null, 'A4', 'C5', 'D5',
      'C5', 'C5', 'A5', null, 'F5', null, null, 'E5', null, 'D5', null, 'C5', null, 'A4', 'C5', 'D5',
      'B4', 'B4', 'A5', null, 'F5', null, null, 'E5', null, 'D5', null, 'C5', null, 'A4', 'C5', 'D5',
      'Bb4', 'Bb4', 'A5', null, 'F5', null, 'D5', null, 'F5', null, 'E5', null, 'Cs5', null, 'A4', null,
      'D5', null, 'A4', null, 'D5', null, 'A4', null, 'F4', null, 'A4', null, 'D5', null, 'A4', null,
      'E5', null, 'C5', null, 'G4', null, 'C5', null, 'Cs5', null, 'E4', null, 'A4', null, 'Cs5', null,
      'F5', null, 'D5', null, 'Bb4', null, 'F5', null, 'A5', null, 'F5', null, 'D5', null, 'A4', null,
      'A5', null, 'E5', null, 'Cs5', null, 'A4', null, 'F5', null, 'D5', null, 'A5', null, null, null,
    ],
    arp: ['D3', 'F3', 'A3', 'D4', 'C3', 'E3', 'G3', 'C4', 'B2', 'D3', 'G3', 'B3', 'Bb2', 'D3', 'F3', 'A3'],
    bass: ['D2', 'D2', 'D3', 'D2', 'C2', 'C2', 'C3', 'C2', 'B1', 'B1', 'B2', 'B1', 'Bb1', 'Bb1', 'A1', 'A2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'K', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'O'],
  },

  // 19. 에픽 샌즈 — Casualty Reborn / Epiclovania (E minor, 154 BPM · 화려한 신스+일렉 기타!)
  epic: {
    bpm: 154,
    stepsPerBeat: 4,
    leadInst: 'guitar_sq',
    harmInst: 'bell',
    lead: [
      'E5', 'E5', 'E6', null, 'B5', null, null, 'Bb5', null, 'A5', null, 'G5', null, 'E5', 'G5', 'A5',
      'D5', 'D5', 'E6', null, 'B5', null, null, 'Bb5', null, 'A5', null, 'G5', null, 'E5', 'G5', 'A5',
      'C5', 'C5', 'E6', null, 'B5', null, 'D6', 'C6', 'B5', 'A5', 'G5', 'Fs5', 'G5', 'A5', 'B5', null,
      'B5', 'A5', 'G5', 'Fs5', 'E5', 'Fs5', 'G5', 'A5', 'B5', null, 'Fs5', null, 'Ds5', null, 'B4', null,
      'G5', null, 'G5', 'A5', 'B5', null, 'E6', null, 'D6', 'C6', 'B5', 'A5', 'B5', null, 'G5', null,
      'A5', 'B5', 'C6', 'D6', 'E6', null, 'D6', 'C6', 'B5', 'A5', 'G5', 'Fs5', 'E5', null, 'B4', null,
      'C6', 'B5', 'A5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'Fs6', 'G6', 'Fs6', 'E6', 'D6', 'C6', 'B5',
      'Ds6', null, 'B5', null, 'Fs5', 'B5', 'Ds6', 'Fs6', 'E6', null, 'B5', null, 'E6', null, null, null,
    ],
    harmony: [
      'B4', null, 'G5', null, 'E5', null, 'B4', null, 'E5', null, 'G5', null, 'B5', null, 'E5', null,
      'A4', null, 'Fs5', null, 'D5', null, 'A4', null, 'D5', null, 'Fs5', null, 'A5', null, 'D5', null,
      'G4', null, 'E5', null, 'C5', null, 'G4', null, 'C5', null, 'E5', null, 'G5', null, 'C5', null,
      'Fs4', null, 'Ds5', null, 'B4', null, 'Fs4', null, 'B4', null, 'Ds5', null, 'Fs5', null, 'B4', null,
      'E5', null, 'B4', null, 'G4', null, 'B4', null, 'D5', null, 'G5', null, 'B5', null, 'D5', null,
      'C5', null, 'E5', null, 'G5', null, 'E5', null, 'B4', null, 'E5', null, 'G5', null, 'B4', null,
      'A4', null, 'C5', null, 'E5', null, 'A5', null, 'G5', null, 'E5', null, 'C5', null, 'G4', null,
      'B4', null, 'Fs5', null, 'Ds5', null, 'B4', null, 'G5', null, 'E5', null, 'B5', null, null, null,
    ],
    arp: ['E3', 'G3', 'B3', 'E4', 'D3', 'Fs3', 'A3', 'D4', 'C3', 'E3', 'G3', 'C4', 'B2', 'Ds3', 'Fs3', 'B3'],
    bass: ['E2', 'E3', 'E2', 'B2', 'D2', 'D3', 'D2', 'A2', 'C2', 'C3', 'C2', 'G2', 'B1', 'B2', 'Fs2', 'B2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'O'],
  },

  // 20. 에러 404 샌즈 — Distortion (C minor, 160 BPM · 초월적 404 신스 메탈 + 피아노!)
  error404: {
    bpm: 160,
    stepsPerBeat: 4,
    leadInst: 'metal_saw',
    harmInst: 'grand_piano',
    glitchChance: 0.12,
    lead: [
      'C5', null, 'G5', null, 'Ab5', 'G5', 'F5', 'Eb5', 'D5', 'Eb5', 'F5', 'G5', 'Eb5', null, 'C5', null,
      'Ab5', null, 'G5', 'F5', 'Eb5', 'D5', 'C5', 'B4', 'C5', 'D5', 'Eb5', 'F5', 'G5', null, 'D5', null,
      'C6', 'B5', 'C6', 'G5', 'Ab5', 'G5', 'F5', 'Eb5', 'F5', 'G5', 'Ab5', 'Bb5', 'C6', null, 'G5', null,
      'F5', 'Eb5', 'D5', 'C5', 'B4', 'C5', 'D5', 'G5', 'B5', null, 'G5', null, 'D5', null, null, null,
      'C6', null, 'Eb6', 'D6', 'C6', 'Bb5', 'Ab5', 'G5', 'Ab5', 'Bb5', 'C6', 'G5', 'F5', null, 'Eb5', null,
      'Ab5', 'G5', 'F5', 'Eb5', 'D5', 'Eb5', 'F5', 'G5', 'Ab5', null, 'G5', null, 'F5', 'Eb5', 'D5', null,
      'C6', 'G5', 'Eb5', 'C5', 'Ab5', 'F5', 'C5', 'Ab4', 'Bb5', 'F5', 'D5', 'Bb4', 'G5', 'D5', 'B4', 'G4',
      'C6', null, 'G5', null, 'B5', 'C6', 'D6', 'G5', 'C6', null, 'G5', null, 'C6', null, null, null,
    ],
    harmony: [
      'G4', null, 'Eb5', null, 'C5', null, 'G4', null, 'F4', null, 'C5', null, 'Ab4', null, 'F4', null,
      'Eb4', null, 'Ab4', null, 'C5', null, 'Ab4', null, 'G4', null, 'D5', null, 'B4', null, 'G4', null,
      'Eb5', null, 'C5', null, 'G4', null, 'C5', null, 'Ab4', null, 'C5', null, 'Eb5', null, 'C5', null,
      'Ab4', null, 'F4', null, 'D4', null, 'B3', null, 'D4', null, 'G4', null, 'B4', null, null, null,
      'G5', null, 'Eb5', null, 'C5', null, 'Eb5', null, 'F5', null, 'C5', null, 'Ab4', null, 'C5', null,
      'F5', null, 'D5', null, 'Bb4', null, 'D5', null, 'G4', null, 'B4', null, 'D5', null, 'G4', null,
      'Eb5', null, 'C5', null, 'F5', null, 'C5', null, 'D5', null, 'Bb4', null, 'B4', null, 'G4', null,
      'Eb5', null, 'C5', null, 'D5', null, 'B4', null, 'Eb5', null, 'C5', null, 'G5', null, null, null,
    ],
    arp: ['C3', 'Eb3', 'G3', 'C4', 'Ab2', 'C3', 'Eb3', 'Ab3', 'Bb2', 'D3', 'F3', 'Bb3', 'G2', 'B2', 'D3', 'G3'],
    bass: ['C2', 'C3', 'C2', 'G2', 'Ab1', 'Ab2', 'Ab1', 'Eb2', 'Bb1', 'Bb2', 'Bb1', 'F2', 'G1', 'G2', 'D2', 'G2'],
    drums: ['K', 'K', 'S', 'K', 'K', 'K', 'S', 'K', 'K', 'K', 'S', 'K', 'S', 'S', 'K', 'O'],
  },

  // 21. 리퍼 샌즈 — Decay / Black Roses (A minor, 142 BPM · 비장한 오르간 + 영혼 벨!)
  reaper: {
    bpm: 142,
    stepsPerBeat: 4,
    leadInst: 'organ_lead',
    harmInst: 'bell',
    lead: [
      'A4', null, 'C5', 'E5', 'A5', null, 'G5', 'F5', 'E5', null, 'D5', 'C5', 'B4', null, 'E4', null,
      'F5', null, 'E5', 'D5', 'C5', 'B4', 'A4', 'Gs4', 'A4', null, 'C5', null, 'E5', null, null, null,
      'A5', null, 'G5', 'F5', 'E5', 'F5', 'G5', 'A5', 'F5', null, 'D5', null, 'B4', null, 'E5', null,
      'Gs5', null, 'A5', 'B5', 'C6', 'B5', 'A5', 'Gs5', 'E5', null, 'B4', null, 'Gs4', null, null, null,
      'A5', 'E5', 'C5', 'E5', 'F5', 'C5', 'A4', 'C5', 'D5', 'F5', 'A5', 'F5', 'E5', null, 'Gs5', null,
      'A5', 'B5', 'C6', 'B5', 'A5', 'G5', 'F5', 'E5', 'D5', 'E5', 'F5', 'G5', 'E5', null, 'B4', null,
      'C6', null, 'B5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5', 'D5', 'E5', 'F5', 'E5', null, 'C5', null,
      'B4', 'E5', 'Gs5', 'B5', 'E6', null, 'Gs5', null, 'A5', null, 'E5', null, 'A5', null, null, null,
    ],
    harmony: [
      'E4', null, 'A4', null, 'C5', null, 'A4', null, 'C5', null, 'A4', null, 'Gs4', null, 'E4', null,
      'A4', null, 'F4', null, 'E4', null, 'C4', null, 'E4', null, 'A4', null, 'C5', null, null, null,
      'E5', null, 'C5', null, 'A4', null, 'C5', null, 'A4', null, 'F4', null, 'Gs4', null, 'B4', null,
      'B4', null, 'E5', null, 'Gs5', null, 'E5', null, 'B4', null, 'Gs4', null, 'E4', null, null, null,
      'C5', null, 'A4', null, 'A4', null, 'F4', null, 'F4', null, 'A4', null, 'Gs4', null, 'B4', null,
      'E5', null, 'A5', null, 'C5', null, 'A4', null, 'F4', null, 'A4', null, 'Gs4', null, 'E4', null,
      'A5', null, 'F5', null, 'D5', null, 'A4', null, 'A4', null, 'C5', null, 'A4', null, 'E4', null,
      'Gs4', null, 'B4', null, 'E5', null, 'B4', null, 'C5', null, 'A4', null, 'E5', null, null, null,
    ],
    arp: ['A3', 'C4', 'E4', 'A4', 'F3', 'A3', 'C4', 'F4', 'D3', 'F3', 'A3', 'D4', 'E3', 'Gs3', 'B3', 'E4'],
    bass: ['A1', null, 'A2', 'E2', 'F1', null, 'F2', 'C2', 'D2', null, 'D2', 'A2', 'E2', 'E2', 'Gs2', 'E2'],
    drums: ['K', null, 'H', 'K', 'S', null, 'H', 'H', 'K', 'K', 'H', null, 'S', null, 'K', 'O'],
  },

  // 22. 아젬 샌즈 — AGEM (No AU · D minor, 162 BPM · 역방향 메갈로바니아 정의·인내 듀얼 신스 리프!)
  agem: {
    bpm: 162,
    stepsPerBeat: 4,
    leadInst: 'guitar_sq',
    harmInst: 'metal_saw',
    lead: [
      'G4', 'F4', 'D4', null, 'F4', null, 'G4', 'Gs4', 'A4', null, 'D5', null, 'D4', 'D4', null, null,
      'A4', 'Gs4', 'G4', 'F4', 'D4', 'F4', 'G4', 'A4', 'C5', null, 'D5', null, 'A4', null, null, null,
      'Bb4', 'A4', 'G4', 'F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', null, 'F5', null, 'E5', 'D5', 'C5', null,
      'A4', 'C5', 'D5', 'E5', 'F5', 'G5', 'Gs5', 'A5', 'D6', null, 'A5', null, 'G5', 'F5', 'D5', null,
      'D6', null, 'C6', 'Bb5', 'A5', null, 'Gs5', 'G5', 'F5', 'G5', 'A5', 'D6', 'C6', null, 'A5', null,
      'Bb5', null, 'A5', 'G5', 'F5', 'E5', 'D5', 'F5', 'G5', 'Gs5', 'A5', 'C6', 'D6', null, 'A5', null,
      'F5', 'G5', 'A5', 'Bb5', 'C6', 'Bb5', 'A5', 'G5', 'E5', 'F5', 'G5', 'A5', 'Bb5', 'A5', 'G5', 'F5',
      'D5', 'F5', 'A5', 'D6', 'F6', null, 'E6', 'D6', 'Cs6', null, 'A5', null, 'D6', null, null, null,
    ],
    harmony: [
      'D4', null, 'A4', null, 'F4', null, 'D4', null, 'C4', null, 'G4', null, 'E4', null, 'C4', null,
      'Bb3', null, 'F4', null, 'D4', null, 'Bb3', null, 'A3', null, 'E4', null, 'Cs4', null, 'A3', null,
      'G4', null, 'Bb4', null, 'D5', null, 'Bb4', null, 'A4', null, 'C5', null, 'E5', null, 'C5', null,
      'F4', null, 'A4', null, 'D5', null, 'F5', null, 'A5', null, 'E5', null, 'D5', null, null, null,
      'A5', null, 'F5', null, 'D5', null, 'F5', null, 'G5', null, 'E5', null, 'C5', null, 'E5', null,
      'F5', null, 'D5', null, 'Bb4', null, 'D5', null, 'E5', null, 'Cs5', null, 'A4', null, 'Cs5', null,
      'D5', null, 'F5', null, 'G5', null, 'Bb5', null, 'C5', null, 'E5', null, 'G5', null, 'E5', null,
      'A4', null, 'D5', null, 'A5', null, 'F5', null, 'E5', null, 'Cs5', null, 'A5', null, null, null,
    ],
    arp: ['D3', 'F3', 'A3', 'D4', 'C3', 'E3', 'G3', 'C4', 'Bb2', 'D3', 'F3', 'Bb3', 'A2', 'Cs3', 'E3', 'A3'],
    bass: ['D2', 'D2', 'A2', 'D2', 'C2', 'C2', 'G2', 'C2', 'Bb1', 'Bb1', 'F2', 'Bb1', 'A1', 'A1', 'E2', 'A2'],
    drums: ['K', 'K', 'H', 'K', 'S', 'H', 'K', 'H', 'K', 'K', 'H', 'K', 'S', 'K', 'H', 'O'],
  },

  // 23. 사츠진키 샌즈 — The Satsujinki (Murder Time Trio Phase 3 · F# minor, 174 BPM · 극한 4팔 살인귀 메탈+오르간!)
  satsujinki: {
    bpm: 174,
    stepsPerBeat: 4,
    leadInst: 'metal_saw',
    harmInst: 'organ_lead',
    glitchChance: 0.08,
    lead: [
      'Fs5', 'Fs5', 'A5', 'Gs5', 'Fs5', 'E5', 'Ds5', 'Cs5', 'Fs5', 'Gs5', 'A5', 'B5', 'Cs6', null, 'Gs5', null,
      'A5', 'Gs5', 'Fs5', 'E5', 'D5', 'Cs5', 'B4', 'Cs5', 'D5', 'E5', 'Fs5', 'Gs5', 'F5', null, 'Cs5', null,
      'Fs5', 'A5', 'Cs6', 'Fs6', 'E6', 'D6', 'Cs6', 'B5', 'A5', 'B5', 'Cs6', 'D6', 'Cs6', 'B5', 'A5', 'Gs5',
      'Fs5', 'E5', 'D5', 'Cs5', 'B4', 'Cs5', 'D5', 'F5', 'Gs5', 'B5', 'Cs6', 'F6', 'Cs6', null, null, null,
      'Fs6', null, 'E6', 'D6', 'Cs6', 'B5', 'A5', 'Gs5', 'Fs5', 'Gs5', 'A5', 'B5', 'Cs6', null, 'A5', null,
      'D6', null, 'Cs6', 'B5', 'A5', 'Gs5', 'Fs5', 'E5', 'D5', 'Fs5', 'A5', 'D6', 'Cs6', null, 'Gs5', null,
      'B5', 'A5', 'Gs5', 'Fs5', 'E5', 'Fs5', 'Gs5', 'A5', 'B5', 'Cs6', 'D6', 'E6', 'F6', 'E6', 'D6', 'Cs6',
      'Fs6', 'Cs6', 'A5', 'Fs5', 'Cs6', 'Gs5', 'F5', 'Cs5', 'Fs5', null, 'Cs6', null, 'Fs6', null, null, null,
    ],
    harmony: [
      'Cs5', null, 'Fs5', null, 'A5', null, 'Fs5', null, 'B4', null, 'D5', null, 'Fs5', null, 'D5', null,
      'D5', null, 'Fs5', null, 'A5', null, 'Fs5', null, 'Cs5', null, 'F5', null, 'Gs5', null, 'F5', null,
      'A5', null, 'Fs5', null, 'Cs5', null, 'Fs5', null, 'D5', null, 'Fs5', null, 'A5', null, 'Fs5', null,
      'B4', null, 'D5', null, 'Gs4', null, 'B4', null, 'Cs5', null, 'F5', null, 'Gs5', null, null, null,
      'Cs6', null, 'A5', null, 'Fs5', null, 'A5', null, 'B5', null, 'Fs5', null, 'D5', null, 'Fs5', null,
      'A5', null, 'Fs5', null, 'D5', null, 'Fs5', null, 'Gs5', null, 'F5', null, 'Cs5', null, 'F5', null,
      'D5', null, 'Fs5', null, 'B4', null, 'D5', null, 'Cs5', null, 'F5', null, 'Gs5', null, 'B5', null,
      'A5', null, 'Fs5', null, 'Gs5', null, 'F5', null, 'Cs5', null, 'A5', null, 'Cs6', null, null, null,
    ],
    arp: ['Fs3', 'A3', 'Cs4', 'Fs4', 'D3', 'Fs3', 'A3', 'D4', 'B2', 'D3', 'Fs3', 'B3', 'Cs3', 'F3', 'Gs3', 'Cs4'],
    bass: ['Fs1', 'Fs2', 'Fs1', 'Cs2', 'D2', 'D2', 'A2', 'D2', 'B1', 'B2', 'B1', 'Fs2', 'Cs2', 'Cs2', 'Gs2', 'Cs2'],
    drums: ['K', 'K', 'S', 'K', 'K', 'K', 'S', 'K', 'K', 'K', 'S', 'K', 'S', 'K', 'S', 'O'],
  },

  // 24. 트랜샌트 샌즈 — Geometric Never-Ending Crisis [GENESIS] (Void Time Trio Phase 4 · E minor, 168 BPM · 신격 오케스트라 벨+피아노+신스!)
  transcend: {
    bpm: 168,
    stepsPerBeat: 4,
    leadInst: 'bell',
    harmInst: 'grand_piano',
    lead: [
      'E5', 'G5', 'B5', 'E6', 'D6', 'B5', 'G5', 'B5', 'C6', 'B5', 'A5', 'G5', 'Fs5', 'G5', 'A5', 'B5',
      'E6', null, 'Ds6', 'E6', 'G6', null, 'Fs6', 'E6', 'D6', 'C6', 'B5', 'A5', 'B5', null, 'Fs5', null,
      'G5', 'B5', 'D6', 'G6', 'Fs6', 'E6', 'D6', 'C6', 'B5', 'A5', 'G5', 'Fs5', 'E5', 'Fs5', 'G5', 'A5',
      'B5', 'Ds6', 'Fs6', 'B6', 'A6', 'G6', 'Fs6', 'Ds6', 'E6', null, 'B5', null, 'G5', null, null, null,
      'E6', 'B5', 'G5', 'B5', 'C6', 'G5', 'E5', 'G5', 'D6', 'A5', 'Fs5', 'A5', 'B5', 'Fs5', 'Ds5', 'Fs5',
      'E6', 'Fs6', 'G6', 'A6', 'B6', 'A6', 'G6', 'Fs6', 'E6', 'D6', 'C6', 'B5', 'A5', 'B5', 'C6', 'D6',
      'E6', null, 'G6', null, 'Fs6', 'E6', 'D6', 'C6', 'B5', 'C6', 'D6', 'E6', 'Fs6', null, 'Ds6', null,
      'E6', 'G6', 'B6', 'E6', 'Fs6', 'A6', 'B6', 'Ds6', 'E6', null, 'B5', null, 'E6', null, null, null,
    ],
    harmony: [
      'B4', null, 'E5', null, 'G5', null, 'E5', null, 'E5', null, 'G5', null, 'C5', null, 'G5', null,
      'G5', null, 'B5', null, 'E5', null, 'G5', null, 'Fs5', null, 'A5', null, 'Ds5', null, 'B4', null,
      'D5', null, 'G5', null, 'B5', null, 'G5', null, 'C5', null, 'E5', null, 'G5', null, 'E5', null,
      'Fs5', null, 'B5', null, 'Ds5', null, 'Fs5', null, 'G5', null, 'E5', null, 'B4', null, null, null,
      'G5', null, 'E5', null, 'E5', null, 'C5', null, 'Fs5', null, 'D5', null, 'Ds5', null, 'B4', null,
      'B5', null, 'G5', null, 'E5', null, 'G5', null, 'A5', null, 'E5', null, 'C5', null, 'E5', null,
      'B5', null, 'G5', null, 'A5', null, 'Fs5', null, 'G5', null, 'E5', null, 'B5', null, 'Fs5', null,
      'G5', null, 'B5', null, 'A5', null, 'Fs5', null, 'G5', null, 'E5', null, 'B5', null, null, null,
    ],
    arp: ['E3', 'G3', 'B3', 'E4', 'C3', 'E3', 'G3', 'C4', 'D3', 'Fs3', 'A3', 'D4', 'B2', 'Ds3', 'Fs3', 'B3'],
    bass: ['E2', null, 'E2', 'B2', 'C2', null, 'C2', 'G2', 'D2', null, 'D2', 'A2', 'B1', 'B2', 'Fs2', 'B2'],
    drums: ['K', 'H', 'H', 'K', 'S', 'H', 'K', 'H', 'K', 'K', 'H', 'K', 'S', 'H', 'K', 'O'],
  },

  // 25. 제빌 — THE WORLD REVOLVING (Deltarune · G minor, 190 BPM · 광란의 서커스 카오스 멜로디!)
  jevil: {
    bpm: 190,
    stepsPerBeat: 4,
    leadInst: 'chip_sq',
    harmInst: 'bell',
    lead: [
      'G5', 'Bb5', 'D6', 'C6', 'Bb5', 'A5', 'G5', 'F5', 'Eb5', 'G5', 'Bb5', 'A5', 'G5', 'Fs5', 'G5', null,
      'D5', 'G5', 'Bb5', 'D6', 'F6', 'Eb6', 'D6', 'C6', 'Bb5', 'A5', 'G5', 'Fs5', 'D5', null, null, null,
      'Eb5', 'G5', 'Bb5', 'Eb6', 'D6', 'C6', 'Bb5', 'A5', 'G5', 'Bb5', 'D6', 'F6', 'E6', 'D6', 'Cs6', null,
      'D6', 'C6', 'Bb5', 'A5', 'G5', 'Fs5', 'G5', 'A5', 'Bb5', 'C6', 'D6', 'Fs5', 'G5', null, null, null,
    ],
    harmony: [
      'D5', null, 'G5', null, 'F5', null, 'D5', null, 'Bb4', null, 'Eb5', null, 'D5', null, 'Bb4', null,
      'Bb4', null, 'D5', null, 'A5', null, 'F5', null, 'G5', null, 'D5', null, 'A4', null, null, null,
      'Bb4', null, 'Eb5', null, 'G5', null, 'Eb5', null, 'D5', null, 'G5', null, 'Bb5', null, 'A5', null,
      'Fs5', null, 'D5', null, 'Bb4', null, 'D5', null, 'G5', null, 'A5', null, 'D5', null, null, null,
    ],
    arp: ['G3', 'Bb3', 'D4', 'G4', 'Eb3', 'G3', 'Bb3', 'Eb4', 'C3', 'Eb3', 'G3', 'C4', 'D3', 'Fs3', 'A3', 'D4'],
    bass: ['G2', null, 'D2', 'G2', 'Eb2', null, 'Bb2', 'Eb2', 'C2', null, 'G2', 'C2', 'D2', 'D2', 'Fs2', 'D2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'H', 'K', 'S', 'K', 'O'],
  },

  // 26. 스팸톤 NEO — BIG SHOT (Deltarune Ch.2 · C minor, 152 BPM · 펑키 브라스 + 네오 신스!)
  spamton_neo: {
    bpm: 152,
    stepsPerBeat: 4,
    leadInst: 'funk_brass',
    harmInst: 'guitar_sq',
    glitchChance: 0.08,
    lead: [
      'C5', null, 'Eb5', 'F5', 'G5', null, 'Bb5', 'G5', 'F5', 'Eb5', 'C5', 'Eb5', 'F5', null, 'D5', null,
      'C5', 'Eb5', 'G5', 'C6', 'Bb5', null, 'G5', 'F5', 'Eb5', 'F5', 'G5', 'Bb5', 'C6', null, null, null,
      'Ab5', null, 'G5', 'F5', 'G5', null, 'Eb5', 'C5', 'F5', 'G5', 'Ab5', 'Bb5', 'G5', null, 'D5', null,
      'C6', 'Bb5', 'G5', 'F5', 'Eb5', 'F5', 'G5', 'B5', 'C6', null, 'G5', null, 'C6', null, null, null,
    ],
    harmony: [
      'G4', null, 'C5', null, 'Eb5', null, 'C5', null, 'Ab4', null, 'C5', null, 'Bb4', null, 'G4', null,
      'Eb4', null, 'G4', null, 'Bb4', null, 'G4', null, 'G4', null, 'B4', null, 'D5', null, null, null,
      'C5', null, 'Ab4', null, 'Eb5', null, 'C5', null, 'Ab4', null, 'F4', null, 'B4', null, 'G4', null,
      'Eb5', null, 'C5', null, 'G4', null, 'B4', null, 'Eb5', null, 'C5', null, 'G5', null, null, null,
    ],
    arp: ['C3', 'Eb3', 'G3', 'C4', 'Ab2', 'C3', 'Eb3', 'Ab3', 'F2', 'Ab2', 'C3', 'F3', 'G2', 'B2', 'D3', 'G3'],
    bass: ['C2', null, 'C2', 'G2', 'Ab1', null, 'Ab1', 'Eb2', 'F1', null, 'F1', 'C2', 'G1', 'G2', 'B1', 'D2'],
    drums: ['K', 'H', 'H', 'K', 'S', 'H', 'K', 'H', 'K', 'K', 'H', 'K', 'S', 'H', 'K', 'O'],
  },

  // 27. 언다인 더 언다잉 — Battle Against a True Hero (C minor, 150 BPM · 비장한 영웅 피아노+신스!)
  undyne_undying: {
    bpm: 150,
    stepsPerBeat: 4,
    leadInst: 'grand_piano',
    harmInst: 'guitar_sq',
    lead: [
      'C5', null, 'G5', null, 'F5', 'G5', 'Ab5', 'G5', 'F5', null, 'Eb5', 'D5', 'C5', null, 'G4', null,
      'Ab4', 'C5', 'Eb5', 'G5', 'F5', null, 'Eb5', 'D5', 'Eb5', 'F5', 'G5', 'Bb5', 'G5', null, null, null,
      'C6', null, 'Bb5', 'Ab5', 'G5', null, 'F5', 'Eb5', 'F5', 'G5', 'Ab5', 'C6', 'Bb5', null, 'G5', null,
      'Ab5', 'G5', 'F5', 'Eb5', 'D5', 'Eb5', 'F5', 'G5', 'C6', null, 'G5', null, 'C6', null, null, null,
    ],
    harmony: [
      'G4', null, 'Eb5', null, 'C5', null, 'G4', null, 'Ab4', null, 'C5', null, 'G4', null, 'Eb4', null,
      'F4', null, 'Ab4', null, 'Bb4', null, 'F4', null, 'G4', null, 'B4', null, 'D5', null, null, null,
      'Eb5', null, 'C5', null, 'Eb5', null, 'C5', null, 'C5', null, 'Ab4', null, 'D5', null, 'Bb4', null,
      'C5', null, 'Ab4', null, 'G4', null, 'B4', null, 'Eb5', null, 'C5', null, 'G5', null, null, null,
    ],
    arp: ['C3', 'Eb3', 'G3', 'C4', 'Ab2', 'C3', 'Eb3', 'Ab3', 'Bb2', 'D3', 'F3', 'Bb3', 'G2', 'B2', 'D3', 'G3'],
    bass: ['C2', null, 'C2', 'G2', 'Ab1', null, 'Ab1', 'Eb2', 'Bb1', null, 'Bb1', 'F2', 'G1', 'G1', 'B1', 'D2'],
    drums: ['K', null, 'H', 'K', 'S', null, 'H', 'K', 'K', 'K', 'H', null, 'S', 'K', 'H', 'O'],
  },

  // 28. 아스고어 — ASGORE (F# minor, 128 BPM · 웅장한 지하세계 왕의 오르간!)
  asgore: {
    bpm: 128,
    stepsPerBeat: 4,
    leadInst: 'organ_lead',
    harmInst: 'grand_piano',
    lead: [
      'Fs4', 'A4', 'Cs5', null, 'B4', 'A4', 'Gs4', 'Fs4', 'E4', 'Gs4', 'B4', null, 'A4', 'Gs4', 'Fs4', 'E4',
      'D4', 'Fs4', 'A4', null, 'Cs5', 'B4', 'A4', 'Gs4', 'Fs4', null, 'Cs5', null, 'Gs4', null, null, null,
      'Fs5', null, 'E5', 'D5', 'Cs5', 'B4', 'A4', 'Gs4', 'A4', 'B4', 'Cs5', 'D5', 'Cs5', null, 'Gs4', null,
      'D5', 'Cs5', 'B4', 'A4', 'Gs4', 'A4', 'B4', 'Cs5', 'Fs5', null, 'Cs5', null, 'Fs5', null, null, null,
    ],
    harmony: [
      'Cs4', null, 'Fs4', null, 'A4', null, 'Fs4', null, 'B3', null, 'E4', null, 'Gs4', null, 'E4', null,
      'A3', null, 'D4', null, 'Fs4', null, 'D4', null, 'Cs4', null, 'F4', null, 'Gs4', null, null, null,
      'A4', null, 'Fs4', null, 'E4', null, 'Cs4', null, 'D4', null, 'Fs4', null, 'F4', null, 'Cs4', null,
      'Fs4', null, 'D4', null, 'Cs4', null, 'F4', null, 'A4', null, 'Fs4', null, 'Cs5', null, null, null,
    ],
    arp: ['Fs3', 'A3', 'Cs4', 'Fs4', 'E3', 'Gs3', 'B3', 'E4', 'D3', 'Fs3', 'A3', 'D4', 'Cs3', 'F3', 'Gs3', 'Cs4'],
    bass: ['Fs1', null, 'Fs2', 'Cs2', 'E1', null, 'E2', 'B1', 'D2', null, 'D2', 'A2', 'Cs2', 'Cs2', 'Gs2', 'Cs2'],
    drums: ['K', null, 'H', null, 'S', null, 'H', 'K', 'K', null, 'H', 'K', 'S', null, 'K', 'O'],
  },

  // 29. 메타톤 EX — Death by Glamour (E minor, 148 BPM · 화려한 디스코 브라스+신스!)
  mettaton_ex: {
    bpm: 148,
    stepsPerBeat: 4,
    leadInst: 'funk_brass',
    harmInst: 'bell',
    lead: [
      'E5', null, 'G5', 'A5', 'B5', null, 'D6', 'B5', 'A5', 'G5', 'E5', 'G5', 'A5', null, 'Fs5', null,
      'E5', 'G5', 'B5', 'E6', 'D6', null, 'B5', 'A5', 'G5', 'A5', 'B5', 'D6', 'E6', null, null, null,
      'C6', null, 'B5', 'A5', 'B5', null, 'G5', 'E5', 'A5', 'B5', 'C6', 'D6', 'B5', null, 'Fs5', null,
      'E6', 'D6', 'B5', 'A5', 'G5', 'A5', 'B5', 'Ds6', 'E6', null, 'B5', null, 'E6', null, null, null,
    ],
    harmony: [
      'B4', null, 'E5', null, 'G5', null, 'E5', null, 'C5', null, 'E5', null, 'D5', null, 'B4', null,
      'G4', null, 'B4', null, 'D5', null, 'B4', null, 'B4', null, 'Ds5', null, 'Fs5', null, null, null,
      'E5', null, 'C5', null, 'G5', null, 'E5', null, 'C5', null, 'A4', null, 'Ds5', null, 'B4', null,
      'G5', null, 'E5', null, 'B4', null, 'Ds5', null, 'G5', null, 'E5', null, 'B5', null, null, null,
    ],
    arp: ['E3', 'G3', 'B3', 'E4', 'C3', 'E3', 'G3', 'C4', 'A2', 'C3', 'E3', 'A3', 'B2', 'Ds3', 'Fs3', 'B3'],
    bass: ['E2', null, 'E2', 'B2', 'C2', null, 'C2', 'G2', 'A1', null, 'A1', 'E2', 'B1', 'B2', 'Ds2', 'Fs2'],
    drums: ['K', 'H', 'H', 'K', 'S', 'H', 'K', 'H', 'K', 'H', 'H', 'K', 'S', 'H', 'K', 'O'],
  },

  // 30. 아스리엘 드리무어 — Hopes and Dreams (B minor, 171 BPM · 희망과 꿈의 하이퍼 기타+벨!)
  asriel: {
    bpm: 171,
    stepsPerBeat: 4,
    leadInst: 'guitar_sq',
    harmInst: 'bell',
    lead: [
      'B5', null, 'Fs5', null, 'E5', null, 'Fs5', 'A5', 'B5', null, 'D6', null, 'Cs6', null, 'A5', null,
      'G5', null, 'A5', null, 'B5', null, 'Cs6', 'D6', 'E6', null, 'D6', 'Cs6', 'B5', null, 'A5', null,
      'B5', 'Cs6', 'D6', 'E6', 'Fs6', null, 'E6', 'D6', 'Cs6', 'D6', 'E6', 'Fs6', 'E6', null, 'Cs6', null,
      'D6', 'Cs6', 'B5', 'A5', 'G5', 'A5', 'B5', 'Cs6', 'D6', null, 'A5', null, 'B5', null, null, null,
    ],
    harmony: [
      'Fs5', null, 'D5', null, 'B4', null, 'D5', null, 'G5', null, 'D5', null, 'E5', null, 'Cs5', null,
      'D5', null, 'G5', null, 'Fs5', null, 'A5', null, 'A5', null, 'E5', null, 'Fs5', null, 'D5', null,
      'G5', null, 'B5', null, 'A5', null, 'Fs5', null, 'E5', null, 'A5', null, 'Cs5', null, 'A4', null,
      'Fs5', null, 'D5', null, 'E5', null, 'G5', null, 'Fs5', null, 'D5', null, 'Fs5', null, null, null,
    ],
    arp: ['G3', 'B3', 'D4', 'G4', 'A3', 'Cs4', 'E4', 'A4', 'B3', 'D4', 'Fs4', 'B4', 'Fs3', 'A3', 'Cs4', 'Fs4'],
    bass: ['G2', null, 'G2', 'D2', 'A2', null, 'A2', 'E2', 'B1', null, 'B1', 'Fs2', 'Fs1', 'A1', 'Cs2', 'Fs2'],
    drums: ['K', 'H', 'H', 'K', 'S', 'H', 'K', 'H', 'K', 'K', 'H', 'K', 'S', 'H', 'K', 'O'],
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
    this.externalBgmActive = false;
  }

  setExternalBgmActive(active) {
    this.externalBgmActive = Boolean(active);
    if (this.externalBgmActive && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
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
      this.master.gain.value = this.muted ? 0 : 0.86;
      this.compressor.connect(this.master);
      this.master.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.45;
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

      // Crunchy Earthbound/Megalovania Overdrive Electric Guitar WaveShaper!
      this.overdrive = this.ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = ((3 + 18) * x * 20 * (Math.PI / 180)) / (Math.PI + 18 * Math.abs(x));
      }
      this.overdrive.curve = curve;
      this.overdrive.oversample = '2x';
      const cabEq = this.ctx.createBiquadFilter();
      cabEq.type = 'lowpass';
      cabEq.frequency.value = 3400;
      const odGain = this.ctx.createGain();
      odGain.gain.value = 0.55;
      this.overdrive.connect(cabEq);
      cabEq.connect(odGain);
      odGain.connect(this.bgmGain);
      if (this.echoSend) odGain.connect(this.echoSend);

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
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.86;
    if (this.customAudioEl) this.customAudioEl.muted = this.muted;
  }

  setCustomTrack(bossId, objectUrl) {
    if (!this.customTracks) this.customTracks = {};
    if (this.customTracks[bossId]) {
      try { URL.revokeObjectURL(this.customTracks[bossId]); } catch { /* ignore */ }
    }
    this.customTracks[bossId] = objectUrl;
  }

  hasCustomTrack(bossId) {
    return Boolean(this.customTracks && this.customTracks[bossId]);
  }

  stopBgm() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.customAudioEl) {
      try {
        this.customAudioEl.pause();
        this.customAudioEl.currentTime = 0;
      } catch { /* ignore */ }
      this.customAudioEl = null;
    }
    this.currentId = null;
  }

  playTheme(bossId, phase = 0, opts = {}) {
    // Last Breath (P1->P2->P3) & Error!Sans (P1->P2->P3 Anti-Void Collapse) phase track switching!
    const trackKey = getAuTrackKey(bossId, phase);
    const synthAlias = {
      insanity: 'satsujinki',
      sudden_changes: 'agem',
      green_sans: 'fresh',
      alpha: 'error404',
      omni: 'transcend',
      hardmode: 'last_breath_p2',
      delta_sans: 'disbelief',
      roaring_knight: 'nightmare',
      hacker_p2: 'hacker',
      hacker_p3: 'fatal_error',
      geno: 'last_breath',
      dustbelief: 'disbelief_p2',
      king_multiverse: 'error404',
      seraphim: 'asriel',
    };
    const theme = AU_THEMES[trackKey] || AU_THEMES[synthAlias[trackKey]] || AU_THEMES.last_breath;
    const key = `${trackKey}_${phase}`;
    const forceSynth = Boolean(opts && opts.forceSynth);

    // If user loaded a custom local MP3/WAV track for this boss, play it directly in loop!
    const customUrl = this.customTracks && (this.customTracks[trackKey] || this.customTracks[bossId]);
    if (!forceSynth && this.externalBgmActive && !customUrl) {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
      this.currentId = key;
      return;
    }

    if (this.currentId === key && (this.timer || this.customAudioEl)) return;
    this.stopBgm();
    this.ensureContext();
    this.currentId = key;
    this.step = 0;

    if (customUrl && typeof Audio !== 'undefined') {
      const el = new Audio(customUrl);
      el.loop = true;
      el.volume = 0.65;
      el.muted = this.muted;
      el.play().catch(() => {});
      this.customAudioEl = el;
      return;
    }

    const spb = theme.stepsPerBeat || 4;
    const bpmBoost = bossId === 'last_breath' || bossId === 'disbelief' || trackKey === 'error_p3' ? 1.0 : phase >= 1 ? 1.1 : 1.0;
    const stepMs = Math.max(65, Math.round(60000 / (theme.bpm * bpmBoost * spb)));

    const tick = () => {
      const ctx = this.ctx;
      if (!ctx || this.muted || ctx.state !== 'running') return;
      const idx = this.step++;
      const dur = (stepMs / 1000) * 1.05;
      const sectionB = Math.floor(idx / 64) % 2 === 1;
      const isDrop = idx > 0 && idx % 64 === 0;
      const lNote = theme.lead[idx % theme.lead.length];
      const hNote = theme.harmony ? theme.harmony[idx % theme.harmony.length] : null;
      // Align 4-chord arp & bass arrays to 1 chord per 16-step bar (fixes 4x harmonic clash!)
      const barIdx = Math.floor(idx / 16) % 4;
      const stepInBar = idx % 16;
      const aNote = theme.arp.length === 16
        ? theme.arp[barIdx * 4 + (stepInBar % 4)]
        : theme.arp[idx % theme.arp.length];
      const bNote = theme.bass.length === 16
        ? (stepInBar % 2 === 0 ? theme.bass[barIdx * 4 + Math.floor(stepInBar / 4)] : null)
        : theme.bass[idx % theme.bass.length];
      const dHit = theme.drums[idx % theme.drums.length];

      const isGlitch = theme.glitchChance && Math.random() < theme.glitchChance;

      if (isDrop) this._drumCrash();

      if (lNote && NOTE_FREQ[lNote]) {
        // For 64-step tracks, automatically lift Section B slightly richer/brighter so every track evolves like an 8-bar song!
        const lift = theme.lead.length <= 64 && sectionB && idx % 16 < 12 ? 1 : 1;
        const f = NOTE_FREQ[lNote] * lift * (isGlitch ? (Math.random() > 0.5 ? 1.06 : 0.94) : 1);
        this._playVoiceInst(f, dur * 1.25, theme.leadInst, sectionB ? 0.27 : 0.24, true);
      }
      if (hNote && NOTE_FREQ[hNote]) {
        const hFreq = NOTE_FREQ[hNote] * (theme.lead.length <= 64 && sectionB ? 2 : 1);
        this._playVoiceInst(hFreq > 2600 ? NOTE_FREQ[hNote] : hFreq, dur * 1.15, theme.harmInst || 'grand_piano', sectionB ? 0.14 : 0.11, true);
      }
      if (aNote && NOTE_FREQ[aNote]) {
        this._playVoiceInst(NOTE_FREQ[aNote], dur * 0.72, 'arp_tri', 0.095, false);
      }
      if (bNote && NOTE_FREQ[bNote]) {
        this._playBass(NOTE_FREQ[bNote], dur * 1.25, sectionB ? 0.31 : 0.27);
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
    } else if (inst === 'grand_piano') {
      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(freq, now);
      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(freq * 2, now);
      const o3 = ctx.createOscillator();
      o3.type = 'sine';
      o3.frequency.setValueAtTime(freq * 3, now);
      oscs.push(o1, o2, o3);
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
    if ((inst === 'guitar_sq' || inst === 'metal_saw') && this.overdrive) {
      g.connect(this.overdrive);
    } else {
      g.connect(this.bgmGain);
      if (sendEcho && this.echoSend) g.connect(this.echoSend);
    }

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

  _drumCrash() {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 4200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.bgmGain);
    src.start(now);
    src.stop(now + 0.44);
  }

  playCutsceneCue(bossId) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    // Play each boss's iconic 4-note entrance leitmotif sting!
    const cues = {
      disbelief: ['Gs4', 'Fs4', 'Gs4', 'B4'],
      last_breath: ['D4', 'D4', 'D5', 'A4'],
      bad_time_trio: ['Cs4', 'E4', 'Gs4', 'Cs5'],
      ink: ['D4', 'F4', 'A4', 'D5'],
      fresh: ['G4', 'Bb4', 'C5', 'D5'],
      dusttrust: ['B3', 'D4', 'Fs4', 'B4'],
      dustdust: ['Cs4', 'E4', 'G4', 'Cs5'],
      error: ['D4', 'Ds4', 'A4', 'Gs4'],
      fatal_error: ['C4', 'Cs4', 'G4', 'Fs4'],
      swap: ['C5', 'E5', 'G5', 'C6'],
      nightmare: ['A3', 'C4', 'E4', 'Eb4'],
      dream: ['G4', 'B4', 'D5', 'G5'],
      hacker: ['E4', 'G4', 'B4', 'E5'],
      cross: ['Fs4', 'A4', 'Cs5', 'Fs5'],
      killer: ['D4', 'F4', 'Gs4', 'D5'],
      dust: ['D4', 'F4', 'Ab4', 'A4'],
      horror: ['C4', 'Eb4', 'Gb4', 'C5'],
      fell: ['D4', 'D4', 'F4', 'A4'],
      epic: ['E4', 'G4', 'B4', 'D5'],
      error404: ['C4', 'Eb4', 'G4', 'C5'],
      reaper: ['A3', 'C4', 'E4', 'A4'],
      agem: ['G4', 'F4', 'D4', 'D5'],
      satsujinki: ['Fs4', 'A4', 'Cs5', 'Fs5'],
      transcend: ['E5', 'G5', 'B5', 'E6'],
      insanity: ['D4', 'Eb4', 'A4', 'Ab4'],
      sudden_changes: ['D4', 'F4', 'A4', 'D5'],
      green_sans: ['G4', 'B4', 'D5', 'G5'],
      alpha: ['C4', 'G4', 'Bb4', 'C5'],
      omni: ['E4', 'B4', 'E5', 'G5'],
      hardmode: ['D4', 'D4', 'D5', 'A4'],
      delta_sans: ['F4', 'A4', 'C5', 'F5'],
      jevil: ['G4', 'Bb4', 'D5', 'G5'],
      spamton_neo: ['C5', 'Eb5', 'G5', 'C6'],
      roaring_knight: ['A3', 'C4', 'Eb4', 'A4'],
      undyne_undying: ['C5', 'G5', 'Ab5', 'G5'],
      asgore: ['Fs4', 'A4', 'Cs5', 'Fs5'],
      mettaton_ex: ['E5', 'G5', 'B5', 'E6'],
      asriel: ['B4', 'Fs5', 'A5', 'B5'],
      geno: ['D4', 'F4', 'A4', 'Cs5'],
      dustbelief: ['Gs4', 'B4', 'Ds5', 'Gs5'],
      king_multiverse: ['C4', 'Eb4', 'G4', 'C5'],
      seraphim: ['Fs4', 'A4', 'Cs5', 'Fs5'],
    };
    const notes = cues[bossId] || cues.last_breath;
    notes.forEach((n, idx) => {
      const f = NOTE_FREQ[n];
      if (!f) return;
      setTimeout(() => {
        if (!this.muted) this._tone(f, 0.24, bossId === 'error' || bossId === 'fatal_error' ? 'sawtooth' : 'triangle', 0.22, this.sfxGain);
      }, idx * 170);
    });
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
      // Authentic Undertale Gaster Blaster rising turbine charge whine + metallic harmonic lock-on!
      this._tone(185, 0.34, 'sawtooth', 0.22, this.sfxGain, 1180);
      this._tone(370, 0.32, 'triangle', 0.16, this.sfxGain, 1580);
      setTimeout(() => {
        if (!this.muted && this.ctx) this._tone(1240, 0.12, 'square', 0.14, this.sfxGain, 1680);
      }, 170);
    } else if (name === 'blasterFire') {
      // Authentic Undertale Gaster Blaster MASSIVE plasma laser blast (sub-bass punch + sawtooth roar + filtered noise beam)!
      this._tone(185, 0.44, 'sine', 0.44, this.sfxGain, 34);
      this._tone(580, 0.38, 'sawtooth', 0.32, this.sfxGain, 72);
      this._tone(290, 0.40, 'square', 0.22, this.sfxGain, 48);
      if (this.noiseBuffer) {
        const now = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1400, now);
        bp.frequency.exponentialRampToValueAtTime(320, now + 0.38);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.32, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(this.sfxGain);
        src.start(now);
        src.stop(now + 0.42);
      }
      this._drumSnare();
    } else if (name === 'soulShift') {
      // Classic Undertale soul color-change chime!
      this._tone(520, 0.09, 'square', 0.18, this.sfxGain, 840);
      this._tone(1040, 0.13, 'triangle', 0.16, this.sfxGain, 1320);
    } else if (name === 'boneCast') {
      // Crisp Undertale bone-summon snap/whoosh!
      this._tone(320, 0.065, 'square', 0.14, this.sfxGain, 185);
      this._tone(640, 0.055, 'triangle', 0.11, this.sfxGain, 420);
    } else if (name === 'knifeSwing') {
      // Sharp metallic blade slash swish!
      this._tone(1480, 0.095, 'sawtooth', 0.16, this.sfxGain, 260);
      this._tone(960, 0.075, 'triangle', 0.12, this.sfxGain, 380);
    } else if (name === 'brushSplash') {
      // Ink!Sans Broomie brush flick & ink splat!
      this._tone(460, 0.085, 'triangle', 0.16, this.sfxGain, 940);
      this._tone(220, 0.07, 'sine', 0.14, this.sfxGain, 110);
    } else if (name === 'magicShoot') {
      // Sparkling star/magic projectile pew!
      this._tone(740, 0.085, 'triangle', 0.14, this.sfxGain, 1260);
      this._tone(520, 0.07, 'sine', 0.11, this.sfxGain, 880);
    } else if (name === 'glitchAttack') {
      // Error / Hacker digital 8-bit zap!
      this._tone(1160, 0.055, 'square', 0.15, this.sfxGain, 210);
      this._tone(340, 0.065, 'sawtooth', 0.12, this.sfxGain, 860);
    } else if (name === 'heavyChop') {
      // Heavy axe / trident / scythe / tentacle attack!
      this._tone(148, 0.13, 'sawtooth', 0.22, this.sfxGain, 44);
      this._tone(410, 0.09, 'square', 0.14, this.sfxGain, 155);
    } else if (name === 'slam') {
      this._tone(120, 0.2, 'square', 0.32, this.sfxGain, 38);
    } else if (name === 'glitch') {
      this._tone(920, 0.05, 'square', 0.2, this.sfxGain, 180);
    } else if (name === 'phase') {
      this._tone(240, 0.4, 'sawtooth', 0.32, this.sfxGain, 660);
    } else if (name === 'shatter') {
      // Dramatic Undertale Button-Shatter glass/bone crash!
      this._tone(1120, 0.14, 'sawtooth', 0.34, this.sfxGain, 160);
      this._tone(740, 0.22, 'square', 0.28, this.sfxGain, 90);
      this._drumSnare();
      this._drumCrash();
    } else if (name === 'createItem') {
      // Sparkling 8-bit Determination E-key Item Creation chime!
      this._tone(587, 0.08, 'square', 0.22, this.sfxGain, 880);
      setTimeout(() => { if (!this.muted) this._tone(880, 0.14, 'triangle', 0.24, this.sfxGain, 1320); }, 75);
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
      hacker: { f: 340 + Math.random() * 140, w: 'square', d: 0.042 },
      agem: { f: 168, w: 'sawtooth', d: 0.048 },
      satsujinki: { f: 98 + Math.random() * 65, w: 'sawtooth', d: 0.055 },
      transcend: { f: 480, w: 'triangle', d: 0.052 },
    };
    const p = profiles[voice] || profiles.sans;
    this._tone(p.f * (0.94 + Math.random() * 0.12), p.d, p.w, 0.18, this.sfxGain);
  }
}

export const auAudio = new AuAudioEngine();
