/**
 * UMRPG Web Audio 칩튠 / 레트로 신스 OST & 효과음 엔진 (Ch.1~4 전체 BGM 포함)
 */

const NOTE_FREQ = {
  C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.5, G2: 98.0, Ab2: 103.83, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51,
};

const TRACKS = {
  title: {
    bpm: 126,
    lead: [
      'A4', null, 'E5', null, 'F5', null, 'E5', 'D5', 'C5', null, 'B4', null, 'A4', null, null, null,
      'C5', null, 'G5', null, 'A5', null, 'G5', 'F5', 'E5', null, 'D5', null, 'E5', null, null, null,
      'F5', null, 'E5', 'D5', 'E5', null, 'C5', null, 'D5', null, 'C5', 'B4', 'C5', null, 'A4', null,
      'B4', null, 'D5', null, 'E5', null, 'Ab5', null, 'A5', null, null, null, 'E5', null, null, null,
    ],
    arp: [
      'A3', 'C4', 'E4', 'C4', 'A3', 'C4', 'E4', 'C4', 'F3', 'A3', 'C4', 'A3', 'F3', 'A3', 'C4', 'A3',
      'C4', 'E4', 'G4', 'E4', 'C4', 'E4', 'G4', 'E4', 'G3', 'B3', 'D4', 'B3', 'E3', 'Ab3', 'B3', 'E4',
    ],
    bass: [
      'A2', null, null, 'A2', 'A2', null, 'E2', null, 'F2', null, null, 'F2', 'F2', null, 'C2', null,
      'C3', null, null, 'C3', 'C3', null, 'G2', null, 'G2', null, 'D2', null, 'E2', null, 'E2', null,
    ],
    drums: [
      'K', null, 'H', null, 'S', null, 'H', null, 'K', null, 'H', 'K', 'S', null, 'H', null,
    ],
  },
  cutscene: {
    bpm: 112,
    lead: [
      'D4', null, 'F4', null, 'A4', null, 'Bb4', null, 'A4', null, 'G4', null, 'F4', null, 'E4', null,
      'D4', null, 'A4', null, 'D5', null, 'Cs5', null, 'D5', null, null, null, 'A4', null, null, null,
    ],
    arp: ['D3', 'F3', 'A3', 'F3', 'Bb2', 'D3', 'F3', 'D3', 'A2', 'Cs3', 'E3', 'Cs3', 'D3', 'F3', 'A3', 'F3'],
    bass: ['D2', null, null, null, 'Bb2', null, null, null, 'A2', null, 'A2', null, 'D2', null, null, null],
    drums: ['K', null, null, null, 'H', null, null, null, 'K', null, 'S', null, 'H', null, null, null],
  },
  ch1_home: {
    bpm: 136,
    lead: [
      'E5', null, 'G5', 'A5', 'G5', null, 'E5', null, 'D5', null, 'E5', 'G5', 'D5', null, null, null,
      'C5', null, 'D5', 'E5', 'G5', null, 'E5', 'D5', 'C5', null, 'B4', 'C5', 'D5', null, null, null,
      'E5', null, 'G5', 'A5', 'C6', null, 'B5', 'A5', 'G5', null, 'A5', 'G5', 'E5', null, 'D5', null,
      'C5', 'D5', 'E5', null, 'G5', null, 'D5', null, 'C5', null, null, null, null, null, null, null,
    ],
    arp: ['C4', 'E4', 'G4', 'E4', 'G3', 'B3', 'D4', 'B3', 'A3', 'C4', 'E4', 'C4', 'F3', 'A3', 'C4', 'A3'],
    bass: ['C3', null, 'G2', null, 'G2', null, 'D2', null, 'A2', null, 'E2', null, 'F2', null, 'G2', null],
    drums: ['K', null, 'H', null, 'S', null, 'H', null, 'K', 'K', 'H', null, 'S', null, 'H', null],
  },
  ch2_park: {
    bpm: 142,
    lead: [
      'G5', null, 'B5', 'D6', 'C6', null, 'B5', 'A5', 'G5', null, 'E5', 'G5', 'A5', null, null, null,
      'F5', null, 'A5', 'C6', 'B5', null, 'A5', 'G5', 'E5', null, 'D5', 'E5', 'G5', null, null, null,
      'G5', 'A5', 'B5', null, 'D6', null, 'C6', 'B5', 'A5', null, 'G5', 'F5', 'E5', null, 'D5', null,
      'C5', 'E5', 'G5', null, 'B5', null, 'A5', null, 'G5', null, null, null, null, null, null, null,
    ],
    arp: ['G4', 'B4', 'D5', 'B4', 'C4', 'E4', 'G4', 'E4', 'F4', 'A4', 'C5', 'A4', 'D4', 'Fs4', 'A4', 'Fs4'],
    bass: ['G2', null, 'D3', null, 'C3', null, 'G2', null, 'F2', null, 'C3', null, 'D3', null, 'A2', null],
    drums: ['K', null, 'H', 'H', 'S', null, 'H', null, 'K', null, 'H', 'K', 'S', null, 'H', 'H'],
  },
  ch3_mountain: {
    bpm: 148,
    lead: [
      'E5', null, 'B5', null, 'A5', 'G5', 'Fs5', 'E5', 'D5', null, 'Fs5', 'A5', 'B5', null, null, null,
      'C6', null, 'B5', 'A5', 'G5', null, 'Fs5', 'E5', 'Fs5', null, 'G5', 'A5', 'B5', null, null, null,
      'E5', 'G5', 'B5', 'E6', 'D6', null, 'C6', 'B5', 'A5', null, 'G5', 'Fs5', 'G5', null, 'E5', null,
      'C5', 'D5', 'E5', 'Fs5', 'G5', null, 'A5', 'B5', 'E5', null, null, null, null, null, null, null,
    ],
    arp: ['E4', 'G4', 'B4', 'E5', 'D4', 'Fs4', 'A4', 'D5', 'C4', 'E4', 'G4', 'C5', 'B3', 'D4', 'Fs4', 'B4'],
    bass: ['E2', 'E3', null, 'E2', 'D2', 'D3', null, 'D2', 'C2', 'C3', null, 'C2', 'B2', null, 'Fs2', null],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'H', 'S', 'S'],
  },
  ch4_hideout: {
    bpm: 134,
    lead: [
      'C5', null, 'Eb5', null, 'G5', null, 'Ab5', 'G5', 'F5', null, 'Eb5', null, 'D5', null, 'B4', null,
      'C5', null, 'G5', null, 'C6', null, 'B5', 'Ab5', 'G5', null, 'F5', 'Eb5', 'D5', null, null, null,
    ],
    arp: ['C4', 'Eb4', 'G4', 'C5', 'Ab3', 'C4', 'Eb4', 'Ab4', 'F3', 'Ab3', 'C4', 'F4', 'G3', 'B3', 'D4', 'G4'],
    bass: ['C2', 'C2', null, 'G2', 'Ab2', 'Ab2', null, 'Eb2', 'F2', 'F2', null, 'C2', 'G2', null, 'B2', null],
    drums: ['K', null, 'H', 'H', 'S', null, 'H', 'K', 'K', 'K', 'S', null, 'H', 'S', 'K', null],
  },
  ch5_training: {
    bpm: 148,
    lead: [
      'D5', null, 'F5', 'G5', 'A5', null, 'C6', 'A5', 'G5', null, 'F5', 'E5', 'D5', null, 'A4', null,
      'D5', 'E5', 'F5', 'A5', 'D6', null, 'C6', 'A5', 'G5', 'A5', 'F5', 'E5', 'D5', null, null, null,
    ],
    arp: ['D4', 'F4', 'A4', 'D5', 'C4', 'E4', 'G4', 'C5', 'Bb3', 'D4', 'F4', 'Bb4', 'A3', 'Cs4', 'E4', 'A4'],
    bass: ['D2', 'D3', null, 'A2', 'C2', 'C3', null, 'G2', 'Bb2', 'Bb2', null, 'F2', 'A2', null, 'E2', null],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'H'],
  },
  ch6_lab: {
    bpm: 126,
    lead: [
      'Fs5', null, 'G5', null, 'B5', null, 'A5', 'Fs5', 'E5', null, 'D5', null, 'Cs5', null, 'B4', null,
      'Fs5', 'G5', 'A5', null, 'C6', null, 'B5', 'A5', 'G5', null, 'Fs5', 'E5', 'Fs5', null, null, null,
    ],
    arp: ['B3', 'D4', 'Fs4', 'B4', 'G3', 'B3', 'D4', 'G4', 'E3', 'G3', 'B3', 'E4', 'Fs3', 'As3', 'Cs4', 'Fs4'],
    bass: ['B2', null, 'B2', 'Fs2', 'G2', null, 'G2', 'D2', 'E2', null, 'E2', 'B2', 'Fs2', null, 'Cs2', null],
    drums: ['K', null, 'H', null, 'S', null, 'H', 'K', 'K', null, 'H', 'H', 'S', null, 'H', null],
  },
  ch7_mirror: {
    bpm: 112,
    lead: [
      'E5', null, 'B5', null, 'A5', null, 'G5', null, 'Fs5', null, 'G5', 'A5', 'B5', null, null, null,
      'C6', null, 'B5', null, 'A5', null, 'G5', 'Fs5', 'E5', null, 'D5', null, 'E5', null, null, null,
    ],
    arp: ['E4', 'G4', 'B4', 'E5', 'C4', 'E4', 'G4', 'C5', 'A3', 'C4', 'E4', 'A4', 'B3', 'Ds4', 'Fs4', 'B4'],
    bass: ['E2', null, null, 'B2', 'C2', null, null, 'G2', 'A2', null, null, 'E2', 'B2', null, null, 'Fs2'],
    drums: ['K', null, null, 'H', null, null, 'S', null, 'K', null, null, 'H', null, null, 'S', null],
  },
  ch8_finale: {
    bpm: 162,
    lead: [
      'A5', 'A5', 'E6', null, 'D6', 'C6', 'B5', 'A5', 'G5', 'A5', 'B5', 'C6', 'D6', null, 'B5', null,
      'C6', 'D6', 'E6', 'F6', 'E6', 'D6', 'C6', 'B5', 'A5', null, 'Ab5', null, 'A5', null, null, null,
    ],
    arp: ['A4', 'C5', 'E5', 'A5', 'F4', 'A4', 'C5', 'F5', 'G4', 'B4', 'D5', 'G5', 'E4', 'Ab4', 'B4', 'E5'],
    bass: ['A2', 'A3', 'A2', 'A3', 'F2', 'F3', 'F2', 'F3', 'G2', 'G3', 'G2', 'G3', 'E2', 'E3', 'Ab2', 'B2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'K', 'S', 'H', 'S', 'S', 'K', 'S'],
  },
  battle_normal: {
    bpm: 158,
    lead: [
      'D5', 'D5', 'A5', null, 'G5', null, 'F5', 'E5', 'D5', 'F5', 'G5', 'A5', 'C6', null, 'A5', null,
      'Bb5', null, 'A5', 'G5', 'A5', null, 'F5', null, 'E5', 'F5', 'G5', 'E5', 'A5', null, null, null,
    ],
    arp: ['D4', 'F4', 'A4', 'F4', 'C4', 'E4', 'G4', 'E4', 'Bb3', 'D4', 'F4', 'D4', 'A3', 'Cs4', 'E4', 'A4'],
    bass: ['D2', 'D3', 'D2', 'D3', 'C2', 'C3', 'C2', 'C3', 'Bb2', 'Bb2', 'F2', 'Bb2', 'A2', 'A2', 'E2', 'A2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'H', 'K', 'S', 'S', 'H'],
  },
  battle_miniboss: {
    bpm: 168,
    lead: [
      'E5', 'E5', 'G5', 'B5', 'A5', 'G5', 'Fs5', 'G5', 'E5', null, 'B4', 'E5', 'G5', 'A5', 'B5', null,
      'C6', 'B5', 'A5', 'G5', 'A5', 'B5', 'C6', 'D6', 'B5', null, 'A5', 'G5', 'Fs5', null, null, null,
    ],
    arp: ['E4', 'G4', 'B4', 'E5', 'D4', 'Fs4', 'A4', 'D5', 'C4', 'E4', 'G4', 'C5', 'B3', 'Fs4', 'B4', 'D5'],
    bass: ['E2', 'E2', 'E3', 'E2', 'D2', 'D2', 'D3', 'D2', 'C2', 'C2', 'C3', 'C2', 'B2', 'B2', 'Fs2', 'B2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'H'],
  },
  battle_boss: {
    bpm: 176,
    lead: [
      'A5', null, 'E5', 'A5', 'C6', null, 'B5', 'A5', 'G5', null, 'E5', 'G5', 'B5', null, 'A5', 'G5',
      'F5', null, 'C5', 'F5', 'A5', null, 'G5', 'F5', 'E5', 'F5', 'E5', 'D5', 'E5', null, 'Ab5', null,
      'A5', 'B5', 'C6', 'D6', 'E6', null, 'C6', 'A5', 'D6', 'C6', 'B5', 'A5', 'B5', null, 'G5', null,
      'C6', 'B5', 'A5', 'G5', 'A5', 'G5', 'F5', 'E5', 'F5', 'G5', 'A5', 'B5', 'Ab5', null, 'E5', null,
    ],
    arp: ['A4', 'C5', 'E5', 'A5', 'G4', 'B4', 'D5', 'G5', 'F4', 'A4', 'C5', 'F5', 'E4', 'Ab4', 'B4', 'E5'],
    bass: ['A2', 'A2', 'A3', 'A2', 'G2', 'G2', 'G3', 'G2', 'F2', 'F2', 'F3', 'F2', 'E2', 'E2', 'Ab2', 'B2'],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'K', 'S', 'H', 'S', 'S', 'K', 'S'],
  },
  battle_villain: {
    bpm: 180,
    lead: [
      'C6', 'B5', 'C6', 'G5', 'Ab5', null, 'G5', 'F5', 'Eb5', 'D5', 'C5', 'D5', 'Eb5', null, 'G5', null,
      'Ab5', 'G5', 'F5', 'Eb5', 'F5', 'G5', 'Ab5', 'Bb5', 'G5', null, 'F5', 'Eb5', 'D5', null, 'B4', null,
      'C6', null, 'Eb6', null, 'D6', 'C6', 'B5', 'C6', 'G5', null, 'Ab5', 'G5', 'F5', null, 'Eb5', null,
      'D5', 'Eb5', 'F5', 'G5', 'Ab5', 'Bb5', 'B5', 'C6', 'B5', null, 'G5', null, 'C6', null, null, null,
    ],
    arp: ['C4', 'Eb4', 'G4', 'C5', 'Ab3', 'C4', 'Eb4', 'Ab4', 'F3', 'Ab3', 'C4', 'F4', 'G3', 'B3', 'D4', 'G4'],
    bass: ['C2', 'C3', 'C2', 'C3', 'Ab2', 'Ab2', 'Eb2', 'Ab2', 'F2', 'F3', 'C2', 'F2', 'G2', 'G3', 'B2', 'G2'],
    drums: ['K', 'K', 'S', 'H', 'K', 'K', 'S', 'S', 'K', 'H', 'S', 'K', 'S', 'S', 'K', 'S'],
  },
  victory: {
    bpm: 150,
    lead: [
      'C5', 'E5', 'G5', 'C6', null, 'G5', 'C6', null, 'D6', 'C6', 'B5', 'A5', 'G5', null, null, null,
      'A5', 'G5', 'F5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6', null, 'C6', null, 'C6', null, null, null,
    ],
    arp: ['C4', 'E4', 'G4', 'C5', 'G3', 'B3', 'D4', 'G4', 'F3', 'A3', 'C4', 'F4', 'G3', 'B3', 'D4', 'G4'],
    bass: ['C3', null, 'G2', null, 'G2', null, 'B2', null, 'F2', null, 'G2', null, 'C3', null, 'C3', null],
    drums: ['K', null, 'H', null, 'S', null, 'H', null, 'K', 'K', 'H', null, 'S', 'S', 'K', null],
  },
};

class UmrpgSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    this.currentTrack = null;
    this.step = 0;
    this.timer = null;
    this.muted = false;
    this.bgmVolume = 0.25;
    this.sfxVolume = 0.4;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmVolume;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      const length = this.ctx.sampleRate * 0.5;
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

  playTone(freq, duration, type = 'square', volume = 0.25, dest = null, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !freq) return;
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
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  playNoise(duration, volume = 0.2, highpass = 1200, dest = null) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this.noiseBuffer) return;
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
        const arpNote = track.arp ? track.arp[this.step % track.arp.length] : null;
        const bassNote = track.bass ? track.bass[this.step % track.bass.length] : null;
        const drum = track.drums ? track.drums[this.step % track.drums.length] : null;
        const dur = stepMs / 1000;

        if (leadNote && NOTE_FREQ[leadNote]) {
          this.playTone(NOTE_FREQ[leadNote], dur * 1.4, 'square', 0.21, this.bgmGain);
        }
        if (arpNote && NOTE_FREQ[arpNote]) {
          this.playTone(NOTE_FREQ[arpNote], dur * 0.88, 'sawtooth', 0.085, this.bgmGain);
        }
        if (bassNote && NOTE_FREQ[bassNote]) {
          this.playTone(NOTE_FREQ[bassNote], dur * 1.55, 'triangle', 0.34, this.bgmGain);
        }
        if (drum === 'K') this.playTone(145, 0.09, 'sine', 0.36, this.bgmGain, 42);
        else if (drum === 'S') {
          this.playNoise(0.085, 0.18, 1400, this.bgmGain);
          this.playTone(180, 0.06, 'triangle', 0.14, this.bgmGain, 90);
        } else if (drum === 'H') this.playNoise(0.035, 0.075, 5200, this.bgmGain);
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
}

export const soundEngine = new UmrpgSoundEngine();
