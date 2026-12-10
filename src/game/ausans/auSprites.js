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
};

// 캐릭터별 원작 영상 기반 모션 프로파일 (호흡 속도, 스웨이 폭, 머리 틸트, 글리치/바운스 특성)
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
  dream: { bpm: 5.2, breathY: 3.8, swayX: 3.4, headTilt: 0.05, headSplit: 0.40, legSplit: 0.74, style: 'noble' },
  hacker: { bpm: 5.5, breathY: 3.4, swayX: 2.8, headTilt: 0.06, headSplit: 0.40, legSplit: 0.74, style: 'hacker' },
  cross: { bpm: 5.4, breathY: 3.8, swayX: 3.0, headTilt: 0.05, headSplit: 0.40, legSplit: 0.74, style: 'tense' },
  killer: { bpm: 5.8, breathY: 4.2, swayX: 2.8, headTilt: 0.065, headSplit: 0.40, legSplit: 0.74, style: 'manic' },
  dust: { bpm: 5.2, breathY: 4.0, swayX: 2.4, headTilt: 0.055, headSplit: 0.40, legSplit: 0.74, style: 'tense' },
  horror: { bpm: 3.5, breathY: 3.6, swayX: 3.2, headTilt: 0.075, headSplit: 0.40, legSplit: 0.74, style: 'manic' },
  fell: { bpm: 5.0, breathY: 3.8, swayX: 2.8, headTilt: 0.05, headSplit: 0.40, legSplit: 0.74, style: 'tense' },
  epic: { bpm: 5.8, breathY: 4.4, swayX: 3.8, headTilt: 0.06, headSplit: 0.40, legSplit: 0.74, style: 'bouncy' },
  error404: { bpm: 4.4, breathY: 3.4, swayX: 2.6, headTilt: 0.045, headSplit: 0.40, legSplit: 0.74, style: 'glitch' },
  reaper: { bpm: 3.6, breathY: 4.0, swayX: 3.4, headTilt: 0.04, headSplit: 0.40, legSplit: 0.74, style: 'hover' },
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
 * 정통 언더테일 배틀 흑백(무색) + 필수 상징 컬러만 보존하는 필터!
 * - 옷·후드·머리카락·피부·신발·뼈는 전부 선명한 흑백/고대비 무채색으로 변환하고,
 * - 오직 눈 안광·흉터·무기·잉크 물감 병·YOLO 선글라스·실 같은 필수 포인트만 원색으로 유지!
 */
function applyUndertaleMonochrome(d, cropW, cropH, bossId) {
  for (let y = 0; y < cropH; y++) {
    const ny = y / cropH;
    for (let x = 0; x < cropW; x++) {
      const i = (y * cropW + x) * 4;
      if (d[i + 3] < 20) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const nx = x / cropW;

      let keepColor = false;
      if (bossId === 'classic') {
        keepColor = ny < 0.36 && b > r + 40 && g > 130;
      } else if (bossId === 'last_breath') {
        const cyanEye = ny < 0.36 && b > r + 40 && g > 130;
        const redSlash = ny >= 0.42 && ny <= 0.68 && r > g + 55 && r > 135;
        keepColor = cyanEye || redSlash;
      } else if (bossId === 'disbelief') {
        const orangeEye = ny < 0.30 && nx >= 0.44 && nx <= 0.68 && r > b + 55 && r > 155;
        const orangeSpearTip = r > b + 75 && g > 65 && r > 175 && (nx < 0.24 || nx > 0.78);
        keepColor = orangeEye || orangeSpearTip;
      } else if (bossId === 'bad_time_trio') {
        // Center Classic Sans cyan eye flame + Right Storyshift Chara crimson red eyes & crimson knife ONLY!
        const sansEye = nx >= 0.44 && nx <= 0.64 && ny < 0.36 && b > r + 40 && g > 130;
        const charaRed = nx >= 0.66 && r > g + 50 && r > 135 && ((ny >= 0.22 && ny <= 0.42) || (ny >= 0.64 && ny <= 0.84));
        keepColor = sansEye || charaRed;
      } else if (bossId === 'ink') {
        // ONLY Ink's yellow star / cyan circle eyes + tiny rainbow paint vials on chest sash!
        const eyes = ny >= 0.16 && ny <= 0.34 && nx >= 0.38 && nx <= 0.62 && (Math.max(r, g, b) - Math.min(r, g, b) > 55);
        const vials = ny >= 0.45 && ny <= 0.63 && nx >= 0.41 && nx <= 0.61 && (Math.max(r, g, b) - Math.min(r, g, b) > 70);
        keepColor = eyes || vials;
      } else if (bossId === 'fresh') {
        // ONLY Fresh's neon YOLO shades!
        keepColor = ny >= 0.22 && ny <= 0.35 && nx >= 0.30 && nx <= 0.70 && (Math.max(r, g, b) - Math.min(r, g, b) > 55);
      } else if (bossId === 'dusttrust') {
        // ONLY violet eye flame & glowing purple twin swords!
        keepColor = (b > g + 28 && r > 80) || (ny < 0.36 && b > g + 24 && r > 90);
      } else if (bossId === 'dustdust') {
        // ONLY blazing crimson-cyan eye!
        keepColor = ny < 0.38 && nx >= 0.42 && nx <= 0.66 && (r > g + 45 || b > r + 40);
      } else if (bossId === 'error') {
        // ONLY mismatched glitch eyes & electric blue puppet strings!
        const eyes = ny < 0.38 && nx >= 0.34 && nx <= 0.66 && (Math.max(r, g, b) - Math.min(r, g, b) > 50);
        const strings = (nx < 0.26 || nx > 0.74) && b > r + 45 && b > 95;
        keepColor = eyes || strings;
      } else if (bossId === 'fatal_error') {
        // ONLY jagged crimson eye-glitch & red code strings!
        keepColor = r > g + 50 && r > 125;
      } else if (bossId === 'swap') {
        // ONLY glowing cyan star eyes!
        keepColor = ny < 0.36 && b > r + 35 && g > 110;
      } else if (bossId === 'nightmare') {
        // ONLY piercing cyan single eye!
        keepColor = ny < 0.42 && nx >= 0.46 && nx <= 0.64 && b > r + 38 && g > 130;
      }

      if (!keepColor) {
        // Crisp high-contrast Undertale Monochrome (pure white outlines/skull, jet black clothes, subtle mid-gray shading!)
        const lum = Math.round(r * 0.299 + g * 0.587 + b * 0.114);
        let mono;
        if (lum >= 188) mono = 255;
        else if (lum >= 122) mono = Math.min(242, Math.round(lum * 1.18));
        else if (lum >= 68) mono = Math.round(lum * 0.78);
        else if (lum >= 26) mono = Math.round(lum * 0.48);
        else mono = 8;
        d[i] = mono;
        d[i + 1] = mono;
        d[i + 2] = mono;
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

function ensureSpriteLoaded(bossId) {
  if (typeof window === 'undefined') return null;
  if (_spriteCache.has(bossId)) return _spriteCache.get(bossId);

  if (bossId === 'dream') {
    const swapEntry = ensureSpriteLoaded('swap');
    if (swapEntry) {
      const dreamEntry = buildDreamSpriteFromSwap(swapEntry);
      _spriteCache.set('dream', dreamEntry);
      return dreamEntry;
    }
    return null;
  }

  const classicCompositeBuilders = {
    hacker: buildHackerSpriteFromClassic,
    cross: buildCrossSpriteFromClassic,
    killer: buildKillerSpriteFromClassic,
    dust: buildDustSpriteFromClassic,
    horror: buildHorrorSpriteFromClassic,
    fell: buildFellSpriteFromClassic,
    epic: buildEpicSpriteFromClassic,
    error404: buildError404SpriteFromClassic,
    reaper: buildReaperSpriteFromClassic,
  };
  if (classicCompositeBuilders[bossId]) {
    const classicEntry = ensureSpriteLoaded('classic');
    if (classicEntry) {
      const built = classicCompositeBuilders[bossId](classicEntry);
      _spriteCache.set(bossId, built);
      return built;
    }
    return null;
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
      if (bossId === 'swap' && !_spriteCache.has('dream')) {
        _spriteCache.set('dream', buildDreamSpriteFromSwap(processed));
      }
      if (bossId === 'classic') {
        for (const [k, builder] of Object.entries(classicCompositeBuilders)) {
          if (!_spriteCache.has(k)) _spriteCache.set(k, builder(processed));
        }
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

  // Authentic Undertale / AU Fan-Game Figure-8 Breathing + Head Lag + Combat Action Lunge!
  const breath = (Math.sin(t) + 1) * 0.5; // 0..1 smooth chest rise
  const sway = Math.sin(t * 0.5) * prof.swayX;
  const hoverOff = prof.style === 'hover' ? Math.sin(t * 0.7) * 5.5 : 0;
  const headLag = Math.sin(t - 0.55);
  const headTilt = Math.sin(t * 0.5 - 0.35) * prof.headTilt + (prof.style === 'funky' ? Math.sin(t) * 0.05 : 0);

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
  const atkScaleX = 1 + atkPulse * 0.045;
  const atkScaleY = 1 - atkPulse * 0.035;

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

  // 1. ANCHORED LEGS / BOOTS (Planted solidly on the floor — slight hover only for Nightmare!)
  ctx.drawImage(
    imgCanvas,
    sx, legStartSrc, sw, sh - legStartSrc,
    Math.round(baseX + slamDx * 0.2),
    Math.round(footY - legDstH + hoverOff * 0.65),
    Math.round(dstW),
    Math.round(legDstH + 1)
  );

  // 2. BREATHING & SWAYING TORSO / ARMS / WEAPON
  const torsoOffX = sway + slamDx * 0.75;
  const torsoOffY = -breath * prof.breathY + hoverOff + slamDy * 0.7;
  ctx.save();
  ctx.translate(Math.round(dstX + torsoOffX), Math.round(torsoDstY + torsoDstH * 0.6));
  ctx.rotate(slamRot * 0.7 + (prof.style === 'bouncy' ? Math.sin(t * 0.5) * 0.035 : 0));
  ctx.scale(atkScaleX, atkScaleY * (1 + breath * 0.028));
  ctx.drawImage(
    imgCanvas,
    sx, torsoSrcY, sw, torsoSrcH,
    Math.round(-dstW / 2),
    Math.round(-torsoDstH * 0.6 + torsoOffY),
    Math.round(dstW),
    Math.round(torsoDstH + 1)
  );
  ctx.restore();

  // 3. INDEPENDENT TILTING & BOBBING HEAD (Authentic Undertale 1-frame lag + tilt!)
  const headOffX = sway * 1.2 + slamDx;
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
  const entry = ensureSpriteLoaded(bossId);
  const prof = MOTION_PROFILES[bossId] || MOTION_PROFILES.classic;

  const drawCx = Math.round(cx + dodgeOffset);
  const targetH = Math.round((bossId === 'bad_time_trio' ? 148 : 162) * scale);
  const footY = Math.round(cy + targetH * 0.48);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Last Breath Phase 2/3: Monochrome Spectral W.D. Gaster & Waving Hole-Palm Hands rising behind him!
  if (bossId === 'last_breath' && phase >= 1) {
    const gAlpha = phase >= 2 ? 0.82 : 0.45;
    const gBob = Math.round(Math.sin(time * 3.5) * 6);
    ctx.save();
    ctx.globalAlpha = gAlpha;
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

  // Error / Fatal_Error Video Glitch Scanline Offset!
  const isGlitchBoss = bossId === 'error' || bossId === 'fatal_error';
  const glitchBurst = isGlitchBoss && Math.sin(time * (phase >= 2 ? 24 : 15)) > (phase >= 2 ? 0.55 : 0.72);
  const gx = glitchBurst ? Math.round((Math.random() - 0.5) * 14) : 0;

  if (bossId === 'bad_time_trio') {
    // Authentic Monochrome Bad Time Trio with ZERO crop slivers:
    // LEFT = Standalone B&W Underswap Papyrus | CENTER = Standalone classic.jpg | RIGHT = Auto-isolated Storyshift Chara!
    const spacing = Math.round(92 * scale);
    const offsets = [0, 2.1, 4.2];
    const classicEntry = ensureSpriteLoaded('classic');
    const disbeliefEntry = ensureSpriteLoaded('disbelief');
    const usPap = _usPapyrusCache || (classicEntry && disbeliefEntry
      ? (_usPapyrusCache = buildUnderswapPapyrusCanvas(classicEntry, disbeliefEntry))
      : buildUnderswapPapyrusCanvas(classicEntry, disbeliefEntry));
    const charaEntry = _charaSplitCache || (_charaSplitCache = extractCharaFromTrio(entry));

    // 1. LEFT: Underswap Papyrus (visibly taller than Sans + smoking lit cigarette with animated pixel smoke!)
    const papH = Math.round(dstH * 1.25);
    const papW = Math.round(papH * usPap.aspect);
    const papProf = { bpm: 3.6, breathY: 2.0, swayX: 1.8, headTilt: 0.028, headSplit: 0.34, legSplit: 0.72, style: 'chill' };
    drawArticulatedImageUnit(ctx, usPap.canvas, 0, usPap.w, usPap.h, drawCx - spacing, footY, papW, papH, time, phase, papProf, offsets[0], animState);

    // Animated drifting 8-bit pixel smoke wisps rising from Papyrus's cigarette tip!
    const cigTipX = drawCx - spacing + Math.round(papW * 0.22);
    const cigTipY = footY - Math.round(papH * 0.72);
    ctx.save();
    for (let p = 0; p < 4; p++) {
      const prog = ((time * 0.65) + p * 0.25) % 1;
      const sx = Math.round(cigTipX + Math.sin(time * 2.8 + p * 2.1) * 5 * scale + prog * 11 * scale);
      const sy = Math.round(cigTipY - prog * 34 * scale);
      const sz = Math.max(3, Math.round((3 + prog * 5) * scale));
      ctx.globalAlpha = (1 - prog) * 0.62;
      ctx.fillStyle = p % 2 === 0 ? '#e4e4e7' : '#a1a1aa';
      ctx.fillRect(sx, sy, sz, sz);
    }
    ctx.restore();

    // 2. CENTER: Standalone Classic Sans (ZERO neighbor sliver!)
    if (classicEntry) {
      const sansH = dstH;
      const sansW = Math.round(sansH * classicEntry.aspect);
      drawArticulatedImageUnit(ctx, classicEntry.canvas, 0, classicEntry.w, classicEntry.h, drawCx, footY, sansW, sansH, time, phase, MOTION_PROFILES.classic, offsets[1], animState);
    }

    // 3. RIGHT: Auto-isolated Storyshift Chara (ZERO neighbor sliver!)
    const charaH = dstH;
    const charaW = Math.round(charaH * charaEntry.aspect);
    drawArticulatedImageUnit(ctx, charaEntry.canvas, 0, charaEntry.w, charaEntry.h, drawCx + spacing, footY, charaW, charaH, time, phase, MOTION_PROFILES.dusttrust, offsets[2], animState);
  } else {
    // Error / Fatal Error chromatic glitch echo behind main sprite!
    if (glitchBurst) {
      ctx.save();
      ctx.globalAlpha = 0.36;
      drawArticulatedImageUnit(ctx, entry.canvas, 0, entry.w, entry.h, drawCx - gx * 1.4, footY, dstW, dstH, time, phase, prof, 0, animState);
      ctx.restore();
    }

    drawArticulatedImageUnit(ctx, entry.canvas, 0, entry.w, entry.h, drawCx + gx, footY, dstW, dstH, time, phase, prof, 0, animState);

    // Error / Fatal Error Video Horizontal Glitch Scanline Strips!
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
