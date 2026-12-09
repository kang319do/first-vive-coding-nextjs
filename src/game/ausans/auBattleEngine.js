/**
 * AU 샌즈 멀티버스 보스전 전용 60fps 탄막 전투 엔진
 * - 붉은 영혼(자유 8방향) + 파란 영혼(중력 점프 & 바닥 강타)
 * - 흰색 / 파란색(멈추면 무피해!) / 주황색(움직이면 무피해!) / 진홍·보라·황금 탄막
 * - 가스터 블래스터(조준·충전·레이저), 뼈 파도, 중력 강타, 브루미 잉크, 꼭두각시 실, 쌍검 교차참, 촉수 강타, 황금 화살, 디스코 빔 등 18종 패턴!
 */

import { AU_ITEMS } from './auBossData';
import { auAudio } from './auAudio';
import { drawAuBossSprite, drawPixelBlaster, drawPixelHeart } from './auSprites';

export function createAuBattle(boss) {
  const items = AU_ITEMS.map((it) => ({ ...it }));
  return {
    boss,
    phase: 0,
    totalPhases: boss.hpPerPhase.length,
    bossHp: boss.hpPerPhase[0],
    bossMaxHp: boss.hpPerPhase[0],
    dodgesLeft: boss.dodgesPerPhase[0],
    dodgesMax: boss.dodgesPerPhase[0],
    playerHp: 92,
    playerMaxHp: 92,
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
    // Authentic Undertale dramatic cinematics!
    blackoutTimer: 0.14,
    flashTimer: 0,
    phaseCinematic: null, // { text, timer }
    // Attack timing bar & authentic Undertale MISS / Guard motion
    barX: 0,
    barDir: 1,
    slashFx: null, // { t, maxT, dmg, dodged, guardType, sparks }
    dodgeMotion: null, // { t, dur, mode, dir, peak, clangPlayed, afterimages }
    bossDodgeOffset: 0,
    hurtFlash: 0,
    screenShake: 0,
    // Live Boss Video-Motion Sync (4-Way Slam Arm Whip + Attack Cast Pulse!)
    slamDir: null,
    slamTimer: 0,
    attackPulse: 0,
    // Bullet box & Soul
    box: { x: 240, y: 260, w: 320, h: 190 },
    soul: {
      x: 400,
      y: 355,
      vx: 0,
      vy: 0,
      mode: 'red', // 'red' | 'blue'
      gravDir: 'down', // 'down' | 'up' | 'left' | 'right'
      onGround: false,
      invuln: 0,
      moving: false,
    },
    patternId: null,
    turnTimer: 0,
    turnDuration: 7.5,
    spawnTimer: 0,
    patternStep: 0,
    projectiles: [],
    blasters: [],
    slashes: [],
    wallWarnings: [], // { side, warn, active, thickness }
    platforms: [], // { x, y, w, h, vx }
    // Authentic Per-AU Signature Fan-Game Gimmicks!
    screenFlip: false, // Last Breath Phase 2 180° Screen Flip!
    boxShrink: 0, // Dusttrust / DustDust Dynamic Shrinking Box!
    slowTimer: 0, // Nightmare Negative Apple Slow Debuff!
    activeVial: null, // Ink!Sans Paint Vial Color Mode!
    inkSummon: null, // Ink!Sans Broomie Brush-Slam -> Ink Puddle -> Classic Sans Summon!
    spinWheel: null, // Disbelief Rotating Bone Cross!
    errorPopups: [], // Error / Fatal Error Fake Crash Popups!
    reticles: [], // Dream Golden Tracking Reticles!
    dataStreams: [], // Fatal Error Binary 0101 Data Streams!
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
  // Authentic Undertale: wide readable dialogue/attack box during menu/message/attack, compact square dodge box during enemyTurn!
  const baseW = isCombat
    ? Math.min(350, Math.max(230, Math.round(vw * 0.44)))
    : Math.min(540, Math.max(280, vw - 28));
  const baseH = isCombat
    ? Math.min(200, Math.max(150, Math.round(vh * 0.34)))
    : Math.min(182, Math.max(146, Math.round(vh * 0.27)));
  const shrinkPx = isCombat ? Math.round((b.boxShrink || 0) * 76) : 0;
  const shiftX = isCombat && (b.patternId === 'dusttrust_box_shrink' || b.patternId === 'dustdust_shrinking_maze')
    ? Math.round(Math.sin(b.time * 2.4) * 42)
    : 0;
  const bw = Math.max(155, baseW - shrinkPx);
  const bh = Math.max(122, baseH - Math.round(shrinkPx * 0.42));
  b.box.w = bw;
  b.box.h = bh;
  b.box.x = Math.round((vw - bw) / 2) + shiftX;
  b.box.y = Math.round(Math.max(258, Math.min(vh - bh - 122, vh * 0.47)));
  b.soul.x = Math.max(b.box.x + 12, Math.min(b.box.x + b.box.w - 12, b.soul.x));
  b.soul.y = Math.max(b.box.y + 12, Math.min(b.box.y + b.box.h - 12, b.soul.y));
}

export function startAuAttackBar(b) {
  b.state = 'attack';
  b.barX = 0.05;
  b.barDir = 1;
  b.slashFx = null;
}

export function triggerAuAttackHit(b) {
  if (b.state !== 'attack') return;
  const accuracy = Math.max(0.15, 1 - Math.abs(b.barX - 0.5) * 2);
  auAudio.sfx('slash');

  if (b.dodgesLeft > 0) {
    b.dodgesLeft -= 1;
    // Choose authentic per-AU Guard-Block vs. Iconic Undertale Sans Smooth Sidestep!
    let guardType = 'sidestep';
    if (b.boss.id === 'disbelief') guardType = 'guard_bone';
    else if (b.boss.id === 'ink') guardType = 'guard_broomie';
    else if (b.boss.id === 'dusttrust') guardType = 'guard_swords';
    else if (b.boss.id === 'last_breath' && b.dodgesLeft === 0) guardType = 'guard_bone_crack';

    const isGuard = guardType !== 'sidestep';
    const dir = -1; // Authentic Undertale Sans glides to the LEFT (dir = -1)!
    const sparks = [];
    if (isGuard) {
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
    b.slashFx = { t: 1.24, maxT: 1.24, dmg: 0, dodged: true, guardType, sparks };
    b.atkBuff = false;
    // Authentic per-AU canonical dodge/guard lines!
    const canonicalDodgeMap = {
      disbelief: b.dodgesLeft === 0 ? '크윽... 정말 강해졌구나...\n그래도 난 물러서지 않아!' : '그 정도 공격은\n뼈 창으로 막아낼 수 있어!',
      last_breath: b.dodgesLeft === 0 ? '후우... 뼈에 금이 갔네...\n하지만 아직 안 끝났어.' : '어라? 그냥 가만히 서서\n맞아 줄 거라고 생각했어?',
      bad_time_trio: b.dodgesLeft === 0 ? '셋을 상대로 여기까지 버티다니...\n꽤 대단한 녀석이군.' : '헤헤, 느려! 셋의 눈을\n피할 순 없을걸?',
      ink: b.dodgesLeft === 0 ? '우와, 붓이 조금 밀렸어!\n진짜 실력자인걸?!' : '오호! 내 브루미는\n그렇게 쉽게 안 뚫린다고!!',
      fresh: b.dodgesLeft === 0 ? 'Whoa 브로! 꽤 날카로운데?!' : 'Yo 브로! 완전 느렸다고!\n좀 더 RADICAL하게 와봐!',
      dusttrust: b.dodgesLeft === 0 ? '크윽... 꽤 끈질기군...\n이 쌍검은 안 부러진다!!' : '하하하! 내 보라빛 쌍검을\n뚫을 수 있을 것 같아?!',
      dustdust: b.dodgesLeft === 0 ? '...좀 더 많은 LV가 필요해.' : '헛수고야... 네 움직임은\n전부 읽고 있으니까.',
      error: b.dodgesLeft === 0 ? '[WARNING] ...귀찮은 버그군.' : '히히힛! 이상 현상 따위가\n날 건드릴 수 있을 줄 알았나?',
      fatal_error: b.dodgesLeft === 0 ? '지직... 내 코드가 흔들려...' : '쓸데없는 발버둥이다...\n네 코드는 내 것이야.',
      swap: b.dodgesLeft === 0 ? '우와! 위대한 샌즈님이\n잠깐 놀랐잖아!' : '므웨헤헤! 위대한 샌즈님은\n그렇게 쉽게 안 맞지!!',
      nightmare: b.dodgesLeft === 0 ? '...흥, 제법 날카로운 의지군.' : '어리석군. 어둠을 벨 수\n있을 거라 착각했나?',
      dream: b.dodgesLeft === 0 ? '대단해! 하지만 희망은\n아직 꺼지지 않아!' : '헤헤, 황금 별빛처럼\n가볍게 피했지!!',
    };
    b.speech = canonicalDodgeMap[b.boss.id] || (isGuard
      ? '그 정도 공격은\n가볍게 막아내지!!'
      : '어라? 그냥 가만히 서서\n맞아 줄 거라고 생각했어?');
    b.speechShown = 0;
    b.message = isGuard
      ? `* GUARD! ${b.boss.name}이(가) 무기로 공격을 막아냈다! (남은 가드: ${b.dodgesLeft}회)`
      : `* MISS! ${b.boss.name}이(가) 공격을 가볍게 회피했다! (남은 회피: ${b.dodgesLeft}회)`;
    b.state = 'message';
    b.nextStateAfterMsg = 'enemyTurn';
    return;
  }

  const baseDmg = Math.round((185 + accuracy * 205) * (b.atkBuff ? 1.45 : 1.0));
  b.atkBuff = false;
  b.bossHp = Math.max(0, b.bossHp - baseDmg);
  b.hurtFlash = 0.45;
  b.screenShake = 12;
  b.slashFx = { t: 0.85, maxT: 0.85, dmg: baseDmg, dodged: false };
  auAudio.sfx('hit');

  if (b.bossHp <= 0) {
    if (b.phase + 1 < b.totalPhases) {
      b.phase += 1;
      b.bossMaxHp = b.boss.hpPerPhase[b.phase];
      b.bossHp = b.bossMaxHp;
      b.dodgesMax = b.boss.dodgesPerPhase[b.phase];
      b.dodgesLeft = b.dodgesMax;
      // Phase-clear breather: restore +25 HP & cleanse Karma so multi-phase fights stay fair!
      b.playerHp = Math.min(b.playerMaxHp, b.playerHp + 25);
      b.karma = 0;
      b.screenShake = 20;
      b.flashTimer = 0.25;
      b.blackoutTimer = 0.22;
      const cineText = b.boss.phaseCinematicText?.[b.phase] || b.boss.phaseDialog[b.phase] || '아직 끝나지 않았어...';
      b.phaseCinematic = { text: cineText, timer: 2.3 };
      auAudio.sfx('phase');
      auAudio.playTheme(b.boss.id, b.phase);
      b.speech = b.boss.phaseDialog[b.phase] || '아직 끝나지 않았어!!';
      b.speechShown = 0;
      b.message = `* ⚡ PHASE ${b.phase + 1} 각성!! (결의가 타올라 HP +25 회복 & 업보 정화!)`;
      b.state = 'message';
      b.nextStateAfterMsg = 'enemyTurn';
      return;
    }
    b.flashTimer = 0.22;
    b.state = 'victory';
    b.message = b.boss.victoryText;
    b.speech = '...잘 싸웠어.';
    b.speechShown = 0;
    return;
  }

  b.message = `* 명중!! ${b.boss.name}에게 ${baseDmg} 데미지!!`;
  b.speech = b.boss.quips[b.turnCount % b.boss.quips.length];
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
  b.message = `* [${it.name}]을(를) 먹었다! HP가 ${it.heal} 회복되었다!`;
  b.state = 'message';
  b.nextStateAfterMsg = 'enemyTurn';
}

export function executeAuSpare(b) {
  const canSpare = b.turnCount >= 4 || (b.phase === b.totalPhases - 1 && b.bossHp <= b.bossMaxHp * 0.4);
  if (canSpare) {
    auAudio.sfx('heal');
    b.state = 'spare';
    b.message = b.boss.spareText;
    b.speech = '...고마워.';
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
  b.blasters = [];
  b.slashes = [];
  b.wallWarnings = [];
  b.platforms = [];
  b.screenFlip = false;
  b.boxShrink = 0;
  b.slowTimer = 0;
  b.activeVial = null;
  b.inkSummon = null;
  b.dodgeMotion = null;
  b.spinWheel = null;
  b.errorPopups = [];
  b.reticles = [];
  b.dataStreams = [];
  b.spawnTimer = 0.2;
  b.patternStep = 0;

  const list =
    b.phase >= 2 && b.boss.patternsP3
      ? b.boss.patternsP3
      : b.phase >= 1
      ? b.boss.patternsP2
      : b.boss.patternsP1;
  const pat = list[(b.turnCount - 1) % list.length];
  b.patternId = pat;
  b.turnDuration = b.phase >= 2 ? 7.4 : b.phase >= 1 ? 6.6 : 5.8;
  b.turnTimer = b.turnDuration;

  const isBluePattern =
    pat === 'gravity_bone_hops' ||
    pat === 'gravity_slam_bones' ||
    pat === 'four_way_slam' ||
    pat === 'platform_bone_zone' ||
    pat === 'btt_bidirectional_platforms' ||
    pat === 'ulb_screen_flip';
  b.soul.mode = isBluePattern ? 'blue' : 'red';
  b.soul.gravDir = 'down';
  b.soul.x = b.box.x + b.box.w / 2;
  b.soul.y = (pat === 'platform_bone_zone' || pat === 'btt_bidirectional_platforms')
    ? b.box.y + b.box.h - 68
    : isBluePattern
    ? b.box.y + b.box.h - 18
    : b.box.y + b.box.h / 2;
  b.soul.vx = 0;
  b.soul.vy = 0;
  b.soul.onGround = isBluePattern && pat !== 'platform_bone_zone' && pat !== 'btt_bidirectional_platforms';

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
  if (pat === 'dusttrust_box_shrink' || pat === 'dustdust_shrinking_maze') {
    b.boxShrink = 0.12;
  }
  if (pat === 'ink_summon_sans') {
    // Authentic Ink!Sans Broomie Brush-Slam -> Ink Puddle -> Classic Sans Rise Intro!
    b.turnDuration = b.phase >= 1 ? 8.4 : 7.8;
    b.turnTimer = b.turnDuration;
    b.spawnTimer = 1.78;
    b.activeVial = { id: 'SUMMON', color: '#38bdf8', label: '🖌️💀 INK × CLASSIC SANS 소환 협공!!' };
    b.inkSummon = {
      t: 0,
      introDur: 1.72,
      slamPlayed: false,
      risePlayed: false,
      flashPlayed: false,
      splats: [],
    };
  }

  if (isBluePattern) {
    b.blackoutTimer = 0.13;
    auAudio.sfx('slam');
  } else if (pat !== 'ink_summon_sans' && b.turnCount % 2 === 1) {
    b.blackoutTimer = 0.11;
  }
}

function addBlaster(b, x, y, angle, color = '#ffffff', beamColor = '#38bdf8', width = 34, charge = 0.5) {
  auAudio.sfx('blasterCharge');
  b.attackPulse = Math.max(b.attackPulse || 0, 0.22);
  b.blasters.push({
    x,
    y,
    angle,
    color,
    beamColor,
    width: Math.max(22, Math.round(width * 0.88)),
    charge: Math.max(0.62, charge + 0.14),
    fire: 0.30,
    fired: false,
  });
}

function addSlashBeam(b, x1, y1, x2, y2, color = '#ef4444', width = 16) {
  auAudio.sfx('glitch');
  b.attackPulse = Math.max(b.attackPulse || 0, 0.22);
  b.slashes.push({
    x1,
    y1,
    x2,
    y2,
    color,
    width: Math.max(10, Math.round(width * 0.85)),
    warn: 0.58,
    active: 0.22,
  });
}

function spawnPatternTick(b) {
  const { x, y, w, h } = b.box;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const step = b.patternStep++;
  const spdMul = (b.phase >= 2 ? 1.18 : b.phase >= 1 ? 1.06 : 0.94) * (b.weakenNext ? 0.82 : 1.0);
  const boneSpd = spdMul * 1.68; // Blistering fast authentic Sans bone velocity!
  const pat = b.patternId;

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

  // ===== 4A. INK!SANS: CLASSIC SANS SUMMON CO-OP (RAPID CLASSIC BONES + INK BLASTERS + BROOMIE SPLASH!) =====
  if (pat === 'ink_summon_sans') {
    const mode = step % 3;
    // Summoned Classic Sans fires high-speed bones on EVERY tick!
    const fromRight = step % 2 === 0;
    if (mode === 1) {
      const isBlue = step % 4 === 1;
      b.projectiles.push({
        kind: 'bone',
        x: fromRight ? x + w + 12 : x - 14,
        y: y + 6,
        w: 14,
        h: h - 12,
        vx: (fromRight ? -1 : 1) * 230 * boneSpd,
        vy: 0,
        color: isBlue ? '#38bdf8' : '#fb923c',
        rule: isBlue ? 'blue' : 'orange',
      });
    } else {
      const bh = 38 + (step % 3) * 12;
      b.projectiles.push({
        kind: 'bone',
        x: fromRight ? x + w + 10 : x - 14,
        y: step % 4 < 2 ? y + h - bh : y,
        w: 14,
        h: bh,
        vx: (fromRight ? -1 : 1) * 245 * boneSpd,
        vy: 0,
        color: '#ffffff',
        rule: 'normal',
      });
    }

    if (mode === 0) {
      // Classic Sans Aimed Gaster Blaster (Cyan/White) + Ink Rainbow Paint Drops!
      const side = step % 2 === 0;
      const bx0 = side ? x - 34 : x + w + 34;
      const by0 = y + 26 + ((step * 41) % Math.max(24, h - 52));
      addBlaster(b, bx0, by0, Math.atan2(b.soul.y - by0, b.soul.x - bx0), '#ffffff', '#38bdf8', 30, 0.48);
      for (let k = -1; k <= 1; k++) {
        b.projectiles.push({
          kind: 'orb',
          x: cx + k * 56,
          y: y - 10,
          r: 7,
          vx: k * 34,
          vy: 175 * spdMul,
          color: k === 0 ? '#18181b' : '#38bdf8',
          rule: 'normal',
          inflictsSlow: k === 0,
        });
      }
    } else if (mode === 1) {
      const sy = y + 20 + ((step * 53) % Math.max(24, h - 40));
      addSlashBeam(b, x, sy, x + w, y + h - (sy - y), step % 2 === 0 ? '#ec4899' : '#facc15', 14);
    } else {
      // Twin Cross Ink × Classic Blasters (Ink Rainbow Left + Classic Cyan Right!)
      addBlaster(b, x + 28, y - 34, Math.atan2(h * 0.7, w * 0.45), '#ffffff', '#a855f7', 28, 0.5);
      addBlaster(b, x + w - 28, y - 34, Math.atan2(h * 0.7, -w * 0.45), '#ffffff', '#38bdf8', 28, 0.5);
    }
    b.spawnTimer = 0.42 / Math.sqrt(spdMul);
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
    addBlaster(b, bx, y - 34, aim, '#f8fafc', col, 32);
    b.spawnTimer = 0.72 / spdMul;
  } else if (pat === 'blaster_ring') {
    const ang = (step * 0.85) % (Math.PI * 2);
    const rx = cx + Math.cos(ang) * (w * 0.64);
    const ry = cy + Math.sin(ang) * (h * 0.68);
    addBlaster(b, rx, ry, ang + Math.PI, '#f8fafc', b.boss.accent, 30);
    b.spawnTimer = 0.64 / spdMul;
  } else if (pat === 'gaster_hand_lasers') {
    const horiz = step % 2 === 0;
    if (horiz) {
      const py = y + 24 + ((step * 47) % (h - 48));
      addBlaster(b, x - 34, py, 0, '#e2e8f0', '#38bdf8', 32);
    } else {
      const px = x + 28 + ((step * 61) % (w - 56));
      addBlaster(b, px, y - 34, Math.PI / 2, '#e2e8f0', '#a855f7', 32);
    }
    b.spawnTimer = 0.58 / spdMul;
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
  } else {
    b.spawnTimer = 0.7;
  }
}

function damageSoul(b, dmg) {
  if (b.soul.invuln > 0) return;
  const actual = Math.max(4, Math.round(dmg * 0.65 * (b.weakenNext ? 0.72 : 1.0)));
  b.playerHp = Math.max(0, b.playerHp - actual);
  if (b.boss.usesKarma) {
    b.karma = Math.min(Math.max(0, b.playerHp - 1), b.karma + 4);
  }
  // Fair, clearable invulnerability frames (prevents single blaster/bone multi-hit melting!)
  b.soul.invuln = b.boss.usesKarma ? 0.64 : 0.78;
  b.screenShake = 9;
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

export function updateAuBattle(b, keys, justPressed, dt) {
  b.time += dt;
  if (b.hurtFlash > 0) b.hurtFlash = Math.max(0, b.hurtFlash - dt);
  if (b.blackoutTimer > 0) b.blackoutTimer = Math.max(0, b.blackoutTimer - dt);
  if (b.flashTimer > 0) b.flashTimer = Math.max(0, b.flashTimer - dt);
  if (b.slamTimer > 0) b.slamTimer = Math.max(0, b.slamTimer - dt);
  if (b.attackPulse > 0) b.attackPulse = Math.max(0, b.attackPulse - dt);
  if (b.phaseCinematic) {
    b.phaseCinematic.timer -= dt;
    if (b.phaseCinematic.timer <= 0) b.phaseCinematic = null;
  }
  if (b.screenShake > 0) b.screenShake = Math.max(0, b.screenShake - dt * 28);
  if (b.dodgeMotion) {
    const dm = b.dodgeMotion;
    dm.t += dt;
    if (dm.mode === 'sidestep') {
      // Authentic Undertale Sans Sidestep: 0.05-0.28s smooth glide left -> 0.28-0.92s smug hold -> 0.92-1.28s smooth glide back!
      if (dm.t >= 0.04 && !dm.sfxPlayed) {
        dm.sfxPlayed = true;
        auAudio.sfx('dodge');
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
    // Keep Ink!Sans smoothly positioned on the left while Classic Sans rises on the right!
    const targetOffset = b.turnTimer < 0.45 ? 0 : -86;
    b.bossDodgeOffset += (targetOffset - b.bossDodgeOffset) * Math.min(1, dt * 10);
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

  // Authentic Undertale typewriter speech + per-boss voice blips!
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

  // Karma poison drain on Sans-types (balanced KR, never drops below 1 HP!)
  if (b.karma > 0 && b.state === 'enemyTurn') {
    const drain = Math.min(b.karma, dt * 2.6);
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

  // Move Soul (Red 8-way OR Authentic 4-Directional Blue Gravity + Moving Platforms!)
  const s = b.soul;
  if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
  const speed = b.slowTimer > 0 ? 165 : 245;
  const mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const my = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  const prevX = s.x;
  const prevY = s.y;

  if (s.mode === 'red') {
    const mag = Math.hypot(mx, my) || 1;
    s.x += (mx / mag) * speed * (mx !== 0 || my !== 0 ? 1 : 0) * dt;
    s.y += (my / mag) * speed * (mx !== 0 || my !== 0 ? 1 : 0) * dt;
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

  s.x = Math.max(b.box.x + 11, Math.min(b.box.x + b.box.w - 11, s.x));
  s.y = Math.max(b.box.y + 11, Math.min(b.box.y + b.box.h - 11, s.y));
  s.moving = Math.hypot(s.x - prevX, s.y - prevY) > 0.6;

  // Update Ink!Sans Broomie Brush-Slam -> Ink Puddle -> Classic Sans Summon Intro!
  if (b.inkSummon) {
    const sm = b.inkSummon;
    sm.t += dt;
    if (sm.t >= 0.24 && !sm.slamPlayed) {
      sm.slamPlayed = true;
      auAudio.sfx('slam');
      b.screenShake = 12;
      // Burst pixel ink splatter droplets radiating out of the puddle impact!
      for (let i = 0; i < 18; i++) {
        const ang = -Math.PI * 0.08 - (i / 17) * Math.PI * 0.84 + (Math.random() - 0.5) * 0.16;
        const sp = 75 + Math.random() * 145;
        sm.splats.push({
          x: (Math.random() - 0.5) * 26,
          y: 0,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 28,
          size: i % 3 === 0 ? 6 : 4,
          col: i % 5 === 0 ? '#38bdf8' : i % 4 === 0 ? '#ffffff' : '#09090b',
          life: 0.72 + Math.random() * 0.35,
          maxLife: 1.0,
        });
      }
    }
    if (sm.t >= 0.88 && !sm.risePlayed) {
      sm.risePlayed = true;
      auAudio.sfx('menuMove');
    }
    if (sm.t >= 1.38 && !sm.flashPlayed) {
      sm.flashPlayed = true;
      auAudio.sfx('blasterCharge');
      b.flashTimer = 0.14;
      b.screenShake = 6;
    }
    // Physics for ink splatter droplets
    for (const sp of sm.splats) {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 380 * dt;
      sp.life -= dt;
    }
    sm.splats = sm.splats.filter((sp) => sp.life > 0);
  }

  // Spawn bullets
  b.spawnTimer -= dt;
  if (b.spawnTimer <= 0 && b.turnTimer > 0.55) {
    spawnPatternTick(b);
  }

  // Update projectiles (with Error teleporting glitch bones, Nightmare homing slow orbs, Dream bouncing star bursts!)
  if (b.slowTimer > 0) b.slowTimer = Math.max(0, b.slowTimer - dt);
  const keepProj = [];
  const extraProj = [];
  for (const p of b.projectiles) {
    if (p.homing) {
      const ang = Math.atan2(s.y - p.y, s.x - p.x);
      p.vx += Math.cos(ang) * 240 * dt;
      p.vy += Math.sin(ang) * 240 * dt;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 155) { p.vx = (p.vx / sp) * 155; p.vy = (p.vy / sp) * 155; }
    }
    if (p.glitchShift) {
      p.shiftCd -= dt;
      if (p.shiftCd <= 0) {
        p.shiftCd = 0.38;
        p.y = Math.max(b.box.y + 8, Math.min(b.box.y + b.box.h - (p.h || 20) - 8, p.y + (Math.random() > 0.5 ? 24 : -24)));
        auAudio.sfx('glitch');
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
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
    } else {
      hit = Math.hypot(s.x - p.x, s.y - p.y) < (p.r || 7) + 4;
    }
    if (hit) {
      const blockedByRule = (p.rule === 'blue' && !s.moving) || (p.rule === 'orange' && s.moving);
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
      if (Math.hypot(s.x - rt.x, s.y - rt.y) < 18) damageSoul(b, b.boss.atk);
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

  // Update Gaster Blasters
  const keepBlasters = [];
  for (const bl of b.blasters) {
    if (bl.charge > 0) {
      bl.charge -= dt;
      if (bl.charge <= 0 && !bl.fired) {
        bl.fired = true;
        b.screenShake = 8;
        auAudio.sfx('blasterFire');
      }
      keepBlasters.push(bl);
    } else if (bl.fire > 0) {
      bl.fire -= dt;
      const ex = bl.x + Math.cos(bl.angle) * 900;
      const ey = bl.y + Math.sin(bl.angle) * 900;
      if (distToSegment(s.x, s.y, bl.x, bl.y, ex, ey) < bl.width * 0.38 + 4) {
        damageSoul(b, b.boss.atk + 2);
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

  // End enemy turn
  b.turnTimer -= dt;
  if (b.turnTimer <= 0 && b.state === 'enemyTurn') {
    b.weakenNext = false;
    b.screenFlip = false;
    b.boxShrink = 0;
    b.slowTimer = 0;
    b.activeVial = null;
    b.inkSummon = null;
    b.spinWheel = null;
    b.errorPopups = [];
    b.reticles = [];
    b.dataStreams = [];
    b.state = 'menu';
    b.speech = b.boss.quips[b.turnCount % b.boss.quips.length];
    b.speechShown = 0;
    b.message = `* ${b.boss.name}의 다음 움직임을 주시하고 있다... (턴 ${b.turnCount})`;
  }
}

export function renderAuBattle(ctx, b, vw, vh) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (b.screenFlip && b.state === 'enemyTurn') {
    // Authentic Last Breath Phase 2 180° Screen Flip!
    ctx.translate(vw / 2, vh / 2);
    ctx.rotate(Math.PI);
    ctx.translate(-vw / 2, -vh / 2);
  }
  if (b.screenShake > 0.2) {
    ctx.translate(Math.round((Math.random() - 0.5) * b.screenShake), Math.round((Math.random() - 0.5) * b.screenShake));
  }

  // Authentic Undertale PURE JET-BLACK (#000000) Battle Backdrop!
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, vw, vh);

  // Authentic Undertale Blackout Cut-In Blink! (Instant pitch-black snap!)
  if (b.blackoutTimer > 0) {
    ctx.restore();
    return;
  }

  // Dramatic Phase Transition Centered Undertale Monologue Cutscene (pixel-wrapped, never clips!)
  if (b.phaseCinematic) {
    const bossCx = Math.round(vw / 2);
    const bossCy = Math.round(vh * 0.34);
    drawAuBossSprite(ctx, b.boss.id, bossCx, bossCy, vw < 500 ? 0.85 : 1.15, b.time, b.phase, false, 0, null);
    const cineFont = vw < 500 ? 12 : 16;
    ctx.font = `bold ${cineFont}px 'Galmuri11', 'DungGeunMo', monospace`;
    ctx.textAlign = 'center';
    const lines = wrapPixelLines(ctx, b.phaseCinematic.text || '', vw - 44);
    const lineGap = vw < 500 ? 22 : 27;
    lines.forEach((ln, idx) => {
      ctx.fillStyle = ln.startsWith('[') ? b.boss.accent : '#ffffff';
      ctx.fillText(ln, vw / 2, Math.round(vh * 0.58) + idx * lineGap);
    });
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

  drawAuBossSprite(ctx, b.boss.id, bossCx, bossCy, bossScale, b.time, b.phase, b.hurtFlash > 0, b.bossDodgeOffset, animState);

  // Authentic Raised Pixel Guard Weapon during Weapon-Parry Block (Disbelief Bone / Ink Broomie / Dusttrust Twin Swords / Last Breath Cracked Bone!)
  if (b.dodgeMotion && b.dodgeMotion.mode !== 'sidestep') {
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

  // ===== AUTHENTIC INK!SANS BROOMIE BRUSH-SLAM -> INK PUDDLE -> CLASSIC SANS SUMMON INTRO =====
  if (b.inkSummon && b.state === 'enemyTurn') {
    const sm = b.inkSummon;
    const t = sm.t;
    const summonX = bossCx + Math.round(92 * bossScale);
    const puddleY = bossCy + Math.round(76 * bossScale);
    const fadeOut = b.turnTimer < 0.48 ? Math.max(0, b.turnTimer / 0.48) : 1;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Expanding Pixel Ink Puddle (back half)
    if (t >= 0.20) {
      const openP = Math.min(1, (t - 0.20) / 0.22);
      const easeOpen = 1 - Math.pow(1 - openP, 3);
      const pw = Math.round(58 * bossScale * easeOpen * fadeOut);
      const ph = Math.round(14 * bossScale * easeOpen * fadeOut);
      if (pw > 3) {
        // Stepped pixel oval puddle (white outline + glossy pitch-black ink + cyan rim)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(summonX - pw - 3, puddleY - Math.round(ph * 0.5) - 2, (pw + 3) * 2, ph + 4);
        ctx.fillRect(summonX - Math.round(pw * 0.78), puddleY - Math.round(ph * 0.82) - 2, Math.round(pw * 1.56), Math.round(ph * 1.64) + 4);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(summonX - pw, puddleY - Math.round(ph * 0.5), pw * 2, ph);
        ctx.fillRect(summonX - Math.round(pw * 0.75), puddleY - Math.round(ph * 0.78), Math.round(pw * 1.5), Math.round(ph * 1.56));
        // Pulsing cyan/white concentric pixel ripple ring
        const ripPhase = (b.time * 2.2) % 1;
        const rw = Math.round(pw * (0.35 + ripPhase * 0.62));
        const rh = Math.max(2, Math.round(ph * (0.35 + ripPhase * 0.62)));
        ctx.strokeStyle = ripPhase < 0.5 ? '#38bdf8' : '#ffffff';
        ctx.lineWidth = 2;
        ctx.globalAlpha = (1 - ripPhase) * 0.85 * fadeOut;
        ctx.strokeRect(summonX - rw, puddleY - Math.round(rh * 0.5), rw * 2, rh);
        ctx.globalAlpha = 1;
      }

      // Bubbling pixel ink bubbles during pre-rise buildup (0.38s - 1.25s)
      if (t >= 0.36 && t <= 1.35) {
        for (let i = 0; i < 6; i++) {
          const bCycle = (t * 2.6 + i * 0.37) % 1;
          const bxOff = Math.round(Math.sin(i * 2.1) * 34 * bossScale);
          const byOff = -Math.round(bCycle * 26 * bossScale);
          const bSize = bCycle > 0.75 ? 4 : 6;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(summonX + bxOff - 1, puddleY + byOff - 1, bSize + 2, bSize + 2);
          ctx.fillStyle = i % 2 === 0 ? '#09090b' : '#38bdf8';
          ctx.fillRect(summonX + bxOff, puddleY + byOff, bSize, bSize);
        }
      }
    }

    // 2. Classic Sans Smoothly Rising Out of the Ink Puddle (clipped cleanly at puddleY!)
    if (t >= 0.86 && fadeOut > 0.02) {
      const rawRise = Math.min(1, (t - 0.86) / 0.50);
      const easeRise = 1 - Math.pow(1 - rawRise, 3);
      const riseFactor = easeRise * fadeOut;
      const sansY = bossCy + Math.round((1 - riseFactor) * 124 * bossScale);

      ctx.save();
      ctx.beginPath();
      ctx.rect(summonX - 100, 0, 200, puddleY + 2);
      ctx.clip();
      drawAuBossSprite(ctx, 'classic', summonX, sansY, bossScale, b.time, 0, false, 0);

      // Dripping pixel ink drops trickling off Classic Sans as he rises!
      if (t <= 1.65) {
        const dripAlpha = Math.max(0, 1 - Math.max(0, t - 1.2) / 0.45);
        ctx.globalAlpha = dripAlpha;
        for (let d = 0; d < 7; d++) {
          const dx = summonX + Math.round((d - 3) * 13 * bossScale);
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

      // Foreground ink puddle lip overlapping Classic Sans's slippers
      const lipW = Math.round(54 * bossScale * fadeOut);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(summonX - lipW, puddleY + 1, lipW * 2, 5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(summonX - Math.round(lipW * 0.8), puddleY + 1, Math.round(lipW * 1.6), 2);
    }

    // 3. Giant Pixel Paintbrush "Broomie" Wide Downward Slam Arc (0.00s - 0.54s)
    if (t < 0.54) {
      let ang;
      let alpha = 1;
      if (t < 0.24) {
        const p = t / 0.24;
        // Ease-in rapid slam sweep from raised overhead down onto the ink puddle
        ang = -1.55 + (p * p) * 2.08;
      } else if (t < 0.36) {
        const bounce = Math.sin(((t - 0.24) / 0.12) * Math.PI) * 0.10;
        ang = 0.53 - bounce;
      } else {
        const p = (t - 0.36) / 0.18;
        ang = 0.53 - p * 1.15;
        alpha = Math.max(0, 1 - p);
      }
      const pivotX = bossCx + b.bossDodgeOffset + Math.round(14 * bossScale);
      const pivotY = bossCy + Math.round(6 * bossScale);
      const brushLen = Math.round(132 * bossScale);

      ctx.save();
      ctx.globalAlpha = alpha;
      // Motion-smear ink arc during the downward swing!
      if (t >= 0.08 && t <= 0.30) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, brushLen * 0.88, -1.25, Math.min(0.56, ang));
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.translate(pivotX, pivotY);
      ctx.rotate(ang);
      // Giant Broomie Wooden Handle (with crisp Undertale white outline)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-16, -7, brushLen - 16, 14);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-14, -5, brushLen - 20, 10);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-12, -3, brushLen - 24, 4);
      // Silver Ferrule Collar
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(brushLen - 34, -9, 14, 18);
      ctx.fillStyle = '#52525b';
      ctx.fillRect(brushLen - 32, -7, 10, 14);
      // Giant Ink-Soaked Bristles (pitch black with crisp white pixel rim + rainbow/cyan tip!)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(brushLen - 20, -14, 28, 28);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(brushLen - 18, -11, 24, 22);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(brushLen - 4, -10, 10, 20);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(brushLen + 2, -6, 6, 12);
      ctx.restore();
    }

    // 4. Flying Pixel Ink Splatter Droplets
    for (const sp of sm.splats) {
      const sx = Math.round(summonX + sp.x);
      const sy = Math.round(puddleY + sp.y);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 1, sy - 1, sp.size + 2, sp.size + 2);
      ctx.fillStyle = sp.col;
      ctx.fillRect(sx, sy, sp.size, sp.size);
    }

    // 5. Classic Sans Left-Eye Cyan-Yellow Pixel Glint Starburst (1.38s - 1.95s)
    if (t >= 1.38 && t <= 1.95) {
      const gp = 1 - (t - 1.38) / 0.57;
      const eyeX = summonX + Math.round(10 * bossScale);
      const eyeY = bossCy - Math.round(30 * bossScale);
      const arm = Math.round((26 + Math.sin(gp * Math.PI) * 18) * bossScale * gp);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(eyeX - arm, eyeY - 2, arm * 2, 5);
      ctx.fillRect(eyeX - 2, eyeY - arm, 5, arm * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(eyeX - Math.round(arm * 0.55), eyeY - 1, Math.round(arm * 1.1), 3);
      ctx.fillRect(eyeX - 1, eyeY - Math.round(arm * 0.55), 3, Math.round(arm * 1.1));
    }

    // 6. Brief Authentic Pixel Summon Callouts (Ink -> Classic Sans!)
    if (vw >= 560) {
      if (t >= 0.32 && t < 1.30) {
        const bx1 = Math.max(12, bossCx - 210);
        const by1 = Math.max(98, bossCy - 72);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx1, by1, 152, 34);
        ctx.fillRect(bx1 + 152, by1 + 12, 6, 8);
        ctx.fillStyle = '#000000';
        ctx.font = "bold 11px 'Galmuri11', 'DungGeunMo', monospace";
        ctx.textAlign = 'left';
        ctx.fillText('브루미로 친구 소환!!', bx1 + 10, by1 + 21);
      } else if (t >= 1.38 && t < 2.45) {
        const bx2 = Math.min(vw - 166, summonX + 68);
        const by2 = Math.max(98, bossCy - 66);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx2, by2, 152, 34);
        ctx.fillRect(bx2 - 6, by2 + 12, 6, 8);
        ctx.fillStyle = '#000000';
        ctx.font = "bold 11px 'Galmuri11', 'DungGeunMo', monospace";
        ctx.textAlign = 'left';
        ctx.fillText('헤헤, 불러서 와줬어.', bx2 + 10, by2 + 21);
      }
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
  ctx.fillText(`${b.boss.name} [PHASE ${b.phase + 1}/${b.totalPhases}]`, barX + 6, barY + 15);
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
      const dmgLabel = b.slashFx.dodged ? 'MISS' : `${b.slashFx.dmg}`;

      if (isGuard) {
        ctx.font = "bold 12px 'Galmuri11', 'DungGeunMo', monospace";
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#000000';
        ctx.strokeText('GUARD!', bossCx, baseY - 26);
        ctx.fillStyle = '#fef08a';
        ctx.fillText('GUARD!', bossCx, baseY - 26);
      }

      // Authentic Undertale thick black-bordered silver/white blocky MISS (or red damage!)
      ctx.font = "900 32px 'Galmuri11', 'DungGeunMo', monospace";
      ctx.lineWidth = 6;
      ctx.lineJoin = 'miter';
      ctx.strokeStyle = '#000000';
      ctx.strokeText(dmgLabel, bossCx, baseY);
      ctx.fillStyle = b.slashFx.dodged ? '#d4d4d8' : '#ff1e1e';
      ctx.fillText(dmgLabel, bossCx, baseY);
      // Crisp top highlight bevel for Undertale pixel damage/MISS font authenticity!
      if (b.slashFx.dodged) {
        ctx.fillStyle = '#ffffff';
        ctx.fillText(dmgLabel, bossCx, baseY - 1);
      }
    }
    ctx.restore();
  }

  // Authentic Crisp Undertale Pixel Speech Bubble (Auto-Sized, Pixel-Exact Wrapping, ZERO Clipping/Overflow!)
  if ((b.state === 'menu' || b.state === 'message') && b.speech) {
    ctx.save();
    const fontSize = vw < 620 ? 10 : 11;
    const lineH = vw < 620 ? 14 : 16;
    ctx.font = `bold ${fontSize}px 'Galmuri11', 'DungGeunMo', monospace`;
    ctx.textAlign = 'left';

    const fullText = String(b.speech);
    const typedLen = Math.floor(b.speechShown || 0);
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

    // Crisp Pixel Bones, Orbs & Stars!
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

    // 100% 8-Bit Pixel Soul Heart (Red / Blue Gravity!)
    const s = b.soul;
    const blink = s.invuln > 0 && Math.floor(b.time * 20) % 2 === 0;
    if (!blink) {
      drawPixelHeart(ctx, s.x, s.y, s.mode === 'blue' ? '#003cff' : '#ff0000', 2);
    }
    ctx.restore();

    // 100% Pixel-Art Gaster Blasters (Jaws snap open on fire!)
    for (const bl of b.blasters) {
      ctx.save();
      ctx.translate(bl.x, bl.y);
      ctx.rotate(bl.angle);
      if (bl.charge > 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(740, 0);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      } else if (bl.fire > 0) {
        ctx.fillStyle = bl.beamColor;
        ctx.fillRect(14, -bl.width / 2, 780, bl.width);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(14, -bl.width * 0.28, 780, bl.width * 0.56);
      }
      ctx.restore();
      drawPixelBlaster(ctx, bl.x, bl.y, bl.angle, bl.charge <= 0 && bl.fire > 0, bl.beamColor);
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

    // Active Gimmick Status Badge above Battle Box (Ink Vial / Screen Flip / Nightmare Slow!)
    if (b.activeVial || b.screenFlip || b.slowTimer > 0) {
      ctx.font = "bold 11px 'Galmuri11', monospace";
      ctx.textAlign = 'center';
      ctx.fillStyle = b.activeVial ? b.activeVial.color : b.screenFlip ? '#38bdf8' : '#06b6d4';
      const badge = b.activeVial
        ? b.activeVial.label
        : b.screenFlip
        ? '🔄 [LAST BREATH] 화면 180° 반전 중!!'
        : '🌑 [NIGHTMARE] 부정의 저주 — 이동 감속!';
      ctx.fillText(badge, bx + bw / 2, by - 16);
    }

    // Crisp turn timer bar above battle box
    const pct = Math.max(0, b.turnTimer / Math.max(0.1, b.turnDuration));
    ctx.fillStyle = '#27272a';
    ctx.fillRect(bx, by - 9, bw, 4);
    ctx.fillStyle = b.soul.mode === 'blue' ? '#38bdf8' : '#ffffff';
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

  // White screen impact flash overlay
  if (b.flashTimer > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, b.flashTimer * 3.5)})`;
    ctx.fillRect(0, 0, vw, vh);
  }

  ctx.restore();
}
