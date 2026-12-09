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

// 100% 픽셀아트 가스터 블래스터 (입 닫힘 / 발사 시 입 열림)
const BLASTER_CLOSED = [
  '....kkkkkkkk....',
  '..kkwwwwwwwwkk..',
  '.kwwwwwwwwwwwwk.',
  '.kwwkkwwwwkkwwk.',
  '.kwwkckwwkckwwk.',
  '.kwwkkwwwwkkwwk.',
  '.kwwwwwwwwwwwwk.',
  '..kwwwwkkwwwwk..',
  '..kwwwkwwkwwwk..',
  '...kwwwwwwwwk...',
  '...kkwkwkwkk....',
  '....kkkkkkkk....',
];

const BLASTER_OPEN = [
  '....kkkkkkkk....',
  '..kkwwwwwwwwkk..',
  '.kwwwwwwwwwwwwk.',
  '.kwwkkwwwwkkwwk.',
  '.kwwkckwwkckwwk.',
  '.kwwkkwwwwkkwwk.',
  '.kwwwwwwwwwwwwk.',
  '.kwwwkcccckwwwk.',
  '.kwwkcccccckwwk.',
  '.kwwkcccccckwwk.',
  '..kkwccccccwkk..',
  '...kcccccccck...',
  '....kcccccck....',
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

/**
 * 배드 타임 트리오 좌측 멤버: 언더스왑 파피루스(Underswap Papyrus) 고해상도 16비트 픽셀 스프라이트 합성!
 * - bad_time_trio.jpg 중앙 클래식 샌즈의 16비트 주머니 후드 몸통을 주황 후드티 + 주황 스니커즈 + 길쭉한 파피루스 비율로 재채색하고,
 * - disbelief.jpg의 정통 파피루스 해골 & 주황 불꽃 안광만 깔끔하게 추출해 결합!
 */
function buildUnderswapPapyrusCanvas(disbeliefEntry, trioEntry) {
  const w = 136;
  const h = 210;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  // 1. Extract Classic Sans's crisp 16-bit hoodie body from trioEntry (36.5%..65.5%, y: 42%..100%) and recolor blue -> Underswap Papyrus Orange!
  if (trioEntry) {
    const sx = Math.round(trioEntry.w * 0.368);
    const sw = Math.round(trioEntry.w * 0.285);
    const sy = Math.round(trioEntry.h * 0.42);
    const sh = trioEntry.h - sy;

    const bodyCv = document.createElement('canvas');
    bodyCv.width = sw;
    bodyCv.height = sh;
    const bctx = bodyCv.getContext('2d', { willReadFrequently: true });
    bctx.imageSmoothingEnabled = false;
    bctx.drawImage(trioEntry.canvas, sx, sy, sw, sh, 0, 0, sw, sh);

    const imgData = bctx.getImageData(0, 0, sw, sh);
    const d = imgData.data;
    for (let y = 0; y < sh; y++) {
      const ny = y / sh;
      for (let x = 0; x < sw; x++) {
        const i = (y * sw + x) * 4;
        if (d[i + 3] < 20) continue;
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        // Blue hoodie pixels -> Vibrant Underswap Papyrus Orange Hoodie!
        if (b > r + 18 && b > 55) {
          const lum = b / 255;
          d[i] = Math.min(255, Math.round(248 * lum + 20));
          d[i + 1] = Math.min(255, Math.round(128 * lum + 6));
          d[i + 2] = Math.max(10, Math.round(32 * lum));
        } else if (ny > 0.84 && r > 150 && g > 110 && b > 120) {
          // Pink slippers -> Underswap Papyrus Orange-White Sneakers!
          d[i] = 249;
          d[i + 1] = 115;
          d[i + 2] = 22;
        }
      }
    }
    bctx.putImageData(imgData, 0, 0);

    // Draw slightly taller, slender Papyrus hoodie body cleanly planted on the bottom baseline!
    const dstBodyW = 116;
    const dstBodyH = 138;
    ctx.drawImage(bodyCv, 0, 0, sw, sh, Math.round((w - dstBodyW) / 2), h - dstBodyH, dstBodyW, dstBodyH);
  }

  // 2. Slender White Skeleton Neck connecting Papyrus Skull to Orange Hoodie Collar
  ctx.fillStyle = '#000000';
  ctx.fillRect(Math.round(w / 2) - 8, 66, 16, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(w / 2) - 5, 66, 10, 14);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(Math.round(w / 2) + 2, 66, 3, 14);

  // 3. Extract ONLY the Crisp Papyrus Skull + Blazing Orange Eye Flame from disbeliefEntry (y: 0%..26.5% so zero blue hood leaks!)
  if (disbeliefEntry) {
    const dw = disbeliefEntry.w;
    const dh = disbeliefEntry.h;
    const sx = Math.round(dw * 0.40);
    const sw = Math.round(dw * 0.25);
    const sy = 0;
    const sh = Math.round(dh * 0.265);
    const dstW = 68;
    const dstH = 74;
    ctx.drawImage(disbeliefEntry.canvas, sx, sy, sw, sh, Math.round((w - dstW) / 2) + 4, 2, dstW, dstH);
  }

  return { canvas: cv, w, h, aspect: w / h };
}

function stripOuterBlackAndCrop(img, isWide) {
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
  const octx = out.getContext('2d');
  octx.imageSmoothingEnabled = false;
  octx.drawImage(cv, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

  return { canvas: out, w: cropW, h: cropH, aspect: cropW / Math.max(1, cropH) };
}

/**
 * Dream!Sans 고해상도 스프라이트 자동 합성 (Swap 골격 베이스 -> 황금 왕관·황금 별눈·청록 튜닉·황금 망토·황금 활!)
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

  // 1. Radiant Flowing Golden Cape behind Dream!Sans
  const cx = Math.round(w / 2);
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.moveTo(cx - 46, padTop + 72);
  ctx.lineTo(cx - 88, h - 18);
  ctx.lineTo(cx - 24, h - 8);
  ctx.lineTo(cx + 24, h - 8);
  ctx.lineTo(cx + 88, h - 18);
  ctx.lineTo(cx + 46, padTop + 72);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(cx - 42, padTop + 74);
  ctx.lineTo(cx - 80, h - 22);
  ctx.lineTo(cx - 20, h - 12);
  ctx.lineTo(cx + 20, h - 12);
  ctx.lineTo(cx + 80, h - 22);
  ctx.lineTo(cx + 42, padTop + 74);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx - 64, h - 30, 128, 8);

  // 2. Recolor Swap's crisp pixel skeleton into Dream!Sans (gold scarf/gloves/boots/eyes + turquoise tunic)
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
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      // Sky-blue pixels (bandana, star eyes, gloves, boots) -> Radiant Dream Gold!
      if (b > r + 30 && b > 95) {
        if (ny < 0.36) {
          // Golden star eyes!
          d[i] = 254;
          d[i + 1] = 240;
          d[i + 2] = 95;
        } else {
          // Golden scarf / boots / gloves
          d[i] = Math.min(255, Math.round(b * 1.05));
          d[i + 1] = Math.min(255, Math.round(g * 1.12 + 30));
          d[i + 2] = Math.max(20, Math.round(r * 0.45));
        }
      } else if (ny >= 0.42 && ny <= 0.69 && r > 170 && g > 170 && b > 170) {
        // White armor torso -> Dream Turquoise Tunic!
        d[i] = 45;
        d[i + 1] = 212;
        d[i + 2] = 191;
      }
    }
  }
  bctx.putImageData(imgData, 0, 0);
  ctx.drawImage(bodyCv, padX, padTop);

  // 3. Golden Belt with "DS" Buckle
  const beltY = padTop + Math.round(swapEntry.h * 0.66);
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(cx - 32, beltY, 64, 10);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx - 10, beltY - 2, 20, 14);
  ctx.fillStyle = '#000000';
  ctx.fillRect(cx - 6, beltY + 2, 12, 6);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx - 4, beltY + 3, 8, 4);

  // 4. Radiant Golden Circlet Crown on Dream's Skull
  const crownY = padTop + 2;
  ctx.fillStyle = '#000000';
  ctx.fillRect(cx - 30, crownY - 4, 60, 18);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx - 26, crownY + 2, 52, 9);
  // 3 Crown Spikes
  ctx.fillRect(cx - 22, crownY - 8, 8, 12);
  ctx.fillRect(cx - 6, crownY - 14, 12, 18);
  ctx.fillRect(cx + 14, crownY - 8, 8, 12);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx - 3, crownY - 10, 6, 8);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(cx - 2, crownY + 4, 4, 4);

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

  const src = SPRITE_IMAGE_FILES[bossId] || SPRITE_IMAGE_FILES.classic;
  if (_loadingIds.has(bossId)) return null;
  _loadingIds.add(bossId);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const processed = stripOuterBlackAndCrop(img, bossId === 'bad_time_trio');
      _spriteCache.set(bossId, processed);
      if (bossId === 'swap' && !_spriteCache.has('dream')) {
        _spriteCache.set('dream', buildDreamSpriteFromSwap(processed));
      }
      if (bossId === 'disbelief' || bossId === 'bad_time_trio') {
        const disb = _spriteCache.get('disbelief');
        const trio = _spriteCache.get('bad_time_trio');
        if (disb && trio) {
          _usPapyrusCache = buildUnderswapPapyrusCanvas(disb, trio);
        }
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
  const overlapSrc = Math.max(4, Math.round(sh * 0.045));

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
    // Authentic Bad Time Trio: LEFT = Underswap Papyrus (16-bit orange hoodie + Papyrus skull), CENTER = Classic Sans, RIGHT = Storyshift Chara!
    const dstColW = dstW / 3;
    const offsets = [0, 2.1, 4.2];
    const usPap = _usPapyrusCache || (() => {
      const disb = ensureSpriteLoaded('disbelief');
      if (disb && entry) {
        _usPapyrusCache = buildUnderswapPapyrusCanvas(disb, entry);
        return _usPapyrusCache;
      }
      return buildUnderswapPapyrusCanvas(disb, entry);
    })();

    // 1. LEFT: Underswap Papyrus (tall relaxed 16-bit orange-hoodie skeleton!)
    const papCx = drawCx - dstW / 2 + dstColW * 0.48;
    const papH = Math.round(dstH * 1.14);
    const papW = Math.round(papH * usPap.aspect);
    const papProf = { bpm: 3.6, breathY: 3.2, swayX: 2.2, headTilt: 0.04, headSplit: 0.36, legSplit: 0.74, style: 'chill' };
    drawArticulatedImageUnit(ctx, usPap.canvas, 0, usPap.w, usPap.h, papCx, footY, papW, papH, time, phase, papProf, offsets[0], animState);

    // 2. CENTER: Classic Sans (strictly cropped from 36.8%..66.2% so ZERO blue scarf sliver leaks!)
    const sansSx = Math.round(entry.w * 0.368);
    const sansSw = Math.round(entry.w * 0.294);
    const sansCx = drawCx - dstW / 2 + dstColW * 1.5;
    drawArticulatedImageUnit(ctx, entry.canvas, sansSx, sansSw, entry.h, sansCx, footY, dstColW * 0.92, dstH, time, phase, MOTION_PROFILES.classic, offsets[1], animState);

    // 3. RIGHT: Storyshift Chara (66.5%..100%)
    const charaSx = Math.round(entry.w * 0.665);
    const charaSw = entry.w - charaSx;
    const charaCx = drawCx - dstW / 2 + dstColW * 2.5;
    drawArticulatedImageUnit(ctx, entry.canvas, charaSx, charaSw, entry.h, charaCx, footY, dstColW, dstH, time, phase, MOTION_PROFILES.dusttrust, offsets[2], animState);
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
 * 100% 픽셀아트 가스터 블래스터 (충전 중 입 닫힘 -> 발사 시 턱 열림!)
 */
export function drawPixelBlaster(ctx, x, y, angle, firing, beamColor = '#ffffff') {
  const mat = firing ? BLASTER_OPEN : BLASTER_CLOSED;
  const px = 3;
  const w = mat[0].length * px;
  const h = mat.length * px;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle - Math.PI / 2);
  const pal = { k: '#000000', w: '#ffffff', c: beamColor };
  for (let r = 0; r < mat.length; r++) {
    const row = mat[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(Math.round(-w / 2 + c * px), Math.round(-h / 2 + r * px), px, px);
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
