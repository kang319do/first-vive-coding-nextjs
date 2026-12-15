/**
 * AU 샌즈 멀티버스 보스전 — 고퀄리티 이미지 기반 + 원작 팬게임 영상 모션 싱크 애니메이터
 * - public/images/ausans/*.jpg 고해상도 정통 언더테일 도트 스프라이트 자동 로드 & 외곽 순흑(#000) BFS 투명화
 * - 원작 영상 부위별 움직임 재현:
 *   1) 다리/발(하단): 바닥에 단단히 고정 (스티커처럼 둥둥 뜨지 않음!)
 *   2) 몸통/어깨/스카프(중단): 캐릭터별 8자 호흡 스웨이 + 숨쉬기 신축 + 페이즈별 거친 호흡
 *   3) 머리/두개골(상단): 자연스러운 시차(lag) 추적 + 좌우 미세 틸트 + 피격 움찔 + 땀방울
 *   4) 배드 타임 트리오: 3명(스왑·클래식·차라)을 좌/중/우로 분리해 각자 독립된 박자로 호흡·움직임!
 *   5) 실시간 공격 모션 싱크: 4방향 중력 강타 시 해당 방향으로 팔·염력 파동 휘두름 + 블래스터/뼈 시전 펄스 + 에러/페이탈 글리치 슬라이스 + 라스트 브레스 2~3페이즈 가스터 출현!
 */

const SPRITE_IMAGE_FILES = {
  classic: '/images/ausans/classic.jpg',
  disbelief: '/images/ausans/disbelief.jpg',
  disbelief_p2: '/images/ausans/disbelief_p2.jpg',
  us_papyrus: '/images/ausans/us_papyrus.jpg',
  btt_sans: '/images/ausans/btt_sans.jpg',
  ss_chara: '/images/ausans/ss_chara.jpg',
  last_breath: '/images/ausans/last_breath.jpg',
  bad_time_trio: '/images/ausans/bad_time_trio.jpg',
  ink: '/images/ausans/ink.jpg',
  fresh: '/images/ausans/fresh.jpg',
  dusttrust: '/images/ausans/dusttrust.jpg',
  dustdust: '/images/ausans/dustdust.jpg',
  error: '/images/ausans/error.jpg',
  fatal_error: '/images/ausans/fatal_error.jpg',
  swap: '/images/ausans/swap.jpg',
  nightmare: '/images/ausans/nightmare.jpg',
  dream: '/images/ausans/dream.jpg',
  hacker: '/images/ausans/hacker.jpg',
  cross: '/images/ausans/cross.jpg',
  killer: '/images/ausans/killer.jpg',
  dust: '/images/ausans/dust.jpg',
  horror: '/images/ausans/horror.jpg',
  fell: '/images/ausans/fell.jpg',
  epic: '/images/ausans/epic.jpg',
  error404: '/images/ausans/error404.jpg',
  reaper: '/images/ausans/reaper.jpg',
  agem: '/images/ausans/agem.jpg',
  satsujinki: '/images/ausans/satsujinki.jpg',
  transcend: '/images/ausans/transcend.jpg',
  insanity: '/images/ausans/insanity.jpg',
  sudden_changes: '/images/ausans/sudden_changes.jpg',
  green_sans: '/images/ausans/green_sans.jpg',
  alpha: '/images/ausans/alpha.jpg',
  omni: '/images/ausans/omni.jpg',
  hardmode: '/images/ausans/hardmode.jpg',
  delta_sans: '/images/ausans/delta_sans.jpg',
  jevil: '/images/ausans/jevil.jpg',
  spamton_neo: '/images/ausans/spamton_neo.jpg',
  roaring_knight: '/images/ausans/roaring_knight.jpg',
  undyne_undying: '/images/ausans/undyne_undying.jpg',
  asgore: '/images/ausans/asgore.jpg',
  asriel: '/images/ausans/asriel.jpg',
  dustbelief: '/images/ausans/dustbelief.jpg',
  geno: '/images/ausans/classic.jpg',
  king_multiverse: '/images/ausans/alpha.jpg',
  seraphim: '/images/ausans/transcend.jpg',
};

// 캐릭터별 원작/두델파 영상 기반 모션 프로파일 (호흡 속도, 스웨이 폭, 머리 틸트, 글리치/바운스/부유/경련 특성)
const MOTION_PROFILES = {
  classic: { bpm: 3.8, breathY: 3.0, swayX: 2.6, headTilt: 0.04, headSplit: 0.40, legSplit: 0.74, style: 'chill' },
  last_breath: { bpm: 5.2, breathY: 4.5, swayX: 2.2, headTilt: 0.055, headSplit: 0.42, legSplit: 0.74, style: 'tense' },
  disbelief: { bpm: 4.2, breathY: 3.4, swayX: 2.8, headTilt: 0.035, headSplit: 0.34, legSplit: 0.72, style: 'noble' },
  bad_time_trio: { bpm: 4.6, breathY: 3.6, swayX: 2.4, headTilt: 0.045, headSplit: 0.42, legSplit: 0.75, style: 'trio' },
  ink: { bpm: 6.0, breathY: 4.4, swayX: 4.2, headTilt: 0.07, headSplit: 0.38, legSplit: 0.75, style: 'bouncy' },
  fresh: { bpm: 6.6, breathY: 4.8, swayX: 4.6, headTilt: 0.085, headSplit: 0.40, legSplit: 0.74, style: 'funky' },
  dusttrust: { bpm: 5.8, breathY: 4.2, swayX: 3.2, headTilt: 0.06, headSplit: 0.42, legSplit: 0.74, style: 'manic' },
  dustdust: { bpm: 5.4, breathY: 4.4, swayX: 2.4, headTilt: 0.05, headSplit: 0.42, legSplit: 0.74, style: 'tense' },
  error: { bpm: 4.8, breathY: 3.2, swayX: 2.6, headTilt: 0.075, headSplit: 0.40, legSplit: 0.75, style: 'glitch' },
  fatal_error: { bpm: 5.6, breathY: 3.6, swayX: 3.0, headTilt: 0.09, headSplit: 0.42, legSplit: 0.75, style: 'glitch' },
  swap: { bpm: 6.2, breathY: 4.5, swayX: 3.8, headTilt: 0.065, headSplit: 0.40, legSplit: 0.74, style: 'bouncy' },
  nightmare: { bpm: 3.2, breathY: 3.8, swayX: 3.6, headTilt: 0.035, headSplit: 0.40, legSplit: 0.75, style: 'hover' },
  dream: { bpm: 5.0, breathY: 3.6, swayX: 3.4, headTilt: 0.048, headSplit: 0.42, legSplit: 0.76, style: 'noble' },
  hacker: { bpm: 5.6, breathY: 3.4, swayX: 3.0, headTilt: 0.062, headSplit: 0.36, legSplit: 0.72, style: 'hacker' },
  cross: { bpm: 5.4, breathY: 4.0, swayX: 3.2, headTilt: 0.052, headSplit: 0.44, legSplit: 0.76, style: 'slash' },
  killer: { bpm: 5.8, breathY: 4.4, swayX: 2.8, headTilt: 0.085, headSplit: 0.38, legSplit: 0.76, style: 'twitch' },
  dust: { bpm: 5.0, breathY: 4.2, swayX: 2.4, headTilt: 0.058, headSplit: 0.46, legSplit: 0.76, style: 'tense' },
  horror: { bpm: 3.4, breathY: 4.0, swayX: 3.6, headTilt: 0.095, headSplit: 0.44, legSplit: 0.76, style: 'twitch' },
  fell: { bpm: 5.4, breathY: 4.2, swayX: 3.0, headTilt: 0.055, headSplit: 0.44, legSplit: 0.75, style: 'bouncy' },
  epic: { bpm: 5.8, breathY: 4.4, swayX: 4.0, headTilt: 0.065, headSplit: 0.36, legSplit: 0.74, style: 'bouncy' },
  error404: { bpm: 4.0, breathY: 3.8, swayX: 3.2, headTilt: 0.042, headSplit: 0.44, legSplit: 0.76, style: 'hover_glitch' },
  reaper: { bpm: 3.3, breathY: 4.2, swayX: 3.6, headTilt: 0.04, headSplit: 0.38, legSplit: 0.74, style: 'hover' },
  agem: { bpm: 6.2, breathY: 4.6, swayX: 3.6, headTilt: 0.072, headSplit: 0.48, legSplit: 0.78, style: 'electric' },
  satsujinki: { bpm: 6.4, breathY: 4.8, swayX: 3.4, headTilt: 0.088, headSplit: 0.44, legSplit: 0.76, style: 'manic4' },
  transcend: { bpm: 3.6, breathY: 4.4, swayX: 3.8, headTilt: 0.036, headSplit: 0.44, legSplit: 0.76, style: 'divine' },
  insanity: { bpm: 6.0, breathY: 4.6, swayX: 3.2, headTilt: 0.095, headSplit: 0.46, legSplit: 0.76, style: 'twitch' },
  sudden_changes: { bpm: 4.8, breathY: 3.4, swayX: 3.0, headTilt: 0.05, headSplit: 0.42, legSplit: 0.76, style: 'chill' },
  green_sans: { bpm: 7.2, breathY: 5.0, swayX: 5.0, headTilt: 0.095, headSplit: 0.42, legSplit: 0.76, style: 'funky' },
  alpha: { bpm: 4.0, breathY: 4.0, swayX: 3.4, headTilt: 0.04, headSplit: 0.42, legSplit: 0.76, style: 'divine' },
  omni: { bpm: 3.5, breathY: 4.2, swayX: 3.6, headTilt: 0.035, headSplit: 0.44, legSplit: 0.76, style: 'divine' },
  hardmode: { bpm: 5.8, breathY: 4.6, swayX: 2.8, headTilt: 0.065, headSplit: 0.42, legSplit: 0.76, style: 'tense' },
  delta_sans: { bpm: 6.2, breathY: 4.6, swayX: 3.6, headTilt: 0.06, headSplit: 0.42, legSplit: 0.76, style: 'slash' },
  jevil: { bpm: 7.4, breathY: 5.4, swayX: 5.6, headTilt: 0.11, headSplit: 0.44, legSplit: 0.76, style: 'bouncy' },
  spamton_neo: { bpm: 5.6, breathY: 4.6, swayX: 4.4, headTilt: 0.085, headSplit: 0.42, legSplit: 0.72, style: 'hover_glitch' },
  roaring_knight: { bpm: 3.6, breathY: 4.2, swayX: 3.4, headTilt: 0.038, headSplit: 0.36, legSplit: 0.72, style: 'hover' },
  undyne_undying: { bpm: 5.4, breathY: 4.2, swayX: 3.4, headTilt: 0.048, headSplit: 0.40, legSplit: 0.74, style: 'slash' },
  asgore: { bpm: 3.4, breathY: 3.8, swayX: 2.8, headTilt: 0.03, headSplit: 0.36, legSplit: 0.74, style: 'noble' },
  mettaton_ex: { bpm: 6.4, breathY: 4.6, swayX: 4.8, headTilt: 0.075, headSplit: 0.32, legSplit: 0.64, style: 'funky' },
  asriel: { bpm: 3.8, breathY: 4.4, swayX: 3.8, headTilt: 0.04, headSplit: 0.42, legSplit: 0.76, style: 'divine' },
  dustbelief: { bpm: 5.2, breathY: 4.0, swayX: 3.0, headTilt: 0.048, headSplit: 0.35, legSplit: 0.74, style: 'tense' },
  geno: { bpm: 4.4, breathY: 3.4, swayX: 2.2, headTilt: 0.052, headSplit: 0.42, legSplit: 0.74, style: 'glitch' },
  king_multiverse: { bpm: 3.6, breathY: 3.8, swayX: 3.2, headTilt: 0.032, headSplit: 0.42, legSplit: 0.76, style: 'divine' },
  seraphim: { bpm: 3.4, breathY: 4.4, swayX: 3.8, headTilt: 0.036, headSplit: 0.42, legSplit: 0.76, style: 'divine' },
};

// 픽셀아트 W.D. 가스터 두개골 (라스트 브레스 2~3페이즈 등 뒤 출현!)
const GASTER_SKULL_PIXELS = [
  '....kkkkkk....',
  '..kkwwwwwwkk..',
  '.kwwwwwwwwwwk.',
  '.kwwkkwwkkwwk.',
  '.kwwkwwwwkwwk.',
  '.kwwkkwwkkwwk.',
  '.kwwwkwwkwwwk.',
  '..kwwkwwkwwk..',
  '..kwwwwwwwwk..',
  '...kkwwwwkk...',
  '....kkkkkk....',
];

// 28x28 고디테일 16비트 언더테일 가스터 블래스터 드래곤 두개골 픽셀 매트릭스!
// k=#000000 외곽, w=#ffffff 순백 뼈, g=#d4d4d8 음영, d=#71717a 깊은 음영, c=광선 포인트 컬러, e=눈/입 코어 발광
const BLASTER_HEAD_HD = [
  '........kkkkkkkkkkkk........',
  '......kkwwwwwwwwwwwwkk......',
  '....kkwwggggwwwwggggwwkk....',
  '...kwwggwwwwwwwwwwwwggwwk...',
  '..kwwgwwwwwwwwwwwwwwwwgwwk..',
  '.kwwgwwwkkwwwwwwwwkkwwwgwwk.',
  '.kwgwwwkwwkwwwwwwkwwkwwwgwk.',
  'kwwgwwkwwwwkwwwwkwwwwkwwgwwk',
  'kwggwwkwwkkkwkkwkkkwwkwwggwk',
  'kggkwwkwkcckwwwwkcckwkwwkggk',
  'kdgkwwkwkcekwwwwkeckwkwwkgdk',
  '.kdkwwkwwkkkwkkwkkkwwkwwkdk.',
  '.kdkwwwkwwwkwwwwkwwwkwwwkdk.',
  '..kkwwwkwwwwkwwkwwwwkwwwkk..',
  '..kwgwwwkwwwwkkwwwwkwwwgwk..',
  '...kwgwwwkkwwwwwwkkwwwgwk...',
  '...kwwgwwwwkwwwwkwwwwgwwk...',
  '....kwwgwwwkwwwwkwwwgwwk....',
  '....kkwwgggwwwwwwgggwwkk....',
  '.....kwwkwwkwwwwkwwkwwk.....',
  '.....kwwkwwkwwwwkwwkwwk.....',
  '......kk.kk.kkkk.kk.kk......',
];

const BLASTER_JAW_HD = [
  '.....kwwk..kwwwwk..kwwk.....',
  '.....kwgk..kggggk..kgwk.....',
  '......kwk..kwwwwk..kwk......',
  '......kggkkggggggkkggk......',
  '.......kkwwwwwwwwwwkk.......',
  '.........kkkkkkkkkk.........',
];

// 8비트 픽셀 영혼 하트 (9x9)
const SOUL_HEART_PIXELS = [
  '.kk...kk.',
  'kcck.kcck',
  'kccckccck',
  'kccccccck',
  'kccccccck',
  '.kccccck.',
  '..kccck..',
  '...kck...',
  '....k....',
];

// Processed sprite cache: bossId -> { canvas, w, h, cropX, cropY, cropW, cropH, aspect }
const _spriteCache = new Map();
const _loadingIds = new Set();
let _usPapyrusCache = null;
let _charaSplitCache = null;

/**
 * bad_time_trio.jpg에서 우측 스토리시프트 차라(Storyshift Chara)만 정확히 분리 (클래식 샌즈와 차라 사이의 빈 투명 열 자동 탐지 -> 잔여 슬라이스 0px!)
 */
function extractCharaFromTrio(trioEntry) {
  const tw = trioEntry.w;
  const th = trioEntry.h;
  const tctx = trioEntry.canvas.getContext('2d', { willReadFrequently: true });
  const d = tctx.getImageData(0, 0, tw, th).data;

  // Find the cleanest empty gap column between Classic Sans (center) and Storyshift Chara (right) around 60%..74%
  let bestX = Math.round(tw * 0.68);
  let bestCount = Infinity;
  const startX = Math.round(tw * 0.60);
  const endX = Math.round(tw * 0.74);
  for (let x = startX; x <= endX; x++) {
    let opaque = 0;
    for (let y = 0; y < th; y++) {
      if (d[(y * tw + x) * 4 + 3] > 20) opaque++;
    }
    if (opaque < bestCount) {
      bestCount = opaque;
      bestX = x;
      if (opaque === 0) break;
    }
  }
  // Advance past any remaining empty gap to Chara's exact left edge
  let charaMinX = bestX;
  while (charaMinX < tw - 1) {
    let any = false;
    for (let y = 0; y < th; y++) {
      if (d[(y * tw + charaMinX) * 4 + 3] > 20) { any = true; break; }
    }
    if (any) break;
    charaMinX++;
  }
  const cw = Math.max(20, tw - charaMinX);
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = th;
  const octx = out.getContext('2d');
  octx.imageSmoothingEnabled = false;
  octx.drawImage(trioEntry.canvas, charaMinX, 0, cw, th, 0, 0, cw, th);
  return { canvas: out, w: cw, h: th, aspect: cw / Math.max(1, th) };
}

/**
 * 정통 언더테일 배틀 스프라이트 흑백 + 시그니처 포인트 컬러 보존 셰이더!
 * - 모든 보스의 몸체·뼈·후드·갑옷을 원작 언더테일 전투처럼 선명한 고대비 순흑(#000)·순백(#FFF) 도트 흑백으로 변환!
 * - 캐릭터별 상징 포인트 컬러(불신 주황 눈/스카프, 에러404 네온 블루, 킬러/차라/지노 진홍, 잉크 무지개 물감, 드림/킹 황금 등)만 생생히 보존!
 */
function applyUndertaleMonochrome(d, cropW, cropH, bossId) {
  const isDisbelief = bossId === 'disbelief' || bossId === 'disbelief_p2' || bossId === 'dustbelief';
  const isError404 = bossId === 'error404';
  const isFullColorAccent = bossId === 'ink' || bossId === 'fresh' || bossId === 'asriel' || bossId === 'seraphim';

  for (let y = 0; y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      const i = (y * cropW + x) * 4;
      if (d[i + 3] < 20) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const delta = maxC - minC;
      const sat = maxC > 0 ? delta / maxC : 0;

      // Decide whether this pixel is an iconic vivid Undertale accent color worth keeping!
      let keepColor = false;
      if (isDisbelief) {
        // FlamesAtGames Disbelief / Dustbelief: crisp stark B&W body/hoodie; keep ONLY vivid crimson-orange scarf/flame/spear & tiny cyan teardrop!
        const isWarmAccent = r > 125 && r - b > 55 && sat > 0.45;
        const isTinyTear = y < cropH * 0.34 && b > 165 && g > 155 && r < 150 && sat > 0.28;
        keepColor = isWarmAccent || isTinyTear;
      } else if (isError404) {
        // Alphatale Error!404: stark B&W white coat & skull; keep ONLY vivid neon blue / lavender-blue trim, fur collar & glowing eyes!
        keepColor = b > 115 && b - r > 32 && sat > 0.34;
      } else if (isFullColorAccent) {
        keepColor = sat > 0.48 && maxC > 95;
      } else {
        // Universal Undertale Battle Sprite rule: crisp monochrome for almost everything; keep ONLY pure ultra-vivid glowing accents (eyes, knives, scarves, magic)!
        keepColor = sat > 0.56 && delta > 68 && maxC > 105;
      }

      if (keepColor) {
        // Slightly boost accent clarity against pitch-black background
        d[i] = Math.min(255, Math.round(r * 1.06));
        d[i + 1] = Math.min(255, Math.round(g * 1.06));
        d[i + 2] = Math.min(255, Math.round(b * 1.06));
      } else {
        // Crisp high-contrast Undertale B&W pixel quantization (zero muddy gray!)
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        let out = 0;
        if (luma < 50) out = 0;
        else if (luma < 112) out = 28;
        else if (luma < 168) out = 198;
        else out = 255;
        d[i] = out;
        d[i + 1] = out;
        d[i + 2] = out;
      }
    }
  }
}

// 정통 언더테일 16비트 언더스왑 파피루스 전용 고해상도 두개골 매트릭스 (20x21 — 턱·광대·눈·미소 100% 선명, 찌꺼기 픽셀 0!)
const US_PAPYRUS_SKULL_HD = [
  '.....kkkkkkkkkk.....',
  '...kkwwwwwwwwwwkk...',
  '..kwwwwwwwwwwwwwwk..',
  '.kwwwwwwwwwwwwwwwwk.',
  '.kwwwwwwwwwwwwwwwwk.',
  '.kwwwwwwwwwwwwwwwwk.',
  '.kwwkkkkwwwwkkkkwwk.',
  '.kwkkkkkkwwkkookkwk.',
  '.kwkkwwkkwwkkoookwk.',
  '.kwkkkkkkwwkkookkwk.',
  '.kwwwkkkwwwwkkkwwwk.',
  '..kwwwwwwkkwwwwwwk..',
  '.kwwwwwwkkkkwwwwwwk.',
  '.kwwkwwwwwwwwwwkwwk.',
  '..kwkkwwwwwwwwkkwk..',
  '..kwwkkkkkkkkkkwwk..',
  '...kwwkwwkwwkwwkk...',
  '...kwwkkkkkkkkwwk...',
  '....kkwwwwwwwwkk....',
  '......kkkkkkkk......',
];

/**
 * 배드 타임 트리오 좌측 멤버: 정통 흑백(무색) 언더스왑 파피루스(Underswap Papyrus) 16비트 스프라이트!
 * - Classic Sans 하단 후드 몸통(턱 아래 49%~100%만 깔끔히 절단!) + 전용 고해상도 파피루스 두개골 매트릭스 결합!
 * - 턱 겹침·스카프 찌꺼기·목 분리 버그 100% 완전 해결!
 */
function buildUnderswapPapyrusCanvas(classicEntry, disbeliefEntry) {
  const w = 144;
  const h = 244;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  const midX = Math.round(w / 2);

  // 1. Taller, Leaner Monochrome Hoodie Body & Longer Legs (Underswap Papyrus is visibly taller than Sans!)
  if (classicEntry) {
    const sy = Math.round(classicEntry.h * 0.48);
    const sh = classicEntry.h - sy;
    const dstBodyW = 114;
    const dstBodyH = 154;
    ctx.drawImage(classicEntry.canvas, 0, sy, classicEntry.w, sh, Math.round((w - dstBodyW) / 2), h - dstBodyH, dstBodyW, dstBodyH);
  }

  // 2. Smoothly Rounded B&W Pixel Hoodie Shoulders & Fluffy Hood Collar
  const shoulderRows = [
    { y: 80, hw: 24, col: '#ffffff' },
    { y: 83, hw: 33, col: '#ffffff' },
    { y: 86, hw: 41, col: '#ffffff' },
    { y: 89, hw: 46, col: '#ffffff' },
    { y: 92, hw: 49, col: '#ffffff' },
  ];
  for (const row of shoulderRows) {
    ctx.fillStyle = row.col;
    ctx.fillRect(midX - row.hw, row.y, row.hw * 2, 4);
    ctx.fillStyle = '#141418';
    ctx.fillRect(midX - row.hw + 3, row.y + 2, (row.hw - 3) * 2, 5);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(midX - 18, 82, 36, 4);
  ctx.fillRect(midX - 12, 86, 24, 5);
  ctx.fillRect(midX - 6, 91, 12, 10);

  // 3. Natural White Skeleton Neck connecting smoothly into Collar & Skull Jaw
  ctx.fillStyle = '#000000';
  ctx.fillRect(midX - 8, 69, 16, 17);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(midX - 5, 69, 10, 17);
  ctx.fillStyle = '#d4d4d8';
  ctx.fillRect(midX + 2, 69, 3, 17);

  // 4. High-Density 16-Bit Papyrus Skull Matching Classic Sans & Storyshift Chara!
  if (disbeliefEntry) {
    const dw = disbeliefEntry.w;
    const dh = disbeliefEntry.h;
    const sx = Math.round(dw * 0.415);
    const sw = Math.round(dw * 0.235);
    const sy = 0;
    const sh = Math.round(dh * 0.258);
    const dstW = 68;
    const dstH = 74;
    const dx = Math.round((w - dstW) / 2) + 4;
    const dy = 6;

    ctx.save();
    // Clean elliptical skull + upper-right flame mask trims any bottom-left/right scarf remnants!
    ctx.beginPath();
    ctx.ellipse(midX, dy + 46, 25, 30, 0, 0, Math.PI * 2);
    ctx.rect(midX - 2, dy, 38, 42); // preserve blazing orange flame rising top-right!
    ctx.clip();
    ctx.drawImage(disbeliefEntry.canvas, sx, sy, sw, sh, dx, dy, dstW, dstH);
    ctx.restore();
  } else {
    const px = 3;
    const skullW = US_PAPYRUS_SKULL_HD[0].length * px;
    const ox = Math.round((w - skullW) / 2);
    const oy = 16;
    const pal = { k: '#000000', w: '#ffffff', o: '#fb923c' };
    for (let r = 0; r < US_PAPYRUS_SKULL_HD.length; r++) {
      const row = US_PAPYRUS_SKULL_HD[r];
      for (let c = 0; c < row.length; c++) {
        const col = pal[row[c]];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + c * px, oy + r * px, px, px);
      }
    }
  }

  // 5. Iconic Underswap Papyrus Lit Cigarette sticking out from the side of his grin!
  ctx.save();
  ctx.translate(midX + 10, 62);
  ctx.rotate(0.24);
  // Crisp black outline
  ctx.fillStyle = '#000000';
  ctx.fillRect(-1, -3, 25, 7);
  // Orange-tan filter near mouth
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, -2, 6, 5);
  // Pure white cigarette body
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(6, -2, 13, 5);
  // Glowing orange-red lit ember tip
  ctx.fillStyle = '#f97316';
  ctx.fillRect(19, -2, 4, 5);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(20, -1, 2, 3);
  ctx.restore();

  return { canvas: cv, w, h, aspect: w / h };
}

/**
 * 크로스 샌즈(Cross!Sans / X-Tale) 고해상도 16비트 흑백 + 붉은 X 핵 나이프 & 흉터 스프라이트!
 */
function buildCrossSpriteFromClassic(classicEntry) {
  const padX = 46;
  const padTop = 18;
  const w = classicEntry.w + padX * 2;
  const h = classicEntry.h + padTop;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  // 1. Massive Diagonal Crimson & White X-Event Hack Knife behind Cross!Sans
  ctx.save();
  ctx.translate(w / 2, h * 0.48);
  ctx.rotate(-0.68);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-112, -10, 224, 20);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(-108, -7, 74, 14); // handle
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-26, -7, 134, 14); // giant glowing crimson Hack Knife blade!
  ctx.fillStyle = '#fecaca';
  ctx.fillRect(-18, -3, 118, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-34, -18, 10, 36); // crossguard
  ctx.restore();

  // 2. Monochrome Classic Skeleton Body (with cyan eye replaced by Cross's Crimson Red Eye + Face Scar!)
  const bodyCv = document.createElement('canvas');
  bodyCv.width = classicEntry.w;
  bodyCv.height = classicEntry.h;
  const bctx = bodyCv.getContext('2d', { willReadFrequently: true });
  bctx.imageSmoothingEnabled = false;
  bctx.drawImage(classicEntry.canvas, 0, 0);
  const imgData = bctx.getImageData(0, 0, classicEntry.w, classicEntry.h);
  const d = imgData.data;
  for (let y = 0; y < classicEntry.h; y++) {
    const ny = y / classicEntry.h;
    for (let x = 0; x < classicEntry.w; x++) {
      const i = (y * classicEntry.w + x) * 4;
      if (d[i + 3] < 20) continue;
      if (ny < 0.36 && d[i + 2] > d[i] + 35) {
        // Cyan eye -> Cross's Crimson Red Eye!
        d[i] = 239;
        d[i + 1] = 44;
        d[i + 2] = 44;
      }
    }
  }
  bctx.putImageData(imgData, 0, 0);
  ctx.drawImage(bodyCv, padX, padTop);

  // 3. Cross's Crimson Cheek Lightning Scar + White-Outlined 'X' Emblem on Chest!
  const cx = Math.round(w / 2);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx + 12, padTop + Math.round(classicEntry.h * 0.28), 3, 14);
  ctx.fillRect(cx + 15, padTop + Math.round(classicEntry.h * 0.33), 3, 8);
  const chestY = padTop + Math.round(classicEntry.h * 0.56);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 14, chestY - 12);
  ctx.lineTo(cx + 14, chestY + 12);
  ctx.moveTo(cx + 14, chestY - 12);
  ctx.lineTo(cx - 14, chestY + 12);
  ctx.stroke();

  return { canvas: cv, w, h, aspect: w / Math.max(1, h) };
}

/**
 * 킬러 샌즈(Killer!Sans / Something New) 고해상도 16비트 흑백 + 검은 눈물 & 가슴 붉은 표적(◎) & 단검 스프라이트!
 */
function buildKillerSpriteFromClassic(classicEntry) {
  const padX = 28;
  const padTop = 10;
  const w = classicEntry.w + padX * 2;
  const h = classicEntry.h + padTop;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  // 1. Monochrome Classic Skeleton Body (strip cyan eye to pitch-black hollow socket!)
  const bodyCv = document.createElement('canvas');
  bodyCv.width = classicEntry.w;
  bodyCv.height = classicEntry.h;
  const bctx = bodyCv.getContext('2d', { willReadFrequently: true });
  bctx.imageSmoothingEnabled = false;
  bctx.drawImage(classicEntry.canvas, 0, 0);
  const imgData = bctx.getImageData(0, 0, classicEntry.w, classicEntry.h);
  const d = imgData.data;
  for (let y = 0; y < classicEntry.h; y++) {
    const ny = y / classicEntry.h;
    for (let x = 0; x < classicEntry.w; x++) {
      const i = (y * classicEntry.w + x) * 4;
      if (d[i + 3] < 20) continue;
      if (ny < 0.36 && d[i + 2] > d[i] + 35) {
        d[i] = 8;
        d[i + 1] = 8;
        d[i + 2] = 10;
      }
    }
  }
  bctx.putImageData(imgData, 0, 0);
  ctx.drawImage(bodyCv, padX, padTop);

  const cx = Math.round(w / 2);
  // 2. Iconic Pitch-Black Dripping Hatred Tears from Both Eye Sockets!
  ctx.fillStyle = '#000000';
  ctx.fillRect(cx - 19, padTop + Math.round(classicEntry.h * 0.25), 5, 22);
  ctx.fillRect(cx + 12, padTop + Math.round(classicEntry.h * 0.25), 5, 22);

  // 3. Iconic Glowing Crimson Target SOUL (◎) floating on Killer!Sans's Chest!
  const ty = padTop + Math.round(classicEntry.h * 0.56);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, ty, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 17, ty); ctx.lineTo(cx + 17, ty);
  ctx.moveTo(cx, ty - 17); ctx.lineTo(cx, ty + 17);
  ctx.stroke();
  ctx.fillStyle = '#ff0000';
  ctx.fillRect(cx - 4, ty - 4, 8, 8);

  // 4. Crimson Pixel Knife held on Right Side!
  const kx = w - 34;
  const ky = padTop + Math.round(classicEntry.h * 0.60);
  ctx.save();
  ctx.translate(kx, ky);
  ctx.rotate(0.55);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-5, -24, 10, 32);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-3, -22, 6, 26);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(-4, 6, 8, 12);
  ctx.restore();

  return { canvas: cv, w, h, aspect: w / Math.max(1, h) };
}

/**
 * 해커 샌즈(Hacker!Sans / Hackertale) 정통 흑백 + 필수 디지털 포인트(청록 눈·보라 화살표·초록 태블릿) 스프라이트!
 */
function buildHackerSpriteFromClassic(classicEntry) {
  const padX = 28;
  const padTop = 10;
  const w = classicEntry.w + padX * 2;
  const h = classicEntry.h + padTop;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  ctx.drawImage(classicEntry.canvas, padX, padTop);

  const cx = Math.round(w / 2);
  // Iconic Hackertale Glowing Purple Arrow Emblem on chest!
  const emblemY = padTop + Math.round(classicEntry.h * 0.56);
  ctx.fillStyle = '#a855f7';
  ctx.fillRect(cx - 2, emblemY - 8, 4, 14);
  ctx.fillRect(cx - 6, emblemY - 4, 12, 4);
  ctx.fillStyle = '#e9d5ff';
  ctx.fillRect(cx - 1, emblemY - 6, 2, 8);

  // Glowing Emerald Holographic Wrist Keyboard Tablet!
  const tabX = padX + classicEntry.w - 18;
  const tabY = padTop + Math.round(classicEntry.h * 0.54);
  ctx.fillStyle = '#052e16';
  ctx.fillRect(tabX, tabY, 42, 26);
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 3;
  ctx.strokeRect(tabX, tabY, 42, 26);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      ctx.fillStyle = (r + c) % 3 === 0 ? '#38bdf8' : '#4ade80';
      ctx.fillRect(tabX + 4 + c * 7, tabY + 5 + r * 6, 5, 4);
    }
  }

  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#4ade80';
  ctx.fillText('01', 6, padTop + 56);
  ctx.fillStyle = '#a855f7';
  ctx.fillText('10', w - 22, padTop + 42);

  return { canvas: cv, w, h, aspect: w / Math.max(1, h) };
}

// Helper: clone classicEntry with custom eye color replacement (selective-color monochrome!)
function cloneClassicWithEyeColor(classicEntry, eyeRgb) {
  const bodyCv = document.createElement('canvas');
  bodyCv.width = classicEntry.w;
  bodyCv.height = classicEntry.h;
  const bctx = bodyCv.getContext('2d', { willReadFrequently: true });
  bctx.imageSmoothingEnabled = false;
  bctx.drawImage(classicEntry.canvas, 0, 0);
  if (eyeRgb) {
    const imgData = bctx.getImageData(0, 0, classicEntry.w, classicEntry.h);
    const d = imgData.data;
    for (let y = 0; y < classicEntry.h; y++) {
      const ny = y / classicEntry.h;
      for (let x = 0; x < classicEntry.w; x++) {
        const i = (y * classicEntry.w + x) * 4;
        if (d[i + 3] < 20) continue;
        if (ny < 0.36 && d[i + 2] > d[i] + 35) {
          d[i] = eyeRgb[0];
          d[i + 1] = eyeRgb[1];
          d[i + 2] = eyeRgb[2];
        }
      }
    }
    bctx.putImageData(imgData, 0, 0);
  }
  return bodyCv;
}

// 16. 더스트 샌즈 (Dust!Sans / Dusttale) — 깊은 후드 + 붉은·파란 쌍안 + 먼지 입자!
function buildDustSpriteFromClassic(classicEntry) {
  const padX = 28;
  const padTop = 18;
  const w = classicEntry.w + padX * 2;
  const h = classicEntry.h + padTop;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  const cx = Math.round(w / 2);
  // Deep monochrome hood arching over skull
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, padTop + Math.round(classicEntry.h * 0.24), Math.round(classicEntry.w * 0.36), Math.PI, 0);
  ctx.lineTo(cx + Math.round(classicEntry.w * 0.38), padTop + Math.round(classicEntry.h * 0.44));
  ctx.lineTo(cx - Math.round(classicEntry.w * 0.38), padTop + Math.round(classicEntry.h * 0.44));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(cx, padTop + Math.round(classicEntry.h * 0.25), Math.round(classicEntry.w * 0.32), Math.PI, 0);
  ctx.lineTo(cx + Math.round(classicEntry.w * 0.34), padTop + Math.round(classicEntry.h * 0.44));
  ctx.lineTo(cx - Math.round(classicEntry.w * 0.34), padTop + Math.round(classicEntry.h * 0.44));
  ctx.closePath();
  ctx.fill();

  const body = cloneClassicWithEyeColor(classicEntry, [239, 68, 68]); // Red right eye
  ctx.drawImage(body, padX, padTop);

  // Iconic Dusttale Dual Red + Cyan Madness Eyes + Grey Dust Specks!
  const eyeY = padTop + Math.round(classicEntry.h * 0.22);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx - 19, eyeY, 6, 6);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(cx + 12, eyeY, 6, 6);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx + 14, eyeY + 2, 3, 3);
  ctx.fillStyle = '#d4d4d8';
  for (const [dx, dy, s] of [[-48, 34, 4], [46, 26, 3], [-54, 92, 3], [52, 84, 4], [-38, 134, 3]]) {
    ctx.fillRect(cx + dx, padTop + dy, s, s);
  }
  return { canvas: cv, w, h, aspect: w / Math.max(1, h) };
}

// 17. 호러 샌즈 (Horror!Sans / Horrortale) — 깨진 두개골 구멍 + 붉은 외눈 + 피묻은 대형 도끼!
function buildHorrorSpriteFromClassic(classicEntry) {
  const padX = 44;
  const padTop = 12;
  const w = classicEntry.w + padX * 2;
  const h = classicEntry.h + padTop;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  const cx = Math.round(w / 2);
  // Giant Blood-Stained Butcher Cleaver / Axe behind right shoulder!
  ctx.save();
  ctx.translate(cx + 52, padTop + Math.round(classicEntry.h * 0.48));
  ctx.rotate(0.28);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-5, -62, 10, 126);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-3, -58, 6, 118);
  // Wide notched axe blade
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(4, -56, 34, 44);
  ctx.fillStyle = '#d4d4d8';
  ctx.fillRect(6, -52, 28, 36);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(22, -52, 14, 36); // blood-stained cutting edge
  ctx.fillRect(14, -22, 10, 10);
  ctx.restore();

  const body = cloneClassicWithEyeColor(classicEntry, [220, 38, 38]);
  ctx.drawImage(body, padX, padTop);

  // Iconic Jagged Cracked Hole on Upper-Right Cranium!
  const holeX = cx + 6;
  const holeY = padTop + Math.round(classicEntry.h * 0.08);
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.moveTo(holeX, holeY + 4);
  ctx.lineTo(holeX + 20, holeY - 2);
  ctx.lineTo(holeX + 26, holeY + 14);
  ctx.lineTo(holeX + 12, holeY + 24);
  ctx.lineTo(holeX - 2, holeY + 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Piercing Single Blood-Red Left Eye!
  const eyeY = padTop + Math.round(classicEntry.h * 0.22);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx + 10, eyeY, 8, 8);
  ctx.fillStyle = '#fecaca';
  ctx.fillRect(cx + 12, eyeY + 2, 4, 4);

  return { canvas: cv, w, h, aspect: w / Math.max(1, h) };
}

// 18. 언더펠 샌즈 (Fell!Sans / Underfell) — 황금 이빨 + 붉은 눈 + 진홍 안감 재킷!
function buildFellSpriteFromClassic(classicEntry) {
  const padX = 22;
  const padTop = 10;
  const w = classicEntry.w + padX * 2;
  const h = classicEntry.h + padTop;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  const body = cloneClassicWithEyeColor(classicEntry, [239, 68, 68]);
  ctx.drawImage(body, padX, padTop);

  const cx = Math.round(w / 2);
  // Iconic Underfell Golden Tooth in Grin!
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx + 5, padTop + Math.round(classicEntry.h * 0.31), 5, 6);
  // Edgy Crimson Jacket Collar & Sweater Accent
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(cx - 8, padTop + Math.round(classicEntry.h * 0.45), 16, 18);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx - 12, padTop + Math.round(classicEntry.h * 0.42), 24, 5);
  // Sharp Crimson Eye Glow
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx + 11, padTop + Math.round(classicEntry.h * 0.21), 7, 7);

  return { canvas: cv, w, h, aspect: w / Math.max(1, h) };
}

// 19. 에픽 샌즈 (Epic!Sans / Epictale) — 보랏빛 눈 & 세로 흉터 + 보라 에너지 아우라!
function buildEpicSpriteFromClassic(classicEntry) {
  const padX = 32;
  const padTop = 12;
  const w = classicEntry.w + padX * 2;
  const h = classicEntry.h + padTop;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  const cx = Math.round(w / 2);
  // Royal-Purple Epic Scarf / Coat Tail Accents behind silhouette
  ctx.fillStyle = '#9333ea';
  ctx.fillRect(cx - 48, padTop + Math.round(classicEntry.h * 0.46), 14, Math.round(classicEntry.h * 0.42));
  ctx.fillRect(cx + 34, padTop + Math.round(classicEntry.h * 0.46), 14, Math.round(classicEntry.h * 0.42));

  const body = cloneClassicWithEyeColor(classicEntry, [168, 85, 247]);
  ctx.drawImage(body, padX, padTop);

  // Iconic Blazing Royal-Purple Eye + Vertical Purple Scar!
  const eyeY = padTop + Math.round(classicEntry.h * 0.22);
  ctx.fillStyle = '#a855f7';
  ctx.fillRect(cx + 12, eyeY - 12, 4, 30); // vertical scar
  ctx.fillStyle = '#e879f9';
  ctx.fillRect(cx + 10, eyeY, 8, 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx + 12, eyeY + 2, 4, 4);
  // Purple scarf wrap at neck
  ctx.fillStyle = '#a855f7';
  ctx.fillRect(cx - 18, padTop + Math.round(classicEntry.h * 0.41), 36, 7);

  return { canvas: cv, w, h, aspect: w / Math.max(1, h) };
}

// 20. 에러 404 샌즈 (Error!404 / Alphatale) — 푸른 눈물 줄기 + [404] 홀로그램 링 & 푸른 와이어!
function buildError404SpriteFromClassic(classicEntry) {
  const padX = 40;
  const padTop = 18;
  const w = classicEntry.w + padX * 2;
  const h = classicEntry.h + padTop;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  const cx = Math.round(w / 2);
  // Electric-Blue Alphatale Mainframe Halo Ring & Blue Strings behind him!
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, padTop + Math.round(classicEntry.h * 0.36), Math.round(classicEntry.w * 0.52), 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, padTop + 26); ctx.lineTo(cx - 24, padTop + 88);
  ctx.moveTo(w - 10, padTop + 26); ctx.lineTo(cx + 24, padTop + 88);
  ctx.stroke();

  const body = cloneClassicWithEyeColor(classicEntry, [59, 130, 246]);
  ctx.drawImage(body, padX, padTop);

  // Twin Glowing Electric-Blue Eyes + Blue Tear Streaks!
  const eyeY = padTop + Math.round(classicEntry.h * 0.22);
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(cx - 18, eyeY, 6, 18);
  ctx.fillRect(cx + 12, eyeY, 6, 18);
  ctx.fillStyle = '#93c5fd';
  ctx.fillRect(cx - 17, eyeY + 1, 4, 5);
  ctx.fillRect(cx + 13, eyeY + 1, 4, 5);
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#60a5fa';
  ctx.fillText('404', 4, padTop + 22);
  ctx.fillText('404', w - 28, padTop + 22);

  return { canvas: cv, w, h, aspect: w / Math.max(1, h) };
}

// 21. 리퍼 샌즈 (Reaper!Sans / Reapertale) — 사신의 검은 후드 로브 + 청록빛 눈 + 거대 사신의 낫!
function buildReaperSpriteFromClassic(classicEntry) {
  const padX = 48;
  const padTop = 22;
  const w = classicEntry.w + padX * 2;
  const h = classicEntry.h + padTop;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  const cx = Math.round(w / 2);
  // Towering Silver-White & Cyan Death Scythe arcing diagonally behind Reaper!
  ctx.save();
  ctx.translate(cx + 46, padTop + Math.round(classicEntry.h * 0.46));
  ctx.rotate(0.24);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-4, -84, 8, 174);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(-2, -80, 4, 166);
  // Sweeping Crescent Scythe Blade!
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -82);
  ctx.quadraticCurveTo(-56, -88, -76, -34);
  ctx.quadraticCurveTo(-44, -62, 0, -64);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Flowing Grim Reaper Hood behind skull
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx, padTop - 4);
  ctx.lineTo(cx + 48, padTop + 56);
  ctx.lineTo(cx + 58, h - 6);
  ctx.lineTo(cx - 58, h - 6);
  ctx.lineTo(cx - 48, padTop + 56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.moveTo(cx, padTop + 2);
  ctx.lineTo(cx + 43, padTop + 58);
  ctx.lineTo(cx + 52, h - 10);
  ctx.lineTo(cx - 52, h - 10);
  ctx.lineTo(cx - 43, padTop + 58);
  ctx.closePath();
  ctx.fill();

  const body = cloneClassicWithEyeColor(classicEntry, [125, 211, 252]);
  ctx.drawImage(body, padX, padTop);

  // Pale-Cyan Hollow Reaper Eyes
  const eyeY = padTop + Math.round(classicEntry.h * 0.22);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(cx - 18, eyeY + 1, 5, 5);
  ctx.fillRect(cx + 12, eyeY + 1, 5, 5);

  return { canvas: cv, w, h, aspect: w / Math.max(1, h) };
}

function stripOuterBlackAndCrop(img, isWide, bossId = 'classic') {
  const maxDim = isWide ? 420 : 256;
  const aspect = img.width / Math.max(1, img.height);
  const w = aspect >= 1 ? maxDim : Math.round(maxDim * aspect);
  const h = aspect >= 1 ? Math.round(maxDim / aspect) : maxDim;

  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const visited = new Uint8Array(w * h);
  const qx = new Int32Array(w * h);
  const qy = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBg = (idx4) => d[idx4] < 22 && d[idx4 + 1] < 22 && d[idx4 + 2] < 22;

  const push = (x, y) => {
    const p = y * w + x;
    if (visited[p]) return;
    if (!isBg(p * 4)) return;
    visited[p] = 1;
    qx[tail] = x;
    qy[tail] = y;
    tail++;
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (head < tail) {
    const cx = qx[head];
    const cy = qy[head];
    head++;
    const p4 = (cy * w + cx) * 4;
    d[p4 + 3] = 0;
    if (cx > 0) push(cx - 1, cy);
    if (cx + 1 < w) push(cx + 1, cy);
    if (cy > 0) push(cx, cy - 1);
    if (cy + 1 < h) push(cx, cy + 1);
  }

  // Clean 1px near-black JPEG compression halo touching transparent outer background
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (visited[p]) continue;
      const p4 = p * 4;
      if (d[p4] < 32 && d[p4 + 1] < 32 && d[p4 + 2] < 32) {
        if (visited[p - 1] || visited[p + 1] || visited[p - w] || visited[p + w]) {
          d[p4 + 3] = 0;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Compute tight content bounding box so every boss stands on the exact same floor line
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cropW;
  out.height = cropH;
  const octx = out.getContext('2d', { willReadFrequently: true });
  octx.imageSmoothingEnabled = false;
  octx.drawImage(cv, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

  // Apply Authentic Undertale Selective-Color Monochrome Filter (almost pure B&W + ONLY iconic color accents!)
  const outData = octx.getImageData(0, 0, cropW, cropH);
  applyUndertaleMonochrome(outData.data, cropW, cropH, bossId);
  octx.putImageData(outData, 0, 0);

  // Serious Non-Smiling Sanses (e.g. BH! Ink!Sans, Geno, Last Breath): replace cheerful upturned grin corners with crisp stoic closed skeletal mouth!
  if (bossId === 'ink' || bossId === 'geno' || bossId === 'last_breath' || bossId === 'dust') {
    const d0 = outData.data;
    // Dynamically find bright white skull center in upper 10%..34% band so jaw edit locks accurately regardless of framing
    let sumX = 0;
    let cnt = 0;
    const yStart = Math.round(cropH * 0.10);
    const yEnd = Math.round(cropH * 0.34);
    for (let y = yStart; y < yEnd; y += 2) {
      for (let x = Math.round(cropW * 0.25); x < Math.round(cropW * 0.75); x += 2) {
        const idx = (y * cropW + x) * 4;
        if (d0[idx + 3] > 200 && d0[idx] > 235 && d0[idx + 1] > 235 && d0[idx + 2] > 235) {
          sumX += x;
          cnt += 1;
        }
      }
    }
    if (cnt > 40) {
      const skCx = Math.round(sumX / cnt);
      const mouthY = Math.round(cropH * (bossId === 'ink' ? 0.278 : 0.258));
      const halfW = Math.max(8, Math.round(cropW * (bossId === 'ink' ? 0.082 : 0.074)));
      const bandH = Math.max(6, Math.round(cropH * 0.048));
      // Clear upturned cheerful grin corners cleanly with white bone, then draw a crisp straight stoic Undertale skeletal mouth!
      octx.fillStyle = '#ffffff';
      octx.fillRect(skCx - halfW, mouthY - Math.round(bandH * 0.45), halfW * 2, bandH);
      const lineH = Math.max(2, Math.round(cropH * 0.008));
      octx.fillStyle = '#000000';
      octx.fillRect(skCx - Math.round(halfW * 0.78), mouthY, Math.round(halfW * 1.56), lineH);
      // Subtle straight vertical closed-teeth ticks (stoic serious expression, zero smile curve!)
      const tickH = Math.max(4, Math.round(bandH * 0.46));
      for (let t0 = -2; t0 <= 2; t0++) {
        const tx = Math.round(skCx + t0 * (halfW * 0.28));
        octx.fillRect(tx, mouthY - Math.round(tickH * 0.45), Math.max(1, Math.round(lineH * 0.75)), tickH);
      }
    }
  }

  // Disbelief Papyrus Phase 1: ONE iconic glowing ORANGE eye inside his right socket (viewer's left — matches Phase 2 flame eye socket!)
  if (bossId === 'disbelief') {
    const d0 = outData.data;
    let sumX = 0;
    let cnt = 0;
    let minSkY = cropH;
    let maxSkY = 0;
    const yStart = Math.round(cropH * 0.06);
    const yEnd = Math.round(cropH * 0.30);
    for (let y = yStart; y < yEnd; y += 2) {
      for (let x = Math.round(cropW * 0.30); x < Math.round(cropW * 0.70); x += 2) {
        const idx = (y * cropW + x) * 4;
        if (d0[idx + 3] > 200 && d0[idx] > 230 && d0[idx + 1] > 230 && d0[idx + 2] > 230) {
          sumX += x;
          cnt += 1;
          if (y < minSkY) minSkY = y;
          if (y > maxSkY) maxSkY = y;
        }
      }
    }
    if (cnt > 40) {
      const skCx = Math.round(sumX / cnt);
      const skH = Math.max(20, maxSkY - minSkY);
      // Locate the single right-eye socket (viewer's left side of skull, ~42% down skull height)
      const eyeCx = Math.round(skCx - skH * 0.21);
      const eyeCy = Math.round(minSkY + skH * 0.44);
      const rOuter = Math.max(4, Math.round(skH * 0.095));
      const rCore = Math.max(2, Math.round(skH * 0.052));
      octx.fillStyle = '#f97316';
      octx.beginPath();
      octx.arc(eyeCx, eyeCy, rOuter, 0, Math.PI * 2);
      octx.fill();
      octx.fillStyle = '#fde047';
      octx.beginPath();
      octx.arc(eyeCx, eyeCy, rCore, 0, Math.PI * 2);
      octx.fill();
      octx.fillStyle = '#ffffff';
      octx.fillRect(eyeCx - 1, eyeCy - 1, 2, 2);
    }
  }

  return { canvas: out, w: cropW, h: cropH, aspect: cropW / Math.max(1, cropH) };
}

/**
 * Dream!Sans 정통 흑백 + 필수 황금 포인트(황금 왕관·황금 별눈·황금 활) 스프라이트 합성!
 */
function buildDreamSpriteFromSwap(swapEntry) {
  const padX = 44;
  const padTop = 26;
  const w = swapEntry.w + padX * 2;
  const h = swapEntry.h + padTop;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  // 1. Crisp Undertale Monochrome Flowing Cape behind Dream!Sans
  const cx = Math.round(w / 2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - 46, padTop + 72);
  ctx.lineTo(cx - 88, h - 18);
  ctx.lineTo(cx - 24, h - 8);
  ctx.lineTo(cx + 24, h - 8);
  ctx.lineTo(cx + 88, h - 18);
  ctx.lineTo(cx + 46, padTop + 72);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.moveTo(cx - 42, padTop + 75);
  ctx.lineTo(cx - 81, h - 22);
  ctx.lineTo(cx - 20, h - 12);
  ctx.lineTo(cx + 20, h - 12);
  ctx.lineTo(cx + 81, h - 22);
  ctx.lineTo(cx + 42, padTop + 75);
  ctx.closePath();
  ctx.fill();

  // 2. Monochrome Swap Base + ONLY Golden Star Eyes!
  const bodyCv = document.createElement('canvas');
  bodyCv.width = swapEntry.w;
  bodyCv.height = swapEntry.h;
  const bctx = bodyCv.getContext('2d', { willReadFrequently: true });
  bctx.imageSmoothingEnabled = false;
  bctx.drawImage(swapEntry.canvas, 0, 0);
  const imgData = bctx.getImageData(0, 0, swapEntry.w, swapEntry.h);
  const d = imgData.data;
  for (let y = 0; y < swapEntry.h; y++) {
    const ny = y / swapEntry.h;
    for (let x = 0; x < swapEntry.w; x++) {
      const i = (y * swapEntry.w + x) * 4;
      if (d[i + 3] < 20) continue;
      if (ny < 0.36 && d[i + 2] > d[i] + 30) {
        d[i] = 254;
        d[i + 1] = 240;
        d[i + 2] = 95;
      }
    }
  }
  bctx.putImageData(imgData, 0, 0);
  ctx.drawImage(bodyCv, padX, padTop);

  // 3. Minimal Golden Belt Buckle
  const beltY = padTop + Math.round(swapEntry.h * 0.66);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx - 10, beltY - 2, 20, 12);
  ctx.fillStyle = '#000000';
  ctx.fillRect(cx - 6, beltY + 1, 12, 6);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx - 4, beltY + 2, 8, 4);

  // 4. Radiant Golden Circlet Crown on Dream's Skull
  const crownY = padTop + 2;
  ctx.fillStyle = '#000000';
  ctx.fillRect(cx - 30, crownY - 4, 60, 18);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx - 26, crownY + 2, 52, 9);
  ctx.fillRect(cx - 22, crownY - 8, 8, 12);
  ctx.fillRect(cx - 6, crownY - 14, 12, 18);
  ctx.fillRect(cx + 14, crownY - 8, 8, 12);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx - 3, crownY - 10, 6, 8);

  // 5. Glowing Golden Pixel Light Bow held on Right Side
  const bowX = w - 26;
  const bowY = padTop + Math.round(swapEntry.h * 0.50);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(bowX - 18, bowY, 46, -1.15, 1.15);
  ctx.stroke();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bowX + 1, bowY - 42);
  ctx.lineTo(bowX + 1, bowY + 42);
  ctx.stroke();

  return { canvas: cv, w, h, aspect: w / Math.max(1, h) };
}

/**
 * 정통 언더테일 16비트 메타톤 EX (Mettaton EX) 고해상도 픽셀 스프라이트 캔버스!
 * - 한쪽 눈을 덮은 흑발 헤어 + 화이트 페이스 + 넓은 갑옷 숄더패드 + 핫핑크 빛나는 벨트 하트 코어 + 세련된 부츠!
 */
function buildMettatonExCanvas() {
  const w = 180;
  const h = 230;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const cx = Math.round(w / 2);

  // Subtle pink starlight glow behind torso
  ctx.fillStyle = 'rgba(236, 72, 153, 0.14)';
  ctx.beginPath();
  ctx.arc(cx, 118, 62, 0, Math.PI * 2);
  ctx.fill();

  // Stylish long legs & high heeled boots (classic Undertale crisp B&W!)
  const drawLeg = (lx, dir) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lx - 13, 140, 26, 76);
    ctx.fillStyle = '#111116';
    ctx.fillRect(lx - 10, 143, 20, 44);
    // Shiny white boot shin & toe
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lx - 11, 184, 22, 32);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(lx - 10, 185, 20, 5); // hot-pink boot cuff
    ctx.fillStyle = '#111116';
    ctx.fillRect(lx - 8, 194, 16, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lx - 13 + dir * 4, 212, 28, 10);
  };
  drawLeg(cx - 22, -1);
  drawLeg(cx + 22, 1);

  // Dramatic posed arms (left hand on hip, right hand pointing fabulously upward!)
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx - 38, 86);
  ctx.lineTo(cx - 64, 112);
  ctx.lineTo(cx - 30, 132);
  ctx.moveTo(cx + 38, 86);
  ctx.lineTo(cx + 68, 64);
  ctx.lineTo(cx + 76, 36);
  ctx.stroke();
  ctx.strokeStyle = '#111116';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Sparkling gloved hands
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx + 69, 24, 14, 16);
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(cx + 73, 14, 6, 6);

  // Wide Armored Metallic Shoulder Pads
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - 56, 74);
  ctx.lineTo(cx - 16, 68);
  ctx.lineTo(cx + 16, 68);
  ctx.lineTo(cx + 56, 74);
  ctx.lineTo(cx + 46, 98);
  ctx.lineTo(cx - 46, 98);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.moveTo(cx - 49, 77);
  ctx.lineTo(cx - 16, 72);
  ctx.lineTo(cx + 16, 72);
  ctx.lineTo(cx + 49, 77);
  ctx.lineTo(cx + 42, 93);
  ctx.lineTo(cx - 42, 93);
  ctx.closePath();
  ctx.fill();

  // Sleek Chest Plate & Metallic Waist
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 30, 88, 60, 56);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(cx - 26, 92, 52, 48);
  // Diagonal white chest armor trim
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 24, 96, 48, 6);
  ctx.fillRect(cx - 18, 108, 36, 4);

  // Iconic Glowing HOT-PINK Heart Core Belt!
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 32, 126, 64, 18);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(cx - 28, 129, 56, 12);
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(cx - 11, 127, 22, 16);
  ctx.fillStyle = '#f9a8d4';
  ctx.fillRect(cx - 7, 130, 14, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 3, 132, 6, 6);

  // Head + Glamorous Swept Black Hair covering one eye!
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 20, 26, 40, 42);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(cx - 17, 29, 34, 36);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 14, 34, 28, 29);

  // Dramatic Sweeping Hair Bangs (covering left side of face!)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - 26, 18);
  ctx.lineTo(cx + 22, 14);
  ctx.lineTo(cx + 30, 32);
  ctx.lineTo(cx + 16, 40);
  ctx.lineTo(cx + 4, 28);
  ctx.lineTo(cx - 2, 54);
  ctx.lineTo(cx - 24, 60);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.moveTo(cx - 22, 21);
  ctx.lineTo(cx + 18, 18);
  ctx.lineTo(cx + 25, 32);
  ctx.lineTo(cx + 14, 37);
  ctx.lineTo(cx + 2, 26);
  ctx.lineTo(cx - 4, 51);
  ctx.lineTo(cx - 20, 56);
  ctx.closePath();
  ctx.fill();

  // Sharp Visible Right Eye & Confident Star Smirk!
  ctx.fillStyle = '#09090b';
  ctx.fillRect(cx + 3, 42, 10, 6);
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(cx + 6, 43, 4, 4);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(cx - 2, 54, 14, 3);
  ctx.fillRect(cx + 10, 52, 3, 3);

  return { canvas: cv, w, h, aspect: w / h };
}

function ensureSpriteLoaded(bossId) {
  if (typeof window === 'undefined') return null;
  if (_spriteCache.has(bossId)) return _spriteCache.get(bossId);

  if (bossId === 'mettaton_ex') {
    const built = buildMettatonExCanvas();
    _spriteCache.set('mettaton_ex', built);
    return built;
  }

  const src = SPRITE_IMAGE_FILES[bossId] || SPRITE_IMAGE_FILES.classic;
  if (_loadingIds.has(bossId)) return null;
  _loadingIds.add(bossId);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const processed = stripOuterBlackAndCrop(img, bossId === 'bad_time_trio', bossId);
      _spriteCache.set(bossId, processed);
      if (bossId === 'classic') {
        _usPapyrusCache = buildUnderswapPapyrusCanvas(processed, _spriteCache.get('disbelief'));
      }
      if (bossId === 'disbelief') {
        const cl = _spriteCache.get('classic');
        if (cl) _usPapyrusCache = buildUnderswapPapyrusCanvas(cl, processed);
      }
      if (bossId === 'bad_time_trio') {
        _charaSplitCache = extractCharaFromTrio(processed);
      }
    } catch {
      // ignore canvas decode errors
    } finally {
      _loadingIds.delete(bossId);
    }
  };
  img.onerror = () => {
    _loadingIds.delete(bossId);
  };
  img.src = src;
  return null;
}

// Preload all sprites cleanly in browser so lobby & battle appear instantly
export function preloadAllAuSprites() {
  if (typeof window === 'undefined') return;
  for (const id of Object.keys(SPRITE_IMAGE_FILES)) {
    ensureSpriteLoaded(id);
  }
}

function stampMatrix(ctx, mat, ox, oy, px, pal) {
  for (let r = 0; r < mat.length; r++) {
    const row = mat[r];
    for (let c = 0; c < row.length; c++) {
      const col = pal[row[c]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + c * px, oy + r * px, px, px);
    }
  }
}

/**
 * 단일 캐릭터 이미지(또는 트리오의 1/3 슬라이스)를 원작 영상 모션(다리 고정 · 몸통 8자 호흡 · 머리 시차 틸트)으로 분할 렌더링!
 */
function drawArticulatedImageUnit(ctx, imgCanvas, sx, sw, sh, dstX, footY, dstW, dstH, time, phase, prof, phaseOffset = 0, anim = null) {
  const t = time * (prof.bpm * (phase >= 2 ? 1.32 : phase >= 1 ? 1.15 : 1.0)) + phaseOffset;

  // Authentic Undertale / Dudelpa Fan-Game Video Figure-8 Breathing + Head Lag + Per-Style Signature Motion!
  const breath = (Math.sin(t) + 1) * 0.5; // 0..1 smooth chest rise
  const sway = Math.sin(t * 0.5) * prof.swayX;
  const isHoverStyle =
    prof.style === 'hover' || prof.style === 'hover_glitch' || prof.style === 'divine';
  const hoverOff = isHoverStyle
    ? Math.sin(t * (prof.style === 'divine' ? 0.85 : 0.72)) * (prof.style === 'divine' ? 8.5 : 6.0)
    : 0;
  // Maniacal twitch / tremor for Killer, Horror, Satsujinki, AGEM!
  const twitchPulse =
    prof.style === 'twitch' && Math.sin(t * 2.7) > 0.84
      ? Math.sin(t * 31) * 0.14
      : prof.style === 'manic4'
      ? Math.sin(t * 17) * 0.045
      : prof.style === 'electric'
      ? Math.sin(t * 19) * 0.032
      : 0;
  const tremorX =
    prof.style === 'manic4'
      ? Math.sin(t * 23) * (phase >= 1 ? 2.4 : 1.3)
      : prof.style === 'electric'
      ? Math.sin(t * 27) * 1.4
      : prof.style === 'twitch' && Math.sin(t * 2.7) > 0.84
      ? Math.sin(t * 37) * 2.6
      : 0;
  const headLag = Math.sin(t - 0.55);
  const headTilt =
    Math.sin(t * 0.5 - 0.35) * prof.headTilt +
    (prof.style === 'funky' ? Math.sin(t) * 0.05 : 0) +
    (prof.style === 'slash' ? Math.sin(t * 0.5) * 0.03 : 0) +
    twitchPulse;

  // Live Combat Action Modifiers (4-Way Slam Arm Whip + Attack Cast Lunge!)
  let slamDx = 0;
  let slamDy = 0;
  let slamRot = 0;
  if (anim?.slamTimer > 0) {
    const sp = Math.min(1, anim.slamTimer / 0.34);
    if (anim.slamDir === 'down') { slamDy = 10 * sp; slamRot = 0.06 * sp; }
    else if (anim.slamDir === 'up') { slamDy = -11 * sp; slamRot = -0.06 * sp; }
    else if (anim.slamDir === 'left') { slamDx = -14 * sp; slamRot = -0.10 * sp; }
    else if (anim.slamDir === 'right') { slamDx = 14 * sp; slamRot = 0.10 * sp; }
  }
  const atkPulse = anim?.attackPulse > 0 ? Math.sin(Math.min(1, anim.attackPulse / 0.22) * Math.PI) : 0;
  const atkScaleX = 1 + atkPulse * 0.055;
  const atkScaleY = 1 - atkPulse * 0.038;

  const headEndSrc = Math.round(sh * prof.headSplit);
  const legStartSrc = Math.round(sh * prof.legSplit);
  const overlapSrc = Math.max(8, Math.round(sh * 0.085));

  const scaleY = dstH / sh;
  const headDstH = headEndSrc * scaleY;
  const legDstH = (sh - legStartSrc) * scaleY;
  const torsoSrcY = Math.max(0, headEndSrc - overlapSrc);
  const torsoSrcH = Math.min(sh - torsoSrcY, legStartSrc - torsoSrcY + overlapSrc);
  const torsoDstY = footY - dstH + torsoSrcY * scaleY;
  const torsoDstH = torsoSrcH * scaleY;

  const baseX = Math.round(dstX - dstW / 2);

  // 1. ANCHORED LEGS / BOOTS (Planted solidly on the floor — smooth levitation for Nightmare/Reaper/Error404/Transcend!)
  ctx.drawImage(
    imgCanvas,
    sx, legStartSrc, sw, sh - legStartSrc,
    Math.round(baseX + slamDx * 0.2 + tremorX * 0.35),
    Math.round(footY - legDstH + hoverOff * (prof.style === 'divine' ? 0.92 : 0.72)),
    Math.round(dstW),
    Math.round(legDstH + 1)
  );

  // 2. BREATHING & SWAYING TORSO / ARMS / WEAPON
  const torsoOffX = sway + slamDx * 0.75 + tremorX * 0.8;
  const torsoOffY = -breath * prof.breathY + hoverOff + slamDy * 0.7;
  ctx.save();
  ctx.translate(Math.round(dstX + torsoOffX), Math.round(torsoDstY + torsoDstH * 0.6));
  const torsoTilt =
    slamRot * 0.7 +
    (prof.style === 'bouncy' ? Math.sin(t * 0.5) * 0.038 : 0) +
    (prof.style === 'slash' ? Math.sin(t * 0.5) * 0.042 + atkPulse * 0.09 : 0) +
    (prof.style === 'manic4' ? Math.sin(t) * 0.045 : 0) +
    (prof.style === 'divine' ? Math.sin(t * 0.5) * 0.025 : 0);
  ctx.rotate(torsoTilt);
  ctx.scale(atkScaleX, atkScaleY * (1 + breath * 0.03));
  ctx.drawImage(
    imgCanvas,
    sx, torsoSrcY, sw, torsoSrcH,
    Math.round(-dstW / 2),
    Math.round(-torsoDstH * 0.6 + torsoOffY),
    Math.round(dstW),
    Math.round(torsoDstH + 1)
  );
  ctx.restore();

  // 3. INDEPENDENT TILTING & BOBBING HEAD (Authentic Undertale 1-frame lag + tilt + manic twitch!)
  const headOffX = sway * 1.2 + slamDx + tremorX;
  const headOffY = -((headLag + 1) * 0.5) * (prof.breathY * 1.25) + hoverOff + slamDy;
  const headPivotX = Math.round(dstX + headOffX);
  const headPivotY = Math.round(footY - dstH + headDstH * 0.85 + headOffY);
  ctx.save();
  ctx.translate(headPivotX, headPivotY);
  ctx.rotate(headTilt + slamRot);
  ctx.drawImage(
    imgCanvas,
    sx, 0, sw, headEndSrc + overlapSrc,
    Math.round(-dstW / 2),
    Math.round(-headDstH * 0.85),
    Math.round(dstW),
    Math.round((headEndSrc + overlapSrc) * scaleY)
  );
  ctx.restore();
}

/**
 * 100% 고퀄리티 이미지 + 영상 모션 싱크 보스 스프라이트 렌더링
 */
export function drawAuBossSprite(ctx, bossId, cx, cy, scale = 1, time = 0, phase = 0, hurtFlash = false, dodgeOffset = 0, animState = null) {
  const effectiveSpriteId =
    bossId === 'disbelief' && (phase === 1 || phase === 2) ? 'disbelief_p2' : bossId;
  const entry = ensureSpriteLoaded(effectiveSpriteId) || ensureSpriteLoaded(bossId);
  const prof = MOTION_PROFILES[bossId] || MOTION_PROFILES.classic;

  const drawCx = Math.round(cx + dodgeOffset);
  const targetH = Math.round((bossId === 'bad_time_trio' ? 148 : 162) * scale);
  const disbeliefSlump = bossId === 'disbelief' && phase >= 3 ? Math.round(5 * scale) : 0;
  const footY = Math.round(cy + targetH * 0.48 + disbeliefSlump);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Disbelief Phase 3 (Backbone): Translucent Cyan Sans (Left) & Blue-Green Undyne (Right) Phantom Silhouettes synced to animState.phantomActive!
  if (bossId === 'disbelief' && phase === 2) {
    const sansPhantom = ensureSpriteLoaded('classic');
    const undynePhantom = ensureSpriteLoaded('undyne_undying');
    const phH = Math.round(targetH * 0.84);
    const spread = Math.round(92 * scale);
    const activePh = animState?.phantomActive || null;
    const sansHot = activePh === 'sans' || activePh === 'both';
    const undyneHot = activePh === 'undyne' || activePh === 'both';
    const basePulse = 0.34 + Math.sin(time * 4.5) * 0.10;
    if (sansPhantom) {
      ctx.save();
      ctx.globalAlpha = sansHot ? 0.86 : basePulse;
      ctx.filter = sansHot
        ? 'drop-shadow(0 0 14px #38bdf8) brightness(1.38)'
        : 'drop-shadow(0 0 8px #38bdf8) brightness(1.15)';
      const sw = Math.round(phH * sansPhantom.aspect);
      const bobL = Math.round(Math.sin(time * 3.8) * 5 * scale) - (sansHot ? Math.round(13 * scale) : 0);
      const sx = Math.round(drawCx - spread - sw / 2);
      const sy = Math.round(footY - phH - 6 * scale + bobL);
      ctx.drawImage(sansPhantom.canvas, sx, sy, sw, phH);
      if (sansHot) {
        // Glowing cyan phantom left-eye flare when Sans spirit attacks!
        const ex = Math.round(drawCx - spread + 7 * scale);
        const ey = Math.round(sy + phH * 0.24);
        ctx.filter = 'none';
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ex - 10, ey - 1, 20, 3);
        ctx.fillRect(ex - 1, ey - 10, 3, 20);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex - 3, ey - 3, 6, 6);
      }
      ctx.restore();
    }
    if (undynePhantom) {
      ctx.save();
      ctx.globalAlpha = undyneHot ? 0.86 : basePulse;
      ctx.filter = undyneHot
        ? 'drop-shadow(0 0 14px #22c55e) brightness(1.38)'
        : 'drop-shadow(0 0 8px #22c55e) brightness(1.15)';
      const uw = Math.round(phH * undynePhantom.aspect);
      const bobR = Math.round(Math.cos(time * 3.8) * 5 * scale) - (undyneHot ? Math.round(13 * scale) : 0);
      const ux = Math.round(drawCx + spread - uw / 2);
      const uy = Math.round(footY - phH - 6 * scale + bobR);
      ctx.drawImage(undynePhantom.canvas, ux, uy, uw, phH);
      if (undyneHot) {
        // Raised glowing emerald-cyan phantom magic spear when Undyne spirit attacks!
        ctx.filter = 'none';
        ctx.translate(Math.round(drawCx + spread + 28 * scale), Math.round(uy + phH * 0.36));
        ctx.rotate(-0.48 + Math.sin(time * 18) * 0.14);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-3, -34 * scale, 6, 64 * scale);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1, -30 * scale, 2, 56 * scale);
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.moveTo(0, -44 * scale);
        ctx.lineTo(-8 * scale, -30 * scale);
        ctx.lineTo(8 * scale, -30 * scale);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Disbelief Papyrus Phase 2/3 Awakened Transformation: Billowing Long Crimson-Orange Battle Cape & Scarf Tails + Blazing Stage Aura behind him!
  if (bossId === 'disbelief' && (phase === 1 || phase === 2)) {
    ctx.save();
    const wind = Math.sin(time * 6.4) * 10 * scale;
    const capeY = Math.round(footY - targetH * 0.68);
    // Warm orange stage rim-light halo behind awakened Papyrus
    const auraR = Math.round(78 * scale);
    const rad = ctx.createRadialGradient(drawCx, Math.round(cy - 8 * scale), 8, drawCx, Math.round(cy - 8 * scale), auraR);
    rad.addColorStop(0, 'rgba(249, 115, 22, 0.36)');
    rad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(drawCx - auraR, cy - auraR, auraR * 2, auraR * 2);

    // Wide Dramatic Billowing Crimson-Orange Scarf/Cape Tails (visibly transforms his silhouette in Phase 2!)
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.moveTo(drawCx + side * Math.round(14 * scale), capeY);
      ctx.quadraticCurveTo(
        drawCx + side * Math.round(68 * scale),
        capeY + Math.round(12 * scale) + wind * side,
        drawCx + side * Math.round(96 * scale),
        capeY + Math.round(34 * scale) - wind * 0.6 * side
      );
      ctx.lineTo(drawCx + side * Math.round(82 * scale), capeY + Math.round(54 * scale) - wind * 0.4 * side);
      ctx.quadraticCurveTo(
        drawCx + side * Math.round(46 * scale),
        capeY + Math.round(38 * scale),
        drawCx + side * Math.round(12 * scale),
        capeY + Math.round(28 * scale)
      );
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = side < 0 ? '#ea580c' : '#dc2626';
      ctx.beginPath();
      ctx.moveTo(drawCx + side * Math.round(15 * scale), capeY + 3);
      ctx.quadraticCurveTo(
        drawCx + side * Math.round(64 * scale),
        capeY + Math.round(14 * scale) + wind * side,
        drawCx + side * Math.round(91 * scale),
        capeY + Math.round(35 * scale) - wind * 0.6 * side
      );
      ctx.lineTo(drawCx + side * Math.round(80 * scale), capeY + Math.round(50 * scale) - wind * 0.4 * side);
      ctx.quadraticCurveTo(
        drawCx + side * Math.round(46 * scale),
        capeY + Math.round(35 * scale),
        drawCx + side * Math.round(14 * scale),
        capeY + Math.round(25 * scale)
      );
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Dust!Sans (Dusttale): Translucent Phantom Papyrus hovering gently beside him!
  if (bossId === 'dust') {
    const papsPhantom = ensureSpriteLoaded('disbelief');
    if (papsPhantom) {
      ctx.save();
      const phH = Math.round(targetH * 0.86);
      const pw = Math.round(phH * papsPhantom.aspect);
      const bob = Math.round(Math.sin(time * 3.1) * 6 * scale);
      ctx.globalAlpha = 0.28 + Math.sin(time * 4.2) * 0.08;
      ctx.filter = 'drop-shadow(0 0 9px #ef4444) brightness(1.15)';
      ctx.drawImage(papsPhantom.canvas, Math.round(drawCx + 84 * scale - pw / 2), Math.round(footY - phH - 8 * scale + bob), pw, phH);
      ctx.restore();
    }
  }

  // Dusttrust!Sans (Underswap Dusttale): Phantom Underswap Papyrus visibly floating behind/beside him with ghostly orange-violet aura!
  if (bossId === 'dusttrust') {
    const dtPaps = ensureSpriteLoaded('us_papyrus') || ensureSpriteLoaded('disbelief');
    if (dtPaps) {
      ctx.save();
      const phH = Math.round(targetH * 1.06);
      const pw = Math.round(phH * dtPaps.aspect);
      const bob = Math.round(Math.sin(time * 3.4) * 7 * scale);
      const px = Math.round(drawCx + 76 * scale - pw / 2);
      const py = Math.round(footY - phH - 12 * scale + bob);
      ctx.globalAlpha = 0.46 + Math.sin(time * 4.8) * 0.12;
      ctx.filter = 'drop-shadow(0 0 12px #fb923c) drop-shadow(0 0 6px #a855f7) brightness(1.22)';
      ctx.drawImage(dtPaps.canvas, px, py, pw, phH);
      // Ethereal rising orange-purple phantom wisps around Phantom Papyrus
      ctx.filter = 'none';
      for (let w = 0; w < 5; w++) {
        const prog = (time * 0.9 + w * 0.2) % 1;
        ctx.globalAlpha = (1 - prog) * 0.55;
        ctx.fillStyle = w % 2 === 0 ? '#fb923c' : '#c084fc';
        const wx = Math.round(drawCx + 76 * scale + Math.sin(time * 3.2 + w * 2.1) * 24 * scale);
        const wy = Math.round(footY - 12 * scale - prog * phH);
        ctx.fillRect(wx, wy, Math.max(2, Math.round(4 * scale)), Math.max(2, Math.round(4 * scale)));
      }
      ctx.restore();
    }
  }

  // Seraphim!Sans: 6 Majestic Articulated Feathered Undertale B&W Angelic Wings + 7-Soul Halo Ring behind him!
  if (bossId === 'seraphim') {
    ctx.save();
    const wingBeat = Math.sin(time * 3.2) * 0.12;
    const soulCols = ['#22d3ee', '#fb923c', '#3b82f6', '#a855f7', '#22c55e', '#facc15', '#ef4444'];
    // Rotating 7-Soul Divine Halo Ring
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.lineWidth = Math.max(1.5, 2 * scale);
    ctx.beginPath();
    ctx.arc(drawCx, Math.round(cy - 28 * scale), Math.round(62 * scale), 0, Math.PI * 2);
    ctx.stroke();
    for (let s = 0; s < 7; s++) {
      const a = time * 1.15 + (s * Math.PI * 2) / 7;
      const sx = Math.round(drawCx + Math.cos(a) * 62 * scale);
      const sy = Math.round(cy - 28 * scale + Math.sin(a) * 62 * scale);
      ctx.fillStyle = '#000000';
      ctx.fillRect(sx - 5, sy - 5, 10, 10);
      ctx.fillStyle = soulCols[s];
      ctx.fillRect(sx - 3, sy - 3, 6, 6);
    }
    // 3 Pairs (6 Total) Crisp B&W Feathered Angelic Wings!
    for (const side of [-1, 1]) {
      for (let pair = 0; pair < 3; pair++) {
        ctx.save();
        ctx.translate(drawCx + side * Math.round(14 * scale), Math.round(cy - (16 - pair * 14) * scale));
        ctx.rotate(side * (-0.42 + pair * 0.34 + wingBeat * (1 + pair * 0.25)));
        const wLen = Math.round((84 - pair * 12) * scale);
        const wThick = Math.round((20 - pair * 3) * scale);
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.moveTo(0, -wThick * 0.5);
        ctx.lineTo(side * wLen, -wThick * 0.85);
        ctx.lineTo(side * (wLen * 0.82), wThick * 0.55);
        ctx.lineTo(0, wThick * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(side * 3, -wThick * 0.35);
        ctx.lineTo(side * (wLen - 4), -wThick * 0.65);
        ctx.lineTo(side * (wLen * 0.78), wThick * 0.38);
        ctx.lineTo(side * 3, wThick * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // King Multiverse!Sans: Hanging Golden Multiverse Chains flanking left & right behind him!
  if (bossId === 'king_multiverse') {
    ctx.save();
    for (const side of [-1, 1]) {
      const cx0 = drawCx + side * Math.round(68 * scale);
      const sway = Math.sin(time * 2.4 + side) * 6 * scale;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = Math.max(2, Math.round(3 * scale));
      ctx.beginPath();
      ctx.moveTo(cx0, Math.round(cy - 86 * scale));
      ctx.quadraticCurveTo(cx0 + sway, Math.round(cy - 10 * scale), cx0 + sway * 0.6, Math.round(footY - 6 * scale));
      ctx.stroke();
      for (let lk = 0; lk < 6; lk++) {
        const ly = Math.round(cy - 76 * scale + lk * 24 * scale);
        ctx.strokeStyle = lk % 2 === 0 ? '#fde047' : '#ca8a04';
        ctx.strokeRect(Math.round(cx0 + sway * (lk / 6) - 4 * scale), ly, Math.round(8 * scale), Math.round(14 * scale));
      }
    }
    ctx.restore();
  }

  // Last Breath Phase 2/3: Dark W.D. Gaster Robed Silhouette + Spectral Skull & Waving Hole-Palm Hands rising behind him!
  if (bossId === 'last_breath' && phase >= 1) {
    const gAlpha = phase >= 2 ? 0.86 : 0.42;
    const gBob = Math.round(Math.sin(time * 3.5) * 6);
    ctx.save();
    ctx.globalAlpha = gAlpha;
    if (phase >= 2) {
      // Looming pitch-black W.D. Gaster robed cloak behind Sans in Phase 3!
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(drawCx, Math.round(footY - targetH - 28 * scale + gBob));
      ctx.lineTo(drawCx + Math.round(62 * scale), Math.round(footY - 6 * scale));
      ctx.lineTo(drawCx - Math.round(62 * scale), Math.round(footY - 6 * scale));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const px = Math.max(2, Math.round(3.4 * scale));
    stampMatrix(ctx, GASTER_SKULL_PIXELS, drawCx - 7 * px, Math.round(footY - targetH - 22 * scale + gBob), px, {
      k: '#000000',
      w: '#ffffff',
    });
    const hyOff = Math.round(Math.sin(time * 5.2) * 8 * scale);
    const hands =
      phase >= 2
        ? [
            [drawCx - Math.round(88 * scale), Math.round(cy - 18 * scale + hyOff)],
            [drawCx + Math.round(68 * scale), Math.round(cy - 18 * scale - hyOff)],
            [drawCx - Math.round(96 * scale), Math.round(cy + 20 * scale - hyOff)],
            [drawCx + Math.round(76 * scale), Math.round(cy + 20 * scale + hyOff)],
          ]
        : [
            [drawCx - Math.round(86 * scale), Math.round(cy + 2 * scale + hyOff)],
            [drawCx + Math.round(66 * scale), Math.round(cy + 2 * scale - hyOff)],
          ];
    for (const [hx, hy] of hands) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx, hy, Math.round(20 * scale), Math.round(20 * scale));
      ctx.fillStyle = '#000000';
      ctx.fillRect(hx + Math.round(7 * scale), hy + Math.round(7 * scale), Math.round(6 * scale), Math.round(6 * scale));
    }
    ctx.restore();
  }

  // Fallback crisp silhouette only for the first ~30ms while image loads
  if (!entry) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(drawCx - 24, cy - 30, 48, 60);
    ctx.restore();
    return;
  }

  const dstH = targetH;
  const dstW = Math.round(dstH * entry.aspect);

  if (hurtFlash) {
    ctx.globalAlpha = 0.55 + Math.sin(time * 55) * 0.25;
  }

  // Error / Fatal_Error / Error404 / Hacker / Spamton NEO Video Glitch Scanline Offset!
  const isGlitchBoss =
    bossId === 'error' ||
    bossId === 'fatal_error' ||
    bossId === 'error404' ||
    bossId === 'hacker' ||
    bossId === 'spamton_neo';
  const glitchBurst = isGlitchBoss && Math.sin(time * (phase >= 2 ? 24 : 15)) > (phase >= 2 ? 0.52 : 0.74);
  const phaseJitterX =
    (bossId === 'last_breath' && phase >= 2)
      ? Math.round(Math.sin(time * 52) * 3 * scale)
      : (bossId === 'disbelief' && phase === 1)
      ? Math.round(Math.sin(time * 36) * 2 * scale)
      : 0;
  const gx = (glitchBurst ? Math.round((Math.random() - 0.5) * (bossId === 'hacker' ? 8 : 14)) : 0) + phaseJitterX;

  // Disbelief Phase 4 (Final Chance): Subtle weary alpha tremble as Papyrus grows exhausted!
  if (bossId === 'disbelief' && phase >= 3 && !hurtFlash) {
    ctx.globalAlpha = 0.82 + Math.sin(time * 6) * 0.10;
  }

  // Per-Boss Live Video Aura Backdrop (Transcend Rotating Sacred Halo, Error404 Ring, AGEM Dual Lightning, Satsujinki Hate Aura!)
  if (bossId === 'transcend' || bossId === 'omni' || bossId === 'alpha') {
    ctx.save();
    ctx.translate(drawCx, Math.round(cy - 18 * scale + Math.sin(time * 3.1) * 6));
    ctx.rotate(time * (bossId === 'omni' ? -0.9 : 0.75));
    ctx.strokeStyle = bossId === 'omni' ? 'rgba(250, 204, 21, 0.58)' : 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    const rOuter = Math.round(64 * scale);
    ctx.beginPath();
    ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = bossId === 'alpha' ? 'rgba(56, 189, 248, 0.55)' : 'rgba(250, 204, 21, 0.55)';
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const px = Math.cos(a) * rOuter;
      const py = Math.sin(a) * rOuter;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  } else if (bossId === 'error404') {
    ctx.save();
    ctx.translate(drawCx, Math.round(cy - 16 * scale + Math.sin(time * 2.8) * 5));
    ctx.rotate(-time * 0.9);
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.45)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = Math.max(1.5, 2.4 * scale);
    ctx.beginPath();
    ctx.arc(0, 0, Math.round(66 * scale), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (bossId === 'satsujinki') {
    ctx.save();
    const pulse = 0.25 + Math.sin(time * 8) * 0.14;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = phase >= 2 ? '#a855f7' : '#dc2626';
    ctx.beginPath();
    ctx.arc(drawCx, cy, Math.round(68 * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (bossId === 'bad_time_trio') {
    // ULTRA-HD Playful Bad Time Trio (UNDERTALE - Bad Time Trio - animation):
    // LEFT = Tall Playful Smoking Underswap Papyrus (us_papyrus.jpg) | CENTER = Playful Winking Classic Sans (btt_sans.jpg) | RIGHT = Playful Smug Storyshift Chara (ss_chara.jpg)!
    const spacing = Math.round(98 * scale);
    const offsets = [0, 2.1, 4.2];
    const focus = animState?.trioFocus || null;
    const dodgeMag = Math.abs(dodgeOffset || 0);
    const scatterPapX = dodgeMag > 2 ? -Math.round(dodgeMag * 0.65) : 0;
    const scatterSansY = dodgeMag > 2 ? -Math.round(dodgeMag * 0.48) : 0;
    const scatterCharaX = dodgeMag > 2 ? Math.round(dodgeMag * 1.45) : 0;
    const usPapEntry = ensureSpriteLoaded('us_papyrus');
    const sansEntry = ensureSpriteLoaded('btt_sans') || ensureSpriteLoaded('classic');
    const charaEntry = ensureSpriteLoaded('ss_chara') || _charaSplitCache || (_charaSplitCache = extractCharaFromTrio(entry));

    const drawTrioTelegraph = (tx, ty, col) => {
      ctx.save();
      ctx.fillStyle = col;
      ctx.font = `bold ${Math.round(18 * scale)}px 'Galmuri11', monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('!', tx, ty - Math.round(Math.sin(time * 24) * 3));
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(tx, ty - Math.round(6 * scale), Math.round(13 * scale), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    // 1. LEFT: Ultra-HD Tall Playful Smoking Underswap Papyrus!
    const papFocus = focus === 'papyrus' || focus === 'all';
    const papScale = papFocus ? 1.07 : 1.0;
    if (usPapEntry) {
      const papH = Math.round(dstH * 1.24 * papScale);
      const papW = Math.round(papH * usPapEntry.aspect);
      const papCx = drawCx - spacing + scatterPapX;
      const papFoot = footY + (papFocus ? Math.round(7 * scale) : 0);
      const papProf = { bpm: 3.8, breathY: 2.4, swayX: 2.2, headTilt: 0.036, headSplit: 0.32, legSplit: 0.72, style: 'chill' };
      drawArticulatedImageUnit(ctx, usPapEntry.canvas, 0, usPapEntry.w, usPapEntry.h, papCx, papFoot, papW, papH, time, phase, papProf, offsets[0], animState);
      if (papFocus) drawTrioTelegraph(papCx, papFoot - papH - Math.round(8 * scale), '#fb923c');

      // Animated drifting pixel smoke wisps rising from Underswap Papyrus's lit cigarette tip!
      const cigTipX = papCx - Math.round(papW * 0.22);
      const cigTipY = papFoot - Math.round(papH * 0.77);
      ctx.save();
      for (let p = 0; p < 5; p++) {
        const prog = ((time * 0.7) + p * 0.2) % 1;
        const sx = Math.round(cigTipX + Math.sin(time * 3.0 + p * 2.1) * 5 * scale - prog * 9 * scale);
        const sy = Math.round(cigTipY - prog * 36 * scale);
        const sz = Math.max(3, Math.round((3 + prog * 5) * scale));
        ctx.globalAlpha = (1 - prog) * 0.68;
        ctx.fillStyle = p % 2 === 0 ? '#f4f4f5' : '#a1a1aa';
        ctx.fillRect(sx, sy, sz, sz);
      }
      ctx.restore();
    }

    // 2. CENTER: Ultra-HD Playful Classic Sans (Blue Hoodie & Pink Slippers!)
    const sansFocus = focus === 'sans' || focus === 'all';
    if (sansEntry) {
      const sansScale = sansFocus ? 1.08 : 1.0;
      const sansH = Math.round(dstH * 0.96 * sansScale);
      const sansW = Math.round(sansH * sansEntry.aspect);
      const sansFoot = footY + scatterSansY + (sansFocus ? Math.round(8 * scale) : 0);
      drawArticulatedImageUnit(ctx, sansEntry.canvas, 0, sansEntry.w, sansEntry.h, drawCx, sansFoot, sansW, sansH, time, phase, MOTION_PROFILES.classic, offsets[1], animState);
      if (sansFocus) drawTrioTelegraph(drawCx, sansFoot - sansH - Math.round(8 * scale), '#38bdf8');
    }

    // 3. RIGHT: Ultra-HD Playful Storyshift Chara (Smug =) Grin & Crimson Knife!)
    const charaFocus = focus === 'chara' || focus === 'all';
    const charaScale = charaFocus ? 1.08 : 1.0;
    const charaH = Math.round(dstH * 1.02 * charaScale);
    const charaW = Math.round(charaH * charaEntry.aspect);
    const charaCx = drawCx + spacing + scatterCharaX;
    const charaFoot = footY + (charaFocus ? Math.round(8 * scale) : 0);
    drawArticulatedImageUnit(ctx, charaEntry.canvas, 0, charaEntry.w, charaEntry.h, charaCx, charaFoot, charaW, charaH, time, phase, MOTION_PROFILES.dusttrust, offsets[2], animState);
    if (charaFocus) drawTrioTelegraph(charaCx, charaFoot - charaH - Math.round(8 * scale), '#ef4444');
  } else {
    // Error / Fatal Error chromatic glitch echo behind main sprite!
    if (glitchBurst) {
      ctx.save();
      ctx.globalAlpha = 0.36;
      drawArticulatedImageUnit(ctx, entry.canvas, 0, entry.w, entry.h, drawCx - gx * 1.4, footY, dstW, dstH, time, phase, prof, 0, animState);
      ctx.restore();
    }

    drawArticulatedImageUnit(ctx, entry.canvas, 0, entry.w, entry.h, drawCx + gx, footY, dstW, dstH, time, phase, prof, 0, animState);

    // Error / Fatal Error / Error404 / Hacker Video Horizontal Glitch Scanline Strips!
    if (isGlitchBoss && Math.sin(time * 19) > 0.35) {
      const stripCount = phase >= 2 ? 4 : 2;
      for (let s = 0; s < stripCount; s++) {
        const sy = Math.floor(((Math.sin(time * 17 + s * 2.3) + 1) * 0.45) * entry.h);
        const sh = Math.max(4, Math.floor(entry.h * 0.04));
        const shift = Math.round(Math.sin(time * 43 + s * 5) * 14 * scale);
        ctx.drawImage(
          entry.canvas,
          0, sy, entry.w, sh,
          Math.round(drawCx - dstW / 2 + shift),
          Math.round(footY - dstH + (sy / entry.h) * dstH),
          dstW,
          Math.max(3, Math.round((sh / entry.h) * dstH))
        );
      }
    }

    // Per-Boss Live Video Particle & Motion Overlay (Disbelief P1~P4, Last Breath P2~P3, AGEM Dual Lightning, Satsujinki Sparks, Transcend Prisms, etc.!)
    ctx.save();
    if (bossId === 'disbelief') {
      const eyeX = drawCx + Math.round(10 * scale);
      const eyeY = Math.round(footY - dstH * 0.80);
      const leftEyeX = drawCx - Math.round(10 * scale);
      const swingAmt = Math.min(1, (animState?.staffSwing || 0) / 0.32);
      const attackKick = Math.min(1, Math.max(swingAmt, (animState?.attackPulse || 0) / 0.22, (animState?.slamTimer || 0) / 0.35));

      if (phase === 0) {
        // P1 (FlamesAtGames Disbelief): Soft pulsing aura around his SINGLE glowing orange eye (tears stay completely STATIC!).
        const p1EyeX = leftEyeX - Math.round(1 * scale);
        const p1EyeY = Math.round(footY - dstH * 0.855);
        const pulseA = 0.34 + Math.sin(time * 5.2) * 0.14;
        const glowR = Math.round(11 * scale);
        const gr = ctx.createRadialGradient(p1EyeX, p1EyeY, 1, p1EyeX, p1EyeY, glowR);
        gr.addColorStop(0, `rgba(251, 146, 60, ${pulseA})`);
        gr.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = gr;
        ctx.fillRect(p1EyeX - glowR, p1EyeY - glowR, glowR * 2, glowR * 2);
        if (swingAmt > 0.08) {
          ctx.save();
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.65 * swingAmt})`;
          ctx.lineWidth = Math.max(3, Math.round(4 * scale));
          ctx.beginPath();
          ctx.arc(drawCx, cy, Math.round(68 * scale), -Math.PI * 0.82, -Math.PI * 0.18);
          ctx.stroke();
          ctx.restore();
        }
      } else if (phase === 1) {
        // P2 (Megalo Strike Back — Awakened Stage Appearance): Blazing Orange Flame-Comet Eye Trail + Crackling Dual Snapped Bone Energy + Rising Embers!
        const cometX = leftEyeX - Math.round(2 * scale);
        const cometY = eyeY - Math.round(2 * scale);
        // Roaring pixel orange eye-flame comet tail
        for (let k = 0; k < 7; k++) {
          const prog = k / 7;
          const fx = Math.round(cometX - prog * 28 * scale + Math.sin(time * 22 + k * 1.4) * 3.5 * scale);
          const fy = Math.round(cometY - prog * 18 * scale + Math.cos(time * 18 + k) * 2 * scale);
          const sz = Math.max(2, Math.round((8 - prog * 6) * scale));
          ctx.fillStyle = k < 2 ? '#ffffff' : k < 4 ? '#fde047' : '#f97316';
          ctx.fillRect(fx - Math.round(sz / 2), fy - Math.round(sz / 2), sz, sz);
        }
        // Bright 4-point orange eye flare cross
        const flareLen = Math.round((14 + Math.sin(time * 18) * 4) * scale);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(cometX - flareLen, cometY - 1, flareLen * 2, 3);
        ctx.fillRect(cometX - 1, cometY - flareLen, 3, flareLen * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cometX - 2, cometY - 2, 5, 5);

        // Glowing dual jagged snapped bone halves crackling with orange energy at his sides!
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(drawCx + side * Math.round(48 * scale), Math.round(cy + 12 * scale));
          ctx.rotate(side * (0.48 + Math.sin(time * 9 + side) * 0.1));
          ctx.fillStyle = '#000000';
          ctx.fillRect(-6, -24 * scale, 12, 48 * scale);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-4, -22 * scale, 8, 44 * scale);
          ctx.fillStyle = '#f97316';
          ctx.fillRect(-2, -18 * scale, 4, 36 * scale);
          ctx.restore();
        }

        // Rising golden-orange embers
        for (let f = 0; f < 6; f++) {
          const fp = (time * 4.2 + f * 0.17) % 1;
          ctx.fillStyle = f % 2 === 0 ? 'rgba(249, 115, 22, 0.9)' : 'rgba(254, 240, 138, 0.85)';
          const fw = Math.max(2, Math.round((4.5 - fp * 3.0) * scale));
          ctx.fillRect(
            Math.round(cometX + Math.sin(time * 14 + f * 1.9) * 8 * scale - fp * 14 * scale),
            Math.round(cometY - 10 * scale - fp * 34 * scale),
            fw,
            fw
          );
        }
        if (attackKick > 0.12) {
          ctx.save();
          ctx.strokeStyle = `rgba(251, 146, 60, ${0.78 * attackKick})`;
          ctx.lineWidth = Math.max(3, Math.round(5 * scale));
          ctx.beginPath();
          ctx.arc(drawCx, cy, Math.round(78 * scale), -Math.PI * 0.9, -Math.PI * 0.1);
          ctx.stroke();
          ctx.restore();
        }
      } else if (phase === 2) {
        // P3 (Backbone): Dual-Spirit Resonance Eye Flare (Orange + Sans Cyan / Undyne Emerald)!
        const activePh = animState?.phantomActive || null;
        const flareCol = activePh === 'sans' ? '#38bdf8' : activePh === 'undyne' ? '#22c55e' : '#fb923c';
        const arm = Math.round((14 + Math.sin(time * 14) * 4) * scale);
        ctx.fillStyle = flareCol;
        ctx.fillRect(eyeX - arm, eyeY - 1, arm * 2, 3);
        ctx.fillRect(eyeX - 1, eyeY - arm, 3, arm * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(eyeX - 2, eyeY - 2, 4, 4);
      } else if (phase >= 3) {
        // P4 (Final Chance): Quiet weary dark socket + gentle exhale mist (static tears stay untouched on sprite!)
        ctx.fillStyle = '#09090b';
        ctx.fillRect(eyeX - 5, eyeY - 4, 10, 8);
        // Subtle weary exhale mist puff
        const bp = (time * 0.55) % 1;
        if (bp < 0.65) {
          ctx.fillStyle = `rgba(226, 232, 240, ${(0.65 - bp) * 0.48})`;
          const mr = Math.round((4 + bp * 10) * scale);
          ctx.fillRect(
            Math.round(drawCx + (8 + bp * 18) * scale),
            Math.round(eyeY + (16 - bp * 8) * scale),
            mr,
            Math.max(2, Math.round(mr * 0.6))
          );
        }
      }
    } else if (bossId === 'last_breath') {
      if (phase === 1) {
        // P2: Emphasized Crimson Diagonal Chest Slash + Mouth Blood Mark + White Bone Held in Hand!
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = Math.max(3, Math.round(4 * scale));
        ctx.beginPath();
        ctx.moveTo(drawCx - Math.round(18 * scale), Math.round(cy - 10 * scale));
        ctx.lineTo(drawCx + Math.round(20 * scale), Math.round(cy + 24 * scale));
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(drawCx + Math.round(10 * scale), Math.round(footY - dstH * 0.69), Math.round(4 * scale), Math.round(7 * scale));
        // Bone gripped in right hand ready to BLOCK!
        ctx.save();
        ctx.translate(drawCx + Math.round(44 * scale), Math.round(cy + 16 * scale));
        ctx.rotate(-0.35);
        ctx.fillStyle = '#000000';
        ctx.fillRect(-5, -26 * scale, 10, 52 * scale);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-3, -24 * scale, 6, 48 * scale);
        ctx.restore();
      } else if (phase >= 2) {
        // P3: Two Prominent Jagged Skull Cracks across Both Eyes + Rapid B&W Flashing Pupils!
        const headY = Math.round(footY - dstH * 0.80);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(2, Math.round(2.5 * scale));
        ctx.beginPath();
        // Left eye crack
        ctx.moveTo(drawCx - Math.round(12 * scale), headY - Math.round(16 * scale));
        ctx.lineTo(drawCx - Math.round(9 * scale), headY + Math.round(10 * scale));
        // Right eye crack
        ctx.moveTo(drawCx + Math.round(14 * scale), headY - Math.round(14 * scale));
        ctx.lineTo(drawCx + Math.round(10 * scale), headY + Math.round(12 * scale));
        ctx.stroke();
        // Rapid B&W flashing pupils!
        const flashWhite = Math.sin(time * 45) > 0;
        ctx.fillStyle = flashWhite ? '#ffffff' : '#38bdf8';
        ctx.fillRect(drawCx - Math.round(13 * scale), headY - 2, Math.round(5 * scale), Math.round(5 * scale));
        ctx.fillStyle = flashWhite ? '#000000' : '#ffffff';
        ctx.fillRect(drawCx + Math.round(9 * scale), headY - 2, Math.round(5 * scale), Math.round(5 * scale));
      }
    } else if (bossId === 'ink') {
      // BH! Ink!Sans: Dynamic Shifting Pupils (Yellow Star ★ / Cyan Circle ● / Red Target ◎ -> P3 Emotionless White) + Swinging Giant Broomie Brush!
      const headY = Math.round(footY - dstH * 0.78);
      const lx = drawCx - Math.round(10 * scale);
      const rx = drawCx + Math.round(10 * scale);
      const eyeMode = phase >= 2 ? 3 : ((animState?.turnCount || 0) + Math.floor(time * 0.4)) % 3;
      if (eyeMode === 3) {
        // P3 Shanghaivania: Emotionless piercing white dot pupils + shattered rainbow glass shards!
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(lx - 2, headY - 2, 4, 4);
        ctx.fillRect(rx - 2, headY - 2, 4, 4);
        const cols = ['#ef4444', '#fb923c', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
        for (let k = 0; k < 6; k++) {
          const a = time * 2.4 + (k * Math.PI) / 3;
          ctx.fillStyle = cols[k];
          ctx.fillRect(Math.round(drawCx + Math.cos(a) * 58 * scale), Math.round(cy + Math.sin(a) * 34 * scale), 4, 4);
        }
      } else {
        // Left eye: Cyan Circle (●), Right eye cycles Yellow Star (★) / Red Target (◎) / Blue Diamond!
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(lx - 3, headY - 3, 6, 6);
        if (eyeMode === 0) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(rx - 6, headY - 1, 12, 2);
          ctx.fillRect(rx - 1, headY - 6, 2, 12);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(rx - 2, headY - 2, 4, 4);
        } else if (eyeMode === 1) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rx, headY, 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(rx - 1, headY - 1, 2, 2);
        } else {
          ctx.fillStyle = '#a855f7';
          ctx.fillRect(rx - 4, headY - 4, 8, 8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(rx - 2, headY - 2, 4, 4);
        }
      }
      // Giant Broomie Brush Swing synced to animState.staffSwing!
      const sw = Math.min(1, (animState?.staffSwing || 0) / 0.34);
      if (sw > 0.04) {
        ctx.save();
        ctx.translate(drawCx + Math.round((44 - sw * 34) * scale), Math.round(cy + (4 - sw * 14) * scale));
        ctx.rotate(-0.55 - sw * 1.35);
        // Rainbow ink trail arc
        ctx.strokeStyle = `rgba(234, 179, 8, ${0.65 * sw})`;
        ctx.lineWidth = Math.max(5, Math.round(8 * scale));
        ctx.beginPath();
        ctx.arc(0, 0, Math.round(48 * scale), -Math.PI * 0.85, -Math.PI * 0.1);
        ctx.stroke();
        // Broomie wooden handle + black-ink-dipped tip
        const hL = Math.round(48 * scale);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-3, -hL + 14, 6, hL * 2 - 14);
        ctx.fillStyle = '#d4d4d8';
        ctx.fillRect(-5, -hL + 8, 10, 8);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(-7, -hL - 6, 14, 16);
        ctx.fillStyle = phase >= 2 ? '#facc15' : '#38bdf8';
        ctx.fillRect(-5, -hL - 4, 10, 6);
        ctx.restore();
      }
    } else if (bossId === 'agem') {
      // Crackling Dual Gold (Justice) & Cyan (Patience) Lightning Arcs around AGEM!
      for (let k = 0; k < 4; k++) {
        const isGold = k % 2 === 0;
        const ang = time * (isGold ? 3.4 : -3.8) + k * 1.6;
        const x1 = drawCx + Math.cos(ang) * 32 * scale;
        const y1 = cy - 12 * scale + Math.sin(ang) * 34 * scale;
        const x2 = x1 + Math.cos(ang + 0.5) * 26 * scale;
        const y2 = y1 + Math.sin(ang - 0.6) * 26 * scale;
        ctx.strokeStyle = isGold ? '#facc15' : '#38bdf8';
        ctx.lineWidth = Math.max(1.5, 2 * scale);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo((x1 + x2) / 2 + Math.sin(time * 28 + k) * 7 * scale, (y1 + y2) / 2 + Math.cos(time * 24 + k) * 7 * scale);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    } else if (bossId === 'satsujinki') {
      // Rising Crimson Blood & Violet Hate Sparks around 4-Armed Satsujinki!
      for (let p = 0; p < 6; p++) {
        const prog = (time * 1.15 + p * 0.17) % 1;
        const px = drawCx + Math.sin(time * 4.5 + p * 2.1) * 52 * scale;
        const py = footY - prog * dstH * 1.05;
        ctx.globalAlpha = (1 - prog) * 0.85;
        ctx.fillStyle = p % 3 === 0 ? '#a855f7' : p % 3 === 1 ? '#ef4444' : '#38bdf8';
        const sz = Math.max(2, Math.round(4 * scale));
        ctx.fillRect(Math.round(px), Math.round(py), sz, sz);
      }
    } else if (bossId === 'error404') {
      // Alphatale Official Error!404 Details: Bold Vertical Dark-Blue Glitch Tear Streaks from Both Eye Sockets + Piercing Neon-Blue Eyes + Lavender Collar Aura + Electric Blue Strings!
      const headY = Math.round(footY - dstH * 0.78);
      const lx = drawCx - Math.round(10 * scale);
      const rx = drawCx + Math.round(10 * scale);
      // Bold vertical black/blue rectangular glitch streaks streaming down from BOTH eye sockets
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(lx - Math.round(3 * scale), headY + Math.round(2 * scale), Math.round(5 * scale), Math.round(18 * scale));
      ctx.fillRect(rx - Math.round(2 * scale), headY + Math.round(2 * scale), Math.round(5 * scale), Math.round(18 * scale));
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(lx - Math.round(2 * scale), headY + Math.round(4 * scale), Math.round(3 * scale), Math.round(14 * scale));
      ctx.fillRect(rx - Math.round(1 * scale), headY + Math.round(4 * scale), Math.round(3 * scale), Math.round(14 * scale));
      // Piercing glowing neon-blue pinprick eyes
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(lx - Math.round(3 * scale), headY - Math.round(2 * scale), Math.round(6 * scale), Math.round(5 * scale));
      ctx.fillRect(rx - Math.round(3 * scale), headY - Math.round(2 * scale), Math.round(6 * scale), Math.round(5 * scale));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx - 1, headY - 1, 2, 2);
      ctx.fillRect(rx - 1, headY - 1, 2, 2);
      // Floating electric-blue mastery wires from hands
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.72)';
      ctx.lineWidth = Math.max(1.5, 2 * scale);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(drawCx + side * Math.round(36 * scale), Math.round(cy + 8 * scale));
        ctx.lineTo(drawCx + side * Math.round(64 * scale), Math.round(cy - 18 * scale + Math.sin(time * 5 + side) * 10 * scale));
        ctx.stroke();
      }
    } else if (bossId === 'geno') {
      // Aftertale Geno!Sans: Iconic Tattered Bright Red Scarf + Diagonal Chest Slash Wound + Flickering White/Black Glitch Patch Covering Right Eye!
      const headY = Math.round(footY - dstH * 0.78);
      const neckY = Math.round(footY - dstH * 0.62);
      const lx = drawCx - Math.round(10 * scale);
      const rx = drawCx + Math.round(10 * scale);
      // White/Black Static Glitch Bar Patch completely covering Geno's right eye
      const jx = Math.round(Math.sin(time * 28) * 2 * scale);
      ctx.fillStyle = '#000000';
      ctx.fillRect(rx - Math.round(10 * scale) + jx, headY - Math.round(9 * scale), Math.round(20 * scale), Math.round(18 * scale));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - Math.round(8 * scale) + jx, headY - Math.round(7 * scale), Math.round(16 * scale), Math.round(5 * scale));
      ctx.fillRect(rx - Math.round(10 * scale) - jx, headY - Math.round(1 * scale), Math.round(18 * scale), Math.round(4 * scale));
      ctx.fillRect(rx - Math.round(6 * scale) + jx, headY + Math.round(4 * scale), Math.round(13 * scale), Math.round(4 * scale));
      // Glowing white-cyan left pupil
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(lx - Math.round(2 * scale), headY - Math.round(2 * scale), Math.round(4 * scale), Math.round(4 * scale));
      // Tattered Crimson Papyrus Scarf around Geno's neck
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(drawCx - Math.round(22 * scale), neckY - Math.round(5 * scale), Math.round(44 * scale), Math.round(11 * scale));
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(drawCx + Math.round(12 * scale), neckY + Math.round(2 * scale), Math.round(16 * scale), Math.round(14 * scale));
      // Vivid Diagonal Crimson Slash Wound across Chest
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = Math.max(3, Math.round(4 * scale));
      ctx.beginPath();
      ctx.moveTo(drawCx - Math.round(16 * scale), Math.round(cy - 8 * scale));
      ctx.lineTo(drawCx + Math.round(18 * scale), Math.round(cy + 24 * scale));
      ctx.stroke();
    } else if (bossId === 'dustbelief') {
      // Dustbelief Papyrus: Blazing Crimson-Orange Right Eye Embers + Drifting White Dust Specks!
      const eyeX = drawCx - Math.round(10 * scale);
      const eyeY = Math.round(footY - dstH * 0.78);
      for (let f = 0; f < 5; f++) {
        const fp = (time * 4.0 + f * 0.2) % 1;
        ctx.fillStyle = f % 2 === 0 ? 'rgba(239, 68, 68, 0.88)' : 'rgba(251, 146, 60, 0.82)';
        const fw = Math.max(2, Math.round((4.5 - fp * 2.8) * scale));
        ctx.fillRect(
          Math.round(eyeX - fp * 14 * scale + Math.sin(time * 16 + f * 2) * 4 * scale),
          Math.round(eyeY - 8 * scale - fp * 26 * scale),
          fw,
          fw
        );
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (let d0 = 0; d0 < 6; d0++) {
        const dp = (time * 0.6 + d0 * 0.17) % 1;
        ctx.fillRect(
          Math.round(drawCx + Math.sin(time * 2.1 + d0 * 1.7) * 52 * scale),
          Math.round(footY - dp * dstH),
          2,
          2
        );
      }
    } else if (bossId === 'king_multiverse') {
      // King Multiverse!Sans: Floating Golden Sovereign Crown above Skull + Piercing Golden Eyes!
      const crownY = Math.round(footY - dstH - 4 * scale + Math.sin(time * 3.5) * 4 * scale);
      const cw = Math.round(36 * scale);
      const ch = Math.round(18 * scale);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.moveTo(drawCx - cw / 2 - 2, crownY + 2);
      ctx.lineTo(drawCx - cw / 2 - 4, crownY - ch);
      ctx.lineTo(drawCx - cw * 0.18, crownY - ch * 0.45);
      ctx.lineTo(drawCx, crownY - ch - 4);
      ctx.lineTo(drawCx + cw * 0.18, crownY - ch * 0.45);
      ctx.lineTo(drawCx + cw / 2 + 4, crownY - ch);
      ctx.lineTo(drawCx + cw / 2 + 2, crownY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(drawCx - cw / 2, crownY);
      ctx.lineTo(drawCx - cw / 2 - 2, crownY - ch + 2);
      ctx.lineTo(drawCx - cw * 0.18, crownY - ch * 0.38);
      ctx.lineTo(drawCx, crownY - ch - 2);
      ctx.lineTo(drawCx + cw * 0.18, crownY - ch * 0.38);
      ctx.lineTo(drawCx + cw / 2 + 2, crownY - ch + 2);
      ctx.lineTo(drawCx + cw / 2, crownY);
      ctx.closePath();
      ctx.fill();
      // Glowing golden royal eyes
      const headY = Math.round(footY - dstH * 0.78);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(drawCx - Math.round(12 * scale), headY - 2, Math.round(5 * scale), Math.round(4 * scale));
      ctx.fillRect(drawCx + Math.round(7 * scale), headY - 2, Math.round(5 * scale), Math.round(4 * scale));
    } else if (bossId === 'transcend' || bossId === 'asriel' || bossId === 'omni' || bossId === 'seraphim') {
      // Floating Divine Diamond / Rainbow Star Shards orbiting Transcend, Omni, Asriel!
      const rainbow = ['#ef4444', '#f97316', '#fde047', '#4ade80', '#38bdf8', '#c084fc'];
      for (let p = 0; p < 6; p++) {
        const a = time * 1.7 + (p * Math.PI * 2) / 6;
        const px = Math.round(drawCx + Math.cos(a) * 62 * scale);
        const py = Math.round(cy - 6 * scale + Math.sin(a * 1.5) * 28 * scale);
        ctx.fillStyle = bossId === 'asriel' ? rainbow[p] : bossId === 'omni' ? '#fde047' : p % 2 === 0 ? '#fde047' : '#bae6fd';
        ctx.globalAlpha = 0.82;
        const sz = Math.max(2, Math.round(4 * scale));
        ctx.fillRect(px - sz, py, sz * 2, 2);
        ctx.fillRect(px, py - sz, 2, sz * 2);
      }
    } else if (
      bossId === 'dream' ||
      bossId === 'epic' ||
      bossId === 'reaper' ||
      bossId === 'dust' ||
      bossId === 'fell' ||
      bossId === 'hacker' ||
      bossId === 'killer' ||
      bossId === 'cross' ||
      bossId === 'horror' ||
      bossId === 'insanity' ||
      bossId === 'sudden_changes' ||
      bossId === 'green_sans' ||
      bossId === 'alpha' ||
      bossId === 'hardmode' ||
      bossId === 'delta_sans' ||
      bossId === 'jevil' ||
      bossId === 'spamton_neo' ||
      bossId === 'roaring_knight' ||
      bossId === 'undyne_undying' ||
      bossId === 'asgore' ||
      bossId === 'mettaton_ex'
    ) {
      const colMap = {
        dream: '#fde047',
        epic: '#c084fc',
        reaper: '#7dd3fc',
        dust: '#d4d4d8',
        fell: '#ef4444',
        hacker: '#4ade80',
        killer: '#dc2626',
        cross: '#ef4444',
        horror: '#b91c1c',
        insanity: '#dc2626',
        sudden_changes: '#38bdf8',
        green_sans: '#22c55e',
        alpha: '#38bdf8',
        hardmode: '#facc15',
        delta_sans: '#fb923c',
        jevil: '#c084fc',
        spamton_neo: '#f472b6',
        roaring_knight: '#ef4444',
        undyne_undying: '#22d3ee',
        asgore: '#f97316',
        mettaton_ex: '#ec4899',
      };
      const col = colMap[bossId];
      for (let p = 0; p < 4; p++) {
        const prog = (time * 0.95 + p * 0.25) % 1;
        const dirY = bossId === 'killer' || bossId === 'horror' || bossId === 'insanity' ? 1 : -1;
        const px = Math.round(drawCx + Math.sin(time * 3.2 + p * 1.9) * 44 * scale);
        const py = Math.round((dirY < 0 ? footY - 12 * scale : footY - dstH * 0.72) + dirY * prog * dstH * 0.65);
        ctx.globalAlpha = (1 - prog) * 0.75;
        ctx.fillStyle = col;
        const sz = Math.max(2, Math.round(3.5 * scale));
        ctx.fillRect(px, py, sz, sz);
      }
    }
    ctx.restore();
  }

  // 4-Way Gravity Slam Telekinesis Hand & Directional Shockwave Aura (Authentic Sans Slam Motion!)
  if (animState?.slamTimer > 0 && animState.slamDir) {
    const sp = Math.min(1, animState.slamTimer / 0.36);
    const dir = animState.slamDir;
    const handX =
      drawCx +
      (dir === 'left' ? -Math.round(74 * scale) : dir === 'right' ? Math.round(74 * scale) : Math.round(52 * scale));
    const handY =
      cy +
      (dir === 'up' ? -Math.round(58 * scale) : dir === 'down' ? Math.round(42 * scale) : -Math.round(6 * scale));
    ctx.save();
    ctx.globalAlpha = sp;
    // Glowing cyan/gold telekinesis burst lines showing exact slam thrust direction!
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    const vx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    const vy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
    for (let k = -1; k <= 1; k++) {
      const ox = vy !== 0 ? k * 14 : 0;
      const oy = vx !== 0 ? k * 14 : 0;
      ctx.beginPath();
      ctx.moveTo(handX + ox - vx * 28, handY + oy - vy * 28);
      ctx.lineTo(handX + ox + vx * 24, handY + oy + vy * 24);
      ctx.stroke();
    }
    // Crisp white pixel skeleton hand with cyan aura rim
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(handX - 11, handY - 11, 22, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(handX - 8, handY - 8, 16, 16);
    ctx.fillStyle = '#000000';
    ctx.fillRect(handX - 3, handY - 3, 6, 6);
    ctx.restore();
  }

  // Fatigue Sweat Drops in Phase 2/3 or when Dodges Exhausted (Authentic Undertale Sans tired detail!)
  if ((phase >= 1 || animState?.dodgesLeft === 0) && bossId !== 'nightmare' && bossId !== 'error') {
    const dropPhase = (time * 1.4) % 1;
    if (dropPhase < 0.7) {
      const sx = drawCx - Math.round(dstW * 0.22);
      const sy = Math.round(footY - dstH * 0.84 + dropPhase * 18);
      ctx.fillStyle = '#000000';
      ctx.fillRect(sx - 1, sy - 1, 6, 8);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(sx, sy, 4, 6);
    }
  }

  ctx.restore();
}

/**
 * 고디테일 16비트 드래곤 두개골 가스터 블래스터 (뿔·광대·균열·송곳니·분리 턱 개폐·입안 에너지 코어 발광!)
 * @param {number} chargeRatio 0..1 (충전 진행률 — 높을수록 입이 살짝 벌어지며 에너지 구슬이 커짐)
 */
export function drawPixelBlaster(ctx, x, y, angle, firing, beamColor = '#38bdf8', chargeRatio = 0) {
  const px = 2;
  const cols = BLASTER_HEAD_HD[0].length;
  const headRows = BLASTER_HEAD_HD.length;
  const w = cols * px;
  const h = headRows * px;

  // Dynamic articulated jaw separation (clenched -> cracked open during charge -> wide snap open on fire!)
  const openAmt = firing ? 1.0 : Math.max(0, (chargeRatio - 0.55) / 0.45) * 0.45;
  const jawDrop = Math.round(openAmt * 12);
  const sideFlare = Math.round(openAmt * 4);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle - Math.PI / 2);

  // 1. Glowing Plasma Energy Core inside the open dragon jaws!
  if (openAmt > 0.08) {
    const coreY = Math.round(h * 0.42 + jawDrop * 0.45);
    const coreW = Math.round(12 + openAmt * 18);
    const coreH = Math.round(6 + openAmt * 12);
    ctx.fillStyle = beamColor;
    ctx.fillRect(-Math.round(coreW / 2), coreY - Math.round(coreH / 2), coreW, coreH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-Math.round(coreW * 0.34), coreY - Math.round(coreH * 0.32), Math.round(coreW * 0.68), Math.round(coreH * 0.64));
  }

  const pal = {
    k: '#000000',
    w: '#ffffff',
    g: '#d4d4d8',
    d: '#71717a',
    c: beamColor,
    e: firing ? '#ffffff' : '#fef08a',
  };

  // 2. Sculpted Swept-Back Dragon Horns (Left & Right)
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(dir * Math.round(w * 0.40) - (dir < 0 ? 10 : 0), -Math.round(h * 0.42), 10, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dir * Math.round(w * 0.40) - (dir < 0 ? 8 : -2), -Math.round(h * 0.38), 6, 10);
    ctx.fillStyle = '#a1a1aa';
    ctx.fillRect(dir * Math.round(w * 0.40) - (dir < 0 ? 6 : -2), -Math.round(h * 0.34), 4, 6);
  }

  // 3. Lower Articulated Mandible / Jaw (snaps open & widens on fire!)
  const jawTopY = Math.round(h * 0.32 + jawDrop);
  for (let r = 0; r < BLASTER_JAW_HD.length; r++) {
    const row = BLASTER_JAW_HD[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      const sx = c < cols / 2 ? -sideFlare : sideFlare;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(Math.round(-w / 2 + c * px + sx * 0.4), jawTopY + r * px, px, px);
    }
  }

  // 4. Upper High-Detail Dragon Skull Cranium & Serrated Fangs
  const topY = -Math.round(h * 0.56);
  for (let r = 0; r < headRows; r++) {
    const row = BLASTER_HEAD_HD[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(Math.round(-w / 2 + c * px), topY + r * px, px, px);
    }
  }

  // 5. Blinding Eye-Socket Cross Flare when Firing!
  if (firing) {
    for (const ex of [-9, 9]) {
      const ey = topY + 20;
      ctx.fillStyle = beamColor;
      ctx.fillRect(ex - 6, ey - 1, 12, 3);
      ctx.fillRect(ex - 1, ey - 6, 3, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex - 2, ey - 2, 4, 4);
    }
  }

  ctx.restore();
}

/**
 * 100% 8비트 픽셀아트 영혼 하트 (빨간 영혼 / 파란 중력 영혼)
 */
export function drawPixelHeart(ctx, x, y, color = '#ff0000', px = 2) {
  const w = SOUL_HEART_PIXELS[0].length * px;
  const h = SOUL_HEART_PIXELS.length * px;
  const ox = Math.round(x - w / 2);
  const oy = Math.round(y - h / 2);
  for (let r = 0; r < SOUL_HEART_PIXELS.length; r++) {
    const row = SOUL_HEART_PIXELS[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = ch === 'k' ? '#000000' : color;
      ctx.fillRect(ox + c * px, oy + r * px, px, px);
    }
  }
}
