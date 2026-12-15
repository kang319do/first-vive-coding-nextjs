/**
 * AU 샌즈 멀티버스 보스전 전용 60fps 탄막 전투 엔진
 * - 붉은 영혼(자유 8방향) + 파란 영혼(중력 점프 & 바닥 강타)
 * - 흰색 / 파란색(멈추면 무피해!) / 주황색(움직이면 무피해!) / 진홍·보라·황금 탄막
 * - 가스터 블래스터(조준·충전·레이저), 뼈 파도, 중력 강타, 브루미 잉크, 꼭두각시 실, 쌍검 교차참, 촉수 강타, 황금 화살, 디스코 빔 등 18종 패턴!
 */

import { AU_ENTRANCE_SCENES, AU_ITEMS } from './auBossData';
import { auAudio } from './auAudio';
import { drawAuBossSprite, drawPixelBlaster, drawPixelHeart } from './auSprites';

// 4-Tier Authentic Button-Break System:
// 1) NO_BUTTON_BREAK_IDS: Honorable/classic/friendly bosses that NEVER break UI buttons!
export const NO_BUTTON_BREAK_IDS = new Set([
  'disbelief',
  'dream',
  'swap',
  'fresh',
  'ink',
  'epic',
  'delta_sans',
  'jevil',
  'undyne_undying',
  'mettaton_ex',
  'asriel',
]);

// 2) MERCY_ONLY_BREAK_IDS: Asgore canonically smashes ONLY the MERCY button with his trident at battle start!
export const MERCY_ONLY_BREAK_IDS = new Set(['asgore']);

// 3) ALL_BUTTON_DELETE_IDS: Extreme bosses that completely DELETE ALL 4 UI buttons (FIGHT · ACT · ITEM · MERCY)!
export const ALL_BUTTON_DELETE_IDS = new Set([
  'bad_time_trio',
  'error',
  'fatal_error',
  'error404',
  'hacker',
  'last_breath',
  'cross',
  'agem',
  'satsujinki',
  'transcend',
  'omni',
  'roaring_knight',
]);

// Real YouTube Clear-Video / Official Animation Duration & Pacing Profiles!
const AU_VIDEO_PACING = {
  disbelief: { turnBase: 11.5, turnPerPhase: 1.2, introDur: 14.5, phaseCineDur: 7.0, dodges: [4, 4, 5, 2], hpScale: 1.35, videoRef: '20:00' },
  last_breath: { turnBase: 11.0, turnPerPhase: 1.2, introDur: 10.5, phaseCineDur: 6.5, dodges: [4, 4, 5], hpScale: 1.3, videoRef: '14:00' },
  bad_time_trio: { turnBase: 10.5, turnPerPhase: 1.5, introDur: 10.0, phaseCineDur: 5.5, surviveTarget: 14, hpScale: 1.2, videoRef: '04:00' },
  hacker: { turnBase: 11.0, turnPerPhase: 1.2, introDur: 10.0, phaseCineDur: 6.0, dodges: [3, 4, 5], hpScale: 1.35, videoRef: '16:00' },
  ink: { turnBase: 10.5, turnPerPhase: 1.2, introDur: 9.5, phaseCineDur: 5.5, dodges: [3, 4, 5], hpScale: 1.3, videoRef: '13:00' },
};

function getVideoPacing(bossId) {
  return AU_VIDEO_PACING[bossId] || { turnBase: 9.2, turnPerPhase: 1.0, introScale: 1.45, phaseCineDur: 4.5, hpScale: 1.15, videoRef: '05:00' };
}

function getPhaseDodges(boss, phaseIdx) {
  const vp = getVideoPacing(boss.id);
  if (vp.dodges && typeof vp.dodges[phaseIdx] === 'number') return vp.dodges[phaseIdx];
  return Math.max(0, boss.dodgesPerPhase?.[phaseIdx] ?? 2);
}

function getPhaseHp(boss, phaseIdx) {
  const vp = getVideoPacing(boss.id);
  const raw = boss.hpPerPhase?.[phaseIdx] || 360;
  return Math.max(240, Math.round(raw * (vp.hpScale || 1.15)));
}

function getVideoTurnDuration(b) {
  const vp = getVideoPacing(b.boss.id);
  return +(vp.turnBase + Math.min(3, b.phase) * vp.turnPerPhase).toFixed(2);
}

export function createAuBattle(boss) {
  // Double healing item stock so full video-length multi-phase fights stay super fair & clearable!
  const items = AU_ITEMS.map((it) => ({ ...it, count: Math.max(2, (it.count || 1) * 2) }));
  const scene = AU_ENTRANCE_SCENES[boss.id] || {
    stage: 'judgement_hall',
    tag: boss.enName,
    lines: boss.phaseDialog[0] || '',
    dur: 3.4,
  };
  const vp = getVideoPacing(boss.id);
  const rawDur = scene.dur || 4.0;
  const targetIntroDur = vp.introDur || +(rawDur * (vp.introScale || 1.45)).toFixed(2);
  const beatRatio = targetIntroDur / Math.max(1, rawDur);
  const scaledBeats = (scene.beats || [{ at: 0, text: scene.lines }]).map((bt) => ({
    ...bt,
    at: +(bt.at * beatRatio).toFixed(2),
  }));
  const initHp = getPhaseHp(boss, 0);
  const initDodges = getPhaseDodges(boss, 0);
  return {
    boss,
    phase: 0,
    totalPhases: boss.hpPerPhase.length,
    bossHp: initHp,
    bossMaxHp: initHp,
    dodgesLeft: initDodges,
    dodgesMax: initDodges,
    playerHp: 120,
    playerMaxHp: 120,
    karma: 0,
    atkBuff: false,
    weakenNext: false,
    turnCount: 0,
    items,
    state: 'menu', // 'menu' | 'attack' | 'enemyTurn' | 'message' | 'victory' | 'spare' | 'defeat'
    message: boss.intro,
    speech: boss.phaseDialog[0],
    speechShown: 0,
    speechVoiceTick: 0,
    nextStateAfterMsg: 'menu',
    // Authentic Undertale dramatic entrance & phase cinematics (calibrated to real video durations — skippable anytime!)
    blackoutTimer: 0.12,
    flashTimer: 0,
    introCinematic: {
      stage: scene.stage,
      tag: scene.tag,
      beats: scaledBeats,
      beatIdx: 0,
      lines: (scaledBeats[0]?.text) || scene.lines,
      t: 0,
      dur: targetIntroDur,
      cuePlayed: false,
      impactPlayed: false,
      shownChars: 0,
      voiceTick: 0,
    },
    phaseCinematic: null, // { text, timer, stage }
    // Enemy Shatters/Deletes UI Buttons Cutscene + [E] Emergency Item + [R] Emergency Determination Attack!
    buttonBreakCinematic: null, // { t, dur, hitPlayed, shards, mode: 'partial' | 'delete_all' }
    brokenButtons: { fight: false, act: false, item: false, mercy: false },
    buttonsBrokenOnce: false,
    eCreateLeft: boss.id === 'bad_time_trio' ? 14 : 10,
    bttSurviveTarget: vp.surviveTarget || 14,
    videoRefLabel: vp.videoRef || '05:00',
    eSparkleTimer: 0,
    // Attack timing bar & authentic Undertale MISS / Guard motion
    barX: 0,
    barDir: 1,
    slashFx: null, // { t, maxT, dmg, dodged, guardType, sparks }
    dodgeMotion: null, // { t, dur, mode, dir, peak, clangPlayed, afterimages }
    bossDodgeOffset: 0,
    hurtFlash: 0,
    screenShake: 0,
    // Live Boss Video-Motion Sync (4-Way Slam Arm Whip + Attack Cast Pulse + Disbelief Staff Swing / P3 Phantom Sync!)
    slamDir: null,
    slamTimer: 0,
    attackPulse: 0,
    staffSwing: 0,
    phantomActive: null, // 'sans' | 'undyne' | 'both' | null
    phantomTimer: 0,
    trioFocus: null, // 'papyrus' | 'sans' | 'chara' | 'all' | null (Bad Time Trio 3인 포커스!)
    trioFocusTimer: 0,
    spaghettiWarned: false, // Disbelief P2 Spaghetti heal reaction!
    // Bullet box & Soul
    box: { x: 240, y: 260, w: 320, h: 190 },
    targetBox: null, // { w, h } dynamic smooth lerp target box!
    boxOffsetX: 0,
    boxOffsetY: 0,
    targetBoxOffsetX: 0,
    targetBoxOffsetY: 0,
    liveSpeech: '',
    liveSpeechTimer: 0,
    liveSpeechShown: 0,
    weaponSweeps: [], // [{ kind: 'knife'|'broomie'|'cleaver'|'scythe', x1, y1, x2, y2, t, dur, color }]
    bhSummons: [], // BossHim BH! Ink!Sans live AU Sans portals & sprites rising mid-pattern!
    soul: {
      x: 400,
      y: 355,
      vx: 0,
      vy: 0,
      mode: 'red', // 'red' | 'blue' | 'orange' | 'green' (4방향 방패!)
      gravDir: 'down', // 'down' | 'up' | 'left' | 'right'
      shieldDir: 'up', // 'up' | 'down' | 'left' | 'right'
      shieldFlash: 0,
      orangeDirX: 1,
      orangeDirY: 0,
      orangeTrail: [],
      onGround: false,
      invuln: 0,
      moving: false,
    },
    patternId: null,
    patternTimer: 0,
    timeline: null, // [{ at, fn }] timeline cue sequence!
    timelineIdx: 0,
    projSpeedScale: 1,
    turnTimer: 0,
    turnDuration: 7.5,
    spawnTimer: 0,
    lastAtkSfxTime: 0,
    patternStep: 0,
    projectiles: [],
    spears: [], // Green-soul 4-direction blue(straight) & yellow(180° reverse) spears!
    shieldSparks: [],
    boneZones: [], // { x, y, w, h, warn, active, color }
    gasterHands: [], // { x, y, tx, ty, side, glow, ttl }
    blasters: [],
    slashes: [],
    wallWarnings: [], // { side, warn, active, thickness }
    platforms: [], // { x, y, w, h, vx }
    // Authentic Per-AU Signature Fan-Game Gimmicks!
    screenFlip: false, // Backward-compatible 180° Screen Flip flag
    screenAngle: 0, // Current smooth rotation in degrees (0 | 90 | 180 | 270)
    targetScreenAngle: 0, // Lerp target rotation in degrees
    mercyHighlight: false, // Phase 4 Disbelief Golden MERCY highlight!
    pendingPhase3ButtonBreak: false, // Last Breath P3 entry auto button-break!
    boxShrink: 0, // Dusttrust / DustDust Dynamic Shrinking Box!
    slowTimer: 0, // Nightmare Negative Apple Slow Debuff!
    activeVial: null, // Ink!Sans Paint Vial Color Mode!
    inkSummon: null, // Ink!Sans Broomie Brush-Slam -> Multi-AU Ink Puddles -> Dual AU Sans Summon Army!
    timeFreeze: 0, // Hacker!Sans Time-Pause Freeze!
    spinWheel: null, // Disbelief Rotating Bone Cross!
    errorPopups: [], // Error / Fatal Error Fake Crash Popups!
    reticles: [], // Dream Golden Tracking Reticles!
    dataStreams: [], // Fatal Error Binary 0101 Data Streams!
    inkPuddles: [], // Ink!Sans BH Ink Puddle Ambush inside box!
    zoneWarnings: [], // Reusable Box Zone Hazards (Dusttrust Judgement Slash / Error404 God Ray / Horror Cleaver / Error DELETE)!
    pullForce: null, // Error Puppet Strings Pull / Reaper Soul Harvest gravity!
    invertInputTimer: 0, // Hacker!Sans [INPUT INVERTED]!
    time: 0,
  };
}

function wrapPixelLines(ctx, text, maxW) {
  const out = [];
  const rawLines = String(text || '').split('\n');
  for (const ln of rawLines) {
    if (!ln) {
      out.push('');
      continue;
    }
    let cur = '';
    for (const ch of ln) {
      if (ctx.measureText(cur + ch).width > maxW && cur.length > 0) {
        out.push(cur);
        cur = ch;
      } else {
        cur += ch;
      }
    }
    if (cur) out.push(cur);
  }
  return out;
}

export function syncAuBox(b, vw, vh) {
  const isCombat = b.state === 'enemyTurn';
  // Authentic Undertale: wide readable dialogue/attack box during menu/message/attack;
  // dynamic lerped b.targetBox during timeline patterns (safely clamped for mobile viewports!).
  const defaultW = isCombat
    ? Math.min(350, Math.max(230, Math.round(vw * 0.44)))
    : Math.min(540, Math.max(280, vw - 28));
  const defaultH = isCombat
    ? Math.min(200, Math.max(150, Math.round(vh * 0.34)))
    : Math.min(182, Math.max(146, Math.round(vh * 0.27)));

  const maxCombatW = Math.max(150, vw - 24);
  const maxCombatH = Math.max(148, Math.min(255, vh - 330));

  let destW = defaultW;
  let destH = defaultH;
  if (isCombat && b.targetBox) {
    destW = Math.max(136, Math.min(maxCombatW, b.targetBox.w));
    destH = Math.max(132, Math.min(maxCombatH, b.targetBox.h));
  } else {
    const shrinkPx = isCombat ? Math.round((b.boxShrink || 0) * 76) : 0;
    destW = Math.max(155, defaultW - shrinkPx);
    destH = Math.max(122, defaultH - Math.round(shrinkPx * 0.42));
  }

  const shiftX = isCombat && (b.patternId === 'dusttrust_box_shrink' || b.patternId === 'dustdust_shrinking_maze')
    ? Math.round(Math.sin(b.time * 2.4) * 42)
    : 0;

  if (isCombat && b.targetBox) {
    // Smooth lerp(0.14) toward dynamic targetBox dimensions!
    b.box.w = Math.abs(destW - b.box.w) < 0.6 ? destW : b.box.w + (destW - b.box.w) * 0.14;
    b.box.h = Math.abs(destH - b.box.h) < 0.6 ? destH : b.box.h + (destH - b.box.h) * 0.14;
  } else {
    b.box.w = destW;
    b.box.h = destH;
  }

  const prevBoxX = b.box.x;
  const prevBoxY = b.box.y;

  if (isCombat) {
    const destOx = b.targetBoxOffsetX || 0;
    const destOy = b.targetBoxOffsetY || 0;
    b.boxOffsetX = Math.abs(destOx - (b.boxOffsetX || 0)) < 0.5 ? destOx : (b.boxOffsetX || 0) + (destOx - (b.boxOffsetX || 0)) * 0.14;
    b.boxOffsetY = Math.abs(destOy - (b.boxOffsetY || 0)) < 0.5 ? destOy : (b.boxOffsetY || 0) + (destOy - (b.boxOffsetY || 0)) * 0.14;
  } else {
    b.boxOffsetX = 0;
    b.boxOffsetY = 0;
    b.targetBoxOffsetX = 0;
    b.targetBoxOffsetY = 0;
  }

  const maxShiftX = Math.max(0, Math.floor((vw - b.box.w) / 2) - 12);
  const clampedOx = Math.max(-maxShiftX, Math.min(maxShiftX, Math.round(b.boxOffsetX || 0)));
  const clampedOy = Math.max(-24, Math.min(24, Math.round(b.boxOffsetY || 0)));
  b.box.x = Math.round((vw - b.box.w) / 2) + shiftX + clampedOx;
  b.box.y = Math.round(Math.max(252, Math.min(vh - b.box.h - 122, vh * 0.47))) + clampedOy;

  // Carry the soul smoothly with a physically moving battle box (Disbelief P2 / Bad Time Trio / Ink!)
  if (isCombat && (b.targetBoxOffsetX || b.targetBoxOffsetY)) {
    const dxBox = b.box.x - prevBoxX;
    const dyBox = b.box.y - prevBoxY;
    if (Math.abs(dxBox) < 28 && Math.abs(dyBox) < 28) {
      b.soul.x += dxBox;
      b.soul.y += dyBox;
    }
  }

  if (isCombat && b.soul.mode === 'green') {
    // Smoothly glide soul toward box center when shifting into Green Shield mode (NO jarring teleport!)
    const gx = b.box.x + b.box.w / 2;
    const gy = b.box.y + b.box.h / 2;
    b.soul.x = Math.abs(gx - b.soul.x) < 0.8 ? gx : b.soul.x + (gx - b.soul.x) * 0.22;
    b.soul.y = Math.abs(gy - b.soul.y) < 0.8 ? gy : b.soul.y + (gy - b.soul.y) * 0.22;
  } else {
    b.soul.x = Math.max(b.box.x + 11, Math.min(b.box.x + b.box.w - 11, b.soul.x));
    b.soul.y = Math.max(b.box.y + 11, Math.min(b.box.y + b.box.h - 11, b.soul.y));
  }
}

export function startAuAttackBar(b) {
  b.state = 'attack';
  b.barX = 0.05;
  b.barDir = 1;
  b.slashFx = null;
}

export function createAuEmergencyAttack(b) {
  if (!b || b.state !== 'menu') return false;
  if (!b.brokenButtons?.fight) return false;
  // Bad Time Trio: player CANNOT attack at all — pure dodge + [E] heal survival until Trio drops their guard!
  if (b.boss.id === 'bad_time_trio') return false;
  auAudio.sfx('createItem');
  b.eSparkleTimer = 0.72;
  b.flashTimer = 0.14;
  b.speech = '뭐?! 삭제한 [FIGHT] 버튼을\n결의의 힘으로 다시 만들어냈다고?!';
  b.speechShown = 0;
  startAuAttackBar(b);
  return true;
}

export function continueAuSurvivalTurn(b) {
  if (!b || b.state !== 'menu') return false;
  if (b.boss.id !== 'bad_time_trio') return false;
  auAudio.sfx('menuSelect');
  startAuEnemyTurn(b);
  return true;
}

export function triggerAuAttackHit(b) {
  if (b.state !== 'attack') return;
  const accuracy = Math.max(0.15, 1 - Math.abs(b.barX - 0.5) * 2);
  auAudio.sfx('slash');

  if (b.dodgesLeft > 0) {
    b.dodgesLeft -= 1;
    // Authentic YouTube Undertale / AU Boss Defense Effects (NOT just MISS! — PARRY, BLOCKED, 0/IMMUNE, ERR, OVERWRITE, VANISH, NOPE, CRACK!)
    let guardType = 'sidestep';
    let popLabel = 'MISS';
    let popColor = '#d4d4d8';
    let subTag = '';
    const bid = b.boss.id;
    if (bid === 'disbelief') {
      guardType = b.phase === 0 ? 'guard_bone' : b.phase === 1 ? 'guard_swords' : 'guard_bone';
      popLabel = b.phase === 0 ? 'BLOCK!' : b.phase === 1 ? 'REPELLED!' : 'GUARD!';
      popColor = '#fb923c';
      subTag = b.phase === 0 ? 'BONE STAFF' : b.phase === 1 ? 'BROKEN BONE' : 'PARRY!';
    }
    else if (bid === 'last_breath' && b.phase === 1) {
      // Last Breath Phase 2: blocks player attack with bone in hand + BLOCK! popup!
      guardType = b.dodgesLeft === 0 ? 'guard_bone_crack' : 'guard_bone';
      popLabel = 'BLOCK!';
      popColor = '#38bdf8';
      subTag = b.dodgesLeft === 0 ? 'GASTER SHIELD' : 'BONE BLOCK';
    }
    else if (bid === 'ink') { guardType = 'guard_broomie'; popLabel = 'PARRY!'; popColor = '#38bdf8'; subTag = 'BROOMIE!'; }
    else if (bid === 'dusttrust' || bid === 'satsujinki') { guardType = 'guard_swords'; popLabel = 'CLASH!'; popColor = '#c084fc'; subTag = 'GUARD!'; }
    else if (bid === 'cross') { guardType = 'guard_swords'; popLabel = 'OVERWRITE'; popColor = '#e879f9'; subTag = '[ X-EVENT ]'; }
    else if (bid === 'hacker') { guardType = 'guard_firewall'; popLabel = 'BLOCKED'; popColor = '#4ade80'; subTag = 'FIREWALL'; }
    else if (bid === 'error404') { guardType = 'guard_firewall'; popLabel = '404!'; popColor = '#60a5fa'; subTag = 'NOT FOUND'; }
    else if (bid === 'omni' || bid === 'alpha') { guardType = 'guard_firewall'; popLabel = 'IMMUNE'; popColor = '#fde047'; subTag = '0 DMG'; }
    else if (bid === 'transcend') { guardType = 'guard_firewall'; popLabel = '0'; popColor = '#bae6fd'; subTag = 'TRANSCEND'; }
    else if (bid === 'error') { guardType = 'glitch_warp'; popLabel = 'ERR!'; popColor = '#3b82f6'; subTag = 'GLITCH'; }
    else if (bid === 'fatal_error') { guardType = 'glitch_warp'; popLabel = '0xDEAD'; popColor = '#ef4444'; subTag = 'CORRUPT'; }
    else if (bid === 'nightmare' || bid === 'reaper' || bid === 'roaring_knight') { guardType = 'shadow_vanish'; popLabel = 'VANISH'; popColor = '#7dd3fc'; subTag = '...'; }
    else if (bid === 'agem' || bid === 'delta_sans') { guardType = 'guard_bone'; popLabel = 'COUNTER!'; popColor = '#facc15'; subTag = 'GUARD!'; }
    else if (bid === 'green_sans') { guardType = 'sidestep'; popLabel = 'NOPE!'; popColor = '#4ade80'; subTag = 'HEH!'; }
    else if (bid === 'killer' || bid === 'insanity' || bid === 'horror') { guardType = 'sidestep'; popLabel = 'HA HA!'; popColor = '#ef4444'; subTag = 'MISS'; }
    else if (bid === 'last_breath' && b.dodgesLeft === 0) { guardType = 'guard_bone_crack'; popLabel = 'CRACK!'; popColor = '#fca5a5'; subTag = 'BROKEN GUARD'; }

    const isGuard = guardType !== 'sidestep' && guardType !== 'glitch_warp' && guardType !== 'shadow_vanish';
    const dir = guardType === 'shadow_vanish' ? (b.turnCount % 2 === 0 ? 1 : -1) : -1;
    const sparks = [];
    if (isGuard || guardType === 'glitch_warp') {
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const sp = 95 + Math.random() * 145;
        sparks.push({
          x: 0,
          y: 0,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 24,
          size: i % 3 === 0 ? 5 : 3,
          col:
            guardType === 'guard_broomie'
              ? (i % 3 === 0 ? '#38bdf8' : i % 3 === 1 ? '#ec4899' : '#09090b')
              : guardType === 'guard_swords'
              ? (i % 2 === 0 ? '#c084fc' : '#ffffff')
              : guardType === 'glitch_warp'
              ? (i % 2 === 0 ? '#3b82f6' : '#ef4444')
              : (i % 2 === 0 ? '#fef08a' : '#ffffff'),
          life: 0.42 + Math.random() * 0.22,
        });
      }
    }

    b.dodgeMotion = {
      t: 0,
      dur: 1.28,
      mode: guardType,
      dir,
      peak: isGuard ? 20 : 118,
      sfxPlayed: false,
      afterimages: [],
    };
    b.slashFx = { t: 1.24, maxT: 1.24, dmg: 0, dodged: true, guardType, popLabel, popColor, subTag, sparks };
    b.atkBuff = false;
    // Authentic per-AU canonical dodge/guard lines!
    const canonicalDodgeMap = {
      disbelief: b.dodgesLeft === 0 ? '크윽... 정말 강해졌구나...\n그래도 난 물러서지 않아!' : '그 정도 공격은\n뼈 창으로 막아낼 수 있어!',
      last_breath: b.dodgesLeft === 0 ? '후우... 뼈에 금이 갔네...\n하지만 아직 안 끝났어.' : '어라? 그냥 가만히 서서\n맞아 줄 거라고 생각했어?',
      bad_time_trio: b.dodgesLeft === 0 ? '셋을 상대로 여기까지 버티다니...\n꽤 대단한 녀석이군.' : '헤헤, 느려! 셋의 눈을\n피할 순 없을걸?',
      ink: '',
      fresh: b.dodgesLeft === 0 ? 'Whoa 브로! 꽤 날카로운데?!' : 'Yo 브로! 완전 느렸다고!\n좀 더 RADICAL하게 와봐!',
      dusttrust: b.dodgesLeft === 0 ? '크윽... 꽤 끈질기군...\n이 쌍검은 안 부러진다!!' : '하하하! 내 보라빛 쌍검을\n뚫을 수 있을 것 같아?!',
      dustdust: b.dodgesLeft === 0 ? '...좀 더 많은 LV가 필요해.' : '헛수고야... 네 움직임은\n전부 읽고 있으니까.',
      error: b.dodgesLeft === 0 ? '[WARNING] ...귀찮은 버그군.' : '히히힛! 이상 현상 따위가\n날 건드릴 수 있을 줄 알았나?',
      fatal_error: b.dodgesLeft === 0 ? '지직... 내 코드가 흔들려...' : '쓸데없는 발버둥이다...\n네 코드는 내 것이야.',
      swap: b.dodgesLeft === 0 ? '우와! 위대한 샌즈님이\n잠깐 놀랐잖아!' : '므웨헤헤! 위대한 샌즈님은\n그렇게 쉽게 안 맞지!!',
      nightmare: b.dodgesLeft === 0 ? '...흥, 제법 날카로운 의지군.' : '어리석군. 어둠을 벨 수\n있을 거라 착각했나?',
      dream: b.dodgesLeft === 0 ? '대단해! 하지만 희망은\n아직 꺼지지 않아!' : '헤헤, 황금 별빛처럼\n가볍게 피했지!!',
      hacker: b.dodgesLeft === 0 ? '[FIREWALL: 15%] ...꽤 매운 공격이네.' : '[BLOCKED_BY_FIREWALL]\n그 공격은 코드로 무효화했어.',
      cross: b.dodgesLeft === 0 ? '크윽... 거대 나이프가 밀리다니!' : '[OVERWRITE] 그 공격은\n이미 덮어씌워 무효화했어!',
      killer: b.dodgesLeft === 0 ? '헤헤... 꽤 날카로운데?' : '느려, 느려!! 단검으로\n가볍게 튕겨냈다고!',
      dust: b.dodgesLeft === 0 ? '...파피루스, 조심해. 이 녀석 빨라.' : '네 패턴은 이미 수백 번\n리셋 속에서 외웠어.',
      horror: b.dodgesLeft === 0 ? '크윽... 도끼가 떨리잖아...' : '겨우 그걸로 내 두개골을\n깰 수 있을 것 같아?!',
      fell: b.dodgesLeft === 0 ? '쳇... 꽤 매섭잖아, 꼬마!' : '하! 느려 터졌어!\n다시 쳐보라고!!',
      epic: b.dodgesLeft === 0 ? '우와 브러! 방금 건 진짜 아슬아슬했어!' : '브러~ 너무 느리다고!\n가볍게 피했지!!',
      error404: b.dodgesLeft === 0 ? '...메인프레임 방벽에 균열이.' : '[404_NOT_FOUND]\n너의 공격은 존재하지 않는다.',
      reaper: b.dodgesLeft === 0 ? '...죽음에 흠집을 내다니 대단한데.' : '그림자는 베이지 않아.\n조금 더 신중해져 봐.',
      agem: b.dodgesLeft === 0 ? '크윽... 번개 검이 흔들리네!' : '역방향 박자도 못 읽으면서\n날 맞힐 수 있을 줄 알았어?!',
      satsujinki: b.dodgesLeft === 0 ? '크하학... 피가 끓어오른다!! 더 와라!!' : '도끼·단검·낫 네 팔을\n뚫을 수 있을 것 같아?!',
      transcend: b.dodgesLeft === 0 ? '...불안정한 코어에 충격이 감지됐다.' : '[TRANSCEND]\n하위 차원의 참격 따윈 닿지 않는다.',
    };
    b.speech = Object.prototype.hasOwnProperty.call(canonicalDodgeMap, b.boss.id)
      ? canonicalDodgeMap[b.boss.id]
      : '';
    b.speechShown = 0;
    b.message = b.boss.id === 'ink'
      ? '* 공격이 허공에서 조용히 빗나갔다. 다음 움직임의 틈을 지켜봐야 할 것 같다.'
      : isGuard
      ? `* GUARD! ${b.boss.name}이(가) 무기로 공격을 막아냈다! (남은 가드: ${b.dodgesLeft}회)`
      : `* MISS! ${b.boss.name}이(가) 공격을 가볍게 회피했다! (남은 회피: ${b.dodgesLeft}회)`;
    b.state = 'message';
    b.nextStateAfterMsg = 'enemyTurn';
    return;
  }

  const baseDmg = Math.round((155 + accuracy * 165) * (b.atkBuff ? 1.45 : 1.0));
  b.atkBuff = false;
  b.bossHp = Math.max(0, b.bossHp - baseDmg);
  b.hurtFlash = 0.45;
  b.screenShake = 12;
  b.slashFx = { t: 0.85, maxT: 0.85, dmg: baseDmg, dodged: false };
  auAudio.sfx('hit');

  if (b.bossHp <= 0) {
    if (b.phase + 1 < b.totalPhases) {
      b.phase += 1;
      b.bossMaxHp = getPhaseHp(b.boss, b.phase);
      b.bossHp = b.bossMaxHp;
      b.dodgesMax = getPhaseDodges(b.boss, b.phase);
      b.dodgesLeft = b.dodgesMax;
      // Phase-clear breather: generous +55 HP & full Karma cleanse so full video-length multi-phase fights stay fun & clearable!
      b.playerHp = Math.min(b.playerMaxHp, b.playerHp + 55);
      b.karma = 0;
      b.screenShake = 20;
      b.flashTimer = 0.25;
      b.blackoutTimer = 0.22;
      const cineText = b.boss.phaseCinematicText?.[b.phase] || b.boss.phaseDialog[b.phase] || '아직 끝나지 않았어...';
      const stage = AU_ENTRANCE_SCENES[b.boss.id]?.stage || 'judgement_hall';
      let cineMode = null;
      if (b.boss.id === 'disbelief' && b.phase === 1) cineMode = 'disbelief_bone_snap';
      else if (b.boss.id === 'last_breath' && b.phase === 1) cineMode = 'ulb_p15_refused';
      else if (b.boss.id === 'last_breath' && b.phase === 2) {
        cineMode = 'ulb_p25_gaster_block';
        b.pendingPhase3ButtonBreak = !b.buttonsBrokenOnce;
      }
      const vp = getVideoPacing(b.boss.id);
      const cineDur = cineMode ? (vp.phaseCineDur || 6.2) : Math.max(4.5, (vp.phaseCineDur || 4.8) - 0.8);
      b.phaseCinematic = { text: cineText, timer: cineDur, maxTimer: cineDur, stage, mode: cineMode };
      auAudio.sfx('phase');
      auAudio.playTheme(b.boss.id, b.phase);
      b.speech = b.boss.phaseDialog[b.phase] || '아직 끝나지 않았어!!';
      b.speechShown = 0;
      b.message = `* ⚡ PHASE ${b.phase + 1} 각성!! (결의가 타올라 HP +45 회복 & 업보 정화!)`;
      b.state = 'message';
      b.nextStateAfterMsg = 'enemyTurn';
      return;
    }
    // Bad Time Trio Special Ending: "마지막에 방심해서 죽어!" Dramatic Off-Guard Double-Slash Climax Cutscene!
    if (b.boss.id === 'bad_time_trio') {
      b.screenShake = 24;
      b.flashTimer = 0.28;
      b.blackoutTimer = 0.16;
      b.phaseCinematic = {
        text: '"후우... 시작부터 버튼도 다 부숴놨으니 이제 끝이겠지."\n(배드 타임 트리오가 승리를 확신하며 방심한 그 순간!!)\n[ ⚡ 결의의 기습 2연격 — 9999999!! ]\n"크윽... 마지막에... 방심해버렸군..."',
        timer: 4.2,
        maxTimer: 4.2,
        stage: 'judgement_hall',
        mode: 'btt_offguard_death',
      };
      auAudio.sfx('slash');
      auAudio.sfx('phase');
    }
    b.flashTimer = 0.22;
    b.state = 'victory';
    b.message = b.boss.victoryText;
    b.speech = b.boss.id === 'bad_time_trio' ? '크윽... 마지막에... 방심해버렸군...' : '...잘 싸웠어.';
    b.speechShown = 0;
    return;
  }

  b.message = b.boss.id === 'ink'
    ? b.boss.quips[b.turnCount % b.boss.quips.length]
    : `* 명중!! ${b.boss.name}에게 ${baseDmg} 데미지!!`;
  b.speech = '';
  b.speechShown = 0;
  b.state = 'message';
  b.nextStateAfterMsg = 'enemyTurn';
}

export function executeAuAct(b, act) {
  auAudio.sfx('menuSelect');
  if (act.weaken) b.weakenNext = true;
  if (act.buffAtk) b.atkBuff = true;
  if (act.heal) {
    b.playerHp = Math.min(b.playerMaxHp, b.playerHp + act.heal);
    auAudio.sfx('heal');
  }
  b.message = act.text;
  b.state = 'message';
  b.nextStateAfterMsg = 'enemyTurn';
}

export function executeAuItem(b, itemId) {
  const it = b.items.find((x) => x.id === itemId && x.count > 0);
  if (!it) return;
  it.count -= 1;
  b.playerHp = Math.min(b.playerMaxHp, b.playerHp + it.heal);
  b.karma = 0;
  if (it.id === 'hero') b.atkBuff = true;
  auAudio.sfx('heal');
  if (b.boss.id === 'disbelief' && b.phase === 1 && !b.spaghettiWarned) {
    b.spaghettiWarned = true;
    b.speech = '먹을 시간 따윈 없어!\n스파게티나 먹고 가라고!!';
    b.speechShown = 0;
    b.message = `* 파피루스가 [${it.name}]을(를) 스파게티로 바꾸려 했다! 그래도 재빨리 먹어 HP가 ${it.heal} 회복되었다!`;
  } else {
    b.message = `* [${it.name}]을(를) 먹었다! HP가 ${it.heal} 회복되었다!`;
  }
  b.state = 'message';
  b.nextStateAfterMsg = 'enemyTurn';
}

export function createAuEmergencyItem(b) {
  if (!b || b.state !== 'menu') return false;
  if (!b.brokenButtons?.item && !b.brokenButtons?.act) return false;
  if (b.eCreateLeft <= 0) return false;
  b.eCreateLeft -= 1;
  const heal = 52;
  b.playerHp = Math.min(b.playerMaxHp, b.playerHp + heal);
  b.karma = 0;
  b.eSparkleTimer = 0.85;
  b.flashTimer = 0.10;
  auAudio.sfx('createItem');
  if (b.boss.id === 'bad_time_trio') {
    b.speech = '파피루스: "후우~ 버튼도 없는데\n회복까지 하면서 버티네? 꽤 질겨."';
    b.speechShown = 0;
    b.message = `* ✨ [E] 피하면서 결의의 힘으로 체력을 +${heal} 회복했다! (생존 ${b.turnCount}/${b.bttSurviveTarget || 6}턴 · 남은 회복 ${b.eCreateLeft}회)`;
  } else {
    b.speech = '뭐?! 버튼이 부서졌는데\n직접 아이템을 만들어낸다고?!';
    b.speechShown = 0;
    b.message = `* ✨ [E] 결의의 힘으로 [결의의 조각]을 만들어 먹었다! HP가 ${heal} 회복되었다! (남은 생성: ${b.eCreateLeft}회)`;
  }
  b.state = 'message';
  b.nextStateAfterMsg = 'enemyTurn';
  return true;
}

export function isSansNoMercyBoss(bossId) {
  return !['disbelief', 'jevil', 'spamton_neo', 'mettaton_ex', 'asriel'].includes(bossId);
}

export function executeAuSpare(b) {
  // All AU Sans bosses (20 Sans bosses!) CANNOT be spared — authentic Undertale Genocide rule!
  if (isSansNoMercyBoss(b.boss.id)) {
    auAudio.sfx('glitch');
    b.screenShake = 8;
    b.speech = '자비...? 웃기지 마.\n네가 저지른 짓을 벌써 잊었나?\n...Get dunked on.';
    b.speechShown = 0;
    b.message = `* 🚫 ${b.boss.name}에게는 자비(MERCY)가 불가능하다!!\n* 끝까지 공격(FIGHT)으로 결판을 내야 한다!`;
    b.state = 'message';
    b.nextStateAfterMsg = 'enemyTurn';
    return;
  }

  const canSpare =
    b.mercyHighlight ||
    b.turnCount >= 4 ||
    (b.phase === b.totalPhases - 1 && b.bossHp <= b.bossMaxHp * 0.4);
  if (canSpare) {
    auAudio.sfx('heal');
    b.mercyHighlight = false;
    b.state = 'spare';
    b.message = b.boss.spareText;
    b.speech = b.boss.id === 'disbelief' ? '냐하하... 역시 넌 변할 수 있었구나!' : '...고마워.';
  } else {
    auAudio.sfx('menuMove');
    b.message = `* 아직 ${b.boss.name}의 전의가 꺾이지 않았다! (4턴 이상 버티거나 체력을 줄여보자)`;
    b.state = 'message';
    b.nextStateAfterMsg = 'enemyTurn';
  }
}

export function startAuEnemyTurn(b) {
  b.state = 'enemyTurn';
  b.turnCount += 1;
  b.projectiles = [];
  b.spears = [];
  b.shieldSparks = [];
  b.boneZones = [];
  b.gasterHands = [];
  b.blasters = [];
  b.slashes = [];
  b.wallWarnings = [];
  b.platforms = [];
  b.screenFlip = false;
  b.screenAngle = 0;
  b.targetScreenAngle = 0;
  b.targetBox = null;
  b.boxOffsetX = 0;
  b.boxOffsetY = 0;
  b.targetBoxOffsetX = 0;
  b.targetBoxOffsetY = 0;
  b.liveSpeech = '';
  b.liveSpeechTimer = 0;
  b.liveSpeechShown = 0;
  b.weaponSweeps = [];
  b.bhSummons = [];
  b.patternTimer = 0;
  b.timeline = null;
  b.timelineIdx = 0;
  b.projSpeedScale = 1;
  b.boxShrink = 0;
  b.slowTimer = 0;
  b.activeVial = null;
  b.inkSummon = null;
  b.timeFreeze = 0;
  b.dodgeMotion = null;
  b.spinWheel = null;
  b.errorPopups = [];
  b.reticles = [];
  b.dataStreams = [];
  b.inkPuddles = [];
  b.zoneWarnings = [];
  b.pullForce = null;
  b.invertInputTimer = 0;
  b.staffSwing = 0;
  b.phantomActive = null;
  b.phantomTimer = 0;
  b.trioFocus = null;
  b.trioFocusTimer = 0;
  b.spawnTimer = 0.2;
  b.lastAtkSfxTime = 0;
  b.patternStep = 0;

  const list =
    b.phase >= 3 && b.boss.patternsP4
      ? b.boss.patternsP4
      : b.phase >= 2 && b.boss.patternsP3
      ? b.boss.patternsP3
      : b.phase >= 1
      ? b.boss.patternsP2
      : b.boss.patternsP1;
  const pat = list[(b.turnCount - 1) % list.length];
  b.patternId = pat;
  b.turnDuration = getVideoTurnDuration(b);
  b.turnTimer = b.turnDuration;

  // Timeline-driven pattern initializer (Disbelief Phase 1~4, Last Breath Phase 1~3, Bad Time Trio, BH Ink, Hacker VHS, etc.!)
  if (initTimelinePattern(b, pat)) {
    return;
  }

  const isBluePattern =
    pat === 'sans_opening_combo' ||
    pat === 'btt_opening_triple' ||
    pat === 'gravity_bone_hops' ||
    pat === 'gravity_slam_bones' ||
    pat === 'four_way_slam' ||
    pat === 'platform_bone_zone' ||
    pat === 'btt_bidirectional_platforms' ||
    pat === 'ulb_screen_flip';
  const isOrangePattern =
    pat === 'delta_bravery_rush' ||
    pat === 'sudden_revolver_hell' ||
    pat === 'green_chaos_wave' ||
    pat === 'agem_dual_voltage' ||
    pat === 'disbelief_spin_spear' ||
    pat === 'asgore_trident_fire';
  const prevSoulMode = b.soul.mode;
  const nextSoulMode = isBluePattern ? 'blue' : isOrangePattern ? 'orange' : 'red';
  b.soul.mode = nextSoulMode;
  b.soul.gravDir = 'down';
  b.soul.orangeDirX = 1;
  b.soul.orangeDirY = 0;
  b.soul.orangeTrail = [];
  // Keep soul centered smoothly without snapping straight to floor — let gravity pull naturally!
  b.soul.x = b.box.x + b.box.w / 2;
  b.soul.y = b.box.y + b.box.h / 2;
  b.soul.vx = 0;
  b.soul.vy = (pat === 'platform_bone_zone' || pat === 'btt_bidirectional_platforms') ? -140 : 0;
  b.soul.onGround = false;
  if (prevSoulMode !== nextSoulMode) auAudio.sfx('soulShift');

  if (pat === 'platform_bone_zone' || pat === 'btt_bidirectional_platforms') {
    const { x, y, w, h } = b.box;
    b.platforms = [
      { x: x + 24, y: y + h - 54, w: 68, h: 8, vx: 78 },
      { x: x + w - 96, y: y + h - 98, w: 68, h: 8, vx: -84 },
    ];
  }
  if (pat === 'disbelief_rotating_cross') {
    b.spinWheel = { angle: 0, speed: 1.55, radius: Math.min(b.box.w, b.box.h) * 0.42 };
  }
  if (pat === 'transcend_geometric_crisis' || pat === 'jevil_devilsknife') {
    b.spinWheel = { angle: 0, speed: pat === 'jevil_devilsknife' ? 2.0 : 1.75, radius: Math.min(b.box.w, b.box.h) * 0.44 };
    b.activeVial = pat === 'jevil_devilsknife'
      ? { id: 'JEVIL', color: '#c084fc', label: '🃏 [JEVIL] METAMORPHOSIS · 데빌스나이프!!' }
      : { id: 'GENESIS', color: '#bae6fd', label: '✦ [TRANSCEND: GENESIS] 기하학 프리즘 심판!!' };
  }
  if (pat === 'agem_dual_voltage') {
    b.activeVial = { id: 'AGEM', color: '#facc15', label: '⚡ [AGEM: JUSTICE × PATIENCE] 역박자 전압!!' };
  }
  if (pat === 'satsujinki_four_arms') {
    b.activeVial = { id: 'SATSUJINKI', color: '#dc2626', label: '🩸 [殺人鬼 · 4팔 융합] 도끼·단검·낫·증오 러시!!' };
  }
  if (pat === 'dusttrust_box_shrink' || pat === 'dustdust_shrinking_maze') {
    b.boxShrink = 0.12;
  }
  if (pat === 'ink_summon_sans' || pat === 'ink_summon_army') {
    // Ink!Sans Multi-AU Sans Summon Army: summons TWO different AU Sanses simultaneously out of Left & Right ink puddles!
    const INK_SUMMON_PAIRS = [
      [
        { id: 'classic', label: '클래식', accent: '#38bdf8', callout: '헤헤, 불러서 와줬어.' },
        { id: 'swap', label: '스왑', accent: '#22d3ee', callout: '므웨헤헤! 합류!' },
      ],
      [
        { id: 'disbelief', label: '불신', accent: '#fb923c', callout: '뼈 창으로 돕겠다!' },
        { id: 'dream', label: '드림', accent: '#facc15', callout: '희망의 별빛!' },
      ],
      [
        { id: 'fresh', label: '프레시', accent: '#ec4899', callout: 'Yo! RADICAL 협공!' },
        { id: 'dusttrust', label: '더스트트러스트', accent: '#a855f7', callout: '쌍검으로 베어주마!' },
      ],
      [
        { id: 'error', label: '에러', accent: '#3b82f6', callout: '[ERROR] 귀찮게...' },
        { id: 'hacker', label: '해커', accent: '#22c55e', callout: 'sudo 협공 실행!' },
      ],
      [
        { id: 'cross', label: '크로스', accent: '#ef4444', callout: '[OVERWRITE] 합류!' },
        { id: 'epic', label: '에픽', accent: '#a855f7', callout: '브러!! 지원 왔다!' },
      ],
      [
        { id: 'agem', label: '아젬', accent: '#facc15', callout: '전압 풀차지!!' },
        { id: 'transcend', label: '트랜샌트', accent: '#bae6fd', callout: '[GENESIS] 지원!' },
      ],
    ];
    const pairIdx = (b.turnCount - 1 + b.phase * 2) % INK_SUMMON_PAIRS.length;
    const nextIdx = (pairIdx + 1) % INK_SUMMON_PAIRS.length;
    const pair = INK_SUMMON_PAIRS[pairIdx];
    const isArmy = pat === 'ink_summon_army';
    b.turnDuration = isArmy ? 9.2 : 8.0;
    b.turnTimer = b.turnDuration;
    b.spawnTimer = 1.72;
    b.activeVial = {
      id: 'SUMMON',
      color: pair[0].accent,
      label: `🖌️💀 INK × ${pair[0].label} × ${pair[1].label} 멀티버스 소환!!`,
    };
    b.inkSummon = {
      t: 0,
      introDur: 1.65,
      slamPlayed: false,
      risePlayed: false,
      flashPlayed: false,
      isArmy,
      swapped: false,
      pair,
      nextPair: INK_SUMMON_PAIRS[nextIdx],
      splats: [],
    };
  }

  if (isBluePattern) {
    b.blackoutTimer = 0.13;
    auAudio.sfx('slam');
  } else if (pat !== 'ink_summon_sans' && pat !== 'ink_summon_army' && b.turnCount % 2 === 1) {
    b.blackoutTimer = 0.11;
  }
}

function addBlaster(b, x, y, angle, color = '#ffffff', beamColor = '#38bdf8', width = 34, charge = 0.5, rule = 'normal', hesitate = false) {
  auAudio.sfx('blasterCharge');
  b.attackPulse = Math.max(b.attackPulse || 0, 0.22);
  // Universal Anti-Undodgeable Gaster Blaster Guardrail:
  // Always >= 0.80s readable charge (>= 1.05s for Ink), capped beam width, and auto-stagger if simultaneous overlapping beams would trap the soul!
  const isInk = b.boss.id === 'ink';
  let fastCharge = hesitate
    ? Math.max(0.95, charge)
    : isInk
    ? Math.max(1.05, Math.min(1.40, charge * 1.9))
    : Math.max(0.80, Math.min(1.08, charge * 1.48));
  if (!hesitate && b.blasters.length >= 2) {
    const nearCount = b.blasters.filter((ob) => !ob.fired && Math.abs(ob.charge - fastCharge) < 0.24).length;
    if (nearCount >= 2) fastCharge += 0.28;
  }
  const spinDir = (b.blasters.length % 2 === 0 ? 1 : -1);
  b.blasters.push({
    x,
    y,
    targetX: x,
    targetY: y,
    startX: x - Math.cos(angle) * 120,
    startY: y - Math.sin(angle) * 120,
    angle,
    targetAngle: angle,
    startAngle: angle + spinDir * 1.45,
    enterT: 0,
    enterDur: isInk ? 0.30 : 0.18,
    recoil: 0,
    recoilSpd: isInk ? 300 : 480,
    color,
    beamColor,
    rule,
    hesitate,
    cancelFade: 0,
    width: Math.min(32, Math.max(22, Math.round(width * 0.86))),
    charge: fastCharge,
    maxCharge: fastCharge,
    fire: hesitate ? 0 : 0.24,
    maxFire: 0.24,
    fired: false,
  });
}

const BOSS_ATK_SFX_MAP = {
  ink: 'brushSplash',
  error: 'glitchAttack',
  fatal_error: 'glitchAttack',
  hacker: 'glitchAttack',
  error404: 'glitchAttack',
  dusttrust: 'knifeSwing',
  cross: 'knifeSwing',
  killer: 'knifeSwing',
  satsujinki: 'knifeSwing',
  roaring_knight: 'knifeSwing',
  jevil: 'knifeSwing',
  horror: 'heavyChop',
  asgore: 'heavyChop',
  undyne_undying: 'heavyChop',
  reaper: 'heavyChop',
  nightmare: 'heavyChop',
  dream: 'magicShoot',
  asriel: 'magicShoot',
  swap: 'magicShoot',
  fresh: 'magicShoot',
  mettaton_ex: 'magicShoot',
  transcend: 'magicShoot',
  omni: 'magicShoot',
  alpha: 'magicShoot',
  spamton_neo: 'magicShoot',
  green_sans: 'magicShoot',
  geno: 'glitchAttack',
  dustbelief: 'heavyChop',
  king_multiverse: 'magicShoot',
  seraphim: 'magicShoot',
};

function playBossAttackSfx(b, overrideKind = null) {
  const now = b.time || 0;
  if (now - (b.lastAtkSfxTime || 0) < 0.095) return;
  b.lastAtkSfxTime = now;
  const kind = overrideKind || BOSS_ATK_SFX_MAP[b.boss?.id] || 'boneCast';
  auAudio.sfx(kind);
}

function addSlashBeam(b, x1, y1, x2, y2, color = '#ef4444', width = 16) {
  const bid = b.boss?.id;
  const isGlitch = bid === 'error' || bid === 'fatal_error' || bid === 'hacker' || bid === 'error404';
  playBossAttackSfx(b, isGlitch ? 'glitchAttack' : 'knifeSwing');
  b.attackPulse = Math.max(b.attackPulse || 0, 0.22);
  b.slashes.push({
    x1,
    y1,
    x2,
    y2,
    color,
    width: Math.min(14, Math.max(9, Math.round(width * 0.8))),
    warn: 0.78,
    active: 0.20,
  });
}

function addGreenSpear(b, dir, speed = 155, reverse = false) {
  playBossAttackSfx(b, 'magicShoot');
  b.spears.push({
    dir,
    activeDir: dir,
    dist: 125,
    speed,
    reverse,
    reversed: false,
    swingP: 0,
    checkedShield: false,
  });
}

function triggerGravitySlam(b, side, warnDur = 0.78, thickRatio = 0.22) {
  const { w, h } = b.box;
  const safeWarn = Math.max(0.78, warnDur);
  const safeThick = Math.min(0.22, thickRatio);
  b.soul.mode = 'blue';
  b.soul.gravDir = side;
  b.soul.onGround = false;
  const spd = 680;
  if (side === 'down') b.soul.vy = spd;
  else if (side === 'up') b.soul.vy = -spd;
  else if (side === 'right') b.soul.vx = spd;
  else b.soul.vx = -spd;
  b.slamDir = side;
  b.slamTimer = 0.44;
  b.screenShake = 11;
  auAudio.sfx('slam');
  b.wallWarnings.push({
    side,
    warn: safeWarn,
    active: 0.28,
    thickness: side === 'down' || side === 'up' ? Math.round(h * safeThick) : Math.round(w * safeThick),
  });
}

/**
 * 타임라인 기반 원작 고증 패턴 시퀀스 초기화 (01. 불신 파피루스 10종 + 02. 라스트 브레스 9종!)
 * - 기존 보스 36종의 spawnPatternTick 경로에는 일절 영향 없음!
 */
function initTimelinePattern(b, pat) {
  const q = [];
  const add = (at, fn) => q.push({ at, fn });
  const setSoul = (mode, grav = 'down') => {
    const modeChanged = b.soul.mode !== mode;
    b.soul.mode = mode;
    b.soul.gravDir = grav;
    // NEVER teleport soul position when switching soul color/mode — keep smooth continuous motion!
    b.soul.x = Math.max(b.box.x + 11, Math.min(b.box.x + b.box.w - 11, b.soul.x));
    b.soul.y = Math.max(b.box.y + 11, Math.min(b.box.y + b.box.h - 11, b.soul.y));
    if (mode === 'blue') {
      const floorY = b.box.y + b.box.h - 11;
      b.soul.onGround = grav === 'down' && b.soul.y >= floorY - 2;
    } else {
      b.soul.vx = 0;
      b.soul.vy = 0;
      b.soul.onGround = false;
    }
    if (mode === 'green') b.soul.shieldDir = 'up';
    if (modeChanged) auAudio.sfx('soulShift');
  };
  const spawnTallBone = (fromLeft, rule, speed = 225) => {
    const { x, y, w, h } = b.box;
    b.projectiles.push({
      kind: 'bone',
      x: fromLeft ? x - 14 : x + w + 14,
      y: y + 6,
      w: 14,
      h: h - 12,
      vx: (fromLeft ? 1 : -1) * speed,
      vy: 0,
      color: rule === 'orange' ? '#fb923c' : rule === 'blue' ? '#38bdf8' : '#ffffff',
      rule,
    });
  };
  const spawnFloorBone = (fromLeft, bh = 38, speed = 230, col = '#ffffff', rule = 'normal') => {
    const { x, y, w, h } = b.box;
    const safeBh = Math.min(40, bh);
    b.projectiles.push({
      kind: 'bone',
      x: fromLeft ? x - 14 : x + w + 14,
      y: y + h - safeBh,
      w: 14,
      h: safeBh,
      vx: (fromLeft ? 1 : -1) * speed,
      vy: 0,
      color: col,
      rule,
    });
  };

  // ==================== 01. DISBELIEF PAPYRUS (10 FLAMESATGAMES-FAITHFUL TIMELINE PATTERNS, PHASE 1 ~ 4) ====================
  const spawnRotBone = (ox, oy, vx, vy, len = 34, col = '#ffffff', rule = 'normal', spin = 8.5) => {
    b.staffSwing = Math.max(b.staffSwing || 0, 0.28);
    b.attackPulse = Math.max(b.attackPulse || 0, 0.2);
    b.projectiles.push({
      kind: 'rot_bone',
      x: ox,
      y: oy,
      vx,
      vy,
      len,
      angle: Math.atan2(vy, vx),
      spin,
      color: col,
      rule,
    });
  };
  const pulsePhantom = (who, dur = 0.75) => {
    b.phantomActive = who;
    b.phantomTimer = dur;
  };
  const sayLive = (text, dur = 2.1) => {
    b.liveSpeech = text;
    b.liveSpeechTimer = dur;
    b.liveSpeechShown = 0;
  };
  const addSweep = (kind, x1, y1, x2, y2, color = '#ef4444', dur = 0.42) => {
    b.weaponSweeps.push({ kind, x1, y1, x2, y2, color, t: 0, dur });
  };
  const summonBH = (id, name, side = 1, accent = '#eab308', dur = 2.2, phase = 0) => {
    auAudio.sfx('slam');
    b.bhSummons.push({ id, name, side, accent, t: 0, dur, phase });
  };
  const spawnSineBonePair = (fromLeft, gapCenterFrac, gapH = 84, speed = 235, col = '#ffffff') => {
    const { x, y, w, h } = b.box;
    const safeGap = Math.max(84, gapH);
    const gapY = y + Math.max(18, Math.min(h - safeGap - 18, Math.round(h * gapCenterFrac - safeGap / 2)));
    const topH = Math.max(10, gapY - y);
    const botY = gapY + safeGap;
    const botH = Math.max(10, y + h - botY);
    const ox = fromLeft ? x - 14 : x + w + 14;
    const vx = (fromLeft ? 1 : -1) * speed;
    b.projectiles.push({ kind: 'bone', x: ox, y, w: 13, h: topH, vx, vy: 0, color: col, rule: 'normal' });
    b.projectiles.push({ kind: 'bone', x: ox, y: botY, w: 13, h: botH, vx, vy: 0, color: col, rule: 'normal' });
  };

  if (pat === 'disbelief_p1_block_opener') {
    // FlamesAtGames Disbelief Phase 1 Authentic Opener (두델파 한글번역 고증!):
    // Blue Soul Slam -> Sine-Wave Bone Corridor -> Orange/Blue Wall Checks -> REAL Hesitant Gaster Blaster trembles & cancels ("...아니! 블래스터는 너무 과해!") -> Rotating Bone Cross!
    b.targetBox = { w: 410, h: 175 };
    b.turnDuration = 7.2;
    b.turnTimer = 7.2;
    setSoul('blue', 'down');
    add(0.08, () => {
      sayLive('정말 미안해...\n난 널 다치게 하고 싶지 않아...', 2.4);
      b.staffSwing = 0.36;
      triggerGravitySlam(b, 'down', 0.56, 0.24);
    });
    // Authentic Undertale rising & falling paired sine-wave bone corridor!
    for (let i = 0; i < 6; i++) {
      add(0.88 + i * 0.32, () => {
        b.staffSwing = 0.2;
        const frac = 0.52 + Math.sin(i * 0.95) * 0.22;
        spawnSineBonePair(false, frac, 76, 245, '#ffffff');
      });
    }
    add(2.85, () => {
      setSoul('red');
      sayLive('주황 뼈는 움직이고,\n파란 뼈에선 멈춰, 인간!', 1.8);
      spawnTallBone(true, 'orange', 235);
      b.staffSwing = 0.3;
    });
    add(3.45, () => { spawnTallBone(false, 'blue', 235); b.staffSwing = 0.3; });
    // ICONIC FlamesAtGames P1 REAL HESITANT GASTER BLASTER -> swoops in, trembles, cancels & dissolves WITHOUT firing!
    add(4.05, () => {
      const { x, y, w } = b.box;
      addBlaster(b, x + w * 0.5, y - 42, Math.PI / 2, '#ffffff', '#fb923c', 40, 1.05, 'normal', true);
      sayLive('...아니! 블래스터는 너무 과해!\n내 방식대로 승부하겠다!', 2.6);
      b.activeVial = { id: 'HESITATE', color: '#fb923c', label: '🦴 파피루스가 가스터 블래스터를 주저하며 취소했다!!' };
    });
    add(5.05, () => {
      const { x, y, w } = b.box;
      b.spinWheel = { angle: 0, speed: 1.65, radius: Math.min(b.box.w, b.box.h) * 0.42 };
      for (let k = -1; k <= 1; k++) {
        const a = Math.PI / 2 + k * 0.42;
        spawnRotBone(x + w * 0.25, y - 12, Math.cos(a) * 185, Math.sin(a) * 185, 32, '#fb923c', 'orange', 9);
        spawnRotBone(x + w * 0.75, y - 12, Math.cos(a) * 185, Math.sin(a) * 185, 32, '#38bdf8', 'blue', -9);
      }
    });
  } else if (pat === 'disbelief_p1_color_corridor') {
    // Undulating Paired Sine-Wave Bone Corridor + Tall Blue/Orange Checks + Live Speech!
    b.targetBox = { w: 430, h: 170 };
    b.turnDuration = 6.6;
    b.turnTimer = 6.6;
    setSoul('blue', 'down');
    add(0.08, () => sayLive('난 이게 네 마지막 퍼즐이\n되길 원하지 않았어...', 2.6));
    for (let i = 0; i < 12; i++) {
      add(0.25 + i * 0.44, () => {
        b.staffSwing = 0.22;
        if (i % 4 === 3) {
          const isOrange = i % 8 === 3;
          spawnTallBone(false, isOrange ? 'orange' : 'blue', 245);
        } else {
          const frac = 0.56 + Math.sin(i * 0.85) * 0.22;
          spawnSineBonePair(false, frac, 74, 250, '#ffffff');
        }
        if (i === 5) {
          sayLive('모두에게는 두 번째 기회가\n주어져야 해... 샌즈에게도.', 2.4);
        }
      });
    }
  } else if (pat === 'disbelief_p1_cross_blaster') {
    // Rotating Bone Cross + Real Spinning Pixel Bones + Hesitant Blaster -> Orange/Blue Follow-Up!
    b.targetBox = { w: 260, h: 220 };
    b.turnDuration = 6.6;
    b.turnTimer = 6.6;
    setSoul('red');
    add(0.1, () => {
      sayLive('샌즈가 여기에 있었다면\n뭐라고 했을까...', 2.5);
      b.spinWheel = { angle: 0, speed: 1.5, radius: Math.min(b.box.w, b.box.h) * 0.36 };
    });
    const fireCornerBones = (offset) => {
      const { x, y, w, h } = b.box;
      const corners = [[x - 10, y - 10], [x + w + 10, y - 10], [x - 10, y + h + 10], [x + w + 10, y + h + 10]];
      corners.forEach(([ox, oy], idx) => {
        const ang = Math.atan2(b.soul.y - oy, b.soul.x - ox) + offset;
        spawnRotBone(ox, oy, Math.cos(ang) * 205, Math.sin(ang) * 205, 34, idx % 2 === 0 ? '#fb923c' : '#ffffff', 'normal', idx % 2 === 0 ? 10 : -10);
      });
    };
    add(0.6, () => {
      const { x, y, w, h } = b.box;
      addBlaster(b, x - 34, y - 34, Math.atan2(h, w), '#ffffff', '#fb923c', 30, 0.95, 'normal', true);
      addBlaster(b, x + w + 34, y - 34, Math.atan2(h, -w), '#ffffff', '#fb923c', 30, 0.95, 'normal', true);
    });
    add(1.6, () => fireCornerBones(0));
    add(2.5, () => {
      sayLive('그래도... 멈출 순 없어!!', 2.2);
      const { x, y, w, h } = b.box;
      addBlaster(b, x + w / 2, y - 36, Math.PI / 2, '#ffffff', '#38bdf8', 28, 0.56, 'blue');
      addBlaster(b, x - 36, y + h / 2, 0, '#ffffff', '#fb923c', 28, 0.56, 'orange');
    });
    add(3.5, () => fireCornerBones(0.12));
    add(4.6, () => {
      const { x, y, w, h } = b.box;
      addBlaster(b, x - 32, y - 32, Math.atan2(h, w), '#ffffff', '#fb923c', 28, 0.52, 'orange');
      addBlaster(b, x + w + 32, y - 32, Math.atan2(h, -w), '#ffffff', '#38bdf8', 28, 0.52, 'blue');
    });
  } else if (pat === 'disbelief_p2_broken_barrage') {
    // Phase 2 (Megalo Strike Back): Box physically shifts Left <-> Right + Real Unhesitating Orange/White Blasters + Broken Spinning Bones!
    b.targetBox = { w: 245, h: 215 };
    b.turnDuration = 6.8;
    b.turnTimer = 6.8;
    setSoul('red');
    add(0.08, () => sayLive('이제 끝이야.\n더 이상의 게임도,\n퍼즐도 없어!!', 2.6));
    b.activeVial = { id: 'BROKEN_BONES', color: '#fb923c', label: '⚔️ [PHASE 2: MEGALO STRIKE BACK] 박스 이동 & 부러진 쌍뼈 폭풍!!' };
    add(1.2, () => { b.targetBoxOffsetX = -62; b.targetBox = { w: 215, h: 200 }; });
    add(2.8, () => { b.targetBoxOffsetX = 62; b.targetBox = { w: 200, h: 195 }; });
    add(4.4, () => { b.targetBoxOffsetX = 0; b.targetBox = { w: 235, h: 205 }; });
    for (let i = 0; i < 16; i++) {
      add(0.2 + i * 0.34, () => {
        const { x, y, w, h } = b.box;
        const side = i % 4;
        const ox = side === 0 ? x - 14 : side === 1 ? x + w + 14 : x + 16 + ((i * 53) % Math.max(20, w - 32));
        const oy = side === 2 ? y - 14 : side === 3 ? y + h + 14 : y + 16 + ((i * 41) % Math.max(20, h - 32));
        const ang = Math.atan2(b.soul.y - oy, b.soul.x - ox);
        spawnRotBone(ox, oy, Math.cos(ang) * 245, Math.sin(ang) * 245, 30, i % 2 === 0 ? '#fb923c' : '#ffffff', 'normal', i % 2 === 0 ? 12 : -12);
      });
    }
    for (let k = 0; k < 4; k++) {
      add(1.1 + k * 1.3, () => {
        const { x, y, w, h } = b.box;
        // Phase 2 NO MORE HESITATION: real Gaster Blasters fire!
        if (k % 2 === 0) addBlaster(b, x - 38, b.soul.y, 0, '#ffffff', '#fb923c', 30, 0.52);
        else addBlaster(b, b.soul.x, y - 38, Math.PI / 2, '#ffffff', '#ffffff', 30, 0.52);
      });
    }
  } else if (pat === 'disbelief_p2_platform_inferno') {
    // 3 Moving Platforms + Floor Spikes + Shifting Box + Authentic Color-Coded ORANGE (move!) / BLUE (stop!) Gaster Blasters!
    b.targetBox = { w: 430, h: 195 };
    b.turnDuration = 7.0;
    b.turnTimer = 7.0;
    setSoul('blue', 'down');
    if (b.soul.y > b.box.y + b.box.h - 68) b.soul.vy = -210;
    b.soul.onGround = false;
    add(0.08, () => sayLive('1페이즈에서 날 믿는 걸\n멈추지 말았어야 했어!!', 2.6));
    b.activeVial = { id: 'COLOR_BLASTERS', color: '#fb923c', label: '🔥 [PHASE 2] 주황(이동)·파랑(정지) 컬러 블래스터!!' };
    add(0.05, () => {
      const { x, y, w, h } = b.box;
      b.platforms = [
        { x: x + 22, y: y + h - 54, w: 74, h: 8, vx: 82 },
        { x: x + w / 2 - 37, y: y + h - 98, w: 74, h: 8, vx: -86 },
        { x: x + w - 98, y: y + h - 62, w: 74, h: 8, vx: 76 },
      ];
    });
    add(0.95, () => {
      b.wallWarnings.push({ side: 'down', warn: 0.65, active: 5.0, thickness: 26 });
    });
    for (let i = 0; i < 6; i++) {
      add(1.3 + i * 0.85, () => {
        b.staffSwing = 0.28;
        b.targetBoxOffsetX = i % 2 === 0 ? -24 : 24;
        const { x, y, w } = b.box;
        const fromL = i % 2 === 0;
        const isOrange = i % 2 === 0;
        const bx0 = fromL ? x - 34 : x + w + 34;
        const by0 = Math.max(y + 24, Math.min(y + 115, b.soul.y));
        addBlaster(b, bx0, by0, fromL ? 0 : Math.PI, '#ffffff', isOrange ? '#fb923c' : '#38bdf8', 32, 0.56, isOrange ? 'orange' : 'blue');
      });
    }
  } else if (pat === 'disbelief_p2_four_slam_combo') {
    b.targetBox = { w: 240, h: 240 };
    b.turnDuration = 6.8;
    b.turnTimer = 6.8;
    setSoul('blue', 'down');
    add(0.08, () => sayLive('내 부러진 뼈의 분노를\n온몸으로 받아라!!', 2.4));
    const dirs = ['down', 'right', 'up', 'left', 'down', 'up'];
    dirs.forEach((dir, idx) => {
      add(0.2 + idx * 1.0, () => {
        b.staffSwing = 0.34;
        b.targetBoxOffsetX = dir === 'right' ? 32 : dir === 'left' ? -32 : 0;
        b.targetBoxOffsetY = dir === 'down' ? 14 : dir === 'up' ? -14 : 0;
        triggerGravitySlam(b, dir, 0.54, 0.25);
        spawnTallBone(idx % 2 === 0, idx % 3 === 0 ? 'orange' : 'blue', 245);
        if (idx % 2 === 1) {
          const { x, y, w } = b.box;
          spawnRotBone(x + w / 2, y - 10, (idx % 4 === 1 ? 1 : -1) * 120, 210, 32, '#ffffff', 'normal', 11);
        }
      });
    });
  } else if (pat === 'disbelief_p3_undyne_green_spears') {
    b.targetBox = { w: 150, h: 150 };
    b.turnDuration = 7.4;
    b.turnTimer = 7.4;
    setSoul('green');
    b.activeVial = { id: 'BACKBONE', color: '#22c55e', label: '💚 [PHASE 3: BACKBONE] 언다인 환각 — 초록 영혼 창 방어전!!' };
    const seq = [
      { at: 0.4, d: 'up', rev: false, spd: 155 },
      { at: 0.95, d: 'right', rev: false, spd: 160 },
      { at: 1.5, d: 'down', rev: false, spd: 160 },
      { at: 2.05, d: 'left', rev: true, spd: 155 },
      { at: 2.75, d: 'up', rev: true, spd: 160 },
      { at: 3.45, d: 'left', rev: false, spd: 170 },
      { at: 3.95, d: 'right', rev: true, spd: 165 },
      { at: 4.65, d: 'down', rev: false, spd: 175 },
      { at: 5.15, d: 'up', rev: false, spd: 175 },
      { at: 5.65, d: 'down', rev: true, spd: 170 },
    ];
    for (const item of seq) {
      add(item.at, () => {
        pulsePhantom('undyne', 0.55);
        addGreenSpear(b, item.d, item.spd, item.rev);
      });
    }
  } else if (pat === 'disbelief_p3_sans_bone_zone') {
    b.targetBox = { w: 370, h: 180 };
    b.turnDuration = 6.8;
    b.turnTimer = 6.8;
    setSoul('blue', 'down');
    b.activeVial = { id: 'SANS_PHANTOM', color: '#38bdf8', label: '💀 [PHASE 3: BACKBONE] 샌즈 환각 — 본 존 & 6연속 블래스터!!' };
    add(0.25, () => {
      pulsePhantom('sans', 0.9);
      const { x, y, w, h } = b.box;
      b.boneZones.push({ x, y: y + h - 54, w: w * 0.55, h: 54, warn: 0.7, active: 0.75, color: '#ffffff' });
    });
    add(1.6, () => {
      pulsePhantom('sans', 0.9);
      const { x, y, w, h } = b.box;
      b.boneZones.push({ x: x + w * 0.45, y: y + h - 54, w: w * 0.55, h: 54, warn: 0.7, active: 0.75, color: '#38bdf8' });
    });
    add(3.0, () => {
      pulsePhantom('sans', 0.9);
      const { x, y, w, h } = b.box;
      b.boneZones.push({ x, y, w: 68, h, warn: 0.7, active: 0.75, color: '#ffffff' });
    });
    for (let i = 0; i < 6; i++) {
      add(1.0 + i * 0.85, () => {
        pulsePhantom('sans', 0.5);
        const { x, y, w } = b.box;
        const bx0 = x + 30 + ((i * 77) % Math.max(40, w - 60));
        addBlaster(b, bx0, y - 36, Math.atan2(b.soul.y - (y - 36), b.soul.x - bx0), '#ffffff', '#38bdf8', 26, 0.52);
      });
    }
  } else if (pat === 'disbelief_p3_backbone_finale') {
    b.targetBox = { w: 150, h: 150 };
    b.turnDuration = 7.2;
    b.turnTimer = 7.2;
    setSoul('green');
    b.activeVial = { id: 'TRIO_BACKBONE', color: '#fb923c', label: '🔥 [BACKBONE FINALE] 언다인 → 샌즈 → 파피루스 3단 합동!!' };
    add(0.35, () => { pulsePhantom('undyne', 0.6); addGreenSpear(b, 'up', 165, false); });
    add(0.85, () => { pulsePhantom('undyne', 0.6); addGreenSpear(b, 'right', 165, true); });
    add(1.5, () => { pulsePhantom('undyne', 0.6); addGreenSpear(b, 'left', 170, false); });
    add(1.95, () => { pulsePhantom('undyne', 0.6); addGreenSpear(b, 'down', 170, true); });
    add(2.6, () => {
      pulsePhantom('sans', 1.4);
      b.spears = [];
      b.targetBox = { w: 340, h: 185 };
      triggerGravitySlam(b, 'down', 0.55, 0.28);
    });
    add(3.35, () => { pulsePhantom('sans', 0.9); triggerGravitySlam(b, 'left', 0.52, 0.24); });
    add(4.2, () => {
      pulsePhantom('both', 2.8);
      setSoul('red');
      b.staffSwing = 0.4;
      b.spinWheel = { angle: 0, speed: 1.75, radius: Math.min(b.box.w, b.box.h) * 0.42 };
      const { x, y, w, h } = b.box;
      addBlaster(b, x - 32, y - 32, Math.atan2(h, w), '#ffffff', '#fb923c', 28, 0.52);
      addBlaster(b, x + w + 32, y - 32, Math.atan2(h, -w), '#ffffff', '#38bdf8', 28, 0.52);
      spawnRotBone(x - 10, y + h / 2, 210, 0, 34, '#fb923c', 'orange', 10);
      spawnRotBone(x + w + 10, y + h / 2, -210, 0, 34, '#38bdf8', 'blue', -10);
    });
    add(5.35, () => {
      const { x, y, w, h } = b.box;
      addBlaster(b, x + w / 2, y - 34, Math.PI / 2, '#ffffff', '#fb923c', 28, 0.52);
      addBlaster(b, x - 34, y + h / 2, 0, '#ffffff', '#fb923c', 28, 0.52);
    });
  } else if (pat === 'disbelief_p4_desperation') {
    b.targetBox = { w: 280, h: 180 };
    b.turnDuration = 6.5;
    b.turnTimer = 6.5;
    setSoul('red');
    b.activeVial = { id: 'FINAL_CHANCE', color: '#fde047', label: '💛 [PHASE 4: FINAL CHANCE] 최후의 반격 — 점점 느려진다...' };
    for (let i = 0; i < 12; i++) {
      add(0.25 + i * 0.38, () => {
        const { x, y, w, h } = b.box;
        const gapY = y + 26 + Math.sin(i * 0.65) * 28 + (h - 110) * 0.45;
        const gapH = 66;
        b.projectiles.push({ kind: 'bone', x: x + w + 10, y, w: 14, h: Math.max(12, gapY - y), vx: -220, vy: 0, color: '#ffffff', rule: 'normal' });
        b.projectiles.push({ kind: 'bone', x: x + w + 10, y: gapY + gapH, w: 14, h: Math.max(12, y + h - (gapY + gapH)), vx: -220, vy: 0, color: '#ffffff', rule: 'normal' });
        if (i % 3 === 1) spawnRotBone(x + w + 12, gapY + gapH / 2, -190, 0, 28, '#fb923c', 'orange', 7);
      });
    }
    add(4.8, () => { b.projSpeedScale = 0.55; });
    add(5.3, () => { b.projSpeedScale = 0.25; });
    add(5.8, () => { b.projSpeedScale = 0.05; });
  }

  // ==================== 02. LAST BREATH SANS (9 TIMELINE PATTERNS, PHASE 1 ~ 3) ====================
  else if (pat === 'ulb_p1_opening_slacker') {
    b.targetBox = { w: 360, h: 170 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('blue', 'down');
    add(0.08, () => triggerGravitySlam(b, 'down', 0.55, 0.28));
    add(1.0, () => { setSoul('red'); });
    for (let i = 0; i < 5; i++) {
      add(1.05 + i * 0.42, () => spawnTallBone(i % 2 === 0, i % 2 === 0 ? 'orange' : 'blue', 245));
    }
    add(3.25, () => {
      const { x, y, w, h } = b.box;
      addBlaster(b, x - 34, y - 34, Math.atan2(h, w), '#ffffff', '#38bdf8', 30, 0.48);
      addBlaster(b, x + w + 34, y - 34, Math.atan2(h, -w), '#ffffff', '#38bdf8', 30, 0.48);
    });
    add(4.25, () => {
      const { x, y, w, h } = b.box;
      addBlaster(b, x + w / 2, y - 36, Math.PI / 2, '#ffffff', '#38bdf8', 32, 0.46);
      addBlaster(b, x - 36, y + h / 2, 0, '#ffffff', '#38bdf8', 32, 0.46);
    });
  } else if (pat === 'ulb_p1_menu_bone_pressure') {
    b.targetBox = { w: 420, h: 160 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('blue', 'down');
    for (let i = 0; i < 11; i++) {
      add(0.2 + i * 0.48, () => {
        const bh = 34 + (i % 3) * 11;
        spawnFloorBone(i % 2 === 1, bh, 250, '#ffffff', 'normal');
        if (i % 3 === 2) {
          const { x, y, w } = b.box;
          b.projectiles.push({ kind: 'bone', x: x + w + 10, y: y + 4, w: 14, h: 46, vx: -235, vy: 0, color: '#38bdf8', rule: 'blue' });
        }
      });
    }
  } else if (pat === 'ulb_p1_karma_corridor') {
    b.targetBox = { w: 260, h: 200 };
    b.turnDuration = 6.0;
    b.turnTimer = 6.0;
    setSoul('red');
    for (let i = 0; i < 9; i++) {
      add(0.2 + i * 0.55, () => {
        const { x, y, w, h } = b.box;
        const fromL = i % 2 === 0;
        const topH = 38 + ((i * 29) % Math.max(30, h - 110));
        b.projectiles.push({ kind: 'bone', x: fromL ? x - 14 : x + w + 14, y, w: 14, h: topH, vx: (fromL ? 1 : -1) * 230, vy: 0, color: '#ffffff', rule: 'normal' });
        b.projectiles.push({ kind: 'bone', x: fromL ? x - 14 : x + w + 14, y: y + topH + 68, w: 14, h: Math.max(12, h - topH - 68), vx: (fromL ? 1 : -1) * 230, vy: 0, color: '#ffffff', rule: 'normal' });
      });
    }
    for (let k = 0; k < 4; k++) {
      add(1.1 + k * 1.15, () => {
        const { x, y, w } = b.box;
        const bx0 = k % 2 === 0 ? x - 34 : x + w + 34;
        addBlaster(b, bx0, y - 28, Math.atan2(b.soul.y - (y - 28), b.soul.x - bx0), '#ffffff', '#38bdf8', 26, 0.50);
      });
    }
  } else if (pat === 'ulb_p2_screen_tilt_blaster') {
    b.targetBox = { w: 240, h: 220 };
    b.turnDuration = 6.8;
    b.turnTimer = 6.8;
    setSoul('blue', 'down');
    // 0.0s: Tilt screen 90° clockwise + slam to right wall!
    add(0.15, () => {
      b.targetScreenAngle = 90;
      b.flashTimer = 0.12;
      triggerGravitySlam(b, 'right', 0.58, 0.22);
    });
    for (let i = 0; i < 4; i++) {
      add(0.85 + i * 0.56, () => {
        const { x, y, w, h } = b.box;
        b.projectiles.push({ kind: 'bone', x: x + w - 42, y: y - 14, w: 42, h: 14, vx: 0, vy: 245, color: '#ffffff', rule: 'normal' });
        const bx0 = x - 36;
        const by0 = y + 32 + ((i * 49) % Math.max(30, h - 64));
        addBlaster(b, bx0, by0, Math.atan2(b.soul.y - by0, b.soul.x - bx0), '#ffffff', i % 2 === 0 ? '#fb923c' : '#38bdf8', 26, 0.52);
      });
    }
    // 3.2s: Flip to 180° upside-down + slam upward + falling ceiling bones!
    add(3.2, () => {
      b.targetScreenAngle = 180;
      b.flashTimer = 0.14;
      triggerGravitySlam(b, 'up', 0.56, 0.24);
    });
    for (let i = 0; i < 5; i++) {
      add(3.85 + i * 0.48, () => {
        const { x, y, w } = b.box;
        b.projectiles.push({ kind: 'bone', x: x + 16 + ((i * 53) % Math.max(24, w - 32)), y: y + b.box.h + 10, w: 12, h: 38, vx: 0, vy: -245, color: '#38bdf8', rule: 'normal' });
      });
    }
  } else if (pat === 'ulb_p2_bone_block_barrage') {
    b.targetBox = { w: 220, h: 220 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    // 3-hit white/blue/orange slash beam combo -> radial spinning bone orbs!
    add(0.3, () => { const { x, y, w, h } = b.box; addSlashBeam(b, x, y, x + w, y + h, '#ffffff', 16); });
    add(0.95, () => { const { x, y, w, h } = b.box; addSlashBeam(b, x + w, y, x, y + h, '#38bdf8', 16); });
    add(1.6, () => { const { x, y, w, h } = b.box; addSlashBeam(b, x, y + h / 2, x + w, y + h / 2, '#fb923c', 16); });
    for (let i = 0; i < 9; i++) {
      add(2.2 + i * 0.42, () => {
        const { x, y, w, h } = b.box;
        const ang = i * 0.72;
        const ox = x + w / 2 + Math.cos(ang) * (w * 0.62);
        const oy = y + h / 2 + Math.sin(ang) * (h * 0.62);
        const toSoul = Math.atan2(b.soul.y - oy, b.soul.x - ox);
        b.projectiles.push({ kind: 'orb', x: ox, y: oy, r: 7, vx: Math.cos(toSoul) * 225, vy: Math.sin(toSoul) * 225, color: i % 2 === 0 ? '#38bdf8' : '#ffffff', rule: 'normal' });
      });
    }
  } else if (pat === 'ulb_p2_gravity_slam_storm') {
    b.targetBox = { w: 230, h: 230 };
    b.turnDuration = 6.4;
    b.turnTimer = 6.4;
    setSoul('blue', 'down');
    const dirs = ['down', 'left', 'up', 'right', 'down', 'right'];
    dirs.forEach((dir, idx) => {
      add(0.15 + idx * 0.92, () => {
        triggerGravitySlam(b, dir, 0.52, 0.24);
        if (idx % 2 === 1) {
          const { x, y, w, h } = b.box;
          addBlaster(b, x - 32, y - 32, Math.atan2(h, w), '#ffffff', '#38bdf8', 26, 0.50);
          addBlaster(b, x + w + 32, y - 32, Math.atan2(h, -w), '#ffffff', '#38bdf8', 26, 0.50);
        }
      });
    });
  } else if (pat === 'ulb_p3_gaster_hands_wingdings') {
    b.targetBox = { w: 260, h: 210 };
    b.turnDuration = 7.4;
    b.turnTimer = 7.4;
    setSoul('red');
    b.activeVial = { id: 'GASTER_HANDS', color: '#a855f7', label: '✋ [PHASE 3] W.D. 가스터 양손 레이저 & 윙딩 탄막!!' };
    const glyphs = ['☠', '✋', '✡', '💣', '💧'];
    add(0.05, () => {
      const { x, y, w, h } = b.box;
      b.gasterHands = [
        { x: x - 56, y: y + 36, tx: x - 44, ty: y + 40, side: 'left', glow: 0.4, ttl: 7.4 },
        { x: x + w + 56, y: y + h - 36, tx: x + w + 44, ty: y + h - 40, side: 'right', glow: 0.4, ttl: 7.4 },
      ];
    });
    for (let i = 0; i < 6; i++) {
      add(0.55 + i * 1.05, () => {
        const { x, y, w, h } = b.box;
        const leftH = b.gasterHands[0];
        const rightH = b.gasterHands[1];
        const ny1 = y + 28 + ((i * 57) % Math.max(30, h - 56));
        const ny2 = y + h - 28 - ((i * 43) % Math.max(30, h - 56));
        if (leftH) {
          leftH.ty = ny1;
          leftH.glow = 0.5;
          addSlashBeam(b, x - 34, ny1, x + w + 12, ny1, '#a855f7', 16);
          for (let k = -1; k <= 1; k++) {
            const a = k * 0.28;
            b.projectiles.push({ kind: 'wingding', glyph: glyphs[(i + k + 5) % glyphs.length], x: x + 4, y: ny1, r: 8, vx: Math.cos(a) * 185, vy: Math.sin(a) * 185, color: '#e9d5ff', rule: 'normal' });
          }
        }
        if (rightH && i % 2 === 1) {
          rightH.ty = ny2;
          rightH.glow = 0.5;
          const sx = x + 28 + ((i * 61) % Math.max(30, w - 56));
          addSlashBeam(b, sx, y - 10, sx, y + h + 10, '#38bdf8', 16);
          for (let k = -1; k <= 1; k++) {
            const a = Math.PI + k * 0.28;
            b.projectiles.push({ kind: 'wingding', glyph: glyphs[(i + k + 3) % glyphs.length], x: x + w - 4, y: ny2, r: 8, vx: Math.cos(a) * 185, vy: Math.sin(a) * 185, color: '#7dd3fc', rule: 'normal' });
          }
        }
      });
    }
  } else if (pat === 'ulb_p3_spin_screen_hell') {
    b.targetBox = { w: 215, h: 215 };
    b.turnDuration = 7.4;
    b.turnTimer = 7.4;
    setSoul('red');
    const angles = [0, 90, 180, 270, 0];
    angles.forEach((deg, idx) => {
      add(idx * 1.3, () => {
        b.targetScreenAngle = deg;
        if (idx > 0) {
          b.flashTimer = 0.1;
          auAudio.sfx('glitch');
        }
      });
    });
    for (let i = 0; i < 14; i++) {
      add(0.35 + i * 0.44, () => {
        const { x, y, w, h } = b.box;
        const cx = x + w / 2;
        const cy = y + h / 2;
        const ang = (i * Math.PI) / 4;
        const rx = cx + Math.cos(ang) * (w * 0.68);
        const ry = cy + Math.sin(ang) * (h * 0.68);
        addBlaster(b, rx, ry, ang + Math.PI, '#ffffff', i % 2 === 0 ? '#38bdf8' : '#a855f7', 28, 0.46);
      });
    }
  } else if (pat === 'ulb_p3_final_breath') {
    b.targetBox = { w: 380, h: 180 };
    b.turnDuration = 7.2;
    b.turnTimer = 7.2;
    setSoul('blue', 'down');
    if (b.soul.y > b.box.y + b.box.h - 68) b.soul.vy = -210;
    b.soul.onGround = false;
    add(0.05, () => {
      const { x, y, w, h } = b.box;
      b.platforms = [
        { x: x + 26, y: y + h - 54, w: 72, h: 8, vx: 82 },
        { x: x + w - 98, y: y + h - 98, w: 72, h: 8, vx: -86 },
      ];
    });
    for (let i = 0; i < 8; i++) {
      add(0.25 + i * 0.45, () => {
        spawnFloorBone(i % 2 === 0, 32, 240, '#ffffff', 'normal');
        if (i % 2 === 1) spawnTallBone(i % 4 === 1, i % 4 === 1 ? 'orange' : 'blue', 230);
      });
    }
    add(4.4, () => {
      b.platforms = [];
      setSoul('red');
      b.targetBox = { w: 260, h: 190 };
    });
    add(4.9, () => {
      const { x, y, w } = b.box;
      addBlaster(b, x + w * 0.25, y - 38, Math.PI / 2, '#ffffff', '#38bdf8', 38, 0.56);
      addBlaster(b, x + w * 0.75, y - 38, Math.PI / 2, '#ffffff', '#a855f7', 38, 0.56);
    });
    add(6.6, () => {
      b.blackoutTimer = 0.24;
    });
  // ==================== 03. BAD TIME TRIO (UNDERTALE ANIMATION — 5 CHOREOGRAPHED TIMELINES) ====================
  } else if (pat === 'btt_p1_triple_opener') {
    b.targetBox = { w: 380, h: 180 };
    b.turnDuration = 6.4;
    b.turnTimer = 6.4;
    setSoul('blue', 'down');
    const setTrio = (who, dur = 1.1) => { b.trioFocus = who; b.trioFocusTimer = dur; };
    add(0.05, () => {
      setTrio('sans', 1.05);
      sayLive('샌즈: "헤헤~ 먼저 내가\n가볍게 몸 좀 풀어줄게!"', 1.15);
      b.targetBoxOffsetY = 12;
      b.activeVial = { id: 'BTT_SANS', color: '#38bdf8', label: '💀 [클래식 샌즈] 장난스러운 중력 슬램 & 바닥 뼈!!' };
      triggerGravitySlam(b, 'down', 0.52, 0.22);
    });
    for (let i = 0; i < 3; i++) {
      add(0.45 + i * 0.24, () => spawnFloorBone(i % 2 === 0, 34, 240, '#ffffff', 'normal'));
    }
    add(1.15, () => {
      setSoul('red');
      b.targetBoxOffsetY = 0;
      setTrio('papyrus', 1.1);
      sayLive('파피루스: "후우~ 담배 한 대 물고\n주황·파랑 뼈 던져줄게, 헤."', 1.15);
      b.activeVial = { id: 'BTT_PAPS', color: '#fb923c', label: '🚬 [스왑 파피루스] 담배 연기 & 주황·파랑 교차 뼈!!' };
      spawnTallBone(true, 'orange', 250);
    });
    add(1.65, () => spawnTallBone(false, 'blue', 250));
    add(2.25, () => {
      setTrio('chara', 1.25);
      sayLive('차라: "어디 얼마나 잘 피하나\n구경 좀 해볼까~ =)"', 1.25);
      b.activeVial = { id: 'BTT_CHARA', color: '#ef4444', label: '🔪 [스토리시프트 차라] 붉은 거대 나이프 X자 참격!!' };
      const { x, y, w, h } = b.box;
      addSweep('knife', x - 26, y - 22, x + w + 26, y + h + 22, '#ef4444', 0.42);
      addSweep('knife', x + w + 26, y - 22, x - 26, y + h + 22, '#f43f5e', 0.42);
      addSlashBeam(b, x - 16, y - 16, x + w + 16, y + h + 16, '#ef4444', 18);
      addSlashBeam(b, x + w + 16, y - 16, x - 16, y + h + 16, '#ef4444', 18);
    });
    add(2.9, () => {
      const { x, y, w, h } = b.box;
      addSweep('knife', x - 24, y + h / 2, x + w + 24, y + h / 2, '#f43f5e', 0.38);
      addSlashBeam(b, x - 16, y + h / 2, x + w + 16, y + h / 2, '#f43f5e', 18);
      addSlashBeam(b, x + w / 2, y - 16, x + w / 2, y + h + 16, '#f43f5e', 18);
    });
    add(3.6, () => {
      setTrio('all', 2.4);
      sayLive('트리오: "세 배의 위협이다!!\n[TRIPLE THE THREAT!!]"', 2.2);
      b.activeVial = { id: 'BTT_ALL', color: '#f43f5e', label: '🔥 [TRIPLE THE THREAT!!] 3인 동시 합동 블래스터!!' };
      const { x, y, w, h } = b.box;
      addBlaster(b, x - 44, y + h * 0.25, 0, '#ffffff', '#fb923c', 32, 0.56);
      addBlaster(b, x + w / 2, y - 44, Math.PI / 2, '#ffffff', '#38bdf8', 34, 0.56);
      addBlaster(b, x + w + 44, y + h * 0.75, Math.PI, '#ffffff', '#ef4444', 32, 0.56);
    });
    add(4.8, () => {
      const { x, y, w, h } = b.box;
      addBlaster(b, x + w * 0.25, y - 42, Math.PI / 2, '#ffffff', '#fb923c', 30, 0.5);
      addBlaster(b, x + w * 0.75, y - 42, Math.PI / 2, '#ffffff', '#ef4444', 30, 0.5);
      spawnRotBone(x - 10, y + h * 0.5, 220, 0, 38, '#38bdf8', 'blue', 9);
    });
  } else if (pat === 'btt_p1_dual_platform') {
    b.targetBox = { w: 430, h: 190 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('blue', 'down');
    if (b.soul.y > b.box.y + b.box.h - 68) b.soul.vy = -210;
    b.soul.onGround = false;
    b.trioFocus = 'all';
    b.trioFocusTimer = 5.8;
    add(0.08, () => sayLive('파피루스: "발판 위에서\n차라의 칼날을 피해 보라고!"', 2.3));
    b.activeVial = { id: 'BTT_PLAT', color: '#fb923c', label: '🔥 [TRIPLE PLATFORMS] 교차 발판 & 차라 수평 나이프 참격!!' };
    add(0.05, () => {
      const { x, y, w, h } = b.box;
      b.platforms = [
        { x: x + 22, y: y + h - 54, w: 72, h: 8, vx: 82 },
        { x: x + w - 94, y: y + h - 54, w: 72, h: 8, vx: -82 },
        { x: x + 65, y: y + h - 104, w: 70, h: 8, vx: -76 },
        { x: x + w - 135, y: y + h - 104, w: 70, h: 8, vx: 76 },
      ];
    });
    for (let i = 0; i < 8; i++) {
      add(0.35 + i * 0.62, () => {
        spawnFloorBone(i % 2 === 0, 26, 250, '#ffffff', 'normal');
        if (i % 2 === 1) {
          b.trioFocus = 'chara';
          b.trioFocusTimer = 0.7;
          const { x, y, w, h } = b.box;
          const sy = i % 4 === 1 ? y + h - 68 : y + h - 118;
          addSweep('knife', x - 24, sy, x + w + 24, sy, '#ef4444', 0.36);
          addSlashBeam(b, x - 14, sy, x + w + 14, sy, '#ef4444', 16);
        }
      });
    }
  } else if (pat === 'btt_p1_blaster_sandwich') {
    b.targetBox = { w: 230, h: 230 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    add(0.1, () => sayLive('샌즈: "시계방향으로 간다."', 2.4));
    b.activeVial = { id: 'BTT_SANDWICH', color: '#38bdf8', label: '⚡ [BLASTER SANDWICH] 시계(샌즈) × 반시계(파피루스) 이중 나선!!' };
    for (let i = 0; i < 8; i++) {
      add(0.25 + i * 0.34, () => {
        b.trioFocus = 'sans';
        b.trioFocusTimer = 0.5;
        const { x, y, w, h } = b.box;
        const cx = x + w / 2;
        const cy = y + h / 2;
        const ang = (i * Math.PI) / 4;
        addBlaster(b, cx + Math.cos(ang) * (w * 0.72), cy + Math.sin(ang) * (h * 0.72), ang + Math.PI, '#ffffff', '#38bdf8', 26, 0.48);
      });
    }
    add(2.95, () => sayLive('파피루스: "그럼 난 반시계지. 헤."', 2.6));
    for (let i = 0; i < 8; i++) {
      add(3.05 + i * 0.34, () => {
        b.trioFocus = 'papyrus';
        b.trioFocusTimer = 0.5;
        const { x, y, w, h } = b.box;
        const cx = x + w / 2;
        const cy = y + h / 2;
        const ang = -(i * Math.PI) / 4 + Math.PI / 8;
        addBlaster(b, cx + Math.cos(ang) * (w * 0.68), cy + Math.sin(ang) * (h * 0.68), ang + Math.PI, '#ffffff', '#fb923c', 26, 0.46);
      });
    }
  } else if (pat === 'btt_p2_screen_flash_cross') {
    b.targetBox = { w: 225, h: 225 };
    b.turnDuration = 6.4;
    b.turnTimer = 6.4;
    setSoul('red');
    add(0.1, () => sayLive('차라: "눈 깜짝할 사이에\n끝내줄게. =)"', 2.4));
    b.activeVial = { id: 'BTT_FLASH', color: '#f43f5e', label: '💥 [PHASE 2: TRIPLE OVERDRIVE] 암전 박자 합동 폭발!!' };
    for (let beat = 0; beat < 5; beat++) {
      add(0.2 + beat * 1.15, () => {
        b.blackoutTimer = 0.14;
        b.targetBoxOffsetX = beat % 2 === 0 ? -36 : 36;
        b.trioFocus = beat % 3 === 0 ? 'chara' : beat % 3 === 1 ? 'sans' : 'papyrus';
        b.trioFocusTimer = 0.9;
        const { x, y, w, h } = b.box;
        if (beat % 2 === 0) {
          addSweep('knife', x - 22, y - 22, x + w + 22, y + h + 22, '#ef4444', 0.36);
          addSlashBeam(b, x - 16, y - 16, x + w + 16, y + h + 16, '#ef4444', 18);
          addBlaster(b, x + w + 42, y - 42, Math.PI * 0.75, '#ffffff', '#38bdf8', 32, 0.52);
          spawnRotBone(x - 10, y + h * 0.5, 210, 0, 38, '#fb923c', 'orange', 10);
        } else {
          addSweep('knife', x + w + 22, y - 22, x - 22, y + h + 22, '#ef4444', 0.36);
          addSlashBeam(b, x + w + 16, y - 16, x - 16, y + h + 16, '#ef4444', 18);
          addBlaster(b, x - 42, y - 42, Math.PI * 0.25, '#ffffff', '#fb923c', 32, 0.52);
          spawnRotBone(x + w + 10, y + h * 0.5, -210, 0, 38, '#38bdf8', 'blue', -10);
        }
      });
    }
  } else if (pat === 'btt_p2_trio_overload') {
    b.targetBox = { w: 320, h: 200 };
    b.turnDuration = 6.8;
    b.turnTimer = 6.8;
    setSoul('orange');
    b.trioFocus = 'papyrus';
    b.trioFocusTimer = 2.2;
    add(0.08, () => sayLive('파피루스: "주황 영혼이다!\n절대 멈추지 마!!"', 2.0));
    b.activeVial = { id: 'BTT_OVERLOAD', color: '#fb923c', label: '🔥 [TRIO OVERLOAD] 주황 영혼 → 4방향 슬램 → 차라 칼날 비!!' };
    for (let i = 0; i < 6; i++) {
      add(0.35 + i * 0.3, () => {
        const { x, y, w, h } = b.box;
        spawnRotBone(x + (i % 2 === 0 ? -12 : w + 12), y + 25 + (i % 3) * (h * 0.3), i % 2 === 0 ? 235 : -235, 0, 36, '#fb923c', 'normal', 10);
      });
    }
    const dirs = ['down', 'right', 'up', 'left'];
    dirs.forEach((d, idx) => {
      add(2.35 + idx * 0.65, () => {
        if (idx === 0) sayLive('샌즈: "이제 4방향으로\n내동댕이쳐 주지."', 2.2);
        setSoul('blue', d);
        b.trioFocus = 'sans';
        b.trioFocusTimer = 0.6;
        b.targetBoxOffsetX = d === 'right' ? 28 : d === 'left' ? -28 : 0;
        b.targetBoxOffsetY = d === 'down' ? 12 : d === 'up' ? -12 : 0;
        triggerGravitySlam(b, d, 0.44, 0.2);
      });
    });
    add(5.0, () => {
      setSoul('red');
      b.targetBoxOffsetX = 0;
      b.targetBoxOffsetY = 0;
      b.trioFocus = 'chara';
      b.trioFocusTimer = 1.6;
      sayLive('차라: "피날레야. =)"', 1.6);
      const { x, y, w, h } = b.box;
      addSweep('knife', x - 20, y - 20, x + w + 20, y + h + 20, '#ef4444', 0.4);
      for (let k = 0; k < 5; k++) {
        b.projectiles.push({
          kind: 'star',
          x: x + 28 + k * ((w - 56) / 4),
          y: y - 16 - (k % 2) * 24,
          r: 8,
          vx: 0,
          vy: 290,
          color: '#ef4444',
          rule: 'normal',
        });
      }
      addBlaster(b, x + w / 2, y - 44, Math.PI / 2, '#ffffff', '#ef4444', 38, 0.55);
    });

  // ==================== 04. BOSSHIM BH! INK!SANS (TOKYOVANIA -> OVERDRIVE -> SHANGHAIVANIA — SILENT CANONICAL FOCUS!) ====================
  } else if (pat === 'ink_p1_broomie_splash') {
    b.targetBox = { w: 340, h: 195 };
    b.turnDuration = 6.6;
    b.turnTimer = 6.6;
    setSoul('red');
    add(0.08, () => {
      summonBH('hardmode', 'HARD MODE SANS', -1, '#38bdf8', 3.0);
    });
    add(3.2, () => {
      summonBH('dustdust', 'BH! DUSTDUST', 1, '#ef4444', 3.0);
    });
    b.activeVial = { id: 'INK_BROOMIE', color: '#eab308', label: '🖌️ 색채의 붓질이 허공을 가른다...' };
    const cols = ['#ef4444', '#38bdf8', '#fb923c', '#a855f7', '#22c55e'];
    for (let i = 0; i < 6; i++) {
      add(0.28 + i * 0.92, () => {
        b.staffSwing = 0.36;
        const { x, y, w, h } = b.box;
        const col = cols[i % cols.length];
        const y1 = y + 24 + ((i * 43) % Math.max(40, h - 48));
        const y2 = y + h - 24 - ((i * 37) % Math.max(40, h - 48));
        addSweep('broomie', x - 34, y1, x + w + 34, y2, col, 0.42);
        addSlashBeam(b, x - 14, y1, x + w + 14, y2, col, 14);
        for (let k = 0; k < 4; k++) {
          const t = (k + 0.5) / 4;
          const bx = x + w * t;
          const by = y1 + (y2 - y1) * t;
          const ang = (k % 2 === 0 ? -1 : 1) * (Math.PI * 0.38) + (Math.random() - 0.5) * 0.35;
          spawnRotBone(bx, by, Math.cos(ang) * 195, Math.sin(ang) * 195, 30, col, 'normal', 11);
        }
      });
    }
  } else if (pat === 'ink_p1_vial_carousel') {
    b.targetBox = { w: 245, h: 245 };
    b.turnDuration = 6.6;
    b.turnTimer = 6.6;
    setSoul('red');
    add(0.08, () => {
      summonBH('killer', 'KILLER!SANS', -1, '#ef4444', 3.1);
      summonBH('swap', 'UNDERSWAP!SANS', 1, '#22d3ee', 3.1);
    });
    const vials = [
      { id: 'RED', col: '#ef4444', rule: 'normal', label: '🔴 붉은 빛이 번진다...' },
      { id: 'BLUE', col: '#38bdf8', rule: 'blue', label: '🔵 푸른 빛이 스친다...' },
      { id: 'ORANGE', col: '#fb923c', rule: 'orange', label: '🟠 주황 빛이 흐른다...' },
      { id: 'PURPLE', col: '#a855f7', rule: 'normal', homing: true, label: '🟣 보랏빛이 따라온다...' },
      { id: 'YELLOW', col: '#facc15', rule: 'normal', label: '🟡 노란 빛이 교차한다...' },
    ];
    vials.forEach((v, idx) => {
      add(0.15 + idx * 1.18, () => {
        b.staffSwing = 0.32;
        b.activeVial = { id: v.id, color: v.col, label: v.label };
        const { x, y, w, h } = b.box;
        if (v.rule === 'blue' || v.rule === 'orange') {
          spawnTallBone(idx % 2 === 0, v.rule, 240);
          spawnRotBone(x + (idx % 2 === 0 ? w + 10 : -10), y + h * 0.35, idx % 2 === 0 ? -200 : 200, 35, 36, v.col, v.rule, 10);
        } else if (v.homing) {
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2;
            b.projectiles.push({
              kind: 'orb',
              x: x + w / 2 + Math.cos(a) * (w * 0.48),
              y: y + h / 2 + Math.sin(a) * (h * 0.48),
              r: 6,
              vx: Math.cos(a + Math.PI) * 90,
              vy: Math.sin(a + Math.PI) * 90,
              homing: true,
              color: v.col,
              rule: 'normal',
            });
          }
        } else {
          addBlaster(b, x - 38, y - 38, Math.PI * 0.25, '#ffffff', v.col, 30, 0.5);
          addBlaster(b, x + w + 38, y - 38, Math.PI * 0.75, '#ffffff', v.col, 30, 0.5);
        }
      });
    });
  } else if (pat === 'ink_p1_summon_trio_au') {
    b.targetBox = { w: 380, h: 180 };
    b.turnDuration = 6.8;
    b.turnTimer = 6.8;
    setSoul('blue', 'down');
    add(0.1, () => {
      b.staffSwing = 0.36;
      summonBH('hardmode', 'HARD MODE SANS', -1, '#38bdf8', 2.0);
      b.activeVial = { id: 'INK_AU_1', color: '#38bdf8', label: '🎨 웅덩이에서 첫 번째 그림자가 솟아오른다...' };
      const { x, y, w } = b.box;
      addBlaster(b, x + w * 0.22, y - 40, Math.PI / 2, '#ffffff', '#38bdf8', 30, 0.5);
      addBlaster(b, x + w * 0.78, y - 40, Math.PI / 2, '#ffffff', '#38bdf8', 30, 0.5);
      spawnSineBonePair(false, 0.55, 76, 250, '#ffffff');
    });
    add(2.1, () => {
      setSoul('red');
      b.staffSwing = 0.34;
      summonBH('killer', 'KILLER!SANS', 1, '#ef4444', 2.0);
      b.activeVial = { id: 'INK_AU_2', color: '#ef4444', label: '🎨 두 번째 그림자가 나타난다...' };
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        spawnRotBone(b.soul.x + Math.cos(ang) * 110, b.soul.y + Math.sin(ang) * 110, -Math.cos(ang) * 230, -Math.sin(ang) * 230, 28, '#ef4444', 'normal', 12);
      }
    });
    add(4.2, () => {
      setSoul('blue', 'down');
      b.staffSwing = 0.38;
      summonBH('dustdust', 'BH! DUSTDUST', -1, '#dc2626', 2.3);
      b.activeVial = { id: 'INK_AU_3', color: '#dc2626', label: '🎨 세 번째 그림자가 바닥을 내리친다...' };
      triggerGravitySlam(b, 'down', 0.48, 0.22);
      const { x, y, w, h } = b.box;
      addBlaster(b, x - 42, y + h * 0.36, 0, '#ffffff', '#ef4444', 34, 0.54);
    });
  } else if (pat === 'ink_p2_ink_puddle_ambush') {
    b.targetBox = { w: 270, h: 225 };
    b.turnDuration = 6.8;
    b.turnTimer = 6.8;
    setSoul('red');
    add(0.1, () => {
      summonBH('error', 'ERROR!SANS', -1, '#3b82f6', 3.4);
      summonBH('nightmare', 'NIGHTMARE!SANS', 1, '#06b6d4', 3.4);
    });
    add(3.6, () => {
      summonBH('dusttrust', 'DUSTTRUST!SANS', -1, '#a855f7', 3.0);
    });
    b.activeVial = { id: 'INK_PUDDLE', color: '#eab308', label: '🖤 바닥의 잉크 웅덩이가 요동친다...' };
    const pCols = ['#eab308', '#3b82f6', '#06b6d4', '#a855f7'];
    for (let wave = 0; wave < 4; wave++) {
      add(0.2 + wave * 1.45, () => {
        b.staffSwing = 0.34;
        const { x, y, w, h } = b.box;
        addSweep('broomie', x - 28, y + h * (wave % 2 === 0 ? 0.3 : 0.7), x + w + 28, y + h * (wave % 2 === 0 ? 0.7 : 0.3), pCols[wave % 4], 0.38);
        for (let k = 0; k < 3; k++) {
          b.inkPuddles.push({
            x: x + 42 + Math.random() * Math.max(40, w - 84),
            y: y + 40 + Math.random() * Math.max(40, h - 80),
            r: 25,
            warn: 0.62,
            active: 0.32,
            color: pCols[(wave + k) % pCols.length],
          });
        }
        const bx = wave % 2 === 0 ? x - 44 : x + w + 44;
        const by = y + h * 0.5;
        addBlaster(b, bx, by, Math.atan2(b.soul.y - by, b.soul.x - bx), '#ffffff', pCols[wave % pCols.length], 28, 0.54);
      });
    }
  } else if (pat === 'ink_p3_shanghaivania_finale') {
    b.targetBox = { w: 235, h: 235 };
    b.turnDuration = 7.6;
    b.turnTimer = 7.6;
    setSoul('red');
    // Authentic BH! Ink P3 Shanghaivania: Silent & emotionless focus!
    add(0.1, () => {
      sayLive('...', 1.4);
      summonBH('last_breath', 'LAST BREATH P3', -1, '#38bdf8', 3.6, 2);
      summonBH('error404', 'ERROR 404', 1, '#2563eb', 3.6);
    });
    add(3.8, () => {
      summonBH('fatal_error', 'FATAL_ERROR', -1, '#ef4444', 3.5);
      summonBH('satsujinki', 'SATSUJINKI', 1, '#dc2626', 3.5);
    });
    b.activeVial = { id: 'SHANGHAIVANIA', color: '#facc15', label: '🔥 [PHASE 3: SHANGHAIVANIA]' };
    const rainbow = ['#ef4444', '#fb923c', '#facc15', '#22c55e', '#38bdf8', '#6366f1', '#a855f7', '#ec4899'];
    for (let i = 0; i < 9; i++) {
      add(0.25 + i * 0.78, () => {
        b.staffSwing = 0.32;
        const { x, y, w, h } = b.box;
        const cx = x + w / 2;
        const cy = y + h / 2;
        const ang = (i * Math.PI) / 4;
        const col = rainbow[i % rainbow.length];
        addBlaster(b, cx + Math.cos(ang) * (w * 0.72), cy + Math.sin(ang) * (h * 0.72), ang + Math.PI, '#ffffff', col, 28, 0.72);
        if (i % 3 === 1) {
          addSweep('broomie', x - 26, y - 22, x + w + 26, y + h + 22, col, 0.34);
          addSlashBeam(b, x - 14, y - 14, x + w + 14, y + h + 14, col, 16);
          addSlashBeam(b, x + w + 14, y - 14, x - 14, y + h + 14, rainbow[(i + 4) % 8], 16);
        }
        if (i % 4 === 2) {
          b.inkPuddles.push({ x: cx, y: cy, r: 34, warn: 0.55, active: 0.3, color: col });
        }
      });
    }

  // ==================== 06. DUSTTRUST!SANS (3 PHASES: MANIAC'S REVENGE & SPOTLIGHT) ====================
  } else if (pat === 'dusttrust_p1_box_crush') {
    b.targetBox = { w: 260, h: 210 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    add(0.08, () => sayLive('좁아지는 공간 속에서\n도망쳐 보시지!! 크하하!!', 2.4));
    b.activeVial = { id: 'DT_CRUSH', color: '#a855f7', label: '⚔️ [DUSTTRUST] 전투 박스 극한 압착!!' };
    add(1.2, () => { b.targetBox = { w: 190, h: 175 }; });
    add(2.6, () => { b.targetBox = { w: 152, h: 152 }; b.screenShake = 8; });
    add(4.8, () => { b.targetBox = { w: 240, h: 190 }; });
    for (let i = 0; i < 10; i++) {
      add(0.35 + i * 0.52, () => {
        const { x, y, w, h } = b.box;
        const fromL = i % 2 === 0;
        spawnRotBone(fromL ? x - 12 : x + w + 12, y + 22 + ((i * 37) % Math.max(30, h - 44)), fromL ? 215 : -215, 0, 34, i % 3 === 0 ? '#a855f7' : '#ffffff', 'normal', 11);
      });
    }
  } else if (pat === 'dusttrust_p1_twin_slashes') {
    b.targetBox = { w: 240, h: 220 };
    b.turnDuration = 5.8;
    b.turnTimer = 5.8;
    setSoul('red');
    b.activeVial = { id: 'DT_SLASH', color: '#c084fc', label: '⚔️ [DUSTTRUST] 보라빛 쌍검 X · # 교차 참격!!' };
    for (let i = 0; i < 5; i++) {
      add(0.3 + i * 1.0, () => {
        const { x, y, w, h } = b.box;
        if (i % 2 === 0) {
          addSlashBeam(b, x - 14, y - 14, x + w + 14, y + h + 14, '#a855f7', 18);
          addSlashBeam(b, x + w + 14, y - 14, x - 14, y + h + 14, '#c084fc', 18);
        } else {
          addSlashBeam(b, x + w * 0.33, y - 14, x + w * 0.33, y + h + 14, '#a855f7', 16);
          addSlashBeam(b, x + w * 0.67, y - 14, x + w * 0.67, y + h + 14, '#a855f7', 16);
          addSlashBeam(b, x - 14, y + h * 0.5, x + w + 14, y + h * 0.5, '#c084fc', 16);
        }
      });
    }
  } else if (pat === 'dusttrust_p2_judgement_slash') {
    b.targetBox = { w: 380, h: 190 };
    b.turnDuration = 6.6;
    b.turnTimer = 6.6;
    setSoul('red');
    add(0.08, () => sayLive('보라색은 피하고,\n파랑·주황 구역을 맞춰라!!', 2.6));
    b.activeVial = { id: 'DT_JUDGE', color: '#c084fc', label: '⚖️ [심판의 참격] 보라(피해!) vs 파랑(정지)/주황(이동) 구역 판단!!' };
    for (let wave = 0; wave < 4; wave++) {
      add(0.3 + wave * 1.5, () => {
        const { x, y, w, h } = b.box;
        const purpleLeft = wave % 2 === 0;
        const safeRule = wave % 4 < 2 ? 'blue' : 'orange';
        const safeCol = safeRule === 'blue' ? '#38bdf8' : '#fb923c';
        const safeLbl = safeRule === 'blue' ? '파랑: 여기서 정지!' : '주황: 여기서 이동!';
        b.zoneWarnings.push({
          x: purpleLeft ? x + 4 : x + w / 2 + 2,
          y: y + 4,
          w: w / 2 - 6,
          h: h - 8,
          warn: 0.78,
          active: 0.32,
          color: '#a855f7',
          rule: 'normal',
          label: '보라: 즉사 참격!',
        });
        b.zoneWarnings.push({
          x: purpleLeft ? x + w / 2 + 2 : x + 4,
          y: y + 4,
          w: w / 2 - 6,
          h: h - 8,
          warn: 0.78,
          active: 0.32,
          color: safeCol,
          rule: safeRule,
          label: safeLbl,
        });
      });
    }
  } else if (pat === 'dusttrust_p2_clone_blasters') {
    b.targetBox = { w: 235, h: 235 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    b.activeVial = { id: 'DT_CLONE', color: '#a855f7', label: '💀 [MANIAC\'S REVENGE] 2 → 4 → 8 복제 블래스터 연사!!' };
    const counts = [2, 4, 8];
    const starts = [0.25, 1.85, 3.65];
    counts.forEach((cnt, idx) => {
      add(starts[idx], () => {
        const { x, y, w, h } = b.box;
        const cx = x + w / 2;
        const cy = y + h / 2;
        for (let k = 0; k < cnt; k++) {
          const ang = (k / cnt) * Math.PI * 2 + idx * 0.4;
          addBlaster(b, cx + Math.cos(ang) * (w * 0.72), cy + Math.sin(ang) * (h * 0.72), ang + Math.PI, '#ffffff', '#a855f7', cnt === 8 ? 22 : 30, 0.56);
        }
      });
    });
  } else if (pat === 'dusttrust_p2_maniac_slam') {
    b.targetBox = { w: 245, h: 245 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    b.activeVial = { id: 'DT_SLAM', color: '#c084fc', label: '💥 [광기의 4방향 슬램] 슬램 직후 색깔 뼈 벽!!' };
    const dirs = ['down', 'left', 'up', 'right'];
    dirs.forEach((d, idx) => {
      add(0.15 + idx * 1.35, () => {
        setSoul('blue', d);
        triggerGravitySlam(b, d, 0.48, 0.22);
      });
      add(0.85 + idx * 1.35, () => {
        spawnTallBone(idx % 2 === 0, idx % 2 === 0 ? 'orange' : 'blue', 245);
      });
    });
  } else if (pat === 'dusttrust_p3_spotlight_finale') {
    b.targetBox = { w: 360, h: 185 };
    b.turnDuration = 6.8;
    b.turnTimer = 6.8;
    setSoul('blue', 'down');
    b.activeVial = { id: 'DT_P3', color: '#c084fc', label: '🔦 [PHASE 3: SLAUGHTER IN THE SPOTLIGHT] 파피루스 환영 & DIE 탄막!!' };
    for (let i = 0; i < 6; i++) {
      add(0.3 + i * 0.72, () => {
        const { x, y, w, h } = b.box;
        spawnTallBone(i % 2 === 0, i % 2 === 0 ? 'blue' : 'orange', 235);
        b.projectiles.push({
          kind: 'text_bullet',
          text: 'DIE',
          tw: 22,
          x: i % 2 === 0 ? x + w + 24 : x - 24,
          y: y + 32 + (i % 3) * (h * 0.28),
          vx: i % 2 === 0 ? -215 : 215,
          vy: 0,
          color: '#c084fc',
          rule: 'normal',
        });
      });
    }
    add(5.0, () => {
      setSoul('red');
      const { x, y, w } = b.box;
      addBlaster(b, x + w * 0.25, y - 42, Math.PI / 2, '#ffffff', '#a855f7', 42, 0.56);
      addBlaster(b, x + w * 0.75, y - 42, Math.PI / 2, '#ffffff', '#a855f7', 42, 0.56);
    });

  // ==================== 08. ERROR!SANS (PUPPET PULL · ERROR POPUPS · ANTI-VOID DELETE) ====================
  } else if (pat === 'error_p1_popup_barrage') {
    b.targetBox = { w: 340, h: 200 };
    b.turnDuration = 6.0;
    b.turnTimer = 6.0;
    setSoul('red');
    b.activeVial = { id: 'ERR_POP', color: '#3b82f6', label: '⚠️ [ERROR!SANS] 크래시 팝업 & 글리치 뼈 습격!!' };
    for (let i = 0; i < 4; i++) {
      add(0.25 + i * 1.2, () => {
        const { x, y, w, h } = b.box;
        b.errorPopups.push({
          x: x + 16 + ((i * 83) % Math.max(40, w - 126)),
          y: y + 16 + ((i * 57) % Math.max(30, h - 68)),
          w: 108,
          h: 44,
          title: i % 2 === 0 ? 'FATAL_ERROR.exe' : 'ANOMALY_0x04',
          fatal: i % 2 === 0,
          ttl: 2.0,
        });
        b.projectiles.push({
          kind: 'bone',
          x: i % 2 === 0 ? x - 12 : x + w + 2,
          y: y + 20 + (i % 3) * 44,
          w: 10,
          h: 48,
          vx: i % 2 === 0 ? 225 : -225,
          vy: 0,
          glitchShift: true,
          shiftCd: 0.35,
          color: i % 2 === 0 ? '#3b82f6' : '#ef4444',
          rule: 'normal',
        });
      });
    }
  } else if (pat === 'error_p1_puppet_pull') {
    b.targetBox = { w: 265, h: 220 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    add(0.08, () => sayLive('내 파란 꼭두각시 실에서\n빠져나가 보시지!! [ERROR]', 2.5));
    for (let i = 0; i < 4; i++) {
      add(0.25 + i * 1.4, () => {
        const { x, y, w, h } = b.box;
        const leftPull = i % 2 === 0;
        const tx = leftPull ? x + 22 : x + w - 22;
        const ty = y + h * 0.5;
        b.pullForce = {
          tx,
          ty,
          strength: 128,
          color: '#3b82f6',
          label: '🧵 [ERROR: 파란 꼭두각시 실] 반대 방향키로 버티며 블래스터를 피해라!!',
        };
        addBlaster(b, tx, y - 42, Math.PI / 2, '#18181b', '#3b82f6', 34, 0.72);
      });
      add(1.3 + i * 1.4, () => { b.pullForce = null; });
    }
  } else if (pat === 'error_p2_string_web') {
    b.targetBox = { w: 245, h: 245 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    b.activeVial = { id: 'ERR_WEB', color: '#3b82f6', label: '🕸️ [ERROR! PHASE 2] 파란 실 거미줄 절단 & 다크 블래스터!!' };
    for (let i = 0; i < 5; i++) {
      add(0.3 + i * 1.05, () => {
        const { x, y, w, h } = b.box;
        addSlashBeam(b, x - 14, y + 36 + (i % 3) * 74, x + w + 14, y + 36 + (i % 3) * 74, '#3b82f6', 14);
        addSlashBeam(b, x + 44 + ((i + 1) % 3) * 76, y - 14, x + 44 + ((i + 1) % 3) * 76, y + h + 14, '#ef4444', 14);
        addBlaster(b, i % 2 === 0 ? x - 42 : x + w + 42, y + h / 2, i % 2 === 0 ? 0 : Math.PI, '#18181b', '#ef4444', 28, 0.56);
      });
    }
  } else if (pat === 'error_p2_glitch_corridor') {
    b.targetBox = { w: 400, h: 175 };
    b.turnDuration = 6.0;
    b.turnTimer = 6.0;
    setSoul('blue', 'down');
    b.activeVial = { id: 'ERR_CORRIDOR', color: '#3b82f6', label: '⚡ [GLITCH CORRIDOR] 순간이동 변칙 뼈 통로!!' };
    for (let i = 0; i < 9; i++) {
      add(0.35 + i * 0.58, () => {
        const { x, y, w, h } = b.box;
        const fromL = i % 2 === 0;
        b.projectiles.push({
          kind: 'bone',
          x: fromL ? x - 12 : x + w + 2,
          y: y + h - 42,
          w: 11,
          h: 42,
          vx: fromL ? 245 : -245,
          vy: 0,
          glitchShift: i % 3 === 1,
          shiftCd: 0.42,
          color: i % 3 === 1 ? '#ef4444' : '#3b82f6',
          rule: 'normal',
        });
      });
    }
  } else if (pat === 'error_p3_antivoid_erase') {
    b.targetBox = { w: 280, h: 205 };
    b.turnDuration = 6.8;
    b.turnTimer = 6.8;
    setSoul('red');
    b.activeVial = { id: 'ERR_ERASE', color: '#ef4444', label: '🗑️ [PHASE 3: ANTI-VOID DELETION] [DELETE] 블록 낙하 & 중앙 속박!!' };
    for (let i = 0; i < 10; i++) {
      add(0.25 + i * 0.48, () => {
        const { x, y, w } = b.box;
        b.projectiles.push({
          kind: 'text_bullet',
          text: i % 2 === 0 ? '[DELETE]' : '[ERASE]',
          tw: 30,
          x: x + 34 + ((i * 61) % Math.max(40, w - 68)),
          y: y - 16,
          vx: 0,
          vy: 195,
          color: i % 2 === 0 ? '#ef4444' : '#3b82f6',
          rule: 'normal',
        });
      });
    }
    add(3.5, () => {
      const { x, y, w, h } = b.box;
      b.pullForce = { tx: x + w / 2, ty: y + h / 2, strength: 115, color: '#3b82f6', label: '🧵 [ANTI-VOID 속박] 중앙에서 벗어나 대형 블래스터를 피해라!!' };
      addBlaster(b, x + w / 2, y - 44, Math.PI / 2, '#18181b', '#ef4444', 44, 0.78);
    });
    add(5.3, () => { b.pullForce = null; });

  // ==================== 13~21. MAJOR AU BOSS SIGNATURE TIMELINES ====================
  } else if (pat === 'hacker_p1_time_freeze') {
    b.targetBox = { w: 280, h: 205 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    add(0.08, () => sayLive('[TIME_PAUSE.exe]\n시간을 멈춰주지.', 2.2));
    for (let i = 0; i < 6; i++) {
      add(0.2 + i * 0.32, () => {
        const { x, y, w, h } = b.box;
        spawnRotBone(i % 2 === 0 ? x - 10 : x + w + 10, y + 26 + (i % 3) * 60, i % 2 === 0 ? 220 : -220, 0, 34, '#4ade80', 'normal', 9);
      });
    }
    add(2.0, () => {
      b.timeFreeze = 1.15;
      auAudio.sfx('glitch');
      const { x, y, w, h } = b.box;
      addBlaster(b, x - 40, y + h * 0.3, 0, '#18181b', '#4ade80', 30, 1.3);
      addBlaster(b, x + w + 40, y + h * 0.7, Math.PI, '#18181b', '#4ade80', 30, 1.3);
      addBlaster(b, x + w * 0.5, y - 40, Math.PI / 2, '#18181b', '#22c55e', 30, 1.3);
    });
  } else if (pat === 'hacker_p2_reverse_input') {
    b.targetBox = { w: 290, h: 200 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    add(0.1, () => {
      sayLive('[INPUT_INVERT]\n방향키가 거꾸로일걸?', 2.6);
      b.invertInputTimer = 5.4;
      auAudio.sfx('glitch');
    });
    for (let i = 0; i < 8; i++) {
      add(0.5 + i * 0.64, () => {
        const { x, y, w, h } = b.box;
        spawnRotBone(i % 2 === 0 ? x - 10 : x + w + 10, y + 28 + ((i * 49) % Math.max(40, h - 56)), i % 2 === 0 ? 200 : -200, 0, 32, '#4ade80', 'normal', 9);
        if (i % 3 === 1) addBlaster(b, x + w * (i % 2 === 0 ? 0.28 : 0.72), y - 40, Math.PI / 2, '#18181b', '#4ade80', 28, 0.56);
      });
    }
  } else if (pat === 'cross_p1_xblade_slash') {
    b.targetBox = { w: 265, h: 215 };
    b.turnDuration = 6.0;
    b.turnTimer = 6.0;
    setSoul('red');
    add(0.08, () => sayLive('[OVERWRITE]\n거대 핵 나이프로 베어주마!!', 2.4));
    b.activeVial = { id: 'CROSS_X', color: '#e879f9', label: '⚔️ [CROSS!SANS] X-블레이드 참격 & 2차 칼날 파편!!' };
    for (let i = 0; i < 5; i++) {
      add(0.25 + i * 1.05, () => {
        const { x, y, w, h } = b.box;
        if (i % 2 === 0) {
          addSweep('knife', x - 24, y - 24, x + w + 24, y + h + 24, '#e879f9', 0.38);
          addSlashBeam(b, x - 14, y - 14, x + w + 14, y + h + 14, '#e879f9', 18);
        } else {
          addSweep('knife', x + w + 24, y - 24, x - 24, y + h + 24, '#ef4444', 0.38);
          addSlashBeam(b, x + w + 14, y - 14, x - 14, y + h + 14, '#ef4444', 18);
        }
      });
      add(0.72 + i * 1.05, () => {
        const { x, y, w, h } = b.box;
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + 0.4 + i * 0.3;
          spawnRotBone(x + w / 2, y + h / 2, Math.cos(a) * 195, Math.sin(a) * 195, 28, '#e879f9', 'normal', 12);
        }
      });
    }
  } else if (pat === 'cross_p2_overwrite_reality') {
    b.targetBox = { w: 320, h: 190 };
    b.turnDuration = 6.6;
    b.turnTimer = 6.6;
    setSoul('red');
    const flips = [
      { at: 0.15, w: 340, h: 175, mode: 'blue', label: '🟣 [OVERWRITE #1] 파란 영혼 중력 덮어쓰기!!' },
      { at: 2.25, w: 230, h: 230, mode: 'orange', label: '🟣 [OVERWRITE #2] 주황 영혼 강제 질주 덮어쓰기!!' },
      { at: 4.35, w: 300, h: 190, mode: 'red', label: '🟣 [OVERWRITE #3] X-나이프 & 블래스터 현실 재작성!!' },
    ];
    flips.forEach((fl) => {
      add(fl.at, () => {
        b.flashTimer = 0.16;
        auAudio.sfx('glitch');
        b.targetBox = { w: fl.w, h: fl.h };
        setSoul(fl.mode, 'down');
        b.activeVial = { id: 'OVERWRITE', color: '#a855f7', label: fl.label };
        if (fl.mode === 'blue') triggerGravitySlam(b, 'down', 0.48, 0.22);
        const { x, y, w, h } = b.box;
        addSlashBeam(b, x - 14, y + h / 2, x + w + 14, y + h / 2, '#e879f9', 16);
        addBlaster(b, x + w / 2, y - 40, Math.PI / 2, '#ffffff', '#a855f7', 30, 0.56);
      });
    });
  } else if (pat === 'killer_p1_target_knives') {
    b.targetBox = { w: 260, h: 220 };
    b.turnDuration = 6.0;
    b.turnTimer = 6.0;
    setSoul('red');
    b.activeVial = { id: 'KILLER_LOCK', color: '#ef4444', label: '🎯 [KILLER!SANS] 원형 단검 락온 순차 돌진!!' };
    for (let wave = 0; wave < 3; wave++) {
      for (let k = 0; k < 6; k++) {
        add(0.25 + wave * 1.8 + k * 0.14, () => {
          const ang = (k / 6) * Math.PI * 2 + wave * 0.5;
          const ox = b.soul.x + Math.cos(ang) * 110;
          const oy = b.soul.y + Math.sin(ang) * 110;
          spawnRotBone(ox, oy, -Math.cos(ang) * 245, -Math.sin(ang) * 245, 28, '#ef4444', 'normal', 14);
        });
      }
    }
  } else if (pat === 'killer_p2_bloodlust_spiral') {
    b.targetBox = { w: 235, h: 235 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    b.activeVial = { id: 'KILLER_SPIRAL', color: '#dc2626', label: '🩸 [STAGE 2] 붉은 단검 나선 & 블러드 블래스터!!' };
    for (let i = 0; i < 14; i++) {
      add(0.2 + i * 0.4, () => {
        const { x, y, w, h } = b.box;
        const cx = x + w / 2;
        const cy = y + h / 2;
        const ang = i * 0.65;
        spawnRotBone(cx + Math.cos(ang) * 125, cy + Math.sin(ang) * 125, -Math.cos(ang) * 215, -Math.sin(ang) * 215, 30, '#ef4444', 'normal', 12);
        if (i % 4 === 2) addBlaster(b, cx + Math.cos(ang) * (w * 0.72), cy + Math.sin(ang) * (h * 0.72), ang + Math.PI, '#ffffff', '#dc2626', 30, 0.52);
      });
    }
  } else if (pat === 'dust_p1_phantom_support') {
    b.targetBox = { w: 360, h: 185 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('blue', 'down');
    b.activeVial = { id: 'DUST_PHANTOM', color: '#ef4444', label: '👻 [DUSTTALE] 파피루스 환영(파랑/주황) × 더스트 붉은 뼈 협공!!' };
    for (let i = 0; i < 8; i++) {
      add(0.3 + i * 0.68, () => {
        spawnTallBone(i % 2 === 0, i % 2 === 0 ? 'blue' : 'orange', 225);
        spawnFloorBone(i % 2 === 1, 36, 255, '#ef4444', 'normal');
      });
    }
  } else if (pat === 'horror_p1_cleaver_chop') {
    b.targetBox = { w: 320, h: 195 };
    b.turnDuration = 6.0;
    b.turnTimer = 6.0;
    setSoul('red');
    add(0.08, () => sayLive('신선한 헤드독 재료가\n여기 있었네... 🪓', 2.4));
    b.activeVial = { id: 'HORROR_CHOP', color: '#dc2626', label: '🪓 [HORRORTALE] 거대 피묻은 도끼 내려찍기!!' };
    for (let i = 0; i < 4; i++) {
      add(0.25 + i * 1.35, () => {
        const { x, y, w, h } = b.box;
        const zx = x + 16 + ((i * 78) % Math.max(40, w - 108));
        addSweep('cleaver', zx + 46, y - 34, zx + 46, y + h + 20, '#dc2626', 0.44);
        b.zoneWarnings.push({
          x: zx,
          y: y + 4,
          w: 92,
          h: h - 8,
          warn: 0.7,
          active: 0.3,
          color: '#dc2626',
          rule: 'normal',
          label: '🪓 CHOP!',
        });
      });
      add(0.95 + i * 1.35, () => {
        const { x, y, w, h } = b.box;
        spawnRotBone(x + w / 2, y + h - 20, -185, -135, 32, '#ef4444', 'normal', -10);
        spawnRotBone(x + w / 2, y + h - 20, 185, -135, 32, '#ef4444', 'normal', 10);
      });
    }
  } else if (pat === 'horror_p1_meat_hook_bones') {
    b.targetBox = { w: 340, h: 195 };
    b.turnDuration = 6.0;
    b.turnTimer = 6.0;
    setSoul('red');
    b.activeVial = { id: 'HORROR_JAW', color: '#ef4444', label: '🦴 [HORRORTALE] 위아래 이빨 뼈 턱 압박!!' };
    for (let i = 0; i < 6; i++) {
      add(0.3 + i * 0.9, () => {
        const { x, y, w, h } = b.box;
        for (let k = 0; k < 5; k++) {
          const bx = x + 22 + k * ((w - 44) / 4);
          b.projectiles.push({ kind: 'bone', x: bx, y: y - 34, w: 12, h: 48, vx: 0, vy: 215, color: '#ef4444', rule: 'normal' });
          b.projectiles.push({ kind: 'bone', x: bx + 18, y: y + h - 14, w: 12, h: 48, vx: 0, vy: -215, color: '#ffffff', rule: 'normal' });
        }
      });
    }
  } else if (pat === 'fell_p1_crimson_opener' || pat === 'fell_p2_crimson_ring') {
    const isRing = pat === 'fell_p2_crimson_ring';
    b.targetBox = isRing ? { w: 235, h: 235 } : { w: 360, h: 185 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul(isRing ? 'red' : 'blue', 'down');
    b.activeVial = { id: 'FELL_CRIMSON', color: '#ef4444', label: isRing ? '🔥 [UNDERFELL P2] 진홍 링 블래스터 쇄도!!' : '🔥 [UNDERFELL] 무자비한 진홍 슬램 & 붉은 블래스터!!' };
    if (!isRing) {
      add(0.08, () => { triggerGravitySlam(b, 'down', 0.48, 0.22); b.screenShake = 12; });
      for (let i = 0; i < 6; i++) {
        add(0.75 + i * 0.72, () => {
          spawnFloorBone(i % 2 === 0, 38, 275, '#ef4444', 'normal');
          if (i % 2 === 1) {
            const { x, y, w } = b.box;
            addBlaster(b, x + w * (i % 4 === 1 ? 0.3 : 0.7), y - 42, Math.PI / 2, '#18181b', '#ef4444', 34, 0.48);
          }
        });
      }
    } else {
      for (let i = 0; i < 10; i++) {
        add(0.2 + i * 0.52, () => {
          const { x, y, w, h } = b.box;
          const cx = x + w / 2;
          const cy = y + h / 2;
          const ang = (i * Math.PI) / 5;
          addBlaster(b, cx + Math.cos(ang) * (w * 0.72), cy + Math.sin(ang) * (h * 0.72), ang + Math.PI, '#18181b', '#ef4444', 32, 0.46);
        });
      }
    }
  } else if (pat === 'epic_p1_bruh_blasters' || pat === 'epic_p2_hyper_blaster_beam') {
    b.targetBox = { w: 280, h: 210 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    b.activeVial = { id: 'EPIC_BRUH', color: '#a855f7', label: '💜 [EPIC!SANS] BRUH!! 초대형 에픽 블래스터!!' };
    for (let i = 0; i < 7; i++) {
      add(0.25 + i * 0.78, () => {
        const { x, y, w, h } = b.box;
        addBlaster(
          b,
          i % 2 === 0 ? x - 44 : x + w + 44,
          y + 34 + (i % 3) * (h * 0.32),
          i % 2 === 0 ? 0 : Math.PI,
          '#ffffff',
          '#a855f7',
          pat === 'epic_p2_hyper_blaster_beam' ? 46 : 36,
          0.52
        );
        b.projectiles.push({
          kind: 'text_bullet',
          text: 'BRUH!',
          tw: 26,
          x: x + 36 + ((i * 71) % Math.max(40, w - 72)),
          y: y - 16,
          vx: 0,
          vy: 195,
          color: '#c084fc',
          rule: 'normal',
        });
      });
    }
  } else if (pat === 'e404_p1_dark_blasters') {
    b.targetBox = { w: 270, h: 215 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    b.activeVial = { id: 'E404_DARK', color: '#3b82f6', label: '🔵 [ERROR 404] 예측 사격 다크 블래스터!!' };
    for (let i = 0; i < 9; i++) {
      add(0.25 + i * 0.6, () => {
        const { x, y, w, h } = b.box;
        const fromL = i % 2 === 0;
        const bx = fromL ? x - 44 : x + w + 44;
        const by = y + 30 + ((i * 53) % Math.max(40, h - 60));
        const predX = b.soul.x + (b.soul.vx || 0) * 0.25;
        const predY = b.soul.y + (b.soul.vy || 0) * 0.25;
        addBlaster(b, bx, by, Math.atan2(predY - by, predX - bx), '#18181b', '#3b82f6', 34, 0.52);
      });
    }
  } else if (pat === 'e404_p2_god_ray') {
    b.targetBox = { w: 340, h: 205 };
    b.turnDuration = 6.4;
    b.turnTimer = 6.4;
    setSoul('red');
    add(0.08, () => sayLive('[GOD RAY]\n피할 곳은 단 한 군데뿐이다.', 2.6));
    b.activeVial = { id: 'E404_GODRAY', color: '#60a5fa', label: '⚡ [ERROR 404: GOD RAY!!] 유일한 안전 구역으로 피신하라!!' };
    for (let wave = 0; wave < 4; wave++) {
      add(0.3 + wave * 1.45, () => {
        const { x, y, w, h } = b.box;
        const safeW = 96;
        const safeX = x + 16 + ((wave * 89) % Math.max(40, w - safeW - 32));
        if (safeX > x + 6) {
          b.zoneWarnings.push({ x: x + 4, y: y + 4, w: safeX - x - 6, h: h - 8, warn: 0.96, active: 0.30, color: '#3b82f6', rule: 'normal', label: 'GOD RAY' });
        }
        if (safeX + safeW < x + w - 6) {
          b.zoneWarnings.push({ x: safeX + safeW + 2, y: y + 4, w: x + w - (safeX + safeW) - 6, h: h - 8, warn: 0.96, active: 0.30, color: '#3b82f6', rule: 'normal', label: 'GOD RAY' });
        }
      });
    }
  } else if (pat === 'reaper_p1_boomerang_scythe') {
    b.targetBox = { w: 320, h: 205 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    add(0.08, () => sayLive('모래시계가 다 됐어.\n내 낫을 피해 봐, 꼬마야.', 2.5));
    b.activeVial = { id: 'REAPER_SCYTHE', color: '#c084fc', label: '🌙 [REAPER!SANS] 사신의 거대 낫 부메랑!!' };
    for (let i = 0; i < 6; i++) {
      add(0.25 + i * 0.92, () => {
        const { x, y, w, h } = b.box;
        const fromL = i % 2 === 0;
        b.projectiles.push({
          kind: 'scythe',
          x: fromL ? x - 16 : x + w + 16,
          y: y + 36 + (i % 3) * (h * 0.3),
          vx: fromL ? 320 : -320,
          vy: 0,
          ax: fromL ? -220 : 220,
          ay: 0,
          r: 20,
          angle: 0,
          spin: fromL ? 14 : -14,
          color: '#c084fc',
          rule: 'normal',
        });
      });
    }
  } else if (pat === 'reaper_p2_soul_harvest') {
    b.targetBox = { w: 260, h: 230 };
    b.turnDuration = 6.4;
    b.turnTimer = 6.4;
    setSoul('red');
    add(0.15, () => {
      const { x, y, w, h } = b.box;
      b.pullForce = {
        tx: x + w / 2,
        ty: y + h / 2,
        strength: 95,
        color: '#a855f7',
        label: '💀 [SOUL HARVEST] 영혼 흡수 중력 & 사신의 낫 쇄도!!',
      };
    });
    for (let i = 0; i < 8; i++) {
      add(0.4 + i * 0.7, () => {
        const { x, y, w, h } = b.box;
        const ang = (i * Math.PI) / 4;
        b.projectiles.push({
          kind: 'scythe',
          x: x + w / 2 + Math.cos(ang) * 145,
          y: y + h / 2 + Math.sin(ang) * 145,
          vx: -Math.cos(ang) * 185,
          vy: -Math.sin(ang) * 185,
          r: 18,
          angle: 0,
          spin: 13,
          color: '#e879f9',
          rule: 'normal',
        });
      });
    }
  } else if (pat === 'hacker_vhs_p1_opener') {
    // 두델파 해커(VHS) 샌즈 Phase 1 "Now You'll Never Leave": Blue Slam -> Corrupted VHS Bone Wave -> Irregular Glitch Blasters!
    b.targetBox = { w: 340, h: 195 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('blue', 'down');
    add(0.06, () => sayLive('게임을 해킹한 대가야.\n이제 넌 여기서 절대 못 나가.', 2.6));
    b.activeVial = { id: 'VHS_P1', color: '#22c55e', label: '📼 [VHS HACKER P1] NOW YOU\'LL NEVER LEAVE!!' };
    add(0.18, () => triggerGravitySlam(b, 'down', 0.62, 0.25));
    add(1.05, () => setSoul('red'));
    for (let i = 0; i < 8; i++) {
      add(1.25 + i * 0.36, () => {
        const { x, y, w, h } = b.box;
        const gapY = y + 26 + ((Math.sin(i * 1.15) + 1) * 0.5) * (h - 110);
        const gapH = 68;
        const col = i % 3 === 0 ? '#ef4444' : '#22c55e';
        b.projectiles.push({ kind: 'bone', x: x + w + 10, y, w: 13, h: Math.max(10, gapY - y), vx: -205, vy: 0, color: col, rule: 'normal' });
        b.projectiles.push({ kind: 'bone', x: x + w + 10, y: gapY + gapH, w: 13, h: Math.max(10, y + h - (gapY + gapH)), vx: -205, vy: 0, color: col, rule: 'normal' });
      });
    }
    for (let k = 0; k < 4; k++) {
      add(4.2 + k * 0.48, () => {
        const { x, y, w, h } = b.box;
        const bx = k % 2 === 0 ? x - 40 : x + w + 40;
        const by = y + 34 + (k % 3) * (h * 0.3);
        addBlaster(b, bx, by, Math.atan2(b.soul.y - by, b.soul.x - bx), '#09090b', k % 2 === 0 ? '#22c55e' : '#ef4444', 30, 0.62);
      });
    }
  } else if (pat === 'hacker_vhs_p2_popups_spiral') {
    // 두델파 해커(VHS) 샌즈 Phase 2/2.5 "Better Start Running": Windows Error Popups + Spiral VHS Blasters + Time Freeze!
    b.targetBox = { w: 320, h: 215 };
    b.turnDuration = 6.4;
    b.turnTimer = 6.4;
    setSoul('red');
    add(0.06, () => sayLive('저항을 포기해야 해.\n아무것도 해결할 수 없어.', 2.8));
    b.activeVial = { id: 'VHS_P2', color: '#ef4444', label: '⚠ [VHS HACKER P2] SYSTEM ERROR POPUPS & SPIRAL BLASTERS!!' };
    const msgs = ['[ERR: YOUR_FAULT.exe]', '[ACCESS_DENIED // 0xDEAD]', '[GIVE_UP_NOW.dll]', '[VHS_CORRUPTED]'];
    for (let p = 0; p < 4; p++) {
      add(0.3 + p * 1.15, () => {
        const { x, y, w, h } = b.box;
        b.errorPopups.push({
          x: x + 12 + ((p * 87) % Math.max(40, w - 132)),
          y: y + 10 + ((p * 53) % Math.max(30, h - 68)),
          w: 122,
          h: 50,
          title: msgs[p],
          ttl: 1.9,
          color: p % 2 === 0 ? '#ef4444' : '#22c55e',
        });
        auAudio.sfx('glitchAttack');
      });
    }
    for (let i = 0; i < 7; i++) {
      add(0.55 + i * 0.78, () => {
        const { x, y, w, h } = b.box;
        const cx = x + w / 2;
        const cy = y + h / 2;
        const ang = i * 0.85;
        const bx = cx + Math.cos(ang) * (w * 0.66);
        const by = cy + Math.sin(ang) * (h * 0.66);
        addBlaster(b, bx, by, ang + Math.PI, '#09090b', i % 2 === 0 ? '#ef4444' : '#22c55e', 28, 0.65);
      });
    }
  } else if (pat === 'hacker_vhs_p3_bsod_torment') {
    // 두델파 해커(VHS) 샌즈 Phase 3 "Inner Torment": Shifting Box + BSOD Zone Warnings + Cascading Glitch Spears!
    b.targetBox = { w: 300, h: 195 };
    b.turnDuration = 6.6;
    b.turnTimer = 6.6;
    setSoul('red');
    add(0.06, () => sayLive('헤헤헤.. 이제 흥미로울 거야.\n그건 네 잘못일 거니까!!', 3.0));
    b.activeVial = { id: 'VHS_BSOD', color: '#3b82f6', label: '💻 [VHS P3: INNER TORMENT] BSOD 박스 왜곡 & 코드 폭풍!!' };
    add(0.8, () => { b.targetBoxOffsetX = -52; b.targetBox = { w: 250, h: 190 }; });
    add(2.4, () => { b.targetBoxOffsetX = 52; b.targetBox = { w: 340, h: 175 }; });
    add(4.2, () => { b.targetBoxOffsetX = 0; b.targetBox = { w: 290, h: 210 }; });
    for (let wv = 0; wv < 3; wv++) {
      add(0.65 + wv * 1.8, () => {
        const { x, y, w, h } = b.box;
        const half = wv % 2 === 0;
        b.zoneWarnings.push({
          x: half ? x + 4 : x + w * 0.52,
          y: y + 4,
          w: w * 0.44,
          h: h - 8,
          warn: 0.82,
          active: 0.34,
          color: '#2563eb',
          rule: 'normal',
          label: ':( BSOD',
        });
      });
    }
    for (let i = 0; i < 8; i++) {
      add(0.4 + i * 0.72, () => {
        const { x, y, w, h } = b.box;
        const fromL = i % 2 === 0;
        b.projectiles.push({
          kind: 'bone',
          x: fromL ? x - 14 : x + w + 14,
          y: y + 18 + ((i * 47) % Math.max(30, h - 54)),
          w: 28,
          h: 12,
          vx: fromL ? 210 : -210,
          vy: 0,
          color: i % 2 === 0 ? '#ef4444' : '#4ade80',
          rule: 'normal',
        });
      });
    }
  } else if (pat === 'geno_save_screen') {
    // Aftertale Geno!Sans: Golden [SAVE] Star Radial Beams + Crimson Slash + Glitch Bones!
    b.targetBox = { w: 320, h: 210 };
    b.turnDuration = 6.2;
    b.turnTimer = 6.2;
    setSoul('red');
    add(0.06, () => sayLive('세이브 스크린에 갇힌 채로...\n네 리셋을 끝내주지.', 2.6));
    b.activeVial = { id: 'SAVE_STAR', color: '#ef4444', label: '★ [AFTERTALE GENO] 세이브 별 광선 & 붉은 참격!!' };
    for (let k = 0; k < 6; k++) {
      add(0.35 + k * 0.9, () => {
        const { x, y, w, h } = b.box;
        const cx = x + w / 2;
        const cy = y + h / 2;
        for (let d = 0; d < 6; d++) {
          const a = k * 0.45 + (d * Math.PI) / 3;
          b.projectiles.push({
            kind: 'orb',
            x: cx,
            y: cy,
            vx: Math.cos(a) * 145,
            vy: Math.sin(a) * 145,
            r: 7,
            color: d % 2 === 0 ? '#fde047' : '#ef4444',
            rule: 'normal',
          });
        }
        if (k % 2 === 1) {
          addSlashBeam(b, x, y + h * 0.25, x + w, y + h * 0.75, '#ef4444', 15);
        }
      });
    }
  } else if (pat === 'dustbelief_spear_storm') {
    // Dustbelief Papyrus: Giant Sweeping Orange Bone-Spears + Alternating Orange/Blue Tall Bones + Fiery Blasters!
    b.targetBox = { w: 360, h: 195 };
    b.turnDuration = 6.4;
    b.turnTimer = 6.4;
    setSoul('red');
    add(0.06, () => sayLive('형의 먼지와 함께...\n주황빛 뼈 창을 받아라!!', 2.6));
    b.activeVial = { id: 'DUSTBELIEF', color: '#f97316', label: '🔥 [DUSTBELIEF PAPYRUS] 주황 뼈 창 & 먼지 폭풍!!' };
    for (let i = 0; i < 6; i++) {
      add(0.35 + i * 0.92, () => {
        const { x, y, w, h } = b.box;
        const isOr = i % 2 === 0;
        spawnTallBone(isOr, isOr ? 'orange' : 'blue', 195);
        if (i % 2 === 1) {
          addBlaster(b, x + w / 2, y - 40, Math.atan2(b.soul.y - (y - 40), b.soul.x - (x + w / 2)), '#ffffff', '#f97316', 32, 0.62);
        }
      });
    }
  } else if (pat === 'king_golden_chains') {
    // King Multiverse!Sans: Golden Chains tightening the Battle Box + Royal Gold Blasters!
    b.targetBox = { w: 350, h: 205 };
    b.turnDuration = 6.4;
    b.turnTimer = 6.4;
    setSoul('red');
    add(0.06, () => sayLive('무릎 꿇어라.\n황금 사슬이 네 공간을 조인다.', 2.6));
    b.activeVial = { id: 'KING_MV', color: '#facc15', label: '👑 [KING MULTIVERSE] 황금 사슬 봉쇄 & 제왕의 심판!!' };
    add(1.4, () => { b.targetBox = { w: 250, h: 180 }; });
    add(3.8, () => { b.targetBox = { w: 340, h: 200 }; });
    for (let i = 0; i < 6; i++) {
      add(0.45 + i * 0.92, () => {
        const { x, y, w, h } = b.box;
        if (i % 2 === 0) {
          addSlashBeam(b, x, y + ((i * 49) % Math.max(30, h - 20)), x + w, y + h - ((i * 49) % Math.max(30, h - 20)), '#facc15', 14);
        } else {
          const bx = i % 4 === 1 ? x - 42 : x + w + 42;
          addBlaster(b, bx, b.soul.y, bx < x ? 0 : Math.PI, '#ffffff', '#facc15', 32, 0.62);
        }
      });
    }
  } else if (pat === 'seraphim_seven_souls') {
    // Seraphim!Sans: 7-Colored Human Soul Ring Volleys + Feathered Angelic Wing Sweeps!
    b.targetBox = { w: 340, h: 215 };
    b.turnDuration = 6.6;
    b.turnTimer = 6.6;
    setSoul('red');
    add(0.06, () => sayLive('일곱 영혼의 의지가\n지금 너를 심판한다!!', 2.6));
    b.activeVial = { id: 'SERAPHIM', color: '#38bdf8', label: '🪽 [SERAPHIM!SANS] 7색 인간 영혼 후광 심판!!' };
    const soulCols = ['#22d3ee', '#fb923c', '#3b82f6', '#a855f7', '#22c55e', '#facc15', '#ef4444'];
    for (let s = 0; s < 7; s++) {
      add(0.35 + s * 0.82, () => {
        const { x, y, w, h } = b.box;
        const col = soulCols[s];
        const sx = x + ((s + 0.5) / 7) * w;
        const ang = Math.atan2(b.soul.y - (y - 24), b.soul.x - sx);
        for (let spread = -1; spread <= 1; spread++) {
          const a = ang + spread * 0.24;
          b.projectiles.push({
            kind: 'orb',
            x: sx,
            y: y - 16,
            vx: Math.cos(a) * 165,
            vy: Math.sin(a) * 165,
            r: 8,
            color: col,
            rule: s === 1 ? 'orange' : s === 0 ? 'blue' : 'normal',
          });
        }
      });
    }
  } else {
    return false;
  }

  q.sort((a, c) => a.at - c.at);
  // Extend every timeline turn to authentic real-video Undertale duration (9.2s~15.1s) with seamless wave looping!
  const lastCueAt = q.length > 0 ? q[q.length - 1].at : 5.0;
  b.patternLoopDur = Math.max(4.8, lastCueAt + 0.95);
  const videoTurnDur = getVideoTurnDuration(b);
  b.turnDuration = Math.max(b.turnDuration || 0, videoTurnDur);
  b.turnTimer = b.turnDuration;
  b.timeline = q;
  b.timelineIdx = 0;
  b.patternTimer = 0;
  return true;
}

function spawnPatternTick(b) {
  const { x, y, w, h } = b.box;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const step = b.patternStep++;
  const inkBoost = b.boss.id === 'ink' ? 1.12 : 1.0;
  const spdMul = (b.phase >= 2 ? 0.90 : b.phase >= 1 ? 0.82 : 0.74) * (b.weakenNext ? 0.78 : 1.0) * inkBoost;
  const boneSpd = spdMul * (b.boss.id === 'ink' ? 1.15 : 1.05); // Fun, readable Sans bone speed!
  const pat = b.patternId;

  if (pat === 'sans_opening_combo') {
    // Authentic Undertale Sans / Last Breath Phase 1 Iconic Opening Attack:
    // Step 0: Blue-Soul Slam DOWN + floor bone eruption -> Steps 1-4: Rapid wave bone corridor -> Steps 5-7: X -> + -> X Gaster Blasters!
    if (step === 0) {
      b.soul.mode = 'blue';
      b.soul.gravDir = 'down';
      b.soul.vy = 680;
      b.slamDir = 'down';
      b.slamTimer = 0.44;
      auAudio.sfx('slam');
      b.screenShake = 11;
      b.wallWarnings.push({ side: 'down', warn: 0.56, active: 0.34, thickness: Math.round(h * 0.28) });
      b.spawnTimer = 0.95;
      return;
    }
    if (step >= 1 && step <= 4) {
      if (b.soul.mode !== 'red') {
        b.soul.mode = 'red';
        b.soul.vx = 0;
        b.soul.vy = 0;
        b.soul.onGround = false;
        auAudio.sfx('soulShift');
      }
      const gapY = y + 28 + Math.sin(step * 0.9) * (h * 0.22) + (h - 90) * 0.25;
      const gapH = 66;
      b.projectiles.push({ kind: 'bone', x: x + w + 10, y, w: 14, h: Math.max(12, gapY - y), vx: -250 * boneSpd, vy: 0, color: '#ffffff', rule: 'normal' });
      b.projectiles.push({ kind: 'bone', x: x + w + 10, y: gapY + gapH, w: 14, h: Math.max(12, y + h - (gapY + gapH)), vx: -250 * boneSpd, vy: 0, color: '#ffffff', rule: 'normal' });
      b.spawnTimer = 0.24;
      return;
    }
    if (step % 2 === 1) {
      // 4-Corner X-Cross High-Speed Gaster Blasters!
      addBlaster(b, x - 34, y - 34, Math.atan2(h, w), '#ffffff', '#38bdf8', 32, 0.44);
      addBlaster(b, x + w + 34, y - 34, Math.atan2(h, -w), '#ffffff', '#38bdf8', 32, 0.44);
    } else {
      // + Vertical & Horizontal High-Speed Gaster Blasters!
      addBlaster(b, cx, y - 38, Math.PI / 2, '#ffffff', '#38bdf8', 34, 0.44);
      addBlaster(b, x - 38, cy, 0, '#ffffff', '#38bdf8', 34, 0.44);
    }
    b.spawnTimer = 0.48;
    return;
  }

  if (pat === 'btt_opening_triple') {
    // Authentic Bad Time Trio Opening: Classic Slam -> Underswap Papyrus Orange/Blue Bone Volley -> Chara X Knife Slashes -> Triple Blasters!
    const sub = step % 4;
    if (sub === 0) {
      b.soul.mode = 'blue';
      b.soul.gravDir = 'down';
      b.soul.vy = 660;
      b.slamDir = 'down';
      b.slamTimer = 0.42;
      auAudio.sfx('slam');
      b.wallWarnings.push({ side: 'down', warn: 0.56, active: 0.30, thickness: Math.round(h * 0.26) });
      b.spawnTimer = 0.85;
    } else if (sub === 1) {
      if (b.soul.mode !== 'red') {
        b.soul.mode = 'red';
        b.soul.vx = 0;
        b.soul.vy = 0;
        b.soul.onGround = false;
        auAudio.sfx('soulShift');
      }
      // Alternate orange (move!) and blue (stop!) cleanly — NEVER spawn opposing full-height orange+blue overlapping at the same time!
      if (Math.floor(step / 4) % 2 === 0) {
        b.projectiles.push({ kind: 'bone', x: x - 14, y: y + 6, w: 14, h: h - 12, vx: 225 * boneSpd, vy: 0, color: '#fb923c', rule: 'orange' });
      } else {
        b.projectiles.push({ kind: 'bone', x: x + w + 14, y: y + 6, w: 14, h: h - 12, vx: -225 * boneSpd, vy: 0, color: '#38bdf8', rule: 'blue' });
      }
      b.spawnTimer = 0.65;
    } else if (sub === 2) {
      addSlashBeam(b, x, y, x + w, y + h, '#ef4444', 16);
      addSlashBeam(b, x + w, y, x, y + h, '#ef4444', 16);
      b.spawnTimer = 0.62;
    } else {
      addBlaster(b, x - 30, y - 30, Math.atan2(h, w), '#ffffff', '#fb923c', 28, 0.52);
      addBlaster(b, x + w + 30, y - 30, Math.atan2(h, -w), '#ffffff', '#38bdf8', 28, 0.52);
      addBlaster(b, cx, y - 34, Math.PI / 2, '#ffffff', '#ef4444', 28, 0.52);
      b.spawnTimer = 0.72;
    }
    return;
  }

  if (pat === 'disbelief_opening_spear') {
    // Authentic Disbelief Papyrus Opening: Orange/Blue Spear Sweep -> Rotating Bone Cross + Aimed Orange Blasters!
    if (step === 2 && !b.spinWheel) {
      b.spinWheel = { angle: 0, speed: 1.55, radius: Math.min(w, h) * 0.40 };
    }
    const isOrange = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: isOrange ? x - 14 : x + w + 14,
      y: y + 6,
      w: 14,
      h: h - 12,
      vx: (isOrange ? 1 : -1) * 235 * boneSpd,
      vy: 0,
      color: isOrange ? '#fb923c' : '#38bdf8',
      rule: isOrange ? 'orange' : 'blue',
    });
    if (step % 2 === 1) {
      const ang = Math.atan2(b.soul.y - (y - 34), b.soul.x - cx);
      addBlaster(b, cx, y - 34, ang, '#ffffff', '#fb923c', 28, 0.54);
    }
    b.spawnTimer = 0.46 / Math.sqrt(spdMul);
    return;
  }

  if (pat === 'four_way_slam') {
    // Authentic Sans / Last Breath / Dusttrust 4-Direction Gravity Wall Slam + Erupting Bone Wall + Fast Cross-Bone!
    const dirs = ['down', 'right', 'up', 'left'];
    const side = dirs[step % 4];
    b.soul.mode = 'blue';
    b.soul.gravDir = side;
    b.soul.onGround = false;
    const slamSpd = 680;
    if (side === 'down') b.soul.vy = slamSpd;
    else if (side === 'up') b.soul.vy = -slamSpd;
    else if (side === 'right') b.soul.vx = slamSpd;
    else b.soul.vx = -slamSpd;
    auAudio.sfx('slam');
    b.slamDir = side;
    b.slamTimer = 0.44;
    b.screenShake = 11;
    b.wallWarnings.push({
      side,
      warn: 0.56,
      active: 0.30,
      thickness: side === 'down' || side === 'up' ? Math.round(h * 0.28) : Math.round(w * 0.24),
    });
    // Rapid cross-box bone sweep accompanying each slam!
    const fromRight = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: fromRight ? x + w + 10 : x - 14,
      y: y + 10 + ((step * 37) % Math.max(24, h - 56)),
      w: 14,
      h: 42,
      vx: (fromRight ? -1 : 1) * 235 * boneSpd,
      vy: 0,
      color: step % 3 === 0 ? '#38bdf8' : '#ffffff',
      rule: step % 3 === 0 ? 'blue' : 'normal',
    });
    if (step % 2 === 1) {
      const aim = Math.atan2(b.soul.y - (y - 34), b.soul.x - cx);
      addBlaster(b, cx, y - 34, aim, '#ffffff', b.boss.accent, 30, 0.54);
    }
    b.spawnTimer = 0.88 / Math.sqrt(spdMul);
    return;
  }

  if (pat === 'platform_bone_zone') {
    // Authentic Sans / Swap Moving Jump Platforms + Rapid High-Speed Floor & Overhead Bone Stream!
    const fromRight = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: fromRight ? x + w + 8 : x - 14,
      y: y + h - 32,
      w: 14,
      h: 32,
      vx: (fromRight ? -1 : 1) * 235 * boneSpd,
      vy: 0,
      color: '#ffffff',
      rule: 'normal',
    });
    if (step % 2 === 1) {
      b.projectiles.push({
        kind: 'bone',
        x: x + w + 8,
        y: y + 6,
        w: 14,
        h: 46,
        vx: -215 * boneSpd,
        vy: 0,
        color: step % 4 === 1 ? '#38bdf8' : '#fb923c',
        rule: step % 4 === 1 ? 'blue' : 'orange',
      });
    }
    if (step % 5 === 2) {
      addBlaster(b, x + w + 36, y + 36, Math.PI, '#ffffff', b.boss.accent, 28, 0.54);
    }
    b.spawnTimer = 0.28 / Math.sqrt(spdMul);
    return;
  }

  if (pat === 'gaster_blaster_circle') {
    // Authentic Sans / Last Breath 360-degree Spiraling Gaster Blaster Ring Finale!!
    const ang = (step * 0.46) % (Math.PI * 2);
    const rx = cx + Math.cos(ang) * (w * 0.62);
    const ry = cy + Math.sin(ang) * (h * 0.68);
    addBlaster(b, rx, ry, ang + Math.PI, '#ffffff', b.boss.accent, 32, 0.44);
    if (b.phase >= 1 && step % 3 === 0) {
      const opp = ang + Math.PI;
      addBlaster(b, cx + Math.cos(opp) * (w * 0.62), cy + Math.sin(opp) * (h * 0.68), ang, '#ffffff', '#ffffff', 26, 0.48);
    }
    b.spawnTimer = 0.34 / Math.sqrt(spdMul);
    return;
  }

  // ===== 1. LAST BREATH PHASE 2: 180° SCREEN FLIP + RAPID HIGH-SPEED BONES + GASTER CROSSFIRE =====
  if (pat === 'ulb_screen_flip') {
    if (step % 5 === 0) {
      b.screenFlip = !b.screenFlip;
      b.flashTimer = 0.14;
      b.soul.gravDir = b.screenFlip ? 'up' : 'down';
      b.soul.vy = b.screenFlip ? -540 : 540;
      b.slamDir = b.screenFlip ? 'up' : 'down';
      b.slamTimer = 0.44;
      auAudio.sfx('slam');
    }
    const fromRight = step % 2 === 0;
    const bh = 36 + (step % 3) * 10;
    b.projectiles.push({
      kind: 'bone',
      x: fromRight ? x + w + 10 : x - 14,
      y: b.screenFlip ? y : y + h - bh,
      w: 14,
      h: bh,
      vx: (fromRight ? -1 : 1) * 240 * boneSpd,
      vy: 0,
      color: step % 3 === 1 ? '#fb923c' : '#ffffff',
      rule: step % 3 === 1 ? 'orange' : 'normal',
    });
    if (step % 3 === 1) {
      addBlaster(b, x - 34, b.soul.y, 0, '#ffffff', '#38bdf8', 30, 0.48);
    }
    b.spawnTimer = 0.34 / Math.sqrt(spdMul);
    return;
  }

  // ===== 2. BAD TIME TRIO: SCREEN-FLASH X / + BLASTER COMBO & BIDIRECTIONAL PLATFORMS =====
  if (pat === 'btt_screen_flash_cross') {
    b.blackoutTimer = 0.08;
    const isX = step % 2 === 0;
    if (isX) {
      addBlaster(b, x - 30, y - 30, Math.atan2(h, w), '#ffffff', '#fb923c', 30, 0.46);
      addBlaster(b, x + w + 30, y - 30, Math.atan2(h, -w), '#ffffff', '#ef4444', 30, 0.46);
    } else {
      addBlaster(b, cx, y - 34, Math.PI / 2, '#ffffff', '#38bdf8', 32, 0.46);
      addBlaster(b, x - 34, cy, 0, '#ffffff', '#fb923c', 32, 0.46);
    }
    // Simultaneous fast Swap blue/orange bone + Storyshift Chara knife sweep!
    b.projectiles.push({
      kind: 'bone',
      x: isX ? x - 14 : x + w + 10,
      y: y + 8,
      w: 13,
      h: h - 16,
      vx: (isX ? 1 : -1) * 230 * boneSpd,
      vy: 0,
      color: isX ? '#22d3ee' : '#fb923c',
      rule: isX ? 'blue' : 'orange',
    });
    addSlashBeam(b, x, b.soul.y, x + w, b.soul.y, '#ef4444', 15);
    b.spawnTimer = 0.62 / Math.sqrt(spdMul);
    return;
  }

  if (pat === 'btt_bidirectional_platforms') {
    const fromRight = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: fromRight ? x + w + 10 : x - 14,
      y: y + h - 30,
      w: 14,
      h: 30,
      vx: (fromRight ? -1 : 1) * 240 * boneSpd,
      vy: 0,
      color: '#ffffff',
      rule: 'normal',
    });
    b.projectiles.push({
      kind: 'bone',
      x: fromRight ? x - 14 : x + w + 10,
      y: y + 4,
      w: 14,
      h: 34,
      vx: (fromRight ? 1 : -1) * 225 * boneSpd,
      vy: 0,
      color: '#22d3ee',
      rule: 'blue',
    });
    if (step % 4 === 0) addSlashBeam(b, x, y + h * 0.42, x + w, y + h * 0.42, '#ef4444', 14);
    b.spawnTimer = 0.28 / Math.sqrt(spdMul);
    return;
  }

  // ===== 3. DISBELIEF PAPYRUS: ROTATING BONE CROSS + HIGH-SPEED ORANGE/BLUE BONE VOLLEY =====
  if (pat === 'disbelief_rotating_cross') {
    const isOrange = step % 2 === 0;
    const fromLeft = step % 4 < 2;
    b.projectiles.push({
      kind: 'bone',
      x: fromLeft ? x - 12 : x + w + 12,
      y: y + 6,
      w: 14,
      h: h - 12,
      vx: (fromLeft ? 1 : -1) * 225 * boneSpd,
      vy: 0,
      color: isOrange ? '#fb923c' : '#38bdf8',
      rule: isOrange ? 'orange' : 'blue',
    });
    if (step % 3 === 1) {
      addBlaster(b, x + w + 34, y + 34 + ((step * 43) % (h - 68)), Math.PI, '#ffffff', '#fb923c', 28, 0.5);
    }
    b.spawnTimer = 0.42 / Math.sqrt(spdMul);
    return;
  }

  // ===== 4A. INK!SANS: MULTI-AU SANS SUMMON ARMY (2~4 AU SANSES PER TURN FIRING THEIR OWN SIGNATURE ATTACKS!) =====
  if (pat === 'ink_summon_sans' || pat === 'ink_summon_army') {
    const pair = b.inkSummon?.pair || [{ id: 'classic', accent: '#38bdf8' }, { id: 'swap', accent: '#22d3ee' }];
    const activeAlly = pair[step % 2];
    const fromRight = step % 2 === 0;

    // Rapid high-speed bones customized to the active summoned AU Sans!
    if (activeAlly.id === 'swap' || activeAlly.id === 'classic') {
      const isBlue = step % 3 === 1;
      b.projectiles.push({
        kind: 'bone',
        x: fromRight ? x + w + 12 : x - 14,
        y: y + 6,
        w: 14,
        h: h - 12,
        vx: (fromRight ? -1 : 1) * 235 * boneSpd,
        vy: 0,
        color: isBlue ? '#38bdf8' : '#fb923c',
        rule: isBlue ? 'blue' : 'orange',
      });
    } else if (activeAlly.id === 'disbelief') {
      b.projectiles.push({
        kind: 'bone',
        x: x + 16 + Math.random() * (w - 32),
        y: y - 22,
        w: 12,
        h: 38,
        vx: 0,
        vy: 255 * boneSpd,
        color: '#fb923c',
        rule: 'normal',
      });
    } else if (activeAlly.id === 'dream') {
      b.projectiles.push({
        kind: 'star',
        x: x + 22 + Math.random() * (w - 44),
        y: y + 8,
        r: 9,
        vx: (Math.random() - 0.5) * 140,
        vy: 165 * spdMul,
        color: '#facc15',
        rule: 'normal',
        bounceExplode: true,
      });
    } else if (activeAlly.id === 'fresh') {
      const cols = ['#ec4899', '#22d3ee', '#fde047', '#4ade80'];
      b.projectiles.push({
        kind: 'bone',
        x: fromRight ? x + w + 24 : x - 24,
        y: y + 20 + ((step * 39) % Math.max(24, h - 46)),
        w: 32,
        h: 14,
        vx: (fromRight ? -1 : 1) * 270 * boneSpd,
        vy: 0,
        color: cols[step % cols.length],
        rule: step % 3 === 0 ? 'orange' : 'normal',
      });
    } else if (activeAlly.id === 'dusttrust') {
      addSlashBeam(b, x + ((step * 51) % w), y, x + w - ((step * 51) % w), y + h, '#a855f7', 16);
    } else if (activeAlly.id === 'error' || activeAlly.id === 'hacker') {
      b.projectiles.push({
        kind: 'bone',
        x: fromRight ? x + w + 14 : x - 14,
        y: y + 16 + ((step * 37) % Math.max(24, h - 56)),
        w: 14,
        h: 44,
        vx: (fromRight ? -1 : 1) * 255 * boneSpd,
        vy: 0,
        color: activeAlly.accent,
        rule: 'normal',
        glitchShift: true,
        shiftCd: 0.28,
      });
    }

    // Co-op Gaster Blasters & Ink Broomie Slash Beams! (5× EXTREME Ink fires double co-op blasters + rainbow slashes!)
    if (step % 2 === 0 || b.boss.id === 'ink') {
      const bx0 = fromRight ? x + w + 34 : x - 34;
      const by0 = y + 26 + ((step * 41) % Math.max(24, h - 52));
      addBlaster(b, bx0, by0, Math.atan2(b.soul.y - by0, b.soul.x - bx0), '#ffffff', activeAlly.accent, 28, b.boss.id === 'ink' ? 0.42 : 0.50);
    }
    if (step % 3 === 1 || (b.boss.id === 'ink' && step % 2 === 1)) {
      const sy = y + 20 + ((step * 53) % Math.max(24, h - 40));
      addSlashBeam(b, x, sy, x + w, y + h - (sy - y), activeAlly.accent, 15);
    }
    b.spawnTimer = (b.boss.id === 'ink' ? 0.25 : 0.40) / Math.sqrt(spdMul);
    return;
  }

  // ===== 4B. HACKER!SANS: TIME FREEZE + CODE OVERRIDE FIREWALL + PIXEL DECONSTRUCTION =====
  if (pat === 'hacker_time_freeze') {
    if (step > 0 && step % 3 === 0) {
      // Authentic Hackertale Wrist-Tablet Time Pause! Freezes projectiles mid-air while aiming a flanking Matrix Blaster!
      b.timeFreeze = 0.44;
      b.flashTimer = 0.08;
      auAudio.sfx('glitch');
      const ang = Math.atan2(b.soul.y - (y - 32), b.soul.x - cx);
      addBlaster(b, cx, y - 32, ang, '#ffffff', '#22c55e', 30, 0.56);
    }
    const fromRight = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: fromRight ? x + w + 12 : x - 14,
      y: y + 12 + ((step * 43) % Math.max(24, h - 56)),
      w: 14,
      h: 44,
      vx: (fromRight ? -1 : 1) * 255 * boneSpd,
      vy: 0,
      color: step % 3 === 0 ? '#a855f7' : '#22c55e',
      rule: step % 4 === 1 ? 'blue' : 'normal',
    });
    b.spawnTimer = 0.34 / Math.sqrt(spdMul);
    return;
  }

  if (pat === 'hacker_code_override') {
    const horiz = step % 2 === 0;
    b.dataStreams.push({
      horiz,
      pos: horiz ? y + 18 + ((step * 47) % Math.max(20, h - 36)) : x + 22 + ((step * 61) % Math.max(20, w - 44)),
      warn: 0.52,
      active: 0.30,
      thick: 18,
    });
    if (step % 3 === 0) {
      b.errorPopups.push({
        x: x + 10 + Math.random() * Math.max(20, w - 134),
        y: y + 10 + Math.random() * Math.max(20, h - 52),
        w: 126,
        h: 40,
        ttl: 1.3,
        title: step % 6 === 0 ? 'SUDO_OVERRIDE.sh' : 'LV_200_BREACH',
      });
    }
    b.projectiles.push({
      kind: 'bone',
      x: horiz ? x + w + 12 : x - 14,
      y: y + h - 42,
      w: 14,
      h: 42,
      vx: (horiz ? -1 : 1) * 245 * boneSpd,
      vy: 0,
      color: '#4ade80',
      rule: 'normal',
    });
    b.spawnTimer = 0.42 / Math.sqrt(spdMul);
    return;
  }

  if (pat === 'hacker_pixel_deconstruct') {
    const corners = [[x - 30, y - 30], [x + w + 30, y - 30], [x - 30, y + h + 30], [x + w + 30, y + h + 30]];
    const [bx0, by0] = corners[step % 4];
    addBlaster(b, bx0, by0, Math.atan2(b.soul.y - by0, b.soul.x - bx0), '#ffffff', step % 2 === 0 ? '#22c55e' : '#a855f7', 28, 0.52);
    b.projectiles.push({
      kind: 'bone',
      x: step % 2 === 0 ? x - 14 : x + w + 14,
      y: y + 14 + ((step * 39) % Math.max(24, h - 58)),
      w: 14,
      h: 44,
      vx: (step % 2 === 0 ? 1 : -1) * 260 * boneSpd,
      vy: 0,
      color: '#22c55e',
      rule: 'normal',
      glitchShift: true,
      shiftCd: 0.28,
    });
    b.spawnTimer = 0.38 / Math.sqrt(spdMul);
    return;
  }

  // ===== 4C. CROSS!SANS (X-TALE / DUDELPA STYLE): OVERWRITE BLACKOUT + GIANT X-KNIFE + HIGH-SPEED BONE WAVES =====
  if (pat === 'cross_overwrite_slash') {
    const sub = step % 4;
    if (sub === 0) {
      b.blackoutTimer = 0.07;
      b.flashTimer = 0.08;
      // Giant X-Event Cross Hack-Knife Slashes!
      addSlashBeam(b, x, y, x + w, y + h, '#ef4444', 18);
      addSlashBeam(b, x + w, y, x, y + h, '#a855f7', 16);
      b.activeVial = { id: 'OVERWRITE', color: '#a855f7', label: '⚔️ [CROSS: OVERWRITE] X-핵나이프 현실 절단!!' };
    } else if (sub === 2) {
      // Aimed X-Blaster + Horizontal Crimson Slash!
      const sideX = step % 8 < 4 ? x - 34 : x + w + 34;
      addBlaster(b, sideX, b.soul.y, sideX < cx ? 0 : Math.PI, '#ffffff', '#ef4444', 30, 0.46);
      addSlashBeam(b, x, b.soul.y, x + w, b.soul.y, '#ef4444', 14);
    } else {
      const fromRight = step % 2 === 0;
      b.projectiles.push({
        kind: 'bone',
        x: fromRight ? x + w + 14 : x - 14,
        y: y + 8 + ((step * 43) % Math.max(24, h - 54)),
        w: 14,
        h: 48,
        vx: (fromRight ? -1 : 1) * 270 * boneSpd,
        vy: 0,
        color: step % 2 === 0 ? '#ef4444' : '#ffffff',
        rule: step % 4 === 1 ? 'orange' : 'normal',
      });
    }
    b.spawnTimer = 0.36 / Math.sqrt(spdMul);
    return;
  }

  // ===== 4D. KILLER!SANS (DUDELPA SOMETHING NEW STYLE): LOCK-ON TARGET + KNIFE FAN + FLOOR BONES =====
  if (pat === 'killer_target_knives') {
    b.reticles.push({ x: b.soul.x, y: b.soul.y, warn: 0.48, fired: false });
    const fromLeft = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: fromLeft ? x - 14 : x + w + 14,
      y: step % 4 < 2 ? y + h - 50 : y,
      w: 14,
      h: 50,
      vx: (fromLeft ? 1 : -1) * 265 * boneSpd,
      vy: 0,
      color: '#dc2626',
      rule: 'normal',
    });
    if (step % 2 === 1) {
      addSlashBeam(b, x, b.soul.y, x + w, b.soul.y, '#dc2626', 15);
      const ox = fromLeft ? x + 16 : x + w - 16;
      const aim = Math.atan2(b.soul.y - (y + 10), b.soul.x - ox);
      for (const sp of [-0.22, 0, 0.22]) {
        b.projectiles.push({
          kind: 'orb',
          x: ox,
          y: y + 10,
          r: 6,
          vx: Math.cos(aim + sp) * 215 * spdMul,
          vy: Math.sin(aim + sp) * 215 * spdMul,
          color: '#ef4444',
          rule: 'normal',
        });
      }
    }
    b.spawnTimer = 0.38 / Math.sqrt(spdMul);
    return;
  }

  // ===== 4. INK!SANS: PAINT VIAL CYCLING + BROOMIE INK-BLOT SURGES =====
  if (pat === 'ink_vial_shift') {
    const vials = [
      { id: 'RED', color: '#ef4444', label: '🔴 RED VIAL (화염 탄막)' },
      { id: 'BLUE', color: '#38bdf8', label: '🔵 BLUE VIAL (초고속 파란 뼈)' },
      { id: 'YELLOW', color: '#facc15', label: '🟡 YELLOW VIAL (번개 광선)' },
      { id: 'PURPLE', color: '#c084fc', label: '🟣 PURPLE VIAL (붓 휩쓸기)' },
    ];
    const v = vials[Math.floor(step / 2) % vials.length];
    b.activeVial = v;
    if (v.id === 'RED') {
      for (let k = -2; k <= 2; k++) {
        const a = Math.atan2(b.soul.y - y, b.soul.x - cx) + k * 0.25;
        b.projectiles.push({ kind: 'orb', x: cx, y: y + 8, r: 7, vx: Math.cos(a) * 195 * spdMul, vy: Math.sin(a) * 195 * spdMul, color: '#ef4444', rule: 'normal' });
      }
    } else if (v.id === 'BLUE') {
      b.projectiles.push({ kind: 'bone', x: x + w + 10, y: y + 6, w: 14, h: h - 12, vx: -240 * boneSpd, vy: 0, color: '#38bdf8', rule: 'blue' });
    } else if (v.id === 'YELLOW') {
      addBlaster(b, x + 28 + ((step * 67) % (w - 56)), y - 32, Math.PI / 2, '#ffffff', '#facc15', 28, 0.45);
    } else {
      addSlashBeam(b, x, y + ((step * 47) % h), x + w, y + h - ((step * 47) % h), '#c084fc', 18);
    }
    b.spawnTimer = (v.id === 'BLUE' ? 0.34 : 0.48) / Math.sqrt(spdMul);
    return;
  }

  // ===== 5. DUSTTRUST & DUSTDUST: DYNAMIC SHRINKING/MOVING BOX + VIOLENT SWORDS/HIGH-SPEED BONES =====
  if (pat === 'dusttrust_box_shrink' || pat === 'dustdust_shrinking_maze') {
    b.boxShrink = Math.min(0.85, (b.boxShrink || 0) + 0.08);
    if (pat === 'dusttrust_box_shrink') {
      if (step % 2 === 0) addSlashBeam(b, x + ((step * 51) % w), y, x + w - ((step * 51) % w), y + h, '#c084fc', 16);
      b.projectiles.push({
        kind: 'bone',
        x: step % 2 === 0 ? x - 12 : x + w + 12,
        y: y + 10,
        w: 13,
        h: h - 20,
        vx: (step % 2 === 0 ? 1 : -1) * 235 * boneSpd,
        vy: 0,
        color: step % 2 === 0 ? '#fb923c' : '#22d3ee',
        rule: step % 2 === 0 ? 'orange' : 'blue',
      });
      b.spawnTimer = 0.36 / Math.sqrt(spdMul);
    } else {
      for (let k = 0; k < 2; k++) {
        b.projectiles.push({
          kind: 'bone',
          x: x + 12 + Math.random() * (w - 24),
          y: y - 18,
          w: 11,
          h: 34,
          vx: 0,
          vy: 265 * boneSpd,
          color: '#ef4444',
          rule: 'normal',
        });
      }
      if (step % 3 === 0) addBlaster(b, x - 34, b.soul.y, 0, '#ffffff', '#ef4444', 28, 0.46);
      b.spawnTimer = 0.32 / Math.sqrt(spdMul);
    }
    return;
  }

  // ===== 6. ERROR!SANS: TELEPORTING GLITCH BONES + FAKE [ERROR] POPUP CRASHES + BLUE STRINGS =====
  if (pat === 'error_popup_crash') {
    if (step % 4 === 0) {
      b.errorPopups.push({
        x: x + 10 + Math.random() * Math.max(20, w - 130),
        y: y + 10 + Math.random() * Math.max(20, h - 55),
        w: 118,
        h: 42,
        ttl: 1.5,
        title: step % 8 === 0 ? 'ERROR: 0x00FF' : 'ANOMALY FOUND',
      });
    }
    // Blistering fast glitch-teleporting bone that randomly jumps Y mid-flight!
    b.projectiles.push({
      kind: 'bone',
      x: step % 2 === 0 ? x - 14 : x + w + 14,
      y: y + 16 + ((step * 37) % (h - 60)),
      w: 14,
      h: 44,
      vx: (step % 2 === 0 ? 1 : -1) * 250 * boneSpd,
      vy: 0,
      color: step % 2 === 0 ? '#3b82f6' : '#ef4444',
      rule: 'normal',
      glitchShift: true,
      shiftCd: 0.28,
    });
    if (step % 2 === 0) {
      const sx = x + 22 + ((step * 61) % (w - 44));
      addSlashBeam(b, sx, y - 8, sx, y + h + 8, '#3b82f6', 12);
    }
    b.spawnTimer = 0.34 / Math.sqrt(spdMul);
    return;
  }

  // ===== 6B. ERROR!SANS PHASE 3: ANTI-VOID DELETION (STRINGS + POPUPS + 4-CORNER BLASTERS + HIGH-SPEED GLITCH BONES!) =====
  if (pat === 'error_antivoid_deletion') {
    if (step % 4 === 0) {
      b.blackoutTimer = 0.06;
      b.errorPopups.push({
        x: x + 8 + Math.random() * Math.max(20, w - 132),
        y: y + 8 + Math.random() * Math.max(20, h - 52),
        w: 124,
        h: 42,
        ttl: 1.4,
        title: 'DELETING_SOUL.exe',
        fatal: step % 8 === 0,
      });
    }
    if (step % 2 === 0) {
      const sx = x + 18 + ((step * 57) % (w - 36));
      const sy = y + 18 + ((step * 43) % (h - 36));
      addSlashBeam(b, sx, y - 8, sx, y + h + 8, '#3b82f6', 13);
      addSlashBeam(b, x - 8, sy, x + w + 8, sy, '#ef4444', 13);
    }
    if (step % 2 === 1) {
      const corners = [[x - 30, y - 30], [x + w + 30, y - 30], [x - 30, y + h + 30], [x + w + 30, y + h + 30]];
      const [bx0, by0] = corners[step % 4];
      addBlaster(b, bx0, by0, Math.atan2(b.soul.y - by0, b.soul.x - bx0), '#ffffff', step % 2 === 0 ? '#3b82f6' : '#ef4444', 30, 0.44);
    }
    // Blistering rapid glitch bones!
    b.projectiles.push({
      kind: 'bone',
      x: step % 2 === 0 ? x - 14 : x + w + 14,
      y: y + 16 + ((step * 37) % (h - 60)),
      w: 14,
      h: 46,
      vx: (step % 2 === 0 ? 1 : -1) * 265 * boneSpd,
      vy: 0,
      color: '#38bdf8',
      rule: 'normal',
      glitchShift: true,
      shiftCd: 0.25,
    });
    b.spawnTimer = 0.34 / Math.sqrt(spdMul);
    return;
  }

  // ===== 7. FATAL_ERROR!SANS: CRIMSON BINARY 0101 DATA STREAMS + OVERCLOCKED MINI-BLASTERS =====
  if (pat === 'fatal_data_stream') {
    const horiz = step % 2 === 0;
    b.dataStreams.push({
      horiz,
      pos: horiz ? y + 18 + ((step * 43) % (h - 36)) : x + 20 + ((step * 59) % (w - 40)),
      warn: 0.44,
      active: 0.34,
      thick: 20,
    });
    if (step % 3 === 0) {
      b.errorPopups.push({
        x: x + 12 + Math.random() * Math.max(20, w - 135),
        y: y + 12 + Math.random() * Math.max(20, h - 52),
        w: 124,
        h: 40,
        ttl: 1.2,
        title: 'FATAL_ERROR 99%',
        fatal: true,
      });
    }
    if (step % 2 === 1) {
      const ang = Math.atan2(b.soul.y - (y - 30), b.soul.x - (x + w + 30));
      addBlaster(b, x + w + 30, y - 30, ang, '#ffffff', '#dc2626', 24, 0.42);
    }
    b.spawnTimer = 0.5 / Math.sqrt(spdMul);
    return;
  }

  // ===== 8. NIGHTMARE!SANS: HOMING NEGATIVE APPLE ORBS (SLOW DEBUFF!) + STALACTITE NIGHT-BONES =====
  if (pat === 'nightmare_homing_apples') {
    const ox = step % 2 === 0 ? x + 16 : x + w - 16;
    const oy = y + 16;
    b.projectiles.push({
      kind: 'orb',
      x: ox,
      y: oy,
      r: 8,
      vx: (b.soul.x - ox) * 0.7,
      vy: (b.soul.y - oy) * 0.7,
      color: '#06b6d4',
      rule: 'normal',
      homing: true,
      inflictsSlow: true,
    });
    // High-speed spiked night-bones from ceiling & floor!
    const top = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: x + w + 10,
      y: top ? y : y + h - 54,
      w: 14,
      h: 54,
      vx: -240 * boneSpd,
      vy: 0,
      color: '#0e7490',
      rule: 'normal',
    });
    if (step % 2 === 1) {
      addSlashBeam(b, x, b.soul.y, x + w, b.soul.y + (Math.random() - 0.5) * 40, '#06b6d4', 20);
    }
    b.spawnTimer = 0.42 / Math.sqrt(spdMul);
    return;
  }

  // ===== 9. DREAM!SANS: TRACKING GOLDEN RETICLES + EXPLODING DREAM STAR FRAGMENTS =====
  if (pat === 'dream_reticle_arrows') {
    b.reticles.push({
      x: b.soul.x,
      y: b.soul.y,
      warn: 0.52,
      fired: false,
    });
    if (step % 2 === 0) {
      b.projectiles.push({
        kind: 'star',
        x: x + 20 + Math.random() * (w - 40),
        y: y + 10,
        r: 9,
        vx: (Math.random() - 0.5) * 140,
        vy: 155 * spdMul,
        color: '#facc15',
        rule: 'normal',
        bounceExplode: true,
      });
    }
    b.spawnTimer = 0.54 / Math.sqrt(spdMul);
    return;
  }

  // ===== 10. FRESH!SANS: 90s NEON SKATEBOARD FLOOR DASHES + YOLO DISCO BEAMS =====
  if (pat === 'fresh_skate_chaos') {
    const fromLeft = step % 2 === 0;
    const cols = ['#ec4899', '#22d3ee', '#fde047', '#4ade80'];
    const c = cols[step % cols.length];
    b.projectiles.push({
      kind: 'bone',
      x: fromLeft ? x - 26 : x + w + 26,
      y: y + 22 + ((step * 39) % (h - 50)),
      w: 32,
      h: 14,
      vx: (fromLeft ? 1 : -1) * 280 * boneSpd,
      vy: 0,
      color: c,
      rule: step % 3 === 0 ? 'orange' : 'normal',
    });
    if (step % 3 === 0) {
      addSlashBeam(b, x, y + ((step * 53) % h), x + w, y + ((step * 53) % h), c, 14);
    }
    b.spawnTimer = 0.26 / Math.sqrt(spdMul);
    return;
  }

  // ===== 11. UNDERSWAP!SANS: SYMMETRICAL X / + CROSS BLASTERS + FAST BLUE/ORANGE BONE RHYTHM =====
  if (pat === 'swap_symmetrical_blasters') {
    const isPlus = step % 2 === 0;
    if (step % 2 === 0) {
      if (step % 4 === 0) {
        addBlaster(b, cx, y - 34, Math.PI / 2, '#ffffff', '#22d3ee', 28, 0.5);
        addBlaster(b, x - 34, cy, 0, '#ffffff', '#22d3ee', 28, 0.5);
      } else {
        addBlaster(b, x - 30, y - 30, Math.atan2(h, w), '#ffffff', '#38bdf8', 28, 0.5);
        addBlaster(b, x + w + 30, y - 30, Math.atan2(h, -w), '#ffffff', '#38bdf8', 28, 0.5);
      }
    }
    b.projectiles.push({
      kind: 'bone',
      x: isPlus ? x + w + 10 : x - 14,
      y: y + 8,
      w: 13,
      h: h - 16,
      vx: (isPlus ? -1 : 1) * 240 * boneSpd,
      vy: 0,
      color: isPlus ? '#22d3ee' : '#fb923c',
      rule: isPlus ? 'blue' : 'orange',
    });
    b.spawnTimer = 0.40 / Math.sqrt(spdMul);
    return;
  }

  if (pat === 'orange_blue_bones') {
    const isOrange = step % 2 === 0;
    const fromLeft = step % 4 < 2;
    b.projectiles.push({
      kind: 'bone',
      x: fromLeft ? x - 12 : x + w + 12,
      y: y + 6,
      w: 14,
      h: h - 12,
      vx: (fromLeft ? 1 : -1) * 235 * boneSpd,
      vy: 0,
      color: isOrange ? '#fb923c' : '#38bdf8',
      rule: isOrange ? 'orange' : 'blue',
    });
    b.spawnTimer = 0.36 / Math.sqrt(spdMul);
  } else if (pat === 'gravity_bone_hops') {
    const bh = 36 + (step % 3) * 14;
    const fromRight = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: fromRight ? x + w + 10 : x - 14,
      y: y + h - bh,
      w: 14,
      h: bh,
      vx: (fromRight ? -1 : 1) * 250 * boneSpd,
      vy: 0,
      color: '#ffffff',
      rule: 'normal',
    });
    b.spawnTimer = 0.32 / Math.sqrt(spdMul);
  } else if (pat === 'gravity_slam_bones') {
    if (step % 4 === 0) {
      auAudio.sfx('slam');
      b.screenShake = 8;
      b.soul.vy = 520;
    }
    const bh = 42 + (step % 2) * 16;
    b.projectiles.push({
      kind: 'bone',
      x: x + w + 10,
      y: y + h - bh,
      w: 14,
      h: bh,
      vx: -260 * boneSpd,
      vy: 0,
      color: step % 3 === 1 ? '#fb923c' : '#ffffff',
      rule: step % 3 === 1 ? 'orange' : 'normal',
    });
    if (step % 3 === 1) {
      addBlaster(b, x + w + 38, y + 36, Math.PI, '#ffffff', b.boss.accent, 28);
    }
    b.spawnTimer = 0.34 / Math.sqrt(spdMul);
  } else if (pat === 'bone_corridor') {
    const gapY = y + 34 + Math.sin(step * 0.55) * (h * 0.24) + (h - 90) * 0.25;
    const gapH = 68;
    b.projectiles.push({
      kind: 'bone',
      x: x + w + 10,
      y,
      w: 14,
      h: Math.max(14, gapY - y),
      vx: -245 * boneSpd,
      vy: 0,
      color: '#ffffff',
      rule: 'normal',
    });
    b.projectiles.push({
      kind: 'bone',
      x: x + w + 10,
      y: gapY + gapH,
      w: 14,
      h: Math.max(14, y + h - (gapY + gapH)),
      vx: -245 * boneSpd,
      vy: 0,
      color: '#ffffff',
      rule: 'normal',
    });
    b.spawnTimer = 0.22 / Math.sqrt(spdMul);
  } else if (pat === 'classic_blaster_sweep' || pat === 'rainbow_blasters') {
    const aim = Math.atan2(b.soul.y - (y - 36), b.soul.x - (x + ((step * 83) % w)));
    const bx = x + ((step * 83) % w);
    const col = pat === 'rainbow_blasters' ? `hsl(${(step * 55) % 360}, 95%, 62%)` : b.boss.accent;
    addBlaster(b, bx, y - 38, aim, '#f8fafc', col, 32, 0.44);
    b.spawnTimer = 0.42 / spdMul;
  } else if (pat === 'blaster_ring') {
    const ang = (step * 0.68) % (Math.PI * 2);
    const rx = cx + Math.cos(ang) * (w * 0.68);
    const ry = cy + Math.sin(ang) * (h * 0.72);
    addBlaster(b, rx, ry, ang + Math.PI, '#f8fafc', b.boss.accent, 30, 0.42);
    b.spawnTimer = 0.36 / spdMul;
  } else if (pat === 'gaster_hand_lasers') {
    const horiz = step % 2 === 0;
    if (horiz) {
      const py = y + 24 + ((step * 47) % (h - 48));
      addBlaster(b, x - 38, py, 0, '#e2e8f0', '#38bdf8', 32, 0.44);
    } else {
      const px = x + 28 + ((step * 61) % (w - 56));
      addBlaster(b, px, y - 38, Math.PI / 2, '#e2e8f0', '#a855f7', 32, 0.44);
    }
    b.spawnTimer = 0.38 / spdMul;
  } else if (pat === 'disbelief_cross_blasters' || pat === 'disbelief_spin_spear') {
    const ang = step * 0.62;
    const rad = 18;
    for (let k = 0; k < 4; k++) {
      const a = ang + (k * Math.PI) / 2;
      b.projectiles.push({
        kind: 'orb',
        x: cx + Math.cos(a) * rad,
        y: cy + Math.sin(a) * rad,
        r: 7,
        vx: Math.cos(a) * 175 * spdMul,
        vy: Math.sin(a) * 175 * spdMul,
        color: k % 2 === 0 ? '#fb923c' : '#38bdf8',
        rule: k % 2 === 0 ? 'orange' : 'normal',
      });
    }
    if (step % 3 === 0) {
      addBlaster(b, x - 32, y + 32, 0.35, '#fb923c', '#f97316', 28);
      addBlaster(b, x + w + 32, y + 32, Math.PI - 0.35, '#fb923c', '#f97316', 28);
    }
    b.spawnTimer = 0.55 / spdMul;
  } else if (pat === 'bone_spear_rain' || pat === 'crimson_bone_rain') {
    const isCrim = pat === 'crimson_bone_rain';
    for (let k = 0; k < 2; k++) {
      b.projectiles.push({
        kind: 'bone',
        x: x + 14 + Math.random() * (w - 28),
        y: y - 24,
        w: 11,
        h: 34,
        vx: (Math.random() - 0.5) * 45,
        vy: (240 + Math.random() * 70) * boneSpd,
        color: isCrim ? '#ef4444' : '#fb923c',
        rule: 'normal',
      });
    }
    b.spawnTimer = 0.24 / Math.sqrt(spdMul);
  } else if (pat === 'trio_combo_wave') {
    const sub = step % 3;
    // Fast Swap bone stream on every step!
    b.projectiles.push({
      kind: 'bone',
      x: step % 2 === 0 ? x - 12 : x + w + 12,
      y: y + 8,
      w: 13,
      h: h - 16,
      vx: (step % 2 === 0 ? 1 : -1) * 235 * boneSpd,
      vy: 0,
      color: sub === 1 ? '#22d3ee' : '#fb923c',
      rule: sub === 1 ? 'blue' : 'orange',
    });
    if (sub === 0) {
      addBlaster(b, x + w + 34, b.soul.y, Math.PI, '#ffffff', '#38bdf8', 30);
    } else if (sub === 2) {
      addSlashBeam(b, x, y + ((step * 37) % h), x + w, y + h - ((step * 37) % h), '#ef4444', 18);
    }
    b.spawnTimer = 0.38 / Math.sqrt(spdMul);
  } else if (pat === 'chara_knife_slashes' || pat === 'dusttrust_swords' || pat === 'fatal_code_tears') {
    const col = pat === 'dusttrust_swords' ? '#c084fc' : '#ef4444';
    const vertical = step % 2 === 0;
    if (vertical) {
      const sx = x + 22 + ((step * 67) % (w - 44));
      addSlashBeam(b, sx, y - 8, sx + (Math.random() - 0.5) * 60, y + h + 8, col, 18);
    } else {
      const sy = y + 20 + ((step * 53) % (h - 40));
      addSlashBeam(b, x - 8, sy, x + w + 8, sy + (Math.random() - 0.5) * 40, col, 18);
    }
    b.spawnTimer = 0.52 / spdMul;
  } else if (pat === 'ink_brush_splash' || pat === 'ink_puddle_bones') {
    const px = x + 30 + Math.random() * (w - 60);
    const py = pat === 'ink_puddle_bones' ? y + h - 8 : y + 16;
    const hue = (step * 55) % 360;
    for (let k = -2; k <= 2; k++) {
      const ang = (pat === 'ink_puddle_bones' ? -Math.PI / 2 : Math.PI / 2) + k * 0.34;
      b.projectiles.push({
        kind: 'orb',
        x: px,
        y: py,
        r: 7,
        vx: Math.cos(ang) * 185 * spdMul,
        vy: Math.sin(ang) * 185 * spdMul,
        color: `hsl(${(hue + k * 25) % 360}, 95%, 62%)`,
        rule: 'normal',
      });
    }
    b.spawnTimer = 0.62 / spdMul;
  } else if (pat === 'fresh_disco_grid' || pat === 'fresh_neon_stars') {
    const cols = ['#ec4899', '#22d3ee', '#fde047', '#4ade80'];
    const c = cols[step % cols.length];
    if (pat === 'fresh_disco_grid' && step % 2 === 0) {
      const sy = y + 24 + ((step * 43) % (h - 48));
      addSlashBeam(b, x, sy, x + w, sy, c, 14);
    }
    const sx = x + 20 + Math.random() * (w - 40);
    b.projectiles.push({
      kind: 'star',
      x: sx,
      y: y - 10,
      r: 9,
      vx: (Math.random() - 0.5) * 130,
      vy: 175 * spdMul,
      color: c,
      rule: 'normal',
    });
    b.spawnTimer = 0.46 / spdMul;
  } else if (pat === 'dust_spiral_bones' || pat === 'swap_star_bones') {
    const isSwap = pat === 'swap_star_bones';
    const baseA = step * 0.55;
    for (let k = 0; k < 3; k++) {
      const a = baseA + (k * Math.PI * 2) / 3;
      b.projectiles.push({
        kind: isSwap ? 'star' : 'orb',
        x: cx,
        y: y - 10,
        r: 7,
        vx: Math.cos(a) * 175 * spdMul,
        vy: Math.abs(Math.sin(a)) * 165 * spdMul + 55,
        color: isSwap ? (k === 0 ? '#22d3ee' : '#fb923c') : '#a855f7',
        rule: isSwap && k === 0 ? 'blue' : 'normal',
      });
    }
    b.spawnTimer = 0.48 / spdMul;
  } else if (pat === 'error_puppet_strings' || pat === 'glitch_bones') {
    if (pat === 'error_puppet_strings') {
      const sx = x + 20 + ((step * 59) % (w - 40));
      addSlashBeam(b, sx, y - 10, sx, y + h + 10, '#3b82f6', 12);
      if (step % 2 === 1) {
        const sy = y + 24 + ((step * 41) % (h - 48));
        addSlashBeam(b, x - 10, sy, x + w + 10, sy, '#ef4444', 12);
      }
    } else {
      b.projectiles.push({
        kind: 'bone',
        x: step % 2 === 0 ? x - 12 : x + w + 12,
        y: y + 18 + ((step * 39) % (h - 70)),
        w: 14,
        h: 44,
        vx: (step % 2 === 0 ? 1 : -1) * 265 * boneSpd,
        vy: 0,
        color: step % 3 === 0 ? '#ef4444' : '#3b82f6',
        rule: 'normal',
      });
    }
    b.spawnTimer = (pat === 'glitch_bones' ? 0.26 : 0.46) / Math.sqrt(spdMul);
  } else if (pat === 'nightmare_tentacles' || pat === 'black_apple_burst') {
    if (pat === 'nightmare_tentacles') {
      const side = step % 4;
      if (side === 0) addSlashBeam(b, x, y + 32 + Math.random() * (h - 64), x + w, b.soul.y, '#06b6d4', 22);
      else if (side === 1) addSlashBeam(b, x + w, y + 32 + Math.random() * (h - 64), x, b.soul.y, '#06b6d4', 22);
      else if (side === 2) addSlashBeam(b, b.soul.x, y, b.soul.x, y + h, '#0e7490', 22);
      else addSlashBeam(b, x, y, x + w, y + h, '#06b6d4', 20);
      b.spawnTimer = 0.58 / spdMul;
    } else {
      const ox = x + 40 + Math.random() * (w - 80);
      const oy = y + 30 + Math.random() * (h - 60);
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + step * 0.2;
        b.projectiles.push({
          kind: 'orb',
          x: ox,
          y: oy,
          r: 6,
          vx: Math.cos(a) * 165 * spdMul,
          vy: Math.sin(a) * 165 * spdMul,
          color: k % 2 === 0 ? '#06b6d4' : '#334155',
          rule: 'normal',
        });
      }
      b.spawnTimer = 0.78 / spdMul;
    }
  } else if (pat === 'dream_star_arrows' || pat === 'dream_sun_rings' || pat === 'dream_light_beams') {
    if (pat === 'dream_light_beams') {
      const ang = Math.atan2(b.soul.y - (y - 30), b.soul.x - cx);
      addBlaster(b, cx + (step % 2 === 0 ? -90 : 90), y - 30, ang, '#fef08a', '#facc15', 28);
      b.spawnTimer = 0.65 / spdMul;
    } else if (pat === 'dream_sun_rings') {
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + step * 0.35;
        b.projectiles.push({
          kind: 'star',
          x: cx,
          y: y + 18,
          r: 7,
          vx: Math.cos(a) * 170 * spdMul,
          vy: Math.sin(a) * 170 * spdMul,
          color: '#fde047',
          rule: 'normal',
        });
      }
      b.spawnTimer = 0.72 / spdMul;
    } else {
      const ax = x + 16 + Math.random() * (w - 32);
      const ang = Math.atan2(b.soul.y - (y - 16), b.soul.x - ax);
      for (const spread of [-0.22, 0, 0.22]) {
        b.projectiles.push({
          kind: 'star',
          x: ax,
          y: y - 16,
          r: 7,
          vx: Math.cos(ang + spread) * 235 * spdMul,
          vy: Math.sin(ang + spread) * 235 * spdMul,
          color: '#facc15',
          rule: 'normal',
        });
      }
      b.spawnTimer = 0.62 / spdMul;
    }
  } else if (pat === 'dust_phantom_barrage') {
    // Dust!Sans (Dudelpa Dusttale LV19): Phantom Papyrus Tall Orange/Blue Bones + Red/Cyan Blasters + Bone Corridor!
    const fromL = step % 2 === 0;
    if (step % 4 === 2) {
      const isBlue = step % 8 === 2;
      b.projectiles.push({
        kind: 'bone',
        x: fromL ? x - 14 : x + w + 14,
        y: y + 6,
        w: 14,
        h: h - 12,
        vx: (fromL ? 1 : -1) * 245 * boneSpd,
        vy: 0,
        color: isBlue ? '#38bdf8' : '#fb923c',
        rule: isBlue ? 'blue' : 'orange',
      });
    } else {
      b.projectiles.push({
        kind: 'bone',
        x: fromL ? x - 14 : x + w + 14,
        y: y + 10 + ((step * 41) % Math.max(20, h - 58)),
        w: 13,
        h: 48,
        vx: (fromL ? 1 : -1) * 270 * boneSpd,
        vy: 0,
        color: step % 3 === 0 ? '#38bdf8' : '#ef4444',
        rule: step % 3 === 0 ? 'blue' : 'normal',
      });
    }
    if (step % 3 === 0) {
      const bx0 = fromL ? x - 34 : x + w + 34;
      addBlaster(b, bx0, b.soul.y, fromL ? 0 : Math.PI, '#ffffff', step % 6 === 0 ? '#ef4444' : '#38bdf8', 28, 0.45);
    }
    b.spawnTimer = 0.34 / Math.sqrt(spdMul);
  } else if (pat === 'horror_cleaver_chop') {
    // Horror!Sans (Dudelpa Horrortale): Heavy Floor Slam + Giant Crimson Cleaver Chops + Jagged Floor Spikes!
    if (step % 5 === 0) {
      b.slamDir = 'down';
      b.slamTimer = 0.42;
      b.screenShake = 11;
      auAudio.sfx('slam');
      b.wallWarnings.push({ side: 'down', warn: 0.56, active: 0.28, thickness: Math.round(h * 0.24) });
    }
    const sx = x + 22 + ((step * 71) % Math.max(30, w - 44));
    addSlashBeam(b, sx - 20, y - 10, sx + 20, y + h + 10, '#dc2626', 24);
    b.projectiles.push({
      kind: 'bone',
      x: step % 2 === 0 ? x - 12 : x + w + 12,
      y: y + h - 48,
      w: 14,
      h: 48,
      vx: (step % 2 === 0 ? 1 : -1) * 255 * boneSpd,
      vy: 0,
      color: '#dc2626',
      rule: 'normal',
    });
    b.spawnTimer = 0.46 / Math.sqrt(spdMul);
  } else if (pat === 'fell_crimson_blasters') {
    // Fell!Sans (Dudelpa Underfell): Aggressive Crimson X-Blasters + Staggered Red/Orange Bones!
    if (step % 2 === 0) {
      addBlaster(b, x - 32, y - 28, Math.atan2(b.soul.y - (y - 28), b.soul.x - (x - 32)), '#ffffff', '#ef4444', 28, 0.44);
      addBlaster(b, x + w + 32, y - 28, Math.atan2(b.soul.y - (y - 28), b.soul.x - (x + w + 32)), '#ffffff', '#ef4444', 28, 0.44);
    }
    b.projectiles.push({
      kind: 'bone',
      x: step % 2 === 0 ? x - 14 : x + w + 14,
      y: y + 10,
      w: 14,
      h: h - 20,
      vx: (step % 2 === 0 ? 1 : -1) * 255 * boneSpd,
      vy: 0,
      color: step % 2 === 0 ? '#fb923c' : '#ef4444',
      rule: step % 2 === 0 ? 'orange' : 'normal',
    });
    b.spawnTimer = 0.42 / Math.sqrt(spdMul);
  } else if (pat === 'epic_bruh_blasters') {
    // Epic!Sans (Dudelpa Epictale): Oversized Wide Royal-Purple Mega Blasters + Purple Shockwave Orbs + Fast Purple Bones!
    const ang = Math.atan2(b.soul.y - (y - 34), b.soul.x - cx);
    addBlaster(b, cx + (step % 2 === 0 ? -95 : 95), y - 34, ang, '#e9d5ff', '#a855f7', 40, 0.46);
    for (let k = 0; k < 4; k++) {
      const a = step * 0.55 + (k * Math.PI) / 2;
      b.projectiles.push({
        kind: 'orb',
        x: cx,
        y: y + 12,
        r: 7,
        vx: Math.cos(a) * 195 * spdMul,
        vy: Math.abs(Math.sin(a)) * 180 * spdMul + 55,
        color: '#a855f7',
        rule: 'normal',
      });
    }
    if (step % 2 === 1) {
      b.projectiles.push({
        kind: 'bone',
        x: step % 4 === 1 ? x - 14 : x + w + 14,
        y: y + h - 48,
        w: 14,
        h: 48,
        vx: (step % 4 === 1 ? 1 : -1) * 265 * boneSpd,
        vy: 0,
        color: '#c084fc',
        rule: 'normal',
      });
    }
    b.spawnTimer = 0.50 / Math.sqrt(spdMul);
  } else if (pat === 'error404_dark_blaster') {
    // Error!404 (Alphatale Mainframe): Vertical God-Ray Dark Blasters + Horizontal Blue Wires + 404 Popups!
    const gx = x + 24 + ((step * 63) % Math.max(30, w - 48));
    addBlaster(b, gx, y - 36, Math.PI / 2, '#93c5fd', '#2563eb', 34, 0.44);
    if (step % 2 === 1) {
      const sy = y + 22 + ((step * 47) % Math.max(24, h - 44));
      addSlashBeam(b, x - 8, sy, x + w + 8, sy, '#3b82f6', 14);
    }
    if (step % 4 === 0) {
      b.errorPopups.push({
        x: x + 10 + Math.random() * Math.max(20, w - 134),
        y: y + 10 + Math.random() * Math.max(20, h - 52),
        w: 124,
        h: 40,
        ttl: 1.25,
        title: '404_GOD_RAY.sys',
      });
    }
    b.spawnTimer = 0.40 / Math.sqrt(spdMul);
  } else if (pat === 'reaper_scythe_harvest') {
    // Reaper!Sans (Reapertale): Sweeping Crescent Scythe Slashes + Pale-Cyan Soul Harvest Orbs + Flanking Scythe Blaster!
    const fromL = step % 2 === 0;
    addSlashBeam(b, fromL ? x - 8 : x + w + 8, y + 10, fromL ? x + w + 8 : x - 8, y + h - 10, '#7dd3fc', 20);
    for (let k = 0; k < 5; k++) {
      const a = step * 0.65 + (k * Math.PI * 2) / 5;
      b.projectiles.push({
        kind: 'orb',
        x: cx,
        y: y + 18,
        r: 7,
        vx: Math.cos(a) * 175 * spdMul,
        vy: Math.sin(a) * 175 * spdMul,
        color: k % 2 === 0 ? '#7dd3fc' : '#ffffff',
        rule: 'normal',
      });
    }
    if (step % 3 === 1) {
      addBlaster(b, fromL ? x - 34 : x + w + 34, b.soul.y, fromL ? 0 : Math.PI, '#ffffff', '#38bdf8', 28, 0.46);
    }
    b.spawnTimer = 0.48 / Math.sqrt(spdMul);
  } else if (pat === 'agem_dual_voltage') {
    // AGEM!Sans (No AU / Dudelpa Reverse-Megalo Style):
    const isJustice = step % 2 === 0;
    const fromLeft = step % 4 < 2;
    b.projectiles.push({
      kind: 'bone',
      x: fromLeft ? x - 14 : x + w + 14,
      y: y + 6,
      w: 14,
      h: h - 12,
      vx: (fromLeft ? 1 : -1) * 260 * boneSpd,
      vy: 0,
      color: isJustice ? '#fb923c' : '#38bdf8',
      rule: isJustice ? 'orange' : 'blue',
    });
    if (step % 3 === 0) {
      addSlashBeam(b, x, y, x + w, y + h, '#facc15', 16);
      addSlashBeam(b, x + w, y, x, y + h, '#38bdf8', 16);
    }
    if (step % 2 === 1) {
      const bx0 = isJustice ? x - 34 : x + w + 34;
      const by0 = y - 30;
      addBlaster(b, bx0, by0, Math.atan2(b.soul.y - by0, b.soul.x - bx0), '#ffffff', isJustice ? '#facc15' : '#38bdf8', 30, 0.44);
    }
    b.spawnTimer = 0.36 / Math.sqrt(spdMul);
  } else if (pat === 'satsujinki_four_arms') {
    // Satsujinki!Sans (Murder Time Trio Phase 3 / Dudelpa 4-Arm Fusion Boss!):
    const arm = step % 4;
    if (arm === 0) {
      const sx = x + 24 + ((step * 67) % Math.max(30, w - 48));
      addSlashBeam(b, sx - 16, y - 10, sx + 16, y + h + 10, '#dc2626', 24);
      b.projectiles.push({ kind: 'bone', x: x + w + 14, y: y + h - 52, w: 14, h: 52, vx: -275 * boneSpd, vy: 0, color: '#ef4444', rule: 'normal' });
    } else if (arm === 1) {
      b.reticles.push({ x: b.soul.x, y: b.soul.y, warn: 0.46, fired: false });
      addSlashBeam(b, x, b.soul.y, x + w, b.soul.y, '#ef4444', 16);
      addSlashBeam(b, b.soul.x, y, b.soul.x, y + h, '#dc2626', 14);
    } else if (arm === 2) {
      b.projectiles.push({ kind: 'bone', x: x - 14, y: y + 8, w: 14, h: h - 16, vx: 255 * boneSpd, vy: 0, color: '#38bdf8', rule: 'blue' });
      addBlaster(b, x - 34, y - 30, Math.atan2(b.soul.y - (y - 30), b.soul.x - (x - 34)), '#ffffff', '#dc2626', 30, 0.42);
      addBlaster(b, x + w + 34, y - 30, Math.atan2(b.soul.y - (y - 30), b.soul.x - (x + w + 34)), '#ffffff', '#a855f7', 30, 0.42);
    } else {
      b.blackoutTimer = 0.05;
      b.screenShake = 10;
      auAudio.sfx('slam');
      for (let k = 0; k < 6; k++) {
        const a = step * 0.45 + (k * Math.PI * 2) / 6;
        b.projectiles.push({
          kind: 'orb',
          x: cx,
          y: y + 14,
          r: 7,
          vx: Math.cos(a) * 195 * spdMul,
          vy: Math.sin(a) * 195 * spdMul,
          color: k % 2 === 0 ? '#a855f7' : '#ef4444',
          rule: 'normal',
        });
      }
    }
    b.spawnTimer = 0.40 / Math.sqrt(spdMul);
  } else if (pat === 'transcend_geometric_crisis') {
    // Transcend!Sans (Void Time Trio Phase 4 / Geometric Never-Ending Crisis [GENESIS]!):
    const sub = step % 4;
    if (sub === 0) {
      addBlaster(b, x - 32, y - 32, Math.atan2(h, w), '#ffffff', '#bae6fd', 30, 0.42);
      addBlaster(b, x + w + 32, y - 32, Math.atan2(h, -w), '#ffffff', '#fde047', 30, 0.42);
    } else if (sub === 1) {
      for (let k = 0; k < 6; k++) {
        const a = step * 0.5 + (k * Math.PI) / 3;
        b.projectiles.push({
          kind: 'star',
          x: cx,
          y: y + 16,
          r: 8,
          vx: Math.cos(a) * 185 * spdMul,
          vy: Math.sin(a) * 185 * spdMul,
          color: k % 2 === 0 ? '#fde047' : '#bae6fd',
          rule: 'normal',
        });
      }
    } else if (sub === 2) {
      addBlaster(b, cx, y - 36, Math.PI / 2, '#fef08a', '#fde047', 32, 0.42);
      addSlashBeam(b, x - 8, cy, x + w + 8, cy, '#bae6fd', 16);
      b.projectiles.push({
        kind: 'bone',
        x: step % 8 < 4 ? x - 14 : x + w + 14,
        y: y + 6,
        w: 14,
        h: h - 12,
        vx: (step % 8 < 4 ? 1 : -1) * 255 * boneSpd,
        vy: 0,
        color: step % 8 < 4 ? '#fb923c' : '#38bdf8',
        rule: step % 8 < 4 ? 'orange' : 'blue',
      });
    } else {
      b.reticles.push({ x: b.soul.x, y: b.soul.y, warn: 0.48, fired: false });
      b.flashTimer = 0.08;
    }
    b.spawnTimer = 0.42 / Math.sqrt(spdMul);
  } else if (pat === 'insanity_skull_chaos') {
    // Insanity!Sans: Manic crimson/blue blasters + erratic red slashes + bloody bones!
    const fromL = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: fromL ? x - 14 : x + w + 14,
      y: y + 8 + ((step * 53) % Math.max(24, h - 56)),
      w: 14,
      h: 48,
      vx: (fromL ? 1 : -1) * 275 * boneSpd,
      vy: 0,
      color: step % 3 === 0 ? '#38bdf8' : '#dc2626',
      rule: step % 3 === 0 ? 'blue' : 'normal',
    });
    if (step % 2 === 0) {
      addSlashBeam(b, fromL ? x : x + w, y + ((step * 37) % h), fromL ? x + w : x, b.soul.y, '#dc2626', 18);
    } else {
      addBlaster(b, fromL ? x - 34 : x + w + 34, b.soul.y, fromL ? 0 : Math.PI, '#ffffff', '#ef4444', 30, 0.44);
    }
    b.spawnTimer = 0.36 / Math.sqrt(spdMul);
  } else if (pat === 'sudden_revolver_hell') {
    // Sudden Changes (Orange Soul!): Rapid 6-shot aimed revolver bullet fan + cyan sniper blaster!
    const ox = step % 2 === 0 ? x + 10 : x + w - 10;
    const oy = y + 10;
    const aim = Math.atan2(b.soul.y - oy, b.soul.x - ox);
    for (const spread of [-0.26, 0, 0.26]) {
      b.projectiles.push({
        kind: 'orb',
        x: ox,
        y: oy,
        r: 6,
        vx: Math.cos(aim + spread) * 235 * spdMul,
        vy: Math.sin(aim + spread) * 235 * spdMul,
        color: spread === 0 ? '#fde047' : '#38bdf8',
        rule: 'normal',
      });
    }
    if (step % 3 === 1) {
      addBlaster(b, ox, y - 34, Math.atan2(b.soul.y - (y - 34), b.soul.x - ox), '#ffffff', '#38bdf8', 26, 0.44);
    }
    b.spawnTimer = 0.38 / Math.sqrt(spdMul);
  } else if (pat === 'green_chaos_wave') {
    // Green Sans (Orange Soul!): Neon-green wave bones + emerald lasers + green blasters!
    const fromL = step % 2 === 0;
    const bh = 38 + Math.round((Math.sin(step * 0.9) + 1) * 18);
    b.projectiles.push({
      kind: 'bone',
      x: fromL ? x - 14 : x + w + 14,
      y: step % 4 < 2 ? y + h - bh : y,
      w: 14,
      h: bh,
      vx: (fromL ? 1 : -1) * 260 * boneSpd,
      vy: 0,
      color: step % 3 === 0 ? '#fb923c' : '#22c55e',
      rule: step % 3 === 0 ? 'orange' : 'normal',
    });
    if (step % 3 === 0) {
      addBlaster(b, x + 26 + ((step * 59) % Math.max(30, w - 52)), y - 34, Math.PI / 2, '#bbf7d0', '#22c55e', 30, 0.46);
    }
    b.spawnTimer = 0.34 / Math.sqrt(spdMul);
  } else if (pat === 'alpha_sovereign_ring') {
    // Alpha!Sans: Celestial cyan-gold blaster ring + radial starlight orbs!
    const ang = (step * 0.58) % (Math.PI * 2);
    const rx = cx + Math.cos(ang) * (w * 0.64);
    const ry = cy + Math.sin(ang) * (h * 0.68);
    addBlaster(b, rx, ry, ang + Math.PI, '#ffffff', step % 2 === 0 ? '#38bdf8' : '#facc15', 30, 0.44);
    for (let k = 0; k < 4; k++) {
      const a = ang + (k * Math.PI) / 2;
      b.projectiles.push({
        kind: 'star',
        x: cx,
        y: y + 12,
        r: 7,
        vx: Math.cos(a) * 180 * spdMul,
        vy: Math.abs(Math.sin(a)) * 165 * spdMul + 50,
        color: k % 2 === 0 ? '#38bdf8' : '#fde047',
        rule: 'normal',
      });
    }
    b.spawnTimer = 0.44 / Math.sqrt(spdMul);
  } else if (pat === 'omni_divine_eye') {
    // Omnipotent!Sans: Golden divine eye beams + 4-corner omnipotent blasters + golden reticles!
    b.reticles.push({ x: b.soul.x, y: b.soul.y, warn: 0.46, fired: false });
    if (step % 2 === 0) {
      addBlaster(b, x - 32, y - 32, Math.atan2(h, w), '#fef08a', '#fde047', 32, 0.42);
      addBlaster(b, x + w + 32, y - 32, Math.atan2(h, -w), '#fef08a', '#ffffff', 32, 0.42);
    } else {
      const sy = y + 20 + ((step * 43) % Math.max(24, h - 40));
      addSlashBeam(b, x - 8, sy, x + w + 8, sy, '#fde047', 16);
    }
    b.spawnTimer = 0.42 / Math.sqrt(spdMul);
  } else if (pat === 'delta_bravery_rush') {
    // Delta!Sans (Orange Soul!): Fiery gauntlet wall warnings + orange/blue bones + fiery twin blasters!
    if (step % 4 === 0) {
      const side = step % 8 === 0 ? 'down' : 'up';
      b.slamDir = side;
      b.slamTimer = 0.4;
      auAudio.sfx('slam');
      b.wallWarnings.push({ side, warn: 0.56, active: 0.28, thickness: Math.round(h * 0.24) });
    }
    const fromL = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: fromL ? x - 14 : x + w + 14,
      y: y + 8,
      w: 14,
      h: h - 16,
      vx: (fromL ? 1 : -1) * 245 * boneSpd,
      vy: 0,
      color: '#fb923c',
      rule: 'orange',
    });
    if (step % 2 === 1) {
      addBlaster(b, fromL ? x - 34 : x + w + 34, b.soul.y, fromL ? 0 : Math.PI, '#ffffff', '#f97316', 28, 0.46);
    }
    b.spawnTimer = 0.40 / Math.sqrt(spdMul);
  } else if (pat === 'jevil_carousel_chaos') {
    // Jevil: Spinning card-suit orbs sweeping like THE WORLD REVOLVING carousel!
    const cols = ['#a855f7', '#fde047', '#ef4444', '#ffffff'];
    for (let k = 0; k < 5; k++) {
      const a = step * 0.65 + (k * Math.PI * 2) / 5;
      b.projectiles.push({
        kind: 'star',
        x: cx + Math.cos(a) * (w * 0.42),
        y: y - 8,
        r: 8,
        vx: Math.sin(a) * 120 * spdMul,
        vy: 185 * spdMul,
        color: cols[(step + k) % cols.length],
        rule: 'normal',
      });
    }
    if (step % 3 === 0) {
      addSlashBeam(b, x, y + ((step * 47) % h), x + w, y + h - ((step * 47) % h), '#a855f7', 16);
    }
    b.spawnTimer = 0.46 / Math.sqrt(spdMul);
  } else if (pat === 'jevil_devilsknife') {
    // Jevil: Spinning Devilsknife wheel + flanking crimson/purple scythe slashes!
    const fromL = step % 2 === 0;
    addSlashBeam(b, fromL ? x - 8 : x + w + 8, y + 12, fromL ? x + w + 8 : x - 8, y + h - 12, '#dc2626', 18);
    b.projectiles.push({
      kind: 'star',
      x: x + 18 + Math.random() * (w - 36),
      y: y - 10,
      r: 9,
      vx: (Math.random() - 0.5) * 140,
      vy: 195 * spdMul,
      color: step % 2 === 0 ? '#a855f7' : '#fde047',
      rule: 'normal',
    });
    b.spawnTimer = 0.44 / Math.sqrt(spdMul);
  } else if (pat === 'spamton_big_shot') {
    // Spamton NEO: Pipis exploding star bombs + green puppet wires + pink/yellow BIG SHOT blasters!
    b.projectiles.push({
      kind: 'star',
      x: x + 22 + Math.random() * (w - 44),
      y: y + 6,
      r: 9,
      vx: (Math.random() - 0.5) * 120,
      vy: 165 * spdMul,
      color: step % 2 === 0 ? '#ec4899' : '#fde047',
      rule: 'normal',
      bounceExplode: true,
    });
    if (step % 2 === 0) {
      const bx0 = step % 4 === 0 ? x - 34 : x + w + 34;
      addBlaster(b, bx0, b.soul.y, bx0 < cx ? 0 : Math.PI, '#fef08a', step % 4 === 0 ? '#ec4899' : '#fde047', 32, 0.46);
    } else {
      const sx = x + 20 + ((step * 61) % Math.max(24, w - 40));
      addSlashBeam(b, sx, y - 8, sx, y + h + 8, '#22c55e', 12);
    }
    b.spawnTimer = 0.46 / Math.sqrt(spdMul);
  } else if (pat === 'knight_black_knife') {
    // The Roaring Knight: Dark Fountain vertical pillars + rapid Black Knife X-slashes + void stars!
    if (step % 3 === 0) {
      b.blackoutTimer = 0.06;
      addSlashBeam(b, x, y, x + w, y + h, '#ef4444', 18);
      addSlashBeam(b, x + w, y, x, y + h, '#38bdf8', 18);
    } else {
      const px = x + 24 + ((step * 67) % Math.max(30, w - 48));
      addBlaster(b, px, y - 36, Math.PI / 2, '#ffffff', step % 2 === 0 ? '#ef4444' : '#38bdf8', 30, 0.42);
    }
    b.projectiles.push({
      kind: 'star',
      x: step % 2 === 0 ? x - 12 : x + w + 12,
      y: y + 18 + ((step * 37) % Math.max(24, h - 36)),
      r: 8,
      vx: (step % 2 === 0 ? 1 : -1) * 245 * spdMul,
      vy: 0,
      color: '#ffffff',
      rule: 'normal',
    });
    b.spawnTimer = 0.38 / Math.sqrt(spdMul);
  } else if (pat === 'undyne_spear_volley') {
    // Undyne the Undying: Rapid glowing cyan magic spears shooting from all 4 directions aimed at soul!
    const side = step % 4;
    const sx = side === 0 ? x - 14 : side === 1 ? x + w + 14 : x + 20 + Math.random() * (w - 40);
    const sy = side === 2 ? y - 14 : side === 3 ? y + h + 14 : y + 20 + Math.random() * (h - 40);
    const ang = Math.atan2(b.soul.y - sy, b.soul.x - sx);
    b.projectiles.push({
      kind: 'orb',
      x: sx,
      y: sy,
      r: 7,
      vx: Math.cos(ang) * 265 * spdMul,
      vy: Math.sin(ang) * 265 * spdMul,
      color: '#22d3ee',
      rule: 'normal',
    });
    if (step % 3 === 0) {
      addSlashBeam(b, sx, sy, b.soul.x + Math.cos(ang) * 160, b.soul.y + Math.sin(ang) * 160, '#22d3ee', 14);
    }
    b.spawnTimer = 0.32 / Math.sqrt(spdMul);
  } else if (pat === 'undyne_spear_ring') {
    // Undyne the Undying: 6-spear contracting circle closing in around the player's soul!
    const rad = 115;
    const tx = b.soul.x;
    const ty = b.soul.y;
    for (let k = 0; k < 6; k++) {
      const a = step * 0.35 + (k * Math.PI * 2) / 6;
      const sx = tx + Math.cos(a) * rad;
      const sy = ty + Math.sin(a) * rad;
      b.projectiles.push({
        kind: 'orb',
        x: sx,
        y: sy,
        r: 7,
        vx: -Math.cos(a) * 190 * spdMul,
        vy: -Math.sin(a) * 190 * spdMul,
        color: k % 2 === 0 ? '#22d3ee' : '#fde047',
        rule: 'normal',
      });
    }
    b.spawnTimer = 0.68 / Math.sqrt(spdMul);
  } else if (pat === 'asgore_trident_fire') {
    // Asgore (Orange Soul!): Blue(stop)/Orange(move) trident sweeps + gentle golden-orange fire waves!
    const isOrange = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: isOrange ? x - 14 : x + w + 14,
      y: y + 6,
      w: 16,
      h: h - 12,
      vx: (isOrange ? 1 : -1) * 230 * boneSpd,
      vy: 0,
      color: isOrange ? '#fb923c' : '#38bdf8',
      rule: isOrange ? 'orange' : 'blue',
    });
    for (let k = 0; k < 4; k++) {
      const a = step * 0.55 + (k * Math.PI) / 2;
      b.projectiles.push({
        kind: 'orb',
        x: cx,
        y: y + 10,
        r: 7,
        vx: Math.cos(a) * 160 * spdMul,
        vy: Math.abs(Math.sin(a)) * 155 * spdMul + 45,
        color: '#f97316',
        rule: 'normal',
      });
    }
    b.spawnTimer = 0.52 / Math.sqrt(spdMul);
  } else if (pat === 'mettaton_glamour_show') {
    // Mettaton EX: Hot-pink disco spotlight beams + bouncing star bombs + fabulous heart-core orbs!
    const sy = y + 20 + ((step * 47) % Math.max(24, h - 40));
    addSlashBeam(b, x - 8, sy, x + w + 8, sy, step % 2 === 0 ? '#ec4899' : '#fde047', 16);
    b.projectiles.push({
      kind: 'star',
      x: x + 20 + Math.random() * (w - 40),
      y: y + 8,
      r: 8,
      vx: (Math.random() - 0.5) * 140,
      vy: 175 * spdMul,
      color: '#f472b6',
      rule: 'normal',
      bounceExplode: step % 2 === 0,
    });
    b.spawnTimer = 0.44 / Math.sqrt(spdMul);
  } else if (pat === 'asriel_star_blazing') {
    // Asriel: Raining rainbow Star Blazing meteors that burst into 6-way stars at bottom!
    const rainbow = ['#ef4444', '#f97316', '#fde047', '#4ade80', '#38bdf8', '#c084fc'];
    for (let k = 0; k < 2; k++) {
      b.projectiles.push({
        kind: 'star',
        x: x + 18 + Math.random() * (w - 36),
        y: y - 10,
        r: 9,
        vx: (Math.random() - 0.5) * 110,
        vy: 190 * spdMul,
        color: rainbow[(step + k) % rainbow.length],
        rule: 'normal',
        bounceExplode: k === 0,
      });
    }
    b.spawnTimer = 0.42 / Math.sqrt(spdMul);
  } else if (pat === 'asriel_chaos_saber') {
    // Asriel: Massive alternating left/right rainbow Chaos Saber slash sweeps + rainbow orbs!
    const rainbow = ['#ef4444', '#f97316', '#fde047', '#4ade80', '#38bdf8', '#c084fc'];
    const c = rainbow[step % rainbow.length];
    const fromL = step % 2 === 0;
    addSlashBeam(b, fromL ? x : x + w, y - 8, fromL ? x + w * 0.72 : x + w * 0.28, y + h + 8, c, 24);
    for (let k = 0; k < 5; k++) {
      const a = step * 0.5 + (k * Math.PI * 2) / 5;
      b.projectiles.push({
        kind: 'orb',
        x: cx,
        y: y + 16,
        r: 7,
        vx: Math.cos(a) * 175 * spdMul,
        vy: Math.sin(a) * 175 * spdMul,
        color: rainbow[(step + k) % rainbow.length],
        rule: 'normal',
      });
    }
    b.spawnTimer = 0.48 / Math.sqrt(spdMul);
  } else {
    b.spawnTimer = 0.7;
  }
}

function damageSoul(b, dmg) {
  if (b.soul.invuln > 0) return;
  // Much friendlier, forgiving damage & generous invulnerability frames so every boss is fun and clearable!
  const actual = Math.max(2, Math.round(dmg * 0.34 * (b.weakenNext ? 0.65 : 1.0)));
  b.playerHp = Math.max(0, b.playerHp - actual);
  if (b.boss.usesKarma) {
    b.karma = Math.min(Math.max(0, b.playerHp - 1), b.karma + 2);
  }
  b.soul.invuln = b.boss.usesKarma ? 1.15 : 1.25;
  b.screenShake = 7;
  auAudio.sfx('hurt');
  if (b.playerHp <= 0) {
    b.state = 'defeat';
    b.message = `* 패배했다... 하지만 너의 결의는 부서지지 않아!\n* [다시 도전] 버튼으로 언제든 재도전하자!`;
  }
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function maybeTriggerInstantButtonDelete(b) {
  // Bad Time Trio: ZERO preparation time!! Shatter ALL 4 buttons immediately at opening climax & launch Turn 1 right away!
  if (b.boss.id === 'bad_time_trio' && !b.buttonsBrokenOnce) {
    b.buttonsBrokenOnce = true;
    b.brokenButtons = { fight: true, act: true, item: true, mercy: true };
    b.buttonBreakCinematic = null;
    b.flashTimer = 0.24;
    b.screenShake = 18;
    auAudio.sfx('shatter');
    auAudio.sfx('slash');
    b.speech = '파피루스: "준비할 시간 따윈 없지~"\n클래식: "바로 시작하자고!"\n차라: "피해 봐! =)"';
    b.speechShown = 0;
    startAuEnemyTurn(b);
    return true;
  }
  // Asgore canonically smashes ONLY the MERCY button with his crimson trident at battle start!
  if (MERCY_ONLY_BREAK_IDS.has(b.boss.id) && !b.buttonsBrokenOnce) {
    b.buttonsBrokenOnce = true;
    b.buttonBreakCinematic = { t: 0, dur: 2.6, hitPlayed: false, shards: [], mode: 'mercy_only' };
    auAudio.sfx('slash');
    return true;
  }
  return false;
}

export function skipAuCinematic(b) {
  if (b.introCinematic) {
    b.introCinematic = null;
    b.flashTimer = 0.12;
    auAudio.sfx('menuSelect');
    maybeTriggerInstantButtonDelete(b);
    return true;
  }
  if (b.buttonBreakCinematic) {
    const mode = b.buttonBreakCinematic.mode;
    const isAll = mode === 'delete_all';
    const isMercyOnly = mode === 'mercy_only';
    b.buttonBreakCinematic = null;
    b.brokenButtons = isAll
      ? { fight: true, act: true, item: true, mercy: true }
      : isMercyOnly
      ? { fight: false, act: false, item: false, mercy: true }
      : { fight: false, act: true, item: true, mercy: false };
    b.message = isAll
      ? '* 💀 적이 모든 버튼(FIGHT · ACT · ITEM · MERCY)을 완전히 삭제해버렸다!!\n* 🔥 [R] 키로 결의의 공격을, ✨ [E] 키로 결의의 회복 아이템을 만들어 반격하라!!'
      : isMercyOnly
      ? '* 🔱 아스고어의 붉은 삼지창이 [MERCY] 버튼을 산산조각 냈다!! 정면 승부뿐이다!'
      : '* 💥 적이 [ACT / ITEM] 상호작용 버튼을 산산조각 냈다!\n* ✨ 이제 [E] 키를 눌러 결의의 회복 아이템을 직접 만들어라!!';
    b.flashTimer = 0.1;
    auAudio.sfx('menuSelect');
    return true;
  }
  if (b.phaseCinematic) {
    b.phaseCinematic = null;
    b.flashTimer = 0.1;
    auAudio.sfx('menuSelect');
    return true;
  }
  return false;
}

export function updateAuBattle(b, keys, justPressed, dt) {
  b.time += dt;
  if (b.hurtFlash > 0) b.hurtFlash = Math.max(0, b.hurtFlash - dt);
  if (b.blackoutTimer > 0) b.blackoutTimer = Math.max(0, b.blackoutTimer - dt);
  if (b.flashTimer > 0) b.flashTimer = Math.max(0, b.flashTimer - dt);
  if (b.slamTimer > 0) b.slamTimer = Math.max(0, b.slamTimer - dt);
  if (b.attackPulse > 0) b.attackPulse = Math.max(0, b.attackPulse - dt);
  if (b.staffSwing > 0) b.staffSwing = Math.max(0, b.staffSwing - dt);
  if (b.phantomTimer > 0) {
    b.phantomTimer = Math.max(0, b.phantomTimer - dt);
    if (b.phantomTimer <= 0) b.phantomActive = null;
  }
  if (b.trioFocusTimer > 0) {
    b.trioFocusTimer = Math.max(0, b.trioFocusTimer - dt);
    if (b.trioFocusTimer <= 0) b.trioFocus = null;
  }
  if (b.invertInputTimer > 0) b.invertInputTimer = Math.max(0, b.invertInputTimer - dt);
  if (b.eSparkleTimer > 0) b.eSparkleTimer = Math.max(0, b.eSparkleTimer - dt);

  // Enemy Interaction-Button Shatter / MERCY-ONLY / ALL-BUTTON DELETE Cutscene Update!
  if (b.buttonBreakCinematic) {
    const bb = b.buttonBreakCinematic;
    const isAll = bb.mode === 'delete_all';
    const isMercyOnly = bb.mode === 'mercy_only';
    bb.t += dt;
    if (!bb.hitPlayed && bb.t >= 0.62) {
      bb.hitPlayed = true;
      b.brokenButtons = isAll
        ? { fight: true, act: true, item: true, mercy: true }
        : isMercyOnly
        ? { fight: false, act: false, item: false, mercy: true }
        : { fight: false, act: true, item: true, mercy: false };
      auAudio.sfx('shatter');
      if (isAll) auAudio.sfx('glitch');
      b.screenShake = isAll ? 24 : 18;
      b.flashTimer = isAll ? 0.28 : 0.22;
      const count = isAll ? 48 : 28;
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.08 - Math.random() * Math.PI * 0.84;
        const sp = 140 + Math.random() * (isAll ? 320 : 260);
        const spreadX = isAll
          ? (Math.random() - 0.5) * 480
          : isMercyOnly
          ? 210 + (Math.random() - 0.5) * 70
          : (i % 2 === 0 ? -90 : 90) + (Math.random() - 0.5) * 90;
        bb.shards.push({
          x: spreadX,
          y: 0,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - (isAll ? 100 : 80),
          size: i % 3 === 0 ? 11 : 6,
          col: isAll
            ? (i % 4 === 0 ? '#ef4444' : i % 4 === 1 ? '#3b82f6' : i % 4 === 2 ? '#fde047' : '#ffffff')
            : (i % 3 === 0 ? '#f97316' : i % 3 === 1 ? '#fde047' : '#ef4444'),
          life: 1.5 + Math.random() * 0.5,
        });
      }
    }
    for (const sh of bb.shards) {
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.vy += 460 * dt;
      sh.life -= dt;
    }
    bb.shards = bb.shards.filter((sh) => sh.life > 0);
    if (justPressed.confirm || bb.t >= bb.dur) {
      b.buttonBreakCinematic = null;
      b.brokenButtons = isAll
        ? { fight: true, act: true, item: true, mercy: true }
        : isMercyOnly
        ? { fight: false, act: false, item: false, mercy: true }
        : { fight: false, act: true, item: true, mercy: false };
      b.speech = isAll
        ? (b.boss.id === 'bad_time_trio'
          ? '파피루스: "시작하자마자 전부 박살냈지."\n클래식: "버튼 따윈 필요 없잖아?"\n차라: "이제 끝내주지."'
          : '[ ALL BUTTONS DELETED ]\nFIGHT도, MERCY도 전부 삭제했다!\n이제 네가 누를 버튼은 없어!!')
        : isMercyOnly
        ? '미안하구나, 인간...\n자비 버튼은 여기서 쓸 수 없다.'
        : '상호작용 버튼 따윈 부숴버렸어!\n이제 도망칠 곳은 없어!!';
      b.speechShown = 0;
      b.message = isAll
        ? (b.boss.id === 'bad_time_trio'
          ? '* 💀 배드 타임 트리오가 모든 버튼(FIGHT · ACT · ITEM · MERCY)을 부숴버렸다!! 아무것도 할 수 없다!\n* 🏃 [Enter/Space]로 공격을 계속 피하고, ✨ [E] 키로 체력을 회복하며 4턴을 버텨내라!!'
          : '* 💀 적이 모든 버튼(FIGHT · ACT · ITEM · MERCY)을 완전히 삭제해버렸다!!\n* 🔥 [R] 키로 결의의 공격을, ✨ [E] 키로 결의의 회복 아이템을 만들어 반격하라!!')
        : isMercyOnly
        ? '* 🔱 아스고어의 붉은 삼지창이 [MERCY] 버튼을 산산조각 냈다!! 정면 승부뿐이다!'
        : '* 💥 적이 [ACT / ITEM] 상호작용 버튼을 산산조각 냈다!\n* ✨ 이제 [E] 키를 눌러 결의의 회복 아이템을 직접 만들어라!!';
    }
    return;
  }

  // Entrance Cutscene Update (plays multi-beat choreography, musical sting, per-beat impacts, typewriter voice, and Enter skip!)
  if (b.introCinematic) {
    const ic = b.introCinematic;
    ic.t += dt;
    if (!ic.cuePlayed && ic.t >= 0.08) {
      ic.cuePlayed = true;
      auAudio.playCutsceneCue(b.boss.id);
    }
    // Advance multi-beat dialogue & impact cues smoothly!
    const beats = ic.beats || [];
    let nextBeatIdx = ic.beatIdx || 0;
    for (let i = beats.length - 1; i >= 0; i--) {
      if (ic.t >= beats[i].at) {
        nextBeatIdx = i;
        break;
      }
    }
    if (nextBeatIdx !== ic.beatIdx) {
      ic.beatIdx = nextBeatIdx;
      const curBeat = beats[nextBeatIdx];
      ic.lines = curBeat.text;
      ic.shownChars = 0;
      if (curBeat.impact) {
        if (ic.stage === 'antivoid_crash' || ic.stage === 'fatal_rift' || ic.stage === 'hacker_terminal') auAudio.sfx('glitch');
        else if (ic.stage === 'golden_heaven' || ic.stage === 'starlight_snow') auAudio.sfx('heal');
        else auAudio.sfx('slam');
        b.screenShake = 11;
        b.flashTimer = 0.16;
      } else if (curBeat.darken) {
        b.blackoutTimer = 0.09;
        auAudio.sfx('menuMove');
      }
    }
    if (!ic.impactPlayed && beats.length <= 1 && ic.t >= 0.95) {
      ic.impactPlayed = true;
      if (ic.stage === 'antivoid_crash' || ic.stage === 'fatal_rift' || ic.stage === 'hacker_terminal') auAudio.sfx('glitch');
      else if (ic.stage === 'golden_heaven' || ic.stage === 'starlight_snow') auAudio.sfx('heal');
      else auAudio.sfx('slam');
      b.screenShake = 10;
      b.flashTimer = 0.14;
    }
    const prevC = Math.floor(ic.shownChars);
    ic.shownChars = Math.min(ic.lines.length, ic.shownChars + dt * 32);
    if (Math.floor(ic.shownChars) > prevC) {
      ic.voiceTick += 1;
      if (ic.voiceTick % 2 === 1) auAudio.playVoice(b.boss.voice);
    }
    if (justPressed.confirm || ic.t >= ic.dur) {
      b.introCinematic = null;
      b.flashTimer = 0.12;
      b.speechShown = 0;
      maybeTriggerInstantButtonDelete(b);
    }
    return;
  }

  if (b.phaseCinematic) {
    b.phaseCinematic.timer -= dt;
    if (justPressed.confirm || b.phaseCinematic.timer <= 0) {
      b.phaseCinematic = null;
      b.flashTimer = 0.1;
      if (b.pendingPhase3ButtonBreak && !b.buttonsBrokenOnce) {
        b.pendingPhase3ButtonBreak = false;
        b.buttonsBrokenOnce = true;
        b.buttonBreakCinematic = { t: 0, dur: 3.0, hitPlayed: false, shards: [], mode: 'delete_all' };
        auAudio.sfx('glitch');
        auAudio.sfx('slash');
      }
    }
    return;
  }
  if (b.screenShake > 0) b.screenShake = Math.max(0, b.screenShake - dt * 28);
  if (b.dodgeMotion) {
    const dm = b.dodgeMotion;
    dm.t += dt;
    if (dm.mode === 'sidestep' || dm.mode === 'glitch_warp' || dm.mode === 'shadow_vanish') {
      // Authentic Undertale Sidestep / Error Glitch Warp / Nightmare-Reaper Shadow Vanish!
      if (dm.t >= 0.04 && !dm.sfxPlayed) {
        dm.sfxPlayed = true;
        auAudio.sfx(dm.mode === 'glitch_warp' ? 'glitch' : 'dodge');
        if (dm.mode === 'glitch_warp') b.screenShake = 8;
      }
      if (dm.t < 0.05) {
        b.bossDodgeOffset = 0;
      } else if (dm.t < 0.28) {
        const p = (dm.t - 0.05) / 0.23;
        const ease = 1 - Math.pow(1 - p, 3);
        b.bossDodgeOffset = dm.dir * dm.peak * ease;
        // Drop crisp Undertale monochrome afterimage snapshots while gliding!
        if (dm.afterimages.length < 3 && p > (dm.afterimages.length + 1) * 0.26) {
          dm.afterimages.push({ offset: b.bossDodgeOffset, alpha: 0.45 });
        }
      } else if (dm.t < 0.92) {
        b.bossDodgeOffset = dm.dir * dm.peak;
      } else if (dm.t < dm.dur) {
        const p = (dm.t - 0.92) / (dm.dur - 0.92);
        const ease = p * p * (3 - 2 * p);
        b.bossDodgeOffset = dm.dir * dm.peak * (1 - ease);
      } else {
        b.bossDodgeOffset = 0;
        b.dodgeMotion = null;
      }
    } else {
      // Authentic Weapon Guard-Parry Recoil: 0.00-0.12s raise weapon -> 0.12s CLANG + recoil pushback -> 0.85s hold -> return!
      if (dm.t >= 0.11 && !dm.sfxPlayed) {
        dm.sfxPlayed = true;
        auAudio.sfx('guardClang');
        b.screenShake = 10;
        b.flashTimer = 0.08;
      }
      if (dm.t < 0.11) {
        b.bossDodgeOffset = 0;
      } else if (dm.t < 0.24) {
        const p = (dm.t - 0.11) / 0.13;
        b.bossDodgeOffset = dm.dir * dm.peak * (1 - Math.pow(1 - p, 2));
      } else if (dm.t < 0.85) {
        // Subtle heavy brace vibration right after impact!
        const vib = dm.t < 0.34 ? Math.sin(dm.t * 95) * 3 : 0;
        b.bossDodgeOffset = dm.dir * dm.peak * 0.72 + vib;
      } else if (dm.t < dm.dur) {
        const p = (dm.t - 0.85) / (dm.dur - 0.85);
        b.bossDodgeOffset = dm.dir * dm.peak * 0.72 * (1 - p);
      } else {
        b.bossDodgeOffset = 0;
        b.dodgeMotion = null;
      }
    }
    for (const af of dm.afterimages) af.alpha = Math.max(0, af.alpha - dt * 1.45);
    dm.afterimages = dm.afterimages.filter((af) => af.alpha > 0.02);
  } else if (b.inkSummon && b.state === 'enemyTurn') {
    // Keep Ink!Sans centered cleanly while TWO summoned AU Sanses flank him on Left & Right!
    b.bossDodgeOffset *= Math.pow(0.06, dt);
  } else {
    b.bossDodgeOffset *= Math.pow(0.06, dt);
  }
  if (b.slashFx) {
    b.slashFx.t -= dt;
    if (b.slashFx.sparks) {
      const elapsed = b.slashFx.maxT - b.slashFx.t;
      if (elapsed >= 0.11) {
        for (const sp of b.slashFx.sparks) {
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vy += 320 * dt;
          sp.life -= dt;
        }
        b.slashFx.sparks = b.slashFx.sparks.filter((sp) => sp.life > 0);
      }
    }
    if (b.slashFx.t <= 0) b.slashFx = null;
  }

  // Authentic Undertale typewriter speech + per-boss voice blips (Menu/Message AND Live Mid-Attack EnemyTurn!)
  const fullSpeech = String(b.speech || '');
  if ((b.state === 'menu' || b.state === 'message') && b.speechShown < fullSpeech.length) {
    const prevInt = Math.floor(b.speechShown);
    b.speechShown = Math.min(fullSpeech.length, b.speechShown + dt * 34);
    const nextInt = Math.floor(b.speechShown);
    if (nextInt > prevInt) {
      b.speechVoiceTick += 1;
      const ch = fullSpeech[nextInt - 1];
      if (ch && ch.trim() && b.speechVoiceTick % 2 === 1) {
        auAudio.playVoice(b.boss.voice);
      }
    }
  }
  if (b.liveSpeechTimer > 0) {
    b.liveSpeechTimer = Math.max(0, b.liveSpeechTimer - dt);
    const fullLive = String(b.liveSpeech || '');
    if (b.liveSpeechShown < fullLive.length) {
      const prevInt = Math.floor(b.liveSpeechShown);
      b.liveSpeechShown = Math.min(fullLive.length, b.liveSpeechShown + dt * 42);
      const nextInt = Math.floor(b.liveSpeechShown);
      if (nextInt > prevInt) {
        b.speechVoiceTick += 1;
        const ch = fullLive[nextInt - 1];
        if (ch && ch.trim() && b.speechVoiceTick % 3 === 1) {
          auAudio.playVoice(b.boss.voice);
        }
      }
    }
    if (b.liveSpeechTimer <= 0) b.liveSpeech = '';
  }
  if (b.weaponSweeps?.length) {
    for (const ws of b.weaponSweeps) ws.t += dt;
    b.weaponSweeps = b.weaponSweeps.filter((ws) => ws.t < (ws.dur || 0.45));
  }
  if (b.bhSummons?.length) {
    for (const bs of b.bhSummons) bs.t += dt;
    b.bhSummons = b.bhSummons.filter((bs) => bs.t < (bs.dur || 2.1));
  }

  // Gentle Karma poison drain on Sans-types (never drops below 1 HP!)
  if (b.karma > 0 && b.state === 'enemyTurn') {
    const drain = Math.min(b.karma, dt * 1.1);
    b.karma -= drain;
    b.playerHp = Math.max(1, b.playerHp - drain);
  }

  if (b.state === 'attack') {
    b.barX += b.barDir * 1.42 * dt;
    if (b.barX >= 0.98) {
      b.barX = 0.98;
      b.barDir = -1;
    } else if (b.barX <= 0.02) {
      b.barX = 0.02;
      b.barDir = 1;
    }
    if (justPressed.confirm) {
      triggerAuAttackHit(b);
    }
    return;
  }

  if (b.state === 'message') {
    if (justPressed.confirm) {
      if (b.nextStateAfterMsg === 'enemyTurn') startAuEnemyTurn(b);
      else b.state = 'menu';
    }
    return;
  }

  if (b.state !== 'enemyTurn') return;

  // Move Moving Platforms inside Battle Box
  for (const pl of b.platforms || []) {
    pl.x += pl.vx * dt;
    if (pl.x <= b.box.x + 8) {
      pl.x = b.box.x + 8;
      pl.vx = Math.abs(pl.vx);
    } else if (pl.x + pl.w >= b.box.x + b.box.w - 8) {
      pl.x = b.box.x + b.box.w - 8 - pl.w;
      pl.vx = -Math.abs(pl.vx);
    }
  }

  // Smooth screenAngle interpolation (0° / 90° / 180° / 270°) + backward-compatible screenFlip!
  const desiredAngle = b.targetScreenAngle !== 0 ? b.targetScreenAngle : b.screenFlip ? 180 : 0;
  const angleDiff = desiredAngle - (b.screenAngle || 0);
  if (Math.abs(angleDiff) < 0.4) b.screenAngle = desiredAngle;
  else b.screenAngle = (b.screenAngle || 0) + angleDiff * Math.min(1, dt * 10);

  // Move Soul (Red 8-way | Orange Bravery Non-Stop | Green 4-Direction Shield | Blue 4-Way Gravity + Platforms!)
  const s = b.soul;
  if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
  if (s.shieldFlash > 0) s.shieldFlash = Math.max(0, s.shieldFlash - dt);
  const speed = b.slowTimer > 0 ? 165 : 245;
  const rawMx = ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * (b.invertInputTimer > 0 ? -1 : 1);
  const rawMy = ((keys.down ? 1 : 0) - (keys.up ? 1 : 0)) * (b.invertInputTimer > 0 ? -1 : 1);
  // Rotate directional input smoothly when screenAngle is tilted (90/180/270) so controls feel visually intuitive!
  const snapAngle = ((Math.round((b.screenAngle || 0) / 90) * 90) % 360 + 360) % 360;
  let mx = rawMx;
  let my = rawMy;
  if (s.mode === 'red' || s.mode === 'orange') {
    if (snapAngle === 90) { mx = rawMy; my = -rawMx; }
    else if (snapAngle === 180) { mx = -rawMx; my = -rawMy; }
    else if (snapAngle === 270) { mx = -rawMy; my = rawMx; }
  }
  const prevX = s.x;
  const prevY = s.y;

  if (s.mode === 'green') {
    // 💚 GREEN SOUL (4-Direction Shield): smoothly glides to center of box (NO instant teleport!); Arrow/WASD/Joystick rotates shield!
    const gx = b.box.x + b.box.w / 2;
    const gy = b.box.y + b.box.h / 2;
    s.x = Math.abs(gx - s.x) < 0.8 ? gx : s.x + (gx - s.x) * Math.min(1, dt * 14);
    s.y = Math.abs(gy - s.y) < 0.8 ? gy : s.y + (gy - s.y) * Math.min(1, dt * 14);
    if (Math.abs(rawMx) > Math.abs(rawMy)) {
      if (rawMx > 0) s.shieldDir = 'right';
      else if (rawMx < 0) s.shieldDir = 'left';
    } else if (rawMy !== 0) {
      if (rawMy < 0) s.shieldDir = 'up';
      else if (rawMy > 0) s.shieldDir = 'down';
    }
  } else if (s.mode === 'red') {
    const mag = Math.hypot(mx, my) || 1;
    s.x += (mx / mag) * speed * (mx !== 0 || my !== 0 ? 1 : 0) * dt;
    s.y += (my / mag) * speed * (mx !== 0 || my !== 0 ? 1 : 0) * dt;
  } else if (s.mode === 'orange') {
    // 🧡 BRAVERY ORANGE SOUL: CANNOT STOP MOVING! Pressing directional keys steers continuous motion; releasing keeps moving & bounces cleanly off walls!
    if (mx !== 0 || my !== 0) {
      const mag = Math.hypot(mx, my) || 1;
      s.orangeDirX = mx / mag;
      s.orangeDirY = my / mag;
    }
    const oSpd = speed * 1.06;
    s.x += (s.orangeDirX ?? 1) * oSpd * dt;
    s.y += (s.orangeDirY ?? 0) * oSpd * dt;
    if (s.x <= b.box.x + 11) { s.x = b.box.x + 11; s.orangeDirX = Math.abs(s.orangeDirX || 1); }
    else if (s.x >= b.box.x + b.box.w - 11) { s.x = b.box.x + b.box.w - 11; s.orangeDirX = -Math.abs(s.orangeDirX || 1); }
    if (s.y <= b.box.y + 11) { s.y = b.box.y + 11; s.orangeDirY = Math.abs(s.orangeDirY || 0.4); }
    else if (s.y >= b.box.y + b.box.h - 11) { s.y = b.box.y + b.box.h - 11; s.orangeDirY = -Math.abs(s.orangeDirY || 0.4); }
    if (!s.orangeTrail) s.orangeTrail = [];
    s.orangeTrail.push({ x: s.x, y: s.y, life: 0.24 });
    if (s.orangeTrail.length > 12) s.orangeTrail.shift();
    for (const tr of s.orangeTrail) tr.life -= dt;
    s.orangeTrail = s.orangeTrail.filter((tr) => tr.life > 0);
  } else {
    const gDir = s.gravDir || 'down';
    const grav = 1050;
    const jumpV = 395;
    if (gDir === 'down') {
      s.x += mx * speed * dt;
      if ((keys.up || keys.jump) && s.onGround) { s.vy = -jumpV; s.onGround = false; }
      if (!keys.up && !keys.jump && s.vy < -120) s.vy *= 0.72;
      s.vy += grav * dt;
      s.y += s.vy * dt;
      s.onGround = false;
      // Land on moving platforms!
      for (const pl of b.platforms || []) {
        if (s.vy >= 0 && s.x >= pl.x - 4 && s.x <= pl.x + pl.w + 4 && prevY <= pl.y - 4 && s.y >= pl.y - 10) {
          s.y = pl.y - 10;
          s.vy = 0;
          s.onGround = true;
          s.x += pl.vx * dt;
        }
      }
      const floorY = b.box.y + b.box.h - 11;
      if (s.y >= floorY) { s.y = floorY; s.vy = 0; s.onGround = true; }
    } else if (gDir === 'up') {
      s.x += mx * speed * dt;
      if ((keys.down || keys.jump) && s.onGround) { s.vy = jumpV; s.onGround = false; }
      s.vy -= grav * dt;
      s.y += s.vy * dt;
      const ceilY = b.box.y + 11;
      if (s.y <= ceilY) { s.y = ceilY; s.vy = 0; s.onGround = true; }
    } else if (gDir === 'right') {
      s.y += my * speed * dt;
      if ((keys.left || keys.jump) && s.onGround) { s.vx = -jumpV; s.onGround = false; }
      s.vx += grav * dt;
      s.x += s.vx * dt;
      const rightX = b.box.x + b.box.w - 11;
      if (s.x >= rightX) { s.x = rightX; s.vx = 0; s.onGround = true; }
    } else if (gDir === 'left') {
      s.y += my * speed * dt;
      if ((keys.right || keys.jump) && s.onGround) { s.vx = jumpV; s.onGround = false; }
      s.vx -= grav * dt;
      s.x += s.vx * dt;
      const leftX = b.box.x + 11;
      if (s.x <= leftX) { s.x = leftX; s.vx = 0; s.onGround = true; }
    }
  }

  // Update 4-Way Slam Wall Bone Eruptions!
  const keepWalls = [];
  for (const ww of b.wallWarnings || []) {
    if (ww.warn > 0) {
      ww.warn -= dt;
      if (ww.warn <= 0) {
        auAudio.sfx('slash');
        b.screenShake = 8;
      }
      keepWalls.push(ww);
    } else if (ww.active > 0) {
      ww.active -= dt;
      const { x: bx0, y: by0, w: bw0, h: bh0 } = b.box;
      let hitWall = false;
      if (ww.side === 'down') hitWall = s.y + 6 > by0 + bh0 - ww.thickness;
      else if (ww.side === 'up') hitWall = s.y - 6 < by0 + ww.thickness;
      else if (ww.side === 'right') hitWall = s.x + 6 > bx0 + bw0 - ww.thickness;
      else if (ww.side === 'left') hitWall = s.x - 6 < bx0 + ww.thickness;
      if (hitWall) damageSoul(b, b.boss.atk + 3);
      keepWalls.push(ww);
    }
  }
  b.wallWarnings = keepWalls;

  // Apply Error Puppet-String Pull or Reaper Soul-Harvest Pull Force!
  if (b.pullForce && s.mode !== 'green') {
    const pf = b.pullForce;
    const dxp = pf.tx - s.x;
    const dyp = pf.ty - s.y;
    const dist = Math.hypot(dxp, dyp) || 1;
    if (dist > 6) {
      s.x += (dxp / dist) * (pf.strength || 125) * dt;
      s.y += (dyp / dist) * (pf.strength || 125) * dt;
    }
  }

  s.x = Math.max(b.box.x + 11, Math.min(b.box.x + b.box.w - 11, s.x));
  s.y = Math.max(b.box.y + 11, Math.min(b.box.y + b.box.h - 11, s.y));
  s.moving = Math.hypot(s.x - prevX, s.y - prevY) > 0.6;

  // Update Ink!Sans Broomie Brush-Slam -> Twin Ink Puddles -> Multi-AU Sans Summon Army!
  if (b.inkSummon) {
    const sm = b.inkSummon;
    sm.t += dt;
    if (sm.t >= 0.24 && !sm.slamPlayed) {
      sm.slamPlayed = true;
      auAudio.sfx('slam');
      b.screenShake = 12;
      for (let i = 0; i < 20; i++) {
        const ang = -Math.PI * 0.08 - (i / 19) * Math.PI * 0.84 + (Math.random() - 0.5) * 0.16;
        const sp = 75 + Math.random() * 145;
        sm.splats.push({
          side: i % 2 === 0 ? -1 : 1,
          x: (Math.random() - 0.5) * 26,
          y: 0,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 28,
          size: i % 3 === 0 ? 6 : 4,
          col: i % 5 === 0 ? sm.pair[0].accent : i % 4 === 0 ? sm.pair[1].accent : '#09090b',
          life: 0.72 + Math.random() * 0.35,
        });
      }
    }
    if (sm.t >= 0.86 && !sm.risePlayed) {
      sm.risePlayed = true;
      auAudio.sfx('menuMove');
    }
    if (sm.t >= 1.36 && !sm.flashPlayed) {
      sm.flashPlayed = true;
      auAudio.sfx('blasterCharge');
      b.flashTimer = 0.14;
      b.screenShake = 6;
    }
    // Mid-turn Army Swap: summon a SECOND fresh pair of AU Sanses (4 different AU Sanses in 1 turn!!)
    if (sm.isArmy && !sm.swapped && sm.t >= 4.4 && b.turnTimer > 2.2) {
      sm.swapped = true;
      sm.pair = sm.nextPair;
      sm.t = 0.18;
      sm.slamPlayed = false;
      sm.risePlayed = false;
      sm.flashPlayed = false;
      b.activeVial = {
        id: 'SUMMON',
        color: sm.pair[0].accent,
        label: `🖌️💀 2차 소환!! INK × ${sm.pair[0].label} × ${sm.pair[1].label}!!`,
      };
    }
    for (const sp of sm.splats) {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 380 * dt;
      sp.life -= dt;
    }
    sm.splats = sm.splats.filter((sp) => sp.life > 0);
  }

  // Hacker!Sans Time-Freeze timer (pauses projectiles mid-air!)
  if (b.timeFreeze > 0) b.timeFreeze = Math.max(0, b.timeFreeze - dt);

  // Timeline Sequence Runner (for Disbelief Phase 1~4 & Last Breath Phase 1~3!) vs Legacy Spawner (other 36 bosses untouched!)
  b.patternTimer = (b.patternTimer || 0) + dt;
  const prevProjLen = b.projectiles.length;
  const prevZoneLen = (b.boneZones || []).length;
  const prevSweepLen = (b.weaponSweeps || []).length;
  if (b.timeline) {
    while (b.timelineIdx < b.timeline.length && b.timeline[b.timelineIdx].at <= b.patternTimer) {
      const cue = b.timeline[b.timelineIdx];
      b.timelineIdx += 1;
      try {
        cue.fn(b);
      } catch {
        // ignore isolated cue error
      }
    }
    // Seamless timeline wave loop for full video-length turns (skips t < 0.20 one-shot intro cues on repeat!)
    if (b.timelineIdx >= b.timeline.length && b.patternTimer >= (b.patternLoopDur || 6.0) && b.turnTimer > 1.35) {
      b.patternTimer = 0.22;
      let nextIdx = 0;
      while (nextIdx < b.timeline.length && b.timeline[nextIdx].at < 0.22) nextIdx += 1;
      b.timelineIdx = nextIdx;
    }
  } else {
    b.spawnTimer -= dt;
    if (b.spawnTimer <= 0 && b.turnTimer > 0.55) {
      spawnPatternTick(b);
    }
  }
  if (
    b.projectiles.length > prevProjLen ||
    (b.boneZones || []).length > prevZoneLen ||
    (b.weaponSweeps || []).length > prevSweepLen
  ) {
    playBossAttackSfx(b);
  }

  // Update Green-Soul 4-Direction Spears (Blue = straight, Yellow = 180° reverse arc around soul at dist <= 55px!)
  const oppDir = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const keepSpears = [];
  for (const sp of b.spears || []) {
    if (sp.reverse && !sp.reversed && sp.dist <= 55) {
      sp.reversed = true;
      sp.swingP = 0;
      sp.activeDir = oppDir[sp.dir];
      auAudio.sfx('menuMove');
    }
    if (sp.reversed && sp.swingP < 1) {
      sp.swingP = Math.min(1, sp.swingP + dt / 0.26);
      keepSpears.push(sp);
      continue;
    }
    sp.dist -= sp.speed * dt;
    if (sp.dist <= 27 && !sp.checkedShield) {
      sp.checkedShield = true;
      if (s.mode === 'green' && s.shieldDir === sp.activeDir) {
        s.shieldFlash = 0.18;
        auAudio.sfx('guardClang');
        for (let i = 0; i < 6; i++) {
          const a = Math.random() * Math.PI * 2;
          b.shieldSparks.push({
            x: s.x,
            y: s.y,
            vx: Math.cos(a) * (70 + Math.random() * 90),
            vy: Math.sin(a) * (70 + Math.random() * 90),
            col: sp.reverse ? '#fde047' : '#38bdf8',
            life: 0.25,
          });
        }
        continue;
      }
    }
    if (sp.dist <= 10) {
      damageSoul(b, b.boss.atk);
      continue;
    }
    if (sp.dist > -10) keepSpears.push(sp);
  }
  b.spears = keepSpears;
  for (const sk of b.shieldSparks || []) {
    sk.x += sk.vx * dt;
    sk.y += sk.vy * dt;
    sk.life -= dt;
  }
  b.shieldSparks = (b.shieldSparks || []).filter((sk) => sk.life > 0);

  // Universal Anti-Undodgeable Fairness Floor on all spawned telegraphs (wallWarnings, zoneWarnings, reticles, inkPuddles, boneZones)
  for (const ww of b.wallWarnings || []) {
    if (!ww._fair) {
      ww._fair = true;
      ww.warn = Math.max(0.76, ww.warn || 0.76);
      const dim = ww.side === 'down' || ww.side === 'up' ? b.box.h : b.box.w;
      ww.thickness = Math.min(Math.round(dim * 0.23), ww.thickness || Math.round(dim * 0.22));
    }
  }
  for (const zw of b.zoneWarnings || []) {
    if (!zw._fair) {
      zw._fair = true;
      zw.warn = Math.max(0.88, zw.warn || 0.88);
    }
  }
  for (const rt of b.reticles || []) {
    if (!rt._fair) {
      rt._fair = true;
      rt.warn = Math.max(0.76, rt.warn || 0.76);
    }
  }
  for (const ip of b.inkPuddles || []) {
    if (!ip._fair) {
      ip._fair = true;
      ip.warn = Math.max(0.76, ip.warn || 0.76);
      ip.r = Math.min(28, ip.r || 25);
    }
  }

  // Update Bone Zones (Red warning rect -> erupting bones!)
  const keepZones = [];
  for (const bz of b.boneZones || []) {
    if (bz.warn > 0) {
      bz.warn -= dt;
      if (bz.warn <= 0) {
        auAudio.sfx('slash');
        b.screenShake = Math.max(b.screenShake, 7);
      }
      keepZones.push(bz);
    } else if (bz.active > 0) {
      bz.active -= dt;
      if (s.x + 5 > bz.x && s.x - 5 < bz.x + bz.w && s.y + 5 > bz.y && s.y - 5 < bz.y + bz.h) {
        damageSoul(b, b.boss.atk + 1);
      }
      keepZones.push(bz);
    }
  }
  b.boneZones = keepZones;

  // Update Floating W.D. Gaster Hands (Last Breath Phase 3!)
  const keepHands = [];
  for (const gh of b.gasterHands || []) {
    gh.x += (gh.tx - gh.x) * Math.min(1, dt * 7);
    gh.y += (gh.ty - gh.y) * Math.min(1, dt * 7);
    gh.ttl -= dt;
    if (gh.glow > 0) gh.glow = Math.max(0, gh.glow - dt);
    if (gh.ttl > 0) keepHands.push(gh);
  }
  b.gasterHands = keepHands;

  // Update projectiles (paused mid-air while Hacker!Sans timeFreeze > 0, or slowed in Disbelief P4 Desperation!)
  if (b.slowTimer > 0) b.slowTimer = Math.max(0, b.slowTimer - dt);
  const keepProj = [];
  const extraProj = [];
  const projDt = b.timeFreeze > 0 ? 0 : dt * (b.projSpeedScale ?? 1) * 0.68;
  for (const p of b.projectiles) {
    if (p.homing && projDt > 0) {
      const ang = Math.atan2(s.y - p.y, s.x - p.x);
      p.vx += Math.cos(ang) * 240 * projDt;
      p.vy += Math.sin(ang) * 240 * projDt;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 155) { p.vx = (p.vx / sp) * 155; p.vy = (p.vy / sp) * 155; }
    }
    if (p.glitchShift && projDt > 0) {
      p.shiftCd -= projDt;
      if (p.shiftCd <= 0) {
        p.shiftCd = 0.38;
        p.y = Math.max(b.box.y + 8, Math.min(b.box.y + b.box.h - (p.h || 20) - 8, p.y + (Math.random() > 0.5 ? 24 : -24)));
        auAudio.sfx('glitch');
      }
    }
    p.x += p.vx * projDt;
    p.y += p.vy * projDt;
    if (p.kind === 'rot_bone') {
      p.angle = (p.angle || 0) + (p.spin || 8) * projDt;
    } else if (p.kind === 'scythe') {
      p.angle = (p.angle || 0) + (p.spin || 13) * projDt;
      if (p.ax) p.vx += p.ax * projDt;
      if (p.ay) p.vy += p.ay * projDt;
    }
    if (p.bounceExplode && p.y >= b.box.y + b.box.h - 10) {
      // Dream Star fragment explodes into radial 6-way star burst!
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + b.time;
        extraProj.push({
          kind: 'star',
          x: p.x,
          y: b.box.y + b.box.h - 12,
          r: 6,
          vx: Math.cos(a) * 170,
          vy: Math.sin(a) * 170,
          color: '#fde047',
          rule: 'normal',
        });
      }
      continue;
    }
    const out =
      p.x < b.box.x - 160 ||
      p.x > b.box.x + b.box.w + 160 ||
      p.y < b.box.y - 160 ||
      p.y > b.box.y + b.box.h + 160;
    if (out) continue;

    let hit = false;
    if (p.kind === 'bone') {
      hit = s.x + 4 > p.x && s.x - 4 < p.x + p.w && s.y + 4 > p.y && s.y - 4 < p.y + p.h;
    } else if (p.kind === 'rot_bone') {
      const half = (p.len || 34) * 0.5;
      const dx = Math.cos(p.angle || 0) * half;
      const dy = Math.sin(p.angle || 0) * half;
      hit = distToSegment(s.x, s.y, p.x - dx, p.y - dy, p.x + dx, p.y + dy) < 8.5;
    } else if (p.kind === 'scythe') {
      hit = Math.hypot(s.x - p.x, s.y - p.y) < (p.r || 19) + 3;
    } else if (p.kind === 'text_bullet') {
      hit = Math.abs(s.x - p.x) < (p.tw || 20) && Math.abs(s.y - p.y) < 11;
    } else {
      hit = Math.hypot(s.x - p.x, s.y - p.y) < (p.r || 7) + 4;
    }
    if (hit) {
      // Universal Paradox Prevention: if both a 'blue' (stop) and 'orange' (move) projectile overlap the soul simultaneously, NEVER inflict unavoidable paradox damage!
      let hasParadox = false;
      if (p.rule === 'blue' || p.rule === 'orange') {
        const oppRule = p.rule === 'blue' ? 'orange' : 'blue';
        hasParadox = b.projectiles.some(
          (op) =>
            op !== p &&
            op.rule === oppRule &&
            (op.kind === 'bone'
              ? s.x + 14 > op.x && s.x - 14 < op.x + op.w && s.y + 14 > op.y && s.y - 14 < op.y + op.h
              : Math.hypot(s.x - op.x, s.y - op.y) < 34)
        );
      }
      const blockedByRule = hasParadox || (p.rule === 'blue' && !s.moving) || (p.rule === 'orange' && s.moving);
      if (!blockedByRule) {
        if (p.inflictsSlow) b.slowTimer = 1.6;
        damageSoul(b, b.boss.atk);
      }
    }
    keepProj.push(p);
  }
  b.projectiles = keepProj.concat(extraProj);

  // Update Disbelief Rotating Bone Cross Wheel!
  if (b.spinWheel) {
    b.spinWheel.angle += b.spinWheel.speed * dt;
    const cxw = b.box.x + b.box.w / 2;
    const cyw = b.box.y + b.box.h / 2;
    const rw = b.spinWheel.radius;
    for (let k = 0; k < 2; k++) {
      const a = b.spinWheel.angle + (k * Math.PI) / 2;
      const x1 = cxw - Math.cos(a) * rw;
      const y1 = cyw - Math.sin(a) * rw;
      const x2 = cxw + Math.cos(a) * rw;
      const y2 = cyw + Math.sin(a) * rw;
      if (distToSegment(s.x, s.y, x1, y1, x2, y2) < 7) {
        damageSoul(b, b.boss.atk);
      }
    }
  }

  // Update Dream Tracking Golden Reticles -> Falling Golden Light Arrows!
  const keepRet = [];
  for (const rt of b.reticles || []) {
    rt.warn -= dt;
    if (rt.warn <= 0 && !rt.fired) {
      rt.fired = true;
      auAudio.sfx('slash');
      b.projectiles.push({
        kind: 'star',
        x: rt.x,
        y: b.box.y - 10,
        r: 8,
        vx: 0,
        vy: 360,
        color: '#fde047',
        rule: 'normal',
      });
      if (Math.hypot(s.x - rt.x, s.y - rt.y) < 13) damageSoul(b, b.boss.atk);
    } else if (rt.warn > 0) {
      keepRet.push(rt);
    }
  }
  b.reticles = keepRet;

  // Update Fatal Error Crimson Binary 0101 Data Code Streams!
  const keepStreams = [];
  for (const ds of b.dataStreams || []) {
    if (ds.warn > 0) {
      ds.warn -= dt;
      if (ds.warn <= 0) auAudio.sfx('glitch');
      keepStreams.push(ds);
    } else if (ds.active > 0) {
      ds.active -= dt;
      const hitDs = ds.horiz
        ? Math.abs(s.y - ds.pos) < ds.thick * 0.5 + 5
        : Math.abs(s.x - ds.pos) < ds.thick * 0.5 + 5;
      if (hitDs) damageSoul(b, b.boss.atk + 2);
      keepStreams.push(ds);
    }
  }
  b.dataStreams = keepStreams;

  // Update Error / Fatal Error Fake Crash Popups!
  b.errorPopups = (b.errorPopups || []).filter((ep) => {
    ep.ttl -= dt;
    return ep.ttl > 0;
  });

  // Update Gaster Blasters (Authentic Whip-In Spin Entrance -> High-Speed Charge -> Recoil Kickback!)
  const keepBlasters = [];
  for (const bl of b.blasters) {
    if (bl.enterT < (bl.enterDur || 0.16)) {
      bl.enterT = Math.min(bl.enterDur || 0.16, bl.enterT + dt);
      const p = bl.enterT / (bl.enterDur || 0.16);
      const ease = 1 - Math.pow(1 - p, 3);
      bl.x = bl.startX + (bl.targetX - bl.startX) * ease;
      bl.y = bl.startY + (bl.targetY - bl.startY) * ease;
      bl.angle = bl.startAngle + (bl.targetAngle - bl.startAngle) * ease;
    } else if (!bl.fired) {
      bl.x = bl.targetX;
      bl.y = bl.targetY;
      bl.angle = bl.targetAngle;
    }

    if (bl.charge > 0) {
      bl.charge -= dt;
      if (bl.hesitate && bl.charge < 0.55) {
        // FlamesAtGames Disbelief P1 iconic trembling Gaster Blaster before Papyrus cancels it!
        bl.x = bl.targetX + (Math.random() - 0.5) * 9;
        bl.y = bl.targetY + (Math.random() - 0.5) * 9;
      }
      if (bl.charge <= 0 && !bl.fired) {
        bl.fired = true;
        if (bl.hesitate) {
          bl.cancelFade = 0.5;
          auAudio.sfx('menuMove');
        } else {
          b.screenShake = Math.max(b.screenShake, 10);
          auAudio.sfx('blasterFire');
        }
      }
      keepBlasters.push(bl);
    } else if (bl.cancelFade > 0) {
      bl.cancelFade -= dt;
      bl.y -= 18 * dt;
      keepBlasters.push(bl);
    } else if (bl.fire > 0) {
      bl.fire -= dt;
      // High-velocity Undertale recoil slide backward while firing (gentler for Ink!Sans)!
      bl.recoil = (bl.recoil || 0) + (bl.recoilSpd || 480) * dt;
      bl.x = bl.targetX - Math.cos(bl.targetAngle) * bl.recoil;
      bl.y = bl.targetY - Math.sin(bl.targetAngle) * bl.recoil;
      const ex = bl.x + Math.cos(bl.targetAngle) * 960;
      const ey = bl.y + Math.sin(bl.targetAngle) * 960;
      if (distToSegment(s.x, s.y, bl.x, bl.y, ex, ey) < bl.width * 0.38 + 4) {
        const blockedByBlasterRule =
          (bl.rule === 'blue' && !s.moving) || (bl.rule === 'orange' && s.moving);
        if (!blockedByBlasterRule) {
          damageSoul(b, b.boss.atk + 2);
        }
      }
      keepBlasters.push(bl);
    }
  }
  b.blasters = keepBlasters;

  // Update Slash/String/Tentacle Beams
  const keepSlashes = [];
  for (const sl of b.slashes) {
    if (sl.warn > 0) {
      sl.warn -= dt;
      if (sl.warn <= 0) {
        auAudio.sfx('slash');
        b.screenShake = 5;
      }
      keepSlashes.push(sl);
    } else if (sl.active > 0) {
      sl.active -= dt;
      if (distToSegment(s.x, s.y, sl.x1, sl.y1, sl.x2, sl.y2) < sl.width * 0.40 + 4) {
        damageSoul(b, b.boss.atk + 1);
      }
      keepSlashes.push(sl);
    }
  }
  b.slashes = keepSlashes;

  // Update Ink!Sans BH Ink Puddles (warning puddle -> ink eruption + radial droplets!)
  const keepPuddles = [];
  for (const ip of b.inkPuddles || []) {
    if (ip.warn > 0) {
      ip.warn -= dt;
      if (ip.warn <= 0) {
        auAudio.sfx('slam');
        b.screenShake = Math.max(b.screenShake, 7);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + b.time;
          b.projectiles.push({
            kind: 'orb',
            x: ip.x,
            y: ip.y,
            r: 5,
            vx: Math.cos(a) * 165,
            vy: Math.sin(a) * 165,
            color: ip.color || '#eab308',
            rule: 'normal',
          });
        }
      }
      keepPuddles.push(ip);
    } else if (ip.active > 0) {
      ip.active -= dt;
      if (Math.hypot(s.x - ip.x, s.y - ip.y) < (ip.r || 24) + 3) {
        damageSoul(b, b.boss.atk + 1);
      }
      keepPuddles.push(ip);
    }
  }
  b.inkPuddles = keepPuddles;

  // Update Reusable Zone Hazards (Dusttrust Judgement Slash / Error404 God Ray / Horror Cleaver / Error DELETE!)
  const keepHazardZones = [];
  for (const zw of b.zoneWarnings || []) {
    if (zw.warn > 0) {
      zw.warn -= dt;
      if (zw.warn <= 0) {
        auAudio.sfx('slash');
        b.screenShake = Math.max(b.screenShake, 9);
      }
      keepHazardZones.push(zw);
    } else if (zw.active > 0) {
      zw.active -= dt;
      const inZone = s.x + 4 > zw.x && s.x - 4 < zw.x + zw.w && s.y + 4 > zw.y && s.y - 4 < zw.y + zw.h;
      if (inZone) {
        const blockedByZoneRule =
          (zw.rule === 'blue' && !s.moving) || (zw.rule === 'orange' && s.moving);
        if (!blockedByZoneRule) {
          damageSoul(b, b.boss.atk + 2);
        }
      }
      keepHazardZones.push(zw);
    }
  }
  b.zoneWarnings = keepHazardZones;

  // End enemy turn
  b.turnTimer -= dt;
  if (b.turnTimer <= 0 && b.state === 'enemyTurn') {
    const finishedPat = b.patternId;
    b.weakenNext = false;
    b.screenFlip = false;
    b.screenAngle = 0;
    b.targetScreenAngle = 0;
    b.targetBox = null;
    b.boxOffsetX = 0;
    b.boxOffsetY = 0;
    b.targetBoxOffsetX = 0;
    b.targetBoxOffsetY = 0;
    b.liveSpeech = '';
    b.liveSpeechTimer = 0;
    b.liveSpeechShown = 0;
    b.weaponSweeps = [];
    b.bhSummons = [];
    b.timeline = null;
    b.timelineIdx = 0;
    b.patternTimer = 0;
    b.projSpeedScale = 1;
    b.spears = [];
    b.shieldSparks = [];
    b.boneZones = [];
    b.gasterHands = [];
    b.inkPuddles = [];
    b.zoneWarnings = [];
    b.pullForce = null;
    b.invertInputTimer = 0;
    b.boxShrink = 0;
    b.slowTimer = 0;
    b.activeVial = null;
    b.inkSummon = null;
    b.timeFreeze = 0;
    b.spinWheel = null;
    b.errorPopups = [];
    b.reticles = [];
    b.dataStreams = [];
    b.staffSwing = 0;
    b.phantomActive = null;
    b.phantomTimer = 0;
    b.trioFocus = null;
    b.trioFocusTimer = 0;
    b.state = 'menu';
    if (finishedPat === 'disbelief_p4_desperation') {
      // Disbelief Phase 4 Final Chance: Highlight Golden MERCY button for touching reconciliation spare ending!
      b.mercyHighlight = true;
      b.speech = '...이제... 그만 싸우자...\n난 아직도... 네가 변할 수 있다고\n믿어...';
      b.speechShown = 0;
      b.message = '* 💛 파피루스가 공격을 멈추고 손을 내밀었다! 황금빛 [MERCY] 버튼으로 화해할 수 있다!!';
    } else if (b.boss.id === 'bad_time_trio') {
      // Bad Time Trio: Full Triple The Threat video-length survival (14 turns ~4min)! Turn 7 -> Phase 2 Overdrive, Turn 14 -> Off-Guard Finale Victory!
      const targetTurns = b.bttSurviveTarget || 14;
      const p2Turn = Math.max(4, Math.floor(targetTurns / 2));
      if (b.turnCount >= targetTurns) {
        b.screenShake = 24;
        b.flashTimer = 0.28;
        b.blackoutTimer = 0.16;
        b.phaseCinematic = {
          text: '"후우... 시작부터 버튼도 다 부숴놨으니 아무것도 못하겠지~"\n(배드 타임 트리오가 승리를 확신하며 방심한 바로 그 순간!!)\n[ ⚡ 결의의 기습 2연격 — 9999999!! ]\n"크윽... 마지막에... 방심해버렸군..."',
          timer: 6.0,
          maxTimer: 6.0,
          stage: 'judgement_hall',
          mode: 'btt_offguard_death',
        };
        auAudio.sfx('slash');
        auAudio.sfx('phase');
        b.state = 'victory';
        b.message = b.boss.victoryText;
        b.speech = '크윽... 마지막에... 방심해버렸군...';
        b.speechShown = 0;
      } else if (b.turnCount === p2Turn && b.phase === 0) {
        b.phase = 1;
        b.playerHp = Math.min(b.playerMaxHp, b.playerHp + 55);
        b.karma = 0;
        b.flashTimer = 0.24;
        b.screenShake = 14;
        auAudio.sfx('phase');
        b.phaseCinematic = {
          text: b.boss.phaseCinematicText?.[1] || '"진짜 최악의 시간은 지금부터야!!"\n[PHASE 2: TRIPLE THE THREAT OVERDRIVE]',
          timer: 5.5,
          maxTimer: 5.5,
          stage: 'judgement_hall',
        };
        b.speech = b.boss.phaseDialog?.[1] || '하나보다 둘, 둘보다 셋이지!';
        b.speechShown = 0;
        b.message = `* ⚡ PHASE 2: TRIPLE OVERDRIVE!! (HP +40 회복 · 생존 ${b.turnCount}/${targetTurns}턴 — 끝까지 피하며 버텨라!)`;
      } else {
        b.speech = b.boss.quips[b.turnCount % b.boss.quips.length];
        b.speechShown = 0;
        b.message = `* 💀 아무것도 할 수 없다!! [Enter/Space]로 계속 피하면서 [E]로 체력을 회복하라! (생존 ${b.turnCount}/${targetTurns}턴)`;
      }
    } else if (
      !b.buttonsBrokenOnce &&
      b.turnCount >= 2 &&
      b.boss.id !== 'last_breath' &&
      !NO_BUTTON_BREAK_IDS.has(b.boss.id) &&
      !MERCY_ONLY_BREAK_IDS.has(b.boss.id)
    ) {
      // Trigger Dramatic Undertale Button-Shatter (or ALL-DELETE for extreme bosses!) on Turn 2 — skipped for NO_BUTTON_BREAK_IDS!
      const deleteAll = ALL_BUTTON_DELETE_IDS.has(b.boss.id);
      b.buttonsBrokenOnce = true;
      b.buttonBreakCinematic = {
        t: 0,
        dur: deleteAll ? 3.1 : 2.6,
        hitPlayed: false,
        shards: [],
        mode: deleteAll ? 'delete_all' : 'partial',
      };
      auAudio.sfx(deleteAll ? 'glitch' : 'slash');
    } else {
      // NEVER put narrator descriptions into the boss's spoken speech bubble!
      // Keep speech silent unless the boss has an actual canonical line; show subtle indirect hints in the menu selection box!
      const rawHint = b.boss.quips[b.turnCount % b.boss.quips.length] || '';
      b.speech = '';
      b.speechShown = 0;
      b.message = rawHint
        ? (rawHint.startsWith('*') ? rawHint : `* ${rawHint}`)
        : `* ${b.boss.name}의 다음 움직임을 주시하고 있다... (턴 ${b.turnCount})`;
    }
  }
}

function renderCutsceneBackdrop(ctx, stage, vw, vh, t, accent) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (stage === 'judgement_hall') {
    // AUTHENTIC BRIGHT GOLDEN-YELLOW UNDERTALE JUDGEMENT HALL (Last Corridor)!
    // Warm radiant golden walls + glowing white-gold arched stained-glass windows + checkered yellow-gold floor + pitch-black pillar silhouettes!
    const bg = ctx.createLinearGradient(0, 0, 0, vh * 0.72);
    bg.addColorStop(0, '#eab308');
    bg.addColorStop(0.45, '#facc15');
    bg.addColorStop(0.75, '#f59e0b');
    bg.addColorStop(1, '#ca8a04');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, vw, vh);

    // Tall glowing arched cathedral windows along the back wall!
    const winPositions = [vw * 0.18, vw * 0.39, vw * 0.61, vw * 0.82];
    for (const wx of winPositions) {
      const ww = Math.min(72, vw * 0.11);
      const wh = vh * 0.42;
      const wy = 48;
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(Math.round(wx - ww / 2), wy + Math.round(ww / 2), Math.round(ww), Math.round(wh - ww / 2));
      ctx.beginPath();
      ctx.arc(wx, wy + ww / 2, ww / 2, Math.PI, 0);
      ctx.fill();
      // Undertale Delta Rune / window pane mullions in golden-amber
      ctx.fillStyle = '#d97706';
      ctx.fillRect(Math.round(wx - 2), wy, 4, Math.round(wh));
      ctx.fillRect(Math.round(wx - ww / 2), wy + Math.round(wh * 0.48), Math.round(ww), 4);
      // Radiant diagonal sunlight shafts pouring onto floor!
      ctx.fillStyle = 'rgba(254, 249, 195, 0.36)';
      ctx.beginPath();
      ctx.moveTo(wx - ww / 2, wy + wh);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.lineTo(wx + ww * 0.9, vh * 0.78);
      ctx.lineTo(wx - ww * 0.35, vh * 0.78);
      ctx.closePath();
      ctx.fill();
    }

    // Golden-yellow & amber checkered corridor tile floor!
    const floorY = Math.round(vh * 0.48);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, floorY, vw, vh - floorY);
    const tileW = 48;
    const tileH = 24;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < Math.ceil(vw / tileW) + 1; c++) {
        if ((r + c) % 2 === 0) {
          ctx.fillStyle = r < 3 ? '#facc15' : '#eab308';
          ctx.fillRect(c * tileW, floorY + r * tileH, tileW, tileH);
        }
      }
    }
    // Crisp floor horizon molding
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, floorY - 3, vw, 4);

    // Tall PURE PITCH-BLACK Foreground Gothic Pillar Silhouettes (iconic Undertale corridor framing!)
    ctx.fillStyle = '#000000';
    for (const px of [vw * 0.06, vw * 0.27, vw * 0.73, vw * 0.94]) {
      const pw = Math.min(54, vw * 0.065);
      ctx.fillRect(Math.round(px - pw / 2), 0, Math.round(pw), vh);
      // Pillar plinth base
      ctx.fillRect(Math.round(px - pw * 0.72), Math.round(vh * 0.64), Math.round(pw * 1.44), Math.round(vh * 0.36));
    }
  } else if (stage === 'x_overwrite') {
    // Cross!Sans X-Tale OVERWRITE: stark white-to-black reality split + giant glowing purple OVERWRITE button!
    ctx.fillStyle = t < 0.7 ? '#f8fafc' : '#05050a';
    ctx.fillRect(0, 0, vw, vh);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(vw * 0.2, 50); ctx.lineTo(vw * 0.8, vh * 0.62);
    ctx.moveTo(vw * 0.8, 50); ctx.lineTo(vw * 0.2, vh * 0.62);
    ctx.stroke();
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(Math.round(vw / 2 - 96), 84, 192, 34);
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 3;
    ctx.strokeRect(Math.round(vw / 2 - 96), 84, 192, 34);
    ctx.fillStyle = '#e9d5ff';
    ctx.font = "bold 14px 'DungGeunMo', 'Galmuri11', monospace";
    ctx.textAlign = 'center';
    ctx.fillText('[ X ]  OVERWRITE', vw / 2, 106);
  } else if (stage === 'triple_spotlight') {
    // Bad Time Trio: 3 sequential colored vertical spotlight cones (Orange / Cyan / Crimson)!
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, vw, vh);
    const beams = [
      { x: vw * 0.5 - 110, col: 'rgba(251, 146, 60, 0.24)', at: 0.15 },
      { x: vw * 0.5, col: 'rgba(56, 189, 248, 0.24)', at: 0.80 },
      { x: vw * 0.5 + 110, col: 'rgba(239, 68, 68, 0.24)', at: 1.45 },
    ];
    for (const bm of beams) {
      if (t >= bm.at) {
        const p = Math.min(1, (t - bm.at) / 0.25);
        ctx.fillStyle = bm.col;
        ctx.beginPath();
        ctx.moveTo(bm.x - 18 * p, 0);
        ctx.lineTo(bm.x + 18 * p, 0);
        ctx.lineTo(bm.x + 68 * p, vh * 0.65);
        ctx.lineTo(bm.x - 68 * p, vh * 0.65);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (stage === 'doodle_sphere') {
    // Ink!Sans Doodle Sphere: floating white glowing sketch pages + rainbow ink ripples!
    ctx.fillStyle = '#05050a';
    ctx.fillRect(0, 0, vw, vh);
    for (let i = 0; i < 10; i++) {
      const sx = ((i * 157 + t * 18) % (vw + 80)) - 40;
      const sy = 56 + ((i * 79) % Math.round(vh * 0.52)) + Math.sin(t * 2 + i) * 10;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(Math.round(sx), Math.round(sy), 26, 34);
      ctx.strokeStyle = `hsl(${(i * 42 + t * 40) % 360}, 90%, 65%)`;
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(sx), Math.round(sy), 26, 34);
    }
    // Giant black/cyan ink portal expanding at center!
    const pOpen = Math.min(1, t / 0.85);
    const rx = Math.round(135 * pOpen);
    const ry = Math.round(28 * pOpen);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(vw / 2 - rx - 3), Math.round(vh * 0.48 - ry / 2 - 2), (rx + 3) * 2, ry + 4);
    ctx.fillStyle = '#000000';
    ctx.fillRect(Math.round(vw / 2 - rx), Math.round(vh * 0.48 - ry / 2), rx * 2, ry);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(Math.round(vw / 2 - rx * 0.75), Math.round(vh * 0.48 - ry * 0.35), Math.round(rx * 1.5), Math.round(ry * 0.7));
  } else if (stage === 'neon_vhs') {
    // Fresh!Sans 90s VHS Neon Synthwave Grid + huge flashing YOLO sign!
    ctx.fillStyle = '#070214';
    ctx.fillRect(0, 0, vw, vh);
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.32)';
    ctx.lineWidth = 2;
    const horizon = Math.round(vh * 0.48);
    for (let y = horizon; y < vh; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(vw, y);
      ctx.stroke();
    }
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(vw / 2 + i * 28, horizon);
      ctx.lineTo(vw / 2 + i * 115, vh);
      ctx.stroke();
    }
    // Rolling VHS scanbar
    const barY = (t * 220) % vh;
    ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
    ctx.fillRect(0, barY, vw, 18);
    // Giant neon YOLO backdrop text
    ctx.font = "900 68px 'Galmuri11', monospace";
    ctx.textAlign = 'center';
    ctx.fillStyle = t % 0.4 < 0.2 ? 'rgba(250, 204, 21, 0.22)' : 'rgba(34, 211, 238, 0.22)';
    ctx.fillText('Y O L O', vw / 2, Math.round(vh * 0.25));
  } else if (stage === 'snowdin_dust' || stage === 'crimson_eclipse') {
    // Dusttrust / DustDust: Dark Snowdin Forest + swirling monster-dust blizzard (+ Crimson Moon & LV 99 for DustDust!)
    ctx.fillStyle = stage === 'crimson_eclipse' ? '#120306' : '#080512';
    ctx.fillRect(0, 0, vw, vh);
    if (stage === 'crimson_eclipse') {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.beginPath();
      ctx.arc(vw / 2, Math.round(vh * 0.28), 96, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "bold 20px 'Galmuri11', monospace";
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ef4444';
      ctx.fillText(`LV ${Math.min(99, Math.floor(19 + t * 48))}`, vw / 2, 118);
    }
    // Dark silhouetted pine trees on left/right
    ctx.fillStyle = '#000000';
    for (const tx of [vw * 0.10, vw * 0.22, vw * 0.78, vw * 0.90]) {
      ctx.beginPath();
      ctx.moveTo(tx, vh * 0.18);
      ctx.lineTo(tx - 48, vh * 0.68);
      ctx.lineTo(tx + 48, vh * 0.68);
      ctx.closePath();
      ctx.fill();
    }
    // Swirling monster dust blizzard particles!
    for (let i = 0; i < 42; i++) {
      const dx = ((i * 97 + t * 240) % (vw + 60)) - 30;
      const dy = ((i * 61 + t * 90) % vh);
      ctx.fillStyle = i % 4 === 0 ? accent : 'rgba(226, 232, 240, 0.55)';
      ctx.fillRect(Math.round(dx), Math.round(dy), i % 3 === 0 ? 5 : 3, 3);
    }
  } else if (stage === 'antivoid_crash' || stage === 'fatal_rift') {
    // Error!Sans Anti-Void White->Glitch Crash / Fatal_Error Crimson Binary Rift!
    const whiteIntro = stage === 'antivoid_crash' && t < 0.55;
    ctx.fillStyle = whiteIntro ? '#f8fafc' : '#000000';
    ctx.fillRect(0, 0, vw, vh);
    if (!whiteIntro) {
      if (stage === 'antivoid_crash') {
        // Hanging royal-blue puppet strings descending from top!
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
          const sx = Math.round((vw / 13) * (i + 1) + Math.sin(t * 4 + i) * 6);
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx, Math.min(vh * 0.65, t * 420));
          ctx.stroke();
        }
      } else {
        // Fatal_Error crimson 0101 binary columns + jagged center rift!
        ctx.font = 'bold 12px monospace';
        ctx.fillStyle = 'rgba(220, 38, 38, 0.42)';
        for (let c = 0; c < 14; c++) {
          const x0 = Math.round((vw / 14) * c + 12);
          const y0 = Math.round(((t * 180 + c * 67) % vh));
          ctx.fillText(c % 2 === 0 ? '0101FATAL' : '0xDEAD01', x0, y0);
        }
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(vw / 2, 40);
        for (let y = 80; y < vh * 0.65; y += 36) {
          ctx.lineTo(vw / 2 + Math.sin(y + t * 25) * 18, y);
        }
        ctx.stroke();
      }
      // Cascading [ERROR] boxes!
      for (let i = 0; i < 5; i++) {
        if (t > 0.4 + i * 0.18) {
          const ex = Math.round(((i * 213) % Math.max(120, vw - 160)) + 20);
          const ey = Math.round(70 + ((i * 77) % Math.max(80, vh * 0.42)));
          ctx.fillStyle = '#090914';
          ctx.fillRect(ex, ey, 128, 36);
          ctx.strokeStyle = stage === 'fatal_rift' ? '#dc2626' : '#3b82f6';
          ctx.lineWidth = 2;
          ctx.strokeRect(ex, ey, 128, 36);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(stage === 'fatal_rift' ? 'FATAL_ERROR!' : 'ERROR: 0x00FF', ex + 8, ey + 22);
        }
      }
    }
  } else if (stage === 'hacker_terminal') {
    // Hacker!Sans Matrix Terminal: falling emerald binary 0101 columns + glowing root command grid!
    ctx.fillStyle = '#010a04';
    ctx.fillRect(0, 0, vw, vh);
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x < vw; x += 36) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, vh); ctx.stroke();
    }
    ctx.font = 'bold 12px monospace';
    for (let c = 0; c < 18; c++) {
      const x0 = Math.round((vw / 18) * c + 10);
      const y0 = Math.round(((t * 175 + c * 61) % vh));
      ctx.fillStyle = c % 4 === 0 ? 'rgba(168, 85, 247, 0.55)' : 'rgba(34, 197, 94, 0.52)';
      ctx.fillText(c % 3 === 0 ? '0101ROOT' : c % 3 === 1 ? 'LV_200' : '101100', x0, y0);
    }
  } else if (stage === 'black_apple') {
    // Nightmare!Sans: Golden Apple turning pitch-black & dripping dark cyan corruption!
    ctx.fillStyle = '#02060c';
    ctx.fillRect(0, 0, vw, vh);
    // Dripping black-cyan corruption streaks from top
    for (let i = 0; i < 16; i++) {
      const dx = Math.round((vw / 16) * i + 10);
      const len = Math.min(vh * 0.58, ((t * 180 + i * 43) % (vh * 0.72)));
      ctx.fillStyle = i % 2 === 0 ? '#06b6d4' : '#0f172a';
      ctx.fillRect(dx, 0, 5, Math.round(len));
    }
    // Transforming apple silhouette in early beat (0..1.05s)
    if (t < 1.05) {
      const corrupt = Math.min(1, t / 0.85);
      const r = 34;
      ctx.fillStyle = corrupt > 0.5 ? '#09090b' : '#facc15';
      ctx.beginPath();
      ctx.arc(vw / 2, Math.round(vh * 0.34), r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = corrupt > 0.5 ? '#06b6d4' : '#fef08a';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  } else if (stage === 'x_overwrite') {
    // Cross!Sans X-Tale Monochrome Shattered Reality + Purple [OVERWRITE] Grid!
    ctx.fillStyle = '#090612';
    ctx.fillRect(0, 0, vw, vh);
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.25)';
    ctx.lineWidth = 2;
    for (let x = 0; x < vw; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, vh); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(vw, vh);
    ctx.moveTo(vw, 0); ctx.lineTo(0, vh);
    ctx.stroke();
  } else if (stage === 'agem_voltage') {
    // AGEM!Sans Split Gold (Justice) × Cyan (Patience) Crackling Lightning Stage!
    const g = ctx.createLinearGradient(0, 0, vw, 0);
    g.addColorStop(0, '#1f1402');
    g.addColorStop(0.5, '#05070d');
    g.addColorStop(1, '#021626');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, vw, vh);
    for (let k = 0; k < 6; k++) {
      const isLeft = k < 3;
      const sx = isLeft ? vw * (0.12 + k * 0.12) : vw * (0.64 + (k - 3) * 0.12);
      ctx.strokeStyle = isLeft ? 'rgba(250, 204, 21, 0.55)' : 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, 44);
      for (let y = 90; y < vh * 0.65; y += 38) {
        ctx.lineTo(sx + Math.sin(y * 0.1 + t * 22 + k) * 18, y);
      }
      ctx.stroke();
    }
  } else if (stage === 'satsujinki_abyss') {
    // Satsujinki!Sans Murder Time Trio Phase 3 Crimson Blood-Dust Eclipse Abyss!
    const g = ctx.createRadialGradient(vw / 2, vh * 0.36, 20, vw / 2, vh * 0.36, vw * 0.6);
    g.addColorStop(0, '#450a0a');
    g.addColorStop(0.55, '#170408');
    g.addColorStop(1, '#020104');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, vw, vh);
    for (let i = 0; i < 44; i++) {
      const dx = ((i * 89 + t * 260) % (vw + 60)) - 30;
      const dy = ((i * 53 + t * 110) % vh);
      ctx.fillStyle = i % 3 === 0 ? '#ef4444' : i % 3 === 1 ? '#a855f7' : 'rgba(226, 232, 240, 0.5)';
      ctx.fillRect(Math.round(dx), Math.round(dy), i % 4 === 0 ? 5 : 3, 3);
    }
  } else if (stage === 'transcend_genesis') {
    // Transcend!Sans Void Time Trio Phase 4 Divine Sacred Geometry Sanctum!
    const g = ctx.createRadialGradient(vw / 2, vh * 0.35, 16, vw / 2, vh * 0.35, vw * 0.65);
    g.addColorStop(0, '#0f2942');
    g.addColorStop(0.5, '#070b1a');
    g.addColorStop(1, '#010208');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, vw, vh);
    ctx.save();
    ctx.translate(vw / 2, Math.round(vh * 0.36));
    ctx.rotate(t * 0.45);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.32)';
    ctx.lineWidth = 2;
    for (const r of [90, 150, 210]) {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const px = Math.cos(a) * 165;
      const py = Math.sin(a) * 165;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  } else {
    // Swap Starlight Snow / Dream Golden Heaven: radiant light rays + sparkling 4-point pixel stars!
    const isDream = stage === 'golden_heaven';
    ctx.fillStyle = isDream ? '#0d0902' : '#020914';
    ctx.fillRect(0, 0, vw, vh);
    // Descending radiant light rays
    ctx.fillStyle = isDream ? 'rgba(250, 204, 21, 0.16)' : 'rgba(34, 211, 238, 0.15)';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(vw / 2 + i * 24, 0);
      ctx.lineTo(vw / 2 + i * 24 + 44, 0);
      ctx.lineTo(vw / 2 + i * 130 + 90, vh * 0.68);
      ctx.lineTo(vw / 2 + i * 130 - 30, vh * 0.68);
      ctx.closePath();
      ctx.fill();
    }
    // Twinkling 4-point pixel stars
    for (let i = 0; i < 20; i++) {
      const sx = Math.round(((i * 139) % (vw - 40)) + 20);
      const sy = Math.round(((i * 83) % Math.round(vh * 0.54)) + 48);
      const sz = Math.round(4 + Math.sin(t * 7 + i) * 3);
      ctx.fillStyle = isDream ? '#fde047' : '#22d3ee';
      ctx.fillRect(sx - sz, sy - 1, sz * 2, 2);
      ctx.fillRect(sx - 1, sy - sz, 2, sz * 2);
    }
  }
  ctx.restore();
}

/**
 * 유튜브 원작 AU 팬게임/애니메이션 대표 컷신 고유 연출(가스터·오렌지 뼈창·3인 스포트라이트·브루미·OVERWRITE·9999999 참격·표적 락온·갓 레이·사신의 낫!)
 */
function renderYouTubeCutsceneFx(ctx, fx, b, vw, vh, bossCx, drawY, scale, beatT) {
  if (!fx) return;
  const p = Math.min(1, Math.max(0, beatT / 0.55));
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (fx === 'gaster_whisper') {
    // Iconic Last Breath W.D. Gaster ghostly Wingdings & floating hole-palm hands in the dark!
    ctx.globalAlpha = Math.min(0.75, beatT * 0.9);
    ctx.font = `bold ${vw < 500 ? 12 : 16}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('✋︎❄︎🕯︎💧︎  ❄︎✋︎💣︎☜︎', bossCx, Math.max(82, drawY - 110 * scale));
    // Two floating pixel Gaster hands flanking Sans
    for (const dir of [-1, 1]) {
      const hx = Math.round(bossCx + dir * 108 * scale);
      const hy = Math.round(drawY - 12 * scale + Math.sin(b.time * 5 + dir) * 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx - 14, hy - 14, 28, 28);
      ctx.fillStyle = '#000000';
      ctx.fillRect(hx - 5, hy - 5, 10, 10);
    }
  } else if (fx === 'sans_eye_blasters' || fx === 'fell_blasters_fx') {
    const col = fx === 'fell_blasters_fx' ? '#ef4444' : '#38bdf8';
    const eyeX = bossCx + Math.round(14 * scale);
    const eyeY = drawY - Math.round(40 * scale);
    const arm = Math.round((46 * Math.sin(Math.min(1, beatT / 0.45) * Math.PI) + 18) * scale);
    ctx.fillStyle = col;
    ctx.fillRect(eyeX - arm, eyeY - 3, arm * 2, 6);
    ctx.fillRect(eyeX - 3, eyeY - arm, 6, arm * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(eyeX - Math.round(arm * 0.5), eyeY - 1, arm, 3);
    // Flanking Gaster Blasters Materializing!
    const spread = Math.round((135 - p * 18) * scale);
    drawPixelBlaster(ctx, bossCx - spread, drawY - Math.round(18 * scale), 0.25, beatT > 0.35, col);
    drawPixelBlaster(ctx, bossCx + spread, drawY - Math.round(18 * scale), Math.PI - 0.25, beatT > 0.35, col);
  } else if (fx === 'orange_tears') {
    // FlamesAtGames Disbelief Papyrus glistening orange tears + dramatic warm vignette
    const ty = drawY - Math.round(32 * scale) + Math.round((beatT * 26) % 24);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(bossCx + Math.round(10 * scale), ty, 5, 10);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(bossCx + Math.round(11 * scale), ty + 2, 3, 5);
  } else if (fx === 'disbelief_bone_slam') {
    // FlamesAtGames Disbelief Phase 1: Blazing Orange Bone-Staff SLAMS vertically + Flame Pillar!
    const slamY = Math.round(drawY - (1 - p) * 140);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.24)';
    ctx.fillRect(bossCx - Math.round(52 * scale), 44, Math.round(104 * scale), vh - 88);
    // Giant vertical orange-glowing bone staff
    ctx.fillStyle = '#000000';
    ctx.fillRect(bossCx + Math.round(64 * scale) - 9, slamY - 96, 18, 196);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bossCx + Math.round(64 * scale) - 6, slamY - 92, 12, 188);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(bossCx + Math.round(64 * scale) - 3, slamY - 88, 6, 180);
    // Blazing orange eye starburst
    const arm = Math.round((38 + Math.sin(b.time * 16) * 8) * scale);
    const ex = bossCx + Math.round(12 * scale);
    const ey = drawY - Math.round(44 * scale);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(ex - arm, ey - 3, arm * 2, 6);
    ctx.fillRect(ex - 3, ey - arm, 6, arm * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ex - Math.round(arm * 0.55), ey - 1, Math.round(arm * 1.1), 3);
  } else if (fx === 'trio_spot_center') {
    // Bad Time Trio Beat 1: Dark curtains hide Left & Right flanks so ONLY Classic Sans stands in the center golden spotlight!
    ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
    ctx.fillRect(0, 44, Math.max(0, bossCx - Math.round(54 * scale)), vh - 88);
    ctx.fillRect(bossCx + Math.round(54 * scale), 44, vw, vh - 88);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(bossCx - Math.round(54 * scale), 44, Math.round(108 * scale), vh - 88);
  } else if (fx === 'trio_spot_all' || fx === 'trio_triple_flash') {
    // Bad Time Trio Beat 2 & 3: 3 Color Spotlights (Orange / Cyan / Crimson) + Triple Simultaneous Eye Starburst!
    const spX = Math.round(92 * scale);
    const cols = [
      { x: bossCx - spX, c: '#fb923c', ey: drawY - Math.round(64 * scale) },
      { x: bossCx, c: '#38bdf8', ey: drawY - Math.round(42 * scale) },
      { x: bossCx + spX, c: '#ef4444', ey: drawY - Math.round(42 * scale) },
    ];
    for (const item of cols) {
      ctx.fillStyle = item.c;
      ctx.globalAlpha = fx === 'trio_triple_flash' ? 0.22 : 0.12;
      ctx.fillRect(item.x - Math.round(40 * scale), 44, Math.round(80 * scale), vh - 88);
      if (fx === 'trio_triple_flash') {
        ctx.globalAlpha = 1;
        const arm = Math.round((32 + Math.sin(b.time * 18) * 6) * scale);
        ctx.fillStyle = item.c;
        ctx.fillRect(item.x - arm, item.ey - 2, arm * 2, 5);
        ctx.fillRect(item.x - 2, item.ey - arm, 5, arm * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(item.x - Math.round(arm * 0.5), item.ey - 1, arm, 3);
      }
    }
  } else if (fx === 'ink_broomie_sweep') {
    // Ink!Sans YouTube Intro: Giant Rainbow-Black Paintbrush Sweep across Doodle Sphere!
    const sweepX = Math.round(-80 + p * (vw + 160));
    const cols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
    cols.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.72 * (1 - p * 0.5);
      ctx.fillRect(0, drawY - 48 + idx * 14, sweepX, 12);
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(sweepX - 30, drawY - 56, 36, 98);
  } else if (fx === 'ink_vials_arc' || fx === 'ink_puddles_open') {
    // 6 Glowing Rainbow Emotion Vials arching over Ink!Sans + Left/Right bubbling ink puddles!
    const vialCols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
    vialCols.forEach((c, idx) => {
      const a = Math.PI + ((idx + 0.5) / vialCols.length) * Math.PI;
      const vx = Math.round(bossCx + Math.cos(a) * 108 * scale);
      const vy = Math.round(drawY - 12 * scale + Math.sin(a) * 86 * scale);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx - 7, vy - 11, 14, 22);
      ctx.fillStyle = c;
      ctx.fillRect(vx - 5, vy - 5, 10, 14);
    });
    if (fx === 'ink_puddles_open') {
      for (const dir of [-1, 1]) {
        const px = Math.round(bossCx + dir * 135 * scale);
        const py = drawY + Math.round(74 * scale);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 44, py - 9, 88, 18);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(px - 40, py - 6, 80, 12);
      }
    }
  } else if (fx === 'overwrite_hover' || fx === 'overwrite_press') {
    // Iconic Underverse X-Event Glowing Purple [ OVERWRITE ] Button + Reality-Splitting Crimson X Slash!
    const pressed = fx === 'overwrite_press';
    const bw = Math.min(250, vw - 48);
    const bh = 46;
    const bx = Math.round(bossCx - bw / 2);
    const by = Math.round(drawY - 106 * scale + (pressed ? 4 : Math.sin(b.time * 6) * 4));
    ctx.fillStyle = pressed ? '#581c87' : '#09090b';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = pressed ? '#f0abfc' : '#a855f7';
    ctx.lineWidth = 4;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = pressed ? '#ffffff' : '#e879f9';
    ctx.font = "bold 18px 'DungGeunMo', 'Galmuri11', monospace";
    ctx.textAlign = 'center';
    ctx.fillText('[ OVERWRITE ]', bossCx, by + 30);
    if (pressed) {
      // Reality-cracking giant crimson X slash across the whole screen!
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(bossCx - 170 * p, drawY - 100 * p);
      ctx.lineTo(bossCx + 170 * p, drawY + 100 * p);
      ctx.moveTo(bossCx + 170 * p, drawY - 100 * p);
      ctx.lineTo(bossCx - 170 * p, drawY + 100 * p);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  } else if (fx === 'error_strings_drop' || fx === 'error_popups_storm') {
    // Underverse Error!Sans Blue Puppet Strings dropping + ERROR Crash Windows!
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      const sx = bossCx + i * Math.round(52 * scale);
      ctx.beginPath();
      ctx.moveTo(sx, 44);
      ctx.lineTo(sx + Math.sin(b.time * 5 + i) * 14, 44 + Math.round(vh * 0.52 * p));
      ctx.stroke();
    }
    if (fx === 'error_popups_storm') {
      const boxes = [
        [bossCx - 190, drawY - 82, 'ERROR // 0xDEAD'],
        [bossCx + 76, drawY - 66, 'DELETE_AU.exe'],
        [bossCx - 175, drawY + 26, 'FATAL_CORRUPT'],
      ];
      for (const [ex, ey, title] of boxes) {
        ctx.fillStyle = '#090914';
        ctx.fillRect(ex, ey, 118, 34);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(ex, ey, 118, 34);
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(title, ex + 6, ey + 21);
      }
    }
  } else if (fx === 'killer_target_lock') {
    // Killer!Sans Shrinking Crimson Target Reticle (◎) snapping onto center!
    const rad = Math.max(46, Math.round((124 - p * 68) * scale));
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(bossCx, drawY, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bossCx - rad - 18, drawY); ctx.lineTo(bossCx + rad + 18, drawY);
    ctx.moveTo(bossCx, drawY - rad - 18); ctx.lineTo(bossCx, drawY + rad + 18);
    ctx.stroke();
  } else if (fx === 'dust_phantom_paps') {
    // Dust!Sans Ghostly Translucent Phantom Papyrus hovering beside him in the dust!
    ctx.globalAlpha = 0.36;
    drawAuBossSprite(ctx, 'disbelief', bossCx + Math.round(112 * scale), drawY - 12, scale * 0.85, b.time, 0, false, 0, null);
  } else if (fx === 'horror_axe_slam' || fx === 'crimson_slash_x' || fx === 'twin_sword_x') {
    const col = fx === 'twin_sword_x' ? '#a855f7' : '#dc2626';
    ctx.strokeStyle = col;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(bossCx - 150 * p, drawY - 95 * p);
    ctx.lineTo(bossCx + 150 * p, drawY + 95 * p);
    if (fx !== 'horror_axe_slam') {
      ctx.moveTo(bossCx + 150 * p, drawY - 95 * p);
      ctx.lineTo(bossCx - 150 * p, drawY + 95 * p);
    }
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.stroke();
  } else if (fx === 'e404_halo' || fx === 'e404_god_ray') {
    // Alphatale Error!404 Electric-Blue 404 Ring + Vertical GOD RAY Pillar!
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(bossCx, drawY, Math.round(98 * scale), 0, Math.PI * 2);
    ctx.stroke();
    if (fx === 'e404_god_ray') {
      const rw = Math.round(74 * scale * p);
      ctx.fillStyle = 'rgba(37, 99, 235, 0.38)';
      ctx.fillRect(bossCx - rw, 44, rw * 2, vh - 88);
      ctx.fillStyle = '#93c5fd';
      ctx.fillRect(bossCx - Math.round(rw * 0.35), 44, Math.round(rw * 0.7), vh - 88);
    }
  } else if (fx === 'reaper_scythe_arc') {
    // Reapertale Sweeping Crescent Cyan Scythe Arc!
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(bossCx, drawY + 20, Math.round(120 * scale), -Math.PI * 0.9, -Math.PI * 0.9 + p * Math.PI * 1.15);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else if (fx === 'epic_bruh_fx') {
    // Epictale Giant Royal-Purple Shockwave + Iconic "BRUH!!" Banner!
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(bossCx, drawY, Math.round((40 + p * 96) * scale), 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = "900 28px 'DungGeunMo', 'Galmuri11', monospace";
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e879f9';
    ctx.fillText('BRUH!!', bossCx, drawY - Math.round(92 * scale));
  } else if (fx === 'nightmare_tentacles_fx') {
    // Nightmare!Sans Writhing Dark-Cyan Tentacles Curling from All 4 Corners!
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 10;
    for (const [sx, sy] of [[0, 44], [vw, 44], [0, vh - 44], [vw, vh - 44]]) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(bossCx + Math.sin(b.time * 6) * 40, drawY, sx + (bossCx - sx) * 0.65 * p, sy + (drawY - sy) * 0.65 * p);
      ctx.stroke();
    }
  } else if (fx === 'yolo_flash' || fx === 'star_burst' || fx === 'dream_bow_glow') {
    const col = fx === 'yolo_flash' ? '#ec4899' : fx === 'dream_bow_glow' ? '#facc15' : '#22d3ee';
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + b.time * 2;
      ctx.beginPath();
      ctx.moveTo(bossCx + Math.cos(a) * 32, drawY + Math.sin(a) * 32);
      ctx.lineTo(bossCx + Math.cos(a) * (92 * p + 32), drawY + Math.sin(a) * (92 * p + 32));
      ctx.stroke();
    }
  } else if (fx === 'hacker_code_rain') {
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.strokeRect(bossCx - Math.round(92 * scale), drawY - Math.round(92 * scale), Math.round(184 * scale), Math.round(184 * scale));
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#4ade80';
    ctx.textAlign = 'center';
    ctx.fillText('[ROOT_OVERRIDE // TIME_PAUSE]', bossCx, drawY - Math.round(100 * scale));
  } else if (fx === 'agem_dual_spark' || fx === 'agem_lightning_cross') {
    for (const [dir, col] of [[-1, '#facc15'], [1, '#38bdf8']]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = fx === 'agem_lightning_cross' ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(bossCx + dir * 165 * p, drawY - 105 * p);
      ctx.lineTo(bossCx + dir * 52, drawY - 18);
      ctx.lineTo(bossCx - dir * 140 * p, drawY + 95 * p);
      ctx.stroke();
    }
    if (fx === 'agem_lightning_cross') {
      drawPixelBlaster(ctx, bossCx - Math.round(132 * scale), drawY - 12, 0.2, beatT > 0.3, '#facc15');
      drawPixelBlaster(ctx, bossCx + Math.round(132 * scale), drawY - 12, Math.PI - 0.2, beatT > 0.3, '#38bdf8');
    }
  } else if (fx === 'satsujinki_merge' || fx === 'satsujinki_four_slash') {
    const rad = Math.max(48, Math.round((136 - p * 74) * scale));
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(bossCx, drawY, rad, 0, Math.PI * 2);
    ctx.stroke();
    if (fx === 'satsujinki_four_slash') {
      const slashes = [
        [bossCx - 175 * p, drawY - 105 * p, bossCx + 175 * p, drawY + 105 * p, '#dc2626'],
        [bossCx + 175 * p, drawY - 105 * p, bossCx - 175 * p, drawY + 105 * p, '#ef4444'],
        [bossCx - 185 * p, drawY, bossCx + 185 * p, drawY, '#a855f7'],
        [bossCx, drawY - 125 * p, bossCx, drawY + 125 * p, '#38bdf8'],
      ];
      for (const [x1, y1, x2, y2, col] of slashes) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  } else if (fx === 'transcend_halo_bloom' || fx === 'transcend_genesis_beam') {
    ctx.save();
    ctx.translate(bossCx, drawY - Math.round(10 * scale));
    ctx.rotate(b.time * 1.4);
    const r = Math.round((64 + p * 68) * scale);
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    if (fx === 'transcend_genesis_beam') {
      const rw = Math.round(68 * scale * p);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
      ctx.fillRect(bossCx - rw, 44, rw * 2, vh - 88);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(bossCx - Math.round(rw * 0.28), 44, Math.round(rw * 0.56), vh - 88);
    }
  }
  ctx.restore();
}

/**
 * 원작 언더테일 & AU 샌즈 보스별 정통 전투 배경 렌더러 (전투 화면 + 로비 21종 카드 공용!)
 * - 상단 보스 무대에 각 AU의 상징 배경(심판의 복도 스테인드글라스·언더테일 정통 초록 타일 그리드·안티보이드 푸른 실·두들 스피어·스노우딘 눈/먼지 숲·X-테일·매트릭스·블랙 애플·별빛 하늘)을 선명히 렌더링!
 * - 하단 탄막 박스 영역은 자연스럽게 순흑(#000000)으로 어두워져 흑백 스프라이트와 탄막 시인성을 100% 유지!
 */
export function drawAuBattleBackdrop(ctx, bossId, vw, vh, t = 0, phase = 0, isCard = false) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, vw, vh);

  const stageH = isCard ? vh : Math.round(vh * 0.56);
  const framePadX = isCard ? 4 : Math.max(18, Math.round(vw * 0.06));
  const frameTop = isCard ? 4 : 42;
  const frameW = Math.max(80, vw - framePadX * 2);
  const frameH = Math.max(60, stageH - frameTop);

  // Subtle classic Undertale geometric tiled grid helper (authentic 2px retro lines!)
  const drawUtGrid = (strokeColor, alpha = 0.28, cols = isCard ? 6 : 10, rows = isCard ? 3 : 5) => {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = isCard ? 1 : 2;
    ctx.strokeRect(framePadX, frameTop, frameW, frameH);
    const cellW = frameW / cols;
    const cellH = frameH / rows;
    for (let c = 1; c < cols; c++) {
      const gx = Math.round(framePadX + c * cellW);
      ctx.beginPath();
      ctx.moveTo(gx, frameTop);
      ctx.lineTo(gx, frameTop + frameH);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      const gy = Math.round(frameTop + r * cellH);
      ctx.beginPath();
      ctx.moveTo(framePadX, gy);
      ctx.lineTo(framePadX + frameW, gy);
      ctx.stroke();
    }
    ctx.restore();
  };

  if (bossId === 'disbelief' && phase >= 1 && !isCard) {
    // Disbelief Papyrus Phase 2+ GRAND THEATER / BATTLE STAGE (무대 전환!!):
    // Deep crimson theater backdrop, overhead lighting rig + 3 blazing golden-orange spotlights, draped velvet red curtains, wooden stage floor & glowing footlights!
    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, phase >= 2 ? '#1a0612' : '#210704');
    bg.addColorStop(0.65, '#0d0303');
    bg.addColorStop(1, '#050202');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);

    // Overhead Stage Light Truss Bar
    ctx.fillStyle = '#18181b';
    ctx.fillRect(framePadX, frameTop, frameW, 12);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.strokeRect(framePadX, frameTop, frameW, 12);

    // 3 Sweeping Blazing Stage Spotlights focused on Papyrus center-stage!
    const centerX = framePadX + frameW / 2;
    const swayL = Math.sin(t * 1.4) * 32;
    const swayR = Math.cos(t * 1.3) * 32;
    const spots = [
      { sx: framePadX + frameW * 0.24, tx: centerX - 36 + swayL, col: 'rgba(251, 146, 60, 0.22)' },
      { sx: centerX, tx: centerX, col: 'rgba(254, 240, 138, 0.28)' },
      { sx: framePadX + frameW * 0.76, tx: centerX + 36 + swayR, col: 'rgba(239, 68, 68, 0.20)' },
    ];
    for (const sp of spots) {
      ctx.fillStyle = sp.col;
      ctx.beginPath();
      ctx.moveTo(sp.sx - 10, frameTop + 10);
      ctx.lineTo(sp.sx + 10, frameTop + 10);
      ctx.lineTo(sp.tx + 92, frameTop + frameH);
      ctx.lineTo(sp.tx - 92, frameTop + frameH);
      ctx.closePath();
      ctx.fill();
      // Spotlight lamp head on truss
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(sp.sx - 6), frameTop + 8, 12, 6);
    }

    // Perspective Wooden / Checkered Theater Stage Floor + Front Apron Edge
    const stageFloorY = Math.round(frameTop + frameH * 0.68);
    const floorH = frameTop + frameH - stageFloorY;
    const floorGrad = ctx.createLinearGradient(0, stageFloorY, 0, frameTop + frameH);
    floorGrad.addColorStop(0, '#3b1808');
    floorGrad.addColorStop(0.55, '#240d04');
    floorGrad.addColorStop(1, '#090302');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(framePadX, stageFloorY, frameW, floorH);

    // Perspective plank lines radiating across the stage floor
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.26)';
    ctx.lineWidth = 1.5;
    for (let p = -5; p <= 5; p++) {
      ctx.beginPath();
      ctx.moveTo(centerX + p * (frameW * 0.08), stageFloorY);
      ctx.lineTo(centerX + p * (frameW * 0.14), frameTop + frameH);
      ctx.stroke();
    }
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(framePadX, stageFloorY);
    ctx.lineTo(framePadX + frameW, stageFloorY);
    ctx.stroke();

    // Glowing Golden Theater Footlights along stage front edge!
    const bulbCount = 9;
    for (let b0 = 0; b0 < bulbCount; b0++) {
      const bx = framePadX + ((b0 + 0.5) / bulbCount) * frameW;
      const by = stageFloorY + 6;
      const glow = 0.55 + Math.sin(t * 5 + b0 * 0.9) * 0.35;
      ctx.fillStyle = `rgba(254, 240, 138, ${glow})`;
      ctx.fillRect(Math.round(bx - 5), by - 2, 10, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(bx - 2), by - 1, 4, 3);
    }

    // Grand Draped Crimson Velvet Stage Curtains on Left & Right Sides + Gold Tiebacks!
    const curtW = Math.round(frameW * 0.15);
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? framePadX : framePadX + frameW - curtW;
      const cGrad = ctx.createLinearGradient(x0, 0, x0 + curtW, 0);
      if (side < 0) {
        cGrad.addColorStop(0, '#450a0a');
        cGrad.addColorStop(0.55, '#991b1b');
        cGrad.addColorStop(1, '#7f1d1d');
      } else {
        cGrad.addColorStop(0, '#7f1d1d');
        cGrad.addColorStop(0.45, '#991b1b');
        cGrad.addColorStop(1, '#450a0a');
      }
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      if (side < 0) {
        ctx.moveTo(framePadX, frameTop);
        ctx.lineTo(framePadX + curtW, frameTop);
        ctx.quadraticCurveTo(framePadX + curtW * 0.58, frameTop + frameH * 0.48, framePadX + curtW * 0.92, frameTop + frameH);
        ctx.lineTo(framePadX, frameTop + frameH);
      } else {
        ctx.moveTo(framePadX + frameW, frameTop);
        ctx.lineTo(framePadX + frameW - curtW, frameTop);
        ctx.quadraticCurveTo(framePadX + frameW - curtW * 0.58, frameTop + frameH * 0.48, framePadX + frameW - curtW * 0.92, frameTop + frameH);
        ctx.lineTo(framePadX + frameW, frameTop + frameH);
      }
      ctx.closePath();
      ctx.fill();
      // Vertical curtain pleats
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f++) {
        const fx = x0 + (f / 4) * curtW;
        ctx.beginPath();
        ctx.moveTo(fx, frameTop);
        ctx.lineTo(fx + (side < 0 ? -4 : 4), frameTop + frameH);
        ctx.stroke();
      }
      // Gold velvet tieback sash
      ctx.fillStyle = '#facc15';
      const tieY = Math.round(frameTop + frameH * 0.52);
      ctx.fillRect(side < 0 ? framePadX : framePadX + frameW - Math.round(curtW * 0.72), tieY, Math.round(curtW * 0.72), 5);
    }

    // Upper Crimson Proscenium Valance Arch
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(framePadX, frameTop + 12, frameW, 14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(framePadX, frameTop + 25, frameW, 3);

    // Rising Golden-Orange Stage Embers & Spotlight Motes
    for (let e = 0; e < 18; e++) {
      const ex = framePadX + ((e * 67 + Math.floor(Math.sin(t * 2 + e) * 18)) % Math.max(12, frameW));
      const ey = frameTop + frameH - (((Math.floor(t * 32) + e * 29) % Math.max(12, frameH)));
      ctx.fillStyle = e % 2 === 0 ? '#fb923c' : '#fde047';
      ctx.globalAlpha = 0.45 + (e % 3) * 0.16;
      ctx.fillRect(ex, ey, 3, 3);
    }
    ctx.globalAlpha = 1;
  } else if (bossId === 'bad_time_trio') {
    // Bad Time Trio Unique Sunset Judgement Hall with 3-Color Spotlight Beams (Orange US Papyrus / Cyan Sans / Crimson SS Chara)!
    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, '#3b1c06');
    bg.addColorStop(0.6, '#1c0c04');
    bg.addColorStop(1, '#080302');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    const beams = [
      { cx: framePadX + frameW * 0.22, col: 'rgba(251, 146, 60, 0.22)' },
      { cx: framePadX + frameW * 0.50, col: 'rgba(56, 189, 248, 0.22)' },
      { cx: framePadX + frameW * 0.78, col: 'rgba(239, 68, 68, 0.22)' },
    ];
    for (const bm of beams) {
      ctx.fillStyle = bm.col;
      ctx.beginPath();
      ctx.moveTo(bm.cx - (isCard ? 10 : 28), frameTop);
      ctx.lineTo(bm.cx + (isCard ? 10 : 28), frameTop);
      ctx.lineTo(bm.cx + (isCard ? 24 : 74), frameTop + frameH);
      ctx.lineTo(bm.cx - (isCard ? 24 : 74), frameTop + frameH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#000000';
    const pw = isCard ? 12 : 34;
    ctx.fillRect(framePadX + Math.round(frameW * 0.03), frameTop, pw, frameH);
    ctx.fillRect(framePadX + frameW - Math.round(frameW * 0.03) - pw, frameTop, pw, frameH);
    drawUtGrid('#f59e0b', 0.20);
  } else if (bossId === 'geno') {
    // Aftertale Geno!Sans Unique Stark Monochrome [SAVE SCREEN] with Flickering Golden Save Star!
    ctx.fillStyle = '#060609';
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    drawUtGrid('#ffffff', 0.20);
    const sx = framePadX + frameW / 2;
    const sy = frameTop + frameH * 0.34;
    const pulse = 1 + Math.sin(t * 6) * 0.16;
    const sz = Math.round((isCard ? 9 : 18) * pulse);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(Math.round(sx - sz), Math.round(sy - 2), sz * 2, 4);
    ctx.fillRect(Math.round(sx - 2), Math.round(sy - sz), 4, sz * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(sx - 3), Math.round(sy - 3), 6, 6);
    ctx.font = `bold ${isCard ? 8 : 11}px monospace`;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.textAlign = 'left';
    ctx.fillText('SAVE_SCREEN // FILE_0', framePadX + 10, frameTop + 18);
  } else if (bossId === 'king_multiverse') {
    // King Multiverse!Sans Unique Obsidian & Gold Sovereign Throne Hall with Hanging Golden Chains!
    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, '#291e04');
    bg.addColorStop(1, '#090702');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.lineWidth = isCard ? 1.5 : 2.5;
    ctx.beginPath();
    ctx.arc(framePadX + frameW / 2, frameTop + frameH * 0.44, Math.min(frameW, frameH) * 0.38, 0, Math.PI * 2);
    ctx.stroke();
    const chCnt = isCard ? 4 : 8;
    for (let c = 0; c < chCnt; c++) {
      const cx0 = framePadX + ((c + 0.5) / chCnt) * frameW;
      ctx.beginPath();
      ctx.moveTo(cx0, frameTop);
      ctx.lineTo(cx0 + Math.sin(t * 2 + c) * 6, frameTop + frameH * (0.45 + (c % 2) * 0.22));
      ctx.stroke();
    }
    drawUtGrid('#eab308', 0.22);
  } else if (bossId === 'seraphim') {
    // Seraphim!Sans Unique Celestial 7-Soul Stained-Glass Cathedral & Drifting White Feathers!
    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, '#07142b');
    bg.addColorStop(1, '#03050c');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    const cols = ['#22d3ee', '#fb923c', '#3b82f6', '#a855f7', '#22c55e', '#facc15', '#ef4444'];
    const cx0 = framePadX + frameW / 2;
    const cy0 = frameTop + frameH * 0.42;
    const rad0 = Math.min(frameW, frameH) * 0.40;
    for (let s = 0; s < 7; s++) {
      const a = t * 0.45 + (s * Math.PI * 2) / 7;
      ctx.strokeStyle = cols[s];
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = isCard ? 1.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx0, cy0);
      ctx.lineTo(cx0 + Math.cos(a) * rad0, cy0 + Math.sin(a) * rad0);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ffffff';
    for (let f = 0; f < (isCard ? 6 : 14); f++) {
      const fx = framePadX + ((f * 73 + Math.floor(Math.sin(t + f) * 18)) % Math.max(12, frameW));
      const fy = frameTop + ((f * 41 + Math.floor(t * 18)) % Math.max(12, frameH));
      ctx.fillRect(fx, fy, 4, 2);
    }
    ctx.globalAlpha = 1;
    drawUtGrid('#38bdf8', 0.18);
  } else if (['last_breath', 'disbelief', 'killer', 'fell', 'epic', 'sudden_changes', 'hardmode', 'asgore'].includes(bossId)) {
    // Iconic Undertale Judgement Hall (Last Corridor) Arched Stained-Glass Windows + Pillars + Checkered Floor!
    const isCrimson = bossId === 'fell' || bossId === 'killer';
    const isPurple = bossId === 'epic';
    const wallTop = isCrimson ? '#2a0707' : isPurple ? '#1e0836' : phase >= 2 ? '#291503' : '#3a2504';
    const wallBot = isCrimson ? '#140303' : isPurple ? '#0c0318' : '#1a1002';
    const winCol = isCrimson ? '#fca5a5' : isPurple ? '#e9d5ff' : '#fef08a';
    const rayCol = isCrimson
      ? 'rgba(239, 68, 68, 0.16)'
      : isPurple
      ? 'rgba(168, 85, 247, 0.16)'
      : 'rgba(250, 204, 21, 0.20)';
    const gridCol = isCrimson ? '#dc2626' : isPurple ? '#9333ea' : '#eab308';

    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, wallTop);
    bg.addColorStop(1, wallBot);
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);

    // Tall Arched Cathedral Windows + Diagonal Sunlight Shafts
    const winCount = isCard ? 3 : 4;
    for (let i = 0; i < winCount; i++) {
      const wx = framePadX + ((i + 0.5) / winCount) * frameW;
      const ww = Math.min(isCard ? 26 : 58, frameW * 0.12);
      const wh = frameH * 0.62;
      const wy = frameTop + (isCard ? 8 : 16);
      ctx.fillStyle = winCol;
      ctx.globalAlpha = isCard ? 0.55 : 0.42;
      ctx.fillRect(Math.round(wx - ww / 2), Math.round(wy + ww / 2), Math.round(ww), Math.round(wh - ww / 2));
      ctx.beginPath();
      ctx.arc(wx, wy + ww / 2, ww / 2, Math.PI, 0);
      ctx.fill();
      // Diagonal light ray
      ctx.globalAlpha = 1;
      ctx.fillStyle = rayCol;
      ctx.beginPath();
      ctx.moveTo(wx - ww / 2, wy + wh);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.lineTo(wx + ww * 0.85, frameTop + frameH);
      ctx.lineTo(wx - ww * 0.35, frameTop + frameH);
      ctx.closePath();
      ctx.fill();
    }
    // Checkered corridor floor strip
    const floorY = Math.round(frameTop + frameH * 0.74);
    const tileW = isCard ? 16 : 36;
    ctx.fillStyle = gridCol;
    ctx.globalAlpha = 0.22;
    for (let c = 0; c < Math.ceil(frameW / tileW); c++) {
      if (c % 2 === 0) ctx.fillRect(framePadX + c * tileW, floorY, tileW, frameTop + frameH - floorY);
    }
    ctx.globalAlpha = 1;
    // Pitch-black foreground gothic pillar silhouettes flanking left & right
    ctx.fillStyle = '#000000';
    const pw = isCard ? 14 : 38;
    ctx.fillRect(framePadX + Math.round(frameW * 0.04), frameTop, pw, frameH);
    ctx.fillRect(framePadX + frameW - Math.round(frameW * 0.04) - pw, frameTop, pw, frameH);
    drawUtGrid(gridCol, 0.22);
  } else if (bossId === 'swap' || bossId === 'fresh' || bossId === 'green_sans' || bossId === 'mettaton_ex' || bossId === 'undyne_undying') {
    // Classic Undertale Retro Green Grid (Swap / Green Sans) / Hot-Pink Disco Stage (Fresh / Mettaton EX) / Waterfall Cyan Grid (Undyne)!
    const isPink = bossId === 'fresh' || bossId === 'mettaton_ex';
    const isCyan = bossId === 'undyne_undying';
    ctx.fillStyle = isPink ? '#18051e' : isCyan ? '#031524' : '#021208';
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    drawUtGrid(isPink ? '#ec4899' : isCyan ? '#22d3ee' : '#22c55e', isCard ? 0.55 : 0.48, isCard ? 6 : 12, isCard ? 3 : 6);
    if (isPink) {
      const scanY = frameTop + ((Math.floor(t * 28)) % Math.max(10, frameH));
      ctx.fillStyle = 'rgba(236, 72, 153, 0.22)';
      ctx.fillRect(framePadX, scanY, frameW, isCard ? 4 : 8);
    } else {
      ctx.fillStyle = isCyan ? '#22d3ee' : '#4ade80';
      for (let i = 0; i < (isCard ? 8 : 16); i++) {
        const sx = framePadX + ((i * 73) % Math.max(20, frameW - 8)) + 4;
        const sy = frameTop + ((i * 41) % Math.max(20, frameH - 8)) + 4;
        ctx.globalAlpha = 0.3 + Math.sin(t * 4 + i) * 0.25;
        ctx.fillRect(sx, sy, 3, 3);
      }
      ctx.globalAlpha = 1;
    }
  } else if (bossId === 'ink' || bossId === 'asriel' || bossId === 'jevil') {
    // Ink!Sans Doodle Sphere: floating monochrome-bordered AU parchment canvases + soft rainbow aura!
    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, '#171526');
    bg.addColorStop(1, '#07070f');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    const cols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
    const cnt = isCard ? 5 : 9;
    for (let i = 0; i < cnt; i++) {
      const px = framePadX + ((i + 0.5) / cnt) * frameW;
      const py = frameTop + frameH * (0.24 + (i % 3) * 0.22) + Math.sin(t * 1.8 + i) * (isCard ? 4 : 8);
      const pw = isCard ? 16 : 32;
      const ph = isCard ? 20 : 40;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(Math.round(px - pw / 2), Math.round(py - ph / 2), pw, ph);
      ctx.strokeStyle = cols[i % cols.length];
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = isCard ? 1 : 2;
      ctx.strokeRect(Math.round(px - pw / 2), Math.round(py - ph / 2), pw, ph);
    }
    ctx.globalAlpha = 1;
    drawUtGrid('#e2e8f0', 0.16);
  } else if (bossId === 'error' || bossId === 'fatal_error' || bossId === 'error404' || bossId === 'spamton_neo') {
    // Anti-Void / Mainframe: hanging swaying electric-blue puppet strings + faint ERROR/404 glitch grid!
    const isFatal = bossId === 'fatal_error';
    const is404 = bossId === 'error404';
    ctx.fillStyle = isFatal ? '#140307' : is404 ? '#040b1f' : '#050814';
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    drawUtGrid(isFatal ? '#dc2626' : '#2563eb', 0.26);
    // Hanging puppet strings from ceiling
    ctx.strokeStyle = isFatal ? '#ef4444' : '#3b82f6';
    ctx.lineWidth = isCard ? 1 : 2;
    ctx.globalAlpha = 0.52;
    const strCount = isCard ? 6 : 12;
    for (let i = 0; i < strCount; i++) {
      const sx = framePadX + ((i + 0.5) / strCount) * frameW;
      const len = frameH * (0.45 + (i % 3) * 0.2);
      ctx.beginPath();
      ctx.moveTo(sx, frameTop);
      ctx.lineTo(sx + Math.sin(t * 2.5 + i) * (isCard ? 4 : 9), frameTop + len);
      ctx.stroke();
    }
    if (is404) {
      ctx.strokeStyle = '#60a5fa';
      ctx.globalAlpha = 0.26;
      ctx.beginPath();
      ctx.arc(framePadX + frameW / 2, frameTop + frameH * 0.5, Math.min(frameW, frameH) * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.28;
    ctx.font = `bold ${isCard ? 9 : 13}px monospace`;
    ctx.fillStyle = isFatal ? '#ef4444' : '#60a5fa';
    ctx.textAlign = 'left';
    ctx.fillText(isFatal ? 'SEG_FAULT' : is404 ? '404_MAINFRAME' : 'ERROR', framePadX + 10, frameTop + 20);
    ctx.textAlign = 'right';
    ctx.fillText(isFatal ? '0xDEAD' : is404 ? 'GOD_RAY' : 'ANTI-VOID', framePadX + frameW - 10, frameTop + 20);
    ctx.globalAlpha = 1;
  } else if (['dust', 'dusttrust', 'dustdust', 'dustbelief', 'horror'].includes(bossId)) {
    // Snowdin Dark Pine Forest / Dustbelief Fiery Ash Hall / Dusttrust Burning Ruin + Falling Dust!
    const isCrim = bossId === 'dustdust' || bossId === 'horror';
    const isPurple = bossId === 'dusttrust';
    const isOrangeAsh = bossId === 'dustbelief';
    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, isOrangeAsh ? '#2e1103' : isCrim ? '#220508' : isPurple ? '#1e0826' : '#0d111a');
    bg.addColorStop(1, '#040408');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    // Moon / Eclipse behind boss
    ctx.fillStyle = isOrangeAsh
      ? 'rgba(249, 115, 22, 0.24)'
      : isCrim
      ? 'rgba(220, 38, 38, 0.26)'
      : isPurple
      ? 'rgba(251, 146, 60, 0.20)'
      : 'rgba(226, 232, 240, 0.16)';
    ctx.beginPath();
    ctx.arc(framePadX + frameW * 0.5, frameTop + frameH * 0.36, Math.min(frameW, frameH) * 0.28, 0, Math.PI * 2);
    ctx.fill();
    // Dark jagged Snowdin pine tree silhouettes at bottom of upper stage
    ctx.fillStyle = '#09090d';
    const treeCount = isCard ? 7 : 13;
    const baseY = frameTop + frameH;
    for (let i = 0; i < treeCount; i++) {
      const tx = framePadX + ((i + 0.5) / treeCount) * frameW;
      const th = frameH * (0.24 + (i % 3) * 0.1);
      const tw = isCard ? 16 : 34;
      ctx.beginPath();
      ctx.moveTo(tx, baseY - th);
      ctx.lineTo(tx + tw, baseY);
      ctx.lineTo(tx - tw, baseY);
      ctx.closePath();
      ctx.fill();
    }
    // Gently drifting dust / ash particles
    ctx.fillStyle = isCrim ? '#fca5a5' : '#d4d4d8';
    for (let i = 0; i < (isCard ? 10 : 24); i++) {
      const dx = framePadX + ((i * 59 + Math.floor(t * 22)) % Math.max(10, frameW));
      const dy = frameTop + ((i * 37 + Math.floor(t * 28)) % Math.max(10, frameH));
      ctx.globalAlpha = 0.28 + (i % 3) * 0.14;
      ctx.fillRect(dx, dy, 3, 3);
    }
    ctx.globalAlpha = 1;
    drawUtGrid(isCrim ? '#991b1b' : isPurple ? '#7e22ce' : '#64748b', 0.22);
  } else if (bossId === 'cross') {
    // X-Tale Monochrome Shattered Reality + Subtle Purple [OVERWRITE] Grid!
    ctx.fillStyle = '#0c0814';
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    drawUtGrid('#a855f7', 0.26);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.34)';
    ctx.lineWidth = isCard ? 2 : 3;
    ctx.beginPath();
    ctx.moveTo(framePadX, frameTop);
    ctx.lineTo(framePadX + frameW, frameTop + frameH);
    ctx.moveTo(framePadX + frameW, frameTop);
    ctx.lineTo(framePadX, frameTop + frameH);
    ctx.stroke();
  } else if (bossId === 'hacker') {
    // Matrix Emerald Terminal Grid + Falling 0/1 Binary Columns!
    ctx.fillStyle = '#021208';
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    drawUtGrid('#22c55e', 0.30);
    ctx.font = `bold ${isCard ? 9 : 11}px monospace`;
    ctx.fillStyle = '#4ade80';
    ctx.globalAlpha = 0.34;
    const cols = isCard ? 7 : 14;
    for (let c = 0; c < cols; c++) {
      const cx0 = framePadX + Math.round(((c + 0.5) / cols) * frameW);
      const cy0 = frameTop + ((Math.floor(t * 45) + c * 31) % Math.max(20, frameH - 12)) + 10;
      ctx.fillText(c % 2 === 0 ? '01' : '10', cx0, cy0);
    }
    ctx.globalAlpha = 1;
  } else if (bossId === 'nightmare' || bossId === 'reaper') {
    // Dark Eclipse Moon + Shadowy Cyan Soul Wisps / Gothic Arches!
    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, '#04121c');
    bg.addColorStop(1, '#020409');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    ctx.strokeStyle = bossId === 'reaper' ? 'rgba(125, 211, 252, 0.34)' : 'rgba(6, 182, 212, 0.32)';
    ctx.lineWidth = isCard ? 2 : 3;
    ctx.beginPath();
    ctx.arc(framePadX + frameW / 2, frameTop + frameH * 0.4, Math.min(frameW, frameH) * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    // Rising pale-cyan soul wisps
    for (let i = 0; i < (isCard ? 6 : 12); i++) {
      const wx = framePadX + ((i * 91) % Math.max(12, frameW - 12)) + 6;
      const wy = frameTop + frameH - (((Math.floor(t * 26) + i * 33) % Math.max(12, frameH)));
      ctx.fillStyle = '#38bdf8';
      ctx.globalAlpha = 0.4;
      ctx.fillRect(wx, wy, 4, 4);
    }
    ctx.globalAlpha = 1;
    drawUtGrid('#0891b2', 0.22);
  } else if (bossId === 'agem' || bossId === 'delta_sans') {
    // AGEM!Sans: Split Golden Justice (Left) × Electric-Cyan Patience (Right) High-Voltage Grid!
    const bg = ctx.createLinearGradient(framePadX, frameTop, framePadX + frameW, frameTop);
    bg.addColorStop(0, '#261803');
    bg.addColorStop(0.5, '#070912');
    bg.addColorStop(1, '#031c2e');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
    ctx.lineWidth = isCard ? 1.5 : 2;
    ctx.beginPath();
    ctx.moveTo(framePadX + frameW * 0.22, frameTop);
    ctx.lineTo(framePadX + frameW * 0.18 + Math.sin(t * 14) * 5, frameTop + frameH * 0.5);
    ctx.lineTo(framePadX + frameW * 0.26, frameTop + frameH);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.beginPath();
    ctx.moveTo(framePadX + frameW * 0.78, frameTop);
    ctx.lineTo(framePadX + frameW * 0.82 - Math.sin(t * 14) * 5, frameTop + frameH * 0.5);
    ctx.lineTo(framePadX + frameW * 0.74, frameTop + frameH);
    ctx.stroke();
    drawUtGrid('#facc15', 0.20);
  } else if (bossId === 'satsujinki' || bossId === 'insanity' || bossId === 'roaring_knight') {
    // Satsujinki!Sans (Murder Time Trio Phase 3): Crimson Blood-Eclipse + Violet Hate Spikes!
    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, '#2c050a');
    bg.addColorStop(1, '#070206');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.30)';
    ctx.beginPath();
    ctx.arc(framePadX + frameW * 0.5, frameTop + frameH * 0.42, Math.min(frameW, frameH) * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.42)';
    ctx.lineWidth = isCard ? 1.5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(framePadX, frameTop); ctx.lineTo(framePadX + frameW, frameTop + frameH);
    ctx.moveTo(framePadX + frameW, frameTop); ctx.lineTo(framePadX, frameTop + frameH);
    ctx.stroke();
    drawUtGrid('#dc2626', 0.24);
  } else if (bossId === 'transcend' || bossId === 'alpha' || bossId === 'omni') {
    // Transcend!Sans (Void Time Trio Phase 4): Cosmic Void-Genesis Rotating Sacred Geometry!
    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, '#091b33');
    bg.addColorStop(1, '#04060e');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    ctx.save();
    ctx.translate(framePadX + frameW / 2, frameTop + frameH * 0.48);
    ctx.rotate(t * 0.4);
    const r = Math.min(frameW, frameH) * 0.38;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
    ctx.lineWidth = isCard ? 1.5 : 2;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    drawUtGrid('#bae6fd', 0.20);
  } else {
    // Dream!Sans: Radiant Golden-Indigo Starlight Sky + Twinkling 4-Point Stars!
    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, '#1d1504');
    bg.addColorStop(1, '#07060d');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    ctx.fillStyle = '#fde047';
    for (let i = 0; i < (isCard ? 8 : 16); i++) {
      const sx = framePadX + ((i * 79) % Math.max(16, frameW - 12)) + 6;
      const sy = frameTop + ((i * 47) % Math.max(16, frameH - 12)) + 6;
      const sz = Math.max(2, Math.round(3 + Math.sin(t * 5 + i) * 2));
      ctx.globalAlpha = 0.45;
      ctx.fillRect(sx - sz, sy, sz * 2 + 1, 2);
      ctx.fillRect(sx, sy - sz, 2, sz * 2 + 1);
    }
    ctx.globalAlpha = 1;
    drawUtGrid('#eab308', 0.26);
  }

  // Smooth fade into pure #000000 at bottom of boss arena so Battle Box & bullets keep 100% crisp Undertale contrast!
  if (!isCard) {
    const fade = ctx.createLinearGradient(0, frameTop + frameH * 0.65, 0, stageH + 16);
    fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 1)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, frameTop + frameH * 0.65, vw, stageH - (frameTop + frameH * 0.65) + 20);
  }
  ctx.restore();
}

export function renderAuBattle(ctx, b, vw, vh) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const rotDeg = b.state === 'enemyTurn' ? (b.screenAngle || (b.screenFlip ? 180 : 0)) : 0;
  if (Math.abs(rotDeg) > 0.2) {
    // Smooth 0° / 90° / 180° / 270° Screen Manipulation (Last Breath Phase 2/3!)
    ctx.translate(vw / 2, vh / 2);
    ctx.rotate((rotDeg * Math.PI) / 180);
    ctx.translate(-vw / 2, -vh / 2);
  }
  if (b.screenShake > 0.2) {
    ctx.translate(Math.round((Math.random() - 0.5) * b.screenShake), Math.round((Math.random() - 0.5) * b.screenShake));
  }

  // Render Each Boss's Own Distinct Unique Stage Background (fades cleanly to pure #000000 around Battle Box for 100% bullet contrast!)
  drawAuBattleBackdrop(ctx, b.boss.id, vw, vh, b.time, b.phase, false);

  // Authentic Undertale Blackout Cut-In Blink! (Instant pitch-black snap!)
  if (b.blackoutTimer > 0) {
    ctx.restore();
    return;
  }

  // ===== BESPOKE 12-BOSS ENTRANCE CUTSCENE (VIDEO-MATCHED STAGE + CHOREOGRAPHY + MONOLOGUE!) =====
  if (b.introCinematic) {
    const ic = b.introCinematic;
    const t = ic.t;
    const activeBeat = (ic.beats && ic.beats[ic.beatIdx]) || {};
    if (activeBeat.darken) {
      // Dramatic pitch-black Undertale eye-blackout beat!
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, vw, vh);
    } else {
      renderCutsceneBackdrop(ctx, ic.stage, vw, vh, t, b.boss.accent);
    }

    // Cinematic Letterbox Top & Bottom Bars
    const barH = 44;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, vw, barH);
    ctx.fillRect(0, vh - barH, vw, barH);
    ctx.fillStyle = b.boss.accent;
    ctx.fillRect(0, barH, vw, 2);
    ctx.fillRect(0, vh - barH - 2, vw, 2);

    // Boss Stage Banner Title (cleanly centered below top-right controls so zero overlap on any viewport!)
    ctx.font = `bold ${vw < 500 ? 12 : 14}px 'Galmuri11', 'DungGeunMo', monospace`;
    ctx.textAlign = 'center';
    const tagTxt = `[ ${ic.tag} ]`;
    const tagW = Math.ceil(ctx.measureText(tagTxt).width) + 22;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(Math.round(vw / 2 - tagW / 2), barH + 10, tagW, 24);
    ctx.fillStyle = b.boss.accent;
    ctx.fillText(tagTxt, vw / 2, barH + 27);

    // Stage-Matched Dramatic Boss Entrance Motion!
    const bossCx = Math.round(vw / 2);
    const bossCy = Math.round(vh * 0.36);
    const scale = vw < 500 ? 0.88 : 1.18;
    const enterP = Math.min(1, Math.max(0, (t - 0.25) / 0.72));
    const ease = 1 - Math.pow(1 - enterP, 3);
    let drawY = bossCy;
    let drawOffX = 0;
    let drawAlpha = ease;

    if (ic.stage === 'neon_vhs') {
      drawOffX = Math.round((1 - ease) * -220);
    } else if (ic.stage === 'doodle_sphere' || ic.stage === 'starlight_snow') {
      drawY = bossCy + Math.round((1 - ease) * 95);
    } else if (ic.stage === 'golden_heaven') {
      drawY = bossCy - Math.round((1 - ease) * 95);
    } else if (ic.stage === 'antivoid_crash' || ic.stage === 'fatal_rift') {
      drawAlpha = t < 0.62 ? 0 : (Math.sin(t * 60) > -0.6 ? 1 : 0.35);
      drawOffX = t < 1.2 ? Math.round((Math.random() - 0.5) * 16) : 0;
    } else if (ic.stage === 'black_apple') {
      drawAlpha = t < 0.88 ? 0 : Math.min(1, (t - 0.88) / 0.45);
    }

    if (b.boss.id === 'bad_time_trio') {
      // ===== BESPOKE "UNDERTALE - Bad Time Trio - animation" 4-BEAT PLAYFUL & SMOKING CHOREOGRAPHED ENTRANCE! =====
      const spacing = Math.round((vw < 500 ? 78 : 114) * scale);
      const bIdx = ic.beatIdx || 0;
      const bEl = Math.max(0, t - (activeBeat.at || 0));
      if (bIdx < 2) {
        // Beat 0: Playful Classic Sans alone -> Beat 1: Dimensional flash + Playful Smoking Underswap Papyrus slides in left!
        ctx.save();
        if (bIdx === 0 && t < 0.65) ctx.filter = 'brightness(0)';
        drawAuBossSprite(ctx, 'btt_sans', bossCx, drawY, scale * 0.96, b.time, 0, false, 0, null);
        ctx.restore();
        if (bIdx >= 1) {
          const slideP = Math.min(1, bEl / 0.45);
          const papOff = Math.round((1 - (1 - Math.pow(1 - slideP, 3))) * -175);
          if (bEl < 0.16) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.fillRect(0, 0, vw, vh);
          }
          drawAuBossSprite(ctx, 'us_papyrus', bossCx - spacing + papOff, drawY - 12, scale * 1.18, b.time, 0, false, 0, null);
        }
      } else {
        // Beat 2: Crimson knife flash + Storyshift Chara steps in right -> Beat 3: All 3 playful judges + 3 Gaster Blasters!
        if (bIdx === 2 && bEl < 0.45) {
          const sp = Math.min(1, bEl / 0.22);
          ctx.save();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(vw * 0.15, vh * 0.12);
          ctx.lineTo(vw * 0.15 + vw * 0.7 * sp, vh * 0.12 + vh * 0.48 * sp);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.restore();
        }
        drawAuBossSprite(ctx, 'bad_time_trio', bossCx, drawY, scale * (bIdx >= 3 ? 1.06 : 1.0), b.time, 0, false, 0, {
          trioFocus: bIdx === 2 ? 'chara' : 'all',
        });
      }
      if (bIdx >= 3) {
        drawPixelBlaster(ctx, bossCx - spacing - 42, drawY - 56, 0.35, bEl > 0.45, '#fb923c', Math.min(1, bEl * 2.2));
        drawPixelBlaster(ctx, bossCx, drawY - 96, Math.PI / 2, bEl > 0.45, '#38bdf8', Math.min(1, bEl * 2.2));
        drawPixelBlaster(ctx, bossCx + spacing + 42, drawY - 56, Math.PI - 0.35, bEl > 0.45, '#ef4444', Math.min(1, bEl * 2.2));
        // Shattering UI buttons mid-opening so ZERO prep time flows straight into Turn 1!
        const shP = Math.min(1, bEl / 0.9);
        const btnCols = ['#fb923c', '#38bdf8', '#facc15', '#ef4444'];
        for (let k = 0; k < 16; k++) {
          const ang = (k / 16) * Math.PI * 2;
          const dist = shP * 110;
          ctx.fillStyle = btnCols[k % 4];
          ctx.globalAlpha = Math.max(0, 1 - shP);
          ctx.fillRect(Math.round(bossCx + Math.cos(ang) * dist), Math.round(vh * 0.54 + Math.sin(ang) * dist * 0.5), 7, 7);
        }
        ctx.globalAlpha = 1;
      }
    } else if (drawAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = drawAlpha;
      // In Beat 1 of Golden Judgement Hall, render the boss as an AUTHENTIC UNDERTALE PITCH-BLACK SILHOUETTE against the golden sunlight!
      if (ic.stage === 'judgement_hall' && ic.beatIdx === 0 && !activeBeat.darken && activeBeat.fx !== 'trio_spot_center') {
        ctx.filter = 'brightness(0)';
      }
      // Subtle dramatic camera push-in on Beat 2/3!
      const beatScale = scale * (ic.beatIdx >= 2 ? 1.07 : ic.beatIdx === 1 ? 1.03 : 1.0);
      drawAuBossSprite(ctx, b.boss.id, bossCx, drawY, beatScale, b.time, 0, false, drawOffX, null);
      ctx.filter = 'none';
      ctx.restore();
    }

    // Play YouTube-Faithful Boss-Specific Cutscene Choreography (Gaster Hands, Disbelief Orange Bone Slam, Trio Spotlights, Broomie Sweep, Overwrite Button, etc.!)
    const beatElapsed = Math.max(0, t - (activeBeat.at || 0));
    renderYouTubeCutsceneFx(ctx, activeBeat.fx, b, vw, vh, bossCx, drawY, scale, beatElapsed);

    // Crisp Undertale Cinema Monologue Box (auto-wrapped, zero clipping!)
    const boxW = Math.min(540, vw - 28);
    const boxX = Math.round((vw - boxW) / 2);
    const boxY = Math.round(vh * 0.58);
    const boxH = Math.min(138, vh - boxY - barH - 14);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    const fontSz = vw < 500 ? 12 : 15;
    ctx.font = `bold ${fontSz}px 'Galmuri11', 'DungGeunMo', monospace`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    const fullLines = wrapPixelLines(ctx, ic.lines, boxW - 36);
    let rem = Math.floor(ic.shownChars);
    for (let idx = 0; idx < fullLines.length; idx++) {
      if (rem <= 0) break;
      const ln = fullLines[idx];
      const shown = ln.slice(0, rem);
      rem -= ln.length + 1;
      ctx.fillText(shown, boxX + 18, boxY + 28 + idx * (fontSz + 9));
    }

    // Skip Hint in Bottom Letterbox Bar
    ctx.font = "bold 12px 'Galmuri11', 'DungGeunMo', monospace";
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.fillText('▶ Enter / 화면 클릭으로 바로 전투 시작 (스킵)', vw / 2, vh - 16);

    if (b.flashTimer > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, b.flashTimer * 4)})`;
      ctx.fillRect(0, 0, vw, vh);
    }
    ctx.restore();
    return;
  }

  // ===== ENEMY SHATTERS / DELETES ALL UI BUTTONS CUTSCENE =====
  if (b.buttonBreakCinematic) {
    const bb = b.buttonBreakCinematic;
    const isAll = bb.mode === 'delete_all';
    const t = bb.t;
    const bossCx = Math.round(vw / 2);
    const bossCy = Math.round(vh * 0.34);
    const lungeY = t < 0.62 ? Math.round((t / 0.62) * 24) : Math.max(0, Math.round(24 * (1 - (t - 0.62) / 0.5)));

    drawAuBossSprite(ctx, b.boss.id, bossCx, bossCy + lungeY, vw < 500 ? 0.88 : 1.15, b.time, b.phase, false, 0, {
      slamDir: 'down',
      slamTimer: t < 0.9 ? 0.35 : 0,
    });

    const btnY = vh - 76;
    if (t >= 0.28 && t <= 0.96) {
      const sp = Math.min(1, (t - 0.28) / 0.34);
      if (isAll) {
        // Massive Full-Width Crimson + Blue Deletion Cross-Slash wiping ALL 4 buttons!
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.moveTo(24, btnY + 22);
        ctx.lineTo(24 + (vw - 48) * sp, btnY + 22);
        ctx.moveTo(bossCx - 160, bossCy + 20);
        ctx.lineTo(bossCx + 220 * sp - 40, btnY + 24);
        ctx.moveTo(bossCx + 160, bossCy + 20);
        ctx.lineTo(bossCx - 220 * sp + 40, btnY + 24);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(bossCx - 90, bossCy + 40);
        ctx.lineTo(bossCx + 140 * sp - 30, btnY + 18);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    }

    const btnW = Math.min(148, Math.round((vw - 64) / 4));
    const gap = 10;
    const totalRowW = btnW * 4 + gap * 3;
    const rowStartX = Math.round((vw - totalRowW) / 2);
    if (!bb.hitPlayed) {
      const jitter = t > 0.36 ? Math.round((Math.random() - 0.5) * (isAll ? 14 : 10)) : 0;
      const targets = isAll
        ? [
            [rowStartX, '⚔️ FIGHT'],
            [rowStartX + (btnW + gap), '💬 ACT'],
            [rowStartX + (btnW + gap) * 2, '🎒 ITEM'],
            [rowStartX + (btnW + gap) * 3, '💛 MERCY'],
          ]
        : [
            [rowStartX + (btnW + gap), '💬 ACT'],
            [rowStartX + (btnW + gap) * 2, '🎒 ITEM'],
          ];
      for (const [bx0, lbl] of targets) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(bx0 + jitter, btnY, btnW, 44);
        ctx.strokeStyle = isAll ? '#ef4444' : '#f97316';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx0 + jitter, btnY, btnW, 44);
        ctx.fillStyle = isAll ? '#fca5a5' : '#f97316';
        ctx.font = "bold 13px 'DungGeunMo', 'Galmuri11', monospace";
        ctx.textAlign = 'center';
        ctx.fillText(lbl, bx0 + btnW / 2 + jitter, btnY + 27);
      }
      if (isAll && t > 0.25) {
        ctx.font = "bold 14px 'DungGeunMo', monospace";
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ef4444';
        ctx.fillText('[ EXECUTING: DELETE_ALL_BUTTONS.exe ]', vw / 2, btnY - 14);
      }
    } else {
      for (const sh of bb.shards) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(Math.round(vw / 2 + sh.x) - 1, Math.round(btnY + 20 + sh.y) - 1, sh.size + 2, sh.size + 2);
        ctx.fillStyle = sh.col;
        ctx.fillRect(Math.round(vw / 2 + sh.x), Math.round(btnY + 20 + sh.y), sh.size, sh.size);
      }
      const pw = Math.min(580, vw - 24);
      const px = Math.round((vw - pw) / 2);
      const py = Math.round(vh * 0.55);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.95)';
      ctx.fillRect(px, py, pw, 98);
      ctx.strokeStyle = isAll ? '#dc2626' : '#ef4444';
      ctx.lineWidth = 4;
      ctx.strokeRect(px, py, pw, 98);
      ctx.textAlign = 'center';
      ctx.font = `bold ${vw < 500 ? 12 : 16}px 'DungGeunMo', 'Galmuri11', monospace`;
      ctx.fillStyle = '#ff3b30';
      ctx.fillText(
        isAll ? '💀 적이 모든 버튼(FIGHT·ACT·ITEM·MERCY)을 삭제했다!!' : '💥 적이 [ACT / ITEM] 상호작용 버튼을 부숴버렸다!!',
        vw / 2,
        py + 36
      );
      ctx.fillStyle = '#fde047';
      ctx.font = `bold ${vw < 500 ? 11 : 14}px 'DungGeunMo', 'Galmuri11', monospace`;
      ctx.fillText(
        isAll ? '🔥 [R] 키로 결의의 공격! · ✨ [E] 키로 회복 아이템 생성!' : '✨ 이제 [E] 키를 눌러 결의의 회복 아이템을 만들어라!!',
        vw / 2,
        py + 72
      );
    }

    if (b.flashTimer > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, b.flashTimer * 4)})`;
      ctx.fillRect(0, 0, vw, vh);
    }
    ctx.restore();
    return;
  }

  // Dramatic Phase Transition Centered Undertale Monologue Cutscene (including Last Breath Iconic 9999999 Slash + Gaster Hand Intervention!)
  if (b.phaseCinematic) {
    const pc = b.phaseCinematic;
    const elapsed = (pc.maxTimer || 3.4) - pc.timer;
    const isLastBreath = b.boss.id === 'last_breath';
    if (isLastBreath) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, vw, vh);
    } else if (b.boss.id === 'disbelief' && b.phase >= 1) {
      // Phase 2+ Stage Transformation Reveal!
      drawAuBattleBackdrop(ctx, 'disbelief', vw, vh, b.time, b.phase, false);
    } else {
      renderCutsceneBackdrop(ctx, pc.stage || 'judgement_hall', vw, vh, elapsed + 1.2, b.boss.accent);
    }
    const bossCx = Math.round(vw / 2);
    const bossCy = Math.round(vh * 0.34);
    const sc = vw < 500 ? 0.85 : 1.18;
    const shakeX = isLastBreath && elapsed < 0.7 ? Math.round((Math.random() - 0.5) * 14) : 0;
    drawAuBossSprite(ctx, b.boss.id, bossCx + shakeX, bossCy, sc, b.time, b.phase, isLastBreath && elapsed < 0.5, 0, null);

    // Iconic Last Breath YouTube Phase 2/3 Cutscene: Massive Diagonal Red Slash -> '9999999' -> Gaster Hand & Wingdings Intervention!
    if (isLastBreath) {
      const isP15 = pc.mode === 'ulb_p15_refused';
      const isP25 = pc.mode === 'ulb_p25_gaster_block';
      ctx.save();
      // 1. Diagonal Slash (Crimson Chest Scar in P1.5 / Cyan Blocked Slash in P2.5!)
      const slashP = Math.min(1, elapsed / 0.35);
      ctx.strokeStyle = isP25 ? '#38bdf8' : '#dc2626';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(bossCx - 58, bossCy - 54);
      ctx.lineTo(bossCx - 58 + 116 * slashP, bossCy - 54 + 108 * slashP);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      if (isP25) {
        // Solid W.D. Gaster Hand blocking the strike at center -> 0 DMG!
        ctx.fillStyle = '#000000';
        ctx.fillRect(bossCx - 26, bossCy - 26, 52, 52);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bossCx - 22, bossCy - 22, 44, 44);
        ctx.fillStyle = '#000000';
        ctx.fillRect(bossCx - 8, bossCy - 8, 16, 16);
      }

      // 2. Iconic 'HP 0.000001' (P1.5) / '0 (BLOCKED!)' (P2.5) / '9999999' Pop-up!
      if (elapsed >= 0.18 && elapsed < 1.85) {
        const hop = Math.sin(Math.min(1, (elapsed - 0.18) / 0.35) * Math.PI) * 28;
        ctx.font = `900 ${isP15 ? 26 : 32}px 'DungGeunMo', 'Galmuri11', monospace`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#000000';
        const tag = isP25 ? '0 (BLOCKED!)' : isP15 ? 'HP 0.000001' : '9999999';
        ctx.strokeText(tag, bossCx, Math.round(bossCy - 72 - hop));
        ctx.fillStyle = isP25 ? '#38bdf8' : isP15 ? '#fde047' : '#ff1e1e';
        ctx.fillText(tag, bossCx, Math.round(bossCy - 72 - hop));
      }
      // 3. W.D. Gaster Hand Intervention & Wingdings (after 0.7s!)
      if (elapsed >= 0.7) {
        renderYouTubeCutsceneFx(ctx, 'gaster_whisper', b, vw, vh, bossCx, bossCy, sc, elapsed - 0.7);
      }
      ctx.restore();
    } else if (b.boss.id === 'cross') {
      renderYouTubeCutsceneFx(ctx, 'overwrite_press', b, vw, vh, bossCx, bossCy, sc, elapsed);
    } else if (b.boss.id === 'disbelief') {
      if (pc.mode === 'disbelief_bone_snap') {
        // Phase 1 -> Phase 2: Crimson Stage Curtains PART OPEN + Iconic Bone Staff SNAPS in Two!
        const openP = Math.min(1, Math.max(0, elapsed / 0.85));
        const easeOpen = 1 - Math.pow(1 - openP, 3);
        const curHalfW = Math.round((vw / 2) * (1 - easeOpen * 0.86));
        if (curHalfW > 4) {
          ctx.save();
          ctx.fillStyle = '#7f1d1d';
          ctx.fillRect(0, 0, curHalfW, vh);
          ctx.fillRect(vw - curHalfW, 0, curHalfW, vh);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(curHalfW - 4, 0, 4, vh);
          ctx.fillRect(vw - curHalfW, 0, 4, vh);
          ctx.restore();
        }
        const snapP = Math.min(1, Math.max(0, (elapsed - 0.4) / 0.5));
        ctx.save();
        for (const dir of [-1, 1]) {
          ctx.save();
          ctx.translate(bossCx + dir * (22 + snapP * 68), bossCy - 12 + snapP * 18);
          ctx.rotate(dir * (0.2 + snapP * 0.7));
          ctx.fillStyle = '#000000';
          ctx.fillRect(-7, -44, 14, 88);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-5, -40, 10, 80);
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(-2, -36, 4, 72);
          ctx.restore();
        }
        if (elapsed >= 0.35 && elapsed < 1.5) {
          ctx.font = "900 30px 'Galmuri11', 'DungGeunMo', monospace";
          ctx.textAlign = 'center';
          ctx.lineWidth = 6;
          ctx.strokeStyle = '#000000';
          ctx.strokeText('SNAP!! · STAGE PHASE 2!!', bossCx, bossCy - 72);
          ctx.fillStyle = '#fb923c';
          ctx.fillText('SNAP!! · STAGE PHASE 2!!', bossCx, bossCy - 72);
        }
        ctx.restore();
      } else {
        renderYouTubeCutsceneFx(ctx, 'disbelief_bone_slam', b, vw, vh, bossCx, bossCy, sc, elapsed);
      }
    } else if (b.boss.id === 'bad_time_trio') {
      if (pc.mode === 'btt_offguard_death') {
        // Bad Time Trio Special Finale: Smug Off-Guard -> Surprise Crimson Double Slash + 9999999!
        if (elapsed >= 1.35) {
          const sp = Math.min(1, (elapsed - 1.35) / 0.35);
          ctx.save();
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(bossCx - 165 * sp, bossCy - 90 * sp);
          ctx.lineTo(bossCx + 165 * sp, bossCy + 90 * sp);
          if (elapsed >= 1.85) {
            const sp2 = Math.min(1, (elapsed - 1.85) / 0.3);
            ctx.moveTo(bossCx + 165 * sp2, bossCy - 90 * sp2);
            ctx.lineTo(bossCx - 165 * sp2, bossCy + 90 * sp2);
          }
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 5;
          ctx.stroke();
          if (elapsed >= 2.0) {
            ctx.font = "900 42px 'Galmuri11', 'DungGeunMo', monospace";
            ctx.textAlign = 'center';
            ctx.lineWidth = 7;
            ctx.strokeStyle = '#000000';
            ctx.strokeText('9999999', bossCx, bossCy - 72);
            ctx.fillStyle = '#ff1e1e';
            ctx.fillText('9999999', bossCx, bossCy - 72);
          }
          ctx.restore();
        }
      } else {
        renderYouTubeCutsceneFx(ctx, 'trio_triple_flash', b, vw, vh, bossCx, bossCy, sc, elapsed);
      }
    } else if (b.boss.id === 'error404') {
      renderYouTubeCutsceneFx(ctx, 'e404_god_ray', b, vw, vh, bossCx, bossCy, sc, elapsed);
    } else if (b.boss.id === 'reaper') {
      renderYouTubeCutsceneFx(ctx, 'reaper_scythe_arc', b, vw, vh, bossCx, bossCy, sc, elapsed);
    }
    const cineFont = vw < 500 ? 12 : 16;
    ctx.font = `bold ${cineFont}px 'Galmuri11', 'DungGeunMo', monospace`;
    ctx.textAlign = 'center';
    const lines = wrapPixelLines(ctx, pc.text || '', vw - 44);
    const lineGap = vw < 500 ? 22 : 27;
    const panelH = lines.length * lineGap + 30;
    const panelY = Math.round(vh * 0.56);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.86)';
    ctx.fillRect(16, panelY - 14, vw - 32, panelH);
    ctx.strokeStyle = b.boss.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(16, panelY - 14, vw - 32, panelH);
    lines.forEach((ln, idx) => {
      ctx.fillStyle = ln.startsWith('[') ? b.boss.accent : '#ffffff';
      ctx.fillText(ln, vw / 2, panelY + 12 + idx * lineGap);
    });
    ctx.font = "bold 11px 'Galmuri11', monospace";
    ctx.fillStyle = '#facc15';
    ctx.fillText('▶ Enter / 클릭으로 스킵', vw / 2, panelY + panelH + 14);
    if (b.flashTimer > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, b.flashTimer * 4)})`;
      ctx.fillRect(0, 0, vw, vh);
    }
    ctx.restore();
    return;
  }

  // Boss Sprite (High-Detail Image + Video-Matched Multi-Part Motion!)
  const bossCx = Math.round(vw / 2);
  const bossCy = Math.max(176, Math.round(b.box.y * 0.56));
  const bossScale = vw < 500 ? 0.78 : 1.0;
  const animState = {
    slamDir: b.slamDir,
    slamTimer: b.slamTimer,
    attackPulse: b.attackPulse,
    staffSwing: b.staffSwing,
    phantomActive: b.phantomActive,
    trioFocus: b.trioFocus,
    turnCount: b.turnCount,
    dodgeT: b.dodgeMotion ? b.dodgeMotion.t : 0,
    dodgesLeft: b.dodgesLeft,
  };

  // Authentic Undertale Monochrome Afterimage Trails during Sans Smooth Sidestep Dodge!
  if (b.dodgeMotion && b.dodgeMotion.afterimages.length > 0) {
    for (const af of b.dodgeMotion.afterimages) {
      ctx.save();
      ctx.globalAlpha = af.alpha;
      drawAuBossSprite(ctx, b.boss.id, bossCx, bossCy, bossScale, b.time, b.phase, false, af.offset, null);
      ctx.restore();
    }
  }

  // ===== BOSSHIM BH! INK!SANS LIVE MULTI-AU INK PORTAL SUMMONS (Hard Mode, Dustdust, Last Breath, Error404, Killer, Nightmare!) =====
  if (b.bhSummons?.length && b.state === 'enemyTurn') {
    const spreadX = Math.round((vw < 540 ? 96 : 152) * bossScale);
    const puddleY = bossCy + Math.round(74 * bossScale);
    for (const bs of b.bhSummons) {
      const sx = bossCx + (bs.side || 1) * spreadX;
      const enterP = Math.min(1, bs.t / 0.28);
      const exitP = bs.t > (bs.dur || 2.0) - 0.32 ? Math.max(0, ((bs.dur || 2.0) - bs.t) / 0.32) : 1;
      const alpha = enterP * exitP;
      if (alpha <= 0.02) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      // Bubbling black & theme-colored ink portal puddle at base
      const pR = Math.round(36 * bossScale * enterP);
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.ellipse(sx, puddleY, pR, Math.round(pR * 0.34), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = bs.accent || '#eab308';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Rising AU Sans sprite straight out of the ink puddle!
      const riseY = Math.round((1 - (1 - Math.pow(1 - enterP, 3))) * 52);
      drawAuBossSprite(ctx, bs.id, sx, bossCy + riseY, bossScale * 0.84, b.time, bs.phase || 0, false, 0, null);
      // Crisp AU nameplate above summoned boss
      if (bs.name) {
        ctx.font = "bold 10px 'Galmuri11', monospace";
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(bs.name, sx + 1, bossCy - Math.round(76 * bossScale) + riseY + 1);
        ctx.fillStyle = bs.accent || '#facc15';
        ctx.fillText(bs.name, sx, bossCy - Math.round(76 * bossScale) + riseY);
      }
      ctx.restore();
    }
  }

  drawAuBossSprite(ctx, b.boss.id, bossCx, bossCy, bossScale, b.time, b.phase, b.hurtFlash > 0, b.bossDodgeOffset, animState);

  // Authentic Raised Pixel Guard Weapon during Weapon-Parry Block (Disbelief Bone / Ink Broomie / Dusttrust Twin Swords / Last Breath Cracked Bone!)
  if (
    b.dodgeMotion &&
    b.dodgeMotion.mode !== 'sidestep' &&
    b.dodgeMotion.mode !== 'glitch_warp' &&
    b.dodgeMotion.mode !== 'shadow_vanish'
  ) {
    const dm = b.dodgeMotion;
    const gx = Math.round(bossCx + b.bossDodgeOffset + 4);
    const gy = Math.round(bossCy + 4);
    const raiseP = Math.min(1, dm.t / 0.10);
    const lowerP = dm.t > 0.85 ? Math.max(0, 1 - (dm.t - 0.85) / 0.35) : 1;
    const guardAlpha = raiseP * lowerP;
    if (guardAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = guardAlpha;
      ctx.imageSmoothingEnabled = false;
      ctx.translate(gx, gy);
      if (dm.mode === 'guard_bone' || dm.mode === 'guard_bone_crack') {
        // Giant Diagonal White Pixel Guard Bone (with orange glow for Disbelief, or iconic crack for Last Breath!)
        ctx.rotate(-0.78);
        const len = Math.round(118 * bossScale);
        ctx.fillStyle = '#000000';
        ctx.fillRect(-len / 2 - 3, -9, len + 6, 18);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-len / 2, -6, len, 12);
        // Bone joint knobs at both ends
        ctx.fillRect(-len / 2 - 4, -12, 12, 24);
        ctx.fillRect(len / 2 - 8, -12, 12, 24);
        if (dm.mode === 'guard_bone') {
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(-len / 2 + 4, -3, len - 8, 6);
        } else if (dm.t >= 0.11) {
          // Iconic Last Breath diagonal fracture crack right where the knife struck!
          ctx.fillStyle = '#000000';
          ctx.fillRect(-2, -6, 3, 4);
          ctx.fillRect(1, -2, 3, 4);
          ctx.fillRect(-1, 2, 3, 4);
        }
      } else if (dm.mode === 'guard_broomie') {
        // Ink!Sans Giant Pixel Broomie Paintbrush raised diagonally to parry!
        ctx.rotate(-0.74);
        const len = Math.round(124 * bossScale);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-len / 2 - 2, -8, len + 4, 16);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-len / 2, -6, len - 28, 12);
        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(len / 2 - 28, -8, 12, 16);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(len / 2 - 16, -11, 22, 22);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(len / 2 - 2, -9, 8, 18);
      } else if (dm.mode === 'guard_firewall') {
        // Hacker!Sans Holographic Emerald Green Firewall Shield!
        const sw = Math.round(76 * bossScale);
        const sh = Math.round(92 * bossScale);
        ctx.fillStyle = 'rgba(34, 197, 94, 0.28)';
        ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 4;
        ctx.strokeRect(-sw / 2, -sh / 2, sw, sh);
        ctx.fillStyle = '#22c55e';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('FIREWALL', 0, -10);
        ctx.fillStyle = '#a855f7';
        ctx.fillText('0101 [OK]', 0, 10);
      } else if (dm.mode === 'guard_swords') {
        // Dusttrust Crossed Twin Purple Pixel Swords ('X' Parry!)
        for (const ang of [-0.72, 0.72]) {
          ctx.save();
          ctx.rotate(ang);
          const len = Math.round(108 * bossScale);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-len / 2, -5, len, 10);
          ctx.fillStyle = '#a855f7';
          ctx.fillRect(-len / 2 + 2, -3, len - 4, 6);
          ctx.fillStyle = '#e9d5ff';
          ctx.fillRect(-len / 2 + 6, -1, len - 12, 2);
          ctx.restore();
        }
      }
      ctx.restore();
    }
  }

  // ===== AUTHENTIC INK!SANS BROOMIE TWIN-SLAM -> LEFT & RIGHT INK PUDDLES -> MULTI-AU SANS SUMMON ARMY! =====
  if (b.inkSummon && b.state === 'enemyTurn') {
    const sm = b.inkSummon;
    const t = sm.t;
    const pair = sm.pair || [{ id: 'classic', accent: '#38bdf8', callout: '헤헤, 와줬어.' }, { id: 'swap', accent: '#22d3ee', callout: '므웨헤헤!' }];
    const spreadX = Math.round((vw < 540 ? 96 : 148) * bossScale);
    const puddleY = bossCy + Math.round(76 * bossScale);
    const fadeOut = b.turnTimer < 0.48 ? Math.max(0, b.turnTimer / 0.48) : 1;
    const spots = [
      { sx: bossCx - spreadX, ally: pair[0], side: -1 },
      { sx: bossCx + spreadX, ally: pair[1], side: 1 },
    ];

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (const spSpot of spots) {
      const { sx: summonX, ally } = spSpot;
      // 1. Expanding Pixel Ink Puddle (Left & Right!)
      if (t >= 0.20) {
        const openP = Math.min(1, (t - 0.20) / 0.22);
        const easeOpen = 1 - Math.pow(1 - openP, 3);
        const pw = Math.round(56 * bossScale * easeOpen * fadeOut);
        const ph = Math.round(13 * bossScale * easeOpen * fadeOut);
        if (pw > 3) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(summonX - pw - 3, puddleY - Math.round(ph * 0.5) - 2, (pw + 3) * 2, ph + 4);
          ctx.fillRect(summonX - Math.round(pw * 0.78), puddleY - Math.round(ph * 0.82) - 2, Math.round(pw * 1.56), Math.round(ph * 1.64) + 4);
          ctx.fillStyle = '#09090b';
          ctx.fillRect(summonX - pw, puddleY - Math.round(ph * 0.5), pw * 2, ph);
          ctx.fillRect(summonX - Math.round(pw * 0.75), puddleY - Math.round(ph * 0.78), Math.round(pw * 1.5), Math.round(ph * 1.56));
          const ripPhase = (b.time * 2.2 + (spSpot.side > 0 ? 0.5 : 0)) % 1;
          const rw = Math.round(pw * (0.35 + ripPhase * 0.62));
          const rh = Math.max(2, Math.round(ph * (0.35 + ripPhase * 0.62)));
          ctx.strokeStyle = ripPhase < 0.5 ? ally.accent : '#ffffff';
          ctx.lineWidth = 2;
          ctx.globalAlpha = (1 - ripPhase) * 0.85 * fadeOut;
          ctx.strokeRect(summonX - rw, puddleY - Math.round(rh * 0.5), rw * 2, rh);
          ctx.globalAlpha = 1;
        }

        if (t >= 0.36 && t <= 1.35) {
          for (let i = 0; i < 5; i++) {
            const bCycle = (t * 2.6 + i * 0.37) % 1;
            const bxOff = Math.round(Math.sin(i * 2.1) * 30 * bossScale);
            const byOff = -Math.round(bCycle * 24 * bossScale);
            const bSize = bCycle > 0.75 ? 4 : 6;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(summonX + bxOff - 1, puddleY + byOff - 1, bSize + 2, bSize + 2);
            ctx.fillStyle = i % 2 === 0 ? '#09090b' : ally.accent;
            ctx.fillRect(summonX + bxOff, puddleY + byOff, bSize, bSize);
          }
        }
      }

      // 2. Summoned AU Sans Smoothly Rising Out of Each Ink Puddle!
      if (t >= 0.86 && fadeOut > 0.02) {
        const rawRise = Math.min(1, (t - 0.86) / 0.48);
        const easeRise = 1 - Math.pow(1 - rawRise, 3);
        const riseFactor = easeRise * fadeOut;
        const sansY = bossCy + Math.round((1 - riseFactor) * 124 * bossScale);

        ctx.save();
        ctx.beginPath();
        ctx.rect(summonX - 104, 0, 208, puddleY + 2);
        ctx.clip();
        drawAuBossSprite(ctx, ally.id, summonX, sansY, bossScale * 0.90, b.time, 0, false, 0, null);

        if (t <= 1.65) {
          const dripAlpha = Math.max(0, 1 - Math.max(0, t - 1.2) / 0.45);
          ctx.globalAlpha = dripAlpha;
          for (let d = 0; d < 6; d++) {
            const dx = summonX + Math.round((d - 2.5) * 14 * bossScale);
            const dy = sansY - Math.round(28 * bossScale) + Math.round(((t * 140 + d * 29) % 86) * bossScale);
            if (dy < puddleY) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(dx - 1, dy - 1, 5, 7);
              ctx.fillStyle = '#09090b';
              ctx.fillRect(dx, dy, 3, 5);
            }
          }
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        const lipW = Math.round(52 * bossScale * fadeOut);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(summonX - lipW, puddleY + 1, lipW * 2, 5);
        ctx.fillStyle = ally.accent;
        ctx.fillRect(summonX - Math.round(lipW * 0.8), puddleY + 1, Math.round(lipW * 1.6), 2);
      }

      // 5. Accent Eye Glint Starburst on Each Summoned AU Sans!
      if (t >= 1.36 && t <= 1.92) {
        const gp = 1 - (t - 1.36) / 0.56;
        const eyeX = summonX + Math.round(8 * bossScale);
        const eyeY = bossCy - Math.round(28 * bossScale);
        const arm = Math.round((24 + Math.sin(gp * Math.PI) * 16) * bossScale * gp);
        ctx.fillStyle = ally.accent;
        ctx.fillRect(eyeX - arm, eyeY - 2, arm * 2, 5);
        ctx.fillRect(eyeX - 2, eyeY - arm, 5, arm * 2);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(eyeX - Math.round(arm * 0.55), eyeY - 1, Math.round(arm * 1.1), 3);
        ctx.fillRect(eyeX - 1, eyeY - Math.round(arm * 0.55), 3, Math.round(arm * 1.1));
      }

      // 6. Summoned AU Sans Brief Callout Pill (auto-sized!)
      if (vw >= 580 && t >= 1.36 && t < 2.55 && ally.callout) {
        ctx.font = "bold 10px 'Galmuri11', 'DungGeunMo', monospace";
        const cw = Math.ceil(ctx.measureText(ally.callout).width) + 16;
        const cxBox = Math.max(8, Math.min(vw - cw - 8, summonX - Math.round(cw / 2)));
        const cyBox = Math.max(96, bossCy - Math.round(108 * bossScale));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cxBox, cyBox, cw, 24);
        ctx.strokeStyle = ally.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(cxBox, cyBox, cw, 24);
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.fillText(ally.callout, cxBox + cw / 2, cyBox + 16);
      }
    }

    // 3. Giant Pixel Paintbrush "Broomie" Wide Sweep Slam Arc (0.00s - 0.54s)
    if (t < 0.54) {
      let ang;
      let alpha = 1;
      if (t < 0.24) {
        const p = t / 0.24;
        ang = -2.35 + (p * p) * 2.90;
      } else if (t < 0.36) {
        const bounce = Math.sin(((t - 0.24) / 0.12) * Math.PI) * 0.10;
        ang = 0.55 - bounce;
      } else {
        const p = (t - 0.36) / 0.18;
        ang = 0.55 - p * 1.15;
        alpha = Math.max(0, 1 - p);
      }
      const pivotX = bossCx;
      const pivotY = bossCy + Math.round(8 * bossScale);
      const brushLen = Math.round(156 * bossScale);

      ctx.save();
      ctx.globalAlpha = alpha;
      if (t >= 0.06 && t <= 0.30) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, brushLen * 0.88, -2.2, Math.min(0.58, ang));
        ctx.stroke();
        ctx.strokeStyle = pair[0].accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.translate(pivotX, pivotY);
      ctx.rotate(ang);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-16, -7, brushLen - 16, 14);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-14, -5, brushLen - 20, 10);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-12, -3, brushLen - 24, 4);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(brushLen - 34, -9, 14, 18);
      ctx.fillStyle = '#52525b';
      ctx.fillRect(brushLen - 32, -7, 10, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(brushLen - 20, -14, 28, 28);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(brushLen - 18, -11, 24, 22);
      ctx.fillStyle = pair[0].accent;
      ctx.fillRect(brushLen - 4, -10, 10, 20);
      ctx.fillStyle = pair[1].accent;
      ctx.fillRect(brushLen + 2, -6, 6, 12);
      ctx.restore();
    }

    // 4. Flying Pixel Ink Splatter Droplets (from BOTH Left & Right puddles!)
    for (const sp of sm.splats) {
      const originX = bossCx + (sp.side || 1) * spreadX;
      const sx = Math.round(originX + sp.x);
      const sy = Math.round(puddleY + sp.y);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 1, sy - 1, sp.size + 2, sp.size + 2);
      ctx.fillStyle = sp.col;
      ctx.fillRect(sx, sy, sp.size, sp.size);
    }

    ctx.restore();
  }

  // Boss HP & Phase Bar cleanly below top-right controls (authentic B&W + accent border!)
  const barW = Math.min(440, vw - 32);
  const barX = Math.round((vw - barW) / 2);
  const barY = 50;
  ctx.fillStyle = '#000000';
  ctx.fillRect(barX - 4, barY, barW + 8, 42);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(barX - 4, barY, barW + 8, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = "bold 12px 'Galmuri11', 'DungGeunMo', monospace";
  ctx.textAlign = 'left';
  const elSec = Math.max(0, Math.floor(b.time || 0));
  const mm = String(Math.floor(elSec / 60)).padStart(2, '0');
  const ss = String(elSec % 60).padStart(2, '0');
  ctx.fillText(`${b.boss.name} [P${b.phase + 1}/${b.totalPhases}] ⏱ ${mm}:${ss}/${b.videoRefLabel || '05:00'}`, barX + 6, barY + 15);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffff00';
  ctx.fillText(b.dodgesLeft > 0 ? `회피 ${b.dodgesLeft}회 남음` : `HP ${b.bossHp}/${b.bossMaxHp}`, barX + barW - 6, barY + 15);
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(barX + 6, barY + 23, barW - 12, 11);
  ctx.fillStyle = b.dodgesLeft > 0 ? '#ffffff' : '#22c55e';
  const fillRatio = b.dodgesLeft > 0 ? b.dodgesLeft / Math.max(1, b.dodgesMax) : b.bossHp / Math.max(1, b.bossMaxHp);
  ctx.fillRect(barX + 6, barY + 23, Math.round((barW - 12) * Math.max(0, Math.min(1, fillRatio))), 11);

  // Authentic Undertale 6-Frame Curved Pixel Knife Slash + Guard Clash Starburst + Blocky Pixel MISS/Damage Bounce!
  if (b.slashFx) {
    const elapsed = (b.slashFx.maxT || 1.24) - b.slashFx.t;
    const isGuard = b.slashFx.dodged && b.slashFx.guardType && b.slashFx.guardType !== 'sidestep';
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Iconic Curved Pixel Undertale Red Knife Arc (stops at center guard clash on parry!)
    const slashEnd = isGuard ? 0.24 : 0.30;
    if (elapsed < slashEnd) {
      const sp = Math.min(1, elapsed / (isGuard ? 0.12 : 0.24));
      const maxU = isGuard ? 0.56 : 1.0;
      const uCur = sp * maxU;
      const segs = 12;
      const p0x = bossCx - 54;
      const p0y = bossCy - 66;
      const cpx = bossCx + 24;
      const cpy = bossCy - 8;
      const p1x = bossCx + 52;
      const p1y = bossCy + 64;
      for (let i = 0; i <= segs; i++) {
        const u = (i / segs) * uCur;
        const inv = 1 - u;
        const px = Math.round(inv * inv * p0x + 2 * inv * u * cpx + u * u * p1x);
        const py = Math.round(inv * inv * p0y + 2 * inv * u * cpy + u * u * p1y);
        const thick = Math.max(4, Math.round(Math.sin((i / segs) * Math.PI) * 14));
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(px - Math.round(thick / 2), py - Math.round(thick / 2), thick, thick);
        const core = Math.max(2, Math.round(thick * 0.45));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - Math.round(core / 2), py - Math.round(core / 2), core, core);
      }
    }

    // 2. Guard Clash White-Yellow Pixel Starburst + Flying Sparks!
    if (isGuard && elapsed >= 0.10) {
      const clashX = Math.round(bossCx + b.bossDodgeOffset * 0.45);
      const clashY = Math.round(bossCy + 2);
      if (elapsed < 0.32) {
        const cp = 1 - (elapsed - 0.10) / 0.22;
        const arm = Math.round(34 * cp + 8);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(clashX - arm, clashY - 3, arm * 2, 6);
        ctx.fillRect(clashX - 3, clashY - arm, 6, arm * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(clashX - Math.round(arm * 0.65), clashY - 2, Math.round(arm * 1.3), 4);
        ctx.fillRect(clashX - 2, clashY - Math.round(arm * 0.65), 4, Math.round(arm * 1.3));
      }
      for (const sp of b.slashFx.sparks || []) {
        const sx = Math.round(clashX + sp.x);
        const sy = Math.round(clashY + sp.y);
        ctx.fillStyle = '#000000';
        ctx.fillRect(sx - 1, sy - 1, sp.size + 2, sp.size + 2);
        ctx.fillStyle = sp.col;
        ctx.fillRect(sx, sy, sp.size, sp.size);
      }
    }

    // 3. Authentic Undertale Blocky Black-Outlined Pixel 'MISS' / Damage Pop-up (Exact 2-Hop Bounce over Center!)
    const popStart = isGuard ? 0.11 : 0.14;
    if (elapsed >= popStart) {
      const pt = elapsed - popStart;
      let hopY = 0;
      if (pt < 0.28) {
        hopY = Math.sin((pt / 0.28) * Math.PI) * 32;
      } else if (pt < 0.44) {
        hopY = Math.sin(((pt - 0.28) / 0.16) * Math.PI) * 10;
      }
      const popAlpha = b.slashFx.t < 0.16 ? Math.max(0, b.slashFx.t / 0.16) : 1;
      ctx.globalAlpha = popAlpha;
      ctx.textAlign = 'center';

      const baseY = Math.round(bossCy - 52 - hopY);
      const dmgLabel = b.slashFx.dodged ? (b.slashFx.popLabel || 'MISS') : `${b.slashFx.dmg}`;
      const subTag = b.slashFx.dodged ? (b.slashFx.subTag || (isGuard ? 'GUARD!' : '')) : '';

      if (subTag) {
        ctx.font = "bold 12px 'Galmuri11', 'DungGeunMo', monospace";
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#000000';
        ctx.strokeText(subTag, bossCx, baseY - 28);
        ctx.fillStyle = b.slashFx.popColor || '#fef08a';
        ctx.fillText(subTag, bossCx, baseY - 28);
      }

      // Authentic Undertale thick black-bordered pixel MISS / BLOCKED / IMMUNE / ERR / OVERWRITE / VANISH / Damage!
      ctx.font = `900 ${dmgLabel.length >= 6 ? 24 : 32}px 'Galmuri11', 'DungGeunMo', monospace`;
      ctx.lineWidth = 6;
      ctx.lineJoin = 'miter';
      ctx.strokeStyle = '#000000';
      ctx.strokeText(dmgLabel, bossCx, baseY);
      ctx.fillStyle = b.slashFx.dodged ? (b.slashFx.popColor || '#d4d4d8') : '#ff1e1e';
      ctx.fillText(dmgLabel, bossCx, baseY);
      if (b.slashFx.dodged && dmgLabel === 'MISS') {
        ctx.fillStyle = '#ffffff';
        ctx.fillText(dmgLabel, bossCx, baseY - 1);
      }
    }
    ctx.restore();
  }

  // Authentic Crisp Undertale Pixel Speech Bubble (works in Menu/Message AND LIVE DURING ENEMY TURN mid-attack!)
  const activeSpeech =
    b.state === 'enemyTurn'
      ? (b.liveSpeechTimer > 0 ? b.liveSpeech : '')
      : (b.state === 'menu' || b.state === 'message')
      ? b.speech
      : '';
  const activeTypedLen =
    b.state === 'enemyTurn' ? Math.floor(b.liveSpeechShown || 0) : Math.floor(b.speechShown || 0);
  if (activeSpeech && String(activeSpeech).trim().length > 0) {
    ctx.save();
    const fontSize = vw < 620 ? 10 : 11;
    const lineH = vw < 620 ? 14 : 16;
    ctx.font = `bold ${fontSize}px 'Galmuri11', 'DungGeunMo', monospace`;
    ctx.textAlign = 'left';

    const fullText = String(activeSpeech);
    const typedLen = activeTypedLen;
    const offsetRight = b.boss.id === 'bad_time_trio' ? 148 : 92;
    const rightAvail = vw - (bossCx + offsetRight) - 12;

    // Place bubble to the right of boss if >= 148px fits; otherwise neatly centered right above the battle box!
    const useRight = rightAvail >= 148;
    const maxBubbleW = useRight ? Math.min(256, rightAvail) : Math.min(360, vw - 24);
    const padX = 10;
    const padY = 9;
    const fullLines = wrapPixelLines(ctx, fullText, maxBubbleW - padX * 2);
    const longestW = fullLines.reduce((m, ln) => Math.max(m, ctx.measureText(ln).width), 80);
    const sbW = Math.min(maxBubbleW, Math.max(124, Math.ceil(longestW) + padX * 2 + 2));
    const sbH = Math.max(42, fullLines.length * lineH + padY * 2);

    const sbX = useRight
      ? Math.min(vw - sbW - 10, bossCx + offsetRight)
      : Math.round((vw - sbW) / 2);
    const maxSbY = Math.max(96, b.box.y - sbH - 10);
    const sbY = useRight
      ? Math.max(96, Math.min(maxSbY, bossCy - Math.round(sbH * 0.65)))
      : maxSbY;

    // Crisp Undertale pure white speech box + 2px dark outer contrast border
    ctx.fillStyle = '#000000';
    ctx.fillRect(sbX - 2, sbY - 2, sbW + 4, sbH + 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sbX, sbY, sbW, sbH);
    if (useRight) {
      // Stepped pixel speech tail pointing left toward boss skull
      const tailY = Math.min(sbY + sbH - 16, sbY + 16);
      ctx.fillRect(sbX - 6, tailY, 6, 12);
      ctx.fillRect(sbX - 12, tailY + 3, 6, 6);
    }

    // Render typewriter characters strictly across the pre-wrapped fullLines so words NEVER jump or clip!
    ctx.fillStyle = '#000000';
    let rem = typedLen;
    for (let idx = 0; idx < fullLines.length; idx++) {
      if (rem <= 0) break;
      const ln = fullLines[idx];
      const shown = ln.slice(0, rem);
      rem -= ln.length + 1;
      ctx.fillText(shown, sbX + padX, sbY + padY + fontSize + idx * lineH);
    }
    ctx.restore();
  }

  // Authentic Crisp White 4px Undertale Battle Box
  const bx = b.box.x;
  const by = b.box.y;
  const bw = b.box.w;
  const bh = b.box.h;
  ctx.fillStyle = '#000000';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, bw, bh);

  if (b.state === 'attack') {
    // Authentic Undertale B&W Oval Target Eye Attack Meter!
    const ecx = bx + bw / 2;
    const ecy = by + bh / 2;
    const rx = (bw - 34) / 2;
    const ry = Math.min(54, bh * 0.34);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(ecx, ecy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ecx, ecy, rx * 0.62, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Center critical green/white zone
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(ecx, ecy, 12, ry * 0.85, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Horizontal cross line
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + 14, ecy);
    ctx.lineTo(bx + bw - 14, ecy);
    ctx.stroke();
    // Flashing Vertical Attack Cursor!
    const cxBar = Math.round(bx + 16 + b.barX * (bw - 32));
    const flash = Math.floor(b.time * 18) % 2 === 0;
    ctx.fillStyle = '#000000';
    ctx.fillRect(cxBar - 6, ecy - ry - 6, 12, ry * 2 + 12);
    ctx.fillStyle = flash ? '#ffffff' : '#ffff00';
    ctx.fillRect(cxBar - 3, ecy - ry - 3, 6, ry * 2 + 6);
    ctx.font = "bold 12px 'Galmuri11', 'DungGeunMo', monospace";
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffff00';
    ctx.fillText('⚔️ 중앙에 맞춰 [Enter / Space / 탭]!', ecx, by + 22);
  } else if (b.state === 'enemyTurn') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx + 2, by + 2, bw - 4, bh - 4);
    ctx.clip();

    // Disbelief Rotating Bone Cross Wheel!
    if (b.spinWheel) {
      const cxw = bx + bw / 2;
      const cyw = by + bh / 2;
      const rw = b.spinWheel.radius;
      for (let k = 0; k < 2; k++) {
        const a = b.spinWheel.angle + (k * Math.PI) / 2;
        ctx.save();
        ctx.strokeStyle = k === 0 ? '#ffffff' : '#fb923c';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(cxw - Math.cos(a) * rw, cyw - Math.sin(a) * rw);
        ctx.lineTo(cxw + Math.cos(a) * rw, cyw + Math.sin(a) * rw);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Fatal Error Crimson 0101 Binary Data Code Streams!
    for (const ds of b.dataStreams || []) {
      if (ds.warn > 0) {
        ctx.fillStyle = 'rgba(220, 38, 38, 0.25)';
        if (ds.horiz) ctx.fillRect(bx, ds.pos - ds.thick / 2, bw, ds.thick);
        else ctx.fillRect(ds.pos - ds.thick / 2, by, ds.thick, bh);
      } else {
        ctx.fillStyle = '#dc2626';
        if (ds.horiz) ctx.fillRect(bx, ds.pos - ds.thick / 2, bw, ds.thick);
        else ctx.fillRect(ds.pos - ds.thick / 2, by, ds.thick, bh);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        const txt = '0101FATAL0101FATAL0101';
        if (ds.horiz) ctx.fillText(txt, bx + bw / 2, ds.pos + 4);
        else {
          for (let py = by + 14; py < by + bh - 6; py += 16) {
            ctx.fillText(py % 32 === 0 ? '01' : 'FE', ds.pos, py);
          }
        }
      }
    }

    // Dream Golden Tracking Reticles!
    for (const rt of b.reticles || []) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rt.x, rt.y, 14 + rt.warn * 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rt.x - 16, rt.y); ctx.lineTo(rt.x + 16, rt.y);
      ctx.moveTo(rt.x, rt.y - 16); ctx.lineTo(rt.x, rt.y + 16);
      ctx.stroke();
      ctx.restore();
    }

    // Moving Green/White Jump Platforms inside Battle Box!
    for (const pl of b.platforms || []) {
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(Math.round(pl.x), Math.round(pl.y), Math.round(pl.w), Math.round(pl.h));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(pl.x), Math.round(pl.y), Math.round(pl.w), 3);
    }

    // 4-Way Gravity Slam Red Danger Zones & Erupting Pixel Bone Walls!
    for (const ww of b.wallWarnings || []) {
      const rx = ww.side === 'right' ? bx + bw - ww.thickness : bx;
      const ry = ww.side === 'down' ? by + bh - ww.thickness : by;
      const rw = ww.side === 'left' || ww.side === 'right' ? ww.thickness : bw;
      const rh = ww.side === 'up' || ww.side === 'down' ? ww.thickness : bh;
      if (ww.warn > 0) {
        const blinkW = Math.floor(b.time * 24) % 2 === 0;
        ctx.fillStyle = blinkW ? 'rgba(239, 68, 68, 0.34)' : 'rgba(239, 68, 68, 0.14)';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = '#ff0000';
        ctx.lineWidth = 2;
        ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
        ctx.fillStyle = '#ff0000';
        ctx.font = "bold 18px 'Galmuri11', monospace";
        ctx.textAlign = 'center';
        ctx.fillText('!', rx + rw / 2, ry + rh / 2 + 6);
      } else {
        // Erupting dense crisp white pixel bone spikes!
        ctx.fillStyle = '#ffffff';
        if (ww.side === 'down' || ww.side === 'up') {
          for (let px = bx + 6; px < bx + bw - 8; px += 14) {
            ctx.fillRect(px, ry, 8, rh);
            ctx.fillRect(px - 2, ww.side === 'down' ? ry : ry + rh - 4, 12, 4);
          }
        } else {
          for (let py = by + 6; py < by + bh - 8; py += 14) {
            ctx.fillRect(rx, py, rw, 8);
            ctx.fillRect(ww.side === 'right' ? rx : rx + rw - 4, py - 2, 4, 12);
          }
        }
      }
    }

    // Bone Zones (Sans / Disbelief P3 Red Warning Box -> Erupting Bones!)
    for (const bz of b.boneZones || []) {
      if (bz.warn > 0) {
        const blinkZ = Math.floor(b.time * 22) % 2 === 0;
        ctx.fillStyle = blinkZ ? 'rgba(239, 68, 68, 0.32)' : 'rgba(239, 68, 68, 0.12)';
        ctx.fillRect(Math.round(bz.x), Math.round(bz.y), Math.round(bz.w), Math.round(bz.h));
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(bz.x) + 1, Math.round(bz.y) + 1, Math.round(bz.w) - 2, Math.round(bz.h) - 2);
      } else {
        ctx.fillStyle = bz.color || '#ffffff';
        if (bz.w >= bz.h) {
          for (let px = bz.x + 4; px < bz.x + bz.w - 6; px += 14) {
            ctx.fillRect(Math.round(px), Math.round(bz.y), 8, Math.round(bz.h));
            ctx.fillRect(Math.round(px) - 2, Math.round(bz.y), 12, 4);
          }
        } else {
          for (let py = bz.y + 4; py < bz.y + bz.h - 6; py += 14) {
            ctx.fillRect(Math.round(bz.x), Math.round(py), Math.round(bz.w), 8);
            ctx.fillRect(Math.round(bz.x), Math.round(py) - 2, 4, 12);
          }
        }
      }
    }

    // Render Ink!Sans BH Ink Puddles inside battle box!
    for (const ip of b.inkPuddles || []) {
      ctx.save();
      if (ip.warn > 0) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.ellipse(Math.round(ip.x), Math.round(ip.y), ip.r || 24, Math.round((ip.r || 24) * 0.55), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = ip.color || '#eab308';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
      } else {
        ctx.fillStyle = ip.color || '#eab308';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(Math.round(ip.x), Math.round(ip.y), (ip.r || 24) * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(Math.round(ip.x), Math.round(ip.y), (ip.r || 24) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Render Zone Hazards (Dusttrust Judgement Slash / Error404 God Ray / Horror Cleaver / Error [DELETE]!)
    for (const zw of b.zoneWarnings || []) {
      ctx.save();
      const zx = Math.round(zw.x);
      const zy = Math.round(zw.y);
      const zW = Math.round(zw.w);
      const zH = Math.round(zw.h);
      if (zw.warn > 0) {
        ctx.fillStyle = zw.color || '#a855f7';
        ctx.globalAlpha = 0.16 + Math.sin(b.time * 28) * 0.08;
        ctx.fillRect(zx, zy, zW, zH);
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = zw.color || '#a855f7';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(zx + 1, zy + 1, zW - 2, zH - 2);
        if (zw.label) {
          ctx.setLineDash([]);
          ctx.fillStyle = '#ffffff';
          ctx.font = "bold 11px 'Galmuri11', monospace";
          ctx.textAlign = 'center';
          ctx.fillText(zw.label, zx + zW / 2, zy + zH / 2 + 4);
        }
      } else {
        ctx.fillStyle = zw.color || '#a855f7';
        ctx.globalAlpha = 0.84;
        ctx.fillRect(zx, zy, zW, zH);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.45;
        ctx.fillRect(zx + 4, zy + 4, Math.max(4, zW - 8), Math.max(4, zH - 8));
        if (zw.label) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#09090b';
          ctx.font = "bold 12px 'Galmuri11', monospace";
          ctx.textAlign = 'center';
          ctx.fillText(zw.label, zx + zW / 2, zy + zH / 2 + 4);
        }
      }
      ctx.restore();
    }

    // Render Error Puppet-String Pull or Reaper Soul-Harvest Tether!
    if (b.pullForce) {
      const pf = b.pullForce;
      ctx.save();
      ctx.strokeStyle = pf.color || '#3b82f6';
      ctx.lineWidth = 2;
      for (let st = -1; st <= 1; st++) {
        ctx.beginPath();
        ctx.moveTo(pf.tx + st * 10, pf.ty);
        ctx.lineTo(b.soul.x + st * 4, b.soul.y);
        ctx.stroke();
      }
      ctx.fillStyle = pf.color || '#3b82f6';
      ctx.beginPath();
      ctx.arc(pf.tx, pf.ty, 7 + Math.sin(b.time * 18) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Crisp Pixel Bones, Orbs, Stars & W.D. Gaster Wingdings!
    for (const p of b.projectiles) {
      ctx.fillStyle = p.color;
      if (p.kind === 'bone') {
        const px = Math.round(p.x);
        const py = Math.round(p.y);
        const pw = Math.round(p.w);
        const ph = Math.round(p.h);
        ctx.fillRect(px, py, pw, ph);
        ctx.fillRect(px - 3, py, pw + 6, 4);
        ctx.fillRect(px - 3, py + ph - 4, pw + 6, 4);
      } else if (p.kind === 'rot_bone') {
        const half = Math.round((p.len || 34) * 0.5);
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(p.angle || 0);
        // 1px black pixel outline for crisp arcade clarity!
        ctx.fillStyle = '#000000';
        ctx.fillRect(-half - 1, -4, half * 2 + 2, 8);
        ctx.fillRect(-half - 2, -6, 7, 12);
        ctx.fillRect(half - 5, -6, 7, 12);
        // Main colored bone shaft & dual knuckle caps
        ctx.fillStyle = p.color || '#ffffff';
        ctx.fillRect(-half, -3, half * 2, 6);
        ctx.fillRect(-half - 1, -5, 5, 10);
        ctx.fillRect(half - 4, -5, 5, 10);
        // Highlight inner core for white/colored bone pop
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.55;
        ctx.fillRect(-half + 3, -1, Math.max(4, half * 2 - 6), 2);
        ctx.restore();
      } else if (p.kind === 'scythe') {
        const r = Math.round(p.r || 19);
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(p.angle || 0);
        // Handle shaft
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-r, -2, r * 2, 5);
        // Glowing crescent Reaper blade
        ctx.strokeStyle = p.color || '#c084fc';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.85, -Math.PI * 0.72, Math.PI * 0.35);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.9, -Math.PI * 0.65, Math.PI * 0.25);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'text_bullet') {
        ctx.save();
        ctx.font = "bold 13px 'Galmuri11', monospace";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const txt = p.text || 'DIE';
        const tw = p.tw || 22;
        ctx.fillStyle = '#09090b';
        ctx.fillRect(Math.round(p.x - tw), Math.round(p.y - 10), tw * 2, 20);
        ctx.strokeStyle = p.color || '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(p.x - tw), Math.round(p.y - 10), tw * 2, 20);
        ctx.fillStyle = p.color || '#ffffff';
        ctx.fillText(txt, Math.round(p.x), Math.round(p.y + 1));
        ctx.restore();
      } else if (p.kind === 'wingding') {
        ctx.save();
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#000000';
        ctx.fillText(p.glyph || '☠', Math.round(p.x) + 1, Math.round(p.y) + 1);
        ctx.fillStyle = p.color || '#ffffff';
        ctx.fillText(p.glyph || '☠', Math.round(p.x), Math.round(p.y));
        ctx.restore();
      } else if (p.kind === 'star') {
        const px = Math.round(p.x);
        const py = Math.round(p.y);
        const r = Math.round(p.r || 7);
        ctx.fillRect(px - r, py - 2, r * 2, 4);
        ctx.fillRect(px - 2, py - r, 4, r * 2);
        ctx.fillRect(px - Math.round(r * 0.6), py - Math.round(r * 0.6), Math.round(r * 1.2), Math.round(r * 1.2));
      } else {
        const r = Math.round(p.r || 6);
        ctx.fillRect(Math.round(p.x - r), Math.round(p.y - r), r * 2, r * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(p.x - r / 2), Math.round(p.y - r / 2), Math.max(2, r), Math.max(2, r));
      }
    }

    // Slashes / Puppet Strings / Tentacles
    for (const sl of b.slashes) {
      ctx.save();
      if (sl.warn > 0) {
        ctx.strokeStyle = sl.color;
        ctx.globalAlpha = 0.5 + Math.sin(b.time * 28) * 0.25;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
      } else {
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = sl.width;
      }
      ctx.beginPath();
      ctx.moveTo(sl.x1, sl.y1);
      ctx.lineTo(sl.x2, sl.y2);
      ctx.stroke();
      if (sl.warn <= 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(3, sl.width * 0.35);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 100% 8-Bit Pixel Soul Heart (Red / Blue Gravity / Orange Bravery / Green 4-Direction Shield!)
    const s = b.soul;
    if (s.mode === 'green') {
      // Green Soul Shield Ring + 4-Direction Rotating Shield Arc!
      const dirAng = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 };
      const sAng = dirAng[s.shieldDir || 'up'];
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.38)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 24, 0, Math.PI * 2);
      ctx.stroke();
      // Active Shield Arc facing shieldDir!
      ctx.strokeStyle = s.shieldFlash > 0 ? '#fef08a' : '#38bdf8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 24, sAng - 0.72, sAng + 0.72);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 24, sAng - 0.55, sAng + 0.55);
      ctx.stroke();

      // Render Blue (straight) & Yellow (180° reverse-arcing) Spears!
      for (const sp of b.spears || []) {
        const baseAng = dirAng[sp.dir];
        const drawAng = sp.reversed ? baseAng + Math.PI * (sp.swingP || 1) : baseAng;
        const sx = s.x + Math.cos(drawAng) * sp.dist;
        const sy = s.y + Math.sin(drawAng) * sp.dist;
        const tipAng = drawAng + Math.PI; // pointing inward toward center soul!
        ctx.save();
        ctx.translate(Math.round(sx), Math.round(sy));
        ctx.rotate(tipAng);
        const col = sp.reverse ? '#fde047' : '#38bdf8';
        ctx.fillStyle = col;
        ctx.fillRect(-14, -2, 22, 4);
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(5, -6);
        ctx.lineTo(5, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-10, -1, 14, 2);
        ctx.restore();
      }
      // Shield Deflect Sparks
      for (const sk of b.shieldSparks || []) {
        ctx.fillStyle = sk.col;
        ctx.fillRect(Math.round(sk.x) - 2, Math.round(sk.y) - 2, 4, 4);
      }
      ctx.restore();
    }
    if (s.mode === 'orange' && s.orangeTrail?.length) {
      for (const tr of s.orangeTrail) {
        ctx.save();
        ctx.globalAlpha = Math.max(0.1, tr.life * 2.4);
        drawPixelHeart(ctx, tr.x, tr.y, '#fb923c', 1.6);
        ctx.restore();
      }
    }
    const blink = s.invuln > 0 && Math.floor(b.time * 20) % 2 === 0;
    if (!blink) {
      const heartCol =
        s.mode === 'blue' ? '#003cff' : s.mode === 'orange' ? '#fb923c' : s.mode === 'green' ? '#22c55e' : '#ff0000';
      drawPixelHeart(ctx, s.x, s.y, heartCol, 2);
    }
    ctx.restore();

    // Floating W.D. Gaster Hole-Palm Hands flanking the Battle Box (Last Breath Phase 3!)
    for (const gh of b.gasterHands || []) {
      ctx.save();
      ctx.translate(Math.round(gh.x), Math.round(gh.y));
      if (gh.glow > 0) {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.45)';
        ctx.fillRect(-20, -20, 40, 40);
      }
      ctx.fillStyle = '#000000';
      ctx.fillRect(-16, -16, 32, 32);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-14, -14, 28, 28);
      ctx.fillStyle = '#000000';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.fillStyle = gh.glow > 0 ? '#a855f7' : '#38bdf8';
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }

    // High-Detail 16-Bit Gaster Blasters (Whip-In Spin + Charging Sight + Pulsing Multi-Layer Beam + Muzzle Burst!)
    for (const bl of b.blasters) {
      const chargeRatio = bl.maxCharge ? Math.max(0, Math.min(1, 1 - bl.charge / bl.maxCharge)) : 0;
      const fireRatio = bl.maxFire ? Math.max(0, Math.min(1, bl.fire / bl.maxFire)) : 1;
      ctx.save();
      ctx.translate(Math.round(bl.x), Math.round(bl.y));
      ctx.rotate(bl.angle);
      if (bl.charge > 0) {
        // Sharp intensifying lock-on laser sight!
        ctx.strokeStyle = chargeRatio > 0.72 ? bl.beamColor : '#ffffff';
        ctx.globalAlpha = 0.25 + chargeRatio * 0.55;
        ctx.lineWidth = chargeRatio > 0.75 ? 3 : 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(780, 0);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      } else if (bl.fire > 0) {
        // Pulsing multi-layer high-energy Gaster laser beam + muzzle starburst!
        const flutter = 1 + Math.sin(b.time * 75) * 0.14;
        const beamW = Math.max(4, bl.width * (0.35 + fireRatio * 0.85) * flutter);
        // Outer glow halo
        ctx.globalAlpha = 0.42 * fireRatio;
        ctx.fillStyle = bl.beamColor;
        ctx.fillRect(16, -beamW * 0.72, 820, beamW * 1.44);
        // Solid colored energy beam
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = bl.beamColor;
        ctx.fillRect(16, -beamW * 0.5, 820, beamW);
        // Blinding hot core (tinted lightly for orange/blue rule blasters so rule color stays crystal clear!)
        ctx.fillStyle = bl.rule === 'orange' ? '#ffedd5' : bl.rule === 'blue' ? '#e0f2fe' : '#ffffff';
        ctx.fillRect(16, -beamW * 0.28, 820, beamW * 0.56);
        // Muzzle flash diamond burst right at the open jaws!
        const mR = Math.round(beamW * 0.82);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(12 - Math.round(mR * 0.4), -mR, Math.round(mR * 0.8), mR * 2);
        ctx.fillStyle = bl.beamColor;
        ctx.fillRect(14, -Math.round(mR * 0.65), Math.round(mR * 0.9), Math.round(mR * 1.3));
        // Crackling energy sparks flying along beam edges
        for (let sp = 0; sp < 5; sp++) {
          const sx = 34 + ((Math.floor(b.time * 600) + sp * 137) % 640);
          const sy = (sp % 2 === 0 ? -1 : 1) * (beamW * 0.54 + 4);
          ctx.fillStyle = sp % 2 === 0 ? '#ffffff' : bl.beamColor;
          ctx.fillRect(sx, Math.round(sy), 6, 4);
        }
      }
      ctx.restore();
      ctx.save();
      if (bl.cancelFade > 0) {
        ctx.globalAlpha = Math.max(0, bl.cancelFade / 0.5);
      }
      drawPixelBlaster(ctx, bl.x, bl.y, bl.angle, bl.charge <= 0 && bl.fire > 0, bl.beamColor, chargeRatio);
      ctx.restore();
    }

    // Giant Animated Physical Weapon Sweeps across the Battle Box (Chara Red Knife / Ink Broomie / Horror Cleaver!)
    for (const ws of b.weaponSweeps || []) {
      const prog = Math.min(1, ws.t / (ws.dur || 0.45));
      const ease = 1 - Math.pow(1 - prog, 3);
      const wx = ws.x1 + (ws.x2 - ws.x1) * ease;
      const wy = ws.y1 + (ws.y2 - ws.y1) * ease;
      const ang = Math.atan2(ws.y2 - ws.y1, ws.x2 - ws.x1);
      ctx.save();
      ctx.globalAlpha = prog > 0.72 ? Math.max(0, (1 - prog) / 0.28) : 0.96;
      // Glowing kinetic slash trail behind weapon
      ctx.strokeStyle = ws.color || '#ef4444';
      ctx.lineWidth = ws.kind === 'broomie' ? 14 : 8;
      ctx.beginPath();
      ctx.moveTo(ws.x1, ws.y1);
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.translate(Math.round(wx), Math.round(wy));
      ctx.rotate(ang);
      if (ws.kind === 'knife') {
        // Giant Storyshift Chara Red Pixel Knife!
        ctx.fillStyle = '#000000';
        ctx.fillRect(-38, -7, 76, 14);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-36, -4, 18, 8);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-18, -5, 52, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-14, -2, 44, 4);
      } else if (ws.kind === 'broomie') {
        // Giant BH! Ink!Sans Broomie Paintbrush!
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-52, -5, 56, 10);
        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(4, -7, 12, 14);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(16, -10, 24, 20);
        ctx.fillStyle = ws.color || '#eab308';
        ctx.fillRect(30, -8, 12, 16);
      } else {
        // Giant Horror Bloodied Cleaver!
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-40, -4, 20, 8);
        ctx.fillStyle = '#d4d4d8';
        ctx.fillRect(-20, -14, 52, 28);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(18, -14, 14, 28);
      }
      ctx.restore();
    }

    // Error / Fatal Error Fake Crash Popup Windows obscuring part of box!
    for (const ep of b.errorPopups || []) {
      ctx.fillStyle = '#090914';
      ctx.fillRect(ep.x, ep.y, ep.w, ep.h);
      ctx.strokeStyle = ep.fatal ? '#ef4444' : '#3b82f6';
      ctx.lineWidth = 2;
      ctx.strokeRect(ep.x, ep.y, ep.w, ep.h);
      ctx.fillStyle = ep.fatal ? '#dc2626' : '#2563eb';
      ctx.fillRect(ep.x, ep.y, ep.w, 13);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(ep.title, ep.x + 4, ep.y + 10);
      ctx.fillStyle = ep.fatal ? '#fca5a5' : '#93c5fd';
      ctx.fillText('0xDEADBEEF [X]', ep.x + 6, ep.y + 29);
    }

    // Active Gimmick Status Badge above Battle Box (Green Shield / Orange Non-Stop / Inverted Input / Pull Force / Screen Angle / Ink Vial / Hacker Time Freeze / Nightmare Slow!)
    const curRot = Math.round(b.screenAngle || 0);
    if (b.invertInputTimer > 0 || b.pullForce?.label || b.soul.mode === 'green' || b.soul.mode === 'orange' || b.timeFreeze > 0 || b.activeVial || b.screenFlip || Math.abs(curRot) >= 15 || b.slowTimer > 0) {
      ctx.font = "bold 11px 'Galmuri11', monospace";
      ctx.textAlign = 'center';
      ctx.fillStyle =
        b.invertInputTimer > 0
          ? '#4ade80'
          : b.timeFreeze > 0
          ? '#4ade80'
          : b.pullForce?.label
          ? (b.pullForce.color || '#3b82f6')
          : b.soul.mode === 'green'
          ? '#4ade80'
          : b.soul.mode === 'orange'
          ? '#fb923c'
          : b.activeVial
          ? b.activeVial.color
          : Math.abs(curRot) >= 15 || b.screenFlip
          ? '#38bdf8'
          : '#06b6d4';
      const badge = b.invertInputTimer > 0
        ? '⌨️ [HACKER: INPUT INVERTED!!] 이동 조작이 반전되었다!!'
        : b.timeFreeze > 0
        ? '⏱️ [HACKER: TIME_PAUSE.exe] 탄막 시간 정지!!'
        : b.pullForce?.label
        ? b.pullForce.label
        : b.soul.mode === 'green'
        ? '💚 [초록 영혼] 방향키/WASD로 4방향 방패를 돌려 파랑(직진)·노랑(반전) 창을 막아라!'
        : b.soul.mode === 'orange'
        ? '🧡 [주황 영혼] 멈출 수 없다!! 방향만 틀며 계속 움직여라!!'
        : b.activeVial
        ? b.activeVial.label
        : Math.abs(curRot) >= 15 || b.screenFlip
        ? `🔄 [LAST BREATH] 화면 ${Math.round(b.targetScreenAngle || 180)}° 회전 조작 중!!`
        : '🌑 [NIGHTMARE] 부정의 저주 — 이동 감속!';
      ctx.fillText(badge, bx + bw / 2, by - 16);
    }

    // Crisp turn timer bar above battle box
    const pct = Math.max(0, b.turnTimer / Math.max(0.1, b.turnDuration));
    ctx.fillStyle = '#27272a';
    ctx.fillRect(bx, by - 9, bw, 4);
    ctx.fillStyle =
      b.soul.mode === 'blue' ? '#38bdf8' : b.soul.mode === 'orange' ? '#fb923c' : b.soul.mode === 'green' ? '#22c55e' : '#ffffff';
    ctx.fillRect(bx, by - 9, Math.round(bw * pct), 4);
  } else {
    // Classic Undertale Narrative Text inside Black Battle Box (auto-fit font & pixel-exact wrap, ZERO overflow!)
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx + 4, by + 4, bw - 8, bh - 8);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    const maxW = bw - 32;
    const reserveBottom = b.state === 'message' ? 30 : 12;
    const availH = bh - 18 - reserveBottom;
    let fontSize = vw < 500 ? 12 : 14;
    let lineH = fontSize + 8;
    ctx.font = `bold ${fontSize}px 'Galmuri11', 'DungGeunMo', monospace`;
    let wrapped = wrapPixelLines(ctx, b.message || '', maxW);
    if (wrapped.length * lineH > availH) {
      fontSize = Math.max(11, fontSize - 2);
      lineH = fontSize + 6;
      ctx.font = `bold ${fontSize}px 'Galmuri11', 'DungGeunMo', monospace`;
      wrapped = wrapPixelLines(ctx, b.message || '', maxW);
    }
    let ly = by + 16 + fontSize;
    for (const ln of wrapped) {
      ctx.fillText(ln, bx + 16, ly);
      ly += lineH;
    }
    if (b.state === 'message') {
      ctx.fillStyle = '#ffff00';
      ctx.textAlign = 'right';
      ctx.font = "bold 12px 'Galmuri11', 'DungGeunMo', monospace";
      ctx.fillText('▶ 계속 (Enter / 탭)', bx + bw - 14, by + bh - 12);
    }
    ctx.restore();
  }

  // Golden 8-bit Determination Sparkle Burst when [E] creates an emergency item!
  if (b.eSparkleTimer > 0) {
    const a = Math.min(1, b.eSparkleTimer * 1.4);
    ctx.save();
    ctx.globalAlpha = a;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + b.time * 4;
      const dist = (1 - b.eSparkleTimer / 0.85) * 90 + 26;
      const sx = bx + bw / 2 + Math.cos(ang) * dist;
      const sy = by + bh / 2 + Math.sin(ang) * (dist * 0.52);
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
      ctx.fillRect(Math.round(sx - 6), Math.round(sy - 2), 12, 4);
      ctx.fillRect(Math.round(sx - 2), Math.round(sy - 6), 4, 12);
    }
    ctx.restore();
  }

  // White screen impact flash overlay
  if (b.flashTimer > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, b.flashTimer * 3.5)})`;
    ctx.fillRect(0, 0, vw, vh);
  }

  ctx.restore();
}
