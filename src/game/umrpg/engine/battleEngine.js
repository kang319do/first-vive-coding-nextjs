/**
 * UMRPG 고퀄 업그레이드 전투 엔진 (8비트 폰트 · 자비 MERCY · 4종 회피 모드 · 3종 무기 공격 미니게임 · 부드러운 애니메이션)
 */

import { ENEMIES } from '../data/enemies';
import { ARMORS, CONSUMABLES, WEAPONS } from '../data/items';
import { BATTLE_SKILLS, PARTY_MEMBERS, matchSynergyCombo } from '../data/party';
import { RELIC_BY_ID } from '../data/relics';
import { GENOCIDE_IMMUNE_BOSSES, getMonsterStage, getPlayerRoute } from './saveManager';
import {
  drawEnemyBattleFx,
  drawEnemyExpressionOverlay,
  drawHeroWithExpression,
  drawPartyMemberSprite,
  drawPixelSprite,
} from '../sprites/pixelArt';
import { soundEngine } from '../audio/soundEngine';
import {
  drawEnemyAttackHazard,
  drawEnemyCastingAura,
  drawEnemyThemedLaser,
} from './enemyAttackArt';

export const BATTLE_BOX = { x: 245, y: 280, w: 630, h: 205 };

export function syncBattleBoxSize(w, h) {
  const safeW = Math.max(300, Math.round(w || 360));
  const safeH = Math.max(420, Math.round(h || 640));
  const bw = Math.min(640, Math.max(280, safeW - (safeW < 460 ? 22 : 56)));
  const bh = Math.min(215, Math.max(150, Math.round(safeH * 0.25)));
  const bx = Math.max(8, Math.round((safeW - bw) / 2));
  const by = Math.round(Math.max(safeH < 660 ? 245 : 295, Math.min(safeH - bh - 148, safeH * 0.49)));
  BATTLE_BOX.x = bx;
  BATTLE_BOX.y = by;
  BATTLE_BOX.w = bw;
  BATTLE_BOX.h = bh;
  return BATTLE_BOX;
}

const FONT_8BIT = "'Galmuri11', 'DungGeunMo', monospace";

const DUO_PARTNER_MAP = {
  clock: 'toaster',
  toaster: 'fridge_yeti',
  fridge_yeti: 'clock',
  bench: 'arcade_ghost',
  lantern: 'tv_spotlight',
  dummy: 'dumbbell',
  dumbbell: 'dummy',
  lab_syringe: 'lab_capsule',
  lab_capsule: 'arcade_ghost',
  tv_camera: 'tv_mic',
  tv_mic: 'tv_spotlight',
  tv_spotlight: 'arcade_ghost',
  arcade_ghost: 'tv_camera',
};

const DEFAULT_CMD_ORDER = ['fight', 'skill', 'act', 'item', 'relic', 'mercy'];

const FINAL_BOSS_META_HACKS = [
  {
    id: 'box_hack',
    title: '📦 전투 박스 좌표 조작!!',
    codeLine: '> BATTLE_BOX.x += sin(time * 2.1) * 44; // HACKED',
    desc: '최종보스가 게임의 [전투 박스]를 통째로 좌우로 흔든다!!',
    color: '#e879f9',
  },
  {
    id: 'lock_button',
    title: '🔒 UI 커맨드 버튼 해킹 잠금!!',
    codeLine: '> UI.disableButton("ITEM"); // 1턴간 사용 불가!',
    desc: '최종보스가 화면 아래 버튼 하나를 강제로 꺼버렸다!!',
    color: '#f43f5e',
  },
  {
    id: 'fake_load',
    title: '💾 세이브 파일 강제 되감기!!',
    codeLine: '> SAVE_MANAGER.loadSlot(1); // boss.hp += 26',
    desc: '최종보스가 세이브 데이터를 불러와 상처를 되감았다!! (+26 HP)',
    color: '#38bdf8',
  },
  {
    id: 'bar_glitch',
    title: '🎯 공격 타이밍 바 코드 변조!!',
    codeLine: '> ATTACK_BAR.injectGlitch({ midReverse: true });',
    desc: '다음 턴 공격 게이지 커서가 중간에 반대로 튄다!!',
    color: '#fde047',
  },
  {
    id: 'tp_hack',
    title: '🔋 HUD 변수 조작 (TP 강탈!!)',
    codeLine: '> playerState.tp = Math.max(0, tp - 16); // OVERRIDE',
    desc: '최종보스가 HUD의 TP 수치를 직접 16% 훔쳐갔다!!',
    color: '#fb923c',
  },
  {
    id: 'shuffle_ui',
    title: '🔀 UI 커맨드 버튼 순서 뒤섞기!!',
    codeLine: '> UI.commandButtons.shuffle(); // 4TH_WALL_BREACH',
    desc: '최종보스가 아래 커맨드 버튼 순서를 마음대로 뒤섞어 버렸다!!',
    color: '#c084fc',
  },
];

function buildShuffledCmdOrder(seed = 1) {
  const arr = [...DEFAULT_CMD_ORDER];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.abs((seed * 7 + i * 3 + 1) % (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Guarantee at least one visible move!
  if (arr.every((v, idx) => v === DEFAULT_CMD_ORDER[idx])) {
    [arr[0], arr[3]] = [arr[3], arr[0]];
  }
  return arr;
}

function triggerFinalBossMetaHack(battle, playerState, turnIndex) {
  if (!battle?.metaSystem?.enabled) return;
  const ms = battle.metaSystem;
  const hack = FINAL_BOSS_META_HACKS[turnIndex % FINAL_BOSS_META_HACKS.length];
  if (!hack) return;

  // Reset transient per-turn flags cleanly before applying the new hack
  ms.boxHackActive = false;
  ms.lockedCmd = null;
  ms.glitchFlash = 1.0;

  let codeLine = hack.codeLine;
  let desc = hack.desc;

  if (hack.id === 'box_hack') {
    ms.boxHackActive = true;
  } else if (hack.id === 'lock_button') {
    const lockPool = ['item', 'skill', 'relic'];
    const targetCmd = lockPool[turnIndex % lockPool.length];
    ms.lockedCmd = targetCmd;
    const labelMap = { item: 'ITEM', skill: 'SKILL', relic: 'RELIC' };
    codeLine = `> UI.disableButton("${labelMap[targetCmd]}"); // LOCKED 1 TURN`;
    desc = `최종보스가 [${labelMap[targetCmd]}] 버튼을 강제로 꺼버렸다!!`;
  } else if (hack.id === 'fake_load') {
    const heal = Math.min(26, Math.max(0, battle.enemy.maxHp - battle.enemy.hp));
    if (heal > 0) battle.enemy.hp += heal;
    desc = `최종보스가 [SAVE SLOT 1]을 강제 로드해 HP를 +${heal} 되감았다!!`;
  } else if (hack.id === 'bar_glitch') {
    ms.barGlitchActive = true;
  } else if (hack.id === 'tp_hack') {
    const stolen = Math.min(16, playerState.tp || 0);
    playerState.tp = Math.max(0, (playerState.tp || 0) - stolen);
    codeLine = `> playerState.tp -= ${stolen}; // VARIABLE HACKED`;
    desc = `최종보스가 게임 변수에 직접 접속해 TP를 ${stolen}% 탈취했다!!`;
  } else if (hack.id === 'shuffle_ui') {
    ms.cmdOrder = buildShuffledCmdOrder(turnIndex + 2);
  }

  ms.activeHack = {
    id: hack.id,
    title: hack.title,
    codeLine,
    desc,
    color: hack.color,
    life: 5.5,
  };
  battle.screenShake = 11;
  addFloatingText(battle, `💻 ${hack.title}`, 560, 78, hack.color);
  soundEngine.sfx('gravityFlip');
}

const BOSS_SIGNATURE_ACTIONS = [
  {
    id: 'charge',
    label: '⚡ 마력 과충전!!',
    color: '#fde047',
    apply: (b) => {
      b.enemy.curAtk += 1;
      b.bossActionMsg = '보스가 마력을 응축해 공격력이 소폭 상승했다!';
    },
  },
  {
    id: 'barrier',
    label: '🛡️ 마력 방벽 전개!!',
    color: '#38bdf8',
    apply: (b) => {
      b.enemy.curDef += 2;
      b.bossActionMsg = '마력 방벽이 둘러져 방어력이 올라갔다!';
    },
  },
  {
    id: 'repair',
    label: '🔧 긴급 자가 수복!!',
    color: '#4ade80',
    apply: (b) => {
      const healAmt = Math.min(18, Math.max(8, Math.round(b.enemy.maxHp * 0.03)));
      b.enemy.hp = Math.min(b.enemy.maxHp, b.enemy.hp + healAmt);
      b.bossActionMsg = `보스가 마력으로 체력을 +${healAmt} 회복했다!`;
    },
  },
  {
    id: 'pressure',
    label: '🌪️ 공간 압박 포효!!',
    color: '#e879f9',
    apply: (b) => {
      b.screenShake = 9;
      b.bossSpeedBoost = 1.07;
      b.bossActionMsg = '보스의 포효로 이번 턴 공격이 조금 빨라졌다!';
    },
  },
  {
    id: 'overheat',
    label: '🔓 에너지 과열! 빈틈 노출!',
    color: '#fb923c',
    apply: (b) => {
      b.enemy.curDef = Math.max(0, b.enemy.curDef - 3);
      b.bossActionMsg = '과열로 방어가 크게 낮아졌다! 다음 턴에 집중 공격 찬스!';
    },
  },
];

export function getRyunaMercyHint(battle) {
  if (!battle || !battle.enemy) return '✨ 류나: 상대를 잘 살피고 행동(ACT)을 써 보자!';
  const e = battle.enemy;
  if (e.isMirrorSelfForcedKill) {
    return '✨ 류나: 거울 속 괴물화된 너는 자비를 듣지 않는 것 같아... 끝까지 맞서 이겨내야 해!';
  }
  if (e.isScriptedDefeat) {
    return '✨ 류나: 지금 괴한의 마력은 너무 압도적이야... 끝까지 버텨서 기적을 기다리자!';
  }
  const sp = evaluateSpareStatus(battle);
  if (sp.canSpare) {
    return '✨ 류나: 지금이야!! 상대 마음이 완전히 열렸어! [💛 자비 → 정화]를 누르자!!';
  }
  const acts = Array.isArray(e.acts) ? e.acts : [];
  const bestCalmActs = acts.filter((a) => (a.calm || 0) > 0 && a.id !== 'check');
  if (e.spareConditions && Array.isArray(e.spareConditions.requiredActs) && e.spareConditions.requiredActs.length > 0) {
    const nextNeed = e.spareConditions.requiredActs.find((reqId) => !(battle.actCounts?.[reqId] > 0));
    const actObj = acts.find((a) => a.id === nextNeed);
    if (actObj) {
      return `✨ 류나: [💬 행동] 중 '${actObj.label}' 쪽을 시도해 보면 상대가 반응할 것 같아!`;
    }
    if ((e.spareConditions.minTurns || 0) > (battle.turn || 0)) {
      return '✨ 류나: 공격을 침착하게 몇 턴 더 버티면서 마음을 열면 자비로 정화할 수 있어!';
    }
  }
  if (bestCalmActs.length > 0) {
    const pick = bestCalmActs[Math.min(bestCalmActs.length - 1, (battle.turn || 0) % bestCalmActs.length)];
    return `✨ 류나: [💬 행동]에서 '${pick.label}' 처럼 상대를 진정시키는 행동을 반복하면 자비가 열릴 거야!`;
  }
  return '✨ 류나: 공격 대신 [💬 행동(ACT)]으로 대화하며 상대의 마음을 달래보자!';
}

export function createBattleState(enemyId, playerState, ambushId = null) {
  const baseTpl = ENEMIES[enemyId] || ENEMIES.clock;
  const route = getPlayerRoute(playerState);
  const isGenocide = route === 'genocide';
  const isGenocideBoss = isGenocide && (GENOCIDE_IMMUNE_BOSSES.includes(enemyId) || Boolean(baseTpl.isHiddenBoss));
  const isOneShotGenocide = isGenocide && !isGenocideBoss;

  const tpl = { ...baseTpl };
  const isBossTier = tpl.rank === 'boss' || tpl.rank === 'miniboss';
  if (isBossTier) {
    // Balanced, fair boss difficulty tuned to match the rebalanced party ATK!
    tpl.maxHp = Math.max(180, Math.round(tpl.maxHp * 0.68));
    tpl.atk = Math.max(5, Math.round(tpl.atk * 0.74));
    tpl.def = Math.max(1, Math.round(tpl.def * 0.7));
  }
  // Upgrade the 2 Unyielding Genocide Bosses into challenging-but-fair true boss battles!
  if (isGenocideBoss && enemyId === 'clockknight_boss') {
    tpl.name = '불멸의 시계탑 톱니 기사';
    tpl.trait = '불멸의 타임스톱 · 🟪 중력 반전';
    tpl.maxHp = 520;
    tpl.atk = 15;
    tpl.def = 5;
    tpl.spareThreshold = 999;
    tpl.spareConditions = null;
    tpl.introText = '★ 불멸의 시계탑 기사가 모든 물건의 의지를 짊어지고 일어섰다!! (몰살 루트 1차 보스!)';
  } else if (isGenocideBoss && enemyId === 'villain_ch4') {
    tpl.name = '최후의 심판자 마법 괴한';
    tpl.trait = '최후의 차원 심판 · 🟨 자유비행';
    tpl.maxHp = 580;
    tpl.atk = 18;
    tpl.def = 7;
    tpl.isScriptedDefeat = false; // Truly defeatable in Genocide Route!
    tpl.spareThreshold = 999;
    tpl.spareConditions = null;
    tpl.introText = '★ 최후의 심판자 마법 괴한이 전력을 다해 앞을 가로막는다!! (몰살 루트 최종 보스!)';
  } else if (isGenocideBoss && enemyId === 'ryuna_monster_boss') {
    tpl.name = '심판의 반괴 류나 (괴물 각성)';
    tpl.trait = '몰살 심판 · 🟪 중력 반전';
    tpl.maxHp = 640;
    tpl.atk = 17;
    tpl.def = 6;
    tpl.spareThreshold = 999;
    tpl.spareConditions = null;
    tpl.introText = '😈 "네가 모두를 부수고 왔어...!! 반괴인 내가 진짜 [괴물]이 되어서라도 여기서 너를 심판하겠다!!"';
    tpl.quotes = [
      '더 이상 네 동료가 아니야!! 괴물의 힘으로 널 멈추겠어!!',
      '네가 부순 모두의 분노가 내 뿔과 날개에 깃들어 있어!!',
      '자비 따윈 없어!! 반괴의 진정한 힘을 받아라!!',
      '크윽... 아직도 멈추지 않는 거냐...!!',
    ];
  } else if (route === 'pacifist' && enemyId === 'villain_ch4') {
    tpl.introText = '★ 납치범 마법 괴한이 차원 대마법을 쏟아붓는다! 10턴을 끝까지 버텨 모두의 마음이 닿게 하자!!';
  }

  // Regular enemies ALWAYS fight in a 2-enemy DUO!
  let partner = null;
  if (tpl.rank === 'normal' && !tpl.isTutorial) {
    const partnerId = DUO_PARTNER_MAP[enemyId] || enemyId;
    const pTpl = ENEMIES[partnerId] || baseTpl;
    const pMaxHp = Math.max(40, Math.round(pTpl.maxHp * 0.72));
    partner = {
      id: partnerId,
      name: partnerId === enemyId ? `${pTpl.name} B` : pTpl.name,
      sprite: pTpl.sprite,
      hp: pMaxHp,
      maxHp: pMaxHp,
      displayHp: pMaxHp,
      curDef: Math.max(0, (pTpl.def || 1) - 1),
      hurtTimer: 0,
      recoilY: 0,
      shakeX: 0,
      defeated: false,
      fireTimer: 1.15,
    };
  }

  const isSystemEnemy = Boolean(tpl.isFinalCh8Boss || tpl.metaSystemBoss);
  const isRyunaBoss = Boolean(tpl.isRyunaMonsterBoss || enemyId === 'ryuna_monster_boss');
  const rawParty = Array.isArray(playerState.party) && playerState.party.length ? [...playerState.party] : ['hero'];
  const glitchChaosMode = rawParty.includes('glitch');
  if (glitchChaosMode && !tpl.isScriptedDefeat) {
    // Secret Glitch Ally ERR-00: Difficulty explodes dramatically!
    tpl.maxHp = Math.round(tpl.maxHp * 1.48);
    tpl.atk = Math.round(tpl.atk * 1.65);
  }
  let activePartyOrder = rawParty;
  let heroExcludedBySystem = false;
  let guestKaiJoined = false;
  let introMessage = tpl.introText;
  if (glitchChaosMode) {
    introMessage = `${tpl.introText}\n⚠️ [ERR_0x00FF · 난이도 극한 폭주!] ERR-00의 오류로 적이 훨씬 강하고 빨라졌지만, 아군 화력이 폭주한다!!`;
  }

  // When Ryuna transforms into a Full Monster Boss, remove Ryuna ('mage') from the player's battle party!
  if (isRyunaBoss) {
    const withoutRyuna = rawParty.filter((id) => id !== 'mage');
    activePartyOrder = withoutRyuna.length > 0 ? withoutRyuna : ['hero'];
  } else if (isSystemEnemy) {
    // Game-System Enemies EXCLUDE Hero (리키)! Hero has NO idea this world is a game!
    heroExcludedBySystem = true;
    const nonHero = rawParty.filter((id) => id !== 'hero');
    if (nonHero.length === 0) {
      activePartyOrder = ['archer'];
      guestKaiJoined = true;
    } else {
      activePartyOrder = nonHero;
    }
    const kaiLine = activePartyOrder.includes('archer')
      ? '카이: "넌 몰라도 돼, 친구! 게임 시스템을 쓰는 적은 시스템을 아는 내가 패치해 줄게!"'
      : '류나: "리키! 넌 여기 끼면 위험해! 내가 대신 맞설게!"';
    introMessage = `${tpl.introText}\n🔒 [시스템 격리] 리키: "어?! 왜 나만 투명 벽에 갇혔어?! 게임이 뭔데?!"\n${kaiLine}`;
  }

  const isOmegaFlowey = Boolean(tpl.isOmegaFloweyStyle);
  const initialDodge = createInitialDodge(playerState);
  if (isOmegaFlowey) {
    initialDodge.mode = 'flight';
    initialDodge.patternId = 'omega_nightmare_wave';
    initialDodge.patternName = '📺 WAVE 1/6 · 가시 덩굴 & 눈알 악몽!';
    initialDodge.duration = 999;
    initialDodge.introDelay = 1.2;
  }

  return {
    ambushId,
    enemyId,
    route,
    isGenocideBoss,
    isOneShotGenocide,
    heroExcludedBySystem,
    guestKaiJoined,
    glitchChaosMode,
    isMirrorWorldBattle: playerState.roomId === 'ch7_mirror' || playerState.roomId === 'kai_mirror_grove',
    omega: isOmegaFlowey
      ? {
          active: true,
          wave: 0,
          totalWaves: 6,
          waveTimer: 0,
          waveDuration: 8.2,
          soulsFreed: 0,
          def: 999,
          soulRescuesLeft: 3,
          loadGlitchTimer: 0,
          loadGlitchText: '',
          beamTimer: 0,
          beamColor: '#fde047',
          soulHealTimer: 2.3,
          soulStrikeTimer: 4.0,
        }
      : null,
    asrielRefuseFlash: 0,
    enemy: {
      ...tpl,
      name: partner && partner.id === enemyId ? `${tpl.name} A` : tpl.name,
      hp: tpl.maxHp,
      displayHp: tpl.maxHp,
      curAtk: isBossTier ? tpl.atk : tpl.atk + 1,
      curDef: tpl.def,
      calm: 0,
      displayCalm: 0,
      phase2Triggered: false,
      hurtTimer: 0,
      recoilY: 0,
      shakeX: 0,
      mercyGlow: 0,
      quote: isOmegaFlowey
        ? '키히히!! 메뉴는 다 찢었다! 방향키로 피해 버텨봐라! 초록 영혼은 회복, 황금 영혼은 날 쏠 수 있을걸?!'
        : tpl.quotes[0],
    },
    partner,
    bossActionBanner: null,
    bossActionMsg: '',
    bossSpeedBoost: 1,
    metaSystem: {
      enabled: isSystemEnemy && !isOmegaFlowey,
      cmdOrder: isSystemEnemy ? buildShuffledCmdOrder(1) : [...DEFAULT_CMD_ORDER],
      lockedCmd: null,
      boxHackActive: false,
      boxOffsetX: 0,
      barGlitchActive: false,
      barGlitchedOnce: false,
      glitchFlash: isSystemEnemy ? 0.9 : 0,
      activeHack: isOmegaFlowey
        ? {
            id: 'omega_ui_destroyed',
            title: '📺 UI 메뉴 파괴 · 회피 전용 악몽!!',
            codeLine: '> UI.destroyMenus(); SAVE_FILE.hijack(); // Ω-MANA',
            desc: '오메가 마력 괴한이 모든 커맨드 버튼을 찢어버렸다! 피하며 6영혼의 반란을 기다려라!!',
            color: '#e11d48',
            life: 999,
          }
        : isSystemEnemy
        ? {
            id: 'shuffle_ui',
            title: '🔀 UI 해킹 & 리키 격리!!',
            codeLine: '> party.exclude("hero"); UI.shuffle(); // 4TH_WALL',
            desc: '시스템 적이 리키를 전투에서 제외하고 UI 버튼을 뒤섞었다!!',
            color: '#e879f9',
            life: 6.0,
          }
        : null,
    },
    turn: 0,
    actCounts: {},
    parryCount: 0,
    // Deltarune-Style Individual Party Member Command Queue!
    partyOrder: activePartyOrder,
    selectingIdx: 0,
    currentActorId: activePartyOrder[0] || 'hero',
    queuedActions: [],
    reservedTp: 0,
    execQueue: [],
    phase: isOmegaFlowey ? 'enemyTurn' : 'menu', // 'menu' | 'attackBar' | 'message' | 'enemyTurn' | 'victory' | 'defeat' | 'flee' | 'scriptedDefeat' | 'pacifistMiracle'
    subType: null, // 'act' | 'item' | 'relic' | 'mercy'
    message: introMessage,
    nextPhaseAfterMsg: 'menu',
    msgTimer: 0,
    // Attack minigame state ('precision' | 'combo3' | 'charge')
    attackStyle: 'precision',
    barPos: 0,
    barDir: 1,
    comboCursors: [],
    comboHits: 0,
    comboScore: 0,
    // Buffs / status
    atkBoostTurns: 0,
    defBoostTurns: 0,
    speedTurns: 0,
    slowTurns: 0,
    shieldHits: 0,
    // Dodge state
    dodge: initialDodge,
    // Smooth FX & Deltarune Party Action Animation!
    slashes: [],
    particles: [],
    actBubble: null,
    floatingTexts: [],
    partyAnim: null, // { type, timer, duration, actorId, hits, label }
    screenShake: 0,
    fadeIn: 1,
    resultKind: null,
  };
}

export function evaluateSpareStatus(battle) {
  if (!battle || !battle.enemy) {
    return { canSpare: false, items: [], progress: 0, isBossRule: false };
  }
  const enemy = battle.enemy;

  if (enemy.isMirrorSelfForcedKill) {
    return {
      canSpare: false,
      items: [{ label: '자비 불가 — 괴물화된 나를 직접 쓰러뜨려야 한다', done: false }],
      progress: 0,
      isBossRule: true,
    };
  }

  if (battle.isGenocideBoss) {
    return {
      canSpare: false,
      items: [{ label: '몰살 결전 — 자비 불가', done: false }],
      progress: 0,
      isBossRule: true,
    };
  }

  if (enemy.isScriptedDefeat) {
    const targetTurns = battle.route === 'pacifist' ? 16 : 12;
    const cur = Math.min(battle.turn, targetTurns);
    return {
      canSpare: false,
      items: [
        {
          label: battle.route === 'pacifist' ? `기적 버티기 (${cur}/${targetTurns}턴)` : `대마법 버티기 (${cur}/${targetTurns}턴)`,
          done: cur >= targetTurns,
        },
      ],
      progress: cur / targetTurns,
      isBossRule: true,
    };
  }

  if (enemy.spareConditions) {
    const cond = enemy.spareConditions;
    const items = [];
    if (cond.minTurns) {
      const cur = Math.min(battle.turn, cond.minTurns);
      items.push({ label: `${cond.minTurns}턴 버티기 (${cur}/${cond.minTurns})`, done: cur >= cond.minTurns });
    }
    if (cond.parries) {
      const cur = Math.min(battle.parryCount || 0, cond.parries);
      items.push({ label: `방패 가드 (${cur}/${cond.parries})`, done: cur >= cond.parries });
    }
    if (cond.acts) {
      for (const a of cond.acts) {
        const used = Math.min(battle.actCounts?.[a.id] || 0, a.count);
        items.push({ label: `${a.label} (${used}/${a.count})`, done: used >= a.count });
      }
    }
    const doneCount = items.filter((i) => i.done).length;
    return {
      canSpare: items.length > 0 && doneCount === items.length,
      items,
      progress: items.length > 0 ? doneCount / items.length : 0,
      isBossRule: true,
    };
  }

  const canSpare = enemy.calm >= enemy.spareThreshold || enemy.hp <= enemy.maxHp * 0.22;
  const progress = canSpare ? 1 : Math.min(1, enemy.calm / Math.max(1, enemy.spareThreshold));
  return { canSpare, items: [], progress, isBossRule: false };
}

function createInitialDodge(playerState) {
  const bx = BATTLE_BOX.x;
  const by = BATTLE_BOX.y;
  return {
    mode: 'jump', // 'jump' | 'flight' | 'shield' | 'gravity'
    patternId: null,
    patternName: '',
    time: 0,
    introDelay: 0,
    duration: 6.2,
    spawnTimer: 0,
    subTick: 0,
    modeBannerTimer: 0,
    windForceX: 0,
    gravityDir: 1, // 1 = down, -1 = ceiling!
    gravityFlipTimer: 2.3,
    shieldDir: 0, // 0=right, 1=down, 2=left, 3=up
    shieldFlash: 0,
    railIdx: 1, // 0=top, 1=mid, 2=bottom (Muffet-style 3-rail mode!)
    railZipFlash: 0,
    playerShots: [], // Yellow Soul Justice shots & Counter-deflected orbs!
    shootCd: 0,
    counterWindow: 0,
    counterCd: 0,
    platforms: [],
    hazards: [],
    lasers: [],
    particles: [],
    px: bx + BATTLE_BOX.w / 2 - 14,
    py: by + BATTLE_BOX.h - 42,
    pw: 28,
    ph: 36,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    squashX: 1,
    squashY: 1,
    jumpsLeft: playerState.relics.includes('doubleJump') ? 2 : 1,
    dashTimer: 0,
    dashCd: 0,
    dashDirX: 1,
    dashDirY: 0,
    invuln: 0,
    afterimages: [],
    animTimer: 0,
    // Special boss pattern state
    gimmick: {
      drumDir: 1,
      drumAngle: 0,
      reverseFlash: 0,
      suctionSurge: false,
      slotSymbols: ['🍒', '🍋', '💎'],
      slotBanner: '',
      pendulumAngle: 0,
      timeStopTimer: 0,
      timeStopCd: 2.0,
      safeZone: null,
      magnetOrb: null,
      stakes: [],
    },
  };
}

function addFloatingText(battle, text, x, y, color = '#fef08a') {
  battle.floatingTexts.push({ text, x, y, vy: -52, life: 1.15, color });
}

function spawnHitParticles(battle, x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 70 + Math.random() * 190;
    battle.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: 4 + Math.floor(Math.random() * 4),
      color,
      life: 0.45 + Math.random() * 0.3,
    });
  }
}

const ALL_ATTACK_STYLES = ['precision', 'combo3', 'charge', 'rhythm', 'mash', 'roulette'];
const ALL_DODGE_MODES = ['jump', 'flight', 'shield', 'gravity', 'shoot', 'rail', 'counter'];

function getMonsterVoicePrefix(battle) {
  const e = battle?.enemy || {};
  if (battle?.omega?.active || battle?.enemyId === 'omega_villain') return '키히히!!';
  if (e.isSystemEnemy || e.isHiddenBoss || battle?.metaSystem?.enabled) return '크크크...';
  if (e.rank === 'boss') return '하하하!';
  if (e.rank === 'miniboss') return '흥!';
  return '히히!';
}

function getMonsterDodgeExplanation(battle, mode) {
  if (battle?.omega?.active || mode === 'omega') {
    return '키히히!! 메뉴는 다 찢었다! 방향키로 피해 버텨봐라! 초록 영혼은 회복, 황금 영혼은 날 쏠 수 있을걸?!';
  }
  const p = getMonsterVoicePrefix(battle);
  const byMode = {
    jump: `${p} 바닥에 발을 붙이고 Space로 뛰어넘어 봐라! 공중에서 X로 대시도 해 보던가!!`,
    flight: `${p} 방향키(WASD)로 사방팔방 자유롭게 날아다니며 내 공격을 피해 보거라!!`,
    shield: `${p} 도망칠 순 없다! 방향키(WASD)로 4방향 방패를 돌려 날아오는 걸 전부 막아내 봐!!`,
    gravity: `${p} 천장과 바닥으로 중력을 뒤집어 주마! Space로 중력을 거슬러 뛰어 보거라!!`,
    shoot: `${p} 피하기만 할 거냐?! Space/Enter로 노란 빛을 쏴서 내 탄을 직접 격추해 봐!!`,
    rail: `${p} 위·아래(↑↓) 3줄 레일 위로만 옮겨 다닐 수 있지! 좌우로 움직이며 줄을 갈아타 봐라!!`,
    counter: `${p} 내 탄이 코앞에 올 때 타이밍 맞춰 Space/Enter로 튕겨내 봐라! 되받아칠 수 있을까?!`,
  };
  return byMode[mode] || `${p} 내 공격을 잘 보고 직접 알아서 버텨내 보거라!!`;
}

function getMonsterAttackExplanation(battle, attackStyle) {
  const p = getMonsterVoicePrefix(battle);
  const byStyle = {
    precision: `${p} 움직이는 막대가 정중앙에 딱 왔을 때 Space/Enter를 눌러 날 때려보시지!!`,
    combo3: `${p} 막대가 세 번 연달아 날아올 걸?! 가운데 올 때마다 Space로 3번 다 맞춰봐라!!`,
    charge: `${p} 힘을 모으는 거냐?! 게이지가 오른쪽 끝 황금 칸에 닿을 때 Space를 눌러봐!!`,
    rhythm: `${p} 화면에 뜨는 화살표 순서대로 방향키(WASD)를 딱딱 눌러야 내게 닿을 걸?!`,
    mash: `${p} 힘겨루기냐?! 시간 안에 Space/Enter를 미친 듯이 연타해서 게이지를 채워봐!!`,
    roulette: `${p} 빙글빙글 도는 바늘이 12시 황금 구역에 올 때 Space/Enter로 저격해 보거라!!`,
  };
  return byStyle[attackStyle] || `${p} 어디 한 번 날 제대로 맞춰 보시지!!`;
}

export function startAttackMinigame(battle, playerState, actorId = null) {
  const actor = actorId || battle.currentActorId || 'hero';
  battle.currentActorId = actor;
  const weapon = WEAPONS[playerState.weaponId] || WEAPONS.doldoli;
  const pref = playerState.preferredAttackStyle || 'auto';
  battle.attackStyle =
    pref === 'mystery'
      ? ALL_ATTACK_STYLES[Math.floor(Math.random() * ALL_ATTACK_STYLES.length)]
      : pref && pref !== 'auto'
      ? pref
      : actor === 'archer'
      ? 'combo3'
      : actor === 'mage'
      ? 'rhythm'
      : weapon.style || 'precision';
  // In Mirror World: everyone EXCEPT Kai is reversed! Outside Mirror World: only Kai is reversed!
  battle.barReversed = battle.isMirrorWorldBattle ? actor !== 'archer' : actor === 'archer';
  battle.phase = 'attackBar';
  battle.subType = null;
  battle.enemy.quote = getMonsterAttackExplanation(battle, battle.attackStyle);
  battle.barPos = battle.barReversed ? 0.96 : 0.04;
  battle.barDir = battle.barReversed ? -1 : 1;
  if (battle.metaSystem) battle.metaSystem.barGlitchedOnce = false;
  battle.comboHits = 0;
  battle.comboScore = 0;
  // Rhythm 4-Arrow Combo state
  const dirPool = ['up', 'down', 'left', 'right'];
  battle.rhythmSeq = Array.from({ length: 4 }, () => dirPool[Math.floor(Math.random() * dirPool.length)]);
  battle.rhythmIdx = 0;
  battle.rhythmTimer = 3.6;
  battle.rhythmMistakes = 0;
  battle.rhythmFlash = 0;
  // Space Mash Rush state
  battle.mashPower = 0;
  battle.mashTimer = 2.25;
  battle.mashHits = 0;
  // Spinning Roulette Sniper state
  battle.rouletteAngle = Math.random() * Math.PI * 2;
  battle.rouletteDir = battle.barReversed ? -1 : 1;
  battle.comboCursors =
    battle.attackStyle === 'combo3'
      ? battle.barReversed
        ? [
            { pos: 1.0, done: false, speed: -0.96 },
            { pos: 1.26, done: false, speed: -0.96 },
            { pos: 1.52, done: false, speed: -0.96 },
          ]
        : [
            { pos: 0.0, done: false, speed: 0.92 },
            { pos: -0.26, done: false, speed: 0.92 },
            { pos: -0.52, done: false, speed: 0.92 },
          ]
      : [];
}

export function queuePartyAction(battle, playerState, action) {
  if (!battle || battle.phase !== 'menu') return;
  const order = battle.partyOrder?.length ? battle.partyOrder : ['hero'];
  const actorId = order[battle.selectingIdx] || order[0];
  const tpCost = action.tpCost || 0;

  battle.queuedActions = battle.queuedActions || [];
  battle.queuedActions.push({
    ...action,
    actorId,
    tpCost,
  });
  battle.reservedTp = (battle.reservedTp || 0) + tpCost;
  battle.subType = null;
  battle.selectingIdx += 1;

  if (battle.selectingIdx < order.length) {
    battle.currentActorId = order[battle.selectingIdx];
    const nextName = PARTY_MEMBERS[battle.currentActorId]?.name || '동료';
    const summary = battle.queuedActions
      .map((a) => `${PARTY_MEMBERS[a.actorId]?.name || a.actorId}: ${a.label}`)
      .join(' / ');
    battle.message = `[${nextName}]의 행동을 정하자! (예약: ${summary})`;
    soundEngine.sfx('menuSelect');
    return;
  }

  // All party members have chosen! Check if queued individual skills combine into a Synergy Skill!
  const synMatch = matchSynergyCombo(battle.queuedActions);
  if (synMatch) {
    playerState.discoveredSynergies = Array.isArray(playerState.discoveredSynergies)
      ? playerState.discoveredSynergies
      : [];
    const isFirstDiscovery = !playerState.discoveredSynergies.includes(synMatch.synergy.id);
    if (isFirstDiscovery) {
      playerState.discoveredSynergies.push(synMatch.synergy.id);
    }
    const mergedQueue = [];
    let insertedSynergy = false;
    battle.queuedActions.forEach((act, idx) => {
      if (synMatch.matchedIndices.includes(idx)) {
        if (!insertedSynergy) {
          insertedSynergy = true;
          mergedQueue.push({
            type: 'skill',
            payload: synMatch.synergy.id,
            label: synMatch.synergy.name,
            actorId: 'hero',
            tpCost: synMatch.synergy.tpCost,
            discoveredNow: isFirstDiscovery,
            comboRecipeNames: synMatch.recipeSkillNames,
          });
        }
      } else {
        mergedQueue.push(act);
      }
    });
    battle.execQueue = mergedQueue;
  } else {
    battle.execQueue = [...battle.queuedActions];
  }
  battle.queuedActions = [];
  battle.reservedTp = 0;
  battle.selectingIdx = 0;
  runNextQueuedAction(battle, playerState);
}

export function undoPartyAction(battle) {
  if (!battle || battle.phase !== 'menu' || battle.subType || battle.selectingIdx <= 0) return false;
  const popped = battle.queuedActions.pop();
  if (popped) {
    battle.reservedTp = Math.max(0, (battle.reservedTp || 0) - (popped.tpCost || 0));
  }
  battle.selectingIdx = Math.max(0, battle.selectingIdx - 1);
  const order = battle.partyOrder?.length ? battle.partyOrder : ['hero'];
  battle.currentActorId = order[battle.selectingIdx] || order[0];
  const curName = PARTY_MEMBERS[battle.currentActorId]?.name || '리키';
  battle.message = `[${curName}]의 행동을 다시 선택하자!`;
  soundEngine.sfx('menuMove');
  return true;
}

export function runNextQueuedAction(battle, playerState) {
  if (!battle.execQueue || battle.execQueue.length === 0) {
    startEnemyTurn(battle, playerState);
    return;
  }
  const act = battle.execQueue.shift();
  battle.currentActorId = act.actorId || 'hero';

  if (act.type === 'fight') {
    startAttackMinigame(battle, playerState, battle.currentActorId);
  } else if (act.type === 'skill') {
    executePartySkill(battle, playerState, act.payload, act);
  } else if (act.type === 'act') {
    executeAct(battle, playerState, act.payload);
  } else if (act.type === 'item') {
    if ((playerState.inventory?.[act.payload] || 0) > 0) {
      executeItem(battle, playerState, act.payload, battle.currentActorId);
    } else {
      finishPlayerAction(battle, playerState, `[${PARTY_MEMBERS[battle.currentActorId]?.name}] 아이템이 이미 소진되었다!`);
    }
  } else if (act.type === 'relic') {
    executeRelicSkill(battle, playerState, act.payload);
  } else if (act.type === 'spare') {
    executeMercySpare(battle, playerState);
  } else if (act.type === 'flee') {
    executeMercyFlee(battle);
  } else {
    runNextQueuedAction(battle, playerState);
  }
}

export function startEnemyTurn(battle, playerState) {
  const patterns = battle.enemy.patterns;
  const pat = patterns[battle.turn % patterns.length] || patterns[0];

  const d = createInitialDodge(playerState);
  const isBossEnemy = battle.enemy.rank === 'boss' || battle.enemy.rank === 'miniboss';
  const prefDodge = playerState.preferredDodgeMode || 'auto';
  const resolvedPref =
    prefDodge === 'mystery'
      ? ALL_DODGE_MODES[Math.floor(Math.random() * ALL_DODGE_MODES.length)]
      : prefDodge;
  const useCustomDodge = !battle.omega?.active && resolvedPref && resolvedPref !== 'auto';
  d.mode = useCustomDodge ? resolvedPref : pat.mode;
  if (useCustomDodge && resolvedPref === 'shoot' && pat.mode !== 'shoot') {
    d.patternId = 'yellow_soul_shootout';
    d.patternName = '???';
  } else if (useCustomDodge && resolvedPref === 'rail' && pat.mode !== 'rail') {
    d.patternId = 'purple_rail_rush';
    d.patternName = '???';
  } else if (useCustomDodge && resolvedPref === 'counter' && pat.mode !== 'counter') {
    d.patternId = 'counter_parry_duel';
    d.patternName = '???';
  } else {
    d.patternId = pat.id;
    d.patternName = pat.name;
  }
  d.duration = (isBossEnemy ? Math.max(4.6, +(pat.duration * 0.85).toFixed(1)) : pat.duration) + (battle.glitchChaosMode ? 1.5 : 0);
  d.introDelay = isBossEnemy ? 1.3 : 0.95;
  d.modeBannerTimer = 1.6;
  d.platforms = buildBattlePlatforms(d.patternId, d.mode);

  if (d.mode === 'flight' || d.mode === 'shield' || d.mode === 'shoot' || d.mode === 'counter') {
    d.px = BATTLE_BOX.x + BATTLE_BOX.w / 2 - d.pw / 2;
    d.py = BATTLE_BOX.y + BATTLE_BOX.h / 2 - d.ph / 2;
    d.grounded = false;
  } else if (d.mode === 'rail') {
    d.railIdx = 1;
    d.px = BATTLE_BOX.x + BATTLE_BOX.w / 2 - d.pw / 2;
    d.py = BATTLE_BOX.y + BATTLE_BOX.h * 0.5 - d.ph / 2;
    d.grounded = false;
  } else {
    d.px = BATTLE_BOX.x + BATTLE_BOX.w / 2 - d.pw / 2;
    d.py = BATTLE_BOX.y + BATTLE_BOX.h - d.ph;
    d.grounded = true;
  }

  battle.dodge = d;
  battle.bossSpeedBoost = 1;
  battle.phase = 'enemyTurn';
  battle.enemy.quote = getMonsterDodgeExplanation(battle, d.mode);

  // Final Bosses know this world is a game & freely hack game systems every turn!
  if (battle.metaSystem?.enabled) {
    triggerFinalBossMetaHack(battle, playerState, battle.turn);
  } else if (isBossEnemy && battle.turn >= 0) {
    const actSpec = BOSS_SIGNATURE_ACTIONS[(battle.turn + (battle.enemyId?.length || 0)) % BOSS_SIGNATURE_ACTIONS.length];
    if (actSpec) {
      actSpec.apply(battle);
      battle.bossActionBanner = {
        label: actSpec.label,
        sub: battle.bossActionMsg || '',
        color: actSpec.color,
        life: 3.1,
      };
      addFloatingText(battle, actSpec.label, 720, 74, actSpec.color);
      spawnHitParticles(battle, 730, 150, actSpec.color, 18);
    }
  }
  soundEngine.sfx('modeShift');
}

function buildBattlePlatforms(patternId, mode) {
  if (mode !== 'jump' && mode !== 'gravity') return [];
  const bx = BATTLE_BOX.x;
  const by = BATTLE_BOX.y;
  const bw = BATTLE_BOX.w;
  const bh = BATTLE_BOX.h;
  return [
    { x: bx + 80, y: by + bh - 76, w: 130, h: 12 },
    { x: bx + bw / 2 - 65, y: by + bh - 122, w: 130, h: 12 },
    { x: bx + bw - 210, y: by + bh - 76, w: 130, h: 12 },
  ];
}

export function triggerAttackInput(battle, playerState) {
  const weapon = WEAPONS[playerState.weaponId] || WEAPONS.doldoli;

  if (battle.attackStyle === 'combo3') {
    const active = battle.comboCursors.find((c) => !c.done && c.pos >= 0 && c.pos <= 1);
    if (!active) return;
    active.done = true;
    const dist = Math.abs(active.pos - 0.5) * 2;
    const hitScore = Math.max(0.28, 1 - dist * 0.85);
    const isCrit = dist <= 0.18;
    battle.comboScore += hitScore * (isCrit ? 1.35 : 1);
    battle.comboHits += 1;
    battle.slashes.push({
      x: 520 + (battle.comboHits - 2) * 38,
      y: 120,
      life: 0.28,
      crit: isCrit,
    });
    soundEngine.sfx(isCrit ? 'attackCrit' : 'attackHit');
    spawnHitParticles(battle, 560, 120, isCrit ? '#facc15' : '#38bdf8', 8);

    if (battle.comboCursors.every((c) => c.done)) {
      const avg = battle.comboScore / 3;
      applyFinalWeaponDamage(battle, playerState, weapon, avg, avg >= 1.05, `⚡ 3연타 콤보 완료!`);
    }
    return;
  }

  if (battle.attackStyle === 'mash') {
    battle.mashPower = Math.min(100, (battle.mashPower || 0) + 12);
    battle.mashHits = (battle.mashHits || 0) + 1;
    battle.slashes.push({
      x: 520 + ((battle.mashHits % 5) - 2) * 28,
      y: 118 + ((battle.mashHits % 3) - 1) * 18,
      life: 0.2,
      crit: battle.mashPower >= 85,
    });
    soundEngine.sfx(battle.mashPower >= 95 ? 'attackCrit' : 'attackHit');
    spawnHitParticles(battle, 560, 120, battle.mashPower >= 85 ? '#fde047' : '#f97316', 6);
    if (battle.mashPower >= 100) {
      applyFinalWeaponDamage(
        battle,
        playerState,
        weapon,
        1.32,
        true,
        `🔥 MAX 오버드라이브 연타 러시!! (${battle.mashHits}연타!)`
      );
    }
    return;
  }

  if (battle.attackStyle === 'roulette') {
    const target = -Math.PI / 2;
    let diff = Math.abs(Math.atan2(Math.sin(battle.rouletteAngle - target), Math.cos(battle.rouletteAngle - target)));
    const isCrit = diff <= 0.28;
    const isGood = diff <= 0.65;
    const score = isCrit ? 1.36 : isGood ? 1.02 : Math.max(0.38, 1 - (diff / Math.PI) * 0.62);
    applyFinalWeaponDamage(
      battle,
      playerState,
      weapon,
      score,
      isCrit,
      isCrit ? '🌀 황금 과녁 퍼펙트 저격!!' : isGood ? '🌀 룰렛 과녁 명중!' : '🌀 룰렛 사격!'
    );
    return;
  }

  if (battle.attackStyle === 'rhythm') {
    // Allow confirm click/Enter as a fallback nudge if timer is near end, otherwise directional keys drive rhythm
    return;
  }

  if (battle.attackStyle === 'charge') {
    // Sweet spot is right near 0.82 ~ 0.96!
    const dist = Math.abs(battle.barPos - 0.88);
    const isCrit = dist <= 0.09;
    const score = isCrit ? 1.25 : Math.max(0.35, 1 - dist * 1.1);
    applyFinalWeaponDamage(
      battle,
      playerState,
      weapon,
      score,
      isCrit,
      isCrit ? '🔥 MAX 오버드라이브 스매시!!' : '🔨 풀스윙 타격!'
    );
    return;
  }

  // Classic precision single bar
  const distFromCenter = Math.abs(battle.barPos - 0.5) * 2;
  const isCrit = distFromCenter <= (weapon.critZone || 0.15);
  const accuracy = Math.max(0.35, 1 - distFromCenter * 0.78);
  applyFinalWeaponDamage(battle, playerState, weapon, accuracy, isCrit);
}

function applyFinalWeaponDamage(battle, playerState, weapon, accuracy, isCrit, customPrefix = null) {
  // GENOCIDE 1-HIT RULE: Every monster & boss EXCEPT the 2 Genocide Bosses dies in ONE HIT (999999)!
  if (battle.isOneShotGenocide) {
    battle.enemy.hp = 0;
    battle.enemy.hurtTimer = 0.6;
    battle.enemy.recoilY = -24;
    battle.screenShake = 16;
    battle.slashes.push({ x: 560, y: 150, life: 0.45, crit: true });
    spawnHitParticles(battle, 560, 150, '#ff0000', 34);
    addFloatingText(battle, '999999', 560, 105, '#ff1e1e');
    soundEngine.sfx('attackCrit');
    finishPlayerAction(
      battle,
      playerState,
      `💀 일격필살 999999 피해!! [${battle.enemy.name}]이(가) 단 한 방에 산산조각 나 버렸다...`
    );
    return;
  }

  const boost = battle.atkBoostTurns > 0 ? 1.2 : 1;
  const critMult = isCrit ? Math.min(1.65, weapon.critMult || 1.4) : 1;
  const chapterAtk = playerState.chapterBonusAtk || 0;
  const mStage = getMonsterStage(playerState);
  const mirrorWeakMult = battle.enemy.isMirrorSelfForcedKill
    ? Math.max(0.55, 1 - (battle.mirrorPainStacks || 0) * 0.05)
    : 1;
  const actorId = battle.currentActorId || 'hero';
  const actorName = PARTY_MEMBERS[actorId]?.name || '리키';
  const raw = (weapon.atk + playerState.level * 1.1 + chapterAtk) * accuracy * critMult * boost * mirrorWeakMult;
  // Rebalanced damage: Hero/Ryuna moderated for real challenge; Kai hits HARD (1.55x) to reward reversed controls!
  const actorScale =
    actorId === 'glitch' ? 2.15 : actorId === 'archer' ? 1.55 : actorId === 'mage' ? 0.78 : 0.85;
  const glitchPartyBoost = battle.glitchChaosMode ? 1.4 : 1;
  const hitPartnerDirectly = battle.enemy.hp <= 0 && battle.partner && !battle.partner.defeated;
  const targetDef = hitPartnerDirectly ? battle.partner.curDef : battle.enemy.curDef;
  const defPen = actorId === 'glitch' ? 0.25 : 0.55;
  const dmg = battle.enemy.isScriptedDefeat
    ? Math.max(1, Math.round(raw * 0.14 * glitchPartyBoost))
    : Math.max(4, Math.round(raw * actorScale * glitchPartyBoost - targetDef * defPen));

  let targetNameLabel = battle.enemy.name;
  if (hitPartnerDirectly) {
    battle.partner.hp = Math.max(0, battle.partner.hp - dmg);
    battle.partner.hurtTimer = 0.55;
    battle.partner.recoilY = -14;
    if (battle.partner.hp <= 0) battle.partner.defeated = true;
    targetNameLabel = battle.partner.name;
  } else {
    battle.enemy.hp = Math.max(0, battle.enemy.hp - dmg);
    battle.enemy.hurtTimer = 0.55;
    battle.enemy.recoilY = -16;
  }
  battle.screenShake = isCrit ? 11 : 5;
  battle.partyAnim = {
    type: actorId === 'mage' ? 'mage_cast' : actorId === 'archer' ? 'archer_volley' : 'attack',
    timer: 0,
    duration: 0.78,
    actorId,
    crit: isCrit,
  };
  const hitCol =
    actorId === 'mage' ? '#c084fc' : actorId === 'archer' ? '#4ade80' : mStage >= 2 ? '#c084fc' : isCrit ? '#facc15' : '#f87171';
  battle.slashes.push({ x: 730, y: 155, life: 0.36, crit: isCrit, monsterGlow: mStage >= 2 || actorId === 'mage' });
  spawnHitParticles(battle, 730, 155, hitCol, isCrit ? 22 : 12);
  addFloatingText(
    battle,
    isCrit ? `${actorName} CRIT! -${dmg}` : `${actorName} -${dmg}`,
    730,
    108,
    hitCol
  );
  if (actorId === 'archer') {
    // Kai's Magic Arrows consume Mana (TP)!
    playerState.tp = Math.max(0, (playerState.tp || 0) - 10);
    addFloatingText(battle, '🏹 마력 -10%', 560, 382, '#34d399');
  } else {
    playerState.tp = Math.min(100, playerState.tp + (isCrit ? 18 : 10));
  }
  soundEngine.sfx(isCrit ? 'attackCrit' : 'attackHit');

  let mirrorPainText = '';
  if (battle.enemy.isMirrorSelfForcedKill) {
    battle.mirrorPainStacks = (battle.mirrorPainStacks || 0) + 1;
    const recoilDmg = Math.min(Math.max(0, playerState.hp - 1), 9);
    if (recoilDmg > 0) {
      playerState.hp -= recoilDmg;
      addFloatingText(battle, `💔 고통 -${recoilDmg}`, 560, 405, '#fb7185');
      soundEngine.sfx('playerHurt');
    }
    mirrorPainText = '\n💔 으윽!! 거울 속 괴물을 베었는데... 내 가슴까지 찢어질 듯 아프며 힘이 점점 빠진다!!';
  }

  const attackLabel =
    actorId === 'mage'
      ? '별빛 마력탄'
      : actorId === 'archer'
      ? battle.metaSystem?.enabled
        ? '💻 거울 코드 사격'
        : '활 콤보 사격'
      : weapon.name;
  const kaiMetaNote =
    actorId === 'archer' && battle.metaSystem?.enabled
      ? ` (> enemy.hp -= ${dmg} // 카이: "시스템? 내가 더 잘 알아!")`
      : '';
  const prefix = customPrefix
    ? `[${actorName}] ${customPrefix} [${attackLabel}] ${dmg} 피해!${kaiMetaNote}`
    : isCrit
    ? `💥 [${actorName}] 완벽한 타이밍!! [${attackLabel}] 치명타 ${dmg} 피해!${kaiMetaNote}`
    : `[${actorName}]의 [${attackLabel}] 공격! ${dmg} 피해!${kaiMetaNote}`;

  const extra = battle.enemy.isScriptedDefeat
    ? '\n...하지만 괴한의 보라빛 마법 결계가 충격을 대부분 흡수해 버렸다!!'
    : mirrorPainText;
  finishPlayerAction(battle, playerState, prefix + extra);
}

export function executeAct(battle, playerState, actIndex) {
  const act = battle.enemy.acts[actIndex];
  if (!act) return;
  soundEngine.sfx('menuSelect');

  battle.actCounts = battle.actCounts || {};
  battle.actCounts[act.id] = (battle.actCounts[act.id] || 0) + 1;

  if (act.tp) playerState.tp = Math.min(100, playerState.tp + act.tp);
  if (act.calm) battle.enemy.calm += act.calm;
  if (act.defDown) battle.enemy.curDef = Math.max(0, battle.enemy.curDef - act.defDown);
  if (act.atkDown) battle.enemy.curAtk = Math.max(4, battle.enemy.curAtk - act.atkDown);
  if (act.defBoost) battle.defBoostTurns = Math.max(battle.defBoostTurns || 0, act.defBoost);
  if (act.heal) {
    playerState.hp = Math.min(playerState.maxHp, playerState.hp + act.heal);
    soundEngine.sfx('heal');
  }

  battle.actBubble = { icon: act.icon || '💬', label: act.label, life: 1.4 };
  spawnHitParticles(battle, 560, 118, '#fde047', 12);

  let msg = act.text;
  const sp = evaluateSpareStatus(battle);
  if (sp.canSpare) {
    battle.enemy.mercyGlow = 1;
    msg += '\n💛 상대의 기세가 부드러워졌다...';
  }
  battle.subType = null;
  finishPlayerAction(battle, playerState, msg);
}

export function executeItem(battle, playerState, itemId) {
  const count = playerState.inventory[itemId] || 0;
  const item = CONSUMABLES[itemId];
  if (!item || count <= 0) return;

  playerState.inventory[itemId] = count - 1;
  if (playerState.inventory[itemId] <= 0) delete playerState.inventory[itemId];

  if (item.heal) {
    playerState.hp = Math.min(playerState.maxHp, playerState.hp + item.heal);
    addFloatingText(battle, `+${item.heal} HP`, 230, 140, '#4ade80');
  }
  if (item.tp) playerState.tp = Math.min(100, playerState.tp + item.tp);
  if (item.atkBoostTurns) battle.atkBoostTurns = Math.max(battle.atkBoostTurns, item.atkBoostTurns);
  if (item.defBoostTurns) battle.defBoostTurns = Math.max(battle.defBoostTurns, item.defBoostTurns);
  battle.partyAnim = {
    type: 'item_machine',
    timer: 0,
    duration: 0.95,
    actorId: 'hero',
    label: item.name,
  };
  spawnHitParticles(battle, 230, 175, '#4ade80', 18);
  soundEngine.sfx('heal');
  battle.subType = null;
  finishPlayerAction(battle, playerState, `🤖 아이템 사용 머신 가동!! [${item.name}] 투여 완료! ${item.desc}`);
}

export function executePartySkill(battle, playerState, skillId, actMeta = null) {
  const sk = BATTLE_SKILLS.find((s) => s.id === skillId);
  if (!sk) return;
  if (playerState.tp < sk.tpCost) {
    finishPlayerAction(battle, playerState, `TP가 부족해 [${sk.name}] 발동에 실패했다!`);
    return;
  }

  playerState.tp -= sk.tpCost;
  const weapon = WEAPONS[playerState.weaponId] || WEAPONS.doldoli;
  const baseAtk = weapon.atk + playerState.level * 1.1 + (playerState.chapterBonusAtk || 0);
  const boost = battle.atkBoostTurns > 0 ? 1.18 : 1;
  const kaiSkillBonus = sk.owner === 'archer' ? 1.38 : sk.owner === 'glitch' ? 1.35 : 1;
  const glitchPartySkillBoost = battle.glitchChaosMode ? 1.4 : 1;
  let totalDmg = 0;

  if (sk.power) {
    const defFactor = sk.pierce ? 0 : battle.enemy.curDef * 0.5;
    if (battle.isOneShotGenocide) {
      totalDmg = 999999;
      battle.enemy.hp = 0;
      if (battle.partner) {
        battle.partner.hp = 0;
        battle.partner.defeated = true;
      }
    } else {
      totalDmg = battle.enemy.isScriptedDefeat
        ? Math.max(2, Math.round(baseAtk * sk.power * 0.16 * glitchPartySkillBoost))
        : Math.max(6, Math.round(baseAtk * sk.power * boost * kaiSkillBonus * glitchPartySkillBoost - defFactor));
      if (battle.enemy.hp > 0) {
        battle.enemy.hp = Math.max(0, battle.enemy.hp - totalDmg);
        // Skills also splash 45% damage to the duo partner if alive!
        if (battle.partner && !battle.partner.defeated) {
          const splash = Math.max(3, Math.round(totalDmg * 0.45));
          battle.partner.hp = Math.max(0, battle.partner.hp - splash);
          battle.partner.hurtTimer = 0.5;
          battle.partner.recoilY = -12;
          if (battle.partner.hp <= 0) battle.partner.defeated = true;
          addFloatingText(battle, `-${splash}`, 835, 138, '#facc15');
        }
      } else if (battle.partner && !battle.partner.defeated) {
        battle.partner.hp = Math.max(0, battle.partner.hp - totalDmg);
        battle.partner.hurtTimer = 0.55;
        battle.partner.recoilY = -16;
        if (battle.partner.hp <= 0) battle.partner.defeated = true;
      }
    }
    battle.enemy.hurtTimer = 0.65;
    battle.enemy.recoilY = -18;
    battle.screenShake = sk.owner === 'synergy' ? 16 : 9;
    const fxColor =
      sk.owner === 'mage' ? '#c084fc' : sk.owner === 'archer' ? '#4ade80' : sk.owner === 'synergy' ? '#fde047' : '#f97316';
    battle.slashes.push({ x: 730, y: 155, life: 0.42, crit: true });
    spawnHitParticles(battle, 730, 155, fxColor, sk.owner === 'synergy' ? 32 : 18);
    if (sk.hits && sk.hits > 1) {
      addFloatingText(battle, `${sk.hits} HIT COMBO! -${totalDmg}`, 730, 102, fxColor);
    } else {
      addFloatingText(battle, `-${totalDmg}`, 730, 102, fxColor);
    }
    soundEngine.sfx('attackCrit');
  }

  if (actMeta?.discoveredNow) {
    addFloatingText(battle, '💡 시너지 발견!!', 460, 78, '#fde047');
    spawnHitParticles(battle, 460, 140, '#fde047', 28);
  }

  if (sk.heal) {
    playerState.hp = Math.min(playerState.maxHp, playerState.hp + sk.heal);
    addFloatingText(battle, `💚 +${sk.heal} HP`, 220, 130, '#4ade80');
    spawnHitParticles(battle, 220, 175, '#4ade80', 20);
    soundEngine.sfx('heal');
  }
  if (sk.defDown) battle.enemy.curDef = Math.max(0, battle.enemy.curDef - sk.defDown);
  if (sk.atkDown) battle.enemy.curAtk = Math.max(4, battle.enemy.curAtk - sk.atkDown);
  if (sk.atkTurns) battle.atkBoostTurns = Math.max(battle.atkBoostTurns, sk.atkTurns);
  if (sk.defTurns) battle.defBoostTurns = Math.max(battle.defBoostTurns, sk.defTurns);
  if (sk.speedTurns) battle.speedTurns = Math.max(battle.speedTurns, sk.speedTurns);
  if (sk.slowTurns) battle.slowTurns = Math.max(battle.slowTurns, sk.slowTurns);
  if (sk.shieldHits) battle.shieldHits += sk.shieldHits;

  if (sk.anim === 'kai_keyboard') {
    addFloatingText(battle, '⌨️ ⬆️ 우리 팀 버프!!', 235, 118, '#34d399');
    addFloatingText(battle, '⌨️ ⬇️ 몬스터 디버프!!', 730, 118, '#f43f5e');
    spawnHitParticles(battle, 235, 175, '#34d399', 22);
    spawnHitParticles(battle, 730, 155, '#e879f9', 22);
    battle.enemy.hurtTimer = 0.45;
    battle.screenShake = 6;
    soundEngine.sfx('modeShift');
  }

  // Kai's System Counter-Hack: purges active Final Boss system hacks (unshuffles UI, unlocks buttons, stops box glitch)!
  let counterHackedBoss = false;
  if (sk.counterHack && battle.metaSystem?.enabled) {
    counterHackedBoss = true;
    battle.metaSystem.cmdOrder = [...DEFAULT_CMD_ORDER];
    battle.metaSystem.lockedCmd = null;
    battle.metaSystem.boxHackActive = false;
    battle.metaSystem.barGlitchActive = false;
    battle.metaSystem.glitchFlash = 1.0;
    battle.metaSystem.activeHack = {
      id: 'kai_patch',
      title: '💚 카이 역해킹 패치 완료!!',
      codeLine: '> boss.systemHack.purge(); enemy.def -= 2; // BY KAI',
      desc: '카이가 거울 코드로 적의 시스템 해킹을 해제하고 직접 코드 공격을 꽂아넣었다!!',
      color: '#34d399',
      life: 5.0,
    };
    addFloatingText(battle, '💻 CODE PATCH!!', 560, 74, '#34d399');
    spawnHitParticles(battle, 730, 155, '#34d399', 26);
  }

  battle.partyAnim = {
    type: sk.anim || 'melee_smash',
    timer: 0,
    duration: sk.anim === 'kai_keyboard' ? 1.35 : sk.owner === 'synergy' ? 1.15 : 0.88,
    actorId: sk.owner === 'synergy' ? 'hero' : sk.owner,
    hits: sk.hits || 1,
    label: sk.name,
  };

  let msg = '';
  if (sk.id === 'synergy_warp_strike') {
    msg = `⚡ [시너지 콤보!!] 류나가 포털로 주인공을 순간이동시켜 협공 일격! ${totalDmg} 피해!!`;
  } else if (sk.id === 'synergy_star_aegis') {
    msg = `🛡️ [시너지 콤보!!] 철벽 기합과 별빛 마력이 공명했다! HP +${sk.heal} 회복 + 3턴 방어 + 2회 보호막!!`;
  } else if (sk.id === 'synergy_triple_storm') {
    msg = `🌟 [3인 시너지!!] 워프 포털 + 거울 화살 연사 + 육탄 마무리!! 총 ${totalDmg} 피해 & HP +${sk.heal}!`;
  } else if (sk.id === 'mage_heal_light') {
    msg = `💚 류나의 [치유의 빛]! 파티 HP +${sk.heal} 회복 & 1턴 방어 강화!`;
  } else if (sk.id === 'mage_astral_barrier') {
    msg = `🌙 류나의 [별빛 성운 결계]! HP +${sk.heal} 회복 + 결계 보호막 + 적 공격 약화!`;
  } else if (sk.id === 'mage_star_bolt') {
    msg = `✨ 류나의 [성운 마력탄]! 방어를 꿰뚫고 ${totalDmg} 마법 피해!`;
  } else if (sk.id === 'archer_system_override') {
    msg = counterHackedBoss
      ? `⌨️ 카이가 홀로그램 키보드를 펼쳐 초고속 타이핑!! > TEAM.BUFF_ALL(); ENEMY.NERF_ALL(); boss.hack.purge()!!\n우리 팀 공·방·속·방벽 버프 + 몬스터 공·방·속 디버프 & 해킹 즉시 해제!!`
      : `⌨️ 카이가 홀로그램 키보드를 펼쳐 명령어를 입력했다!! > TEAM.BUFF_ALL(); ENEMY.DEBUFF_ALL()!!\n우리 팀 공격·방어·속도·보호막 버프 + 몬스터 공격·방어·탄막 속도 대폭 약화!!`;
  } else if (sk.id === 'archer_combo_volley') {
    msg = `⌨️ 카이가 홀로그램 키보드를 펼쳤다!! > TEAM.atk++; TEAM.spd++; ENEMY.def--; ENEMY.atk--;\n우리 팀 공격력·속도 버프 + 몬스터 방어(-3)·공격(-2) 디버프!!`;
  } else if (sk.id === 'archer_mirror_shot') {
    msg = `⌨️ 카이가 거울 키보드를 펼쳐 방화벽을 가동했다!! > TEAM.shield(); ENEMY.slow(); ENEMY.atk--;\n우리 팀 HP+${sk.heal}·방어·보호막 2회 버프 + 몬스터 공격(-3)·탄막 슬로우 디버프!!`;
  } else if (sk.id === 'hero_guard_stance') {
    msg = `🛡️ 주인공의 [철벽 기합]! HP +${sk.heal} 회복 + 방어력 상승 + 보호막 전개!`;
  } else {
    msg = `${sk.name} 발동! ${totalDmg > 0 ? `${totalDmg} 피해!` : ''}`;
  }

  if (actMeta?.discoveredNow) {
    const comboStr = (actMeta.comboRecipeNames || []).join(' + ');
    msg = `💡 [새 시너지 발견!!] (${comboStr}) 조합으로 ${sk.name} 영구 습득!!\n${msg}`;
  } else if (actMeta?.comboRecipeNames) {
    msg = `🔗 [스킬 조합 공명!] ${msg}`;
  }

  battle.subType = null;
  finishPlayerAction(battle, playerState, msg);
}

export function executeRelicSkill(battle, playerState, relicId) {
  const relic = RELIC_BY_ID[relicId];
  if (!relic || !relic.battleSkill) return;
  const sk = relic.battleSkill;
  if (playerState.tp < sk.tpCost) return;

  playerState.tp -= sk.tpCost;
  const weapon = WEAPONS[playerState.weaponId] || WEAPONS.doldoli;
  const baseAtk = weapon.atk + playerState.level * 2.2 + (playerState.chapterBonusAtk || 0);
  let dmg = 0;

  if (sk.power) {
    const defFactor = sk.type === 'pierce' || sk.type === 'ultimate' ? 0 : battle.enemy.curDef * 0.4;
    dmg = battle.enemy.isScriptedDefeat
      ? Math.max(3, Math.round(baseAtk * 0.25))
      : Math.max(10, Math.round(baseAtk * sk.power - defFactor));
    battle.enemy.hp = Math.max(0, battle.enemy.hp - dmg);
    battle.enemy.hurtTimer = 0.52;
    battle.enemy.recoilY = -18;
    battle.screenShake = 11;
    battle.slashes.push({ x: 560, y: 120, life: 0.36, crit: true });
    spawnHitParticles(battle, 560, 120, relic.color, 24);
    addFloatingText(battle, `✨ -${dmg}`, 560, 76, relic.color);
    soundEngine.sfx('attackCrit');
  }
  if (sk.heal) {
    playerState.hp = Math.min(playerState.maxHp, playerState.hp + sk.heal);
    soundEngine.sfx('heal');
  }
  if (sk.atkDown) battle.enemy.curAtk = Math.max(4, battle.enemy.curAtk - sk.atkDown);
  if (sk.defTurns) battle.defBoostTurns = Math.max(battle.defBoostTurns, sk.defTurns);
  if (sk.slowTurns) battle.slowTurns = Math.max(battle.slowTurns, sk.slowTurns);
  if (sk.buff?.speedTurns) battle.speedTurns = Math.max(battle.speedTurns, sk.buff.speedTurns);
  if (sk.shieldHits) battle.shieldHits += sk.shieldHits;

  battle.subType = null;
  finishPlayerAction(
    battle,
    playerState,
    `✨ ${relic.owner}의 [${relic.itemName}] 공명! ${sk.name} 발동!${dmg > 0 ? ` ${dmg} 피해!` : ''}`
  );
}

export function executeMercySpare(battle, playerState) {
  const sp = evaluateSpareStatus(battle);
  battle.subType = null;
  if (!sp.canSpare) {
    soundEngine.sfx('menuMove');
    const denyText = battle.enemy.isMirrorSelfForcedKill
      ? `거울 속 괴물화된 나는 자비를 받아들이지 않는다...`
      : `[${battle.enemy.name}]은(는) 아직 자비를 받아들이지 않았다...`;
    finishPlayerAction(battle, playerState, denyText);
    return;
  }

  soundEngine.sfx('mercy');
  spawnHitParticles(battle, 560, 120, '#fde047', 36);
  battle.enemy.mercyGlow = 1;
  if (battle.partner) battle.partner.defeated = true;
  battle.resultKind = 'spare';
  battle.phase = 'victory';
  const duoText = battle.partner ? `${battle.enemy.name} & ${battle.partner.name}` : battle.enemy.name;
  battle.message = battle.enemy.isRyunaMonsterBoss
    ? `💛 따뜻한 별빛이 감싸며 류나의 괴물화가 풀렸다!!\n류나가 눈물을 닦으며 다시 우리 일행 곁으로 돌아왔다!! (EXP +${battle.enemy.exp}, GOLD +${battle.enemy.gold})`
    : `💛 자비의 빛이 감싸며 [${duoText}]의 마력이 완전히 정화되었다!\n원래의 평범한 물건으로 돌아왔다! (EXP +${battle.enemy.exp}, GOLD +${battle.enemy.gold})`;
  soundEngine.playBgm('victory');
}

export function executeMercyFlee(battle) {
  battle.subType = null;
  if (battle.enemy.rank === 'boss' || battle.enemy.rank === 'miniboss') {
    soundEngine.sfx('playerHurt');
    battle.message = '🔥 강한 마력이 길을 막고 있어 도망칠 수 없다!! 끝까지 맞서 싸우자!';
    battle.phase = 'message';
    battle.nextPhaseAfterMsg = 'menu';
    battle.msgTimer = 0.2;
    return;
  }
  soundEngine.sfx('dash');
  battle.resultKind = 'flee';
  battle.phase = 'flee';
  battle.message = '🏃 재빠르게 몸을 빼어 무사히 도망쳤다!';
}

function finishPlayerAction(battle, playerState, msg) {
  const partnerAlive = battle.partner && !battle.partner.defeated && battle.partner.hp > 0;
  if (battle.enemy.hp <= 0 && !partnerAlive) {
    battle.execQueue = [];
    battle.resultKind = 'win';
    battle.phase = 'victory';
    const duoLabel = battle.partner ? `${battle.enemy.name} & ${battle.partner.name}` : battle.enemy.name;
    battle.message = `${msg}\n🎉 [${duoLabel}]의 마력을 완전히 깨뜨렸다! (EXP +${battle.enemy.exp}, GOLD +${battle.enemy.gold})`;
    soundEngine.playBgm('victory');
    return;
  }

  if (
    battle.enemy.phase2HpRatio &&
    !battle.enemy.phase2Triggered &&
    battle.enemy.hp <= battle.enemy.maxHp * battle.enemy.phase2HpRatio
  ) {
    battle.enemy.phase2Triggered = true;
    battle.enemy.curAtk += 2;
    battle.screenShake = 14;
    soundEngine.sfx('modeShift');
    battle.message = `${msg}\n⚠️ ${battle.enemy.phase2Text}`;
  } else {
    battle.message = msg;
  }

  battle.phase = 'message';
  battle.nextPhaseAfterMsg = battle.execQueue && battle.execQueue.length > 0 ? 'nextAction' : 'enemyTurn';
  battle.msgTimer = 0.22;
}

export function updateBattle(battle, playerState, keys, justPressed, dt) {
  if (battle.fadeIn > 0) battle.fadeIn = Math.max(0, battle.fadeIn - dt * 2.8);
  if (battle.screenShake > 0) battle.screenShake = Math.max(0, battle.screenShake - dt * 28);
  if (battle.asrielRefuseFlash > 0) battle.asrielRefuseFlash = Math.max(0, battle.asrielRefuseFlash - dt);

  // Smooth HP & Calm bar interpolation!
  battle.enemy.displayHp += (battle.enemy.hp - battle.enemy.displayHp) * Math.min(1, dt * 10);
  battle.enemy.displayCalm += (battle.enemy.calm - battle.enemy.displayCalm) * Math.min(1, dt * 8);
  battle.enemy.recoilY += (0 - battle.enemy.recoilY) * Math.min(1, dt * 12);

  if (battle.partner) {
    battle.partner.displayHp += (battle.partner.hp - battle.partner.displayHp) * Math.min(1, dt * 10);
    battle.partner.recoilY += (0 - battle.partner.recoilY) * Math.min(1, dt * 12);
    if (battle.partner.hurtTimer > 0) {
      battle.partner.hurtTimer = Math.max(0, battle.partner.hurtTimer - dt);
      battle.partner.shakeX = Math.sin(battle.partner.hurtTimer * 65) * 9;
    } else {
      battle.partner.shakeX = 0;
    }
  }
  if (battle.bossActionBanner) {
    battle.bossActionBanner.life -= dt;
    if (battle.bossActionBanner.life <= 0) battle.bossActionBanner = null;
  }
  if (battle.metaSystem) {
    if (battle.metaSystem.glitchFlash > 0) {
      battle.metaSystem.glitchFlash = Math.max(0, battle.metaSystem.glitchFlash - dt * 1.4);
    }
    if (battle.metaSystem.activeHack && battle.phase !== 'menu') {
      battle.metaSystem.activeHack.life = Math.max(0.8, battle.metaSystem.activeHack.life - dt);
    }
  }

  if (battle.enemy.hurtTimer > 0) {
    battle.enemy.hurtTimer = Math.max(0, battle.enemy.hurtTimer - dt);
    battle.enemy.shakeX = Math.sin(battle.enemy.hurtTimer * 65) * 10;
  } else {
    battle.enemy.shakeX = 0;
  }

  if (battle.actBubble) {
    battle.actBubble.life -= dt;
    if (battle.actBubble.life <= 0) battle.actBubble = null;
  }

  if (battle.partyAnim) {
    battle.partyAnim.timer += dt;
    if (battle.partyAnim.timer >= battle.partyAnim.duration) {
      battle.partyAnim = null;
    }
  }

  battle.slashes = battle.slashes
    .map((s) => ({ ...s, life: s.life - dt }))
    .filter((s) => s.life > 0);
  battle.floatingTexts = battle.floatingTexts
    .map((f) => ({ ...f, y: f.y + f.vy * dt, life: f.life - dt }))
    .filter((f) => f.life > 0);
  battle.particles = battle.particles
    .map((p) => ({
      ...p,
      x: p.x + p.vx * dt,
      y: p.y + p.vy * dt,
      vy: p.vy + 220 * dt,
      life: p.life - dt,
    }))
    .filter((p) => p.life > 0);

  if (battle.phase === 'attackBar') {
    const weapon = WEAPONS[playerState.weaponId] || WEAPONS.doldoli;
    if (battle.attackStyle === 'combo3') {
      for (const c of battle.comboCursors) {
        if (!c.done) {
          c.pos += c.speed * dt;
          if ((c.speed > 0 && c.pos > 1.05) || (c.speed < 0 && c.pos < -0.05)) {
            c.done = true;
            battle.comboHits += 1;
            battle.comboScore += 0.25;
          }
        }
      }
      if (justPressed.confirm || justPressed.jump) {
        triggerAttackInput(battle, playerState);
      } else if (battle.comboCursors.every((c) => c.done)) {
        const avg = battle.comboScore / 3;
        applyFinalWeaponDamage(battle, playerState, weapon, avg, avg >= 1.05, '⚡ 3연타 콤보!');
      }
    } else if (battle.attackStyle === 'rhythm') {
      battle.rhythmTimer = Math.max(0, (battle.rhythmTimer || 0) - dt);
      if (battle.rhythmFlash > 0) battle.rhythmFlash = Math.max(0, battle.rhythmFlash - dt);
      const pressedDir = justPressed.up
        ? 'up'
        : justPressed.down
        ? 'down'
        : justPressed.left
        ? 'left'
        : justPressed.right
        ? 'right'
        : null;
      if (pressedDir) {
        const expected = battle.rhythmSeq?.[battle.rhythmIdx];
        if (pressedDir === expected) {
          battle.rhythmIdx += 1;
          battle.slashes.push({
            x: 500 + battle.rhythmIdx * 28,
            y: 120,
            life: 0.24,
            crit: battle.rhythmIdx >= 4,
          });
          soundEngine.sfx(battle.rhythmIdx >= 4 ? 'attackCrit' : 'attackHit');
          spawnHitParticles(battle, 560, 120, '#c084fc', 8);
          if (battle.rhythmIdx >= (battle.rhythmSeq?.length || 4)) {
            const isPerfect = (battle.rhythmMistakes || 0) === 0;
            const acc = Math.max(0.75, 1.32 - (battle.rhythmMistakes || 0) * 0.14);
            applyFinalWeaponDamage(
              battle,
              playerState,
              weapon,
              acc,
              isPerfect,
              isPerfect ? '🎵 퍼펙트 4방향 리듬 콤보!!' : '🎵 리듬 콤보 완료!'
            );
          }
        } else {
          battle.rhythmMistakes = (battle.rhythmMistakes || 0) + 1;
          battle.rhythmFlash = 0.24;
          soundEngine.sfx('menuMove');
        }
      } else if (battle.rhythmTimer <= 0) {
        const ratio = (battle.rhythmIdx || 0) / Math.max(1, battle.rhythmSeq?.length || 4);
        applyFinalWeaponDamage(battle, playerState, weapon, Math.max(0.36, ratio * 1.1), false, '🎵 리듬 콤보!');
      }
    } else if (battle.attackStyle === 'mash') {
      battle.mashTimer = Math.max(0, (battle.mashTimer || 0) - dt);
      if (justPressed.confirm || justPressed.jump) {
        triggerAttackInput(battle, playerState);
      } else if (battle.mashTimer <= 0) {
        const ratio = Math.min(1, (battle.mashPower || 0) / 100);
        const isCrit = (battle.mashPower || 0) >= 92;
        applyFinalWeaponDamage(
          battle,
          playerState,
          weapon,
          0.4 + ratio * 0.9,
          isCrit,
          `🔥 연타 러시 완료! (${battle.mashHits || 0}연타)`
        );
      }
    } else if (battle.attackStyle === 'roulette') {
      battle.rouletteAngle = (battle.rouletteAngle || 0) + (battle.rouletteDir || 1) * 4.5 * dt;
      if (justPressed.confirm || justPressed.jump) {
        triggerAttackInput(battle, playerState);
      }
    } else if (battle.attackStyle === 'charge') {
      battle.barPos += battle.barDir * 1.15 * dt;
      if (battle.barPos >= 1) {
        battle.barPos = 1;
        battle.barDir = -1;
      } else if (battle.barPos <= 0) {
        battle.barPos = 0;
        battle.barDir = 1;
      }
      if (justPressed.confirm || justPressed.jump) {
        triggerAttackInput(battle, playerState);
      }
    } else {
      const speed = 1.18 * (weapon.barSpeed || 1);
      battle.barPos += battle.barDir * speed * dt;
      // Final Boss Bar Glitch Hack: reverses cursor direction once right near 0.36!
      if (
        battle.metaSystem?.barGlitchActive &&
        !battle.metaSystem.barGlitchedOnce &&
        ((battle.barDir > 0 && battle.barPos >= 0.38) || (battle.barDir < 0 && battle.barPos <= 0.62))
      ) {
        battle.metaSystem.barGlitchedOnce = true;
        battle.metaSystem.barGlitchActive = false;
        battle.metaSystem.glitchFlash = 0.85;
        battle.barDir = -battle.barDir;
        soundEngine.sfx('gravityFlip');
      }
      if (battle.barPos >= 1) {
        battle.barPos = 1;
        battle.barDir = -1;
      } else if (battle.barPos <= 0) {
        battle.barPos = 0;
        battle.barDir = 1;
      }
      if (justPressed.confirm || justPressed.jump) {
        triggerAttackInput(battle, playerState);
      }
    }
    return;
  }

  if (battle.phase === 'message') {
    battle.msgTimer = Math.max(0, battle.msgTimer - dt);
    if (battle.msgTimer <= 0 && (justPressed.confirm || justPressed.jump)) {
      if (battle.nextPhaseAfterMsg === 'nextAction') {
        runNextQueuedAction(battle, playerState);
      } else if (battle.nextPhaseAfterMsg === 'enemyTurn') {
        startEnemyTurn(battle, playerState);
      } else {
        battle.phase = 'menu';
      }
    }
    return;
  }

  if (battle.phase === 'enemyTurn') {
    updateDodgePhase(battle, playerState, keys, justPressed, dt);
  }
}

function updateDodgePhase(battle, playerState, keys, justPressed, dt) {
  const d = battle.dodge;
  // Final Boss Box Coordinate Hack: shifts BATTLE_BOX.x smoothly left/right while keeping player safely inside!
  if (battle.metaSystem?.boxHackActive) {
    const prevOff = battle.metaSystem.boxOffsetX || 0;
    const nextOff = Math.round(Math.sin(d.time * 2.1) * 44);
    const deltaX = nextOff - prevOff;
    BATTLE_BOX.x += deltaX;
    d.px += deltaX;
    for (const p of d.platforms || []) p.x += deltaX;
    battle.metaSystem.boxOffsetX = nextOff;
  } else if (battle.metaSystem?.boxOffsetX) {
    BATTLE_BOX.x -= battle.metaSystem.boxOffsetX;
    battle.metaSystem.boxOffsetX = 0;
  }
  const bx = BATTLE_BOX.x;
  const by = BATTLE_BOX.y;
  const bw = BATTLE_BOX.w;
  const bh = BATTLE_BOX.h;
  const slowMult = (battle.slowTurns > 0 ? 0.62 : 1) * (battle.glitchChaosMode ? 1.38 : 1);

  const isPreparing = d.introDelay > 0;
  if (isPreparing) {
    d.introDelay = Math.max(0, d.introDelay - dt);
  } else {
    d.time += dt;
  }
  d.animTimer += dt;
  d.squashX += (1 - d.squashX) * Math.min(1, dt * 14);
  d.squashY += (1 - d.squashY) * Math.min(1, dt * 14);
  if (d.modeBannerTimer > 0) d.modeBannerTimer = Math.max(0, d.modeBannerTimer - dt);
  if (d.invuln > 0) d.invuln = Math.max(0, d.invuln - dt);
  if (d.dashCd > 0) d.dashCd = Math.max(0, d.dashCd - dt);
  if (d.shieldFlash > 0) d.shieldFlash = Math.max(0, d.shieldFlash - dt);
  if (d.railZipFlash > 0) d.railZipFlash = Math.max(0, d.railZipFlash - dt);
  if (d.shootCd > 0) d.shootCd = Math.max(0, d.shootCd - dt);
  if (d.counterWindow > 0) d.counterWindow = Math.max(0, d.counterWindow - dt);
  if (d.counterCd > 0) d.counterCd = Math.max(0, d.counterCd - dt);

  // Gravity flip mode! (Starts after 0.7s boss intro delay!)
  if (d.mode === 'gravity' && !isPreparing) {
    d.gravityFlipTimer -= dt;
    if (d.gravityFlipTimer <= 0) {
      d.gravityDir *= -1;
      d.gravityFlipTimer = battle.isGenocideBoss ? 1.48 : 2.05;
      d.grounded = false;
      d.vy = d.gravityDir * 155;
      battle.screenShake = 7;
      soundEngine.sfx('gravityFlip');
    }
  }

  const hasSprint = playerState.relics.includes('sprint');
  const hasDoubleJump = playerState.relics.includes('doubleJump');
  const hasDash = playerState.relics.includes('airDash');
  const hasFlightBoost = playerState.relics.includes('flightBoost');
  const hasParry = playerState.relics.includes('parry');

  const dodgeCharId = battle.heroExcludedBySystem
    ? battle.partyOrder?.includes('archer')
      ? 'archer'
      : battle.partyOrder?.[0] || 'archer'
    : battle.isMirrorWorldBattle && playerState.activeChar === 'archer'
    ? 'archer'
    : 'hero';
  // Mirror World rule: everything EXCEPT Kai (who was born in the Mirror World) is reversed!
  const mirrorSign = battle.isMirrorWorldBattle ? (dodgeCharId === 'archer' ? 1 : -1) : 1;

  const moveX = ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * mirrorSign;
  const moveY = ((keys.down ? 1 : 0) - (keys.up ? 1 : 0)) * mirrorSign;
  if (moveX !== 0) d.facing = moveX;

  if (d.mode === 'shield') {
    // 4-Directional Shield Guard Mode! (Reversed in Mirror World unless Kai!)
    d.px = bx + bw / 2 - d.pw / 2;
    d.py = by + bh / 2 - d.ph / 2;
    if (mirrorSign < 0) {
      if (keys.right) d.shieldDir = 2;
      else if (keys.down) d.shieldDir = 3;
      else if (keys.left) d.shieldDir = 0;
      else if (keys.up) d.shieldDir = 1;
    } else {
      if (keys.right) d.shieldDir = 0;
      else if (keys.down) d.shieldDir = 1;
      else if (keys.left) d.shieldDir = 2;
      else if (keys.up) d.shieldDir = 3;
    }
  } else {
    const speedBonus = (hasSprint ? 1.22 : 1) * (battle.speedTurns > 0 ? 1.2 : 1) * (d.mode === 'flight' && hasFlightBoost ? 1.2 : 1);
    const baseSpeed = (keys.sprint && hasSprint ? 290 : 230) * speedBonus;

    if (hasDash && justPressed.dash && d.dashCd <= 0) {
      d.dashTimer = 0.16;
      d.dashCd = 0.7;
      d.invuln = Math.max(d.invuln, 0.22);
      if (d.mode === 'flight') {
        const len = Math.hypot(moveX, moveY) || 1;
        d.dashDirX = moveX !== 0 || moveY !== 0 ? moveX / len : d.facing;
        d.dashDirY = moveX !== 0 || moveY !== 0 ? moveY / len : 0;
      } else {
        d.dashDirX = moveX !== 0 ? moveX : d.facing;
        d.dashDirY = 0;
      }
      soundEngine.sfx('dash');
    }

    if (d.dashTimer > 0) {
      d.dashTimer -= dt;
      d.vx = d.dashDirX * 580;
      d.vy = d.dashDirY * 580;
      d.afterimages.push({ x: d.px, y: d.py, facing: d.facing, life: 0.22 });
    } else if (d.mode === 'rail') {
      // 3-Rail Snap Movement (Up/Down reversed in Mirror World unless Kai!)
      const railYs = [by + bh * 0.22, by + bh * 0.5, by + bh * 0.78];
      const railUp = mirrorSign < 0 ? justPressed.down : justPressed.up;
      const railDown = mirrorSign < 0 ? justPressed.up : justPressed.down;
      if (railUp && d.railIdx > 0) {
        d.railIdx -= 1;
        d.railZipFlash = 0.16;
        d.squashX = 0.78;
        d.squashY = 1.24;
        soundEngine.sfx('menuMove');
      } else if (railDown && d.railIdx < 2) {
        d.railIdx += 1;
        d.railZipFlash = 0.16;
        d.squashX = 0.78;
        d.squashY = 1.24;
        soundEngine.sfx('menuMove');
      }
      d.vx = moveX * baseSpeed * 1.12;
      d.vy = 0;
      const targetRailY = railYs[d.railIdx] - d.ph / 2;
      d.py += (targetRailY - d.py) * Math.min(1, dt * 26);
    } else if (d.mode === 'flight' || d.mode === 'shoot' || d.mode === 'counter') {
      const len = Math.hypot(moveX, moveY) || 1;
      d.vx = moveX !== 0 ? (moveX / len) * baseSpeed : 0;
      d.vy = moveY !== 0 ? (moveY / len) * baseSpeed : 0;
      // 💛 Yellow Soul Shooting Mode: Space/Enter fires golden Justice bolts upward!
      if (d.mode === 'shoot' && justPressed.confirm && d.shootCd <= 0) {
        d.shootCd = 0.17;
        d.playerShots = d.playerShots || [];
        d.playerShots.push({
          x: d.px + d.pw / 2,
          y: d.py - 2,
          vx: 0,
          vy: -560,
          life: 0.9,
          isCounter: false,
        });
        soundEngine.sfx('dash');
      }
      // ⚔️ Counter Parry Mode: Space/Enter activates 0.28s Cyan-Gold Parry Ring!
      if (d.mode === 'counter' && justPressed.confirm && d.counterCd <= 0) {
        d.counterWindow = 0.28;
        d.counterCd = 0.54;
        d.squashX = 1.22;
        d.squashY = 0.82;
        soundEngine.sfx('shieldBlock');
      }
    } else {
      const gDir = d.mode === 'gravity' ? d.gravityDir : 1;
      d.vx = moveX * baseSpeed + d.windForceX;
      d.vy += 1260 * gDir * dt;
      if (justPressed.jump && d.jumpsLeft > 0) {
        const isSecond = !d.grounded;
        d.vy = (isSecond ? -445 : -495) * gDir;
        d.grounded = false;
        d.jumpsLeft -= 1;
        d.squashX = 0.78;
        d.squashY = 1.25;
        soundEngine.sfx(isSecond ? 'doubleJump' : 'jump');
      }
    }

    const prevBottom = d.py + d.ph;
    d.px += d.vx * dt;
    d.py += d.vy * dt;

    const wasGrounded = d.grounded;
    d.grounded = false;
    if (d.mode === 'jump' && d.vy >= 0 && !keys.down) {
      for (const p of d.platforms) {
        if (d.px + d.pw > p.x + 4 && d.px < p.x + p.w - 4 && prevBottom <= p.y + 8 && d.py + d.ph >= p.y) {
          d.py = p.y - d.ph;
          d.vy = 0;
          d.grounded = true;
          d.jumpsLeft = hasDoubleJump ? 2 : 1;
        }
      }
    }

    if (d.px < bx + 4) d.px = bx + 4;
    if (d.px + d.pw > bx + bw - 4) d.px = bx + bw - 4 - d.pw;
    if (d.py <= by + 4) {
      d.py = by + 4;
      if (d.mode === 'gravity' && d.gravityDir < 0) {
        d.vy = 0;
        d.grounded = true;
        d.jumpsLeft = hasDoubleJump ? 2 : 1;
      } else if (d.vy < 0) {
        d.vy = 0;
      }
    }
    if (d.py + d.ph >= by + bh - 2) {
      d.py = by + bh - 2 - d.ph;
      if (d.mode === 'jump' || (d.mode === 'gravity' && d.gravityDir > 0)) {
        d.vy = 0;
        d.grounded = true;
        d.jumpsLeft = hasDoubleJump ? 2 : 1;
      }
    }
    if (!wasGrounded && d.grounded) {
      d.squashX = 1.25;
      d.squashY = 0.78;
    }
  }

  d.afterimages = d.afterimages
    .map((a) => ({ ...a, life: a.life - dt }))
    .filter((a) => a.life > 0);

  // Boss 0.7s Preparation Grace Period: no attacks, wind, hazards, or gimmick collisions yet!
  if (isPreparing) {
    d.windForceX = 0;
    return;
  }

  // Balanced difficulty speed scaling: fair & readable on all bosses!
  const diffSpeedMult = battle.isGenocideBoss ? 1.12 : battle.enemy.rank === 'boss' ? 0.92 : 0.95;
  const g = d.gimmick;
  if (g.reverseFlash > 0) g.reverseFlash = Math.max(0, g.reverseFlash - dt);

  // Per-pattern live arena gimmicks!
  if (d.patternId === 'vac_cyclone_trash') {
    const surgeNow = Math.floor(d.time / 2.2) % 2 === 1;
    if (surgeNow && !g.suctionSurge) soundEngine.sfx('modeShift');
    g.suctionSurge = surgeNow;
    d.windForceX = surgeNow ? -168 : -72;
  } else if (d.patternId === 'washer_spin_drum') {
    const nextDir = Math.floor(d.time / 2.4) % 2 === 0 ? 1 : -1;
    if (nextDir !== g.drumDir) {
      g.drumDir = nextDir;
      g.reverseFlash = 0.72;
      soundEngine.sfx('gravityFlip');
      battle.screenShake = 5;
    }
    g.drumAngle += g.drumDir * dt * 2.9 * slowMult;
  } else if (d.patternId === 'clock_pendulum_sweep') {
    g.pendulumAngle = Math.sin(d.time * 2.35) * 0.94;
  } else if (d.patternId === 'clock_time_freeze') {
    if (g.timeStopTimer > 0) {
      g.timeStopTimer -= dt;
      if (g.timeStopTimer <= 0) {
        for (const h of d.hazards) {
          if (h.frozen) {
            h.frozen = false;
            h.color = '#fde047';
          }
        }
        soundEngine.sfx('laser');
        battle.screenShake = 6;
      }
    } else {
      g.timeStopCd -= dt;
      if (g.timeStopCd <= 0) {
        g.timeStopTimer = 0.76;
        g.timeStopCd = 2.45;
        soundEngine.sfx('modeShift');
        const pcxNow = d.px + d.pw / 2;
        const pcyNow = d.py + d.ph / 2;
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2 + d.time;
          const sx = bx + bw / 2 + Math.cos(ang) * (bw * 0.42);
          const sy = by + bh / 2 + Math.sin(ang) * (bh * 0.4);
          const aim = Math.atan2(pcyNow - sy, pcxNow - sx);
          d.hazards.push({
            x: sx,
            y: sy,
            vx: Math.cos(aim) * 280,
            vy: Math.sin(aim) * 280,
            r: 10,
            color: '#f43f5e',
            shape: 'diamond',
            frozen: true,
          });
        }
      }
    }
  } else if (d.patternId === 'pylon_tesla_grid') {
    g.safeZone = {
      x: bx + bw / 2 + Math.cos(d.time * 1.15) * (bw * 0.31),
      y: by + bh / 2 + Math.sin(d.time * 1.55) * (bh * 0.27),
      r: 42,
    };
  } else if (d.patternId === 'pylon_magnet_orb') {
    const mx = bx + bw / 2 + Math.cos(d.time * 1.4) * (bw * 0.22);
    const my = by + bh / 2 + Math.sin(d.time * 1.9) * (bh * 0.22);
    g.magnetOrb = { x: mx, y: my, r: 17 };
    const dx = mx - (d.px + d.pw / 2);
    const dy = my - (d.py + d.ph / 2);
    const distM = Math.hypot(dx, dy) || 1;
    if (distM > 22) {
      d.px = Math.max(bx + 4, Math.min(bx + bw - 4 - d.pw, d.px + (dx / distM) * 58 * dt));
      d.py = Math.max(by + 4, Math.min(by + bh - 4 - d.ph, d.py + (dy / distM) * 58 * dt));
    }
  } else {
    g.safeZone = null;
    g.magnetOrb = null;
  }

  spawnPatternHazards(battle, dt * slowMult * diffSpeedMult * (battle.bossSpeedBoost || 1));

  // Duo Partner Coordinated Attacks (while partner is alive!)
  if (battle.partner && !battle.partner.defeated && battle.partner.hp > 0 && d.introDelay <= 0) {
    battle.partner.fireTimer = (battle.partner.fireTimer ?? 1.2) - dt * slowMult;
    if (battle.partner.fireTimer <= 0) {
      battle.partner.fireTimer = 1.35;
      const fromRight = Math.random() > 0.5;
      const sx = fromRight ? bx + bw - 8 : bx + 8;
      const sy = by + 26 + Math.random() * Math.max(40, bh - 52);
      const aim = Math.atan2(d.py + d.ph / 2 - sy, d.px + d.pw / 2 - sx);
      const spd = 175 * slowMult;
      d.hazards.push({
        x: sx,
        y: sy,
        vx: Math.cos(aim) * spd,
        vy: Math.sin(aim) * spd,
        r: 9,
        color: '#facc15',
        shape: 'diamond',
        sourceEnemyId: battle.partner.id,
      });
    }
  }

  const pcx = d.px + d.pw / 2;
  const pcy = d.py + d.ph / 2;
  const hitR = 7.5;
  const grazeR = 27;
  const cxBox = bx + bw / 2;
  const cyBox = by + bh / 2;

  // Pendulum bob collision (clock_pendulum_sweep)
  if (d.patternId === 'clock_pendulum_sweep') {
    const len = bh * 0.72;
    const bobX = cxBox + Math.sin(g.pendulumAngle) * len;
    const bobY = by + 6 + Math.cos(g.pendulumAngle) * len;
    if (Math.hypot(pcx - bobX, pcy - bobY) < 16 + hitR) {
      damagePlayerInBattle(battle, playerState);
    }
  }

  // Steel domino stakes update & collision (tent_zipper_domino)
  if (g.stakes && g.stakes.length > 0) {
    for (const st of g.stakes) {
      st.timer += dt;
      if (!st.active && st.timer >= st.warnTime) {
        st.active = true;
        soundEngine.sfx('attackHit');
      }
      if (st.active && st.timer < st.warnTime + st.activeTime) {
        if (Math.abs(pcx - st.x) < st.w / 2 + 7 && pcy > by + bh - st.h - 6) {
          damagePlayerInBattle(battle, playerState);
        }
      }
    }
    g.stakes = g.stakes.filter((st) => st.timer < st.warnTime + st.activeTime);
  }

  // Update Yellow Soul Justice Shots & Counter-Deflected Orbs!
  if (d.playerShots && d.playerShots.length > 0) {
    for (const s of d.playerShots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (!s.isCounter) {
        for (const h of d.hazards) {
          if (h.dead || h.kind === 'heal' || h.kind === 'soul_strike' || h.kind === 'mirage') continue;
          if (Math.hypot(s.x - h.x, s.y - h.y) < h.r + 14) {
            h.dead = true;
            s.life = 0;
            playerState.tp = Math.min(100, (playerState.tp || 0) + 4);
            const chip = battle.enemy.isScriptedDefeat ? 2 : 8;
            battle.enemy.hp = Math.max(1, battle.enemy.hp - chip);
            battle.enemy.hurtTimer = 0.2;
            soundEngine.sfx('attackHit');
            spawnHitParticles(battle, h.x, h.y, '#fde047', 8);
            addFloatingText(battle, `💛 격추! -${chip}`, h.x, h.y - 12, '#fde047');
            break;
          }
        }
      }
      if (s.life > 0 && s.y <= by - 6) {
        if (s.isCounter) {
          const counterDmg = battle.enemy.isScriptedDefeat ? 6 : 28;
          battle.enemy.hp = Math.max(1, battle.enemy.hp - counterDmg);
          battle.enemy.hurtTimer = 0.36;
          battle.enemy.recoilY = -12;
          battle.screenShake = 8;
          soundEngine.sfx('attackCrit');
          addFloatingText(battle, `⚔️ 카운터 역공!! -${counterDmg}`, 560, 118, '#38bdf8');
          spawnHitParticles(battle, 560, 145, '#38bdf8', 14);
        }
        s.life = 0;
      }
    }
    d.playerShots = d.playerShots.filter((s) => s.life > 0);
  }

  // ⚔️ Counter Parry Mode: Deflect nearby enemy projectiles right back at the boss!
  if (d.mode === 'counter' && d.counterWindow > 0) {
    for (const h of d.hazards) {
      if (h.dead || h.kind === 'heal' || h.kind === 'soul_strike' || h.kind === 'mirage') continue;
      if (Math.hypot(h.x - pcx, h.y - pcy) < h.r + 44) {
        h.dead = true;
        d.playerShots = d.playerShots || [];
        d.playerShots.push({
          x: h.x,
          y: h.y,
          vx: 0,
          vy: -540,
          life: 1.0,
          isCounter: true,
        });
        playerState.hp = Math.min(playerState.maxHp, playerState.hp + 4);
        playerState.tp = Math.min(100, (playerState.tp || 0) + 12);
        battle.parryCount = (battle.parryCount || 0) + 1;
        d.invuln = Math.max(d.invuln, 0.36);
        soundEngine.sfx('attackCrit');
        addFloatingText(battle, '⚡ 패링 반격!! (+4 HP)', pcx, pcy - 24, '#22d3ee');
        spawnHitParticles(battle, h.x, h.y, '#22d3ee', 12);
      }
    }
  }

  const newBursts = [];
  for (const h of d.hazards) {
    h.age = (h.age || 0) + dt;
    if (!h.frozen) {
      if (h.gravity) h.vy += h.gravity * dt * slowMult * diffSpeedMult;
      h.x += h.vx * dt * slowMult * diffSpeedMult;
      h.y += h.vy * dt * slowMult * diffSpeedMult;
    }

    // Purple U-Turn Can / Reverse Mirror Blade warps to the opposite side halfway in!
    if (h.kind === 'uturn' && !h.flipped && d.mode === 'shield') {
      const distC = Math.hypot(h.x - cxBox, h.y - cyBox);
      if (distC < 94) {
        h.flipped = true;
        h.x = cxBox - (h.x - cxBox) * 1.15;
        h.y = cyBox - (h.y - cyBox) * 1.15;
        h.vx = -h.vx;
        h.vy = -h.vy;
        h.color = '#facc15';
        soundEngine.sfx('gravityFlip');
        d.particles.push({ x: h.x, y: h.y, life: 0.25, color: '#e879f9' });
      }
    }

    // Exploding Soap Bomb / Firework / Starfall Nova!
    if (h.kind === 'bomb' && h.age >= (h.explodeAt || 1.05)) {
      h.dead = true;
      const count = h.burstCount || 4;
      const baseAng = h.burstOffset || 0;
      const spd = h.burstSpeed || 175;
      for (let k = 0; k < count; k++) {
        const a = baseAng + (k / count) * Math.PI * 2;
        newBursts.push({
          x: h.x,
          y: h.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 8,
          color: h.burstColor || '#38bdf8',
          shape: h.burstShape || 'bubble',
        });
      }
      d.particles.push({ x: h.x, y: h.y, life: 0.26, color: h.burstColor || '#fde047' });
      continue;
    }

    if (d.mode === 'shield') {
      // Mirage ghost blades pass harmlessly!
      if (h.kind === 'mirage') {
        const distM = Math.hypot(h.x - pcx, h.y - pcy);
        if (distM < 18) h.dead = true;
        continue;
      }
      // Check shield arc interception!
      const dist = Math.hypot(h.x - pcx, h.y - pcy);
      const guardDist = hasParry ? 44 : 36;
      if (dist < guardDist + h.r && dist > 12) {
        const ang = Math.atan2(h.y - pcy, h.x - pcx);
        const dirAngles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
        const targetAng = dirAngles[d.shieldDir];
        let diff = Math.abs(ang - targetAng);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff <= (hasParry ? 0.95 : 0.76)) {
          h.dead = true;
          d.shieldFlash = 0.16;
          battle.parryCount = (battle.parryCount || 0) + 1;
          if (h.kind === 'heal') {
            playerState.hp = Math.min(playerState.maxHp, playerState.hp + 5);
            playerState.tp = Math.min(100, playerState.tp + 12);
            soundEngine.sfx('heal');
            addFloatingText(battle, '+5 HP 잭팟!', pcx, pcy - 22, '#4ade80');
          } else {
            playerState.tp = Math.min(100, playerState.tp + 6);
            soundEngine.sfx('shieldBlock');
          }
          spawnHitParticles(battle, h.x, h.y, h.kind === 'heal' ? '#fde047' : '#4ade80', 8);
          continue;
        }
      }
    }

    if (h.kind === 'mirage') continue;

    const dist = Math.hypot(h.x - pcx, h.y - pcy);
    if (dist < h.r + hitR) {
      if (h.kind === 'heal') {
        playerState.hp = Math.min(playerState.maxHp, playerState.hp + 15);
        playerState.tp = Math.min(100, (playerState.tp || 0) + 10);
        soundEngine.sfx('heal');
        addFloatingText(battle, '+15 HP 💚 영혼 치유!', pcx, pcy - 22, '#4ade80');
        spawnHitParticles(battle, h.x, h.y, '#4ade80', 10);
        h.dead = true;
        continue;
      }
      if (h.kind === 'soul_strike') {
        const bonusDmg = Math.max(42, Math.round(battle.enemy.maxHp * 0.05));
        battle.enemy.hp = Math.max(1, battle.enemy.hp - bonusDmg);
        battle.enemy.hurtTimer = 0.32;
        battle.enemy.recoilY = -10;
        playerState.hp = Math.min(playerState.maxHp, playerState.hp + 6);
        if (battle.omega) {
          battle.omega.beamTimer = 0.65;
          battle.omega.beamColor = '#fde047';
        }
        battle.screenShake = 8;
        soundEngine.sfx('attackCrit');
        addFloatingText(battle, `⚔ 영혼 반격!! -${bonusDmg}`, cxBox, by - 28, '#fde047');
        spawnHitParticles(battle, h.x, h.y, '#fde047', 14);
        h.dead = true;
        continue;
      }
      damagePlayerInBattle(battle, playerState);
      h.dead = true;
    } else if (d.mode !== 'shield' && h.kind !== 'heal' && h.kind !== 'soul_strike' && !h.grazed && dist < h.r + grazeR) {
      h.grazed = true;
      playerState.tp = Math.min(100, playerState.tp + 3);
      soundEngine.sfx('graze');
      d.particles.push({ x: pcx, y: pcy, life: 0.25, color: '#fde047' });
    }
  }
  if (newBursts.length > 0) d.hazards.push(...newBursts);

  const inSafeZone =
    g.safeZone && Math.hypot(pcx - g.safeZone.x, pcy - g.safeZone.y) <= g.safeZone.r;

  for (const l of d.lasers) {
    l.timer += dt;
    if (l.timer >= l.warnTime && !l.fired) {
      l.fired = true;
      soundEngine.sfx('laser');
      battle.screenShake = 6;
    }
    if (l.fired && l.timer < l.warnTime + l.activeTime && !inSafeZone) {
      const hit =
        l.axis === 'h'
          ? Math.abs(pcy - l.pos) < l.thickness / 2 + 8
          : Math.abs(pcx - l.pos) < l.thickness / 2 + 8;
      if (hit) damagePlayerInBattle(battle, playerState);
    }
  }

  d.hazards = d.hazards.filter(
    (h) => !h.dead && h.x > bx - 90 && h.x < bx + bw + 90 && h.y > by - 90 && h.y < by + bh + 90
  );
  d.lasers = d.lasers.filter((l) => l.timer < l.warnTime + l.activeTime);
  d.particles = d.particles
    .map((p) => ({ ...p, life: p.life - dt }))
    .filter((p) => p.life > 0);

  if (playerState.hp <= 0) {
    if (battle.enemy.isAsrielStyle) {
      // Asriel Dreemurr — Unbreakable Determination: "But it refused."
      playerState.hp = playerState.maxHp;
      d.invuln = 2.0;
      battle.asrielRefuseFlash = 2.2;
      battle.screenShake = 14;
      soundEngine.sfx('mercy');
      addFloatingText(battle, '💛 하지만, 영혼은 부서지기를 거부했다!! (HP FULL)', cxBox, cyBox - 24, '#fde047');
      spawnHitParticles(battle, pcx, pcy, '#fde047', 24);
    } else if (battle.omega?.active && battle.omega.soulRescuesLeft > 0) {
      battle.omega.soulRescuesLeft -= 1;
      playerState.hp = Math.max(25, Math.round(playerState.maxHp * 0.72));
      d.invuln = 2.0;
      battle.screenShake = 10;
      soundEngine.sfx('heal');
      addFloatingText(battle, '💚 갇힌 영혼이 너를 붙잡았다!! (HP 회복!)', cxBox, cyBox - 20, '#4ade80');
      spawnHitParticles(battle, pcx, pcy, '#4ade80', 18);
    } else if (battle.enemy.isScriptedDefeat) {
      playerState.hp = 1;
      battle.phase = 'scriptedDefeat';
      battle.resultKind = 'scriptedDefeat';
      battle.message = '💥 압도적인 보라빛 대마법에 쓰러지고 말았다... 그 순간, 소중한 물건들이 눈부시게 빛난다!!';
      soundEngine.sfx('mercy');
      return;
    } else {
      battle.phase = 'defeat';
      battle.resultKind = 'lose';
      battle.message = '으윽... 눈앞이 흐려진다... 마지막 세이브 별에서 다시 일어나자!';
      return;
    }
  }

  // ===== OMEGA FLOWEY-STYLE DODGE-ONLY 6-SOUL REBELLION LOOP =====
  if (battle.omega?.active && d.introDelay <= 0) {
    const om = battle.omega;
    const soulColors = ['#38bdf8', '#fb923c', '#3b82f6', '#c084fc', '#4ade80', '#fde047'];
    const waveTitles = [
      '📺 WAVE 1/6 · 가시 덩굴 & 눈알 악몽!',
      '📺 WAVE 2/6 · CRT 노이즈 폭탄 & 송곳니!',
      '💾 WAVE 3/6 · [FILE 1 LOADED] 세이브 되감기!',
      '👁️ WAVE 4/6 · 감시자 레이저 스캔!',
      '💾 WAVE 5/6 · [FILE 2 LOADED] 차원 균열 폭풍!',
      '🌈 WAVE 6/6 · [LOAD FAILED!!] 6영혼 대반란!!',
    ];
    om.waveTimer += dt;
    if (om.loadGlitchTimer > 0) om.loadGlitchTimer = Math.max(0, om.loadGlitchTimer - dt);
    if (om.beamTimer > 0) om.beamTimer = Math.max(0, om.beamTimer - dt);

    // Friendly Soul Aid drops: Emerald Healing Hearts & Golden Soul Counter-Strike Orbs!
    om.soulHealTimer -= dt;
    if (om.soulHealTimer <= 0) {
      om.soulHealTimer = om.wave >= 4 ? 2.1 : 2.8;
      d.hazards.push({
        x: bx + 48 + Math.random() * Math.max(40, bw - 96),
        y: by - 10,
        vx: (Math.random() - 0.5) * 40,
        vy: 96,
        r: 11,
        kind: 'heal',
        color: '#4ade80',
        shape: 'heart',
      });
    }
    om.soulStrikeTimer -= dt;
    if (om.soulStrikeTimer <= 0) {
      om.soulStrikeTimer = 4.2;
      d.hazards.push({
        x: bx + 56 + Math.random() * Math.max(40, bw - 112),
        y: by - 10,
        vx: (Math.random() - 0.5) * 30,
        vy: 82,
        r: 12,
        kind: 'soul_strike',
        color: '#fde047',
        shape: 'star',
      });
    }

    if (om.waveTimer >= om.waveDuration) {
      om.wave += 1;
      om.waveTimer = 0;
      om.soulsFreed = Math.min(6, om.wave);
      const defSteps = [999, 666, 333, 120, 40, 0, 0];
      om.def = defSteps[Math.min(defSteps.length - 1, om.wave)];
      battle.enemy.curDef = om.def;
      const soulCol = soulColors[(om.wave - 1) % soulColors.length];
      om.beamTimer = 1.0;
      om.beamColor = soulCol;
      battle.enemy.hurtTimer = 0.48;
      battle.enemy.recoilY = -16;
      battle.screenShake = 13;
      soundEngine.sfx('attackCrit');

      if (om.wave >= om.totalWaves) {
        // ALL 6 SOULS REBELLED -> FINAL RAINBOW OBLITERATION VICTORY!!
        battle.enemy.hp = 0;
        battle.phase = 'victory';
        battle.resultKind = 'omega_win';
        battle.message =
          '🌈 6개의 마력 영혼이 완전히 반란을 일으켰다!! [FILE LOAD FAILED] 오메가 마력 괴한의 기괴한 몸체가 산산조각 났다!! (Enter로 엔딩 보기!)';
        soundEngine.sfx('victory');
        return;
      }

      const waveDmg = Math.max(110, Math.round(battle.enemy.maxHp * 0.165));
      battle.enemy.hp = Math.max(1, battle.enemy.hp - waveDmg);
      d.hazards = d.hazards.filter((h) => h.kind === 'heal' || h.kind === 'soul_strike');
      d.lasers = [];
      d.patternName = waveTitles[om.wave] || waveTitles[waveTitles.length - 1];
      battle.enemy.quote = battle.enemy.quotes[om.wave % battle.enemy.quotes.length];

      if (om.wave === 2) {
        om.loadGlitchTimer = 2.0;
        om.loadGlitchText = '💾 FILE 1 LOADED... 키히히! 끝나지 않아!!';
        battle.metaSystem.glitchFlash = 1.0;
      } else if (om.wave === 4) {
        om.loadGlitchTimer = 2.0;
        om.loadGlitchText = '💾 FILE 2 LOADED... 세이브를 되감았다!!';
        battle.metaSystem.glitchFlash = 1.0;
      } else if (om.wave === 5) {
        om.loadGlitchTimer = 2.6;
        om.loadGlitchText = '❌ ERROR: FILE LOAD FAILED!! 6영혼 대반란 · DEF → 0!!';
        battle.metaSystem.glitchFlash = 1.0;
        battle.enemy.phase2Triggered = true;
      }

      addFloatingText(
        battle,
        `✨ 영혼 ${om.soulsFreed}/6 해방!! -${waveDmg} (DEF ${om.def})`,
        cxBox,
        by - 26,
        soulCol
      );
      spawnHitParticles(battle, cxBox, by - 95, soulCol, 24);
    }
    return;
  }

  if (d.time >= d.duration) {
    battle.turn += 1;
    const villainTargetTurns = battle.route === 'pacifist' ? 10 : 8;
    if (battle.enemy.isScriptedDefeat && battle.turn >= villainTargetTurns) {
      if (battle.route === 'pacifist') {
        battle.phase = 'pacifistMiracle';
        battle.resultKind = 'pacifistMiracle';
        battle.message =
          '✨ 10턴의 차원 대마법을 끝까지 버텨냈다!! 그때, 그동안 자비로 정화한 모든 수호자들과 8유물이 알현실로 쏟아져 들어온다!!';
      } else {
        battle.phase = 'scriptedDefeat';
        battle.resultKind = 'scriptedDefeat';
        battle.message =
          '💥 괴한의 최후의 대마법이 방 전체를 뒤덮었다! 그 순간 유물들이 빛나며 기적적인 탈출구가 열린다!!';
      }
      soundEngine.sfx('mercy');
      return;
    }

    let phase2Msg = '';
    if (
      battle.enemy.phase2Turn &&
      !battle.enemy.phase2Triggered &&
      battle.turn >= battle.enemy.phase2Turn
    ) {
      battle.enemy.phase2Triggered = true;
      battle.enemy.curAtk += 1;
      battle.screenShake = 12;
      soundEngine.sfx('modeShift');
      phase2Msg = `⚠️ ${battle.enemy.phase2Text}\n`;
    }

    if (battle.atkBoostTurns > 0) battle.atkBoostTurns -= 1;
    if (battle.defBoostTurns > 0) battle.defBoostTurns -= 1;
    if (battle.speedTurns > 0) battle.speedTurns -= 1;
    if (battle.slowTurns > 0) battle.slowTurns -= 1;
    const eqArmor = ARMORS[playerState.armorId] || ARMORS.hoodie;
    if (eqArmor?.tpRegen > 0) {
      playerState.tp = Math.min(100, (playerState.tp || 0) + eqArmor.tpRegen);
    }
    // Reset party turn queue for the new round!
    battle.selectingIdx = 0;
    battle.queuedActions = [];
    battle.reservedTp = 0;
    battle.execQueue = [];
    battle.currentActorId = (battle.partyOrder && battle.partyOrder[0]) || 'hero';
    battle.phase = 'menu';
    battle.enemy.quote = battle.enemy.quotes[battle.turn % battle.enemy.quotes.length] || '...';

    const sp = evaluateSpareStatus(battle);
    if (sp.canSpare) {
      battle.enemy.mercyGlow = 1;
      battle.message = `${phase2Msg}💛 [${battle.enemy.name}]의 기세가 부드러워졌다...`;
    } else {
      battle.message = `${phase2Msg}[${battle.enemy.name}]이(가) 다음 공격을 준비하고 있다!`;
    }
  }
}

function damagePlayerInBattle(battle, playerState) {
  const d = battle.dodge;
  if (d.invuln > 0) return;
  const hasParry = playerState.relics.includes('parry');
  const eqArmor = ARMORS[playerState.armorId] || ARMORS.hoodie;
  const armorDef = Math.floor((eqArmor?.def || 0) * 0.55);
  let dmg = Math.max(2, battle.enemy.curAtk - Math.floor(playerState.level / 2) - armorDef - (hasParry ? 2 : 0));
  if (battle.defBoostTurns > 0) dmg = Math.max(2, Math.round(dmg * 0.62));
  if (battle.shieldHits > 0) {
    battle.shieldHits -= 1;
    dmg = Math.max(1, Math.round(dmg * 0.5));
  }
  playerState.hp = Math.max(0, playerState.hp - dmg);
  d.invuln = 1.2;
  battle.screenShake = 8;
  soundEngine.sfx('playerHurt');
  addFloatingText(battle, `-${dmg}`, d.px + 12, d.py - 8, '#fb7185');
}

function spawnPatternHazards(battle, dt) {
  const d = battle.dodge;
  const g = d.gimmick;
  const bx = BATTLE_BOX.x;
  const by = BATTLE_BOX.y;
  const bw = BATTLE_BOX.w;
  const bh = BATTLE_BOX.h;
  const cx = bx + bw / 2;
  const cy = by + bh / 2;
  d.spawnTimer -= dt;
  if (d.patternId !== 'vac_cyclone_trash') {
    d.windForceX = d.patternId === 'vac_suction' ? -110 : 0;
  }
  if (d.spawnTimer > 0) return;
  d.subTick += 1;

  // ====== 4-DIRECTIONAL SHIELD GUARD BOSS PATTERNS ======
  if (d.mode === 'shield') {
    const dist = 205;
    const makeShieldBullet = (dir, speed, extra = {}) => {
      const spawns = [
        { x: cx + dist, y: cy, vx: -speed, vy: 0 },
        { x: cx, y: cy + dist * 0.65, vx: 0, vy: -speed * 0.78 },
        { x: cx - dist, y: cy, vx: speed, vy: 0 },
        { x: cx, y: cy - dist * 0.65, vx: 0, vy: speed * 0.78 },
      ];
      return {
        ...spawns[dir],
        r: 10,
        color: dir % 2 === 0 ? '#38bdf8' : '#facc15',
        shape: 'arrow',
        ...extra,
      };
    };

    if (d.patternId === 'vend_jackpot_slot') {
      d.spawnTimer = 0.56;
      const icons = ['🍒', '🍋', '💎', '7️⃣'];
      if (d.subTick % 4 === 1) {
        const roll = d.subTick % 12 === 1 ? 3 : Math.floor(Math.random() * 3);
        g.slotSymbols = roll === 3 ? ['7️⃣', '7️⃣', '7️⃣'] : [icons[roll], icons[(roll + 1) % 3], icons[roll]];
        g.slotBanner = roll === 3 ? '🎰 777 황금 회복 캔!' : roll === 2 ? '💎 유턴 부메랑 캔!' : '🍒 탄산 연타!';
      }
      const dir = Math.floor(Math.random() * 4);
      const isHeal = d.subTick % 5 === 0;
      const isUturn = !isHeal && d.subTick % 3 === 0;
      d.hazards.push(
        makeShieldBullet(dir, 225, {
          kind: isHeal ? 'heal' : isUturn ? 'uturn' : 'normal',
          color: isHeal ? '#4ade80' : isUturn ? '#e879f9' : '#38bdf8',
          r: isHeal ? 12 : 10,
        })
      );
      return;
    }

    if (d.patternId === 'vend_reverse_can') {
      d.spawnTimer = 0.52;
      const dir = (d.subTick * 3) % 4;
      const isUturn = d.subTick % 2 === 0;
      d.hazards.push(
        makeShieldBullet(dir, 232, {
          kind: isUturn ? 'uturn' : 'normal',
          color: isUturn ? '#e879f9' : '#38bdf8',
        })
      );
      return;
    }

    if (d.patternId === 'mirror_kaleidoscope') {
      d.spawnTimer = 0.58;
      const realDir = Math.floor(Math.random() * 4);
      const isUturn = d.subTick % 3 === 0;
      d.hazards.push(
        makeShieldBullet(realDir, 225, {
          kind: isUturn ? 'uturn' : 'normal',
          color: isUturn ? '#e879f9' : '#38bdf8',
          shape: 'diamond',
        })
      );
      // Spawn a translucent fake mirage shard from another side to bait!
      const fakeDir = (realDir + 1 + (d.subTick % 2)) % 4;
      d.hazards.push(
        makeShieldBullet(fakeDir, 210, {
          kind: 'mirage',
          color: 'rgba(148, 163, 184, 0.42)',
          shape: 'diamond',
        })
      );
      return;
    }

    if (d.patternId === 'punchbag_counter_rush') {
      d.spawnTimer = 0.46;
      // Alternating 1-2 boxing combos + purple U-turn hook + golden heal glove!
      const seq = [0, 2, 3, 1, 0, 2, 1, 3];
      const dir = seq[d.subTick % seq.length];
      const isHeal = d.subTick % 6 === 0;
      const isUturn = !isHeal && d.subTick % 4 === 0;
      d.hazards.push(
        makeShieldBullet(dir, 240, {
          kind: isHeal ? 'heal' : isUturn ? 'uturn' : 'normal',
          color: isHeal ? '#4ade80' : isUturn ? '#e879f9' : '#f97316',
          r: isHeal ? 12 : 11,
        })
      );
      return;
    }

    if (d.patternId === 'mirror_prism_combo') {
      d.spawnTimer = 0.44;
      const cw = Math.floor(d.subTick / 4) % 2 === 0;
      const dir = cw ? d.subTick % 4 : (4 - (d.subTick % 4)) % 4;
      const isHeal = d.subTick % 6 === 0;
      d.hazards.push(
        makeShieldBullet(dir, 238, {
          kind: isHeal ? 'heal' : 'normal',
          color: isHeal ? '#4ade80' : ['#f43f5e', '#facc15', '#38bdf8', '#c084fc'][dir],
          shape: 'diamond',
        })
      );
      return;
    }

    d.spawnTimer = 0.58;
    const dir = Math.floor(Math.random() * 4);
    d.hazards.push(makeShieldBullet(dir, 210));
    return;
  }

  // ====== GRAVITY FLIP BOSS PATTERNS (Clockknight) ======
  if (d.mode === 'gravity') {
    if (d.patternId === 'clock_pendulum_sweep') {
      d.spawnTimer = 0.62;
      const fromRight = d.subTick % 2 === 0;
      const onCeiling = d.subTick % 3 === 0;
      d.hazards.push({
        x: fromRight ? bx + bw + 14 : bx - 14,
        y: onCeiling ? by + 24 : by + bh - 24,
        vx: fromRight ? -245 : 245,
        vy: 0,
        r: 12,
        color: onCeiling ? '#e879f9' : '#facc15',
        shape: 'ring',
      });
      return;
    }
    if (d.patternId === 'clock_time_freeze') {
      d.spawnTimer = 0.68;
      const fromRight = d.subTick % 2 === 0;
      d.hazards.push({
        x: fromRight ? bx + bw + 14 : bx - 14,
        y: d.gravityDir > 0 ? by + bh - 22 : by + 22,
        vx: fromRight ? -240 : 240,
        vy: 0,
        r: 11,
        color: '#38bdf8',
        shape: 'ring',
      });
      return;
    }
    d.spawnTimer = 0.56;
    const fromRight = d.subTick % 2 === 0;
    const onCeiling = d.subTick % 3 === 0;
    d.hazards.push({
      x: fromRight ? bx + bw + 14 : bx - 14,
      y: onCeiling ? by + 24 : by + bh - 24,
      vx: fromRight ? -255 : 255,
      vy: 0,
      r: 13,
      color: onCeiling ? '#e879f9' : '#facc15',
      shape: 'ring',
    });
    return;
  }

  // ====== BESPOKE BOSS PATTERNS (JUMP & FLIGHT) ======
  switch (d.patternId) {
    // --- Ch.1 Midboss: Vacuum ---
    case 'vac_cyclone_trash': {
      d.spawnTimer = g.suctionSurge ? 0.44 : 0.62;
      const lane = d.subTick % 3;
      const yPos = lane === 0 ? by + bh - 22 : lane === 1 ? by + bh - 92 : by + bh - 140;
      d.hazards.push({
        x: bx + bw + 14,
        y: yPos,
        vx: g.suctionSurge ? -285 : -220,
        vy: 0,
        r: lane === 0 ? 12 : 10,
        color: lane === 0 ? '#c084fc' : lane === 1 ? '#fde047' : '#38bdf8',
        shape: lane === 1 ? 'toast' : 'dust',
      });
      break;
    }
    case 'vac_cord_whip': {
      d.spawnTimer = 0.68;
      const fromRight = d.subTick % 2 === 0;
      // Bouncing jump-rope electric wave!
      d.hazards.push({
        x: fromRight ? bx + bw + 12 : bx - 12,
        y: by + bh - 26,
        vx: fromRight ? -245 : 245,
        vy: -220,
        gravity: 540,
        r: 12,
        color: '#facc15',
        shape: 'ring',
      });
      if (d.subTick % 2 === 0) {
        d.hazards.push({
          x: fromRight ? bx + bw + 12 : bx - 12,
          y: by + bh - 20,
          vx: fromRight ? -275 : 275,
          vy: 0,
          r: 10,
          color: '#38bdf8',
          shape: 'diamond',
        });
      }
      break;
    }

    // --- Ch.1 Boss: Washer ---
    case 'washer_spin_drum': {
      d.spawnTimer = 0.34;
      const ang = g.drumAngle * 1.4;
      for (let arm = 0; arm < 2; arm++) {
        const a = ang + arm * Math.PI;
        d.hazards.push({
          x: cx + Math.cos(a) * 28,
          y: cy + Math.sin(a) * 22,
          vx: Math.cos(a) * 190,
          vy: Math.sin(a) * 155,
          r: 9,
          color: g.drumDir > 0 ? '#38bdf8' : '#e879f9',
          shape: 'bubble',
        });
      }
      break;
    }
    case 'washer_foam_wave': {
      d.spawnTimer = 0.68;
      const fromTop = d.subTick % 2 === 0;
      // Floating soap bomb that bursts into 4-way cross bubbles!
      d.hazards.push({
        x: bx + 70 + Math.random() * (bw - 140),
        y: fromTop ? by + 16 : by + bh - 16,
        vx: (Math.random() - 0.5) * 60,
        vy: fromTop ? 82 : -82,
        r: 13,
        color: '#f472b6',
        shape: 'bubble',
        kind: 'bomb',
        explodeAt: 0.95,
        burstCount: 4,
        burstOffset: (d.subTick % 2) * (Math.PI / 4),
        burstSpeed: 180,
        burstColor: '#38bdf8',
        burstShape: 'bubble',
      });
      break;
    }

    // --- Ch.3 Midboss: Tent ---
    case 'tent_zipper_domino': {
      d.spawnTimer = 0.42;
      const leftToRight = Math.floor(d.subTick / 6) % 2 === 0;
      const idx = (d.subTick - 1) % 6;
      const stakeX = leftToRight
        ? bx + 65 + idx * ((bw - 130) / 5)
        : bx + bw - 65 - idx * ((bw - 130) / 5);
      g.stakes.push({
        x: stakeX,
        w: 28,
        h: 74,
        warnTime: 0.58,
        activeTime: 0.36,
        timer: 0,
        active: false,
      });
      if (d.subTick % 3 === 0) {
        d.hazards.push({
          x: leftToRight ? bx - 10 : bx + bw + 10,
          y: by + bh - 110,
          vx: leftToRight ? 210 : -210,
          vy: 0,
          r: 9,
          color: '#fb923c',
          shape: 'diamond',
        });
      }
      break;
    }
    case 'tent_bonfire_fireworks': {
      d.spawnTimer = 0.62;
      // Bonfire at bottom-center launches firework bombs!
      d.hazards.push({
        x: cx,
        y: by + bh - 18,
        vx: (Math.random() - 0.5) * 240,
        vy: -245 - Math.random() * 55,
        gravity: 340,
        r: 12,
        color: '#f97316',
        shape: 'fire',
        kind: 'bomb',
        explodeAt: 0.72,
        burstCount: 4,
        burstOffset: Math.PI / 4,
        burstSpeed: 165,
        burstColor: '#fde047',
        burstShape: 'diamond',
      });
      break;
    }

    // --- Ch.3 Boss: Pylon ---
    case 'pylon_tesla_grid': {
      d.spawnTimer = 0.86;
      const isHoriz = d.subTick % 2 === 1;
      d.lasers.push({
        axis: isHoriz ? 'h' : 'v',
        pos: isHoriz ? by + 30 + Math.random() * (bh - 60) : bx + 60 + Math.random() * (bw - 120),
        thickness: 24,
        warnTime: 0.74,
        activeTime: 0.34,
        timer: 0,
        fired: false,
      });
      if (d.subTick % 2 === 0) {
        const a = d.subTick * 0.9;
        d.hazards.push({
          x: bx + (d.subTick % 4 === 0 ? 12 : bw - 12),
          y: by + 24 + (d.subTick % 3) * 65,
          vx: Math.cos(a) * 165,
          vy: Math.sin(a) * 140,
          r: 8,
          color: '#fde047',
          shape: 'diamond',
        });
      }
      break;
    }
    case 'pylon_magnet_orb': {
      d.spawnTimer = 0.42;
      const ox = g.magnetOrb ? g.magnetOrb.x : cx;
      const oy = g.magnetOrb ? g.magnetOrb.y : cy;
      const baseA = d.subTick * 0.65;
      for (let k = 0; k < 3; k++) {
        const a = baseA + (k / 3) * Math.PI * 2;
        d.hazards.push({
          x: ox,
          y: oy,
          vx: Math.cos(a) * 175,
          vy: Math.sin(a) * 155,
          r: 8,
          color: k === 0 ? '#c084fc' : '#38bdf8',
          shape: 'ring',
        });
      }
      break;
    }

    // --- Ch.4 Final Boss: Villain ---
    case 'villain_dimension_slash': {
      d.spawnTimer = 0.56;
      if (d.subTick % 2 === 0) {
        const isHoriz = d.subTick % 4 === 0;
        d.lasers.push({
          axis: isHoriz ? 'h' : 'v',
          pos: isHoriz ? by + 28 + Math.random() * (bh - 56) : bx + 55 + Math.random() * (bw - 110),
          thickness: 22,
          warnTime: 0.68,
          activeTime: 0.3,
          timer: 0,
          fired: false,
        });
      }
      const a = d.subTick * 0.62;
      for (let k = 0; k < 2; k++) {
        const ang = a + k * Math.PI;
        d.hazards.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * 205,
          vy: Math.sin(ang) * 170,
          r: 9,
          color: k === 0 ? '#e879f9' : '#f43f5e',
          shape: 'diamond',
        });
      }
      break;
    }
    case 'villain_starfall_nova': {
      d.spawnTimer = 0.64;
      d.hazards.push({
        x: bx + 65 + Math.random() * (bw - 130),
        y: by - 8,
        vx: (Math.random() - 0.5) * 90,
        vy: 110,
        r: 12,
        color: '#e879f9',
        shape: 'diamond',
        kind: 'bomb',
        explodeAt: 0.85,
        burstCount: 6,
        burstOffset: d.subTick * 0.4,
        burstSpeed: 185,
        burstColor: '#f43f5e',
        burstShape: 'diamond',
      });
      break;
    }

    case 'mom_tears_barrage': {
      d.spawnTimer = 0.36;
      // Falling teardrops from top + gentle radial tear ring from center!
      d.hazards.push({
        x: bx + 24 + Math.random() * (bw - 48),
        y: by - 8,
        vx: (Math.random() - 0.5) * 45,
        vy: 175 + Math.random() * 55,
        r: 9,
        color: '#38bdf8',
        shape: 'bubble',
      });
      if (d.subTick % 3 === 0) {
        const a = d.subTick * 0.55;
        for (let k = 0; k < 2; k++) {
          const ang = a + k * Math.PI;
          d.hazards.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * 185,
            vy: Math.sin(ang) * 155,
            r: 9,
            color: k === 0 ? '#f472b6' : '#bae6fd',
            shape: 'ring',
          });
        }
      }
      break;
    }

    // --- Normal Enemy Patterns ---
    case 'clock_rings': {
      d.spawnTimer = 0.76;
      const fromRight = d.subTick % 2 === 0;
      d.hazards.push({
        x: fromRight ? bx + bw + 14 : bx - 14,
        y: by + bh - 22 - (d.subTick % 3 === 0 ? 64 : 0),
        vx: fromRight ? -215 : 215,
        vy: 0,
        r: 11,
        color: '#facc15',
        shape: 'ring',
      });
      break;
    }
    case 'clock_hands': {
      d.spawnTimer = 0.48;
      const angle = d.subTick * 0.7;
      for (let k = 0; k < 2; k++) {
        const a = angle + k * Math.PI;
        d.hazards.push({
          x: bx + bw / 2,
          y: by + bh / 2,
          vx: Math.cos(a) * 185,
          vy: Math.sin(a) * 155,
          r: 9,
          color: k === 0 ? '#fde047' : '#f87171',
          shape: 'diamond',
        });
      }
      break;
    }
    case 'toast_pop': {
      d.spawnTimer = 0.56;
      d.hazards.push({
        x: bx + 60 + Math.random() * (bw - 120),
        y: by + bh + 6,
        vx: (Math.random() - 0.5) * 130,
        vy: -390 - Math.random() * 65,
        gravity: 690,
        r: 12,
        color: '#f59e0b',
        shape: 'toast',
      });
      break;
    }
    case 'toast_crumbs': {
      d.spawnTimer = 0.28;
      d.hazards.push({
        x: bx + 20 + Math.random() * (bw - 40),
        y: by - 10,
        vx: (Math.random() - 0.5) * 70,
        vy: 165 + Math.random() * 60,
        r: 8,
        color: '#38bdf8',
        shape: 'fire',
      });
      break;
    }
    case 'iron_charge': {
      d.spawnTimer = 0.72;
      const left = d.subTick % 2 === 1;
      d.hazards.push({
        x: left ? bx - 14 : bx + bw + 14,
        y: by + bh - 20,
        vx: left ? 285 : -285,
        vy: 0,
        r: 15,
        color: '#f97316',
        shape: 'toast',
      });
      break;
    }
    case 'vac_suction': {
      d.spawnTimer = 0.56;
      d.hazards.push({
        x: bx + bw + 14,
        y: by + bh - 22 - (d.subTick % 3) * 58,
        vx: -255,
        vy: 0,
        r: 11,
        color: '#c084fc',
        shape: 'dust',
      });
      break;
    }
    case 'vac_debris':
    case 'fan_blades': {
      d.spawnTimer = 0.45;
      for (let i = -1; i <= 1; i++) {
        const ang = d.subTick * 0.45 + i * 0.42;
        d.hazards.push({
          x: bx + 20,
          y: by + bh / 2,
          vx: Math.cos(ang) * 210,
          vy: Math.sin(ang) * 180,
          r: 9,
          color: '#e879f9',
          shape: 'dust',
        });
      }
      break;
    }
    case 'micro_laser': {
      d.spawnTimer = 0.98;
      const isHoriz = d.subTick % 2 === 1;
      d.lasers.push({
        axis: isHoriz ? 'h' : 'v',
        pos: isHoriz ? by + 36 + Math.random() * (bh - 64) : bx + 65 + Math.random() * (bw - 130),
        thickness: 22,
        warnTime: 0.74,
        activeTime: 0.34,
        timer: 0,
        fired: false,
      });
      break;
    }
    case 'micro_plate':
    case 'washer_vortex': {
      d.spawnTimer = 0.36;
      const ang = d.subTick * 0.56;
      for (let arm = 0; arm < 2; arm++) {
        const a = ang + arm * Math.PI;
        d.hazards.push({
          x: bx + bw / 2,
          y: by + bh / 2,
          vx: Math.cos(a) * 185,
          vy: Math.sin(a) * 155,
          r: 9,
          color: arm === 0 ? '#38bdf8' : '#e879f9',
          shape: 'bubble',
        });
      }
      break;
    }
    case 'washer_waves':
    case 'washer_hybrid': {
      if (d.mode === 'flight') {
        d.spawnTimer = 0.32;
        const a = d.subTick * 0.6;
        for (let k = 0; k < 2; k++) {
          d.hazards.push({
            x: bx + bw / 2,
            y: by + bh / 2,
            vx: Math.cos(a + k * Math.PI) * 195,
            vy: Math.sin(a + k * Math.PI) * 160,
            r: 9,
            color: k === 0 ? '#e879f9' : '#38bdf8',
            shape: 'bubble',
          });
        }
      } else {
        d.spawnTimer = 0.6;
        const fromRight = d.subTick % 2 === 0;
        d.hazards.push({
          x: fromRight ? bx + bw + 16 : bx - 16,
          y: by + bh - 22,
          vx: fromRight ? -265 : 265,
          vy: 0,
          r: 15,
          color: '#38bdf8',
          shape: 'bubble',
        });
      }
      break;
    }
    // ===== OMEGA FLOWEY-STYLE 6-WAVE NIGHTMARE PATTERNS (DODGE-ONLY!) =====
    case 'omega_nightmare_wave': {
      const wIdx = battle.omega ? battle.omega.wave : 0;
      if (wIdx === 0) {
        // Wave 1: Thorny Vine whips + Bloodshot Staring Eyeballs!
        d.spawnTimer = 0.44;
        const fromLeft = d.subTick % 2 === 0;
        const yPos = by + 24 + ((d.subTick * 43) % Math.max(40, bh - 48));
        d.hazards.push({
          x: fromLeft ? bx - 14 : bx + bw + 14,
          y: yPos,
          vx: fromLeft ? 205 : -205,
          vy: Math.sin(d.subTick) * 35,
          r: 10,
          omegaKind: d.subTick % 3 === 0 ? 'eye' : 'vine',
          color: '#e11d48',
        });
      } else if (wIdx === 1) {
        // Wave 2: CRT Static Bombs bursting into 4-way X + Chomping Fangs!
        d.spawnTimer = 0.62;
        if (d.subTick % 2 === 0) {
          d.hazards.push({
            x: bx + 65 + Math.random() * Math.max(60, bw - 130),
            y: by - 10,
            vx: (Math.random() - 0.5) * 45,
            vy: 92,
            r: 12,
            omegaKind: 'glitch',
            kind: 'bomb',
            explodeAt: 0.95,
            burstCount: 4,
            burstOffset: (d.subTick % 2) * (Math.PI / 4),
            burstSpeed: 165,
            burstColor: '#e879f9',
          });
        } else {
          const fromTop = d.subTick % 4 === 1;
          d.hazards.push({
            x: bx + 35 + ((d.subTick * 79) % Math.max(50, bw - 70)),
            y: fromTop ? by - 10 : by + bh + 10,
            vx: 0,
            vy: fromTop ? 180 : -180,
            r: 11,
            omegaKind: 'teeth',
            color: '#f8fafc',
          });
        }
      } else if (wIdx === 2) {
        // Wave 3: Spiral Finger-Gun Glitch Stars + Periodic Laser!
        d.spawnTimer = 0.42;
        const a = d.subTick * 0.62;
        for (let arm = 0; arm < 2; arm++) {
          const ang = a + arm * Math.PI;
          d.hazards.push({
            x: bx + bw / 2 + Math.cos(ang) * 18,
            y: by + 16,
            vx: Math.cos(ang) * 165,
            vy: Math.abs(Math.sin(ang)) * 135 + 55,
            r: 9,
            omegaKind: arm === 0 ? 'glitch' : 'eye',
            color: '#22c55e',
          });
        }
        if (d.subTick % 4 === 0) {
          d.lasers.push({
            axis: 'h',
            pos: by + 32 + Math.random() * Math.max(40, bh - 64),
            thickness: 22,
            warnTime: 0.78,
            activeTime: 0.32,
            timer: 0,
            fired: false,
          });
        }
      } else if (wIdx === 3) {
        // Wave 4: Watcher Crosshair Lasers + Thorny Vine Volley!
        d.spawnTimer = 0.56;
        if (d.subTick % 2 === 0) {
          const horiz = d.subTick % 4 === 0;
          d.lasers.push({
            axis: horiz ? 'h' : 'v',
            pos: horiz
              ? by + 28 + Math.random() * Math.max(40, bh - 56)
              : bx + 54 + Math.random() * Math.max(60, bw - 108),
            thickness: 22,
            warnTime: 0.76,
            activeTime: 0.32,
            timer: 0,
            fired: false,
          });
        } else {
          const fromRight = d.subTick % 3 === 0;
          d.hazards.push({
            x: fromRight ? bx + bw + 12 : bx - 12,
            y: d.py + d.ph / 2 + (Math.random() - 0.5) * 65,
            vx: fromRight ? -210 : 210,
            vy: 0,
            r: 10,
            omegaKind: 'vine',
            color: '#4ade80',
          });
        }
      } else if (wIdx === 4) {
        // Wave 5: Chaotic Eyeball Rain + Glitch Bombs!
        d.spawnTimer = 0.45;
        d.hazards.push({
          x: bx + 32 + Math.random() * Math.max(50, bw - 64),
          y: by - 10,
          vx: (Math.random() - 0.5) * 90,
          vy: 155 + Math.random() * 45,
          r: 10,
          omegaKind: d.subTick % 2 === 0 ? 'eye' : 'teeth',
          color: '#e11d48',
        });
        if (d.subTick % 3 === 0) {
          d.hazards.push({
            x: bx + bw / 2 + (Math.random() - 0.5) * 180,
            y: by + bh + 10,
            vx: 0,
            vy: -110,
            r: 12,
            omegaKind: 'glitch',
            kind: 'bomb',
            explodeAt: 0.88,
            burstCount: 4,
            burstOffset: Math.PI / 4,
            burstSpeed: 155,
            burstColor: '#fde047',
          });
        }
      } else {
        // Wave 6: Final 6-Soul Rebellion Climax!
        d.spawnTimer = 0.42;
        const fromLeft = d.subTick % 2 === 0;
        d.hazards.push({
          x: fromLeft ? bx - 12 : bx + bw + 12,
          y: by + 22 + Math.random() * Math.max(40, bh - 44),
          vx: fromLeft ? 205 : -205,
          vy: (Math.random() - 0.5) * 55,
          r: 10,
          omegaKind: ['eye', 'vine', 'teeth', 'glitch'][d.subTick % 4],
          color: '#e11d48',
        });
      }
      break;
    }

    // ===== ASRIEL DREEMURR-STYLE RAINBOW COSMIC PATTERNS (PACIFIST FINAL BOSS!) =====
    case 'asriel_star_blazing': {
      // Giant diagonal falling rainbow stars bursting into 6 mini-stars!
      d.spawnTimer = 0.64;
      const fromRight = d.subTick % 2 === 0;
      d.hazards.push({
        x: fromRight ? bx + bw - 30 - Math.random() * 160 : bx + 30 + Math.random() * 160,
        y: by - 12,
        vx: fromRight ? -85 : 85,
        vy: 135,
        r: 13,
        color: '#fde047',
        shape: 'star',
        kind: 'bomb',
        explodeAt: 0.85,
        burstCount: 6,
        burstOffset: (d.subTick % 2) * (Math.PI / 6),
        burstSpeed: 155,
        burstColor: '#f472b6',
        burstShape: 'star',
      });
      break;
    }
    case 'asriel_shocker_breaker': {
      // Rhythmic sweeping vertical rainbow lightning columns + drifting star sparks!
      d.spawnTimer = 0.52;
      const colCount = 6;
      const colIdx = (d.subTick - 1) % colCount;
      const sweepRight = Math.floor((d.subTick - 1) / colCount) % 2 === 0;
      const posIdx = sweepRight ? colIdx : colCount - 1 - colIdx;
      const lx = bx + 48 + posIdx * ((bw - 96) / (colCount - 1));
      d.lasers.push({
        axis: 'v',
        pos: lx,
        thickness: 26,
        warnTime: 0.72,
        activeTime: 0.34,
        timer: 0,
        fired: false,
      });
      if (d.subTick % 2 === 0) {
        d.hazards.push({
          x: lx,
          y: by + bh - 14,
          vx: (Math.random() - 0.5) * 140,
          vy: -135,
          r: 8,
          color: '#38bdf8',
          shape: 'star',
        });
      }
      break;
    }
    case 'asriel_chaos_saber': {
      // Twin sweeping Chaos Sabers slashing alternating left & right + star sparks!
      d.spawnTimer = 0.48;
      const fromLeft = d.subTick % 2 === 0;
      const laneY = by + 30 + ((d.subTick * 47) % Math.max(40, bh - 60));
      d.hazards.push({
        x: fromLeft ? bx - 16 : bx + bw + 16,
        y: laneY,
        vx: fromLeft ? 245 : -245,
        vy: 0,
        r: 12,
        asrielKind: 'saber',
        color: '#e879f9',
      });
      if (d.subTick % 2 === 0) {
        d.hazards.push({
          x: bx + bw / 2 + (Math.random() - 0.5) * (bw * 0.7),
          y: by - 10,
          vx: (Math.random() - 0.5) * 60,
          vy: 120,
          r: 8,
          color: '#fde047',
          shape: 'star',
        });
      }
      break;
    }
    case 'asriel_hyper_goner': {
      // Swirling rainbow star vortex orbiting around the arena + periodic emerald Dream-Heart!
      d.spawnTimer = 0.36;
      const ang = d.subTick * 0.58;
      for (let k = 0; k < 2; k++) {
        const a = ang + k * Math.PI;
        const edgeX = bx + bw / 2 + Math.cos(a) * (bw * 0.54);
        const edgeY = by + bh / 2 + Math.sin(a) * (bh * 0.56);
        d.hazards.push({
          x: edgeX,
          y: edgeY,
          vx: -Math.cos(a) * 145,
          vy: -Math.sin(a) * 115,
          r: 9,
          color: k === 0 ? '#fde047' : '#38bdf8',
          shape: 'star',
        });
      }
      if (d.subTick % 7 === 0) {
        d.hazards.push({
          x: bx + 60 + Math.random() * Math.max(40, bw - 120),
          y: by - 10,
          vx: 0,
          vy: 90,
          r: 11,
          kind: 'heal',
          color: '#4ade80',
        });
      }
      break;
    }

    // ===== NEW FIGHTING MODES: 💛 YELLOW SHOOTOUT / 🕸️ 3-RAIL RUSH / ⚔️ COUNTER PARRY DUEL =====
    case 'yellow_soul_shootout': {
      d.spawnTimer = 0.46;
      const sx = bx + 42 + ((d.subTick * 89) % Math.max(60, bw - 84));
      d.hazards.push({
        x: sx,
        y: by - 10,
        vx: Math.sin(d.subTick * 1.4) * 52,
        vy: 120 + (d.subTick % 3) * 24,
        r: 12,
        color: d.subTick % 3 === 0 ? '#fde047' : '#f43f5e',
        shape: 'star',
        destructible: true,
      });
      if (d.subTick % 4 === 0) {
        const fromLeft = d.subTick % 8 === 0;
        d.hazards.push({
          x: fromLeft ? bx - 10 : bx + bw + 10,
          y: by + bh * 0.35 + Math.random() * (bh * 0.45),
          vx: fromLeft ? 165 : -165,
          vy: 0,
          r: 10,
          color: '#fb923c',
          shape: 'diamond',
          destructible: true,
        });
      }
      break;
    }
    case 'purple_rail_rush': {
      d.spawnTimer = 0.56;
      const railYs = [by + bh * 0.22, by + bh * 0.5, by + bh * 0.78];
      const safeLane = (d.subTick * 2 + Math.floor(d.time)) % 3;
      const fromRight = d.subTick % 2 === 0;
      for (let lane = 0; lane < 3; lane++) {
        if (lane === safeLane) continue;
        // Occasionally leave 2 open lanes so rhythm feels breezy & readable
        if (d.subTick % 3 === 1 && lane === (safeLane + 1) % 3) continue;
        d.hazards.push({
          x: fromRight ? bx + bw + 14 : bx - 14,
          y: railYs[lane],
          vx: fromRight ? -235 : 235,
          vy: 0,
          r: 11,
          color: lane === 1 ? '#e879f9' : '#c084fc',
          shape: 'diamond',
        });
      }
      break;
    }
    case 'counter_parry_duel': {
      d.spawnTimer = 0.62;
      const side = d.subTick % 4;
      const spawnPts = [
        { x: bx - 12, y: by + bh * 0.35 },
        { x: bx + bw + 12, y: by + bh * 0.35 },
        { x: bx + bw / 2 + (Math.random() - 0.5) * 180, y: by - 12 },
        { x: bx + (d.subTick % 2 === 0 ? 18 : bw - 18), y: by + bh * 0.72 },
      ];
      const pt = spawnPts[side];
      const aim = Math.atan2(d.py + d.ph / 2 - pt.y, d.px + d.pw / 2 - pt.x);
      d.hazards.push({
        x: pt.x,
        y: pt.y,
        vx: Math.cos(aim) * 195,
        vy: Math.sin(aim) * 195,
        r: 12,
        color: '#22d3ee',
        shape: 'ring',
      });
      break;
    }

    default:
      d.spawnTimer = 0.6;
  }
}

export function renderBattleCanvas(ctx, w, h, battle, playerState, time) {
  if (!battle || !battle.enemy) return;
  syncBattleBoxSize(w, h);
  if (battle.metaSystem?.boxHackActive && battle.phase === 'enemyTurn') {
    BATTLE_BOX.x += battle.metaSystem.boxOffsetX || 0;
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (battle.screenShake > 0) {
    ctx.translate((Math.random() - 0.5) * battle.screenShake, (Math.random() - 0.5) * battle.screenShake);
  }

  const isBoss = battle.enemy.rank === 'boss';
  const isPhase2 = battle.enemy.phase2Triggered || battle.enemy.isScriptedDefeat;
  const isOmegaBattle = Boolean(battle.omega?.active);
  const isAsrielBattle = Boolean(battle.enemy.isAsrielStyle);

  if (isAsrielBattle) {
    // ===== ASRIEL DREEMURR HYPNOTIC SCROLLING RAINBOW HYPERSPACE BACKGROUND!! =====
    ctx.fillStyle = '#070514';
    ctx.fillRect(0, 0, w, h);
    const bandCount = 12;
    const bandH = Math.ceil(BATTLE_BOX.y / bandCount) + 4;
    for (let i = 0; i < bandCount; i++) {
      const hue = (time * 85 + i * 28) % 360;
      const waveOff = Math.sin(time * 2.6 + i * 0.65) * 34;
      ctx.fillStyle = `hsla(${hue}, 88%, 42%, ${isPhase2 ? 0.24 : 0.16})`;
      ctx.fillRect(0, Math.round(i * bandH + waveOff * 0.25), w, bandH);
    }
    // Twinkling prismatic shooting stars across hyperspace sky
    for (let s = 0; s < 26; s++) {
      const sx = (((s * 137 + time * (45 + (s % 4) * 18)) % (w + 40)) + (w + 40)) % (w + 40) - 20;
      const sy = (s * 67) % Math.max(80, BATTLE_BOX.y - 10);
      const shue = (time * 160 + s * 42) % 360;
      ctx.fillStyle = `hsla(${shue}, 100%, 82%, ${0.5 + Math.sin(time * 6 + s) * 0.35})`;
      ctx.fillRect(Math.round(sx), Math.round(sy), s % 3 === 0 ? 5 : 3, s % 3 === 0 ? 5 : 3);
    }
  } else if (isOmegaBattle) {
    // ===== OMEGA FLOWEY-STYLE DARK EERIE CRT STATIC VOID BACKGROUND!! =====
    ctx.fillStyle = '#050208';
    ctx.fillRect(0, 0, w, h);
    // Faint creepy CRT scanlines + pulsing red-green noise bars
    ctx.fillStyle = 'rgba(225, 29, 72, 0.06)';
    for (let gy = 0; gy < h; gy += 6) {
      ctx.fillRect(0, gy, w, 2);
    }
    for (let s = 0; s < 5; s++) {
      const sy = ((time * 120 + s * 97) % Math.max(120, BATTLE_BOX.y));
      ctx.fillStyle = s % 2 === 0 ? 'rgba(34, 197, 94, 0.12)' : 'rgba(225, 29, 72, 0.14)';
      ctx.fillRect(0, Math.round(sy), w, 4);
    }
  } else {
    ctx.fillStyle = isPhase2 ? '#130524' : '#070812';
    ctx.fillRect(0, 0, w, h);

    // Retro synth perspective grid
    ctx.strokeStyle = isPhase2 ? 'rgba(232, 121, 249, 0.25)' : isBoss ? 'rgba(168, 85, 247, 0.22)' : 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    const gridOff = (time * 36) % 40;
    for (let gx = -gridOff; gx < w; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, BATTLE_BOX.y);
      ctx.stroke();
    }
    for (let gy = 0; gy < BATTLE_BOX.y; gy += 30) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }
  }

  // Responsive Deltarune-Style Arena: Party stands on the LEFT, Enemy faces them on the RIGHT!
  // (In Omega Flowey mode, Omega Villain looms MASSIVELY centered right above the Battle Box!)
  const hudClearY = w < 980 ? 136 : 98;
  const isBossOrMini = battle.enemy.rank === 'boss' || battle.enemy.rank === 'miniboss';
  const isBig = ['washer', 'clockknight', 'pylon', 'shadow_self', 'lab_core', 'mana_entity', 'omega_villain', 'mom_boss', 'ryuna_monster'].includes(battle.enemy.sprite);
  const baseGrid = isBig ? 24 : 16;
  const arenaTop = hudClearY + 44;
  const arenaBottom = BATTLE_BOX.y - 26;
  const availH = Math.max(120, arenaBottom - arenaTop);
  const maxPx = isOmegaBattle ? 228 : isBossOrMini ? (isBig ? 204 : 172) : 88;
  const targetPx = isBossOrMini
    ? Math.min(maxPx, Math.max(114, availH * (isOmegaBattle ? 0.96 : 0.88)))
    : Math.min(maxPx, Math.max(60, availH * 0.44));
  const enemyScale = isBossOrMini
    ? Math.max(4.5, Math.round((targetPx / baseGrid) * 2) / 2)
    : Math.max(3.0, Math.min(5.0, Math.round((targetPx / baseGrid) * 2) / 2));
  const spritePx = baseGrid * enemyScale;
  const breatheX = 1 + Math.sin(time * 3.8) * 0.04;
  const breatheY = 1 - Math.sin(time * 3.8) * 0.04;
  const bob = Math.sin(time * 3.2) * 5;
  const enemyCenterX = isOmegaBattle ? Math.round(w * 0.5) : Math.round(w * 0.68);
  const ex = enemyCenterX - spritePx / 2 + battle.enemy.shakeX;
  const ey = arenaTop + Math.max(0, (availH - spritePx) / 2) + bob + battle.enemy.recoilY;
  const enemyCenterY = ey + spritePx / 2;

  // ===== DELTARUNE-STYLE PARTY FORMATION ON THE LEFT! =====
  // When fighting a Game-System Enemy, Hero (리키) is excluded into a stasis dome (he doesn't know this world is a game!)
  const partyIds =
    Array.isArray(battle.partyOrder) && battle.partyOrder.length
      ? battle.partyOrder
      : Array.isArray(playerState.party) && playerState.party.length
      ? playerState.party
      : ['hero'];
  const partyBaseX = Math.round(Math.max(92, w * 0.21));
  const partyMidY = arenaTop + availH * 0.5;

  if (battle.heroExcludedBySystem) {
    // Draw oblivious Hero (리키) isolated inside a glowing translucent System Exclusion Dome on far left!
    const hx = Math.max(18, partyBaseX - 102);
    const hy = partyMidY - 22;
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.beginPath();
    ctx.arc(hx + 24, hy + 26, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(hx + 24, hy + 26, 36 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    drawPartyMemberSprite(ctx, 'hero', hx, hy, 2.7, false, {
      pose: 'shock',
      time,
      expr: 'shock',
      monsterStage: getMonsterStage(playerState),
    });
    const obliviousLines = ['게임이 뭐야?! ❓', '왜 나만 못 나가?!', '카이! 류나! 힘내!'];
    const oLine = obliviousLines[Math.floor(time / 3.2) % obliviousLines.length];
    ctx.font = `10px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(oLine, hx + 24, hy - 14);
    ctx.fillStyle = '#f0abfc';
    ctx.fillText('🔒 리키 (제외됨)', hx + 24, hy + 68);
    ctx.restore();
  }
  const partySlots =
    partyIds.length === 1
      ? [{ id: partyIds[0], x: partyBaseX, y: partyMidY - 22 }]
      : partyIds.length === 2
      ? [
          { id: partyIds[0], x: partyBaseX + 26, y: partyMidY - 58 },
          { id: partyIds[1], x: partyBaseX - 24, y: partyMidY + 14 },
        ]
      : partyIds.length === 3
      ? [
          { id: partyIds[0], x: partyBaseX + 34, y: partyMidY - 76 },
          { id: partyIds[1], x: partyBaseX - 28, y: partyMidY - 12 },
          { id: partyIds[2], x: partyBaseX + 24, y: partyMidY + 48 },
        ]
      : [
          { id: partyIds[0], x: partyBaseX + 36, y: partyMidY - 82 },
          { id: partyIds[1], x: partyBaseX - 30, y: partyMidY - 34 },
          { id: partyIds[2], x: partyBaseX + 30, y: partyMidY + 16 },
          { id: partyIds[3], x: partyBaseX - 26, y: partyMidY + 58 },
        ];

  const pa = battle.partyAnim;
  const paRatio = pa ? Math.min(1, pa.timer / Math.max(0.01, pa.duration)) : 0;
  const easeOutCubic = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const easeInOutQuad = (t) => {
    const c = Math.max(0, Math.min(1, t));
    return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
  };
  const easeOutBack = (t) => {
    const c = Math.max(0, Math.min(1, t));
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
  };

  // Render Synergy Warp Portals with smooth spring expand/shrink + rotating rune rings!
  if (pa && (pa.type === 'synergy_warp' || pa.type === 'synergy_triple')) {
    const heroSlot = partySlots[0];
    const portalScale =
      paRatio < 0.18 ? easeOutBack(paRatio / 0.18) : paRatio > 0.84 ? Math.max(0, (1 - paRatio) / 0.16) : 1;
    const portalR = Math.max(2, (28 + Math.sin(time * 22) * 3.5) * portalScale);
    const drawWarpPortal = (px, py, col) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = 'rgba(147, 51, 234, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 0, portalR, portalR * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.rotate(time * 6);
      ctx.beginPath();
      ctx.ellipse(0, 0, portalR * 0.88, portalR * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    };
    drawWarpPortal(heroSlot.x + 24, heroSlot.y + 34, '#e879f9');
    drawWarpPortal(enemyCenterX - spritePx * 0.52, enemyCenterY + 10, '#38bdf8');
  }

  for (let slotIdx = 0; slotIdx < partySlots.length; slotIdx++) {
    const slot = partySlots[slotIdx];
    const phaseTime = time + slotIdx * 1.15;
    let drawX = slot.x;
    let drawY = slot.y;
    let pose = battle.phase === 'victory' ? 'cheer' : 'idle';
    let expr = battle.phase === 'victory' ? 'happy' : 'determined';
    let scaleX = 1;
    let scaleY = 1;
    let lean = 0;
    let speedRatio = 0.14;
    let hiddenByWarp = false;

    // 3-Party Synchronized Victory & Power-Up Celebration Animation!
    if (battle.phase === 'victory') {
      const hop = Math.abs(Math.sin(time * 7.2 + slotIdx * 0.85));
      drawY = slot.y - hop * 22;
      pose = hop > 0.5 ? 'jump' : 'cheer';
      expr = 'happy';
      speedRatio = 0.7;
      // Glowing vertical power-up celebration pillar behind each party member!
      ctx.save();
      const pillarCol =
        slot.id === 'mage'
          ? 'rgba(192, 132, 252, 0.28)'
          : slot.id === 'archer'
          ? 'rgba(52, 211, 153, 0.28)'
          : 'rgba(250, 204, 21, 0.3)';
      ctx.fillStyle = pillarCol;
      ctx.fillRect(Math.round(drawX + 4), Math.round(slot.y - 46), 42, 102);
      // Rising victory power-up sparkles & confetti
      const confCols = ['#fde047', '#f472b6', '#38bdf8', '#4ade80'];
      for (let c = 0; c < 4; c++) {
        const cxP = drawX + 24 + Math.sin(time * 6 + c * 1.9 + slotIdx) * 26;
        const cyP = slot.y + 42 - (((time * 78 + c * 28 + slotIdx * 17) % 92));
        ctx.fillStyle = confCols[(c + slotIdx) % confCols.length];
        ctx.fillRect(Math.round(cxP), Math.round(cyP), 4, 4);
      }
      ctx.restore();
    }

    // Fluid 12-Principles Animation per member (Anticipation -> Eased Strike + Afterimages -> Arc Return + Squash!)
    if (pa) {
      if (slot.id === 'hero' && (pa.type === 'attack' || pa.type === 'attack_with_archer' || pa.type === 'melee_smash' || pa.type === 'melee_combo')) {
        const targetX = enemyCenterX - spritePx * 0.54 - 22;
        const targetY = enemyCenterY - 26;
        if (paRatio < 0.16) {
          // 1. Anticipation crouch backward!
          const aT = easeOutCubic(paRatio / 0.16);
          drawX = slot.x - 16 * aT;
          drawY = slot.y + 5 * aT;
          scaleX = 1 + 0.16 * aT;
          scaleY = 1 - 0.16 * aT;
          lean = -0.14 * aT;
          expr = 'determined';
        } else if (paRatio < 0.44) {
          // 2. High-speed eased dash + motion afterimages!
          const dT = easeOutCubic((paRatio - 0.16) / 0.28);
          drawX = slot.x - 16 + (targetX - (slot.x - 16)) * dT;
          drawY = slot.y + (targetY - slot.y) * dT - Math.sin(dT * Math.PI) * 34;
          scaleX = 1.16;
          scaleY = 0.88;
          lean = 0.24;
          speedRatio = 1;
          pose = 'walk1';
          expr = 'angry';
          // 3 fading motion ghosts trailing behind the dash!
          for (let g = 1; g <= 3; g++) {
            const gT = Math.max(0, dT - g * 0.11);
            const gx = slot.x - 16 + (targetX - (slot.x - 16)) * gT;
            const gy = slot.y + (targetY - slot.y) * gT - Math.sin(gT * Math.PI) * 34;
            ctx.save();
            ctx.globalAlpha = 0.34 - g * 0.09;
            drawPartyMemberSprite(ctx, 'hero', gx, gy, 3.2, false, { pose: 'jump', time: phaseTime, monsterStage: getMonsterStage(playerState) });
            ctx.restore();
          }
        } else if (paRatio < 0.66) {
          // 3. Impact strike & sweeping animated crescent arc!
          const sT = (paRatio - 0.44) / 0.22;
          const comboJitter = pa.type === 'melee_combo' ? Math.sin(sT * Math.PI * 3) * 26 : 0;
          drawX = targetX + Math.sin(sT * Math.PI) * 14;
          drawY = targetY + comboJitter - 10;
          scaleX = 1.24 - sT * 0.2;
          scaleY = 0.82 + sT * 0.18;
          lean = 0.18 - sT * 0.22;
          pose = 'jump';
          expr = 'angry';
          // Animated sweeping blade arc!
          ctx.save();
          const sweepStart = -1.5 + sT * 0.8;
          const sweepEnd = -0.3 + sT * 1.9;
          ctx.strokeStyle = pa.type === 'melee_smash' || pa.type === 'melee_combo' ? '#f97316' : '#fde047';
          ctx.lineWidth = 9 * (1 - sT * 0.45);
          ctx.beginPath();
          ctx.arc(drawX + 44, drawY + 24, 38, sweepStart, sweepEnd);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(drawX + 44, drawY + 24, 34, sweepStart + 0.15, sweepEnd);
          ctx.stroke();
          ctx.restore();
        } else {
          // 4. Smooth parabolic backflip return + soft landing squash!
          const rT = easeInOutQuad((paRatio - 0.66) / 0.34);
          drawX = targetX + (slot.x - targetX) * rT;
          drawY = targetY + (slot.y - targetY) * rT - Math.sin(rT * Math.PI) * 44;
          pose = rT < 0.84 ? 'jump' : 'idle';
          lean = rT < 0.84 ? -0.18 * Math.sin(rT * Math.PI) : 0;
          if (rT > 0.84) {
            const landT = (rT - 0.84) / 0.16;
            const sq = Math.sin(landT * Math.PI) * 0.16;
            scaleX = 1 + sq;
            scaleY = 1 - sq;
          }
        }
      } else if (slot.id === 'hero' && (pa.type === 'synergy_warp' || pa.type === 'synergy_triple')) {
        if (paRatio < 0.24) {
          // Pulled smoothly down into Portal 1 with elastic vertical stretch!
          const pT = easeInOutQuad(paRatio / 0.24);
          drawY = slot.y + pT * 12;
          scaleX = 1 - pT * 0.55;
          scaleY = 1 + pT * 0.55;
          pose = 'jump';
        } else if (paRatio < 0.36) {
          hiddenByWarp = true;
        } else if (paRatio < 0.74) {
          // Dramatic dive-burst out of Portal 2 + massive expanding shockwave!
          const wT = (paRatio - 0.36) / 0.38;
          const dive = easeOutCubic(Math.min(1, wT * 1.4));
          drawX = enemyCenterX - spritePx * 0.54 - 24 + Math.sin(wT * Math.PI) * 18;
          drawY = enemyCenterY - 56 + dive * 34;
          scaleX = 0.75 + dive * 0.48;
          scaleY = 1.35 - dive * 0.48;
          lean = 0.25;
          pose = 'jump';
          expr = 'angry';
          ctx.save();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = Math.max(2, 10 * (1 - wT));
          ctx.beginPath();
          ctx.arc(drawX + 46, drawY + 24, 34 + wT * 26, -1.6 + wT, 1.2 + wT);
          ctx.stroke();
          ctx.restore();
        } else {
          const rT = easeOutBack((paRatio - 0.74) / 0.26);
          scaleX = 0.5 + 0.5 * Math.min(1, rT);
          scaleY = 1.4 - 0.4 * Math.min(1, rT);
        }
      } else if (slot.id === 'mage' && (pa.type === 'mage_cast' || pa.type === 'mage_heal' || pa.type === 'synergy_warp' || pa.type === 'synergy_triple')) {
        // Ryuna levitates gracefully forward while channeling half-monster starlight magic!
        const lift = Math.sin(paRatio * Math.PI);
        drawX = slot.x + easeOutCubic(lift) * 28;
        drawY = slot.y - lift * 14;
        scaleX = 1 - lift * 0.06;
        scaleY = 1 + lift * 0.08;
        pose = 'cheer';
        ctx.save();
        ctx.translate(drawX + 24, drawY + 28);
        ctx.rotate(time * 5);
        ctx.strokeStyle = pa.type === 'mage_heal' ? '#4ade80' : '#c084fc';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 26 + lift * 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else if (slot.id === 'archer' && (pa.type === 'archer_volley' || pa.type === 'synergy_triple' || pa.type === 'attack_with_archer')) {
        // Kai steps forward, draws glowing bowstring, & kicks slightly back on each arrow shot!
        const recoil = paRatio > 0.18 && paRatio < 0.78 ? Math.sin(paRatio * Math.PI * 10) * 4 : 0;
        const step = Math.sin(paRatio * Math.PI);
        drawX = slot.x + step * 26 - recoil;
        drawY = slot.y - step * 6;
        lean = paRatio < 0.2 ? -0.14 : 0.08;
        pose = 'walk1';
        if (paRatio < 0.75) {
          ctx.save();
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(drawX + 40, drawY + 22, 16, -0.9, 0.9);
          ctx.stroke();
          ctx.restore();
        }
      } else if (slot.id === 'hero' && pa.type === 'item_machine') {
        const hop = Math.abs(Math.sin(paRatio * Math.PI * 2)) * 8;
        drawY = slot.y - hop;
        pose = 'cheer';
        expr = 'happy';
      }
    }

    // Dynamic ground shadow shrinks smoothly when jumping/levitating!
    const heightOffGround = Math.max(0, slot.y - drawY);
    const shadowScale = Math.max(0.45, 1 - heightOffGround / 120);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(drawX + 24, slot.y + 48, 20 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!hiddenByWarp) {
      drawPartyMemberSprite(ctx, slot.id, drawX, drawY, 3.2, false, {
        pose,
        expr,
        scaleX,
        scaleY,
        lean,
        time: phaseTime,
        speedRatio,
        monsterStage: getMonsterStage(playerState),
      });
    }

    // Member mini nameplate under feet + active-turn Deltarune selector indicator!
    const mem = PARTY_MEMBERS[slot.id];
    const isSelectingMe =
      battle.phase === 'menu' &&
      partySlots.length > 1 &&
      (battle.partyOrder?.[battle.selectingIdx] || 'hero') === slot.id;
    if (isSelectingMe && mem) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(drawX + 24, slot.y + 48, 25 + Math.sin(time * 8) * 2, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = `14px ${FONT_8BIT}`;
      ctx.textAlign = 'center';
      ctx.fillText('▼', drawX + 24, drawY - 8 + Math.sin(time * 10) * 3);
      ctx.restore();
    }
    if (battle.phase === 'victory' && mem) {
      const cheerText = slot.id === 'mage' ? '강해졌어!! ✨' : slot.id === 'archer' ? '최고야!! 🏹' : '예쓰!! 🔥';
      ctx.save();
      ctx.font = `11px ${FONT_8BIT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(cheerText, drawX + 24, drawY - 8);
      ctx.restore();
    }
    if (mem) {
      ctx.font = `11px ${FONT_8BIT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = isSelectingMe ? '#fde047' : mem.accent;
      ctx.fillText(mem.name, drawX + 24, slot.y + 62);
    }
  }

  // ===== SPRING-ANIMATED PIXEL ITEM DISPENSER MACHINE (아이템 사용 머신!) =====
  if (pa && pa.type === 'item_machine') {
    const heroSlot = partySlots[0];
    const popScale =
      paRatio < 0.2 ? easeOutBack(paRatio / 0.2) : paRatio > 0.85 ? Math.max(0, (1 - paRatio) / 0.15) : 1;
    const mx = heroSlot.x + 84;
    const my = heroSlot.y + 22;
    ctx.save();
    ctx.translate(mx, my);
    ctx.scale(popScale, popScale);
    // Machine chassis
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-23, -28, 46, 56);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(-23, -28, 46, 56);
    // Spinning little gear on top
    ctx.save();
    ctx.translate(0, -34);
    ctx.rotate(time * 9);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-6, -2, 12, 4);
    ctx.fillRect(-2, -6, 4, 12);
    ctx.restore();
    // Pulsing screen
    ctx.fillStyle = Math.floor(time * 16) % 2 === 0 ? '#4ade80' : '#fef08a';
    ctx.fillRect(-15, -20, 30, 14);
    ctx.fillStyle = '#0f172a';
    ctx.font = `10px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText('ITEM', 0, -9);
    // Dispenser nozzle
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-31, -2, 10, 12);
    ctx.fillStyle = '#86efac';
    ctx.fillText('🤖 아이템 머신', 0, -44);
    ctx.restore();

    // Smooth undulating healing wave flowing into all party members!
    if (paRatio > 0.18 && paRatio < 0.86) {
      ctx.save();
      for (const sl of partySlots) {
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.8)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(mx - 28, my + 4);
        ctx.quadraticCurveTo((mx + sl.x) / 2, my - 22 + Math.sin(time * 18) * 8, sl.x + 24, sl.y + 24);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ===== COMET NEBULA BOLT / SPIRAL HEAL RIBBONS / 5-ARROW MIRROR VOLLEY =====
  if (pa && pa.type === 'mage_cast') {
    const mageSlot = partySlots.find((s) => s.id === 'mage') || partySlots[0];
    const tBolt = easeOutCubic(Math.min(1, paRatio * 1.35));
    const sx = mageSlot.x + 42;
    const sy = mageSlot.y + 18;
    const arcY = -Math.sin(tBolt * Math.PI) * 46;
    const bxP = sx + (enemyCenterX - sx) * tBolt;
    const byP = sy + (enemyCenterY - sy) * tBolt + arcY;
    ctx.save();
    // Glowing comet tail particles
    for (let k = 1; k <= 5; k++) {
      const kt = Math.max(0, tBolt - k * 0.06);
      const kx = sx + (enemyCenterX - sx) * kt;
      const ky = sy + (enemyCenterY - sy) * kt - Math.sin(kt * Math.PI) * 46;
      ctx.fillStyle = k % 2 === 0 ? 'rgba(56, 189, 248, 0.5)' : 'rgba(192, 132, 252, 0.5)';
      ctx.beginPath();
      ctx.arc(kx, ky, Math.max(3, 18 - k * 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(bxP, byP, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (pa && pa.type === 'mage_heal') {
    ctx.save();
    for (const sl of partySlots) {
      const alpha = Math.sin(paRatio * Math.PI);
      ctx.fillStyle = `rgba(74, 222, 128, ${0.28 * alpha})`;
      ctx.fillRect(sl.x + 4, sl.y - 38, 40, 92);
      // Rising spiral sparkles
      for (let i = 0; i < 4; i++) {
        const yOff = ((paRatio * 95 + i * 24) % 86);
        const xOff = Math.sin(time * 12 + i * 1.8) * 18;
        ctx.fillStyle = i % 2 === 0 ? '#86efac' : '#fef08a';
        ctx.fillRect(Math.round(sl.x + 24 + xOff), Math.round(sl.y + 44 - yOff), 4, 4);
      }
    }
    ctx.restore();
  } else if (pa && pa.type === 'kai_keyboard') {
    // ⌨️ Kai Unfolds a Glowing Holographic Mechanical Keyboard -> Team BUFF + Monster DEBUFF!!
    const archSlot = partySlots.find((s) => s.id === 'archer') || partySlots[0];
    const openT = easeOutCubic(Math.min(1, paRatio * 2.4));
    const fadeT = paRatio > 0.85 ? Math.max(0, (1 - paRatio) / 0.15) : 1;
    const kbW = Math.round(136 * openT);
    const kbH = Math.round(48 * openT);
    const kbX = Math.round(archSlot.x + 56);
    const kbY = Math.round(archSlot.y - 6);
    ctx.save();
    ctx.globalAlpha = fadeT;

    // 1) Holographic projection beams from Kai's hands to keyboard corners
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(archSlot.x + 34, archSlot.y + 20);
    ctx.lineTo(kbX, kbY);
    ctx.moveTo(archSlot.x + 34, archSlot.y + 24);
    ctx.lineTo(kbX, kbY + kbH);
    ctx.stroke();

    // 2) Glowing Cyan-Emerald Translucent Mechanical Keyboard Deck!
    if (kbW > 24 && kbH > 14) {
      ctx.fillStyle = 'rgba(6, 36, 46, 0.92)';
      ctx.fillRect(kbX, kbY, kbW, kbH);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(kbX, kbY, kbW, kbH);
      // 3 rows of animated typing keys!
      const activeKeyIdx = Math.floor(time * 24) % 24;
      const keyCols = 8;
      const keyRows = 3;
      const cellW = (kbW - 10) / keyCols;
      const cellH = (kbH - 10) / keyRows;
      for (let r = 0; r < keyRows; r++) {
        for (let c = 0; c < keyCols; c++) {
          const idx = r * keyCols + c;
          const isHit = idx === activeKeyIdx || idx === (activeKeyIdx + 7) % 24;
          ctx.fillStyle = isHit ? (idx % 2 === 0 ? '#fde047' : '#f43f5e') : '#10b981';
          ctx.fillRect(
            Math.round(kbX + 5 + c * cellW),
            Math.round(kbY + 5 + r * cellH),
            Math.max(2, Math.round(cellW - 3)),
            Math.max(2, Math.round(cellH - 3))
          );
        }
      }
      // Floating holographic command header above keyboard
      ctx.font = `10px ${FONT_8BIT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#a7f3d0';
      ctx.fillText('⌨️ TEAM.BUFF() + ENEMY.DEBUFF()', kbX + kbW / 2, kbY - 7);
    }

    // 3) Emerald-Gold Upward BUFF Pillars on ALL party members!
    for (const sl of partySlots) {
      const aBuff = Math.sin(paRatio * Math.PI);
      ctx.fillStyle = `rgba(52, 211, 153, ${0.26 * aBuff})`;
      ctx.fillRect(Math.round(sl.x + 2), Math.round(sl.y - 30), 44, 82);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sl.x + 24, sl.y + 42 - paRatio * 48, 22, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = `10px ${FONT_8BIT}`;
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText('▲ BUFF', sl.x + 24, Math.round(sl.y - 12 - paRatio * 14));
    }

    // 4) Crimson-Violet DEBUFF Code Streams firing from keyboard onto the Monster!
    const debuffTags = ['ATK--', 'DEF--', 'SLOW!'];
    for (let i = 0; i < 3; i++) {
      const lt = easeOutCubic(Math.max(0, Math.min(1, paRatio * 1.65 - i * 0.14)));
      if (lt <= 0.02) continue;
      const sx = kbX + kbW;
      const sy = kbY + kbH * 0.5;
      const dx = sx + (enemyCenterX - sx) * lt;
      const dy = sy + (enemyCenterY + (i - 1) * 24 - sy) * lt - Math.sin(lt * Math.PI) * 28;
      ctx.strokeStyle = i % 2 === 0 ? '#f43f5e' : '#c084fc';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(dx - 30, dy);
      ctx.lineTo(dx + 6, dy);
      ctx.stroke();
      ctx.font = `11px ${FONT_8BIT}`;
      ctx.fillStyle = '#fda4af';
      ctx.textAlign = 'center';
      ctx.fillText(`▼ ${debuffTags[i]}`, dx, dy - 7);
    }
    ctx.restore();
  } else if (pa && (pa.type === 'archer_volley' || pa.type === 'kai_system_hack' || pa.type === 'synergy_triple' || pa.type === 'attack_with_archer')) {
    const archSlot = partySlots.find((s) => s.id === 'archer') || partySlots[0];
    const isCodeHack = pa.type === 'kai_system_hack';
    const arrowCount = pa.type === 'attack_with_archer' ? 2 : isCodeHack ? 4 : 5;
    ctx.save();
    for (let i = 0; i < arrowCount; i++) {
      const localT = easeOutCubic(Math.max(0, Math.min(1, paRatio * 1.7 - i * 0.11)));
      if (localT <= 0.01 || localT >= 0.99) continue;
      const startX = archSlot.x + 36;
      const startY = archSlot.y + 20;
      const spreadY = (i - (arrowCount - 1) / 2) * 16;
      const ax = startX + (enemyCenterX - startX) * localT;
      const ay = startY + (enemyCenterY + spreadY - startY) * localT - Math.sin(localT * Math.PI) * 18;
      // Luminous mirror-emerald contrail (or glowing digital Matrix Code beam for Kai System Hack!)
      ctx.strokeStyle = isCodeHack ? 'rgba(56, 189, 248, 0.7)' : 'rgba(110, 231, 183, 0.45)';
      ctx.lineWidth = isCodeHack ? 8 : 6;
      ctx.beginPath();
      ctx.moveTo(ax - 44, ay);
      ctx.lineTo(ax + 6, ay);
      ctx.stroke();
      ctx.strokeStyle = isCodeHack ? '#34d399' : '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ax - 24, ay);
      ctx.lineTo(ax + 8, ay);
      ctx.stroke();
      ctx.fillStyle = isCodeHack ? '#34d399' : '#fef08a';
      ctx.beginPath();
      ctx.moveTo(ax + 14, ay);
      ctx.lineTo(ax + 3, ay - 6);
      ctx.lineTo(ax + 3, ay + 6);
      ctx.closePath();
      ctx.fill();
      if (isCodeHack) {
        ctx.font = `10px ${FONT_8BIT}`;
        ctx.fillStyle = '#a7f3d0';
        ctx.fillText(i % 2 === 0 ? '0101' : 'PATCH', ax - 26, ay - 8);
      }
    }
    ctx.restore();
  }

  drawEnemyBattleFx(ctx, battle.enemy.sprite, enemyCenterX, enemyCenterY, spritePx, time, isPhase2);

  // Golden aura when spareable!
  const spareStatus = evaluateSpareStatus(battle);
  const canSpare = spareStatus.canSpare;
  if (canSpare) {
    ctx.fillStyle = `rgba(250, 204, 21, ${0.18 + Math.sin(time * 6) * 0.08})`;
    ctx.beginPath();
    ctx.arc(enemyCenterX, enemyCenterY, spritePx * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive Monster Body Language & Live Emotions!
  const enemyExpr =
    battle.enemy.hurtTimer > 0
      ? 'hurt'
      : canSpare
      ? 'mercy'
      : battle.enemy.calm > 0
      ? 'calm'
      : isPhase2
      ? 'enraged'
      : 'angry';

  const swaySpeed = enemyExpr === 'enraged' ? 7.5 : enemyExpr === 'mercy' ? 2.2 : 3.6;
  const enemyTilt =
    enemyExpr === 'hurt'
      ? -0.14
      : enemyExpr === 'mercy'
      ? Math.sin(time * 2.2) * 0.06
      : battle.phase === 'enemyTurn'
      ? Math.sin(time * swaySpeed) * 0.09
      : Math.sin(time * 2.4) * 0.03;

  if (battle.phase === 'enemyTurn') {
    drawEnemyCastingAura(ctx, enemyCenterX + battle.enemy.shakeX, enemyCenterY, spritePx * 0.64, battle.enemyId || battle.enemy.id, time);
  }

  const hasVerticalDuo = Boolean(battle.partner && !battle.partner.defeated && battle.partner.hp > 0);
  const topEy = hasVerticalDuo ? Math.max(hudClearY + 42, ey - 38) : ey;
  const topScale = hasVerticalDuo ? Math.max(2.6, enemyScale * 0.84) : enemyScale;
  const topSize = (battle.enemy.sprite.length > 16 || ['washer', 'clockknight', 'pylon', 'shadow_self', 'lab_core', 'mana_entity', 'omega_villain', 'tv_host'].includes(battle.enemy.sprite) ? 24 : 16) * topScale;
  const topEx = Math.round(enemyCenterX - topSize / 2) + battle.enemy.shakeX;

  if (battle.enemy.hp > 0 || !battle.partner) {
    drawPixelSprite(ctx, battle.enemy.sprite, battle.enemy.sprite, topEx, topEy, topScale, false, {
      scaleX: enemyExpr === 'hurt' ? 1.14 : breatheX,
      scaleY: enemyExpr === 'hurt' ? 0.86 : breatheY,
      rotation: enemyTilt,
      tintWhite: battle.enemy.hurtTimer > 0.25,
    });
    drawEnemyExpressionOverlay(ctx, enemyCenterX + battle.enemy.shakeX, topEy + topSize / 2, topSize, enemyExpr, time);
  }

  // Duo Partner Sprite & Mini HP Bar — Stacked VERTICALLY (세로 배열) directly below main enemy!
  if (hasVerticalDuo) {
    const pScale = Math.max(2.6, enemyScale * 0.82);
    const pSize = 16 * pScale;
    const px = Math.round(enemyCenterX - pSize / 2) + battle.partner.shakeX;
    const py = Math.min(BATTLE_BOX.y - pSize - 16, Math.round(topEy + topSize + 14)) + Math.sin(time * 3.8 + 1.2) * 3 + battle.partner.recoilY;
    drawPixelSprite(ctx, battle.partner.sprite, battle.partner.sprite, px, py, pScale, false, {
      scaleX: battle.partner.hurtTimer > 0 ? 1.14 : breatheX,
      scaleY: battle.partner.hurtTimer > 0 ? 0.86 : breatheY,
      tintWhite: battle.partner.hurtTimer > 0.25,
    });
    // Partner Mini HP Bar neatly placed to the right of the vertically-stacked bottom enemy!
    const pBarW = 84;
    const pBarX = Math.min(w - pBarW - 12, Math.round(px + pSize + 12));
    const pBarY = Math.round(py + pSize * 0.45);
    const pRatio = Math.max(0, battle.partner.displayHp / battle.partner.maxHp);
    ctx.fillStyle = '#334155';
    ctx.fillRect(pBarX, pBarY, pBarW, 9);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(pBarX, pBarY, Math.round(pBarW * pRatio), 9);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pBarX, pBarY, pBarW, 9);
    ctx.fillStyle = '#fef08a';
    ctx.font = `10px ${FONT_8BIT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`세로 2인조 · ${battle.partner.name}`, pBarX, pBarY - 5);
  }

  // Final Boss 4th-Wall Game-System Hack Terminal Overlay & Glitch Scanlines!
  if (battle.metaSystem?.enabled && battle.metaSystem.activeHack) {
    const mh = battle.metaSystem.activeHack;
    const mW = Math.min(480, w - 48);
    const mY = hudClearY + 46;
    ctx.save();
    // Subtle RGB glitch scanlines when hacking!
    if (battle.metaSystem.glitchFlash > 0.05 || battle.metaSystem.boxHackActive) {
      for (let g = 0; g < 6; g++) {
        const gy = ((Math.floor(time * 90) * 37 + g * 83) % Math.max(200, h - 100));
        ctx.fillStyle = g % 2 === 0 ? 'rgba(232, 121, 249, 0.16)' : 'rgba(56, 189, 248, 0.14)';
        ctx.fillRect(0, gy, w, 4 + (g % 3) * 3);
      }
    }
    ctx.fillStyle = 'rgba(10, 4, 24, 0.94)';
    ctx.fillRect(Math.round(w / 2 - mW / 2), mY, mW, 48);
    ctx.strokeStyle = mh.color || '#e879f9';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(Math.round(w / 2 - mW / 2), mY, mW, 48);
    ctx.fillStyle = mh.color || '#f0abfc';
    ctx.font = `12px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`💻 [SYSTEM OVERRIDE] ${mh.title}`, Math.round(w / 2), mY + 18);
    ctx.fillStyle = '#38bdf8';
    ctx.font = `11px ${FONT_8BIT}`;
    ctx.fillText(mh.codeLine, Math.round(w / 2), mY + 37);
    ctx.restore();
  }

  // Boss Signature Action Callout Banner on Stage!
  if (battle.bossActionBanner) {
    const ba = battle.bossActionBanner;
    const bW = Math.min(420, w - 60);
    const bY = hudClearY + 46;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ba.life * 1.4);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(Math.round(w / 2 - bW / 2), bY, bW, 42);
    ctx.strokeStyle = ba.color;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(Math.round(w / 2 - bW / 2), bY, bW, 42);
    ctx.fillStyle = ba.color;
    ctx.font = `13px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`🔥 [보스 특수 행동] ${ba.label}`, Math.round(w / 2), bY + 17);
    ctx.fillStyle = '#f8fafc';
    ctx.font = `11px ${FONT_8BIT}`;
    ctx.fillText(ba.sub, Math.round(w / 2), bY + 34);
    ctx.restore();
  }

  // Top Enemy Name & Smooth HP Bar (aligned above enemy — no mode spoilers!)
  ctx.fillStyle = canSpare ? '#fde047' : '#f8fafc';
  ctx.font = `17px ${FONT_8BIT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${battle.enemy.name}`, w / 2, hudClearY);

  const hpBarW = Math.min(260, w - 220);
  const hpRatio = Math.max(0, battle.enemy.displayHp / battle.enemy.maxHp);
  ctx.fillStyle = '#404040';
  ctx.fillRect(w / 2 - hpBarW / 2, hudClearY + 10, hpBarW, 15);
  ctx.fillStyle = isPhase2 ? '#ff33ff' : '#00ff00';
  ctx.fillRect(w / 2 - hpBarW / 2, hudClearY + 10, Math.round(hpBarW * hpRatio), 15);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(w / 2 - hpBarW / 2, hudClearY + 10, hpBarW, 15);

  ctx.font = `12px ${FONT_8BIT}`;
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(
    battle.enemy.isScriptedDefeat ? 'HP ??? / ???' : `HP ${battle.enemy.hp}/${battle.enemy.maxHp}`,
    w / 2,
    hudClearY + 38
  );

  // Mercy ready cue ONLY when enemy is actually spareable (no condition spoilers!)
  if (canSpare) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047';
    ctx.fillText('💛 자비 가능!', w / 2 + hpBarW / 2 + 12, hudClearY + 22);
  }

  // ACT icon animation bubble!
  if (battle.actBubble) {
    ctx.fillStyle = '#fef08a';
    ctx.font = `22px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      `${battle.actBubble.icon} ${battle.actBubble.label}!`,
      w / 2,
      ey - 4 - (1.4 - battle.actBubble.life) * 18
    );
  }

  // Tutorial Battle Banner (first battle only — without spoiling exact mercy acts!)
  if (battle.enemy.isTutorial && battle.phase === 'menu') {
    const tip = canSpare
      ? '🎓 상대의 마음이 열렸다! 이제 [💛 자비]를 선택할 수도 있다!'
      : '🎓 튜토리얼: [A/D]로 메뉴 이동, [Enter]로 선택! 싸우거나 직접 행동해 보자!';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(BATTLE_BOX.x, BATTLE_BOX.y - 34, BATTLE_BOX.w, 26);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(BATTLE_BOX.x, BATTLE_BOX.y - 34, BATTLE_BOX.w, 26);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = `13px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText(tip, w / 2, BATTLE_BOX.y - 16);
  }

  // Expressive Monster Comic Speech Bubble — the MONSTER explains the battle style in its own voice!
  const showMonsterBubble =
    battle.enemy.quote &&
    (battle.phase === 'enemyTurn' || battle.phase === 'attackBar' || battle.phase === 'menu');
  if (showMonsterBubble) {
    const qLines = wrapKoreanText(battle.enemy.quote, 17).slice(0, 4);
    const bwBubble = Math.min(266, Math.max(210, w * 0.3));
    const bhBubble = Math.max(52, qLines.length * 18 + 20);
    const preferRightX = enemyCenterX + spritePx * 0.56 + 14;
    const fitsRight = preferRightX + bwBubble <= w - 12;
    const qx = fitsRight
      ? Math.round(preferRightX)
      : Math.max(12, Math.round(enemyCenterX - spritePx * 0.56 - bwBubble - 14));
    const minQy = hudClearY + 46;
    const maxQy = Math.max(minQy, BATTLE_BOX.y - bhBubble - 14);
    const qy = Math.round(Math.max(minQy, Math.min(maxQy, ey + 6)));

    ctx.save();
    // Comic drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(qx + 4, qy + 4, bwBubble, bhBubble);
    // Crisp white speech bubble box
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(qx, qy, bwBubble, bhBubble);
    ctx.strokeStyle = battle.phase === 'enemyTurn' || battle.phase === 'attackBar' ? '#fde047' : '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeRect(qx, qy, bwBubble, bhBubble);
    // Speech pointer tail toward the monster!
    const tailY = Math.round(qy + Math.min(bhBubble - 16, 24));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    if (fitsRight) {
      ctx.moveTo(qx, tailY - 7);
      ctx.lineTo(qx - 13, tailY);
      ctx.lineTo(qx, tailY + 7);
    } else {
      ctx.moveTo(qx + bwBubble, tailY - 7);
      ctx.lineTo(qx + bwBubble + 13, tailY);
      ctx.lineTo(qx + bwBubble, tailY + 7);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = battle.phase === 'enemyTurn' || battle.phase === 'attackBar' ? '#fde047' : '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Clean interior seam cover
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fitsRight ? qx - 1 : qx + bwBubble - 2, tailY - 5, 4, 10);

    ctx.fillStyle = '#0f172a';
    ctx.font = `12px ${FONT_8BIT}`;
    ctx.textAlign = 'left';
    qLines.forEach((line, idx) => {
      ctx.fillText(line, qx + 11, qy + 20 + idx * 18);
    });
    ctx.restore();
  }

  // Battle Box Frame (Authentic Undertale pitch-black & crisp 5px white border!)
  const bx = BATTLE_BOX.x;
  const by = BATTLE_BOX.y;
  const bw = BATTLE_BOX.w;
  const bh = BATTLE_BOX.h;
  const modeColors = {
    jump: '#38bdf8',
    flight: '#ffff00',
    shield: '#00ff00',
    gravity: '#e879f9',
    shoot: '#fde047',
    rail: '#d946ef',
    counter: '#22d3ee',
  };
  const isBoxHacked = Boolean(battle.metaSystem?.boxHackActive && battle.phase === 'enemyTurn');
  ctx.fillStyle = '#000000';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = isBoxHacked
    ? Math.floor(time * 12) % 2 === 0
      ? '#e879f9'
      : '#38bdf8'
    : battle.phase === 'enemyTurn'
    ? modeColors[battle.dodge.mode] || '#ffffff'
    : '#ffffff';
  ctx.lineWidth = 5;
  ctx.strokeRect(bx, by, bw, bh);
  if (isBoxHacked) {
    ctx.fillStyle = '#f0abfc';
    ctx.font = `11px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`⚠️ BOX_COORD HACKED (X:${Math.round(bx)}, Y:${Math.round(by)})`, bx + bw / 2, by + bh + 16);
  }

  if (battle.phase === 'enemyTurn') {
    renderDodgeInsideBox(ctx, battle, playerState, time);
  } else if (battle.phase === 'attackBar') {
    renderAttackMinigameInsideBox(ctx, battle, playerState);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = `18px ${FONT_8BIT}`;
    ctx.textAlign = 'left';
    const lines = wrapKoreanText(battle.message || '', 32);
    lines.forEach((line, idx) => {
      const prefix = idx === 0 ? '* ' : '  ';
      ctx.fillText(prefix + line, bx + 22, by + 44 + idx * 32);
    });
    if (battle.phase === 'message') {
      ctx.fillStyle = '#ffff00';
      ctx.font = `14px ${FONT_8BIT}`;
      ctx.textAlign = 'right';
      ctx.fillText('♥ [Enter] 계속', bx + bw - 18, by + bh - 18);
    }
  }

  // Slashes & Particles & Damage numbers
  for (const s of battle.slashes) {
    ctx.strokeStyle = s.monsterGlow ? '#e879f9' : s.crit ? '#facc15' : '#38bdf8';
    ctx.lineWidth = s.crit ? 9 : 5;
    ctx.beginPath();
    ctx.moveTo(s.x - 48, s.y - 48);
    ctx.lineTo(s.x + 48, s.y + 48);
    ctx.stroke();
  }
  for (const p of battle.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const f of battle.floatingTexts) {
    ctx.fillStyle = f.color;
    ctx.font = `22px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }

  // ===== OMEGA FLOWEY 6-SOUL ORBIT, REBELLION BEAM & SAVE/LOAD GLITCH OVERLAY =====
  if (battle.omega?.active) {
    const om = battle.omega;
    const soulCols = ['#38bdf8', '#fb923c', '#3b82f6', '#c084fc', '#4ade80', '#fde047'];
    for (let i = 0; i < 6; i++) {
      const freed = i < om.soulsFreed;
      const sx = bx + 44 + i * ((bw - 88) / 5);
      const sy = by - 28 + Math.sin(time * 5 + i * 1.1) * 4;
      ctx.save();
      ctx.fillStyle = freed ? soulCols[i] : 'rgba(100, 116, 139, 0.35)';
      ctx.beginPath();
      ctx.arc(sx, sy, freed ? 8 : 5, 0, Math.PI * 2);
      ctx.fill();
      if (freed) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
    if (om.beamTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, om.beamTimer * 1.4);
      ctx.strokeStyle = om.beamColor || '#fde047';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(bx + bw / 2, by);
      ctx.lineTo(enemyCenterX, enemyCenterY);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(bx + bw / 2, by);
      ctx.lineTo(enemyCenterX, enemyCenterY);
      ctx.stroke();
      ctx.restore();
    }
    if (om.loadGlitchTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 2, 18, 0.88)';
      ctx.fillRect(Math.round(w / 2 - 265), Math.round(by - 86), 530, 42);
      ctx.strokeStyle = om.wave >= 5 ? '#fde047' : '#e11d48';
      ctx.lineWidth = 3;
      ctx.strokeRect(Math.round(w / 2 - 265), Math.round(by - 86), 530, 42);
      ctx.fillStyle = om.wave >= 5 ? '#fef08a' : '#fda4af';
      ctx.font = `bold 15px ${FONT_8BIT}`;
      ctx.textAlign = 'center';
      ctx.fillText(om.loadGlitchText || '💾 FILE LOADED!!', Math.round(w / 2), Math.round(by - 59));
      ctx.restore();
    }
  }

  // ===== ASRIEL DREEMURR "BUT IT REFUSED." UNBREAKABLE DETERMINATION FLASH! =====
  if (battle.asrielRefuseFlash > 0) {
    ctx.save();
    const alpha = Math.min(1, battle.asrielRefuseFlash * 0.9);
    ctx.fillStyle = `rgba(250, 204, 21, ${0.18 * alpha})`;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = `rgba(10, 6, 26, ${0.92 * alpha})`;
    ctx.fillRect(Math.round(w / 2 - 270), Math.round(by + bh / 2 - 28), 540, 56);
    ctx.strokeStyle = `hsla(${(time * 220) % 360}, 95%, 68%, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(Math.round(w / 2 - 270), Math.round(by + bh / 2 - 28), 540, 56);
    ctx.fillStyle = '#fef08a';
    ctx.font = `bold 17px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText('💛 하지만, 영혼은 끝내 부서지기를 거부했다!!', Math.round(w / 2), Math.round(by + bh / 2 + 6));
    ctx.restore();
  }

  // Secret Glitch Companion [ERR-00] Visual Error Scanlines & Extreme Difficulty / Power Overlay!
  if (battle.glitchChaosMode) {
    ctx.save();
    if (Math.sin(time * 9) > 0.45) {
      for (let g = 0; g < 5; g++) {
        const gy = (Math.floor(time * 75) * 41 + g * 97) % Math.max(200, h - 80);
        ctx.fillStyle = g % 2 === 0 ? 'rgba(244, 63, 94, 0.14)' : 'rgba(34, 211, 238, 0.14)';
        ctx.fillRect(0, gy, w, 3 + (g % 2) * 3);
      }
    }
    const errW = 248;
    const errX = Math.max(12, w - errW - 14);
    const errY = hudClearY - 14;
    ctx.fillStyle = 'rgba(24, 4, 16, 0.9)';
    ctx.fillRect(errX, errY, errW, 24);
    ctx.strokeStyle = Math.floor(time * 8) % 2 === 0 ? '#f43f5e' : '#22d3ee';
    ctx.lineWidth = 2;
    ctx.strokeRect(errX, errY, errW, 24);
    ctx.fillStyle = '#fda4af';
    ctx.font = `10px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText('⚠️ ERR-00 오류 폭주 · 난이도↑↑ 화력↑↑', errX + errW / 2, errY + 16);
    ctx.restore();
  }

  // Smooth fade-in flash when entering battle
  if (battle.fadeIn > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${battle.fadeIn})`;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}

function renderAttackMinigameInsideBox(ctx, battle, playerState) {
  const bx = BATTLE_BOX.x;
  const by = BATTLE_BOX.y;
  const bw = BATTLE_BOX.w;
  const weapon = WEAPONS[playerState.weaponId] || WEAPONS.doldoli;
  const actorId = battle.currentActorId || 'hero';
  const actorName = PARTY_MEMBERS[actorId]?.name || '리키';
  const barTitle = actorId === 'archer' ? '카이 활 3연타' : actorId === 'mage' ? '류나 별빛 마력탄' : weapon.name;

  ctx.fillStyle = '#f8fafc';
  ctx.font = `16px ${FONT_8BIT}`;
  ctx.textAlign = 'center';

  const barX = bx + 52;
  const barY = by + 94;
  const barW = bw - 104;
  const barH = 56;

  if (battle.attackStyle === 'rhythm') {
    const dirIcons = { up: '⬆️', down: '⬇️', left: '⬅️', right: '➡️' };
    ctx.fillStyle = battle.rhythmFlash > 0 ? '#fda4af' : '#f5d0fe';
    ctx.fillText(
      `⚔️ [${actorName}]  ⏱ ${(battle.rhythmTimer || 0).toFixed(1)}s`,
      bx + bw / 2,
      by + 40
    );
    const seq = battle.rhythmSeq || ['up', 'right', 'down', 'left'];
    const gap = 82;
    const startX = bx + bw / 2 - ((seq.length - 1) * gap) / 2;
    const midY = by + 108;
    seq.forEach((dir, idx) => {
      const done = idx < (battle.rhythmIdx || 0);
      const isCur = idx === (battle.rhythmIdx || 0);
      const cx = startX + idx * gap;
      ctx.fillStyle = done ? '#16a34a' : isCur ? '#7e22ce' : '#1e293b';
      ctx.fillRect(Math.round(cx - 28), Math.round(midY - 28), 56, 56);
      ctx.strokeStyle = done ? '#86efac' : isCur ? '#fde047' : '#475569';
      ctx.lineWidth = isCur ? 4 : 2;
      ctx.strokeRect(Math.round(cx - 28), Math.round(midY - 28), 56, 56);
      ctx.font = `26px ${FONT_8BIT}`;
      ctx.fillStyle = done ? '#ffffff' : isCur ? '#fef08a' : '#cbd5e1';
      ctx.fillText(dirIcons[dir] || '⬆', cx, midY + 10);
    });
    // Countdown bar
    ctx.fillStyle = '#334155';
    ctx.fillRect(barX, by + 158, barW, 12);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(barX, by + 158, Math.round(barW * Math.max(0, (battle.rhythmTimer || 0) / 3.6)), 12);
    return;
  }

  if (battle.attackStyle === 'mash') {
    const pwr = Math.min(100, battle.mashPower || 0);
    ctx.fillStyle = '#fed7aa';
    ctx.fillText(
      `⚔️ [${actorName}]  ${pwr}% · ⏱ ${(battle.mashTimer || 0).toFixed(1)}s`,
      bx + bw / 2,
      by + 48
    );
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, barY, barW, barH);
    const mGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    mGrad.addColorStop(0, '#f97316');
    mGrad.addColorStop(0.6, '#ef4444');
    mGrad.addColorStop(1, '#fde047');
    ctx.fillStyle = mGrad;
    ctx.fillRect(barX, barY, Math.round(barW * (pwr / 100)), barH);
    ctx.strokeStyle = pwr >= 85 ? '#fde047' : '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(barX, barY, barW, barH);
    ctx.fillStyle = '#ffffff';
    ctx.font = `18px ${FONT_8BIT}`;
    ctx.fillText(`${battle.mashHits || 0}`, bx + bw / 2, barY + 35);
    return;
  }

  if (battle.attackStyle === 'roulette') {
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(`⚔️ [${actorName}]`, bx + bw / 2, by + 36);
    const cx = bx + bw / 2;
    const cy = by + 122;
    const rad = 60;
    // Outer ring
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    // Good emerald arc around top (-PI/2)
    ctx.fillStyle = 'rgba(34, 197, 94, 0.55)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, rad, -Math.PI / 2 - 0.65, -Math.PI / 2 + 0.65);
    ctx.closePath();
    ctx.fill();
    // Golden CRIT wedge around top (-PI/2)
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, rad, -Math.PI / 2 - 0.28, -Math.PI / 2 + 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
    // Spinning sniper needle
    const ang = battle.rouletteAngle || 0;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * (rad + 8), cy + Math.sin(ang) * (rad + 8));
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (battle.attackStyle === 'combo3') {
    ctx.fillText(`⚔️ [${actorName} · ${barTitle}]  (${battle.comboHits}/3)`, bx + bw / 2, by + 48);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.55)';
    ctx.fillRect(barX + barW * 0.41, barY, barW * 0.18, barH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(barX, barY, barW, barH);
    for (const c of battle.comboCursors) {
      if (c.done || c.pos < 0 || c.pos > 1) continue;
      const cx = barX + c.pos * barW;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx - 5, barY - 10, 10, barH + 20);
      ctx.strokeRect(cx - 5, barY - 10, 10, barH + 20);
    }
  } else if (battle.attackStyle === 'charge') {
    ctx.fillText(`⚔️ [${actorName} · ${barTitle}]`, bx + bw / 2, by + 48);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(barX + barW * 0.8, barY, barW * 0.16, barH);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(barX, barY + 8, barW * battle.barPos, barH - 16);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(barX, barY, barW, barH);
  } else {
    ctx.fillText(`⚔️ [${actorName} · ${barTitle}]`, bx + bw / 2, by + 48);
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0, '#dc2626');
    grad.addColorStop(0.35, '#f59e0b');
    grad.addColorStop(0.5, '#22c55e');
    grad.addColorStop(0.65, '#f59e0b');
    grad.addColorStop(1, '#dc2626');
    ctx.fillStyle = grad;
    ctx.fillRect(barX, barY, barW, barH);
    const critW = barW * (weapon.critZone || 0.15);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(barX + barW / 2 - critW / 2, barY, critW, barH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(barX, barY, barW, barH);
    const cx = barX + battle.barPos * barW;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 5, barY - 10, 10, barH + 20);
    ctx.strokeStyle = '#0f172a';
    ctx.strokeRect(cx - 5, barY - 10, 10, barH + 20);
  }
}

function renderDodgeInsideBox(ctx, battle, playerState, time) {
  const d = battle.dodge;
  const bx = BATTLE_BOX.x;
  const by = BATTLE_BOX.y;
  const bw = BATTLE_BOX.w;
  const bh = BATTLE_BOX.h;

  ctx.save();
  ctx.beginPath();
  ctx.rect(bx + 2, by + 2, bw - 4, bh - 4);
  ctx.clip();

  // Mode ambiance & Bespoke Boss Arena Props!
  const g = d.gimmick || {};
  const cxBox = bx + bw / 2;
  const cyBox = by + bh / 2;

  if (d.patternId === 'vac_cyclone_trash') {
    // Giant Vacuum Nozzle on the left wall + Suction Wind Streaks!
    ctx.fillStyle = g.suctionSurge ? '#9333ea' : '#475569';
    ctx.fillRect(bx + 2, cyBox - 46, 26, 92);
    ctx.fillStyle = g.suctionSurge ? '#e879f9' : '#94a3b8';
    ctx.fillRect(bx + 24, cyBox - 56, 10, 112);
    ctx.strokeStyle = g.suctionSurge ? 'rgba(232, 121, 249, 0.55)' : 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const lx = bx + bw - ((time * (g.suctionSurge ? 420 : 210) + i * 110) % (bw - 40));
      const ly = by + 26 + i * 30;
      ctx.beginPath();
      ctx.moveTo(lx + 42, ly);
      ctx.lineTo(lx, ly);
      ctx.stroke();
    }
    if (g.suctionSurge) {
      ctx.fillStyle = '#f0abfc';
      ctx.font = `12px ${FONT_8BIT}`;
      ctx.textAlign = 'center';
      ctx.fillText('🌪️ 강풍 흡입 중! 오른쪽으로 버티며 점프!', cxBox, by + 20);
    }
  } else if (d.patternId === 'washer_spin_drum') {
    // Giant Spinning Washing Machine Drum Ring!
    ctx.save();
    ctx.translate(cxBox, cyBox);
    ctx.rotate(g.drumAngle || 0);
    ctx.strokeStyle = g.drumDir > 0 ? 'rgba(56, 189, 248, 0.42)' : 'rgba(232, 121, 249, 0.52)';
    ctx.lineWidth = 5;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(bw, bh) * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    if (g.reverseFlash > 0) {
      ctx.fillStyle = '#fde047';
      ctx.font = `14px ${FONT_8BIT}`;
      ctx.textAlign = 'center';
      ctx.fillText('🔄 역회전 탈수!!', cxBox, by + 24);
    }
  } else if (d.patternId === 'vend_jackpot_slot') {
    // 777 Slot Machine Header Bar!
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(cxBox - 115, by + 6, 230, 28);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.strokeRect(cxBox - 115, by + 6, 230, 28);
    ctx.fillStyle = '#fef08a';
    ctx.font = `13px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    const reels = (g.slotSymbols || ['🍒', '🍋', '💎']).join(' | ');
    ctx.fillText(`${reels}  ${g.slotBanner || '777 슬롯!'}`, cxBox, by + 25);
  } else if (d.patternId === 'clock_pendulum_sweep') {
    // Giant Swinging Golden Clock Pendulum!
    const len = bh * 0.72;
    const bobX = cxBox + Math.sin(g.pendulumAngle || 0) * len;
    const bobY = by + 6 + Math.cos(g.pendulumAngle || 0) * len;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cxBox, by + 4);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(bobX, bobY, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (d.patternId === 'clock_time_freeze' && g.timeStopTimer > 0) {
    // Time Stop Cyan-Violet Freeze Tint + Red Aim Trajectories!
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#fde047';
    ctx.font = `14px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText('⏱️ TIME STOP!! 궤도에서 벗어나라!', cxBox, by + 42);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    for (const h of d.hazards) {
      if (!h.frozen) continue;
      ctx.beginPath();
      ctx.moveTo(h.x, h.y);
      ctx.lineTo(h.x + h.vx * 1.1, h.y + h.vy * 1.1);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  } else if (d.patternId === 'tent_zipper_domino') {
    // Glowing Zipper Side Borders + Floor Steel Stakes!
    ctx.fillStyle = '#f59e0b';
    for (let zy = by + 8; zy < by + bh - 8; zy += 16) {
      ctx.fillRect(bx + 4, zy, 8, 6);
      ctx.fillRect(bx + bw - 12, zy, 8, 6);
    }
    for (const st of g.stakes || []) {
      if (!st.active) {
        ctx.fillStyle = Math.floor(st.timer * 18) % 2 === 0 ? 'rgba(250, 204, 21, 0.35)' : 'rgba(239, 68, 68, 0.4)';
        ctx.fillRect(st.x - st.w / 2, by + bh - 16, st.w, 14);
        ctx.fillStyle = '#fde047';
        ctx.font = `13px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillText('!', st.x, by + bh - 20);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(st.x - st.w / 2, by + bh - st.h, st.w, st.h);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(st.x - 4, by + bh - st.h, 8, st.h);
      }
    }
  } else if (d.patternId === 'tent_bonfire_fireworks') {
    // Pixel Campfire at bottom-center!
    const flicker = Math.sin(time * 22) * 4;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(cxBox - 18, by + bh - 10, 36, 8);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(cxBox, by + bh - 14, 15 + flicker * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cxBox, by + bh - 14, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.patternId === 'pylon_tesla_grid' && g.safeZone) {
    // Glowing Green Grounding Safe Circle!
    ctx.fillStyle = 'rgba(34, 197, 94, 0.22)';
    ctx.beginPath();
    ctx.arc(g.safeZone.x, g.safeZone.y, g.safeZone.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#86efac';
    ctx.font = `11px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText('⚡접지 안전', g.safeZone.x, g.safeZone.y - g.safeZone.r - 5);
  } else if (d.patternId === 'pylon_magnet_orb' && g.magnetOrb) {
    // Pulsing Violet Magnetic Orb!
    const m = g.magnetOrb;
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 28 + ((time * 40) % 28), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5d0fe';
    ctx.fillText('🧲', m.x, m.y + 5);
  } else if (d.patternId === 'villain_dimension_slash' || d.patternId === 'villain_starfall_nova') {
    // Rotating Giant Purple Magic Sigil!
    ctx.save();
    ctx.translate(cxBox, cyBox);
    ctx.rotate(time * 1.1);
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(-50, -50, 100, 100);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-50, -50, 100, 100);
    ctx.restore();
  }

  if (d.mode === 'shield') {
    ctx.fillStyle = 'rgba(74, 222, 128, 0.06)';
    ctx.fillRect(bx, by, bw, bh);
    // Draw 4-directional Shield Arc around protagonist!
    const cx = d.px + d.pw / 2;
    const cy = d.py + d.ph / 2;
    const dirAngles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    const ang = dirAngles[d.shieldDir];
    ctx.strokeStyle = d.shieldFlash > 0 ? '#ffffff' : '#4ade80';
    ctx.lineWidth = d.shieldFlash > 0 ? 10 : 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 38, ang - 0.68, ang + 0.68);
    ctx.stroke();
  } else if (d.mode === 'gravity') {
    ctx.fillStyle = 'rgba(232, 121, 249, 0.07)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#e879f9';
    ctx.font = `14px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText(d.gravityDir > 0 ? '▼' : '▲', bx + bw / 2, by + 20);
  } else if (d.mode === 'rail') {
    // 🕸️ Muffet-Style 3 Glowing Horizontal Neon Rails!
    ctx.fillStyle = 'rgba(217, 70, 239, 0.06)';
    ctx.fillRect(bx, by, bw, bh);
    const railYs = [by + bh * 0.22, by + bh * 0.5, by + bh * 0.78];
    railYs.forEach((ry, idx) => {
      const isCur = idx === (d.railIdx ?? 1);
      ctx.strokeStyle = isCur ? '#f0abfc' : 'rgba(192, 132, 252, 0.45)';
      ctx.lineWidth = isCur ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(bx + 8, ry);
      ctx.lineTo(bx + bw - 8, ry);
      ctx.stroke();
    });
  } else if (d.mode === 'shoot') {
    // 💛 Yellow Soul Aiming Aura + Shooting Guide!
    ctx.fillStyle = 'rgba(250, 204, 21, 0.05)';
    ctx.fillRect(bx, by, bw, bh);
    const px = d.px + d.pw / 2;
    const py = d.py;
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(px, py - 4);
    ctx.lineTo(px, by + 6);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (d.mode === 'counter') {
    // ⚔️ Counter Parry Ring Indicator!
    ctx.fillStyle = 'rgba(34, 211, 238, 0.05)';
    ctx.fillRect(bx, by, bw, bh);
    const cx = d.px + d.pw / 2;
    const cy = d.py + d.ph / 2;
    if (d.counterWindow > 0) {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = d.counterCd <= 0 ? 'rgba(34, 211, 238, 0.55)' : 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (d.mode === 'jump') {
    for (const p of d.platforms) {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(p.x, p.y, p.w, 4);
    }
  }

  const activeEnemyId = battle.enemyId || battle.enemy.id;
  for (const l of d.lasers) {
    drawEnemyThemedLaser(ctx, l, bx, by, bw, bh, activeEnemyId, time);
  }

  for (const a of d.afterimages) {
    ctx.globalAlpha = a.life * 2.4;
    drawPixelSprite(ctx, 'hero_jump', 'hero', a.x - 4, a.y - 4, 2.3, a.facing < 0);
  }
  ctx.globalAlpha = 1;

  // Protagonist inside Battle Box with realistic expressions, flowing bandana, hurt recoil & run lean!
  const blink = d.invuln > 0 && Math.floor(d.invuln * 20) % 2 === 0;
  if (!blink) {
    let pose = 'idle';
    let heroExpr = 'determined';
    if (d.invuln > 0.55) {
      pose = 'hurt';
      heroExpr = 'hurt';
    } else if (d.mode === 'flight') {
      pose = 'fly';
    } else if (!d.grounded && d.mode !== 'shield') {
      pose = 'jump';
    } else if (Math.abs(d.vx) > 20) {
      const f = Math.floor(d.animTimer * 12) % 4;
      pose = ['walk1', 'walk2', 'walk3', 'walk2'][f];
    }
    const flipVert = d.mode === 'gravity' && d.gravityDir < 0;
    const speedRatio = Math.min(1, Math.hypot(d.vx, d.vy) / 260);
    const lean = pose === 'hurt' ? -d.facing * 0.14 : d.vx !== 0 ? Math.sign(d.vx) * 0.08 : 0;
    const dodgeCharId = battle.heroExcludedBySystem
      ? battle.partyOrder?.includes('archer')
        ? 'archer'
        : battle.partyOrder?.[0] || 'archer'
      : battle.isMirrorWorldBattle && playerState.activeChar === 'archer'
      ? 'archer'
      : 'hero';
    drawPartyMemberSprite(ctx, dodgeCharId, d.px - 4, d.py - 2, 2.3, d.facing < 0, {
      pose,
      scaleX: d.squashX,
      scaleY: flipVert ? -d.squashY : d.squashY,
      lean: dodgeCharId === 'hero' ? lean : undefined,
      time,
      speedRatio,
      expr: heroExpr,
      monsterStage: getMonsterStage(playerState),
    });
  }

  // Render Yellow Soul Justice Bolts & Counter-Deflected Orbs!
  for (const s of d.playerShots || []) {
    ctx.save();
    if (s.isCounter) {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(s.x - 3), Math.round(s.y - 12), 6, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(s.x - 1), Math.round(s.y - 10), 2, 12);
    }
    ctx.restore();
  }

  // Enemy-Specific Bespoke Attack Artwork (All 24 Enemies & Bosses + Duo Partner!)
  for (const h of d.hazards) {
    drawEnemyAttackHazard(ctx, h, h.sourceEnemyId || activeEnemyId, battle.enemy.sprite, time);
  }

  for (const p of d.particles) {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, (0.28 - p.life) * 90, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Short preparation pause so the player can read the monster's speech bubble!
  if (d.introDelay > 0) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(cxBox - 165, by + 10, 330, 30);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.strokeRect(cxBox - 165, by + 10, 330, 30);
    ctx.fillStyle = '#fef08a';
    ctx.font = `13px ${FONT_8BIT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`💬 몬스터의 말을 잘 들어라! (${d.introDelay.toFixed(1)}s)`, cxBox, by + 30);
  }

  ctx.restore();

  // No system mode labels! Only the monster explains its own style — show clean countdown timer only.
  ctx.font = `13px ${FONT_8BIT}`;
  if (battle.isMirrorWorldBattle) {
    const isKaiDodging =
      (battle.heroExcludedBySystem && battle.partyOrder?.includes('archer')) ||
      playerState.activeChar === 'archer';
    ctx.textAlign = 'left';
    ctx.fillStyle = isKaiDodging ? '#6ee7b7' : '#f0abfc';
    ctx.fillText(
      isKaiDodging ? '🪞 거울 세계 · 🏹 카이 정상 조작!' : '🪞 거울 세계 · 조작 반전! (카이만 정상)',
      bx,
      by - 10
    );
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = battle.omega?.active ? '#fde047' : '#e2e8f0';
  ctx.fillText(
    battle.omega?.active
      ? `WAVE ${Math.min(6, (battle.omega.wave || 0) + 1)}/6 · ⏱ ${Math.max(0, battle.omega.waveDuration - battle.omega.waveTimer).toFixed(1)}s`
      : `⏱ ${Math.max(0, d.duration - d.time).toFixed(1)}s`,
    bx + bw,
    by - 10
  );
}

function wrapKoreanText(text, maxChars) {
  const result = [];
  for (const p of String(text).split('\n')) {
    let cur = '';
    for (const ch of p) {
      cur += ch;
      if (cur.length >= maxChars && (ch === ' ' || ch === '.' || ch === '!' || ch === '?')) {
        result.push(cur.trim());
        cur = '';
      } else if (cur.length >= maxChars + 4) {
        result.push(cur);
        cur = '';
      }
    }
    if (cur.trim()) result.push(cur.trim());
  }
  return result.slice(0, 5);
}
