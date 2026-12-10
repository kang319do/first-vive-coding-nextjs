/**
 * AU 샌즈 멀티버스 보스전 전용 60fps 탄막 전투 엔진
 * - 붉은 영혼(자유 8방향) + 파란 영혼(중력 점프 & 바닥 강타)
 * - 흰색 / 파란색(멈추면 무피해!) / 주황색(움직이면 무피해!) / 진홍·보라·황금 탄막
 * - 가스터 블래스터(조준·충전·레이저), 뼈 파도, 중력 강타, 브루미 잉크, 꼭두각시 실, 쌍검 교차참, 촉수 강타, 황금 화살, 디스코 빔 등 18종 패턴!
 */

import { AU_ENTRANCE_SCENES, AU_ITEMS } from './auBossData';
import { auAudio } from './auAudio';
import { drawAuBossSprite, drawPixelBlaster, drawPixelHeart } from './auSprites';

// Bosses that completely DELETE ALL 4 UI buttons (FIGHT · ACT · ITEM · MERCY) like iconic YouTube AU fights!
export const ALL_BUTTON_DELETE_IDS = new Set(['bad_time_trio', 'error', 'fatal_error', 'error404', 'hacker', 'last_breath', 'cross']);

export function createAuBattle(boss) {
  const items = AU_ITEMS.map((it) => ({ ...it }));
  const scene = AU_ENTRANCE_SCENES[boss.id] || {
    stage: 'judgement_hall',
    tag: boss.enName,
    lines: boss.phaseDialog[0] || '',
    dur: 3.4,
  };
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
    // Authentic Undertale dramatic entrance & phase cinematics!
    blackoutTimer: 0.12,
    flashTimer: 0,
    introCinematic: {
      stage: scene.stage,
      tag: scene.tag,
      beats: scene.beats || [{ at: 0, text: scene.lines }],
      beatIdx: 0,
      lines: (scene.beats && scene.beats[0]?.text) || scene.lines,
      t: 0,
      dur: scene.dur,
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
    eCreateLeft: 4,
    eSparkleTimer: 0,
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
    inkSummon: null, // Ink!Sans Broomie Brush-Slam -> Multi-AU Ink Puddles -> Dual AU Sans Summon Army!
    timeFreeze: 0, // Hacker!Sans Time-Pause Freeze!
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

export function createAuEmergencyAttack(b) {
  if (!b || b.state !== 'menu') return false;
  if (!b.brokenButtons?.fight) return false;
  auAudio.sfx('createItem');
  b.eSparkleTimer = 0.72;
  b.flashTimer = 0.14;
  b.speech = '뭐?! 삭제한 [FIGHT] 버튼을\n결의의 힘으로 다시 만들어냈다고?!';
  b.speechShown = 0;
  startAuAttackBar(b);
  return true;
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
    else if (b.boss.id === 'hacker') guardType = 'guard_firewall';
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
      hacker: b.dodgesLeft === 0 ? '[FIREWALL: 15%] ...꽤 매운 공격이네.' : '[BLOCKED_BY_FIREWALL]\n그 공격은 코드로 무효화했어.',
      cross: b.dodgesLeft === 0 ? '크윽... 거대 나이프가 밀리다니!' : '[OVERWRITE] 그 공격은\n이미 덮어씌워 무효화했어!',
      killer: b.dodgesLeft === 0 ? '헤헤... 꽤 날카로운데?' : '느려, 느려!! 단검으로\n가볍게 튕겨냈다고!',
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
      const stage = AU_ENTRANCE_SCENES[b.boss.id]?.stage || 'judgement_hall';
      b.phaseCinematic = { text: cineText, timer: 2.8, maxTimer: 2.8, stage };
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

export function createAuEmergencyItem(b) {
  if (!b || b.state !== 'menu') return false;
  if (!b.brokenButtons?.item && !b.brokenButtons?.act) return false;
  if (b.eCreateLeft <= 0) return false;
  b.eCreateLeft -= 1;
  const heal = 38;
  b.playerHp = Math.min(b.playerMaxHp, b.playerHp + heal);
  b.karma = 0;
  b.eSparkleTimer = 0.85;
  b.flashTimer = 0.10;
  auAudio.sfx('createItem');
  b.speech = '뭐?! 버튼이 부서졌는데\n직접 아이템을 만들어낸다고?!';
  b.speechShown = 0;
  b.message = `* ✨ [E] 결의의 힘으로 [결의의 조각]을 만들어 먹었다! HP가 ${heal} 회복되었다! (남은 생성: ${b.eCreateLeft}회)`;
  b.state = 'message';
  b.nextStateAfterMsg = 'enemyTurn';
  return true;
}

export function isSansNoMercyBoss(bossId) {
  return bossId !== 'disbelief';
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
  b.timeFreeze = 0;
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
    pat === 'sans_opening_combo' ||
    pat === 'btt_opening_triple' ||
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

function addBlaster(b, x, y, angle, color = '#ffffff', beamColor = '#38bdf8', width = 34, charge = 0.5) {
  auAudio.sfx('blasterCharge');
  b.attackPulse = Math.max(b.attackPulse || 0, 0.22);
  // Blistering fast Undertale Gaster Blaster swoop-in spin + rapid charge + high-speed recoil kickback!
  const fastCharge = Math.max(0.32, Math.min(0.46, charge * 0.72));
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
    enterDur: 0.16,
    recoil: 0,
    color,
    beamColor,
    width: Math.max(24, Math.round(width * 0.92)),
    charge: fastCharge,
    maxCharge: fastCharge,
    fire: 0.26,
    maxFire: 0.26,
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
      b.soul.mode = 'red';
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
      b.soul.mode = 'red';
      b.projectiles.push({ kind: 'bone', x: x - 14, y: y + 6, w: 14, h: h - 12, vx: 235 * boneSpd, vy: 0, color: '#fb923c', rule: 'orange' });
      b.projectiles.push({ kind: 'bone', x: x + w + 14, y: y + 6, w: 14, h: h - 12, vx: -235 * boneSpd, vy: 0, color: '#38bdf8', rule: 'blue' });
      b.spawnTimer = 0.55;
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

    // Co-op Gaster Blasters & Ink Broomie Slash Beams!
    if (step % 2 === 0) {
      const bx0 = fromRight ? x + w + 34 : x - 34;
      const by0 = y + 26 + ((step * 41) % Math.max(24, h - 52));
      addBlaster(b, bx0, by0, Math.atan2(b.soul.y - by0, b.soul.x - bx0), '#ffffff', activeAlly.accent, 28, 0.50);
    } else if (step % 3 === 1) {
      const sy = y + 20 + ((step * 53) % Math.max(24, h - 40));
      addSlashBeam(b, x, sy, x + w, y + h - (sy - y), activeAlly.accent, 14);
    }
    b.spawnTimer = 0.40 / Math.sqrt(spdMul);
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

  // ===== 4C. CROSS!SANS (X-TALE): GIANT X-KNIFE OVERWRITE SLASHES + HIGH-SPEED BONES =====
  if (pat === 'cross_overwrite_slash') {
    if (step % 3 === 0) {
      // Giant X-Event Cross Knife Slashes!
      addSlashBeam(b, x, y, x + w, y + h, '#ef4444', 18);
      addSlashBeam(b, x + w, y, x, y + h, '#ffffff', 16);
      b.activeVial = { id: 'OVERWRITE', color: '#a855f7', label: '⚔️ [CROSS: OVERWRITE] X-나이프 참격!!' };
    } else {
      const fromRight = step % 2 === 0;
      b.projectiles.push({
        kind: 'bone',
        x: fromRight ? x + w + 14 : x - 14,
        y: y + 10 + ((step * 43) % Math.max(24, h - 56)),
        w: 14,
        h: 46,
        vx: (fromRight ? -1 : 1) * 260 * boneSpd,
        vy: 0,
        color: step % 2 === 0 ? '#ef4444' : '#ffffff',
        rule: step % 4 === 1 ? 'orange' : 'normal',
      });
    }
    b.spawnTimer = 0.38 / Math.sqrt(spdMul);
    return;
  }

  // ===== 4D. KILLER!SANS: TRACKING CRIMSON TARGET RETICLES + KNIFE BEAMS + FAST BONES =====
  if (pat === 'killer_target_knives') {
    b.reticles.push({ x: b.soul.x, y: b.soul.y, warn: 0.54, fired: false });
    const fromLeft = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: fromLeft ? x - 14 : x + w + 14,
      y: y + h - 48,
      w: 14,
      h: 48,
      vx: (fromLeft ? 1 : -1) * 255 * boneSpd,
      vy: 0,
      color: '#dc2626',
      rule: 'normal',
    });
    if (step % 2 === 1) {
      addSlashBeam(b, x, b.soul.y, x + w, b.soul.y, '#dc2626', 15);
    }
    b.spawnTimer = 0.40 / Math.sqrt(spdMul);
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
    // Dust!Sans: Red/Blue Phantom Bones + Crimson Gaster Blasters!
    const fromL = step % 2 === 0;
    b.projectiles.push({
      kind: 'bone',
      x: fromL ? x - 14 : x + w + 14,
      y: y + 10 + ((step * 41) % Math.max(20, h - 58)),
      w: 13,
      h: 48,
      vx: (fromL ? 1 : -1) * 265 * boneSpd,
      vy: 0,
      color: step % 3 === 0 ? '#38bdf8' : '#ef4444',
      rule: step % 3 === 0 ? 'blue' : 'normal',
    });
    if (step % 3 === 0) {
      const bx0 = fromL ? x - 34 : x + w + 34;
      addBlaster(b, bx0, b.soul.y, fromL ? 0 : Math.PI, '#ffffff', '#ef4444', 28, 0.48);
    }
    b.spawnTimer = 0.36 / Math.sqrt(spdMul);
  } else if (pat === 'horror_cleaver_chop') {
    // Horror!Sans: Heavy Crimson Cleaver Chops + Jagged Floor Spikes!
    const sx = x + 22 + ((step * 71) % Math.max(30, w - 44));
    addSlashBeam(b, sx - 18, y - 10, sx + 18, y + h + 10, '#dc2626', 24);
    b.projectiles.push({
      kind: 'bone',
      x: step % 2 === 0 ? x - 12 : x + w + 12,
      y: y + h - 46,
      w: 14,
      h: 46,
      vx: (step % 2 === 0 ? 1 : -1) * 240 * boneSpd,
      vy: 0,
      color: '#dc2626',
      rule: 'normal',
    });
    b.spawnTimer = 0.5 / Math.sqrt(spdMul);
  } else if (pat === 'fell_crimson_blasters') {
    // Fell!Sans: Aggressive Crimson X-Blasters + Fast Red-Tipped Bones!
    if (step % 2 === 0) {
      addBlaster(b, x - 32, y - 28, Math.atan2(b.soul.y - (y - 28), b.soul.x - (x - 32)), '#ffffff', '#ef4444', 28, 0.46);
      addBlaster(b, x + w + 32, y - 28, Math.atan2(b.soul.y - (y - 28), b.soul.x - (x + w + 32)), '#ffffff', '#ef4444', 28, 0.46);
    }
    b.projectiles.push({
      kind: 'bone',
      x: step % 2 === 0 ? x - 14 : x + w + 14,
      y: y + 12,
      w: 13,
      h: h - 24,
      vx: (step % 2 === 0 ? 1 : -1) * 245 * boneSpd,
      vy: 0,
      color: step % 2 === 0 ? '#fb923c' : '#ef4444',
      rule: step % 2 === 0 ? 'orange' : 'normal',
    });
    b.spawnTimer = 0.46 / Math.sqrt(spdMul);
  } else if (pat === 'epic_bruh_blasters') {
    // Epic!Sans: Oversized Wide Royal-Purple Mega Blasters + Purple Energy Orbs!
    const ang = Math.atan2(b.soul.y - (y - 34), b.soul.x - cx);
    addBlaster(b, cx + (step % 2 === 0 ? -95 : 95), y - 34, ang, '#e9d5ff', '#a855f7', 38, 0.5);
    for (let k = 0; k < 4; k++) {
      const a = step * 0.5 + (k * Math.PI) / 2;
      b.projectiles.push({
        kind: 'orb',
        x: cx,
        y: y + 12,
        r: 7,
        vx: Math.cos(a) * 185 * spdMul,
        vy: Math.abs(Math.sin(a)) * 175 * spdMul + 55,
        color: '#a855f7',
        rule: 'normal',
      });
    }
    b.spawnTimer = 0.56 / Math.sqrt(spdMul);
  } else if (pat === 'error404_dark_blaster') {
    // Error!404: Electric-Blue Dark Blasters + Vertical God-Ray Beams + Blue Wires!
    const gx = x + 24 + ((step * 63) % Math.max(30, w - 48));
    addBlaster(b, gx, y - 36, Math.PI / 2, '#93c5fd', '#2563eb', 34, 0.46);
    if (step % 2 === 1) {
      const sy = y + 22 + ((step * 47) % Math.max(24, h - 44));
      addSlashBeam(b, x - 8, sy, x + w + 8, sy, '#3b82f6', 14);
    }
    b.spawnTimer = 0.44 / Math.sqrt(spdMul);
  } else if (pat === 'reaper_scythe_harvest') {
    // Reaper!Sans: Sweeping Crescent Scythe Slashes + Swirling Pale-Cyan Soul Orbs!
    const fromL = step % 2 === 0;
    addSlashBeam(b, fromL ? x - 8 : x + w + 8, y + 12, fromL ? x + w + 8 : x - 8, y + h - 12, '#7dd3fc', 20);
    for (let k = 0; k < 5; k++) {
      const a = step * 0.6 + (k * Math.PI * 2) / 5;
      b.projectiles.push({
        kind: 'orb',
        x: cx,
        y: y + 18,
        r: 7,
        vx: Math.cos(a) * 170 * spdMul,
        vy: Math.sin(a) * 170 * spdMul,
        color: k % 2 === 0 ? '#7dd3fc' : '#ffffff',
        rule: 'normal',
      });
    }
    b.spawnTimer = 0.54 / Math.sqrt(spdMul);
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

function maybeTriggerInstantButtonDelete(b) {
  // Bad Time Trio immediately shatters ALL 4 buttons right at the start of battle!
  if (b.boss.id === 'bad_time_trio' && !b.buttonsBrokenOnce) {
    b.buttonsBrokenOnce = true;
    b.buttonBreakCinematic = { t: 0, dur: 2.9, hitPlayed: false, shards: [], mode: 'delete_all' };
    auAudio.sfx('slash');
    auAudio.sfx('glitch');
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
    const isAll = b.buttonBreakCinematic.mode === 'delete_all';
    b.buttonBreakCinematic = null;
    b.brokenButtons = isAll
      ? { fight: true, act: true, item: true, mercy: true }
      : { fight: false, act: true, item: true, mercy: false };
    b.message = isAll
      ? '* 💀 적이 모든 버튼(FIGHT · ACT · ITEM · MERCY)을 완전히 삭제해버렸다!!\n* 🔥 [R] 키로 결의의 공격을, ✨ [E] 키로 결의의 회복 아이템을 만들어 반격하라!!'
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
  if (b.eSparkleTimer > 0) b.eSparkleTimer = Math.max(0, b.eSparkleTimer - dt);

  // Enemy Interaction-Button Shatter / ALL-BUTTON DELETE Cutscene Update!
  if (b.buttonBreakCinematic) {
    const bb = b.buttonBreakCinematic;
    const isAll = bb.mode === 'delete_all';
    bb.t += dt;
    if (!bb.hitPlayed && bb.t >= 0.62) {
      bb.hitPlayed = true;
      b.brokenButtons = isAll
        ? { fight: true, act: true, item: true, mercy: true }
        : { fight: false, act: true, item: true, mercy: false };
      auAudio.sfx('shatter');
      if (isAll) auAudio.sfx('glitch');
      b.screenShake = isAll ? 24 : 18;
      b.flashTimer = isAll ? 0.28 : 0.22;
      const count = isAll ? 48 : 28;
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.08 - Math.random() * Math.PI * 0.84;
        const sp = 140 + Math.random() * (isAll ? 320 : 260);
        const spreadX = isAll ? (Math.random() - 0.5) * 480 : (i % 2 === 0 ? -90 : 90) + (Math.random() - 0.5) * 90;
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
        : { fight: false, act: true, item: true, mercy: false };
      b.speech = isAll
        ? (b.boss.id === 'bad_time_trio'
          ? '파피루스: "시작하자마자 전부 박살냈지."\n클래식: "버튼 따윈 필요 없잖아?"\n차라: "이제 끝내주지."'
          : '[ ALL BUTTONS DELETED ]\nFIGHT도, MERCY도 전부 삭제했다!\n이제 네가 누를 버튼은 없어!!')
        : '상호작용 버튼 따윈 부숴버렸어!\n이제 도망칠 곳은 없어!!';
      b.speechShown = 0;
      b.message = isAll
        ? '* 💀 적이 모든 버튼(FIGHT · ACT · ITEM · MERCY)을 완전히 삭제해버렸다!!\n* 🔥 [R] 키로 결의의 공격을, ✨ [E] 키로 결의의 회복 아이템을 만들어 반격하라!!'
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
    }
    return;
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

  // Spawn bullets
  b.spawnTimer -= dt;
  if (b.spawnTimer <= 0 && b.turnTimer > 0.55) {
    spawnPatternTick(b);
  }

  // Update projectiles (paused mid-air while Hacker!Sans timeFreeze > 0!)
  if (b.slowTimer > 0) b.slowTimer = Math.max(0, b.slowTimer - dt);
  const keepProj = [];
  const extraProj = [];
  const projDt = b.timeFreeze > 0 ? 0 : dt;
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
      if (bl.charge <= 0 && !bl.fired) {
        bl.fired = true;
        b.screenShake = Math.max(b.screenShake, 10);
        auAudio.sfx('blasterFire');
      }
      keepBlasters.push(bl);
    } else if (bl.fire > 0) {
      bl.fire -= dt;
      // High-velocity Undertale recoil slide backward while firing!
      bl.recoil = (bl.recoil || 0) + 520 * dt;
      bl.x = bl.targetX - Math.cos(bl.targetAngle) * bl.recoil;
      bl.y = bl.targetY - Math.sin(bl.targetAngle) * bl.recoil;
      const ex = bl.x + Math.cos(bl.targetAngle) * 960;
      const ey = bl.y + Math.sin(bl.targetAngle) * 960;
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
    b.timeFreeze = 0;
    b.spinWheel = null;
    b.errorPopups = [];
    b.reticles = [];
    b.dataStreams = [];
    b.state = 'menu';
    if (!b.buttonsBrokenOnce && b.turnCount >= 2) {
      // Trigger Dramatic Undertale Button-Shatter (or ALL-DELETE for Error/Fatal/404/Hacker/LastBreath/Cross!) on Turn 2!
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
      b.speech = b.boss.quips[b.turnCount % b.boss.quips.length];
      b.speechShown = 0;
      b.message = `* ${b.boss.name}의 다음 움직임을 주시하고 있다... (턴 ${b.turnCount})`;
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

  if (['last_breath', 'disbelief', 'bad_time_trio', 'killer', 'fell', 'epic'].includes(bossId)) {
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
  } else if (bossId === 'swap' || bossId === 'fresh') {
    // Classic Authentic Undertale Retro Green Battle Grid (Swap) / 90s Neon Grid (Fresh)!
    const isFresh = bossId === 'fresh';
    ctx.fillStyle = isFresh ? '#0c041c' : '#021208';
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    drawUtGrid(isFresh ? '#ec4899' : '#22c55e', isCard ? 0.55 : 0.48, isCard ? 6 : 12, isCard ? 3 : 6);
    if (isFresh) {
      // Subtle animated 90s cyan horizontal VHS horizon bar
      const scanY = frameTop + ((Math.floor(t * 28)) % Math.max(10, frameH));
      ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
      ctx.fillRect(framePadX, scanY, frameW, isCard ? 4 : 8);
    } else {
      // Twinkling Undertale Snowdin starlight specks
      ctx.fillStyle = '#22d3ee';
      for (let i = 0; i < (isCard ? 8 : 16); i++) {
        const sx = framePadX + ((i * 73) % Math.max(20, frameW - 8)) + 4;
        const sy = frameTop + ((i * 41) % Math.max(20, frameH - 8)) + 4;
        ctx.globalAlpha = 0.3 + Math.sin(t * 4 + i) * 0.25;
        ctx.fillRect(sx, sy, 3, 3);
      }
      ctx.globalAlpha = 1;
    }
  } else if (bossId === 'ink') {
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
  } else if (bossId === 'error' || bossId === 'fatal_error' || bossId === 'error404') {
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
  } else if (['dust', 'dusttrust', 'dustdust', 'horror'].includes(bossId)) {
    // Snowdin Dark Pine Forest + Falling Dust/Snow + Crimson Eclipse Moon (Dustdust / Horror)!
    const isCrim = bossId === 'dustdust' || bossId === 'horror';
    const isPurple = bossId === 'dusttrust';
    const bg = ctx.createLinearGradient(0, frameTop, 0, frameTop + frameH);
    bg.addColorStop(0, isCrim ? '#220508' : isPurple ? '#1a0928' : '#0d111a');
    bg.addColorStop(1, '#040408');
    ctx.fillStyle = bg;
    ctx.fillRect(framePadX, frameTop, frameW, frameH);
    // Moon / Eclipse behind boss
    ctx.fillStyle = isCrim ? 'rgba(220, 38, 38, 0.26)' : isPurple ? 'rgba(168, 85, 247, 0.22)' : 'rgba(226, 232, 240, 0.16)';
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
  if (b.screenFlip && b.state === 'enemyTurn') {
    // Authentic Last Breath Phase 2 180° Screen Flip!
    ctx.translate(vw / 2, vh / 2);
    ctx.rotate(Math.PI);
    ctx.translate(-vw / 2, -vh / 2);
  }
  if (b.screenShake > 0.2) {
    ctx.translate(Math.round((Math.random() - 0.5) * b.screenShake), Math.round((Math.random() - 0.5) * b.screenShake));
  }

  // Authentic Undertale / Per-AU Battle Stage Backdrop (fades smoothly to pure #000000 around Battle Box!)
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

    if (drawAlpha > 0.02) {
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
      ctx.save();
      // 1. Diagonal Crimson Chest Slash Scar across Sans
      const slashP = Math.min(1, elapsed / 0.35);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(bossCx - 58, bossCy - 54);
      ctx.lineTo(bossCx - 58 + 116 * slashP, bossCy - 54 + 108 * slashP);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      // 2. Iconic '9999999' Blocky Undertale Damage Number bouncing above Sans (0.2s - 1.5s)
      if (elapsed >= 0.18 && elapsed < 1.55) {
        const hop = Math.sin(Math.min(1, (elapsed - 0.18) / 0.35) * Math.PI) * 28;
        ctx.font = "900 32px 'DungGeunMo', 'Galmuri11', monospace";
        ctx.textAlign = 'center';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#000000';
        ctx.strokeText('9999999', bossCx, Math.round(bossCy - 72 - hop));
        ctx.fillStyle = '#ff1e1e';
        ctx.fillText('9999999', bossCx, Math.round(bossCy - 72 - hop));
      }
      // 3. W.D. Gaster Hand Intervention & Wingdings (after 0.9s!)
      if (elapsed >= 0.85) {
        renderYouTubeCutsceneFx(ctx, 'gaster_whisper', b, vw, vh, bossCx, bossCy, sc, elapsed - 0.85);
      }
      ctx.restore();
    } else if (b.boss.id === 'cross') {
      renderYouTubeCutsceneFx(ctx, 'overwrite_press', b, vw, vh, bossCx, bossCy, sc, elapsed);
    } else if (b.boss.id === 'disbelief') {
      renderYouTubeCutsceneFx(ctx, 'disbelief_bone_slam', b, vw, vh, bossCx, bossCy, sc, elapsed);
    } else if (b.boss.id === 'bad_time_trio') {
      renderYouTubeCutsceneFx(ctx, 'trio_triple_flash', b, vw, vh, bossCx, bossCy, sc, elapsed);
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
        // Blinding pure-white hot core
        ctx.fillStyle = '#ffffff';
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
      drawPixelBlaster(ctx, bl.x, bl.y, bl.angle, bl.charge <= 0 && bl.fire > 0, bl.beamColor, chargeRatio);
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

    // Active Gimmick Status Badge above Battle Box (Ink Vial / Screen Flip / Hacker Time Freeze / Nightmare Slow!)
    if (b.timeFreeze > 0 || b.activeVial || b.screenFlip || b.slowTimer > 0) {
      ctx.font = "bold 11px 'Galmuri11', monospace";
      ctx.textAlign = 'center';
      ctx.fillStyle = b.timeFreeze > 0 ? '#4ade80' : b.activeVial ? b.activeVial.color : b.screenFlip ? '#38bdf8' : '#06b6d4';
      const badge = b.timeFreeze > 0
        ? '⏱️ [HACKER: TIME_PAUSE.exe] 탄막 시간 정지!!'
        : b.activeVial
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
