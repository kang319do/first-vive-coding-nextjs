import { useCallback, useEffect, useRef, useState } from 'react';
import styles from '@/styles/Umrpg.module.css';
import { BGM_CATALOG, soundEngine } from '@/game/umrpg/audio/soundEngine';
import {
  CHAPTER_INFO,
  CUTSCENES,
  HIDDEN_BOSS_BY_ROOM,
  HIDDEN_BOSS_LIST,
  TOPDOWN_ORDER,
  TOPDOWN_ROOMS,
  TRANSPORT_STOPS,
} from '@/game/umrpg/data/chapters/topdownWorld';
import { ARMORS, CONSUMABLES, SHOP_STOCK, SHOP_TOPICS, WEAPONS } from '@/game/umrpg/data/items';
import {
  BATTLE_SKILLS,
  CHAPTER_SKILL_MAP,
  PARTY_MEMBERS,
  SYNERGY_SKILLS,
  getUnlockedChapterNum,
  isSkillUnlockedForState,
} from '@/game/umrpg/data/party';
import { RELICS, RELIC_BY_ID } from '@/game/umrpg/data/relics';
import { drawItemIllustration, getItemArtDataUrl } from '@/game/umrpg/sprites/itemArt';
import { JUMP3D_COURSES, createJump3DState, renderJump3DCanvas, updateJump3D } from '@/game/umrpg/engine/jumpMap3d';
import TvShowModal from '@/game/umrpg/ui/TvShowModal';
import MobileControls from '@/game/umrpg/ui/MobileControls';
import {
  createBattleState,
  evaluateSpareStatus,
  executeAct,
  executeItem,
  executeMercyFlee,
  executeMercySpare,
  executePartySkill,
  executeRelicSkill,
  getRyunaMercyHint,
  queuePartyAction,
  renderBattleCanvas,
  startAttackMinigame,
  syncBattleBoxSize,
  triggerAttackInput,
  undoPartyAction,
  updateBattle,
} from '@/game/umrpg/engine/battleEngine';
import {
  applyChapterGrowth,
  applyExpGain,
  applyMirrorWeakening,
  clearRunSave,
  createInitialPlayerState,
  getChapterWorldStatus,
  getMonsterStage,
  getPlayerRoute,
  loadGame,
  loadMeta,
  recordEndingInMeta,
  recordVisitedChapterInMeta,
  resetWorldAfterGenocide,
  saveGame,
  saveMeta,
} from '@/game/umrpg/engine/saveManager';
import {
  drawCharacterPortrait,
  drawEnemyBattleFx,
  drawFlipPrism,
  drawHeroWithExpression,
  drawPartyMemberSprite,
  drawPixelSprite,
  drawPixelTile,
  drawRoomBackdrop,
  drawTopDownChasm,
  drawTopDownFloor,
  drawTopDownObstacle,
} from '@/game/umrpg/sprites/pixelArt';

const FONT_8BIT = "'Galmuri11', 'DungGeunMo', monospace";
const BATTLE_COMMANDS = ['fight', 'skill', 'act', 'item', 'relic', 'mercy'];

/**
 * 언더테일 특유의 '* ' 기호 · [노란 강조] · 위험 단어 빨간 강조 · 감정별 미세 떨림(Tremble) 텍스트 렌더러
 */
function UndertaleText({ text = '', expr = 'normal' }) {
  const shaky = ['angry', 'shock', 'scared', 'evil', 'hurt'].includes(expr);
  const parts = String(text).split(/(\[[^\]]+\]|젠장|으악!!|괴한|대마법|엄마!!)/g);
  return (
    <p className={styles.cutsceneText}>
      <span className={styles.utAsterisk}>*</span>
      <span className={styles.utTextContent}>
        {parts.map((part, i) => {
          if (!part) return null;
          if (part.startsWith('[') && part.endsWith(']')) {
            return (
              <span key={i} className={styles.utHighlightYellow}>
                {part}
              </span>
            );
          }
          if (['젠장', '으악!!', '괴한', '대마법', '엄마!!'].includes(part)) {
            return (
              <span key={i} className={`${styles.utHighlightRed} ${styles.utTremble}`}>
                {part}
              </span>
            );
          }
          if (shaky) {
            return (
              <span key={i} className={styles.utTremble}>
                {part}
              </span>
            );
          }
          return <span key={i}>{part}</span>;
        })}
      </span>
    </p>
  );
}

function PortraitBox({ who = 'hero', expr = 'normal', isTalking = false, monsterStage = 0 }) {
  const ref = useRef(null);
  useEffect(() => {
    let raf = null;
    const render = (now) => {
      const c = ref.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) drawCharacterPortrait(ctx, who, expr, 96, now / 1000, isTalking, monsterStage);
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => { if (raf) cancelAnimationFrame(raf); };
  }, [who, expr, isTalking, monsterStage]);

  return (
    <div className={styles.portraitFrame}>
      <canvas ref={ref} width={96} height={96} className={styles.portraitCanvas} />
    </div>
  );
}

function formatPlayTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getNameEasterEgg(rawName = '') {
  const n = String(rawName || '').trim();
  const u = n.toUpperCase();
  if (!n) return null;
  if (n === '리키' || u === 'RICKY') {
    return { id: 'ricky', color: '#fde047', msg: '✨ "리키" — 진짜 원래 주인공 이름! 가장 완벽하고 든든한 이름이야!' };
  }
  if (n === '강윤' || u === 'GANGYOON') {
    return { id: 'creator', color: '#facc15', msg: '👑 "강윤" — 이 세계를 만든 창조주의 이름?! 시작 골드 +500G 보너스!' };
  }
  if (n === '류나' || u === 'RYUNA') {
    return { id: 'ryuna', color: '#e879f9', msg: '🌙 류나: "어?! 나랑 이름이 똑같잖아! 시작 마력 100% 채워줄게!!"' };
  }
  if (n === '카이' || u === 'KAI') {
    return { id: 'kai', color: '#34d399', msg: '🪞 카이: "내 이름을 쓰다니 센스 있는데?! 시작 방어구 [방풍 패딩 조끼] 선물!"' };
  }
  if (n === '오류' || u === 'ERROR' || u === 'GLITCH' || u === 'ERR-00') {
    return { id: 'glitch', color: '#f43f5e', msg: '⚠️ [NAME_ERR_0xFF] — 시작부터 비밀 오류 동료 [ERR-00] 강제 합류!! (난이도 극한 + 초화력!)' };
  }
  if (u === 'TV' || n === '비전' || n === '쇼타임' || u === 'VISION') {
    return { id: 'tv', color: '#38bdf8', msg: '📺 비전(VISION-TV): "오호!! 생방송 스타의 이름!! 시작부터 +150G & 별빛 쿠키 ×2 증정!!"' };
  }
  if (n === '엄마' || u === 'MOM') {
    return { id: 'mom', color: '#f472b6', msg: '💝 엄마: "어머, 엄마 이름으로 모험을 떠나다니! 튼튼하라고 최대 HP +30!"' };
  }
  if (n === '호버보드' || u === 'ITEM') {
    return { id: 'board', color: '#22d3ee', msg: '🛹 이스터에그 이름 발동!! 시작부터 [마력 호버보드]를 가지고 출발한다!!' };
  }
  if (n === '마력' || u === 'MANA') {
    return { id: 'mana', color: '#c084fc', msg: '✨ ???: "...내 이름을 부르다니. 시작 마력 100% & 별빛 쿠키 ×2를 남겨둘게."' };
  }
  return null;
}

function ItemPic({ id, size = 40, borderColor = '#38bdf8' }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    setSrc(getItemArtDataUrl(id, 48));
  }, [id]);
  if (!src) {
    return (
      <span
        style={{
          display: 'inline-block',
          width: size,
          height: size,
          background: '#070b18',
          border: `2px solid ${borderColor}`,
          flexShrink: 0,
        }}
      />
    );
  }
  return (
    <img
      src={src}
      alt={id || 'item'}
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
        border: `2px solid ${borderColor}`,
        background: '#070b18',
        flexShrink: 0,
        display: 'block',
      }}
    />
  );
}

export default function UmrpgPage({ playerName = '' }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const viewRef = useRef({ w: 1120, h: 640 });
  const keysRef = useRef({
    left: false, right: false, up: false, down: false,
    jump: false, sprint: false, dash: false, interact: false, confirm: false,
  });
  const justPressedRef = useRef({
    left: false, right: false, up: false, down: false,
    jump: false, dash: false, interact: false, confirm: false, cancel: false,
    fieldSkill: false,
  });

  // 'title' | 'cutscene' | 'explore' | 'battle' | 'ch4clear'
  const [screen, setScreen] = useState('title');
  // In-place perspective inside the SAME room: 'topdown' | 'sideview'
  const [viewMode, setViewMode] = useState('topdown');
  const [cutsceneKey, setCutsceneKey] = useState('opening');
  const [cutsceneIdx, setCutsceneIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [hasSave, setHasSave] = useState(false);
  const [meta, setMeta] = useState({ clearedEndings: [], lastEnding: null, totalClears: 0 });
  const [muted, setMuted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState('buy');
  const [shopSpeech, setShopSpeech] = useState('허허, 어서 오게! 여긴 신비한 차원 상점이라네. 천천히 둘러보게나!');
  const [adminWarpOpen, setAdminWarpOpen] = useState(false);
  const [menuTab, setMenuTab] = useState('items');
  const [toast, setToast] = useState('');
  const [modalDialog, setModalDialog] = useState(null);
  const [bossIntro, setBossIntro] = useState(null); // { ambush, lines, idx, typedLen }
  const [hud, setHud] = useState(() => createInitialPlayerState(playerName || '리키'));
  const [battleUi, setBattleUi] = useState(null);
  const [battleMenuIdx, setBattleMenuIdx] = useState(0);
  const [battleSubIdx, setBattleSubIdx] = useState(0);
  const [errorTypingPreview, setErrorTypingPreview] = useState('');
  const [transportOpen, setTransportOpen] = useState(false);
  const [ridingBoard, setRidingBoard] = useState(false);
  const [jukeboxOpen, setJukeboxOpen] = useState(false);
  const [jukeboxCat, setJukeboxCat] = useState('all');
  const [jump3dCourseIdx, setJump3dCourseIdx] = useState(0);
  const [jump3dCleared, setJump3dCleared] = useState(false);
  const jump3dRef = useRef(null);
  const [tvShowOpen, setTvShowOpen] = useState(false);
  const tvShowOpenRef = useRef(false);
  const [chosenHeroName, setChosenHeroName] = useState('리키');
  const [mobilePadMode, setMobilePadMode] = useState('auto'); // 'auto' | 'on' | 'off'
  const [isTouchOrNarrow, setIsTouchOrNarrow] = useState(false);
  const [secretCodeInput, setSecretCodeInput] = useState('');
  const [jukeboxTrack, setJukeboxTrack] = useState('title');
  const [bgmVol, setBgmVol] = useState(0.28);

  const screenRef = useRef('title');
  const errorTypingBufRef = useRef('');
  const transportOpenRef = useRef(false);
  const ridingBoardRef = useRef(false);
  const jukeboxOpenRef = useRef(false);
  const shopBoardTogglesRef = useRef(0);
  const itemSecretBufRef = useRef('');
  const glitchSecretBufRef = useRef('');
  const viewModeRef = useRef('topdown');
  const menuOpenRef = useRef(false);
  const shopOpenRef = useRef(false);
  const shopReturnRef = useRef({ roomId: 'ch1_home', x: 350, y: 140 });
  const adminWarpOpenRef = useRef(false);
  const modalDialogRef = useRef(null);
  const bossIntroRef = useRef(null);
  const metaRef = useRef({ clearedEndings: [], lastEnding: null, totalClears: 0 });
  const battleMenuIdxRef = useRef(0);
  const battleSubIdxRef = useRef(0);
  const cutsceneMetaRef = useRef({ key: 'opening', onDone: null });
  const playerStateRef = useRef(createInitialPlayerState(playerName || '리키'));
  const battleRef = useRef(null);
  const toastTimerRef = useRef(null);

  // Unified Same-Room State (shares X between Top-Down and Side-View!)
  const roomSimRef = useRef({
    roomId: 'ch1_home',
    // Top-Down coordinates
    px: 140,
    py: 260,
    pw: 28,
    ph: 30,
    // Side-View vertical physics (shares px!)
    sideY: 472,
    sidePh: 42,
    vx: 0,
    vy: 0,
    grounded: true,
    onWallDir: 0,
    coyoteTimer: 0,
    jumpsLeft: 1,
    dashTimer: 0,
    dashCd: 0,
    dashDir: 1,
    squashX: 1,
    squashY: 1,
    safeX: 140,
    safeSideY: 472,
    hurtCooldown: 0,
    // Shared visuals & camera
    facing: 1,
    facingY: 0,
    animTimer: 0,
    cameraX: 0,
    cameraY: 0,
    time: 0,
    saveCd: 0,
    barrierMsgCd: 0,
    cheerTimer: 0,
    fadeAlpha: 0,
    pendingRoomAction: null,
    ambushSeq: null,
    nearbyPrompt: null,
    puzzles: [],
    movingPlatforms: [],
    crumblePlatforms: [],
    jumpOrbs: [],
    afterimages: [],
    dustParticles: [],
    // Party Field Skills (Blink, Grapple Hook, Object Strike Launch, Bow Arrows, Party Followers!)
    tdVx: 0,
    tdVy: 0,
    tdSquashX: 1,
    tdSquashY: 1,
    followerPos: {},
    blinkCd: 0,
    arrowCd: 0,
    blinkFx: [], // { x, y, life, color }
    swingFx: null, // { x, y, facing, life }
    grapple: null, // { ax, ay, timer, duration, isSideView }
    launchTimer: 0,
    launchVx: 0,
    launchVy: 0,
    arrows: [], // { x, y, vx, vy, life }
    trail: [], // Deltarune caterpillar follower positions
    // In-Place 3D Perspective Flip Animation (Top-Down <-> Side-View!)
    flipSeq: null, // { targetMode, timer, duration, swapped, targetTopY }
  });

  const showToast = useCallback((msg, duration = 3000) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), duration);
  }, []);

  const syncHud = useCallback(() => {
    const p = playerStateRef.current;
    if (!Array.isArray(p.party) || p.party.length === 0) p.party = ['hero'];
    if (!p.activeChar || !p.party.includes(p.activeChar)) p.activeChar = p.party[0];
    if (!Array.isArray(p.activatedTargets)) p.activatedTargets = [];
    if (!Array.isArray(p.discoveredLore)) p.discoveredLore = [];
    if (!Array.isArray(p.armors) || p.armors.length === 0) p.armors = ['hoodie'];
    if (!p.armorId || !ARMORS[p.armorId]) p.armorId = 'hoodie';
    setHud({
      ...p,
      inventory: { ...p.inventory },
      relics: [...p.relics],
      weapons: [...p.weapons],
      armors: [...p.armors],
      party: [...p.party],
      activatedTargets: [...p.activatedTargets],
      discoveredLore: [...p.discoveredLore],
      foundHiddenClues: [...(p.foundHiddenClues || [])],
      unlockedHiddenBosses: [...(p.unlockedHiddenBosses || [])],
      visitedRooms: [...p.visitedRooms],
      defeatedAmbushes: [...p.defeatedAmbushes],
    });
  }, []);

  const unlockCharacterLore = useCallback((loreKey, message) => {
    if (!loreKey) return;
    const pState = playerStateRef.current;
    pState.discoveredLore = Array.isArray(pState.discoveredLore) ? pState.discoveredLore : [];
    if (pState.discoveredLore.includes(loreKey)) return;
    pState.discoveredLore.push(loreKey);
    soundEngine.sfx('relic');
    saveGame(pState);
    syncHud();
    if (message) showToast(`📖 [프로필 갱신!] ${message}`, 3600);
  }, [showToast, syncHud]);

  const switchActiveCharacter = useCallback((targetId = null) => {
    const pState = playerStateRef.current;
    const party = Array.isArray(pState.party) && pState.party.length ? pState.party : ['hero'];
    if (party.length <= 1) {
      showToast('아직 합류한 동료가 없다! Ch.1 중반에서 마도사 동료 [류나]를 만나보자!', 2400);
      return;
    }
    let nextId = targetId;
    if (!nextId) {
      const idx = party.indexOf(pState.activeChar || 'hero');
      nextId = party[(idx + 1) % party.length];
    } else if (!party.includes(nextId)) {
      return;
    }
    pState.activeChar = nextId;
    const mem = PARTY_MEMBERS[nextId];
    roomSimRef.current.blinkFx.push({
      x: roomSimRef.current.px + 14,
      y: (viewModeRef.current === 'sideview' ? roomSimRef.current.sideY : roomSimRef.current.py) + 18,
      life: 0.35,
      color: mem?.color || '#38bdf8',
    });
    soundEngine.sfx('modeShift');
    saveGame(pState);
    syncHud();
    if (mem) {
      if (nextId === 'archer') {
        showToast(`🪞 [${mem.name}] 교체! (거울 반전 조작 · 전투 공격력 1.55×!! · F키: 🎯 과녁 사격 구간)`, 3000);
      } else {
        showToast(`🔄 [${mem.name}] 교체! (F키: ${mem.fieldSkillName} · 전용 구간에서 사용)`, 2400);
      }
    }
  }, [showToast, syncHud]);

  const syncBattleUi = useCallback(() => {
    const b = battleRef.current;
    if (!b) { setBattleUi(null); return; }
    const sp = evaluateSpareStatus(b);
    const pState = playerStateRef.current;
    const partyOrder = b.partyOrder?.length ? b.partyOrder : ['hero'];
    const selectingIdx = b.selectingIdx || 0;
    const currentActorId = partyOrder[selectingIdx] || b.currentActorId || 'hero';
    setBattleUi({
      phase: b.phase,
      subType: b.subType,
      enemyId: b.enemyId,
      enemyName: b.enemy.name,
      acts: b.enemy.acts,
      canSpare: sp.canSpare,
      spareItems: sp.items,
      isBossRule: sp.isBossRule,
      isBoss: b.enemy.rank === 'boss' || b.enemy.rank === 'miniboss',
      resultKind: b.resultKind,
      partyOrder: [...partyOrder],
      selectingIdx,
      currentActorId,
      queuedActions: [...(b.queuedActions || [])],
      reservedTp: b.reservedTp || 0,
      availableTp: Math.max(0, (pState.tp || 0) - (b.reservedTp || 0)),
      metaEnabled: Boolean(b.metaSystem?.enabled),
      heroExcludedBySystem: Boolean(b.heroExcludedBySystem),
      metaCmdOrder: b.metaSystem?.cmdOrder ? [...b.metaSystem.cmdOrder] : ['fight', 'skill', 'act', 'item', 'relic', 'mercy'],
      metaLockedCmd: b.metaSystem?.lockedCmd || null,
      metaHack: b.metaSystem?.activeHack ? { ...b.metaSystem.activeHack } : null,
      metaBarGlitch: Boolean(b.metaSystem?.barGlitchActive),
      isOmegaFlowey: Boolean(b.omega?.active),
      omegaWave: b.omega?.wave ?? 0,
      omegaSoulsFreed: b.omega?.soulsFreed ?? 0,
      omegaDef: b.omega?.def ?? 999,
      isAsrielStyle: Boolean(b.enemy?.isAsrielStyle),
    });
  }, []);

  const startCutscene = useCallback((key, onDone) => {
    cutsceneMetaRef.current = { key, onDone };
    setCutsceneKey(key);
    setCutsceneIdx(0);
    setTypedLen(0);
    setScreen('cutscene');
    soundEngine.playBgm('cutscene');
  }, []);

  // ===== 이상한 짓 비밀 엔딩 공통 발동 헬퍼 (30바퀴 팽이 · 상점 호버보드 20회 등!) =====
  const triggerWeirdSecretEnding = useCallback(
    (endingType, cutsceneKey, toastMsg) => {
      const pState = playerStateRef.current;
      pState.endingReached = endingType;
      roomSimRef.current.spinTurns = 0;
      roomSimRef.current.spinDirMask = 0;
      shopBoardTogglesRef.current = 0;
      setTransportOpen(false);
      setMenuOpen(false);
      setShopOpen(false);
      setJukeboxOpen(false);
      setModalDialog(null);
      saveGame(pState);
      setHasSave(true);
      setMeta(recordEndingInMeta(endingType));
      soundEngine.sfx('relic');
      showToast(toastMsg, 4600);
      startCutscene(cutsceneKey, () => {
        setScreen('ch4clear');
        soundEngine.playBgm('victory');
        syncHud();
      });
    },
    [showToast, startCutscene, syncHud]
  );

  const toggleHoverboard = useCallback(() => {
    const pState = playerStateRef.current;
    if (!pState?.hasHoverboard) return;
    soundEngine.ensureContext();
    setRidingBoard((prev) => {
      const next = !prev;
      const inShop = pState.roomId === 'shop_room';
      const minMana = inShop ? 1 : 5;
      if (next && (pState.tp || 0) < minMana) {
        soundEngine.sfx('menuMove');
        showToast(
          `⚡ 마력(TP)이 부족해 호버보드를 켤 수 없다! (필요 마력 ${minMana}% · 현재 ${Math.floor(pState.tp || 0)}% · 잠시 걸으면 회복)`,
          2400
        );
        return false;
      }
      if (next) {
        pState.tp = Math.max(0, (pState.tp || 0) - (inShop ? 1 : 3));
        syncHud();
      }
      soundEngine.sfx(next ? 'dash' : 'menuMove');
      if (inShop) {
        shopBoardTogglesRef.current += 1;
        const cnt = shopBoardTogglesRef.current;
        if (cnt >= 20) {
          setTimeout(() => {
            triggerWeirdSecretEnding(
              'hoverboard',
              'ending_hoverboard',
              '🛹 상점 실내 호버보드 20회 달성!! [전 우주 호버보드 배달왕] 비밀 엔딩 발동!!'
            );
          }, 80);
        } else if (cnt === 4) {
          showToast('🎩 미스터 별빛: "어허, 손님... 가게 안에서 보드를 껐다 켰다 하면 어떡하나! (4/20)"', 2800);
        } else if (cnt === 8) {
          showToast('🎩 미스터 별빛: "물건은 안 사고 호버보드 스위치만 딸깍거리는 건가?! (8/20)"', 2800);
        } else if (cnt === 12) {
          showToast('🎩 미스터 별빛: "으음... 그 현란한 보드 컨트롤 솜씨, 보통이 아니군... (12/20)"', 2800);
        } else if (cnt === 16) {
          showToast('🎩 미스터 별빛: "혹시 우리 차원 상점 [특급 로켓 배달부] 해볼 생각 없나?! (16/20)"', 3000);
        } else {
          showToast(
            next
              ? `🛹 [상점 실내 호버보드] 탑승! 마력 소모 (${cnt}/20)`
              : `🛹 [상점 실내 호버보드] 하차! (${cnt}/20)`,
            1600
          );
        }
      } else {
        showToast(
          next
            ? '🛹 [마력 호버보드] 탑승!! 속도 1.58× (이동 중 마력(TP) 소모 · V키 하차)'
            : '🛹 마력 호버보드에서 내렸다. (마력 서서히 회복)',
          2200
        );
      }
      return next;
    });
  }, [showToast, syncHud, triggerWeirdSecretEnding]);

  // ===== 리키 제외(시스템 적) 전투 전용: "ERROR"를 404번 입력하면 비밀 엔딩 발동!! =====
  const triggerError404Write = useCallback(
    (delta = 1) => {
      const b = battleRef.current;
      const pState = playerStateRef.current;
      if (screenRef.current !== 'battle' || !b || !b.heroExcludedBySystem) return;
      if (['victory', 'defeat', 'flee'].includes(b.phase)) return;

      const prev = pState.error404Count || 0;
      const next = Math.min(404, prev + Math.max(1, delta));
      pState.error404Count = next;
      soundEngine.ensureContext();
      soundEngine.sfx(next >= 404 ? 'modeShift' : next % 50 === 0 ? 'gravityFlip' : 'menuMove');

      if (b.metaSystem) b.metaSystem.glitchFlash = Math.min(1, 0.45 + (next / 404) * 0.55);
      b.screenShake = Math.min(14, 3 + Math.floor(next / 55));
      if (Array.isArray(b.floatingTexts)) {
        b.floatingTexts.push({
          text: `⚠️ ERROR (${next}/404)`,
          x: 220 + Math.random() * 440,
          y: 120 + Math.random() * 110,
          vy: -48,
          life: 0.95,
          color: next >= 350 ? '#ff3355' : '#4ade80',
        });
      }

      if (next >= 404) {
        pState.endingReached = 'error404';
        pState.error404Count = 0;
        battleRef.current = null;
        errorTypingBufRef.current = '';
        setErrorTypingPreview('');
        syncBattleUi();
        saveGame(pState);
        setHasSave(true);
        setMeta(recordEndingInMeta('error404'));
        showToast('🚨 [HTTP 404: WORLD NOT FOUND] ERROR 404번 달성!! 비밀 엔딩 발동!!', 4600);
        startCutscene('ending_error404', () => {
          setScreen('ch4clear');
          soundEngine.playBgm('ending_error404');
          syncHud();
        });
        return;
      }

      const crossed = (m) => prev < m && next >= m;
      if (crossed(1)) showToast('⚠️ SYSTEM: 누군가 리키 제외 전투 콘솔에 [ERROR]를 적었다... (1/404)', 2600);
      else if (crossed(40)) showToast('⚠️ 카이: 잠깐! 콘솔에 ERROR를 계속 쌓으면 세계가 튕겨버릴지도 몰라!! (40/404)', 3000);
      else if (crossed(100)) showToast('⚠️ 보스: 크윽... 누가 내 시스템에 ERROR를 100번이나 도배하는 거냐?! (100/404)', 3000);
      else if (crossed(200)) showToast('⚠️ 화면 곳곳에 빨간 404 노이즈가 번지기 시작했다... (200/404)', 3000);
      else if (crossed(300)) showToast('⚠️ 리키의 격리 돔에 금이 간다!! 리키: "어?! 앞에 ERROR 글자가 떠다녀!!" (300/404)', 3200);
      else if (crossed(400)) showToast('🚨 [CRITICAL] 404 임박!! 4번만 더 ERROR를 쓰면 세계가 붕괴한다!! (400/404)', 3400);

      saveGame(pState);
      syncHud();
    },
    [showToast, startCutscene, syncBattleUi, syncHud]
  );

  const loadRoom = useCallback((roomId, spawnOverride = null) => {
    const k = keysRef.current;
    k.left = false; k.right = false; k.up = false; k.down = false;
    k.jump = false; k.sprint = false; k.dash = false; k.interact = false; k.confirm = false;
    const room = TOPDOWN_ROOMS[roomId] || TOPDOWN_ROOMS.ch1_home;
    const pState = playerStateRef.current;
    pState.roomId = room.id;
    if (typeof room.chapter === 'number' || room.chapter === 'void') {
      pState.chapter = room.chapter;
    }
    if (!pState.visitedRooms.includes(room.id)) pState.visitedRooms.push(room.id);
    const updatedMeta = recordVisitedChapterInMeta(room.chapter);
    setMeta(updatedMeta);
    metaRef.current = updatedMeta;

    const growth = applyChapterGrowth(pState, room.chapter);
    if (growth) {
      soundEngine.sfx('relic');
      saveGame(pState);
      roomSimRef.current.cheerTimer = 2.8;
      showToast(
        `✨ Ch.${growth.clearedCh} 클리어 성장!! 우리 셋 다 한층 강해졌다! (공격력 +${growth.gainedAtk} · 최대 HP +${growth.gainedHp})`,
        4600
      );
    }

    const sp = spawnOverride || room.defaultSpawn;
    const sim = roomSimRef.current;
    sim.roomId = room.id;
    sim.px = sp.x;
    sim.py = sp.y;
    sim.sideY = 472;
    sim.safeX = sp.x;
    sim.safeSideY = 472;
    sim.vx = 0;
    sim.vy = 0;
    sim.grounded = true;
    sim.ambushSeq = null;
    sim.flipSeq = null;
    sim.grapple = null;
    sim.launchTimer = 0;
    sim.tdVx = 0;
    sim.tdVy = 0;
    sim.tdSquashX = 1;
    sim.tdSquashY = 1;
    sim.followerPos = {};
    sim.arrows = [];
    sim.blinkFx = [];
    sim.swingFx = null;
    sim.trail = Array.from({ length: 36 }, (_, i) => ({
      x: Math.max(58, sp.x - i * 4.5),
      y: sp.y,
      facing: 1,
    }));
    sim.soloBehaviors = {};
    sim.afterimages = [];
    sim.dustParticles = [];
    const solvedList = pState.solvedPuzzles || [];
    sim.puzzles = (room.puzzles || []).map((pz) => {
      const isSolved = solvedList.includes(pz.id);
      if (pz.type === 'pushbox') {
        const initBoxes = pz.boxes || (pz.box ? [pz.box] : []);
        const initPads = pz.pads || (pz.pad ? [pz.pad] : []);
        return {
          ...pz,
          solved: isSolved,
          boxes: initBoxes,
          pads: initPads,
          curBoxes: isSolved
            ? initPads.map((p) => ({ x: p.x, y: p.y }))
            : initBoxes.map((b) => ({ x: b.x, y: b.y })),
        };
      }
      const swStates = (pz.switches || []).map((_, idx) =>
        isSolved ? true : Boolean(pz.initialStates?.[idx])
      );
      return {
        ...pz,
        solved: isSolved,
        step: isSolved ? (pz.order?.length || 0) : 0,
        states: swStates,
        timer: 0,
      };
    });
    sim.movingPlatforms = (room.sideView?.platforms || [])
      .filter((p) => p.kind === 'moving')
      .map((p, idx) => ({ ...p, idx, baseX: p.x, baseY: p.y, curX: p.x, curY: p.y, dx: 0, dy: 0 }));
    sim.crumblePlatforms = (room.sideView?.platforms || [])
      .filter((p) => p.kind === 'crumble')
      .map((p, idx) => ({ ...p, idx, state: 'solid', timer: 0 }));
    sim.jumpOrbs = (room.sideView?.jumpOrbs || []).map((o, idx) => ({ ...o, idx, cooldown: 0 }));

    viewModeRef.current = 'topdown';
    setViewMode('topdown');
    sim.cameraX = Math.max(0, Math.min(Math.max(0, room.width - viewRef.current.w), sp.x - viewRef.current.w / 2));
    sim.cameraY = Math.max(0, Math.min(Math.max(0, room.height - viewRef.current.h), sp.y - viewRef.current.h / 2));

    soundEngine.playBgm(room.bgm || 'ch1_home');

    // Unlock 1 new skill per chapter (Ch.1 ~ Ch.8)!
    if (typeof room.chapter === 'number' && room.chapter >= 1 && room.chapter <= 8) {
      pState.learnedSkills = Array.isArray(pState.learnedSkills) ? pState.learnedSkills : ['hero_breaker'];
      let newestSkill = null;
      for (let c = 1; c <= room.chapter; c++) {
        const chSk = CHAPTER_SKILL_MAP[c];
        if (chSk && !pState.learnedSkills.includes(chSk.id)) {
          pState.learnedSkills.push(chSk.id);
          if (c === room.chapter && c >= 2) newestSkill = chSk;
        }
      }
      if (newestSkill) {
        saveGame(pState);
        showToast(`✨ [Ch.${room.chapter} 새 스킬 습득!] ${newestSkill.name}`, 3600);
      }
    }

    syncHud();

    // Story-driven gradual Truth Reveals for ALL 3 characters (hidden until reached!)
    if (room.id === 'ch4_hideout') {
      if ((pState.party || []).includes('mage') && !(pState.discoveredLore || []).includes('ryuna_hybrid')) {
        unlockCharacterLore('ryuna_hybrid', '류나의 비밀 [인간 × 괴물 혼혈족]이 동료 프로필에 해금되었다!');
        setModalDialog({
          speaker: '✨ 류나의 고백 — 숨겨진 진실 해금!',
          portrait: 'ally_mage',
          expr: 'happy',
          text: '여기까지 함께 왔으니... 이제 내 뿔과 오드아이의 진실을 말해줄게.\n사실 난 [인간]과 [괴물], 두 종족의 피를 함께 이어받은 혼혈족이야. 그래서 괴한의 마력도, 네가 변해가는 고통도 누구보다 잘 알 수 있었어.\n앞으로도 숨기지 않고 끝까지 네 편이 되어줄게!',
        });
      }
    } else if (room.id === 'ch6_lab') {
      unlockCharacterLore('hero_monster', '리키의 숨겨진 진실 [괴물화 각성]이 동료 프로필에 표시되었다!');
      if ((pState.party || []).includes('mage')) {
        unlockCharacterLore('ryuna_hybrid', '류나의 비밀 [인간 × 괴물 혼혈족]이 동료 프로필에 표시되었다!');
      }
    } else if (room.id === 'ch7_mirror' || room.id === 'kai_mirror_grove') {
      if (room.id === 'ch7_mirror') {
        unlockCharacterLore('hero_monster', '리키의 숨겨진 진실 [괴물화 각성]이 동료 프로필에 표시되었다!');
      }
      showToast(
        '🪞 거울 세계: 카이 빼고 모든 이동·조작이 반대가 된다!! (카이는 거울 세계 사람이라 여기서만 정상 이동 · [Q] 교체)',
        4400
      );
      if (room.id === 'ch7_mirror' && (pState.party || []).includes('archer') && !(pState.discoveredLore || []).includes('kai_mirror')) {
        unlockCharacterLore('kai_mirror', '카이의 비밀 [거울 세계의 아이]가 동료 프로필에 해금되었다!');
        setModalDialog({
          speaker: '✨ 카이의 고백 — 숨겨진 진실 해금!',
          portrait: 'ally_archer',
          expr: 'happy',
          text: '...여긴 내가 태어난 [거울 세계]야. 이제 숨기지 않고 진실을 말할게!\n여기에선 나 빼고 모든 게 좌우·상하 반대로 움직이지... 내가 원래 거울 세계 사람이라 바깥세상에선 반대로 움직였지만, 여기선 나만 똑바로 움직일 수 있어!\n[Q]로 나로 바꾸면 정상 조작으로 이동하고 싸울 수 있으니, 거울 속 괴물도 같이 이겨내자!!',
        });
      }
    }

    // Pacifist Route Exclusive: Mid-story [마력] (Tutorial Voice Owner) Whispers!
    if (getPlayerRoute(pState) === 'pacifist') {
      pState.manaWhispersSeen = pState.manaWhispersSeen || [];
      if (room.id === 'ch2_park' && !pState.manaWhispersSeen.includes('ch2')) {
        pState.manaWhispersSeen.push('ch2');
        saveGame(pState);
        startCutscene('mana_whisper_ch2', () => {
          setScreen('explore');
          soundEngine.playBgm(room.bgm || 'ch2_park');
          syncHud();
        });
      } else if (room.id === 'ch6_lab' && !pState.manaWhispersSeen.includes('ch6')) {
        pState.manaWhispersSeen.push('ch6');
        saveGame(pState);
        startCutscene('mana_whisper_ch6', () => {
          setScreen('explore');
          soundEngine.playBgm(room.bgm || 'ch6_lab');
          syncHud();
        });
      }
    }
  }, [showToast, startCutscene, syncHud, unlockCharacterLore]);

  const triggerPerspectiveFlip = useCallback((targetMode, targetTopY = null) => {
    const sim = roomSimRef.current;
    if (sim.flipSeq) return;
    const k = keysRef.current;
    k.left = false; k.right = false; k.up = false; k.down = false;
    k.jump = false; k.sprint = false; k.dash = false; k.interact = false; k.confirm = false;
    soundEngine.sfx('modeShift');
    sim.flipSeq = {
      targetMode,
      timer: 0,
      duration: 0.46,
      swapped: false,
      targetTopY,
    };
  }, []);

  useEffect(() => {
    if (screen !== 'cutscene') return;
    const lines = CUTSCENES[cutsceneKey] || [];
    const cur = lines[cutsceneIdx];
    if (!cur) return;
    setTypedLen(0);
    let idx = 0;
    const timer = setInterval(() => {
      idx += 1;
      setTypedLen(idx);
      if (idx % 2 === 0 && cur.text[idx - 1] !== ' ') soundEngine.playVoiceBlip(cur.portrait || 'default');
      if (idx >= cur.text.length) clearInterval(timer);
    }, 26);
    return () => clearInterval(timer);
  }, [screen, cutsceneKey, cutsceneIdx]);

  useEffect(() => {
    setHasSave(Boolean(loadGame()));
    const loadedMeta = loadMeta();
    setMeta(loadedMeta);
    metaRef.current = loadedMeta;
    return () => {
      soundEngine.stopBgm();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => { screenRef.current = screen; }, [screen]);
  useEffect(() => { viewModeRef.current = viewMode; }, [viewMode]);
  useEffect(() => { menuOpenRef.current = menuOpen; }, [menuOpen]);
  useEffect(() => { shopOpenRef.current = shopOpen; }, [shopOpen]);
  useEffect(() => { adminWarpOpenRef.current = adminWarpOpen; }, [adminWarpOpen]);
  useEffect(() => { transportOpenRef.current = transportOpen; }, [transportOpen]);
  useEffect(() => { ridingBoardRef.current = ridingBoard; }, [ridingBoard]);
  useEffect(() => { jukeboxOpenRef.current = jukeboxOpen; }, [jukeboxOpen]);
  useEffect(() => { modalDialogRef.current = modalDialog; }, [modalDialog]);
  useEffect(() => { bossIntroRef.current = bossIntro; }, [bossIntro]);
  useEffect(() => { metaRef.current = meta; }, [meta]);

  // Typewriter for Boss Pre-Battle Dialogue!
  const bossIntroIdx = bossIntro ? bossIntro.idx : -1;
  const bossIntroId = bossIntro ? bossIntro.ambush.id : null;
  useEffect(() => {
    if (!bossIntroRef.current) return;
    const cur = bossIntroRef.current.lines[bossIntroRef.current.idx];
    if (!cur) return;
    let count = 0;
    const timer = setInterval(() => {
      count += 1;
      setBossIntro((prev) => (prev ? { ...prev, typedLen: count } : null));
      if (count % 2 === 0 && cur.text[count - 1] !== ' ') soundEngine.playVoiceBlip(cur.portrait || 'villain');
      if (count >= cur.text.length) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, [bossIntroId, bossIntroIdx]);

  const advanceBossIntro = useCallback(() => {
    const curIntro = bossIntroRef.current;
    if (!curIntro) return;
    const curLine = curIntro.lines[curIntro.idx];
    if (curLine && curIntro.typedLen < curLine.text.length) {
      setBossIntro((prev) => (prev ? { ...prev, typedLen: curLine.text.length } : null));
      return;
    }
    soundEngine.sfx('menuSelect');
    if (curIntro.idx + 1 >= curIntro.lines.length) {
      const amb = curIntro.ambush;
      setBossIntro(null);
      roomSimRef.current.ambushSeq = { ambush: amb, timer: 0, duration: 0.72 };
      soundEngine.sfx('alert');
    } else {
      setBossIntro((prev) => (prev ? { ...prev, idx: prev.idx + 1, typedLen: 0 } : null));
    }
  }, []);
  useEffect(() => { battleMenuIdxRef.current = battleMenuIdx; }, [battleMenuIdx]);
  useEffect(() => { battleSubIdxRef.current = battleSubIdx; }, [battleSubIdx]);

  const handleEnterBonusChapter = useCallback((roomId) => {
    soundEngine.ensureContext();
    soundEngine.sfx('menuSelect');
    const saved = loadGame();
    const base = saved
      ? { ...createInitialPlayerState(playerName || '리키'), ...saved, name: playerName || saved.name || '리키' }
      : createInitialPlayerState(playerName || '리키');
    if (['ch5_training', 'ch6_lab', 'ch7_mirror', 'ch8_finale'].includes(roomId)) {
      base.chapter = roomId === 'ch5_training' ? 5 : roomId === 'ch6_lab' ? 6 : roomId === 'ch7_mirror' ? 7 : 8;
      base.chapterBonusAtk = Math.max(base.chapterBonusAtk || 0, roomId === 'ch8_finale' ? 14 : 36);
      base.maxHp = Math.max(base.maxHp, roomId === 'ch8_finale' ? 165 : 240);
      base.hp = base.maxHp;
      base.monsterStage = roomId === 'ch6_lab' || roomId === 'ch7_mirror' ? 4 : roomId === 'ch8_finale' ? 1 : 3;
      if (roomId === 'ch8_finale') base.weakenedByMirror = true;
      for (const reqRelic of ['sprint', 'doubleJump', 'airDash', 'wallJump', 'timeFocus']) {
        if (!base.relics.includes(reqRelic)) base.relics.push(reqRelic);
      }
    } else if (roomId === 'ch0_epilogue') {
      base.chapter = 0;
      base.monsterStage = 0;
      base.hp = base.maxHp;
    } else if (roomId === 'ch_void') {
      base.chapter = 'void';
      base.monsterStage = 3;
    }
    playerStateRef.current = base;
    setScreen('explore');
    loadRoom(roomId);
    saveGame(playerStateRef.current);
    setHasSave(true);
    syncHud();
  }, [loadRoom, playerName, syncHud]);

  const handleNewGame = useCallback(() => {
    soundEngine.ensureContext();
    soundEngine.sfx('menuSelect');
    // Genocide ending leaves only the Void chapter until restored!
    if (metaRef.current?.lastEnding === 'genocide') {
      handleEnterBonusChapter('ch_void');
      showToast('💀 Ch.1 ~ Ch.4는 이미 사라졌다... 남은 것은 침묵의 공허뿐.', 4200);
      return;
    }
    const finalName = (chosenHeroName || '').trim() || '리키';
    const fresh = createInitialPlayerState(finalName);
    const egg = getNameEasterEgg(finalName);
    if (egg?.id === 'creator') {
      fresh.gold += 500;
    } else if (egg?.id === 'ryuna') {
      fresh.tp = 100;
    } else if (egg?.id === 'kai') {
      if (!fresh.armors.includes('padded_vest')) fresh.armors.push('padded_vest');
      fresh.armorId = 'padded_vest';
    } else if (egg?.id === 'glitch') {
      if (!fresh.party.includes('glitch')) fresh.party.push('glitch');
    } else if (egg?.id === 'tv') {
      fresh.gold += 150;
      fresh.inventory.star_cookie = (fresh.inventory.star_cookie || 0) + 2;
    } else if (egg?.id === 'mom') {
      fresh.maxHp += 30;
      fresh.hp += 30;
    } else if (egg?.id === 'board') {
      fresh.hasHoverboard = true;
    } else if (egg?.id === 'mana') {
      fresh.tp = 100;
      fresh.inventory.star_cookie = (fresh.inventory.star_cookie || 0) + 2;
    }
    playerStateRef.current = fresh;
    syncHud();
    startCutscene('opening', () => {
      setScreen('explore');
      loadRoom('ch1_home');
      saveGame(playerStateRef.current);
      setHasSave(true);
      showToast(
        egg ? egg.msg : `🔨 [${finalName}]의 모험 시작!! WASD 이동, [Enter] 상호작용!`,
        4200
      );
    });
  }, [chosenHeroName, handleEnterBonusChapter, loadRoom, showToast, startCutscene, syncHud]);

  const handleContinueGame = useCallback(() => {
    soundEngine.ensureContext();
    soundEngine.sfx('menuSelect');
    const saved = loadGame();
    if (!saved) { handleNewGame(); return; }
    playerStateRef.current = {
      ...createInitialPlayerState(playerName || '리키'),
      ...saved,
      name: playerName || saved.name || '리키',
    };
    setScreen('explore');
    loadRoom(playerStateRef.current.roomId, {
      x: playerStateRef.current.lastSaveX || 140,
      y: playerStateRef.current.lastSaveY || 260,
    });
    showToast('💾 저장된 여정을 이어갑니다!');
  }, [handleNewGame, loadRoom, playerName, showToast]);

  const advanceCutscene = useCallback(() => {
    soundEngine.ensureContext();
    const lines = CUTSCENES[cutsceneMetaRef.current.key] || [];
    const cur = lines[cutsceneIdx];
    if (cur && typedLen < cur.text.length) {
      setTypedLen(cur.text.length);
      return;
    }
    soundEngine.sfx('menuSelect');
    if (cutsceneIdx + 1 >= lines.length) {
      if (cutsceneMetaRef.current.onDone) cutsceneMetaRef.current.onDone();
    } else {
      setCutsceneIdx((p) => p + 1);
    }
  }, [cutsceneIdx, typedLen]);

  const skipCutscene = useCallback(() => {
    soundEngine.ensureContext();
    if (cutsceneMetaRef.current.onDone) cutsceneMetaRef.current.onDone();
  }, []);

  const toggleMute = useCallback(() => {
    soundEngine.ensureContext();
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement && stageRef.current?.requestFullscreen) {
      stageRef.current.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const getUnlockedBattleSkills = useCallback((pState, actorId = null) => {
    const activeBattleOrder = battleRef.current?.partyOrder || [];
    const mergedParty = Array.from(new Set([...(pState?.party || ['hero']), ...activeBattleOrder]));
    const effState = { ...pState, party: mergedParty };
    return BATTLE_SKILLS.filter((sk) => {
      if (!isSkillUnlockedForState(sk, effState)) return false;
      // When Hero is excluded by a system enemy, hide hero-requiring synergies!
      if (battleRef.current?.heroExcludedBySystem && sk.requiredMembers.includes('hero')) return false;
      // When fighting Monster Ryuna, hide Ryuna-requiring synergies!
      if (battleRef.current?.enemyId === 'ryuna_monster_boss' && sk.requiredMembers.includes('mage')) return false;
      if (!actorId) return true;
      return sk.owner === actorId || sk.owner === 'synergy';
    });
  }, []);

  const handleBattleCommand = useCallback((cmd) => {
    const b = battleRef.current;
    if (!b || b.phase !== 'menu') return;
    if (b.metaSystem?.lockedCmd && b.metaSystem.lockedCmd === cmd) {
      soundEngine.sfx('playerHurt');
      showToast(`💻 최종보스가 [${cmd.toUpperCase()}] 버튼을 해킹해 이번 턴 잠가버렸다!!`, 2200);
      return;
    }
    soundEngine.ensureContext();
    soundEngine.sfx('menuSelect');
    if (cmd === 'fight') {
      const activeActor = (b.partyOrder && b.partyOrder[b.selectingIdx]) || b.currentActorId || 'hero';
      const availTp = Math.max(0, (playerStateRef.current?.tp || 0) - (b.reservedTp || 0));
      if (activeActor === 'archer') {
        if (availTp < 10) {
          soundEngine.sfx('menuMove');
          showToast(`🏹 카이의 마력 화살은 마력(TP) 10%가 필요합니다! (ACT 행동으로 마력을 모으세요 · 잔여 ${Math.floor(availTp)}%)`, 2400);
          return;
        }
        queuePartyAction(b, playerStateRef.current, { type: 'fight', label: '🏹 활 공격 (마력 10)', tpCost: 10 });
      } else {
        queuePartyAction(b, playerStateRef.current, { type: 'fight', label: '⚔ 공격', tpCost: 0 });
      }
      setBattleMenuIdx(0);
      syncBattleUi();
      syncHud();
    } else if (['skill', 'act', 'item', 'relic', 'mercy'].includes(cmd)) {
      b.subType = b.subType === cmd ? null : cmd;
      setBattleSubIdx(0);
      syncBattleUi();
    }
  }, [syncBattleUi, syncHud]);

  const executeSelectedSubOption = useCallback((subIdx) => {
    const b = battleRef.current;
    const pState = playerStateRef.current;
    if (!b || b.phase !== 'menu' || !b.subType) return;
    const activeActor = (b.partyOrder && b.partyOrder[b.selectingIdx]) || b.currentActorId || 'hero';
    const availTp = Math.max(0, (pState.tp || 0) - (b.reservedTp || 0));

    if (b.subType === 'skill') {
      const skills = getUnlockedBattleSkills(pState, activeActor);
      const sk = skills[subIdx];
      if (sk && availTp >= sk.tpCost) {
        queuePartyAction(b, pState, { type: 'skill', payload: sk.id, label: sk.name, tpCost: sk.tpCost });
        setBattleMenuIdx(0);
        syncBattleUi();
        syncHud();
      } else if (sk) {
        soundEngine.sfx('menuMove');
        showToast(`TP가 부족합니다! (필요 TP ${sk.tpCost}% · 잔여 TP ${availTp}%)`, 1800);
      }
    } else if (b.subType === 'act' && b.enemy.acts[subIdx]) {
      const act = b.enemy.acts[subIdx];
      queuePartyAction(b, pState, { type: 'act', payload: subIdx, label: `💬 ${act.label}`, tpCost: 0 });
      setBattleMenuIdx(0);
      syncBattleUi();
      syncHud();
    } else if (b.subType === 'item') {
      const entries = Object.keys(pState.inventory);
      const itemId = entries[subIdx];
      if (itemId) {
        const it = CONSUMABLES[itemId];
        queuePartyAction(b, pState, { type: 'item', payload: itemId, label: `🤖 ${it?.name || itemId}`, tpCost: 0 });
        setBattleMenuIdx(0);
        syncBattleUi();
        syncHud();
      }
    } else if (b.subType === 'relic') {
      const rId = pState.relics[subIdx];
      const rel = rId ? RELIC_BY_ID[rId] : null;
      if (rId && rel && availTp >= (rel.battleSkill?.tpCost || 0)) {
        queuePartyAction(b, pState, {
          type: 'relic',
          payload: rId,
          label: `✨ ${rel.battleSkill.name}`,
          tpCost: rel.battleSkill?.tpCost || 0,
        });
        setBattleMenuIdx(0);
        syncBattleUi();
        syncHud();
      } else if (rel) {
        soundEngine.sfx('menuMove');
        showToast(`TP가 부족합니다! (필요 TP ${rel.battleSkill?.tpCost || 0}% · 잔여 TP ${availTp}%)`, 1800);
      }
    } else if (b.subType === 'mercy') {
      if (subIdx === 0) {
        queuePartyAction(b, pState, { type: 'spare', label: '💛 자비', tpCost: 0 });
      } else {
        queuePartyAction(b, pState, { type: 'flee', label: '🏃 도망', tpCost: 0 });
      }
      setBattleMenuIdx(0);
      syncBattleUi();
      syncHud();
    }
  }, [getUnlockedBattleSkills, showToast, syncBattleUi, syncHud]);

  const clearHeldInputs = useCallback(() => {
    const k = keysRef.current;
    k.left = false;
    k.right = false;
    k.up = false;
    k.down = false;
    k.jump = false;
    k.sprint = false;
    k.dash = false;
    k.interact = false;
    k.confirm = false;
    const jp = justPressedRef.current;
    jp.left = false;
    jp.right = false;
    jp.up = false;
    jp.down = false;
    jp.jump = false;
    jp.dash = false;
    jp.interact = false;
    jp.confirm = false;
    jp.cancel = false;
    jp.fieldSkill = false;
  }, []);

  const handleFinishBattle = useCallback(() => {
    clearHeldInputs();
    const b = battleRef.current;
    const pState = playerStateRef.current;
    if (!b) return;

    // Ch.4 Villain 1st Encounter -> Escape to Ch.5 Training Ground (leads into Ch.5 -> Ch.6 Lab -> Ch.7 Mirror -> Ch.8 Final!)
    if (b.phase === 'pacifistMiracle' || b.phase === 'scriptedDefeat') {
      pState.hp = pState.maxHp;
      if (b.ambushId && !pState.defeatedAmbushes.includes(b.ambushId)) {
        pState.defeatedAmbushes.push(b.ambushId);
      }
      battleRef.current = null;
      syncBattleUi();
      saveGame(pState);
      setHasSave(true);
      startCutscene('ch4_escape', () => {
        setScreen('explore');
        loadRoom('ch5_training');
        saveGame(playerStateRef.current);
        showToast('🏔️ Ch.5 [숨겨진 수련장]에 도착했다! 한계를 돌파하자!', 4200);
      });
      return;
    }

    if (b.phase === 'victory') {
      const isSpare = b.resultKind === 'spare';
      const isMirrorForced = Boolean(b.enemy.isMirrorSelfForcedKill);

      if (isSpare) {
        pState.spares = (pState.spares || 0) + 1;
        if (b.enemy.rank === 'boss' || b.enemy.rank === 'miniboss') {
          pState.maxHp += 10;
          pState.hp = pState.maxHp;
        }
      } else if (!isMirrorForced) {
        // Note: Killing Mirror Monster Self in Ch.7 is forced even on Pacifist, so it does NOT break Pacifist kills === 0!
        pState.kills = (pState.kills || 0) + 1;
      }

      const leveledUp = applyExpGain(pState, b.enemy.exp, b.enemy.gold, isSpare);
      if (b.ambushId && !pState.defeatedAmbushes.includes(b.ambushId)) {
        pState.defeatedAmbushes.push(b.ambushId);
      }

      // Ch.4 Villain beaten on Genocide -> Villain flees toward Ch.5/6, continuing the Genocide path to Ch.8 Mom Final Boss!
      if (b.enemyId === 'villain_ch4') {
        battleRef.current = null;
        syncBattleUi();
        saveGame(pState);
        setHasSave(true);
        startCutscene('ch4_escape', () => {
          setScreen('explore');
          loadRoom('ch5_training');
          saveGame(playerStateRef.current);
          showToast('💀 괴한이 도망쳤다... 수련장 너머로 끝까지 추격하자!', 4200);
        });
        return;
      }

      // ===== CH.8 FINAL BOSS DEFEAT / SPARE -> 3 TRUE ENDINGS! =====
      if (b.enemy.isFinalCh8Boss) {
        const endType = b.enemy.finalEndingType || getPlayerRoute(pState);
        pState.endingReached = endType;
        battleRef.current = null;
        syncBattleUi();
        saveGame(pState);
        setHasSave(true);
        setMeta(recordEndingInMeta(endType));
        const endCutscene =
          endType === 'pacifist'
            ? 'ending_pacifist'
            : endType === 'genocide'
            ? 'ending_genocide'
            : 'ending_neutral_ch8';
        startCutscene(endCutscene, () => {
          // Ending finale completed (Separated -> Reunited -> WORLD RESET!)
          const summarySnapshot = {
            playTimeSec: pState.playTimeSec || 0,
            level: pState.level || 1,
            kills: pState.kills || 0,
            spares: pState.spares || 0,
            relics: [...(pState.relics || [])],
            endingReached: endType,
            worldWasReset: true,
          };
          clearRunSave();
          setHasSave(false);
          const fresh = createInitialPlayerState(pState.name || '리키');
          fresh.endingReached = endType;
          fresh.worldWasReset = true;
          fresh._endingSnapshot = summarySnapshot;
          playerStateRef.current = fresh;
          setRidingBoard(false);
          ridingBoardRef.current = false;
          setScreen('ch4clear');
          soundEngine.playBgm(endType === 'genocide' ? 'cutscene' : 'victory');
          showToast('↺ 서로 떨어졌다가 마지막에 다 같이 다시 만나고, 세계가 처음으로 리셋되었습니다!!', 5000);
          syncHud();
        });
        return;
      }

      // ===== CH.7 MIRROR MONSTER SELF KILLED -> HERO FEELS PAIN & WEAKENS! =====
      if (isMirrorForced) {
        const weak = applyMirrorWeakening(pState);
        battleRef.current = null;
        syncBattleUi();
        setScreen('explore');
        roomSimRef.current.fadeAlpha = 0.85;
        soundEngine.playBgm('ch7_mirror');
        saveGame(pState);
        setHasSave(true);
        syncHud();
        setModalDialog({
          speaker: '💔 거울이 산산조각 났다... (몸이 약해졌다!)',
          portrait: 'hero',
          expr: 'hurt',
          text: weak
            ? `괴물화된 나를 쓰러뜨리는 순간, 찢어지는 고통과 함께 그동안 강해졌던 괴물의 힘이 빠져나갔다...\n(공격력 -${weak.lostAtk} · 최대 HP -${weak.lostHp})\n하지만 이제 인간의 모습으로 돌아왔다! 오른쪽 [최후의 문 (Ch.8)]으로 나아가자!`
            : '괴물화된 나를 베어 쓰러뜨렸다... 이제 오른쪽 [최후의 문 (Ch.8)]으로 나아가자!',
        });
        return;
      }

      battleRef.current = null;
      syncBattleUi();
      setScreen('explore');
      roomSimRef.current.fadeAlpha = 0.7;
      const room = TOPDOWN_ROOMS[pState.roomId];
      soundEngine.playBgm(room?.bgm || 'ch1_home');
      saveGame(pState);
      setHasSave(true);
      syncHud();

      if (b.enemy.isHiddenBoss) {
        roomSimRef.current.cheerTimer = 1.8;
        const clearedCount = HIDDEN_BOSS_LIST.filter((hb) => (pState.defeatedAmbushes || []).includes(hb.id)).length;
        showToast(
          `👑 [히든 보스 ${isSpare ? '자비 클리어' : '격파'}!!] ${b.enemy.name} 승리! (+${b.enemy.gold}G · 히든 도감 ${clearedCount}/${HIDDEN_BOSS_LIST.length})`,
          4600
        );
      } else if (!isSpare && pState.kills === 2 && pState.spares === 0) {
        showToast('💀 어딘가 섬뜩한 기운이 감돈다... 공격력이 비정상적으로 치솟기 시작했다...', 4200);
      } else if (b.ambushId === 'ambush_washer') {
        setModalDialog({
          speaker: isSpare ? '💛 Ch.1 보스 정화 완료!' : '💀 Ch.1 보스 파괴 완료',
          portrait: 'hero',
          expr: isSpare ? 'happy' : 'angry',
          text: isSpare
            ? '거대 드럼세탁기 골렘이 원래 세탁기로 돌아왔다!\n엄마의 머리핀이 오른쪽 문을 가리키며 빛난다! Ch.2 밤의 공원으로 가자!'
            : '드럼세탁기가 산산조각 났다... 바닥의 엄마 머리핀을 챙겨 Ch.2 밤의 공원으로 나아가자.',
        });
      } else if (b.ambushId === 'ambush_clockknight') {
        setModalDialog({
          speaker: isSpare ? '💛 Ch.2 보스 정화 완료!' : '💀 불멸의 시계탑 기사 격파!',
          portrait: 'hero',
          expr: isSpare ? 'happy' : 'determined',
          text: isSpare
            ? '시계탑 톱니 기사가 경의를 표하며 길을 열었다!\n오른쪽 출구에서 [Enter]를 눌러 Ch.3 산으로 출발하자!'
            : '불멸의 수호자마저 쓰러뜨렸다... 이제 Ch.3 산으로 향하자.',
        });
      } else if (b.ambushId === 'ambush_pylon') {
        setModalDialog({
          speaker: isSpare ? '💛 Ch.3 보스 정화 완료!' : '💀 Ch.3 보스 파괴 완료',
          portrait: 'hero',
          expr: 'determined',
          text:
            metaRef.current?.lastEnding === 'pacifist'
              ? '송전탑 뇌전 거인을 돌파했다!\n오른쪽 출구 너머 Ch.4 생방송 TV 스튜디오로 가자!'
              : '송전탑 뇌전 거인을 돌파했다!\n오른쪽 출구 너머 Ch.4 생방송 TV 스튜디오로 돌입하자!',
        });
      } else if (b.ambushId === 'ambush_shadow_self') {
        startCutscene('ch5_clear', () => {
          setScreen('explore');
          soundEngine.playBgm('ch5_training');
          setModalDialog({
            speaker: '🏆 Ch.5 숨겨진 수련장 완전 정복!!',
            portrait: 'hero',
            expr: 'happy',
            text: isSpare
              ? '거울 속 괴물화된 자신을 온전히 받아들여 내면의 힘까지 다스리게 되었다!\n이제 Ch.4 아지트로 돌아가거나 타이틀에서 다른 루트에 도전해보자!'
              : '내면의 그림자를 완전히 제압했다! 이제 어떤 대마법도 두렵지 않다!',
          });
          syncHud();
        });
      } else if (leveledUp) {
        roomSimRef.current.cheerTimer = 2.8;
        if ((pState.party || []).length >= 3 && !pState.powerupCheerSeen) {
          pState.powerupCheerSeen = true;
          saveGame(pState);
          const returnBgm = TOPDOWN_ROOMS[pState.roomId]?.bgm || 'ch1_home';
          startCutscene('party_powerup_cheer', () => {
            setScreen('explore');
            soundEngine.playBgm(returnBgm);
            roomSimRef.current.cheerTimer = 2.6;
            showToast(`🎉 LEVEL UP!! LV.${pState.level} 달성! 셋이 다 같이 더 강해졌다!!`);
            syncHud();
          });
        } else {
          showToast(`🎉 LEVEL UP!! LV.${pState.level} 달성! 최대 HP ${pState.maxHp} & 완전 회복!`);
        }
      } else {
        showToast(
          isSpare
            ? `💛 자비 정화 승리! GOLD +${b.enemy.gold}`
            : `⚔ 처치 완료! EXP +${b.enemy.exp}, GOLD +${b.enemy.gold}`
        );
      }
    } else if (b.phase === 'flee') {
      battleRef.current = null;
      syncBattleUi();
      setScreen('explore');
      roomSimRef.current.px = Math.max(60, roomSimRef.current.px - 90);
      roomSimRef.current.ambushSafeTimer = 2.2;
      const room = TOPDOWN_ROOMS[pState.roomId];
      soundEngine.playBgm(room?.bgm || 'ch1_home');
      showToast('🏃 재빠르게 도망쳐 나왔다!');
    } else if (b.phase === 'defeat') {
      pState.hp = pState.maxHp;
      pState.tp = 25;
      battleRef.current = null;
      syncBattleUi();
      setScreen('explore');
      roomSimRef.current.ambushSafeTimer = 2.0;
      loadRoom(pState.lastSaveRoom || 'ch1_home', {
        x: pState.lastSaveX || 140,
        y: pState.lastSaveY || 260,
      });
      showToast('⭐ 마지막 세이브 별에서 체력을 회복하고 다시 일어났다!');
    }
  }, [clearHeldInputs, loadRoom, showToast, startCutscene, syncBattleUi, syncHud]);

  useEffect(() => {
    tvShowOpenRef.current = tvShowOpen;
  }, [tvShowOpen]);

  useEffect(() => {
    if (modalDialog) {
      soundEngine.playVoiceBlip(modalDialog.portrait || 'default');
    }
  }, [modalDialog]);

  // Unified WASD/Arrow + Enter Controls
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (tvShowOpenRef.current) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      soundEngine.ensureContext();
      const mode = screenRef.current;

      const isShift = e.code === 'CapsLock';

      // ===== 이스터에그 아이템 해금: 탐색 중 키보드로 "item" 입력 -> [🛹 마력 호버보드] 획득!! =====
      if (mode === 'explore' && !bossIntroRef.current && !modalDialogRef.current) {
        const ch = (e.key || '').toUpperCase();
        if (ch.length === 1 && ch >= 'A' && ch <= 'Z') {
          const nextBuf = `${itemSecretBufRef.current}${ch}`;
          if ('ITEM'.startsWith(nextBuf)) {
            itemSecretBufRef.current = nextBuf;
            if (nextBuf === 'ITEM') {
              itemSecretBufRef.current = '';
              e.preventDefault();
              setMenuOpen(false);
              setTransportOpen(false);
              const pState = playerStateRef.current;
              if (!pState.hasHoverboard) {
                pState.hasHoverboard = true;
                setRidingBoard(true);
                soundEngine.sfx('relic');
                saveGame(pState);
                syncHud();
                setModalDialog({
                  speaker: '🛹 [이스터에그 아이템 발견!!] 마력 호버보드',
                  portrait: 'hero',
                  expr: 'happy',
                  text: '비밀 코드 [item]을 입력해 숨겨진 이스터에그 아이템 [🛹 마력 호버보드]를 손에 넣었다!!\n이제 언제든 [V] 키, 상단 [🛹 보드(V)] 버튼, 또는 [🎒 메뉴 → 아이템]에서 타고 내리며 1.58배 속도로 날아다닐 수 있어!!',
                });
                showToast('🛹 [이스터에그 해금!!] 마력 호버보드 획득 & 탑승!! (V키로 타고 내리기)', 4200);
              } else {
                soundEngine.sfx('menuSelect');
                showToast('🛹 [이스터에그] 마력 호버보드는 이미 보유 중! [V] 키로 타고 내려보자!', 2400);
              }
              return;
            }
          } else if (ch === 'I') {
            itemSecretBufRef.current = 'I';
          } else {
            itemSecretBufRef.current = '';
          }

          // ===== 비밀 오류 동료 [ERR-00] 해금: 탐색 중 "glitch" 또는 "error" 입력!! =====
          const gBuf = `${glitchSecretBufRef.current}${ch}`.slice(-8);
          glitchSecretBufRef.current = gBuf;
          if (gBuf.endsWith('GLITCH') || gBuf.endsWith('ERROR')) {
            glitchSecretBufRef.current = '';
            const pState = playerStateRef.current;
            pState.party = Array.isArray(pState.party) ? pState.party : ['hero'];
            if (!pState.party.includes('glitch')) {
              e.preventDefault();
              pState.party.push('glitch');
              soundEngine.sfx('gravityFlip');
              roomSimRef.current.screenShake = 14;
              saveGame(pState);
              syncHud();
              setModalDialog({
                speaker: '⚠️ [CRITICAL_ERROR: 0x00FF] 비밀 동료 강제 합류!!',
                portrait: 'ally_glitch',
                expr: 'evil',
                text: '⚠️ WARNING: PARTY_LIMIT_EXCEEDED (4/3)!!\n정체불명의 오류 개체 [👾 ERR-00]이(가) 주인공 일행에 강제로 끼어들었다!!\n\n💥 효과:\n• 곳곳에 시스템 에러 & 글리치 현상 발생!\n• 난이도 극한 폭주 (적 HP·공격력·탄막 속도 대폭 상승!)\n• 하지만 아군 전체 공격력 +40% & ERR-00 본인은 2.15배 초화력 + [F] 글리치 위상 도약!!',
              });
              showToast('⚠️ [ERR-00 합류!!] 에러 발생 + 난이도 극한 상승 + 초화력 각성!! ([4] 키 교체)', 4800);
              return;
            }
          }
        }
      }

      if (adminWarpOpenRef.current && (isShift || e.code === 'Escape')) {
        e.preventDefault();
        setAdminWarpOpen(false);
        soundEngine.sfx('menuMove');
        return;
      }

      if (transportOpenRef.current && (isShift || e.code === 'Escape' || e.code === 'KeyT')) {
        e.preventDefault();
        setTransportOpen(false);
        soundEngine.sfx('menuMove');
        return;
      }

      if (jukeboxOpenRef.current && (isShift || e.code === 'Escape')) {
        e.preventDefault();
        setJukeboxOpen(false);
        soundEngine.sfx('menuMove');
        return;
      }

      if (shopOpenRef.current && (isShift || e.code === 'Escape')) {
        e.preventDefault();
        setShopOpen(false);
        soundEngine.sfx('menuMove');
        return;
      }

      if (bossIntroRef.current && (['Enter', 'Space', 'KeyZ'].includes(e.code) || isShift)) {
        e.preventDefault();
        if (isShift) {
          const cur = bossIntroRef.current;
          const line = cur.lines[cur.idx];
          if (line && cur.typedLen < line.text.length) {
            setBossIntro((prev) => (prev ? { ...prev, typedLen: line.text.length } : null));
          }
        } else {
          advanceBossIntro();
        }
        return;
      }

      if (modalDialogRef.current && (['Enter', 'Space', 'KeyZ'].includes(e.code) || isShift)) {
        e.preventDefault();
        setModalDialog(null);
        soundEngine.sfx('menuSelect');
        return;
      }

      if (mode === 'cutscene' && (['Enter', 'Space', 'KeyZ'].includes(e.code) || isShift)) {
        e.preventDefault();
        if (isShift) {
          setTypedLen(9999);
        } else {
          advanceCutscene();
        }
        return;
      }

      if (mode === 'explore' && menuOpenRef.current && (isShift || e.code === 'Escape' || e.code === 'KeyI' || e.code === 'Tab')) {
        e.preventDefault();
        setMenuOpen(false);
        soundEngine.sfx('menuMove');
        return;
      }

      if ((e.code === 'KeyI' || e.code === 'Tab' || e.code === 'Escape') && mode === 'explore') {
        e.preventDefault();
        if (viewModeRef.current === 'topdown') {
          setMenuOpen((prev) => !prev);
          soundEngine.sfx('menuMove');
        }
        return;
      }

      if (mode === 'battle' && battleRef.current) {
        const b = battleRef.current;
        // Hero-Excluded Battle Secret: Typing "ERROR" on the keyboard 404 times triggers the ERROR 404 Secret Ending!
        if (b.heroExcludedBySystem && !['victory', 'defeat', 'flee'].includes(b.phase)) {
          const ch = (e.key || '').toUpperCase();
          if (ch.length === 1 && ch >= 'A' && ch <= 'Z') {
            const nextBuf = `${errorTypingBufRef.current}${ch}`;
            if ('ERROR'.startsWith(nextBuf)) {
              errorTypingBufRef.current = nextBuf;
              if (nextBuf === 'ERROR') {
                errorTypingBufRef.current = '';
                setErrorTypingPreview('ERROR ✓');
                triggerError404Write(1);
              } else {
                setErrorTypingPreview(nextBuf);
              }
            } else if (ch === 'E') {
              errorTypingBufRef.current = 'E';
              setErrorTypingPreview('E');
            } else {
              errorTypingBufRef.current = '';
              setErrorTypingPreview('');
            }
          }
        }
        if (['victory', 'defeat', 'flee', 'scriptedDefeat', 'pacifistMiracle'].includes(b.phase)) {
          if (['Enter', 'Space', 'KeyZ'].includes(e.code)) {
            e.preventDefault();
            handleFinishBattle();
            return;
          }
        }

        if (b.phase === 'menu') {
          const isLeft = e.code === 'ArrowLeft' || e.code === 'KeyA';
          const isRight = e.code === 'ArrowRight' || e.code === 'KeyD';
          const isUp = e.code === 'ArrowUp' || e.code === 'KeyW';
          const isDown = e.code === 'ArrowDown' || e.code === 'KeyS';
          const isConfirm = e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyZ';
          const isCancel = isShift || e.code === 'Escape' || e.code === 'Backspace' || e.code === 'KeyX';

          if (!b.subType) {
            if (isCancel && b.selectingIdx > 0) {
              undoPartyAction(b);
              syncBattleUi();
              return;
            }
            const activeCmdOrder = b.metaSystem?.cmdOrder || BATTLE_COMMANDS;
            if (isLeft) { setBattleMenuIdx((prev) => (prev + activeCmdOrder.length - 1) % activeCmdOrder.length); soundEngine.sfx('menuMove'); return; }
            if (isRight) { setBattleMenuIdx((prev) => (prev + 1) % activeCmdOrder.length); soundEngine.sfx('menuMove'); return; }
            if (isConfirm) { handleBattleCommand(activeCmdOrder[battleMenuIdxRef.current]); return; }
          } else {
            const pState = playerStateRef.current;
            const curActor = (b.partyOrder && b.partyOrder[b.selectingIdx]) || b.currentActorId || 'hero';
            const len =
              b.subType === 'skill' ? getUnlockedBattleSkills(pState, curActor).length :
              b.subType === 'act' ? b.enemy.acts.length :
              b.subType === 'item' ? Object.keys(pState.inventory).length :
              b.subType === 'relic' ? pState.relics.length : 2;
            if (isCancel) { b.subType = null; syncBattleUi(); soundEngine.sfx('menuMove'); return; }
            if (len > 0) {
              if (isLeft || isUp) { setBattleSubIdx((prev) => (prev - 1 + len) % len); soundEngine.sfx('menuMove'); return; }
              if (isRight || isDown) { setBattleSubIdx((prev) => (prev + 1) % len); soundEngine.sfx('menuMove'); return; }
              if (isConfirm) { executeSelectedSubOption(battleSubIdxRef.current); return; }
            }
          }
        }
      }

      if (mode === 'explore' && !menuOpenRef.current && !adminWarpOpenRef.current && !transportOpenRef.current) {
        if (e.code === 'KeyT' && viewModeRef.current === 'topdown') {
          e.preventDefault();
          setTransportOpen(true);
          soundEngine.sfx('menuSelect');
          return;
        }
        if (e.code === 'KeyV' && viewModeRef.current === 'topdown' && playerStateRef.current?.hasHoverboard) {
          e.preventDefault();
          toggleHoverboard();
          return;
        }
        if (e.code === 'KeyQ') { e.preventDefault(); switchActiveCharacter(); return; }
        if (e.code === 'Digit1') { switchActiveCharacter('hero'); return; }
        if (e.code === 'Digit2') { switchActiveCharacter('mage'); return; }
        if (e.code === 'Digit3') { switchActiveCharacter('archer'); return; }
        if (e.code === 'Digit4') { switchActiveCharacter('glitch'); return; }
      }

      const k = keysRef.current;
      const jp = justPressedRef.current;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { if (!k.left) jp.left = true; k.left = true; }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { if (!k.right) jp.right = true; k.right = true; }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { if (!k.up) { jp.up = true; jp.jump = true; } k.up = true; }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { if (!k.down) jp.down = true; k.down = true; }
      if (e.code === 'KeyF' || e.code === 'KeyE') { e.preventDefault(); jp.fieldSkill = true; }
      if (e.code === 'Enter') {
        e.preventDefault();
        if (!k.interact) {
          jp.interact = true;
          jp.jump = true;
        }
        k.interact = true;
        if (!k.confirm) jp.confirm = true;
        k.confirm = true;
      }
      if (e.code === 'Space' || e.code === 'KeyZ') {
        if (!k.jump) jp.jump = true;
        k.jump = true;
        if (!k.confirm) jp.confirm = true;
        k.confirm = true;
        if (e.code === 'KeyZ') { if (!k.interact) jp.interact = true; k.interact = true; }
      }
      if (e.code === 'CapsLock' || e.code === 'KeyR') k.sprint = true;
      if (e.code === 'KeyX' || e.code === 'KeyC') { if (!k.dash) jp.dash = true; k.dash = true; }
    };

    const onKeyUp = (e) => {
      const k = keysRef.current;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') k.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') k.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') k.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') k.down = false;
      if (e.code === 'Enter') { k.interact = false; k.confirm = false; }
      if (e.code === 'Space' || e.code === 'KeyZ') {
        k.jump = false;
        k.confirm = false;
        if (e.code === 'KeyZ') k.interact = false;
      }
      if (e.code === 'CapsLock' || e.code === 'KeyR') k.sprint = false;
      if (e.code === 'KeyX' || e.code === 'KeyC') k.dash = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [advanceBossIntro, advanceCutscene, executeSelectedSubOption, getUnlockedBattleSkills, handleBattleCommand, handleFinishBattle, switchActiveCharacter, syncBattleUi, toggleHoverboard, triggerError404Write]);

  // Mobile/Touch viewport auto-detection & first-touch WebAudio unlock (iOS/Android)
  useEffect(() => {
    const checkTouchOrNarrow = () => {
      const coarse = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      const narrow = typeof window !== 'undefined' && window.innerWidth <= 900;
      setIsTouchOrNarrow(Boolean(coarse || narrow));
    };
    checkTouchOrNarrow();
    window.addEventListener('resize', checkTouchOrNarrow);
    const unlockAudio = () => {
      soundEngine.ensureContext();
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true });
    return () => {
      window.removeEventListener('resize', checkTouchOrNarrow);
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  const handleSecretCodeSubmit = useCallback(
    (rawCode) => {
      const code = String(rawCode || '').trim().toUpperCase();
      setSecretCodeInput('');
      if (!code) return;
      const pState = playerStateRef.current;
      if (code === 'ITEM') {
        setMenuOpen(false);
        setTransportOpen(false);
        if (!pState.hasHoverboard) {
          pState.hasHoverboard = true;
          setRidingBoard(true);
          soundEngine.sfx('relic');
          saveGame(pState);
          syncHud();
          setModalDialog({
            speaker: '🛹 [이스터에그 아이템 발견!!] 마력 호버보드',
            portrait: 'hero',
            expr: 'happy',
            text: '비밀 코드 [item]을 입력해 숨겨진 이스터에그 아이템 [🛹 마력 호버보드]를 손에 넣었다!!\n이제 상단/터치패드의 [🛹 보드] 버튼이나 [V] 키로 타고 내리며 빠르게 날아다닐 수 있어!!',
          });
          showToast('🛹 [이스터에그 해금!!] 마력 호버보드 획득 & 탑승!!', 4000);
        } else {
          soundEngine.sfx('menuSelect');
          showToast('🛹 마력 호버보드는 이미 보유 중! [🛹 보드] 버튼으로 타고 내려보자!', 2400);
        }
        return;
      }
      if (code === 'GLITCH' || code === 'ERROR') {
        pState.party = Array.isArray(pState.party) ? pState.party : ['hero'];
        if (!pState.party.includes('glitch')) {
          setMenuOpen(false);
          pState.party.push('glitch');
          soundEngine.sfx('gravityFlip');
          roomSimRef.current.screenShake = 14;
          saveGame(pState);
          syncHud();
          setModalDialog({
            speaker: '⚠️ [CRITICAL_ERROR: 0x00FF] 비밀 동료 강제 합류!!',
            portrait: 'ally_glitch',
            expr: 'evil',
            text: '⚠️ WARNING: PARTY_LIMIT_EXCEEDED (4/3)!!\n정체불명의 오류 개체 [👾 ERR-00]이(가) 주인공 일행에 강제로 끼어들었다!!\n\n💥 효과:\n• 곳곳에 시스템 에러 & 글리치 현상 발생!\n• 난이도 극한 폭주 (적 HP·공격력·탄막 속도 대폭 상승!)\n• 하지만 아군 전체 공격력 +40% & ERR-00 본인은 2.15배 초화력!!',
          });
          showToast('⚠️ [ERR-00 합류!!] 난이도 극한 상승 + 초화력 각성!!', 4500);
        } else {
          soundEngine.sfx('menuSelect');
          showToast('⚠️ [ERR-00]은 이미 파티에 합류해 있어!', 2400);
        }
        return;
      }
      soundEngine.sfx('menuMove');
      showToast('❓ 일치하는 비밀 코드가 없어! 모험 속 숨겨진 단어를 입력해 보자!', 2600);
    },
    [showToast, syncHud]
  );

  const handleCanvasPointerDown = useCallback(() => {
    soundEngine.ensureContext();
    if (screenRef.current === 'battle' && battleRef.current) {
      const b = battleRef.current;
      if (b.phase === 'attackBar' && b.attackStyle !== 'rhythm') {
        triggerAttackInput(b, playerStateRef.current);
        syncBattleUi();
        syncHud();
      } else if (b.phase === 'message') {
        justPressedRef.current.confirm = true;
      } else if (['victory', 'defeat', 'flee', 'scriptedDefeat', 'pacifistMiracle'].includes(b.phase)) {
        handleFinishBattle();
      }
    }
  }, [handleFinishBattle, syncBattleUi, syncHud]);

  // Main 60fps Loop
  useEffect(() => {
    let rafId = null;
    let lastTs = performance.now();
    let hudTick = 0;
    let lastSyncedBattlePhase = null;

    const isBarrierOpen = (bar, pState) => {
      if (bar.requiredDefeated && !bar.requiredDefeated.every((id) => pState.defeatedAmbushes.includes(id))) return false;
      if (bar.requiredPuzzle && !(pState.solvedPuzzles || []).includes(bar.requiredPuzzle)) return false;
      if (bar.requiredTarget && !(pState.activatedTargets || []).includes(bar.requiredTarget)) return false;
      return true;
    };

    const stepExplore = (dt) => {
      const pState = playerStateRef.current;
      const room = TOPDOWN_ROOMS[pState.roomId];
      const sim = roomSimRef.current;
      if (!room) return;

      pState.playTimeSec += dt;
      sim.time += dt;
      if (sim.saveCd > 0) sim.saveCd = Math.max(0, sim.saveCd - dt);
      if (sim.barrierMsgCd > 0) sim.barrierMsgCd = Math.max(0, sim.barrierMsgCd - dt);
      if (sim.cheerTimer > 0) sim.cheerTimer = Math.max(0, sim.cheerTimer - dt);
      if (sim.ambushSafeTimer > 0) sim.ambushSafeTimer = Math.max(0, sim.ambushSafeTimer - dt);

      // 1. Handle Smooth In-Place 3D Perspective Flip (Top-Down <-> Side-View!)
      if (sim.flipSeq) {
        sim.flipSeq.timer += dt;
        const half = sim.flipSeq.duration / 2;
        if (sim.flipSeq.timer >= half && !sim.flipSeq.swapped) {
          sim.flipSeq.swapped = true;
          const nextMode = sim.flipSeq.targetMode;
          viewModeRef.current = nextMode;
          setViewMode(nextMode);
          if (nextMode === 'sideview') {
            sim.sideY = 472;
            sim.safeX = sim.px;
            sim.safeSideY = 472;
            sim.vx = 0;
            sim.vy = 0;
            sim.grounded = true;
            showToast('🔄 화면이 옆면(점프 가능!)으로 전환되었다! 건너편 프리즘에서 [Enter]로 복귀!');
          } else {
            sim.py = sim.flipSeq.targetTopY ?? 380;
            if (room.id === 'ch1_home' && sim.px > 1680 && pState.tutorialStep < 3) {
              pState.tutorialStep = 3;
              syncHud();
            }
            showToast('🔄 위에서 보는 탑다운 시점으로 복귀!');
          }
        }
        if (sim.flipSeq.timer >= sim.flipSeq.duration) {
          sim.flipSeq = null;
        }
        return;
      }

      // 2. Room Fade Transition
      if (sim.pendingRoomAction) {
        sim.fadeAlpha = Math.min(1, sim.fadeAlpha + dt * 4.5);
        if (sim.fadeAlpha >= 1) {
          const act = sim.pendingRoomAction;
          sim.pendingRoomAction = null;
          if (act.type === 'cutscene') {
            startCutscene(act.cutsceneKey, () => {
              setScreen('explore');
              loadRoom(act.targetRoom, act.targetSpawn);
              saveGame(playerStateRef.current);
            });
          } else {
            loadRoom(act.targetRoom, act.targetSpawn);
          }
        }
        return;
      } else if (sim.fadeAlpha > 0) {
        sim.fadeAlpha = Math.max(0, sim.fadeAlpha - dt * 3.5);
      }

      // 0. Starlight Express Fast-Travel Train Ride Transition!
      if (sim.trainRideSeq) {
        const tr = sim.trainRideSeq;
        tr.timer += dt;
        if (!tr.loaded && tr.timer >= tr.duration * 0.52) {
          tr.loaded = true;
          loadRoom(tr.targetRoom);
          saveGame(playerStateRef.current);
          syncHud();
        }
        if (tr.timer >= tr.duration) {
          const destName = tr.targetName;
          sim.trainRideSeq = null;
          showToast(`🚂 [${destName}]에 도착했습니다! 즐거운 모험 되세요!`, 3000);
        }
        return;
      }

      // 3. Sudden Unannounced Ambush Sequence
      if (sim.ambushSeq) {
        sim.ambushSeq.timer += dt;
        if (sim.ambushSeq.timer >= sim.ambushSeq.duration) {
          const amb = sim.ambushSeq.ambush;
          sim.ambushSeq = null;
          let targetEnemyId = amb.enemyId;
          if (amb.isRouteDynamicFinal) {
            const r = getPlayerRoute(pState);
            targetEnemyId =
              r === 'pacifist'
                ? 'mana_boss_pacifist'
                : r === 'genocide'
                ? 'mom_boss_genocide'
                : 'villain_ch8_normal';
          }
          const launchFinalBattle = () => {
            clearHeldInputs();
            const b = createBattleState(targetEnemyId, pState, amb.id);
            battleRef.current = b;
            setBattleMenuIdx(0);
            setBattleSubIdx(0);
            setScreen('battle');
            soundEngine.playBgm(b.enemy.bgm || 'battle_normal');
            syncBattleUi();
            syncHud();
          };
          // Normal Route Ch.8 Final Boss: Play dramatic Villain-Absorbs-All-Mana cutscene first!
          if (targetEnemyId === 'villain_ch8_normal') {
            startCutscene('ch8_normal_absorb', launchFinalBattle);
          } else {
            launchFinalBattle();
          }
        }
        return;
      }

      if (viewModeRef.current === 'sideview') {
        stepSideViewInPlace(room, sim, pState, dt);
      } else {
        stepTopDownInPlace(room, sim, pState, dt);
      }
    };

    // ----- TOP-DOWN MODE INSIDE SAME ROOM -----
    const stepTopDownInPlace = (room, sim, pState, dt) => {
      const k = keysRef.current;
      const jp = justPressedRef.current;
      if (sim.hurtCooldown > 0) sim.hurtCooldown = Math.max(0, sim.hurtCooldown - dt);
      if (sim.blinkCd > 0) sim.blinkCd = Math.max(0, sim.blinkCd - dt);
      if (sim.arrowCd > 0) sim.arrowCd = Math.max(0, sim.arrowCd - dt);
      sim.tdSquashX += (1 - sim.tdSquashX) * Math.min(1, dt * 14);
      sim.tdSquashY += (1 - sim.tdSquashY) * Math.min(1, dt * 14);
      sim.afterimages = (sim.afterimages || [])
        .map((a) => ({ ...a, life: a.life - dt }))
        .filter((a) => a.life > 0);
      if (sim.swingFx) {
        sim.swingFx.life -= dt;
        if (sim.swingFx.life <= 0) sim.swingFx = null;
      }
      sim.blinkFx = (sim.blinkFx || [])
        .map((fx) => ({ ...fx, life: fx.life - dt }))
        .filter((fx) => fx.life > 0);
      sim.chestPopFx = (sim.chestPopFx || [])
        .map((pop) => ({ ...pop, life: pop.life - dt }))
        .filter((pop) => pop.life > 0);

      const activeChar = pState.activeChar || 'hero';
      // Mirror World Rule: inside Mirror World (ch7_mirror / kai_mirror_grove), EVERYTHING EXCEPT Kai is reversed — ONLY Kai moves normally because Kai was born in the Mirror World!
      const inMirrorWorld = room.id === 'ch7_mirror' || room.id === 'kai_mirror_grove';
      const ctrlSign = inMirrorWorld ? (activeChar === 'archer' ? 1 : -1) : activeChar === 'archer' ? -1 : 1;
      const mx = ((k.right ? 1 : 0) - (k.left ? 1 : 0)) * ctrlSign;
      const my = ((k.down ? 1 : 0) - (k.up ? 1 : 0)) * ctrlSign;
      const hasSprint = pState.relics.includes('sprint');

      // Hoverboard Mana (TP) Drain while riding, and gentle passive Mana regen on foot!
      const prevTpInt = Math.floor(pState.tp || 0);
      if (pState.hasHoverboard && ridingBoardRef.current) {
        const drainRate = mx !== 0 || my !== 0 ? 6.5 : 1.5;
        pState.tp = Math.max(0, (pState.tp || 0) - drainRate * dt);
        if (pState.tp <= 0) {
          pState.tp = 0;
          ridingBoardRef.current = false;
          setRidingBoard(false);
          soundEngine.sfx('menuMove');
          showToast('⚡ 마력(TP)이 모두 소진되어 [마력 호버보드]가 꺼졌다!! (잠시 걸으면 마력 회복)', 2600);
          syncHud();
        }
      } else if ((pState.tp || 0) < 100) {
        pState.tp = Math.min(100, (pState.tp || 0) + 4.8 * dt);
      }
      if (Math.floor(pState.tp || 0) !== prevTpInt) {
        syncHud();
      }

      const boardMult = pState.hasHoverboard && ridingBoardRef.current ? 1.58 : 1;
      const glitchSpeedMult = activeChar === 'glitch' ? 1.35 : 1;
      // Always allow Sprint via CapsLock / R key! Hoverboard (V) multiplies speed by 1.58x while consuming Mana!
      const speed = (k.sprint ? (hasSprint ? 365 : 325) : hasSprint ? 255 : 220) * boardMult * glitchSpeedMult;
      if (pState.hasHoverboard && ridingBoardRef.current && (mx !== 0 || my !== 0) && Math.random() < 0.45) {
        sim.dustParticles.push({
          x: sim.px + sim.pw / 2 + (Math.random() - 0.5) * 14,
          y: sim.py + sim.ph + 2,
          vx: -mx * 45 + (Math.random() - 0.5) * 20,
          vy: -my * 45 + (Math.random() - 0.5) * 20,
          size: 5,
          life: 0.34,
          color: Math.random() > 0.5 ? '#38bdf8' : '#fde047',
        });
      }

      let spunThisFrame = false;
      if (mx !== 0 || my !== 0) {
        if (mx !== 0) {
          sim.facing = mx;
          sim.facingY = 0;
        } else {
          sim.facingY = my;
        }
        // ===== 이상한 짓 비밀 엔딩 ①: 제자리 빙글빙글 30바퀴 회전 감지 (5초간 안 돌면 초기화!!) =====
        const dirBit = my < 0 ? 1 : mx > 0 ? 2 : my > 0 ? 4 : mx < 0 ? 8 : 0;
        if (dirBit && dirBit !== sim.lastDirBit) {
          spunThisFrame = true;
          sim.spinDecayTimer = 5.0;
          sim.lastDirBit = dirBit;
          sim.spinDirMask = (sim.spinDirMask || 0) | dirBit;
          if (sim.spinDirMask === 15) {
            sim.spinDirMask = 0;
            sim.spinTurns = (sim.spinTurns || 0) + 1;
            const sp = sim.spinTurns;
            soundEngine.sfx(sp % 5 === 0 ? 'modeShift' : 'graze');
            if (sp >= 30) {
              triggerWeirdSecretEnding(
                'dizzy',
                'ending_dizzy',
                '🌀 30바퀴 연속 회전 달성!! [인간 팽이 토네이도] 이상한 비밀 엔딩 발동!!'
              );
              return;
            } else if (sp === 5) {
              showToast('💫 리키: "어... 왜 제자리에서 계속 빙글빙글 돌고 있지?! (5/30바퀴)"', 2600);
            } else if (sp === 10) {
              showToast('💫 류나: "잠깐, 어지러워!! 왜 갑자기 팽이처럼 도는 거야?! (10/30바퀴)"', 2600);
            } else if (sp === 15) {
              showToast('💫 카이: "야!! 나 더 어지럽다고!! 멈춰!! (15/30바퀴)"', 2800);
            } else if (sp === 20) {
              showToast('🌪️ 발밑에 거대한 돌돌이 회오리바람이 생기기 시작했다!! (20/30바퀴)', 2800);
            } else if (sp === 25) {
              showToast('🌪️ 괴한 (멀리서): "저 녀석 왜 싸우러 안 오고 혼자 토네이도를 만들고 있냐?!" (25/30바퀴)', 3000);
            }
          }
        }
      }
      // 5 seconds without turning/spinning resets Tornado spin count back to 0!
      if (!spunThisFrame && ((sim.spinTurns || 0) > 0 || (sim.spinDirMask || 0) > 0)) {
        sim.spinDecayTimer = Math.max(0, (sim.spinDecayTimer || 0) - dt);
        if (sim.spinDecayTimer <= 0) {
          const prevSpins = sim.spinTurns || 0;
          sim.spinTurns = 0;
          sim.spinDirMask = 0;
          sim.lastDirBit = 0;
          if (prevSpins >= 2) {
            showToast('🌀 5초 동안 돌지 않아 회전 수가 초기화되었다! (0/30바퀴)', 2200);
          }
        }
      }

      const activeBarriers = (room.barriers || []).filter((b) => !isBarrierOpen(b, pState));
      const activeBridges = (room.bridges || []).filter(
        (br) => !br.requiredTarget || (pState.activatedTargets || []).includes(br.requiredTarget)
      );
      const isOnLightBridge = (x, y) =>
        activeBridges.some((br) => rectsOverlap(x + 4, y + 4, sim.pw - 8, sim.ph - 8, br.x, br.y, br.w, br.h));

      // ===== ZONE-RESTRICTED FIELD SPECIAL ACTION KEY (F / E)! =====
      if (jp.fieldSkill) {
        const pcx = sim.px + sim.pw / 2;
        const pcy = sim.py + sim.ph / 2;
        const dirX = mx !== 0 || my !== 0 ? mx : sim.facingY !== 0 ? 0 : sim.facing;
        const dirY = mx !== 0 || my !== 0 ? my : sim.facingY;
        const dLen = Math.hypot(dirX, dirY) || 1;
        const ndx = dirX / dLen;
        const ndy = dirY / dLen;

        if (activeChar === 'mage') {
          // ✨ Ryuna: Short Blink Teleport — ONLY usable in Blink/Laser/Chasm/Conveyor zones!
          const inBlinkZone =
            (room.blinkZones || []).some((z) => rectsOverlap(sim.px - 24, sim.py - 24, sim.pw + 48, sim.ph + 48, z.x, z.y, z.w, z.h)) ||
            (room.lasers || []).some((lz) => {
              const lx = lz.moveAxis === 'x' ? lz.x + Math.sin(sim.time * (lz.moveSpeed || 1.6)) * (lz.moveRange || 140) : lz.x;
              return Math.abs(pcx - (lx + lz.w / 2)) < 175 && Math.abs(pcy - (lz.y + lz.h / 2)) < lz.h / 2 + 70;
            }) ||
            (room.chasms || []).some((c) => pcx >= c.x - 155 && pcx <= c.x + c.w + 155 && pcy >= c.y - 60 && pcy <= c.y + c.h + 60) ||
            (room.conveyors || []).some((cv) => rectsOverlap(sim.px - 50, sim.py - 40, sim.pw + 100, sim.ph + 80, cv.x, cv.y, cv.w, cv.h));

          if (!inBlinkZone) {
            soundEngine.sfx('menuMove');
            showToast('✨ 류나의 순간이동(F)은 레이저·틈새·움직이는 바닥·별빛 도약 구간에서만 쓸 수 있습니다!', 2200);
          } else if (sim.blinkCd <= 0) {
            const maxDist = 160;
            let bestX = sim.px;
            let bestY = sim.py;
            for (let dist = maxDist; dist >= 36; dist -= 12) {
              const tx = Math.max(52, Math.min(room.width - 52 - sim.pw, sim.px + ndx * dist));
              const ty = Math.max(52, Math.min(room.height - 52 - sim.ph, sim.py + ndy * dist));
              const hitWall = [...(room.walls || []), ...activeBarriers].some((ob) =>
                rectsOverlap(tx, ty, sim.pw, sim.ph, ob.x, ob.y, ob.w, ob.h)
              );
              const hitChasm =
                !isOnLightBridge(tx, ty) &&
                (room.chasms || []).some((ob) => rectsOverlap(tx, ty, sim.pw, sim.ph, ob.x, ob.y, ob.w, ob.h));
              if (!hitWall && !hitChasm) {
                bestX = tx;
                bestY = ty;
                break;
              }
            }
            sim.blinkFx.push({ x: pcx, y: pcy, life: 0.36, color: '#c084fc' });
            sim.px = bestX;
            sim.py = bestY;
            sim.tdSquashX = 0.72;
            sim.tdSquashY = 1.32;
            sim.blinkFx.push({ x: bestX + sim.pw / 2, y: bestY + sim.ph / 2, life: 0.36, color: '#38bdf8' });
            sim.blinkCd = 0.72;
            soundEngine.sfx('modeShift');
          }
        } else if (activeChar === 'archer') {
          // 🏹 Kai: Shoot Magic Arrow — consumes 8 Mana (TP) per shot!
          const nearTarget = (room.bowTargets || []).some((tgt) => Math.hypot(pcx - tgt.x, pcy - tgt.y) < 460);
          if (!nearTarget) {
            soundEngine.sfx('menuMove');
            showToast('🎯 카이의 활 사격(F)은 [🎯 활 과녁] 근처 사격 구간에서만 사용할 수 있습니다!', 2200);
          } else if ((pState.tp || 0) < 8) {
            soundEngine.sfx('menuMove');
            showToast(`⚡ 마력(TP)이 부족해 카이의 화살을 쏠 수 없다! (필요 마력 8% · 현재 ${Math.floor(pState.tp || 0)}%)`, 2200);
          } else if (sim.arrowCd <= 0) {
            pState.tp = Math.max(0, (pState.tp || 0) - 8);
            syncHud();
            sim.arrows.push({
              x: pcx + ndx * 16,
              y: pcy + ndy * 16,
              vx: ndx * 650,
              vy: ndy * 650,
              life: 1.45,
            });
            sim.blinkFx.push({ x: pcx + ndx * 12, y: pcy + ndy * 12, life: 0.25, color: '#34d399' });
            sim.arrowCd = 0.28;
            soundEngine.sfx('dash');
          }
        } else if (activeChar === 'glitch') {
          // 👾 Secret Companion ERR-00: Glitch Phase Warp — bypasses walls, chasms & lasers anywhere!
          if (sim.blinkCd <= 0) {
            const tx = Math.max(52, Math.min(room.width - 52 - sim.pw, sim.px + ndx * 185));
            const ty = Math.max(52, Math.min(room.height - 52 - sim.ph, sim.py + ndy * 185));
            sim.blinkFx.push({ x: pcx, y: pcy, life: 0.36, color: '#f43f5e' });
            sim.px = tx;
            sim.py = ty;
            sim.blinkFx.push({ x: tx + sim.pw / 2, y: ty + sim.ph / 2, life: 0.36, color: '#22d3ee' });
            sim.blinkCd = 0.52;
            sim.screenShake = 5;
            soundEngine.sfx('gravityFlip');
          }
        } else {
          // 🔨 Hero: ONLY usable in Strike Object or Grappling Hook zones!
          const nearObj = (room.strikeObjects || []).find((o) => Math.hypot(pcx - o.x, pcy - o.y) < 88);
          if (nearObj) {
            const lx = nearObj.launchDx !== undefined ? nearObj.launchDx : ndx;
            const ly = nearObj.launchDy !== undefined ? nearObj.launchDy : ndy;
            const llen = Math.hypot(lx, ly) || 1;
            sim.launchTimer = nearObj.duration || 0.56;
            sim.launchVx = (lx / llen) * (nearObj.speed || 640);
            sim.launchVy = (ly / llen) * (nearObj.speed || 640);
            sim.swingFx = { x: nearObj.x, y: nearObj.y, facing: sim.facing, life: 0.28 };
            sim.blinkFx.push({ x: nearObj.x, y: nearObj.y, life: 0.4, color: '#facc15' });
            soundEngine.sfx('attackCrit');
            showToast('🔨 오브제 강타 발사!! 멀리 날아간다!!', 1800);
          } else {
            let bestHook = null;
            let bestDist = 275;
            for (const hk of room.hookPoints || []) {
              const d = Math.hypot(hk.x - pcx, hk.y - pcy);
              if (d > 38 && d < bestDist) {
                bestDist = d;
                bestHook = hk;
              }
            }
            if (bestHook) {
              sim.grapple = { ax: bestHook.x, ay: bestHook.y, timer: 0, duration: 0.34, isSideView: false };
              soundEngine.sfx('jump');
              showToast('🪝 그래플링 훅 스윙!!', 1400);
            } else {
              soundEngine.sfx('menuMove');
              showToast('🪝 리키의 특수 능력(F)은 갈고리 앵커나 🔨 탄성 오브제 구간에서만 사용할 수 있습니다!', 2200);
            }
          }
        }
      }

      // Update Flying Bow Arrows & Check Bow Target Hits (🎯)!
      if (sim.arrows && sim.arrows.length) {
        const nextArrows = [];
        for (const ar of sim.arrows) {
          ar.x += ar.vx * dt;
          ar.y += ar.vy * dt;
          ar.life -= dt;
          if (ar.life <= 0 || ar.x < 40 || ar.x > room.width - 40 || ar.y < 40 || ar.y > room.height - 40) continue;
          const hitWall = (room.walls || []).some((w) => rectsOverlap(ar.x - 4, ar.y - 4, 8, 8, w.x, w.y, w.w, w.h));
          if (hitWall) {
            sim.blinkFx.push({ x: ar.x, y: ar.y, life: 0.22, color: '#94a3b8' });
            continue;
          }
          let hitTarget = false;
          for (const tgt of room.bowTargets || []) {
            if (Math.hypot(ar.x - tgt.x, ar.y - tgt.y) < 30) {
              hitTarget = true;
              pState.activatedTargets = pState.activatedTargets || [];
              if (!pState.activatedTargets.includes(tgt.id)) {
                pState.activatedTargets.push(tgt.id);
                sim.blinkFx.push({ x: tgt.x, y: tgt.y, life: 0.55, color: '#4ade80' });
                soundEngine.sfx('relic');
                saveGame(pState);
                syncHud();
                showToast(`🎯 ${tgt.msg || '과녁 명중!! 빛의 다리가 열렸다!!'}`, 3200);
              } else {
                soundEngine.sfx('menuSelect');
              }
              break;
            }
          }
          if (!hitTarget) nextArrows.push(ar);
        }
        sim.arrows = nextArrows;
      }

      // Handle Active Grappling Hook Swing or Strike-Object Launch Flight (with smooth afterimages!)
      let vx = 0;
      let vy = 0;
      let airborneSpecial = false;
      if (sim.grapple && !sim.grapple.isSideView) {
        airborneSpecial = true;
        sim.grapple.timer += dt;
        const dx = sim.grapple.ax - (sim.px + sim.pw / 2);
        const dy = sim.grapple.ay - (sim.py + sim.ph / 2);
        const dist = Math.hypot(dx, dy);
        if (dist < 22 || sim.grapple.timer >= sim.grapple.duration) {
          sim.grapple = null;
          sim.tdSquashX = 1.22;
          sim.tdSquashY = 0.8;
        } else {
          vx = (dx / dist) * 680;
          vy = (dy / dist) * 680;
          sim.afterimages.push({ x: sim.px, y: sim.py, facing: sim.facing, life: 0.2, charId: activeChar });
        }
      } else if (sim.launchTimer > 0) {
        airborneSpecial = true;
        sim.launchTimer = Math.max(0, sim.launchTimer - dt);
        vx = sim.launchVx;
        vy = sim.launchVy;
        sim.afterimages.push({ x: sim.px, y: sim.py, facing: sim.facing, life: 0.22, charId: activeChar });
        sim.dustParticles.push({
          x: sim.px + sim.pw / 2, y: sim.py + sim.ph / 2,
          vx: -vx * 0.15, vy: -vy * 0.15, size: 5, life: 0.25,
        });
      } else {
        const len = Math.hypot(mx, my) || 1;
        const targetVx = mx !== 0 ? (mx / len) * speed : 0;
        const targetVy = my !== 0 ? (my / len) * speed : 0;
        // Silky-smooth acceleration & deceleration (zero stiffness, crisp cornering!)
        const accel = mx !== 0 || my !== 0 ? 18 : 22;
        const blend = 1 - Math.exp(-accel * dt);
        sim.tdVx += (targetVx - sim.tdVx) * blend;
        sim.tdVy += (targetVy - sim.tdVy) * blend;
        if (Math.abs(sim.tdVx) < 3 && targetVx === 0) sim.tdVx = 0;
        if (Math.abs(sim.tdVy) < 3 && targetVy === 0) sim.tdVy = 0;
        vx = sim.tdVx;
        vy = sim.tdVy;

        // Top-Down Moving Conveyor Floors!
        for (const cv of room.conveyors || []) {
          if (rectsOverlap(sim.px + 4, sim.py + 4, sim.pw - 8, sim.ph - 8, cv.x, cv.y, cv.w, cv.h)) {
            vx += (cv.dx || 0) * (cv.speed || 125);
            vy += (cv.dy || 0) * (cv.speed || 125);
          }
        }
      }

      const prevPx = sim.px;
      const prevPy = sim.py;

      if (vx !== 0 || vy !== 0) {
        sim.animTimer += dt * (k.sprint ? 1.55 : 1.15);
        if (Math.random() < dt * (k.sprint ? 14 : 7)) {
          sim.dustParticles.push({
            x: sim.px + sim.pw / 2, y: sim.py + sim.ph,
            vx: (Math.random() - 0.5) * 35, vy: -12 - Math.random() * 20, size: k.sprint ? 5 : 4, life: 0.25,
          });
        }
        if (room.isTutorialRoom && pState.tutorialStep === 0 && Math.hypot(sim.px - 140, sim.py - 260) > 60) {
          pState.tutorialStep = 1;
          soundEngine.sfx('menuSelect');
          syncHud();
        }
      }

      const activeChasms = airborneSpecial ? [] : (room.chasms || []);
      const obstacles = [...(room.walls || []), ...activeChasms, ...activeBarriers];

      sim.px += vx * dt;
      for (const ob of obstacles) {
        if (activeChasms.includes(ob) && isOnLightBridge(sim.px, sim.py)) continue;
        if (rectsOverlap(sim.px, sim.py, sim.pw, sim.ph, ob.x, ob.y, ob.w, ob.h)) {
          if (vx > 0) sim.px = ob.x - sim.pw;
          else if (vx < 0) sim.px = ob.x + ob.w;
          if (ob.hint && sim.barrierMsgCd <= 0) {
            sim.barrierMsgCd = 2.4;
            soundEngine.sfx('playerHurt');
            showToast(ob.hint, 3200);
          }
        }
      }

      sim.py += vy * dt;
      for (const ob of obstacles) {
        if (activeChasms.includes(ob) && isOnLightBridge(sim.px, sim.py)) continue;
        if (rectsOverlap(sim.px, sim.py, sim.pw, sim.ph, ob.x, ob.y, ob.w, ob.h)) {
          if (vy > 0) sim.py = ob.y - sim.ph;
          else if (vy < 0) sim.py = ob.y + ob.h;
          if (ob.hint && sim.barrierMsgCd <= 0) {
            sim.barrierMsgCd = 2.4;
            soundEngine.sfx('playerHurt');
            showToast(ob.hint, 3200);
          }
        }
      }

      // Record Deltarune caterpillar follower trail when moved!
      const leaderMoved = Math.hypot(sim.px - prevPx, sim.py - prevPy) > 1.2;
      if (leaderMoved) {
        sim.trail = sim.trail || [];
        sim.trail.unshift({ x: sim.px, y: sim.py, facing: sim.facing });
        if (sim.trail.length > 48) sim.trail.length = 48;
      }

      // Smoothly line up party members WITHOUT ever overlapping — even when standing completely still!
      sim.followerPos = sim.followerPos || {};
      const flwList = (pState.party || ['hero']).filter((id) => id !== activeChar);
      const lineDir = sim.facing >= 0 ? -1 : 1; // Line up cleanly behind the leader!
      let prevSlotX = sim.px;
      let prevSlotY = sim.py;
      flwList.forEach((fId, idx) => {
        const lineX = Math.max(54, Math.min(room.width - 54 - sim.pw, sim.px + lineDir * (idx + 1) * 46));
        const lineY = Math.max(60, Math.min(room.height - 60 - sim.ph, sim.py + (idx % 2 === 0 ? 3 : -3)));
        const trailCandidate = (sim.trail || [])[Math.min((sim.trail?.length || 1) - 1, (idx + 1) * 14)];
        const trailFarEnough =
          trailCandidate &&
          Math.hypot(trailCandidate.x - prevSlotX, trailCandidate.y - prevSlotY) >= 38 &&
          Math.hypot(trailCandidate.x - sim.px, trailCandidate.y - sim.py) >= (idx + 1) * 34;

        const target = leaderMoved && trailFarEnough
          ? trailCandidate
          : { x: lineX, y: lineY, facing: sim.facing };

        const cur = sim.followerPos[fId] || { x: lineX, y: lineY, facing: sim.facing, speed: 0 };
        const dx = target.x - cur.x;
        const dy = target.y - cur.y;
        const fBlend = 1 - Math.exp(-10 * dt);
        cur.x += dx * fBlend;
        cur.y += dy * fBlend;
        cur.speed = Math.hypot(dx, dy);
        if (Math.abs(dx) > 1.2) cur.facing = dx >= 0 ? 1 : -1;
        else if (!leaderMoved) cur.facing = sim.facing;
        sim.followerPos[fId] = cur;
        prevSlotX = target.x;
        prevSlotY = target.y;
      });

      // Autonomous Solo Personality Actions (주인공들의 단독행동 모션!)
      sim.soloBehaviors = sim.soloBehaviors || {};
      const soloScripts = {
        hero: ['으쌰! 🔨', '돌돌이 체크! ✨', '엄마 조금만! 💪'],
        mage: ['반짝반짝... ✨', '마력 정리 중~ 🌙', '흥흥~ 🎵'],
        archer: ['거울 반짝... 🪞', '활시위 점검! 🏹', '멋지군! 💎'],
      };
      (pState.party || ['hero']).forEach((mId, mIdx) => {
        const sb = sim.soloBehaviors[mId] || {
          cd: 2.2 + mIdx * 1.4,
          timer: 0,
          text: '',
          offsetX: 0,
          offsetY: 0,
        };
        if (sb.timer > 0) {
          sb.timer = Math.max(0, sb.timer - dt);
        } else {
          sb.cd -= dt;
          if (sb.cd <= 0) {
            const pool = soloScripts[mId] || soloScripts.hero;
            sb.text = pool[Math.floor(Math.random() * pool.length)];
            sb.timer = 1.75;
            sb.cd = 4.2 + Math.random() * 3.2;
            sb.offsetX = (Math.random() - 0.5) * 14;
            sb.offsetY = (Math.random() - 0.5) * 8;
          }
        }
        sim.soloBehaviors[mId] = sb;
      });

      // Top-Down Blue (hurts if moving!) & Orange (hurts if NOT moving!) Lasers!
      const actualMoved = Math.hypot(sim.px - prevPx, sim.py - prevPy) > 0.45;
      for (const lz of room.lasers || []) {
        const lx = lz.moveAxis === 'x' ? lz.x + Math.sin(sim.time * (lz.moveSpeed || 1.6)) * (lz.moveRange || 140) : lz.x;
        const ly = lz.moveAxis === 'y' ? lz.y + Math.sin(sim.time * (lz.moveSpeed || 1.6)) * (lz.moveRange || 120) : lz.y;
        if (rectsOverlap(sim.px + 4, sim.py + 4, sim.pw - 8, sim.ph - 8, lx, ly, lz.w, lz.h)) {
          const hitBlue = lz.kind === 'blue' && actualMoved;
          const hitOrange = lz.kind === 'orange' && !actualMoved;
          if ((hitBlue || hitOrange) && sim.hurtCooldown <= 0) {
            pState.hp = Math.max(5, pState.hp - 7);
            sim.hurtCooldown = 0.85;
            soundEngine.sfx('playerHurt');
            showToast(
              hitBlue
                ? '🟦 파란 레이저 피격! 움직이면 맞는다 — 딱 멈춰 서서 통과하자!'
                : '🟧 주황 레이저 피격! 멈추면 맞는다 — 계속 움직이며 통과하자!',
              2800
            );
            syncHud();
          }
        }
      }

      sim.dustParticles = sim.dustParticles
        .map((p) => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, life: p.life - dt }))
        .filter((p) => p.life > 0);

      const pcx = sim.px + sim.pw / 2;
      const pcy = sim.py + sim.ph / 2;
      sim.nearbyPrompt = null;

      // 1. In-Place Perspective Flip Prisms ([Enter] -> flips SAME ROOM into Side-View!)
      if (room.sideView) {
        for (const pr of room.flipPrisms || []) {
          if (Math.hypot(pcx - pr.x, pcy - pr.y) < 62) {
            sim.nearbyPrompt = { x: pr.x, y: pr.y - 38, label: '[Enter] 🔄 옆면(점프맵)으로 시점 전환!' };
            if (jp.interact) {
              triggerPerspectiveFlip('sideview');
              return;
            }
          }
        }
      }

      // 2. Treasure Chests ([Enter] — pops out the actual HD item picture & opens illustrated reward card!)
      for (const ch of room.chests || []) {
        if (pState.openedChests.includes(ch.id)) continue;
        if (Math.hypot(pcx - (ch.x + 18), pcy - (ch.y + 14)) < 60) {
          sim.nearbyPrompt = {
            x: ch.x + 18,
            y: ch.y - 14,
            label: ch.isDroppedChest ? '[Enter] 🎁 떨어진 보물상자 열기' : '[Enter] 보물상자 열기',
          };
          if (jp.interact) {
            pState.openedChests.push(ch.id);
            let artId = 'gold';
            let itemTitle = '보물';
            let itemDesc = ch.msg || '';
            if (ch.reward?.type === 'item') {
              artId = ch.reward.itemId;
              const it = CONSUMABLES[artId];
              itemTitle = `${it?.name || artId} ×${ch.reward.count || 1}`;
              itemDesc = it?.desc || ch.msg;
              pState.inventory[artId] = (pState.inventory[artId] || 0) + (ch.reward.count || 1);
            } else if (ch.reward?.type === 'weapon') {
              artId = ch.reward.weaponId;
              const wp = WEAPONS[artId];
              itemTitle = `${wp?.name || artId} (ATK ${wp?.atk || '?'})`;
              itemDesc = wp?.desc || ch.msg;
              if (!pState.weapons.includes(artId)) pState.weapons.push(artId);
              pState.weaponId = artId;
            } else if (ch.reward?.type === 'armor') {
              artId = ch.reward.armorId;
              const ar = ARMORS[artId];
              itemTitle = `${ar?.name || artId} (DEF ${ar?.def || '?'})`;
              itemDesc = ar?.desc || ch.msg;
              pState.armors = Array.isArray(pState.armors) ? pState.armors : ['hoodie'];
              if (!pState.armors.includes(artId)) pState.armors.push(artId);
              pState.armorId = artId;
            }
            if (ch.gold) pState.gold = (pState.gold || 0) + ch.gold;
            if (ch.id === 'td_ch1_bandage' && pState.tutorialStep < 2) pState.tutorialStep = 2;
            sim.chestPopFx = sim.chestPopFx || [];
            sim.chestPopFx.push({ x: ch.x + 18, y: ch.y, itemId: artId, life: 2.2, maxLife: 2.2 });
            sim.cheerTimer = 0.85;
            soundEngine.sfx('chest');
            saveGame(pState);
            setHasSave(true);
            setModalDialog({
              speaker: `🎁 상자에서 아이템 획득!! — ${itemTitle}`,
              itemArtId: artId,
              itemArtColor: '#fde047',
              expr: 'happy',
              text: `${ch.msg}\n\n${itemDesc}`,
            });
            showToast(`🎁 ${ch.msg}`);
            syncHud();
            return;
          }
        }
      }

      // 3. Relics ([Enter])
      for (const r of room.relics || []) {
        if (pState.relics.includes(r.relicId)) continue;
        if (Math.hypot(pcx - r.x, pcy - r.y) < 58) {
          sim.nearbyPrompt = { x: r.x, y: r.y - 28, label: '[Enter] ✨ 소중한 물건 조사' };
          if (jp.interact) {
            const relic = RELIC_BY_ID[r.relicId];
            if (!relic) continue;
            pState.relics.push(r.relicId);
            soundEngine.sfx('relic');
            saveGame(pState);
            setHasSave(true);
            syncHud();
            setModalDialog({
              speaker: `✨ 유물 획득! — ${relic.owner}의 [${relic.itemName}]`,
              portrait: 'relic',
              itemArtId: relic.id,
              itemArtColor: relic.color || '#fde047',
              expr: 'happy',
              text: `새로운 능력 [${relic.abilityName}] 해금!!\n\n${relic.shortDesc}\n\n"${relic.story}"`,
            });
            return;
          }
        }
      }

      // 4. Save Stars ([Enter])
      for (const sv of room.savePoints || []) {
        if (Math.hypot(pcx - sv.x, pcy - sv.y) < 56) {
          sim.nearbyPrompt = { x: sv.x, y: sv.y - 26, label: '[Enter] ⭐ 세이브 & HP 회복' };
          if (jp.interact && sim.saveCd <= 0) {
            sim.saveCd = 1.2;
            pState.hp = pState.maxHp;
            pState.lastSaveRoom = room.id;
            pState.lastSaveX = sv.x;
            pState.lastSaveY = sv.y + 34;
            saveGame(pState);
            setHasSave(true);
            soundEngine.sfx('save');
            showToast('⭐ 체력이 완전히 회복되었고, 게임이 저장되었습니다!');
            syncHud();
            return;
          }
        }
      }

      // 4.2 Interactive Top-Down Puzzles (Sequence / All-Switch / Toggle-Crystal / Push-Box)!
      const markPuzzleSolved = (pz) => {
        pz.solved = true;
        pState.solvedPuzzles = pState.solvedPuzzles || [];
        if (!pState.solvedPuzzles.includes(pz.id)) pState.solvedPuzzles.push(pz.id);
        sim.cheerTimer = 0.85;
        soundEngine.sfx('relic');
        saveGame(pState);
        showToast(`🧩 퍼즐 해결!! [${pz.title}] — 잠겨 있던 마력 문이 열렸다!!`, 3600);
        syncHud();
      };

      for (const pz of sim.puzzles || []) {
        // Tick active countdown timer on timed allSwitch puzzles!
        if (!pz.solved && pz.type === 'allSwitch' && pz.timeLimit > 0 && pz.timer > 0) {
          pz.timer = Math.max(0, pz.timer - dt);
          if (pz.timer <= 0) {
            pz.states = pz.states.map(() => false);
            soundEngine.sfx('playerHurt');
            showToast('⏱ 제한시간 초과!! 전원이 모두 꺼졌다 — 최적 경로로 다시 도전하자!', 3000);
          }
        }

        // Hint Signpost ([Enter])
        if (pz.sign && Math.hypot(pcx - pz.sign.x, pcy - pz.sign.y) < 58) {
          sim.nearbyPrompt = { x: pz.sign.x, y: pz.sign.y - 28, label: `[Enter] 📜 퍼즐 수수께끼·규칙 읽기` };
          if (jp.interact) {
            soundEngine.sfx('menuSelect');
            setModalDialog({
              speaker: `📜 퍼즐 — ${pz.title}`,
              portrait: 'relic',
              expr: 'happy',
              text: pz.solved ? `이미 해결한 퍼즐이다!\n\n(${pz.hint})` : pz.hint,
            });
            return;
          }
        }

        if (pz.solved) continue;

        // Shared Reset Pad for pushbox & toggleAll!
        if (pz.resetPad && Math.hypot(pcx - pz.resetPad.x, pcy - pz.resetPad.y) < 48) {
          sim.nearbyPrompt = {
            x: pz.resetPad.x,
            y: pz.resetPad.y - 26,
            label: pz.type === 'pushbox' ? '[Enter] 🔄 상자 위치 초기화' : '[Enter] 🔄 크리스탈 초기화',
          };
          if (jp.interact) {
            if (pz.type === 'pushbox') {
              pz.curBoxes = pz.boxes.map((b) => ({ x: b.x, y: b.y }));
              showToast('🔄 모든 마력 상자를 처음 위치로 되돌렸다!');
            } else {
              pz.states = (pz.switches || []).map((_, idx) => Boolean(pz.initialStates?.[idx]));
              pz.step = 0;
              showToast('🔄 크리스탈을 처음 상태로 초기화했다!');
            }
            soundEngine.sfx('menuMove');
            return;
          }
        }

        if (pz.type === 'pushbox') {
          // Multi-Crate Sokoban! Push nearest crate with [Enter]
          for (let bi = 0; bi < (pz.curBoxes || []).length; bi++) {
            const box = pz.curBoxes[bi];
            const bDist = Math.hypot(pcx - box.x, pcy - box.y);
            if (bDist < 54) {
              sim.nearbyPrompt = { x: box.x, y: box.y - 30, label: '[Enter] 📦 마력 상자 밀기' };
              if (jp.interact) {
                const dx = box.x - pcx;
                const dy = box.y - pcy;
                const step = 48;
                let nx = box.x;
                let ny = box.y;
                if (Math.abs(dx) >= Math.abs(dy)) nx += dx >= 0 ? step : -step;
                else ny += dy >= 0 ? step : -step;
                const hitsOtherBox = pz.curBoxes.some(
                  (ob, oi) => oi !== bi && rectsOverlap(nx - 18, ny - 18, 36, 36, ob.x - 18, ob.y - 18, 36, 36)
                );
                const blocked =
                  hitsOtherBox ||
                  nx < 72 || nx > room.width - 72 || ny < 72 || ny > room.height - 72 ||
                  (room.walls || []).some((w) => rectsOverlap(nx - 18, ny - 18, 36, 36, w.x, w.y, w.w, w.h)) ||
                  (room.chasms || []).some((c) => rectsOverlap(nx - 18, ny - 18, 36, 36, c.x, c.y, c.w, c.h));
                if (!blocked) {
                  box.x = nx;
                  box.y = ny;
                  // Gentle magnetic snap onto any unoccupied target pad within 32px
                  for (const pad of pz.pads || []) {
                    const occupied = pz.curBoxes.some((ob, oi) => oi !== bi && Math.hypot(ob.x - pad.x, ob.y - pad.y) < 20);
                    if (!occupied && Math.hypot(box.x - pad.x, box.y - pad.y) < 32) {
                      box.x = pad.x;
                      box.y = pad.y;
                    }
                  }
                  soundEngine.sfx('jump');
                  const allOnPads = (pz.pads || []).every((pad) =>
                    pz.curBoxes.some((b) => Math.hypot(b.x - pad.x, b.y - pad.y) < 24)
                  );
                  if (allOnPads) {
                    markPuzzleSolved(pz);
                  } else {
                    const placed = (pz.pads || []).filter((pad) =>
                      pz.curBoxes.some((b) => Math.hypot(b.x - pad.x, b.y - pad.y) < 24)
                    ).length;
                    if (placed > 0 && (pz.pads || []).length > 1) {
                      showToast(`📦 상자 배치 완료! (${placed}/${pz.pads.length})`, 1600);
                    }
                  }
                } else {
                  soundEngine.sfx('menuMove');
                  showToast('벽이나 다른 상자에 막혔다! [🔄 초기화]로 다시 시도할 수 있다!');
                }
                return;
              }
            }
          }
        } else {
          // Switch-based puzzles: 'sequence' | 'allSwitch' | 'toggleAll'
          for (let si = 0; si < (pz.switches || []).length; si++) {
            const sw = pz.switches[si];
            if (Math.hypot(pcx - sw.x, pcy - sw.y) < 54) {
              sim.nearbyPrompt = { x: sw.x, y: sw.y - 28, label: `[Enter] 🔘 ${sw.label} 작동` };
              if (jp.interact) {
                if (pz.type === 'sequence') {
                  const expectedIdx = pz.order[pz.step];
                  if (si === expectedIdx) {
                    pz.states[si] = true;
                    pz.step += 1;
                    soundEngine.sfx('menuSelect');
                    if (pz.step >= pz.order.length) {
                      markPuzzleSolved(pz);
                    } else {
                      showToast(`✅ [${sw.label}] 공명 성공! (${pz.step}/${pz.order.length})`);
                    }
                  } else {
                    pz.step = 0;
                    pz.states = pz.states.map(() => false);
                    soundEngine.sfx('playerHurt');
                    showToast(`❌ 암호 순서가 틀렸다! 스위치가 초기화되었다 — 표지판 수수께끼를 다시 추리하자!`);
                  }
                } else if (pz.type === 'allSwitch') {
                  if (!pz.states[si]) {
                    const wasZero = pz.states.every((s) => !s);
                    pz.states[si] = true;
                    if (wasZero && pz.timeLimit > 0) {
                      pz.timer = pz.timeLimit;
                    }
                    soundEngine.sfx('menuSelect');
                    const onCount = pz.states.filter(Boolean).length;
                    if (onCount >= pz.states.length) {
                      pz.timer = 0;
                      markPuzzleSolved(pz);
                    } else {
                      const timeHint = pz.timeLimit > 0 ? ` · 남은 시간 ${pz.timer.toFixed(1)}초!` : '';
                      showToast(`⚡ 전원 작동! (${onCount}/${pz.states.length}${timeHint})`);
                    }
                  }
                } else if (pz.type === 'toggleAll') {
                  // Graph / 2D-Grid / Linear Lights-Out!
                  const targets = Array.isArray(sw.links)
                    ? sw.links
                    : [si - 1, si, si + 1].filter((k) => k >= 0 && k < pz.switches.length);
                  for (const ti of targets) {
                    if (ti >= 0 && ti < pz.states.length) pz.states[ti] = !pz.states[ti];
                  }
                  soundEngine.sfx('modeShift');
                  if (pz.states.every(Boolean)) {
                    markPuzzleSolved(pz);
                  } else {
                    const onCount = pz.states.filter(Boolean).length;
                    showToast(`💎 크리스탈 반전! (켜짐 ${onCount}/${pz.states.length})`);
                  }
                }
                return;
              }
            }
          }
        }
      }

      // 4.4 Deep Hidden Boss Secret Condition Nodes ([Enter] — find all 3 deep spots per chapter to unseal the Hidden Boss!)
      for (const clue of room.hiddenClues || []) {
        const foundList = pState.foundHiddenClues || [];
        if (foundList.includes(clue.id)) continue;
        if (Math.hypot(pcx - clue.x, pcy - clue.y) < 74) {
          sim.nearbyPrompt = {
            x: clue.x,
            y: clue.y - 34,
            label: `[Enter] ${clue.icon} 깊은 비밀 흔적 조사: ${clue.label}`,
          };
          if (jp.interact) {
            if (clue.requireChar && activeChar !== clue.requireChar) {
              soundEngine.sfx('menuMove');
              showToast('🪞 거울이 반응하지 않는다... 거울 세계 사람인 [카이(Q)]만 공명시킬 수 있다!!', 3000);
              return;
            }
            pState.foundHiddenClues = [...foundList, clue.id];
            const roomClues = room.hiddenClues || [];
            const foundCount = roomClues.filter((c) => pState.foundHiddenClues.includes(c.id)).length;
            sim.blinkFx.push({ x: clue.x, y: clue.y, life: 0.42, color: clue.color || '#fde047' });
            if (foundCount >= roomClues.length) {
              pState.unlockedHiddenBosses = Array.from(new Set([...(pState.unlockedHiddenBosses || []), clue.hiddenBossId]));
              soundEngine.sfx('modeShift');
              sim.screenShake = 12;
              showToast(
                `👑 [히든 보스 봉인 해제!!] 챕터 깊은 곳에서 [${clue.bossName}]이(가) 깨어났다!!`,
                4600
              );
            } else {
              soundEngine.sfx('relic');
              showToast(
                `${clue.icon} 깊은 비밀 발견! [${clue.label}] (${foundCount}/${roomClues.length}) — 남은 흔적을 더 깊숙이 찾아라!`,
                3200
              );
            }
            saveGame(pState);
            syncHud();
            return;
          }
        }
      }

      // 4.5 Companion Recruitment NPCs, Hidden Bosses, Shopkeeper & Peaceful / Void NPCs ([Enter])
      for (const npc of room.npcs || []) {
        if (npc.recruitMember && (pState.party || []).includes(npc.recruitMember)) continue;
        const targetY = npc.interactY ?? npc.y;
        const reach = npc.isShopkeeper ? 92 : npc.isHiddenBoss ? 86 : 76;
        if (Math.hypot(pcx - npc.x, pcy - targetY) < reach) {
          const hbDefeated = npc.isHiddenBoss && (pState.defeatedAmbushes || []).includes(npc.id);
          const hbUnlocked =
            !npc.isHiddenBoss ||
            hbDefeated ||
            (pState.unlockedHiddenBosses || []).includes(npc.hiddenBossId);
          sim.nearbyPrompt = {
            x: npc.x,
            y: npc.y - 42,
            label: npc.isTransportStation
              ? '[Enter] 🚂 별빛 차원 열차 탑승 (챕터 고속 이동!)'
              : npc.isTvShowHost
              ? '[Enter] 📺 생방송 미니게임 TV 쇼 촬영 시작!!'
              : npc.isHiddenBoss
              ? !hbUnlocked
                ? `[Enter] 🔒 봉인된 깊은 제단 조사 (???)`
                : hbDefeated
                ? `[Enter] 🏆 히든 보스 재도전: ${npc.name}`
                : `[Enter] 👑 히든 보스 도전!! ${npc.name}`
              : npc.isShopkeeper
              ? '[Enter] 🏪 차원 상점 열기 (구매 · 대화)'
              : npc.recruitMember
              ? `[Enter] ✨ 동료 [${npc.name}] 합류!`
              : npc.isWorldRestore
              ? '[Enter] ✨ 세계 복원 (Ch.1~4 되돌리기)'
              : `[Enter] 💬 ${npc.name}와 대화`,
          };
          if (jp.interact) {
            if (npc.isTransportStation) {
              soundEngine.sfx('menuSelect');
              setTransportOpen(true);
              return;
            }
            if (npc.isTvShowHost) {
              soundEngine.ensureContext();
              soundEngine.playVoiceBlip('tv_host');
              soundEngine.sfx('modeShift');
              setTvShowOpen(true);
              return;
            }
            if (npc.isHiddenBoss && npc.hiddenBossId) {
              if (!hbUnlocked) {
                const roomClues = room.hiddenClues || [];
                const foundCount = roomClues.filter((c) => (pState.foundHiddenClues || []).includes(c.id)).length;
                soundEngine.sfx('menuMove');
                setModalDialog({
                  speaker: '🔒 깊은 곳의 고대 봉인',
                  portrait: 'relic',
                  expr: 'neutral',
                  text: `알 수 없는 강력한 기운이 단단히 봉인되어 있다...\n\n💡 단서: ${npc.conditionHint || '이 챕터 깊은 곳에 숨겨진 조건 3곳을 모두 찾아라!'}\n\n(현재 발견: ${foundCount} / ${roomClues.length || 3})`,
                });
                return;
              }
              soundEngine.ensureContext();
              soundEngine.sfx('modeShift');
              const b = createBattleState(npc.hiddenBossId, pState, npc.id);
              battleRef.current = b;
              setBattleMenuIdx(0);
              setBattleSubIdx(0);
              setScreen('battle');
              soundEngine.playBgm(b.enemy.bgm || 'battle_boss');
              syncBattleUi();
              syncHud();
              return;
            }
            if (npc.isShopkeeper) {
              soundEngine.sfx('menuSelect');
              const isGeno = getPlayerRoute(pState) === 'genocide';
              setShopTab('gear');
              setShopSpeech(
                isGeno
                  ? '...으음, 자네에게서 엄청난 한기가 느껴지는군. ...골드만 내면 무기와 방어구는 팔겠지만, 조심하게나.'
                  : '허허, 어서 오게! 여긴 신비한 차원 상점이라네. 상점 특제 무기와 방어구, 회복 아이템까지 전부 구경해 보게나!'
              );
              setShopOpen(true);
              return;
            }
            if (npc.recruitMember) {
              pState.party = Array.isArray(pState.party) ? pState.party : ['hero'];
              if (!pState.party.includes(npc.recruitMember)) pState.party.push(npc.recruitMember);
              soundEngine.sfx('relic');
              sim.cheerTimer = 1.6;
              saveGame(pState);
              syncHud();
              if (npc.recruitMember === 'mage') {
                // Ryuna joins and walks the player through her detailed 6-part tutorial!
                const curBgm = room.bgm || 'ch4_hideout';
                startCutscene('ryuna_detailed_tutorial', () => {
                  setScreen('explore');
                  soundEngine.playBgm(curBgm);
                  roomSimRef.current.cheerTimer = 1.8;
                  showToast('🎉 [류나] 합류 & 상세 튜토리얼 완료! [Q] 교체 · [F] ✨ 짧은 순간이동!', 4500);
                  syncHud();
                });
                return;
              }
              if (npc.recruitMember === 'glitch') {
                soundEngine.sfx('gravityFlip');
                sim.screenShake = 14;
                setModalDialog({
                  speaker: '⚠️ [CRITICAL_ERROR: 0x00FF] 비밀 동료 강제 합류!!',
                  portrait: 'ally_glitch',
                  expr: 'evil',
                  text: '⚠️ WARNING: PARTY_LIMIT_EXCEEDED (4/3)!!\n깨진 코드 틈새의 비밀 오류 동료 [👾 ERR-00]이(가) 파티에 강제 합류했다!!\n\n💥 효과:\n• 곳곳에 시스템 에러 & 글리치 현상 발생!\n• 난이도 극한 폭주 (적 HP·공격력·탄막 속도 대폭 상승!)\n• 하지만 아군 전체 공격력 +40% & ERR-00 본인은 2.15배 초화력 + [F] 글리치 위상 도약!!',
                });
                showToast('⚠️ [ERR-00 합류!!] 에러 발생 + 난이도 극한 상승 + 초화력 각성!! ([4] 키 교체)', 4800);
                return;
              }
              setModalDialog({
                speaker: `✨ 새 동료 합류!! — ${npc.name}`,
                portrait: npc.portrait || 'hero',
                expr: npc.expr || 'happy',
                text: npc.text,
              });
              showToast(`🎉 [${npc.name}]이(가) 파티에 합류했다! [Q] 캐릭터 교체 · [F] 특수 능력!`, 4200);
              return;
            }
            if (npc.isWorldRestore) {
              soundEngine.sfx('mercy');
              const restored = resetWorldAfterGenocide();
              setMeta(restored);
              setHasSave(false);
              setScreen('title');
              soundEngine.playBgm('title');
              showToast('✨ 사라졌던 Ch.1 ~ Ch.4의 세계가 복원되었습니다!', 4200);
              return;
            }
            soundEngine.sfx('menuSelect');
            setModalDialog({
              speaker: npc.name,
              portrait: npc.portrait || 'hero',
              expr: npc.expr || 'happy',
              text: npc.text,
            });
            return;
          }
        }
      }

      // 5. Visible Map Bosses (Sight-Triggered Pre-Battle Dialogue!) & Normal Sudden Ambushes!
      for (const amb of room.ambushes || []) {
        if (sim.ambushSafeTimer > 0) break;
        if (pState.defeatedAmbushes.includes(amb.id)) continue;
        if (amb.isBoss && amb.bossX !== undefined && amb.preBattleDialog) {
          const dist = Math.hypot(pcx - amb.bossX, pcy - amb.bossY);
          const inSight = dist < (amb.sightRange || 230) || rectsOverlap(sim.px, sim.py, sim.pw, sim.ph, amb.x, amb.y, amb.w, amb.h);
          if (inSight) {
            const curRoute = getPlayerRoute(pState);
            const chosenDialog =
              curRoute === 'genocide' && amb.genocideDialog
                ? amb.genocideDialog
                : curRoute === 'pacifist' && amb.pacifistDialog
                ? amb.pacifistDialog
                : amb.preBattleDialog;
            sim.facing = amb.bossX >= pcx ? 1 : -1;
            soundEngine.sfx('alert');
            setBossIntro({ ambush: amb, lines: chosenDialog, idx: 0, typedLen: 0 });
            return;
          }
        } else if (rectsOverlap(sim.px, sim.py, sim.pw, sim.ph, amb.x, amb.y, amb.w, amb.h)) {
          clearHeldInputs();
          sim.ambushSeq = { ambush: amb, timer: 0, duration: 0.92 };
          soundEngine.sfx('alert');
          showToast(amb.warningText, 2400);
          return;
        }
      }

      // 6. Room Portals ([Enter])
      for (const pt of room.portals || []) {
        if (rectsOverlap(sim.px, sim.py, sim.pw, sim.ph, pt.x - 14, pt.y - 14, pt.w + 28, pt.h + 28)) {
          const targetRm = pt.targetRoom ? TOPDOWN_ROOMS[pt.targetRoom] : null;
          const isUnvisitedNextChapter =
            !pt.isShopEntrance &&
            !pt.isShopExit &&
            !pt.isSideMapEntrance &&
            targetRm &&
            typeof targetRm.chapter === 'number' &&
            targetRm.chapter !== room.chapter &&
            !(pState.visitedRooms || []).includes(pt.targetRoom);
          const portalDisplayLabel = isUnvisitedNextChapter ? `▶ Ch.${targetRm.chapter} ???` : pt.label;
          sim.nearbyPrompt = { x: pt.x + pt.w / 2, y: pt.y - 22, label: `[Enter] ${portalDisplayLabel}` };
          if (jp.interact) {
            if (pt.requiredDefeated && !pt.requiredDefeated.every((id) => pState.defeatedAmbushes.includes(id))) {
              if (sim.barrierMsgCd <= 0) {
                sim.barrierMsgCd = 2.0;
                showToast('🔒 먼저 이 챕터의 보스를 정화해야 다음 챕터로 갈 수 있다!');
              }
              return;
            }
            soundEngine.sfx('menuSelect');
            if (pt.isShopEntrance) {
              shopReturnRef.current = {
                roomId: room.id,
                x: Math.max(64, Math.min(room.width - 96, pt.x + pt.w / 2 - 14)),
                y: pt.y + pt.h + 26,
              };
              sim.pendingRoomAction = { type: 'room', targetRoom: 'shop_room', targetSpawn: pt.targetSpawn };
              showToast('🏪 신비한 차원 상점 공간으로 들어간다...!', 2400);
              return;
            }
            if (pt.isShopExit) {
              const ret = shopReturnRef.current || { roomId: 'ch1_home', x: 350, y: 140 };
              sim.pendingRoomAction = { type: 'room', targetRoom: ret.roomId, targetSpawn: { x: ret.x, y: ret.y } };
              showToast('🚪 원래 있던 모험 공간으로 돌아간다!', 2200);
              return;
            }
            // Pacifist world: Ch.4 Hideout vanished! Ch.3 exit leads directly to Ch.0 Epilogue!
            if (pt.targetRoom === 'ch4_hideout' && metaRef.current?.lastEnding === 'pacifist') {
              sim.pendingRoomAction = { type: 'room', targetRoom: 'ch0_epilogue', targetSpawn: { x: 180, y: 380 } };
              return;
            }
            sim.pendingRoomAction = pt.cutsceneBefore
              ? { type: 'cutscene', cutsceneKey: pt.cutsceneBefore, targetRoom: pt.targetRoom, targetSpawn: pt.targetSpawn }
              : { type: 'room', targetRoom: pt.targetRoom, targetSpawn: pt.targetSpawn };
            return;
          }
        }
      }

      const vw = viewRef.current.w;
      const vh = viewRef.current.h;
      const targetCamX = Math.max(0, Math.min(Math.max(0, room.width - vw), pcx - vw / 2));
      const targetCamY = Math.max(0, Math.min(Math.max(0, room.height - vh), pcy - vh / 2));
      sim.cameraX += (targetCamX - sim.cameraX) * Math.min(1, dt * 8);
      sim.cameraY += (targetCamY - sim.cameraY) * Math.min(1, dt * 8);
    };

    // ----- SIDE-VIEW (옆면) MODE INSIDE THE EXACT SAME ROOM! -----
    const stepSideViewInPlace = (room, sim, pState, dt) => {
      const sv = room.sideView;
      if (!sv) return;

      sim.squashX += (1 - sim.squashX) * Math.min(1, dt * 15);
      sim.squashY += (1 - sim.squashY) * Math.min(1, dt * 15);
      if (sim.hurtCooldown > 0) sim.hurtCooldown = Math.max(0, sim.hurtCooldown - dt);
      if (sim.dashCd > 0) sim.dashCd = Math.max(0, sim.dashCd - dt);
      if (sim.coyoteTimer > 0) sim.coyoteTimer = Math.max(0, sim.coyoteTimer - dt);

      for (const mp of sim.movingPlatforms) {
        const px = mp.curX;
        const py = mp.curY;
        if (mp.moveAxis === 'x') mp.curX = mp.baseX + Math.sin(sim.time * mp.moveSpeed) * mp.moveRange;
        else mp.curY = mp.baseY + Math.sin(sim.time * mp.moveSpeed) * mp.moveRange;
        mp.dx = mp.curX - px;
        mp.dy = mp.curY - py;
      }

      for (const cp of sim.crumblePlatforms || []) {
        if (cp.state === 'shaking') {
          cp.timer -= dt;
          if (cp.timer <= 0) {
            cp.state = 'gone';
            cp.timer = 2.2;
          }
        } else if (cp.state === 'gone') {
          cp.timer -= dt;
          if (cp.timer <= 0) {
            cp.state = 'solid';
            cp.timer = 0;
          }
        }
      }
      for (const orb of sim.jumpOrbs || []) {
        if (orb.cooldown > 0) orb.cooldown = Math.max(0, orb.cooldown - dt);
      }

      const solids = [];
      for (const p of sv.platforms) if (p.kind !== 'moving' && p.kind !== 'crumble') solids.push(p);
      for (const mp of sim.movingPlatforms) {
        solids.push({ x: mp.curX, y: mp.curY, w: mp.w, h: mp.h, kind: 'moving', dx: mp.dx, dy: mp.dy });
      }
      for (const cp of sim.crumblePlatforms || []) {
        if (cp.state !== 'gone') solids.push(cp);
      }

      const k = keysRef.current;
      const jp = justPressedRef.current;
      const hasSprint = pState.relics.includes('sprint');
      const hasDoubleJump = pState.relics.includes('doubleJump');
      const hasDash = pState.relics.includes('airDash');
      const hasWallJump = pState.relics.includes('wallJump');
      const hasGlide = pState.relics.includes('flightBoost');

      // Check nearby Side-View interactables first so [Enter] interacts when next to a prism/chest/relic,
      // and jumps freely everywhere else!
      const prePcx = sim.px + sim.pw / 2;
      const prePcy = sim.sideY + sim.sidePh / 2;
      if (jp.interact) {
        for (const pr of room.flipPrisms || []) {
          if (Math.hypot(prePcx - pr.x, prePcy - pr.sideY) < 64) {
            triggerPerspectiveFlip('topdown', pr.y);
            return;
          }
        }
        for (const ch of sv.chests || []) {
          if (pState.openedChests.includes(ch.id)) continue;
          if (Math.hypot(prePcx - (ch.x + 20), prePcy - (ch.y + 16)) < 58) {
            pState.openedChests.push(ch.id);
            if (ch.reward.type === 'item') pState.inventory[ch.reward.itemId] = (pState.inventory[ch.reward.itemId] || 0) + ch.reward.count;
            else if (ch.reward.type === 'weapon') {
              if (!pState.weapons.includes(ch.reward.weaponId)) pState.weapons.push(ch.reward.weaponId);
              pState.weaponId = ch.reward.weaponId;
            }
            soundEngine.sfx('chest');
            saveGame(pState);
            showToast(`🎁 ${ch.msg}`);
            syncHud();
            return;
          }
        }
        for (const r of sv.relics || []) {
          if (pState.relics.includes(r.relicId)) continue;
          if (Math.hypot(prePcx - r.x, prePcy - r.y) < 52) {
            const relic = RELIC_BY_ID[r.relicId];
            pState.relics.push(r.relicId);
            soundEngine.sfx('relic');
            saveGame(pState);
            syncHud();
            setModalDialog({
              speaker: `✨ 숨겨진 유물 발견! — ${relic.owner}의 [${relic.itemName}]`,
              portrait: 'relic',
              expr: 'happy',
              text: `새로운 능력 [${relic.abilityName}] 해금!!\n\n${relic.shortDesc}\n\n"${relic.story}"`,
            });
            return;
          }
        }
      }

      const activeChar = pState.activeChar || 'hero';
      // Mirror World Rule in Side-View too: everyone EXCEPT Kai is reversed; ONLY Kai moves normally!
      const inMirrorWorldSide = room.id === 'ch7_mirror' || room.id === 'kai_mirror_grove';
      const sideCtrlSign = inMirrorWorldSide ? (activeChar === 'archer' ? 1 : -1) : activeChar === 'archer' ? -1 : 1;
      const moveX = ((k.right ? 1 : 0) - (k.left ? 1 : 0)) * sideCtrlSign;
      if (moveX !== 0) sim.facing = moveX;
      if (sim.blinkCd > 0) sim.blinkCd = Math.max(0, sim.blinkCd - dt);
      if (sim.swingFx) {
        sim.swingFx.life -= dt;
        if (sim.swingFx.life <= 0) sim.swingFx = null;
      }
      sim.blinkFx = (sim.blinkFx || [])
        .map((fx) => ({ ...fx, life: fx.life - dt }))
        .filter((fx) => fx.life > 0);
      sim.chestPopFx = (sim.chestPopFx || [])
        .map((pop) => ({ ...pop, life: pop.life - dt }))
        .filter((pop) => pop.life > 0);

      // Side-View Zone-Restricted Field Special Ability (F / E)!
      if (jp.fieldSkill) {
        const scx = sim.px + sim.pw / 2;
        const scy = sim.sideY + sim.sidePh / 2;
        if (activeChar === 'mage') {
          const inSideBlink =
            !sim.grounded ||
            (sv.saws || []).some((s) => Math.hypot(scx - s.x, scy - s.y) < 170) ||
            (sv.jumpOrbs || []).some((o) => Math.hypot(scx - o.x, scy - o.y) < 170) ||
            (sv.windZones || []).some((w) => scx >= w.x - 100 && scx <= w.x + w.w + 100);
          if (!inSideBlink) {
            soundEngine.sfx('menuMove');
            showToast('✨ 류나의 순간이동(F)은 공중·톱날·상승기류·크리스탈 구간에서만 쓸 수 있습니다!', 2000);
          } else if (sim.blinkCd <= 0) {
            sim.blinkFx.push({ x: scx, y: scy, life: 0.35, color: '#c084fc' });
            sim.px = Math.max(52, Math.min(room.width - 52 - sim.pw, sim.px + sim.facing * 148));
            sim.vy = Math.min(sim.vy, -120);
            sim.blinkFx.push({ x: sim.px + sim.pw / 2, y: sim.sideY + sim.sidePh / 2, life: 0.35, color: '#38bdf8' });
            sim.blinkCd = 0.72;
            soundEngine.sfx('modeShift');
          }
        } else if (activeChar === 'hero') {
          const nearObj = (sv.strikeObjects || []).find((o) => Math.hypot(scx - o.x, scy - o.y) < 82);
          if (nearObj) {
            sim.launchTimer = 0.42;
            sim.launchVx = (nearObj.dir || sim.facing) * 580;
            sim.vy = -650;
            sim.grounded = false;
            sim.jumpsLeft = Math.max(sim.jumpsLeft, 1);
            sim.swingFx = { x: nearObj.x, y: nearObj.y, facing: sim.facing, life: 0.28 };
            sim.blinkFx.push({ x: nearObj.x, y: nearObj.y, life: 0.38, color: '#facc15' });
            soundEngine.sfx('attackCrit');
            showToast('🔨 오브제 강타 슈퍼 도약!!', 1600);
          } else {
            let bestHook = null;
            let bestD = 280;
            for (const hk of sv.hookPoints || []) {
              const d = Math.hypot(hk.x - scx, hk.y - scy);
              if (d > 32 && d < bestD) {
                bestD = d;
                bestHook = hk;
              }
            }
            if (bestHook) {
              sim.grapple = { ax: bestHook.x, ay: bestHook.y, timer: 0, duration: 0.34, isSideView: true };
              sim.grounded = false;
              soundEngine.sfx('jump');
            } else {
              soundEngine.sfx('menuMove');
              showToast('🪝 리키의 능력(F)은 갈고리 앵커·🔨 타격 오브제 근처 구간에서만 쓸 수 있습니다!', 2000);
            }
          }
        } else if (activeChar === 'archer') {
          if (!sim.grounded) {
            sim.vy = Math.min(sim.vy, -240);
            sim.blinkFx.push({ x: scx + sim.facing * 26, y: scy, life: 0.25, color: '#4ade80' });
            soundEngine.sfx('dash');
          } else {
            soundEngine.sfx('menuMove');
            showToast('🏹 카이의 옆면 능력(F)은 공중 도약 구간에서 사용하세요! (탑다운은 🎯 과녁 구간)', 2000);
          }
        }
      }

      if (hasDash && jp.dash && sim.dashCd <= 0) {
        sim.dashTimer = 0.19;
        sim.dashCd = 0.62;
        sim.dashDir = moveX !== 0 ? moveX : sim.facing;
        soundEngine.sfx('dash');
      }

      if (sim.grapple && sim.grapple.isSideView) {
        sim.grapple.timer += dt;
        const dx = sim.grapple.ax - (sim.px + sim.pw / 2);
        const dy = sim.grapple.ay - (sim.sideY + sim.sidePh / 2);
        const dist = Math.hypot(dx, dy);
        if (dist < 26 || sim.grapple.timer >= sim.grapple.duration) {
          sim.grapple = null;
          sim.vy = -440;
          sim.vx = sim.facing * 320;
          sim.jumpsLeft = Math.max(sim.jumpsLeft, 1);
        } else {
          sim.vx = (dx / dist) * 690;
          sim.vy = (dy / dist) * 690;
        }
      } else if (sim.launchTimer > 0) {
        sim.launchTimer = Math.max(0, sim.launchTimer - dt);
        sim.vx = sim.launchVx;
        sim.vy += 1200 * dt;
      } else if (sim.dashTimer > 0) {
        sim.dashTimer -= dt;
        sim.vx = sim.dashDir * 650;
        sim.vy = 0;
        sim.afterimages.push({ x: sim.px, y: sim.sideY, facing: sim.facing, life: 0.24 });
      } else {
        // Always allow Sprint via Shift / R in Side-View!
        const activeSideChar = pState.activeChar || 'hero';
        const charSpeedMult = activeSideChar === 'archer' ? 1.07 : activeSideChar === 'mage' ? 0.97 : 1;
        const targetSpeed = (k.sprint ? (hasSprint ? 390 : 345) : hasSprint ? 280 : 240) * charSpeedMult;
        sim.vx = moveX * targetSpeed;
        let grav = activeSideChar === 'mage' && sim.vy > 0 ? 1080 : activeSideChar === 'archer' ? 1580 : 1480;
        if (hasGlide && sim.vy > 0 && (k.jump || k.up || k.interact)) grav = activeSideChar === 'mage' ? 380 : 460;
        sim.vy += grav * dt;

        // Side-View Updraft Wind Zones!
        for (const wz of sv.windZones || []) {
          if (rectsOverlap(sim.px, sim.sideY, sim.pw, sim.sidePh, wz.x, wz.y, wz.w, wz.h)) {
            sim.vy -= (wz.lift || 2350) * dt;
            if (sim.vy < -410) sim.vy = -410;
            sim.jumpsLeft = Math.max(sim.jumpsLeft, 1);
          }
        }
        if (sim.vy > 820) sim.vy = 820;

        if (jp.jump) {
          const charJumpVy = activeSideChar === 'archer' ? -598 : activeSideChar === 'mage' ? -555 : -575;
          const charSquashX = activeSideChar === 'archer' ? 0.72 : activeSideChar === 'mage' ? 0.88 : 0.78;
          const charSquashY = activeSideChar === 'archer' ? 1.32 : activeSideChar === 'mage' ? 1.15 : 1.25;
          if (sim.grounded || sim.coyoteTimer > 0) {
            sim.vy = charJumpVy;
            sim.grounded = false;
            sim.coyoteTimer = 0;
            sim.jumpsLeft = hasDoubleJump ? 1 : 0;
            sim.squashX = charSquashX;
            sim.squashY = charSquashY;
            soundEngine.sfx('jump');
          } else if (hasWallJump && sim.onWallDir !== 0) {
            sim.vy = -560;
            sim.vx = -sim.onWallDir * 360;
            sim.jumpsLeft = hasDoubleJump ? 1 : 0;
            soundEngine.sfx('doubleJump');
          } else if (hasDoubleJump && sim.jumpsLeft > 0) {
            sim.vy = activeSideChar === 'mage' ? -525 : -555;
            sim.jumpsLeft -= 1;
            sim.squashX = charSquashX;
            sim.squashY = charSquashY;
            soundEngine.sfx('doubleJump');
          }
        }
      }

      sim.px += sim.vx * dt;
      if (sim.px < 52) sim.px = 52;
      if (sim.px + sim.pw > room.width - 52) sim.px = room.width - 52 - sim.pw;
      sim.onWallDir = 0;

      const prevBottom = sim.sideY + sim.sidePh;
      const wasGrounded = sim.grounded;
      sim.sideY += sim.vy * dt;
      sim.grounded = false;

      for (const s of solids) {
        const isOneWay = s.kind === 'platform' || s.kind === 'moving' || s.kind === 'crumble';
        if (rectsOverlap(sim.px, sim.sideY, sim.pw, sim.sidePh, s.x, s.y, s.w, s.h)) {
          if (isOneWay) {
            if (sim.vy >= 0 && prevBottom <= s.y + 12 && !k.down) {
              sim.sideY = s.y - sim.sidePh;
              sim.vy = 0;
              sim.grounded = true;
              if (s.dx) sim.px += s.dx;
              if (s.dy) sim.sideY += s.dy;
              if (s.kind === 'crumble' && s.state === 'solid') {
                s.state = 'shaking';
                s.timer = 0.62;
                soundEngine.sfx('menuMove');
              }
            }
          } else if (sim.vy >= 0 && prevBottom <= s.y + 20) {
            sim.sideY = s.y - sim.sidePh;
            if (s.kind === 'bounce') {
              sim.vy = -785;
              sim.grounded = false;
              sim.jumpsLeft = hasDoubleJump ? 1 : 0;
              sim.squashX = 0.72;
              sim.squashY = 1.35;
              soundEngine.sfx('bounce');
            } else {
              sim.vy = 0;
              sim.grounded = true;
              if (s.kind === 'floor') { sim.safeX = sim.px; sim.safeSideY = sim.sideY; }
            }
          } else if (sim.vy < 0) {
            sim.sideY = s.y + s.h;
            sim.vy = 0;
          }
        }
      }

      if (!wasGrounded && sim.grounded) { sim.squashX = 1.25; sim.squashY = 0.76; }
      if (sim.grounded) { sim.coyoteTimer = 0.11; sim.jumpsLeft = hasDoubleJump ? 1 : 0; }
      if (Math.abs(sim.vx) > 20 && sim.grounded) sim.animTimer += dt * 1.2;

      sim.afterimages = sim.afterimages.map((a) => ({ ...a, life: a.life - dt })).filter((a) => a.life > 0);

      // Side-View Mid-Air Jump/Dash Reset Crystals!
      const orbPcx = sim.px + sim.pw / 2;
      const orbPcy = sim.sideY + sim.sidePh / 2;
      for (const orb of sim.jumpOrbs || []) {
        if (orb.cooldown > 0) continue;
        if (Math.hypot(orbPcx - orb.x, orbPcy - orb.y) < 34) {
          orb.cooldown = 2.2;
          sim.jumpsLeft = Math.max(hasDoubleJump ? 2 : 1, 1);
          sim.dashCd = 0;
          sim.vy = Math.min(sim.vy, -280);
          sim.squashX = 0.78;
          sim.squashY = 1.24;
          soundEngine.sfx('relic');
        }
      }

      // Side-View Moving Sawblade Hazards!
      for (const mh of sv.movingHazards || []) {
        const hx = mh.moveAxis === 'x' ? mh.x + Math.sin(sim.time * (mh.moveSpeed || 2.1)) * (mh.moveRange || 90) : mh.x;
        const hy = mh.moveAxis === 'y' ? mh.y + Math.sin(sim.time * (mh.moveSpeed || 2.1)) * (mh.moveRange || 75) : mh.y;
        if (Math.hypot(orbPcx - hx, orbPcy - hy) < (mh.r || 16) + 12 && sim.hurtCooldown <= 0) {
          pState.hp = Math.max(10, pState.hp - 6);
          sim.hurtCooldown = 0.9;
          sim.px = sim.safeX;
          sim.sideY = sim.safeSideY - 12;
          sim.vx = 0;
          sim.vy = 0;
          soundEngine.sfx('playerHurt');
          showToast('⚙️ 회전 마력 톱니에 닿았다! 타이밍을 보고 다시 뛰어넘자!');
          syncHud();
        }
      }

      for (const hz of sv.hazards || []) {
        if (rectsOverlap(sim.px + 4, sim.sideY + 4, sim.pw - 8, sim.sidePh - 6, hz.x, hz.y, hz.w, hz.h)) {
          if (sim.hurtCooldown <= 0) {
            pState.hp = Math.max(10, pState.hp - 6);
            sim.hurtCooldown = 0.9;
            sim.px = sim.safeX;
            sim.sideY = sim.safeSideY - 12;
            sim.vx = 0;
            sim.vy = 0;
            soundEngine.sfx('playerHurt');
            showToast('⚡ 함정에 닿았다! 다시 뛰어넘자!');
            syncHud();
          }
        }
      }
      if (sim.sideY > sv.height + 60) {
        sim.px = sim.safeX;
        sim.sideY = sim.safeSideY - 12;
        sim.vy = 0;
      }

      const pcx = sim.px + sim.pw / 2;
      const pcy = sim.sideY + sim.sidePh / 2;
      sim.nearbyPrompt = null;

      // 1. Flip Prisms in Side-View -> [Enter] flips SAME ROOM back to Top-Down at current X!
      for (const pr of room.flipPrisms || []) {
        if (Math.hypot(pcx - pr.x, pcy - pr.sideY) < 64) {
          sim.nearbyPrompt = { x: pr.x, y: pr.sideY - 40, label: '[Enter] 🔄 탑다운 시점으로 복귀!' };
          if (jp.interact) {
            triggerPerspectiveFlip('topdown', pr.y);
            return;
          }
        }
      }

      // 2. Side-View High Chests ([Enter])
      for (const ch of sv.chests || []) {
        if (pState.openedChests.includes(ch.id)) continue;
        if (Math.hypot(pcx - (ch.x + 20), pcy - (ch.y + 16)) < 58) {
          sim.nearbyPrompt = { x: ch.x + 20, y: ch.y - 16, label: '[Enter] 상자 열기' };
          if (jp.interact) {
            pState.openedChests.push(ch.id);
            if (ch.reward.type === 'item') pState.inventory[ch.reward.itemId] = (pState.inventory[ch.reward.itemId] || 0) + ch.reward.count;
            else if (ch.reward.type === 'weapon') {
              if (!pState.weapons.includes(ch.reward.weaponId)) pState.weapons.push(ch.reward.weaponId);
              pState.weaponId = ch.reward.weaponId;
            }
            soundEngine.sfx('chest');
            saveGame(pState);
            showToast(`🎁 ${ch.msg}`);
            syncHud();
            return;
          }
        }
      }

      // 3. Hidden Elevated Relics ([Enter] or direct touch!)
      for (const r of sv.relics || []) {
        if (pState.relics.includes(r.relicId)) continue;
        if (Math.hypot(pcx - r.x, pcy - r.y) < 52) {
          sim.nearbyPrompt = { x: r.x, y: r.y - 28, label: '[Enter] ✨ 숨겨진 유물 획득!' };
          if (jp.interact || Math.hypot(pcx - r.x, pcy - r.y) < 30) {
            const relic = RELIC_BY_ID[r.relicId];
            pState.relics.push(r.relicId);
            soundEngine.sfx('relic');
            saveGame(pState);
            syncHud();
            setModalDialog({
              speaker: `✨ 숨겨진 유물 발견! — ${relic.owner}의 [${relic.itemName}]`,
              portrait: 'relic',
              expr: 'happy',
              text: `새로운 능력 [${relic.abilityName}] 해금!!\n\n${relic.shortDesc}\n\n"${relic.story}"`,
            });
            return;
          }
        }
      }

      const vw = viewRef.current.w;
      const targetCam = Math.max(0, Math.min(Math.max(0, room.width - vw), sim.px - vw * 0.42));
      sim.cameraX += (targetCam - sim.cameraX) * Math.min(1, dt * 8);
    };

    const renderTopDownLayer = (ctx, room, sim, pState, vw, vh) => {
      ctx.fillStyle = '#05070f';
      ctx.fillRect(0, 0, vw, vh);

      ctx.save();
      const offsetX = room.width < vw ? Math.floor((vw - room.width) / 2) : -Math.round(sim.cameraX);
      const offsetY = room.height < vh ? Math.floor((vh - room.height) / 2) : -Math.round(sim.cameraY);
      ctx.translate(offsetX, offsetY);

      drawTopDownFloor(ctx, room, sim.time);

      // Top-Down Moving Conveyor Floors (움직이는 바닥!)
      for (const cv of room.conveyors || []) {
        ctx.save();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cv.x, cv.y, cv.w, cv.h);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.strokeRect(cv.x, cv.y, cv.w, cv.h);

        // Clip moving chevron stripes inside conveyor rect
        ctx.beginPath();
        ctx.rect(cv.x + 2, cv.y + 2, cv.w - 4, cv.h - 4);
        ctx.clip();

        const spd = (cv.speed || 125) * 0.55;
        const step = 34;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 3;
        if (Math.abs(cv.dx || 0) >= Math.abs(cv.dy || 0)) {
          const dir = (cv.dx || 1) >= 0 ? 1 : -1;
          const off = ((sim.time * spd * dir) % step + step) % step;
          for (let sx = cv.x - step + off; sx < cv.x + cv.w + step; sx += step) {
            const midY = cv.y + cv.h / 2;
            ctx.beginPath();
            ctx.moveTo(sx - 8 * dir, cv.y + 8);
            ctx.lineTo(sx + 8 * dir, midY);
            ctx.lineTo(sx - 8 * dir, cv.y + cv.h - 8);
            ctx.stroke();
          }
        } else {
          const dir = (cv.dy || 1) >= 0 ? 1 : -1;
          const off = ((sim.time * spd * dir) % step + step) % step;
          for (let sy = cv.y - step + off; sy < cv.y + cv.h + step; sy += step) {
            const midX = cv.x + cv.w / 2;
            ctx.beginPath();
            ctx.moveTo(cv.x + 8, sy - 8 * dir);
            ctx.lineTo(midX, sy + 8 * dir);
            ctx.lineTo(cv.x + cv.w - 8, sy - 8 * dir);
            ctx.stroke();
          }
        }
        ctx.restore();

        // Subtle label above conveyor
        const arrow = (cv.dx || 0) > 0 ? '▶▶' : (cv.dx || 0) < 0 ? '◀◀' : (cv.dy || 0) > 0 ? '▼▼' : '▲▲';
        ctx.font = `11px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText(`움직이는 바닥 ${arrow}`, cv.x + cv.w / 2, cv.y - 6);
      }

      for (const ch of room.chasms || []) drawTopDownChasm(ctx, ch, sim.time);

      // Top-Down Light Bridges created by Kai's Bow Targets (🎯)!
      for (const br of room.bridges || []) {
        const unlocked = !br.requiredTarget || (pState.activatedTargets || []).includes(br.requiredTarget);
        if (unlocked) {
          ctx.save();
          ctx.fillStyle = 'rgba(34, 197, 94, 0.42)';
          ctx.fillRect(br.x, br.y, br.w, br.h);
          ctx.strokeStyle = '#86efac';
          ctx.lineWidth = 3;
          ctx.strokeRect(br.x, br.y, br.w, br.h);
          ctx.fillStyle = '#fef08a';
          ctx.font = `11px ${FONT_8BIT}`;
          ctx.textAlign = 'center';
          ctx.fillText('✨ 빛의 다리', br.x + br.w / 2, br.y + br.h / 2 + 4);
          ctx.restore();
        } else {
          ctx.save();
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 2;
          ctx.strokeRect(br.x, br.y, br.w, br.h);
          ctx.restore();
        }
      }

      for (const ob of room.walls || []) drawTopDownObstacle(ctx, ob, room.theme, sim.time);
      for (const bar of room.barriers || []) if (!isBarrierOpen(bar, pState)) drawPixelTile(ctx, bar.x, bar.y, bar.w, bar.h, 'gate', room.theme, sim.time);

      for (const pt of room.portals || []) {
        const isShopPortal = pt.isShopEntrance || pt.isShopExit;
        const isSidePortal = pt.isSideMapEntrance;
        const targetRm = pt.targetRoom ? TOPDOWN_ROOMS[pt.targetRoom] : null;
        const isUnvisitedNextChapter =
          !isShopPortal &&
          !isSidePortal &&
          targetRm &&
          typeof targetRm.chapter === 'number' &&
          targetRm.chapter !== room.chapter &&
          !(pState.visitedRooms || []).includes(pt.targetRoom);
        const portalDisplayLabel = isUnvisitedNextChapter ? `▶ Ch.${targetRm.chapter} ???` : pt.label;
        ctx.fillStyle = isShopPortal
          ? 'rgba(168, 85, 247, 0.36)'
          : isSidePortal
          ? 'rgba(52, 211, 153, 0.34)'
          : pt.cutsceneBefore
          ? 'rgba(250, 204, 21, 0.35)'
          : 'rgba(56, 189, 248, 0.3)';
        ctx.fillRect(pt.x, pt.y, pt.w, pt.h);
        ctx.strokeStyle = isShopPortal ? '#facc15' : isSidePortal ? '#6ee7b7' : pt.cutsceneBefore ? '#fde047' : '#38bdf8';
        ctx.lineWidth = 3;
        ctx.strokeRect(pt.x, pt.y, pt.w, pt.h);
        ctx.fillStyle = isShopPortal ? '#fef08a' : isSidePortal ? '#a7f3d0' : '#ffffff';
        ctx.font = `12px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillText(portalDisplayLabel, pt.x + pt.w / 2, pt.y < 80 ? pt.y + pt.h + 16 : pt.y - 8);
      }

      for (const pr of room.flipPrisms || []) drawFlipPrism(ctx, pr.x, pr.y, 'topdown', sim.time);
      for (const ch of room.chests || []) {
        const isOpen = pState.openedChests.includes(ch.id);
        if (ch.isDroppedChest && !isOpen) {
          ctx.save();
          ctx.fillStyle = `rgba(250, 204, 21, ${0.22 + Math.sin(sim.time * 5 + ch.x) * 0.1})`;
          ctx.beginPath();
          ctx.arc(ch.x + 18, ch.y + 14, 24 + Math.sin(sim.time * 4) * 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        drawPixelSprite(ctx, isOpen ? 'chest_open' : 'chest_closed', 'object', ch.x, ch.y, 2.6, false);
      }
      for (const pop of sim.chestPopFx || []) {
        const prog = 1 - pop.life / Math.max(0.01, pop.maxLife || 2.2);
        const rise = Math.sin(Math.min(1, prog * 2.2) * (Math.PI / 2)) * 42;
        const alpha = pop.life < 0.4 ? Math.max(0, pop.life / 0.4) : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(Math.round(pop.x - 23), Math.round(pop.y - 48 - rise - 1), 46, 46);
        drawItemIllustration(ctx, pop.itemId, Math.round(pop.x - 22), Math.round(pop.y - 48 - rise), 44, true);
        ctx.restore();
      }
      for (const sv of room.savePoints || []) drawPixelSprite(ctx, 'save_star', 'object', sv.x - 15, sv.y - 16 + Math.sin(sim.time * 4) * 4, 3, false);

      // Render Interactive Top-Down Puzzles (Multi-Box Sokoban, 2D Lights-Out, Timed Rush, 5-Switch Riddles!)
      for (const pz of sim.puzzles || []) {
        // Hint signpost
        if (pz.sign) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(pz.sign.x - 14, pz.sign.y - 14, 28, 22);
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(pz.sign.x - 10, pz.sign.y - 10, 20, 14);
          ctx.fillStyle = '#451a03';
          ctx.fillRect(pz.sign.x - 3, pz.sign.y + 8, 6, 10);
          ctx.font = `11px ${FONT_8BIT}`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fef08a';
          ctx.fillText('📜 수수께끼', pz.sign.x, pz.sign.y - 18);
        }

        // Shared Reset Pad (for pushbox & toggleAll)
        if (pz.resetPad && !pz.solved) {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(pz.resetPad.x - 18, pz.resetPad.y - 18, 36, 36);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(pz.resetPad.x - 18, pz.resetPad.y - 18, 36, 36);
          ctx.font = `11px ${FONT_8BIT}`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#bae6fd';
          ctx.fillText('🔄', pz.resetPad.x, pz.resetPad.y + 4);
          ctx.fillText('초기화', pz.resetPad.x, pz.resetPad.y - 22);
        }

        // Timed allSwitch live countdown banner!
        if (!pz.solved && pz.type === 'allSwitch' && pz.timeLimit > 0 && pz.timer > 0) {
          const bannerX = pz.sign ? pz.sign.x + 360 : room.width / 2;
          const urgent = pz.timer < 4;
          ctx.fillStyle = urgent ? 'rgba(127, 29, 29, 0.92)' : 'rgba(15, 23, 42, 0.92)';
          ctx.fillRect(bannerX - 135, 72, 270, 30);
          ctx.strokeStyle = urgent ? '#f87171' : '#facc15';
          ctx.lineWidth = 2;
          ctx.strokeRect(bannerX - 135, 72, 270, 30);
          ctx.font = `13px ${FONT_8BIT}`;
          ctx.textAlign = 'center';
          ctx.fillStyle = urgent ? '#fecaca' : '#fef08a';
          const onCnt = (pz.states || []).filter(Boolean).length;
          ctx.fillText(`⏱ 남은 시간 ${pz.timer.toFixed(1)}초 (${onCnt}/${pz.switches.length})`, bannerX, 92);
        }

        if (pz.type === 'pushbox') {
          // Render all Target Pads
          for (const pad of pz.pads || []) {
            const hasBox = pz.solved || (pz.curBoxes || []).some((b) => Math.hypot(b.x - pad.x, b.y - pad.y) < 24);
            ctx.fillStyle = hasBox ? 'rgba(74, 222, 128, 0.52)' : 'rgba(34, 197, 94, 0.25)';
            ctx.fillRect(pad.x - 24, pad.y - 24, 48, 48);
            ctx.strokeStyle = hasBox ? '#fde047' : '#4ade80';
            ctx.lineWidth = 3;
            ctx.strokeRect(pad.x - 24, pad.y - 24, 48, 48);
            ctx.font = `11px ${FONT_8BIT}`;
            ctx.textAlign = 'center';
            ctx.fillStyle = '#86efac';
            ctx.fillText(hasBox ? '✅ 완료' : '목표 발판', pad.x, pad.y - 28);
          }

          // Render all Pushable Magic Crates
          for (const box of pz.curBoxes || []) {
            const onPad = pz.solved || (pz.pads || []).some((p) => Math.hypot(box.x - p.x, box.y - p.y) < 24);
            ctx.fillStyle = onPad ? '#eab308' : '#7c3aed';
            ctx.fillRect(box.x - 20, box.y - 20, 40, 40);
            ctx.strokeStyle = onPad ? '#fef08a' : '#e879f9';
            ctx.lineWidth = 3;
            ctx.strokeRect(box.x - 20, box.y - 20, 40, 40);
            ctx.font = `12px ${FONT_8BIT}`;
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffffff';
            ctx.fillText('📦', box.x, box.y + 5);
          }
        } else {
          // Floor wire linking switches (shows exact graph edges for 2D/1D toggleAll!)
          if (pz.type === 'toggleAll' && pz.switches) {
            ctx.strokeStyle = pz.solved ? '#fde047' : 'rgba(192, 132, 252, 0.45)';
            ctx.lineWidth = 3;
            for (let i = 0; i < pz.switches.length; i++) {
              const sw = pz.switches[i];
              const links = Array.isArray(sw.links) ? sw.links : [i - 1, i + 1];
              for (const j of links) {
                if (j > i && j < pz.switches.length) {
                  ctx.beginPath();
                  ctx.moveTo(sw.x, sw.y);
                  ctx.lineTo(pz.switches[j].x, pz.switches[j].y);
                  ctx.stroke();
                }
              }
            }
          } else if (pz.switches && pz.switches.length > 1) {
            ctx.strokeStyle = pz.solved ? '#fde047' : 'rgba(148, 163, 184, 0.3)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(pz.switches[0].x, pz.switches[0].y);
            for (let i = 1; i < pz.switches.length; i++) ctx.lineTo(pz.switches[i].x, pz.switches[i].y);
            ctx.stroke();
          }

          for (let si = 0; si < (pz.switches || []).length; si++) {
            const sw = pz.switches[si];
            const isOn = pz.solved || pz.states?.[si];
            ctx.fillStyle = isOn ? (sw.color || '#fde047') : '#1e293b';
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = isOn ? '#ffffff' : (sw.color || '#94a3b8');
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.font = `11px ${FONT_8BIT}`;
            ctx.textAlign = 'center';
            ctx.fillStyle = isOn ? '#fef08a' : '#e2e8f0';
            ctx.fillText(isOn ? `✅ ${sw.label}` : sw.label, sw.x, sw.y - 24);
          }
        }
      }

      for (const r of room.relics || []) {
        if (pState.relics.includes(r.relicId)) continue;
        const relic = RELIC_BY_ID[r.relicId];
        if (!relic) continue;
        const bob = Math.sin(sim.time * 4.5) * 5;
        ctx.fillStyle = relic.color || '#e879f9';
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(r.x, r.y + bob, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        drawPixelSprite(ctx, 'relic_orb', 'object', r.x - 15, r.y - 15 + bob, 3, false);
      }

      // Top-Down Blue (멈춰 통과!) & Orange (움직여 통과!) Lasers!
      for (const lz of room.lasers || []) {
        const lx = lz.moveAxis === 'x' ? lz.x + Math.sin(sim.time * (lz.moveSpeed || 1.6)) * (lz.moveRange || 140) : lz.x;
        const ly = lz.moveAxis === 'y' ? lz.y + Math.sin(sim.time * (lz.moveSpeed || 1.6)) * (lz.moveRange || 120) : lz.y;
        const isBlue = lz.kind === 'blue';
        const glowColor = isBlue ? 'rgba(56, 189, 248, 0.34)' : 'rgba(251, 146, 60, 0.34)';
        const beamColor = isBlue ? '#38bdf8' : '#fb923c';
        const coreColor = isBlue ? '#e0f2fe' : '#ffedd5';
        const pulse = 0.8 + Math.sin(sim.time * 12) * 0.2;

        // Outer energy glow
        ctx.save();
        ctx.fillStyle = glowColor;
        ctx.globalAlpha = pulse;
        ctx.fillRect(lx - 5, ly - 5, lz.w + 10, lz.h + 10);
        ctx.globalAlpha = 1;

        // Main laser body
        ctx.fillStyle = beamColor;
        ctx.fillRect(lx, ly, lz.w, lz.h);

        // Bright white-tinted inner core
        ctx.fillStyle = coreColor;
        if (lz.w <= lz.h) {
          ctx.fillRect(lx + Math.max(2, lz.w * 0.3), ly, Math.max(3, lz.w * 0.4), lz.h);
        } else {
          ctx.fillRect(lx, ly + Math.max(2, lz.h * 0.3), lz.w, Math.max(3, lz.h * 0.4));
        }

        // Metallic Emitter Nodes at both ends
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = beamColor;
        ctx.lineWidth = 2;
        if (lz.w <= lz.h) {
          ctx.fillRect(lx - 5, ly - 8, lz.w + 10, 12);
          ctx.strokeRect(lx - 5, ly - 8, lz.w + 10, 12);
          ctx.fillRect(lx - 5, ly + lz.h - 4, lz.w + 10, 12);
          ctx.strokeRect(lx - 5, ly + lz.h - 4, lz.w + 10, 12);
        } else {
          ctx.fillRect(lx - 8, ly - 5, 12, lz.h + 10);
          ctx.strokeRect(lx - 8, ly - 5, 12, lz.h + 10);
          ctx.fillRect(lx + lz.w - 4, ly - 5, 12, lz.h + 10);
          ctx.strokeRect(lx + lz.w - 4, ly - 5, 12, lz.h + 10);
        }

        // Floating tactical hint tag
        ctx.font = `11px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = isBlue ? '#bae6fd' : '#fed7aa';
        ctx.fillText(isBlue ? '🟦 멈춰 통과' : '🟧 움직여 통과', lx + lz.w / 2, ly - 14);
        ctx.restore();
      }

      // Visible Bosses & Mini-Bosses standing ominously on the map!
      for (const amb of room.ambushes || []) {
        if (!amb.isBoss || !amb.bossSprite || pState.defeatedAmbushes.includes(amb.id)) continue;
        let spriteKey = amb.bossSprite;
        if (amb.isRouteDynamicFinal) {
          const r = getPlayerRoute(pState);
          spriteKey = r === 'pacifist' ? 'mana_entity' : r === 'genocide' ? 'mom_boss' : 'villain';
        }
        const isBig = ['washer', 'clockknight', 'pylon', 'shadow_self', 'lab_core', 'mana_entity', 'mom_boss'].includes(spriteKey);
        const sc = isBig ? 3.8 : 4.2;
        const sizePx = (isBig ? 24 : 16) * sc;
        const bx = amb.bossX - sizePx / 2;
        const by = amb.bossY - sizePx / 2 + Math.sin(sim.time * 3.6) * 4;

        // Ominous pulsing purple/crimson boss aura
        ctx.fillStyle = amb.isChapterBoss ? 'rgba(244, 63, 94, 0.25)' : 'rgba(168, 85, 247, 0.26)';
        ctx.beginPath();
        ctx.ellipse(amb.bossX, amb.bossY + sizePx * 0.42, sizePx * 0.56, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        drawPixelSprite(ctx, spriteKey, spriteKey, bx, by, sc, true, {
          scaleX: 1 + Math.sin(sim.time * 3.6) * 0.03,
          scaleY: 1 - Math.sin(sim.time * 3.6) * 0.03,
        });

        ctx.font = `13px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = amb.isChapterBoss ? '#ffff00' : '#f0abfc';
        ctx.fillText(amb.isChapterBoss ? '👑 CHAPTER BOSS' : '⚔ MINI BOSS', amb.bossX, by - 10);
      }

      if (room.id === 'ch4_hideout') {
        const momX = room.width - 230;
        ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
        ctx.beginPath();
        ctx.arc(momX, 390, 52 + Math.sin(sim.time * 5) * 6, 0, Math.PI * 2);
        ctx.fill();
        drawPixelSprite(ctx, 'mom', 'mom', momX - 24, 362 + Math.sin(sim.time * 3) * 3, 3, true);
      }

      // Top-Down Grapple Hook Anchors (🪝), Strike Launch Objects (🔨), & Bow Targets (🎯)!
      for (const hk of room.hookPoints || []) {
        ctx.save();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.beginPath();
        ctx.arc(hk.x, hk.y, 20 + Math.sin(sim.time * 6) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(hk.x, hk.y, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = `11px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('🪝 훅(F)', hk.x, hk.y - 18);
        ctx.restore();
      }

      for (const so of room.strikeObjects || []) {
        ctx.save();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(so.x, so.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.font = `11px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffedd5';
        ctx.fillText('🔨 쳐서 발사(F)', so.x, so.y - 22);
        ctx.restore();
      }

      for (const tgt of room.bowTargets || []) {
        const hit = (pState.activatedTargets || []).includes(tgt.id);
        ctx.save();
        ctx.fillStyle = hit ? '#22c55e' : '#ef4444';
        ctx.beginPath();
        ctx.arc(tgt.x, tgt.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tgt.x, tgt.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hit ? '#15803d' : '#dc2626';
        ctx.beginPath();
        ctx.arc(tgt.x, tgt.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `11px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = hit ? '#86efac' : '#fca5a5';
        ctx.fillText(hit ? '✅ 길 열림!' : '🎯 활 과녁(F)', tgt.x, tgt.y - 24);
        ctx.restore();
      }

      // Deep Hidden Boss Secret Condition Nodes (subtle glinting mystery sparkles until player gets close!)
      for (const clue of room.hiddenClues || []) {
        const found = (pState.foundHiddenClues || []).includes(clue.id);
        const distToPlayer = Math.hypot(sim.px + sim.pw / 2 - clue.x, sim.py + sim.ph / 2 - clue.y);
        ctx.save();
        if (found) {
          ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
          ctx.beginPath();
          ctx.arc(clue.x, clue.y, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = `10px ${FONT_8BIT}`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#86efac';
          ctx.fillText('✓', clue.x, clue.y + 4);
        } else {
          const proximity = Math.max(0.22, Math.min(1, 1 - (distToPlayer - 85) / 210));
          const pulse = 9 + Math.sin(sim.time * 5 + clue.index * 2) * 3;
          ctx.globalAlpha = proximity;
          ctx.fillStyle = clue.color || '#fde047';
          ctx.beginPath();
          ctx.arc(clue.x, clue.y, pulse * 0.48, 0, Math.PI * 2);
          ctx.fill();
          if (distToPlayer < 220) {
            ctx.strokeStyle = clue.color || '#fde047';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(clue.x, clue.y, pulse + 10, sim.time * 2, sim.time * 2 + Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = `14px ${FONT_8BIT}`;
            ctx.textAlign = 'center';
            ctx.fillText(clue.icon, clue.x, clue.y + 5);
            if (distToPlayer < 145) {
              ctx.font = `10px ${FONT_8BIT}`;
              ctx.fillStyle = '#fef08a';
              ctx.fillText('???', clue.x, clue.y - 18);
            }
          }
        }
        ctx.restore();
      }

      // Peaceful Epilogue / Void / Companion Recruitment / Hidden Boss NPCs & World Restore Altar
      for (const npc of room.npcs || []) {
        if (npc.recruitMember && (pState.party || []).includes(npc.recruitMember)) continue;
        const hbCleared = npc.isHiddenBoss && (pState.defeatedAmbushes || []).includes(npc.id);
        const hbUnlocked =
          !npc.isHiddenBoss ||
          hbCleared ||
          (pState.unlockedHiddenBosses || []).includes(npc.hiddenBossId);
        if (npc.isHiddenBoss && !hbUnlocked) {
          // Sealed Hidden Boss: invisible from afar; only a faint mysterious floor rune appears when close!
          const distToSeal = Math.hypot(sim.px + sim.pw / 2 - npc.x, sim.py + sim.ph / 2 - npc.y);
          if (distToSeal < 220) {
            ctx.save();
            ctx.globalAlpha = Math.max(0.25, Math.min(0.95, 1 - (distToSeal - 70) / 170));
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(npc.x, npc.y, 26 + Math.sin(sim.time * 3) * 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = `12px ${FONT_8BIT}`;
            ctx.textAlign = 'center';
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText('🔒 ???', npc.x, npc.y + 4);
            ctx.restore();
          }
          continue;
        }
        const isBig = ['washer', 'clockknight', 'pylon', 'ally_mage', 'ally_archer', 'lab_core', 'shadow_self', 'mana_entity', 'mom_boss', 'ryuna_monster', 'tv_host'].includes(npc.sprite);
        const sc = npc.sprite === 'relic_orb' ? 4 : isBig ? 2.2 : 3.2;
        const pxSize = (npc.sprite === 'relic_orb' ? 10 : isBig ? 24 : 16) * sc;
        const bob = Math.sin(sim.time * 3.5 + npc.x) * 3;
        if (npc.isHiddenBoss) {
          ctx.save();
          const pulse = 36 + Math.sin(sim.time * 6) * 5;
          ctx.fillStyle = hbCleared
            ? `rgba(74, 222, 128, ${0.22 + Math.sin(sim.time * 4) * 0.08})`
            : `rgba(245, 158, 11, ${0.26 + Math.sin(sim.time * 5.5) * 0.1})`;
          ctx.beginPath();
          ctx.arc(npc.x, npc.y, pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = hbCleared ? '#4ade80' : '#f43f5e';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.arc(npc.x, npc.y, pulse + 8, sim.time * 1.4, sim.time * 1.4 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        } else if (npc.isTransportStation) {
          ctx.save();
          ctx.fillStyle = `rgba(56, 189, 248, ${0.22 + Math.sin(sim.time * 5) * 0.08})`;
          ctx.beginPath();
          ctx.arc(npc.x, npc.y, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(npc.x, npc.y, 40, -sim.time * 1.6, -sim.time * 1.6 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        } else if (npc.isWorldRestore || npc.recruitMember) {
          ctx.fillStyle = npc.recruitMember
            ? `rgba(192, 132, 252, ${0.26 + Math.sin(sim.time * 5) * 0.1})`
            : `rgba(250, 204, 21, ${0.25 + Math.sin(sim.time * 5) * 0.1})`;
          ctx.beginPath();
          ctx.arc(npc.x, npc.y, 40, 0, Math.PI * 2);
          ctx.fill();
        }
        if (npc.recruitMember) {
          drawPartyMemberSprite(ctx, npc.recruitMember, npc.x - 24, npc.y - 24 + bob, 3.2, false, {
            pose: 'idle',
            time: sim.time,
          });
        } else {
          drawPixelSprite(
            ctx,
            npc.sprite,
            npc.sprite === 'relic_orb' ? 'object' : npc.sprite,
            npc.x - pxSize / 2,
            npc.y - pxSize / 2 + bob,
            sc,
            false
          );
        }
        ctx.font = `12px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = npc.isHiddenBoss
          ? hbCleared
            ? '#86efac'
            : '#fde047'
          : npc.recruitMember
          ? '#f0abfc'
          : npc.isWorldRestore
          ? '#fde047'
          : '#e2e8f0';
        ctx.fillText(
          npc.isHiddenBoss
            ? hbCleared
              ? `🏆 ${npc.name} (격파)`
              : npc.name
            : npc.recruitMember
            ? `✨ 동료 합류: ${npc.name}`
            : npc.name,
          npc.x,
          npc.y - 38
        );
      }

      for (const p of sim.dustParticles) {
        ctx.fillStyle = p.color || '#e2e8f0';
        ctx.globalAlpha = Math.max(0, p.life * 2.5);
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Active Grappling Hook Curved Rope, Afterimages, Blink Portals, Swing Arc & Flying Bow Arrows!
      if (sim.grapple && !sim.grapple.isSideView) {
        const sx = sim.px + sim.pw / 2;
        const sy = sim.py + sim.ph / 2;
        const sag = Math.sin((sim.grapple.timer / Math.max(0.01, sim.grapple.duration)) * Math.PI) * 28;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo((sx + sim.grapple.ax) / 2, (sy + sim.grapple.ay) / 2 + sag, sim.grapple.ax, sim.grapple.ay);
        ctx.stroke();
      }
      for (const a of sim.afterimages || []) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.45, a.life * 2);
        drawPartyMemberSprite(ctx, a.charId || 'hero', a.x - 10, a.y - 18, 3, a.facing < 0, {
          pose: 'jump',
          time: sim.time,
          monsterStage: getMonsterStage(pState),
        });
        ctx.restore();
      }
      for (const fx of sim.blinkFx || []) {
        ctx.save();
        ctx.strokeStyle = fx.color || '#c084fc';
        ctx.globalAlpha = Math.min(1, fx.life * 3);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, Math.max(2, 12 + (0.45 - fx.life) * 55), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const ar of sim.arrows || []) {
        ctx.save();
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(ar.x - ar.vx * 0.03, ar.y - ar.vy * 0.03);
        ctx.lineTo(ar.x, ar.y);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(ar.x, ar.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (sim.swingFx) {
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(sim.swingFx.x, sim.swingFx.y, 26, sim.swingFx.facing > 0 ? -1.1 : 2.0, sim.swingFx.facing > 0 ? 1.1 : 4.2);
        ctx.stroke();
        ctx.restore();
      }

      // Smoothly Lined-Up Deltarune Party Followers + Autonomous Solo Personality Actions!
      const activeChar = pState.activeChar || 'hero';
      const followers = (pState.party || ['hero']).filter((id) => id !== activeChar);
      followers.forEach((fId, idx) => {
        const slot = sim.followerPos?.[fId] || (sim.trail || [])[Math.min((sim.trail?.length || 1) - 1, (idx + 1) * 14)];
        if (!slot) return;
        const fMoving = (slot.speed || 0) > 2.2;
        const sb = sim.soloBehaviors?.[fId];
        const doingSolo = !fMoving && sb && sb.timer > 0;
        const soloHop = doingSolo ? -Math.abs(Math.sin(sim.time * 8 + idx)) * 7 : 0;
        const fFrame = Math.floor(sim.animTimer * 10 + idx * 2) % 4;
        const fPose = sim.cheerTimer > 0 ? 'cheer' : doingSolo ? 'cheer' : fMoving ? ['walk1', 'walk2', 'walk3', 'walk2'][fFrame] : 'idle';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.ellipse(slot.x + sim.pw / 2, slot.y + sim.ph, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        drawPartyMemberSprite(ctx, fId, slot.x - 10, slot.y - 18 + soloHop, 2.85, slot.facing < 0, {
          pose: fPose,
          speedRatio: fMoving ? Math.min(1, (slot.speed || 0) / 14) : 0.14,
          time: sim.time + (idx + 1) * 0.9,
          expr: doingSolo ? 'happy' : 'normal',
          monsterStage: getMonsterStage(pState),
        });
        if (doingSolo && sb.text) {
          ctx.save();
          ctx.font = `10px ${FONT_8BIT}`;
          const tw = ctx.measureText(sb.text).width + 12;
          const bxS = Math.round(slot.x + sim.pw / 2 - tw / 2);
          const byS = Math.round(slot.y - 36 + soloHop);
          ctx.fillStyle = 'rgba(7, 10, 24, 0.85)';
          ctx.fillRect(bxS, byS, Math.round(tw), 18);
          ctx.strokeStyle = fId === 'mage' ? '#c084fc' : fId === 'archer' ? '#4ade80' : '#facc15';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bxS, byS, Math.round(tw), 18);
          ctx.fillStyle = '#f8fafc';
          ctx.textAlign = 'center';
          ctx.fillText(sb.text, Math.round(slot.x + sim.pw / 2), byS + 13);
          ctx.restore();
        }
      });

      const shockHop = sim.ambushSeq ? -Math.sin(Math.min(1, sim.ambushSeq.timer * 5) * Math.PI) * 16 : 0;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(sim.px + sim.pw / 2, sim.py + sim.ph, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      const k = keysRef.current;
      const actualSpeed = Math.hypot(sim.tdVx || 0, sim.tdVy || 0);
      const moving = actualSpeed > 18 || k.left || k.right || k.up || k.down;
      const leaderSb = sim.soloBehaviors?.[activeChar];
      const leaderSolo = !moving && !sim.ambushSeq && leaderSb && leaderSb.timer > 0;
      const leaderSoloHop = leaderSolo ? -Math.abs(Math.sin(sim.time * 8)) * 6 : 0;
      let pose = 'idle';
      let heroExpr = 'normal';
      if (sim.ambushSeq) { pose = 'shock'; heroExpr = 'shock'; }
      else if (sim.hurtCooldown > 0.35) { pose = 'hurt'; heroExpr = 'hurt'; }
      else if (sim.cheerTimer > 0) { pose = 'cheer'; heroExpr = 'happy'; }
      else if (leaderSolo) { pose = 'cheer'; heroExpr = 'happy'; }
      else if (moving) {
        const f = Math.floor(sim.animTimer * 10) % 4;
        pose = ['walk1', 'walk2', 'walk3', 'walk2'][f];
      }
      const breathe = moving || sim.ambushSeq ? 0 : Math.sin(sim.time * 3.5) * 0.03;
      const tdBlink = sim.hurtCooldown > 0 && Math.floor(sim.hurtCooldown * 18) % 2 === 0;
      const onHoverboard = Boolean(pState.hasHoverboard) && ridingBoardRef.current && !sim.ambushSeq;
      const hoverLift = onHoverboard ? -7 + Math.sin(sim.time * 10) * 2.5 : 0;
      if (!tdBlink) {
        if (onHoverboard) {
          // 🛹 Sleek Pixel Magic Hoverboard underneath the active character!
          const hbX = Math.round(sim.px + sim.pw / 2);
          const hbY = Math.round(sim.py + sim.ph + hoverLift + 2);
          ctx.save();
          // Glowing cyan thruster shadow beneath hoverboard
          ctx.fillStyle = `rgba(56, 189, 248, ${0.42 + Math.sin(sim.time * 16) * 0.16})`;
          ctx.beginPath();
          ctx.ellipse(hbX, hbY + 7, 22, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          // Board deck
          ctx.fillStyle = '#0ea5e9';
          ctx.fillRect(hbX - 20, hbY - 3, 40, 7);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(hbX - 14, hbY - 2, 28, 3);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(hbX - 20, hbY - 3, 40, 7);
          ctx.restore();
        }
        drawPartyMemberSprite(ctx, activeChar, sim.px - 10, sim.py - 18 + shockHop + leaderSoloHop + hoverLift, 3, sim.facing < 0, {
          pose,
          scaleX: (1 - breathe) * (sim.tdSquashX || 1),
          scaleY: (1 + breathe) * (sim.tdSquashY || 1),
          lean:
            activeChar === 'hero'
              ? moving && !sim.ambushSeq
                ? sim.facing * Math.min(0.14, (actualSpeed / 320) * 0.11)
                : 0
              : undefined,
          time: sim.time,
          speedRatio: Math.min(1, actualSpeed / 320),
          expr: heroExpr,
          monsterStage: getMonsterStage(pState),
        });
        // 🌀 Dizzy Spin Tornado FX & Live Counter when spinning in circles (2..30 spins!)
        if ((sim.spinTurns || 0) >= 2) {
          const sp = sim.spinTurns;
          const cxP = Math.round(sim.px + sim.pw / 2);
          const cyP = Math.round(sim.py + sim.ph / 2);
          ctx.save();
          ctx.strokeStyle = sp >= 20 ? '#f43f5e' : '#38bdf8';
          ctx.lineWidth = sp >= 15 ? 3 : 2;
          ctx.beginPath();
          ctx.ellipse(cxP, cyP + 16, 22 + sp * 0.8, 8 + sp * 0.25, 0, sim.time * 12, sim.time * 12 + Math.PI * 1.5);
          ctx.stroke();
          for (let st = 0; st < 3; st++) {
            const a = sim.time * 9 + st * ((Math.PI * 2) / 3);
            ctx.fillStyle = st === 0 ? '#fde047' : '#e879f9';
            ctx.fillRect(Math.round(cxP + Math.cos(a) * 18), Math.round(sim.py - 22 + Math.sin(a) * 5), 4, 4);
          }
          ctx.font = `11px ${FONT_8BIT}`;
          ctx.textAlign = 'center';
          ctx.fillStyle = sp >= 20 ? '#fda4af' : '#fef08a';
          ctx.fillText(`🌀 ${sp}/30바퀴 (${Math.max(0, sim.spinDecayTimer || 0).toFixed(1)}s)`, cxP, Math.round(sim.py - 28));
          ctx.restore();
        }
        if (leaderSolo && leaderSb.text) {
          ctx.save();
          ctx.font = `10px ${FONT_8BIT}`;
          const tw = ctx.measureText(leaderSb.text).width + 12;
          const bxS = Math.round(sim.px + sim.pw / 2 - tw / 2);
          const byS = Math.round(sim.py - 40 + leaderSoloHop);
          ctx.fillStyle = 'rgba(7, 10, 24, 0.85)';
          ctx.fillRect(bxS, byS, Math.round(tw), 18);
          ctx.strokeStyle = activeChar === 'mage' ? '#c084fc' : activeChar === 'archer' ? '#4ade80' : '#facc15';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bxS, byS, Math.round(tw), 18);
          ctx.fillStyle = '#fef08a';
          ctx.textAlign = 'center';
          ctx.fillText(leaderSb.text, Math.round(sim.px + sim.pw / 2), byS + 13);
          ctx.restore();
        }
      }

      if (sim.ambushSeq) {
        const ax = sim.px + sim.pw / 2;
        const ay = sim.py - 46;
        ctx.fillStyle = '#facc15';
        ctx.fillRect(ax - 16, ay - 20, 32, 32);
        ctx.strokeStyle = '#090914';
        ctx.lineWidth = 3;
        ctx.strokeRect(ax - 16, ay - 20, 32, 32);
        ctx.fillStyle = '#dc2626';
        ctx.font = `24px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillText('!', ax, ay + 5);
      }

      if (sim.nearbyPrompt && !sim.ambushSeq) {
        const p = sim.nearbyPrompt;
        ctx.font = `14px ${FONT_8BIT}`;
        const tw = ctx.measureText(p.label).width + 20;
        ctx.fillStyle = 'rgba(7, 9, 20, 0.95)';
        ctx.fillRect(p.x - tw / 2, p.y - 18, tw, 26);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x - tw / 2, p.y - 18, tw, 26);
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(p.label, p.x, p.y);
      }

      ctx.restore();

      // Harmless stylized Error/Glitch scanlines in explore mode when secret ally [ERR-00] is in party!
      if ((pState.party || []).includes('glitch') && Math.sin(sim.time * 7.5) > 0.35) {
        ctx.save();
        for (let g = 0; g < 4; g++) {
          const gy = (Math.floor(sim.time * 65) * 37 + g * 113) % Math.max(200, vh - 40);
          ctx.fillStyle = g % 2 === 0 ? 'rgba(244, 63, 94, 0.12)' : 'rgba(34, 211, 238, 0.12)';
          ctx.fillRect(0, gy, vw, 3 + (g % 2) * 2);
        }
        ctx.restore();
      }
    };

    const renderSideViewLayer = (ctx, room, sim, pState, vw, vh) => {
      const sv = room.sideView;
      if (!sv) return;
      const worldOffsetY = Math.max(0, vh - sv.height);

      drawRoomBackdrop(ctx, vw, vh, room.sideTheme || 'bedroom', sim.cameraX, sim.time);

      ctx.save();
      ctx.translate(-Math.round(sim.cameraX), Math.round(worldOffsetY));

      // Side-View Updraft Wind Zones (💨 상승기류!)
      for (const wz of sv.windZones || []) {
        ctx.save();
        const grad = ctx.createLinearGradient(wz.x, wz.y + wz.h, wz.x, wz.y);
        grad.addColorStop(0, 'rgba(34, 211, 238, 0.30)');
        grad.addColorStop(0.55, 'rgba(74, 222, 128, 0.18)');
        grad.addColorStop(1, 'rgba(34, 211, 238, 0.02)');
        ctx.fillStyle = grad;
        ctx.fillRect(wz.x, wz.y, wz.w, wz.h);

        ctx.strokeStyle = 'rgba(103, 232, 249, 0.65)';
        ctx.lineWidth = 2;
        const streakCount = Math.max(3, Math.floor(wz.w / 24));
        for (let i = 0; i < streakCount; i++) {
          const sx = wz.x + ((i + 0.5) / streakCount) * wz.w;
          const phase = ((sim.time * 185 + i * 53) % wz.h);
          const sy = wz.y + wz.h - phase;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + Math.sin(sim.time * 6 + i) * 4, Math.max(wz.y, sy - 34));
          ctx.stroke();
        }
        ctx.font = `11px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#a5f3fc';
        ctx.fillText('💨 상승기류', wz.x + wz.w / 2, wz.y + 14);
        ctx.restore();
      }

      for (const p of sv.platforms) if (p.kind !== 'moving' && p.kind !== 'crumble') drawPixelTile(ctx, p.x, p.y, p.w, p.h, p.kind, room.sideTheme || 'bedroom', sim.time);
      for (const mp of sim.movingPlatforms) drawPixelTile(ctx, mp.curX, mp.curY, mp.w, mp.h, 'moving', room.sideTheme || 'bedroom', sim.time);

      // Side-View Crumbling Platforms (⏳ 밟으면 무너지는 발판!)
      for (const cp of sim.crumblePlatforms || []) {
        if (cp.state === 'gone') {
          ctx.save();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 2;
          ctx.strokeRect(cp.x, cp.y, cp.w, cp.h);
          ctx.restore();
          continue;
        }
        const shakeX = cp.state === 'shaking' ? Math.sin(sim.time * 62) * 3.5 : 0;
        const isShaking = cp.state === 'shaking';
        ctx.save();
        ctx.fillStyle = isShaking ? '#ef4444' : '#b45309';
        ctx.fillRect(cp.x + shakeX, cp.y, cp.w, cp.h);
        ctx.fillStyle = isShaking ? '#fca5a5' : '#fbbf24';
        ctx.fillRect(cp.x + shakeX, cp.y, cp.w, 6);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2;
        ctx.strokeRect(cp.x + shakeX, cp.y, cp.w, cp.h);
        // Crack lines
        ctx.beginPath();
        ctx.moveTo(cp.x + shakeX + cp.w * 0.28, cp.y);
        ctx.lineTo(cp.x + shakeX + cp.w * 0.36, cp.y + cp.h * 0.65);
        ctx.lineTo(cp.x + shakeX + cp.w * 0.44, cp.y + cp.h);
        ctx.moveTo(cp.x + shakeX + cp.w * 0.72, cp.y);
        ctx.lineTo(cp.x + shakeX + cp.w * 0.64, cp.y + cp.h * 0.6);
        ctx.stroke();
        ctx.font = `10px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef3c7';
        ctx.fillText('⏳', cp.x + shakeX + cp.w / 2, cp.y - 4);
        ctx.restore();
      }

      // Side-View Mid-Air Jump/Dash Reset Crystals (💎 공중 점프/대시 회복!)
      for (const orb of sim.jumpOrbs || []) {
        const bob = Math.sin(sim.time * 5 + orb.x) * 4;
        ctx.save();
        if (orb.cooldown > 0) {
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y + bob, 14, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(74, 222, 128, 0.26)';
          ctx.beginPath();
          ctx.arc(orb.x, orb.y + bob, 22 + Math.sin(sim.time * 7) * 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4ade80';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(orb.x, orb.y + bob - 15);
          ctx.lineTo(orb.x + 12, orb.y + bob);
          ctx.lineTo(orb.x, orb.y + bob + 15);
          ctx.lineTo(orb.x - 12, orb.y + bob);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(orb.x - 3, orb.y + bob - 5, 6, 6);
        }
        ctx.restore();
      }

      // Side-View Moving Sawblade Hazards (⚙️ 회전 마력 톱니!)
      for (const mh of sv.movingHazards || []) {
        const hx = mh.moveAxis === 'x' ? mh.x + Math.sin(sim.time * (mh.moveSpeed || 2.1)) * (mh.moveRange || 90) : mh.x;
        const hy = mh.moveAxis === 'y' ? mh.y + Math.sin(sim.time * (mh.moveSpeed || 2.1)) * (mh.moveRange || 75) : mh.y;
        const r = mh.r || 16;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(sim.time * 7.5);
        ctx.fillStyle = '#f43f5e';
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const teeth = 8;
        for (let i = 0; i < teeth * 2; i++) {
          const rad = i % 2 === 0 ? r + 5 : r - 3;
          const a = (i / (teeth * 2)) * Math.PI * 2;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(4, r * 0.35), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const hz of sv.hazards || []) drawPixelTile(ctx, hz.x, hz.y, hz.w, hz.h, 'spike', room.sideTheme || 'bedroom', sim.time);

      // Flip Prisms at matching X coordinates!
      for (const pr of room.flipPrisms || []) drawFlipPrism(ctx, pr.x, pr.sideY, 'sideview', sim.time);

      for (const ch of sv.chests || []) {
        drawPixelSprite(ctx, pState.openedChests.includes(ch.id) ? 'chest_open' : 'chest_closed', 'object', ch.x, ch.y, 2.8, false);
      }
      for (const r of sv.relics || []) {
        if (pState.relics.includes(r.relicId)) continue;
        const relic = RELIC_BY_ID[r.relicId];
        if (!relic) continue;
        const bob = Math.sin(sim.time * 4.5) * 6;
        ctx.fillStyle = relic.color || '#e879f9';
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(r.x, r.y + bob, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        drawPixelSprite(ctx, 'relic_orb', 'object', r.x - 15, r.y - 15 + bob, 3, false);
      }

      for (const a of sim.afterimages) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.45, a.life * 2.1);
        drawPartyMemberSprite(ctx, a.charId || pState.activeChar || 'hero', a.x - 10, a.y - 6, 3, a.facing < 0, {
          pose: 'jump',
          time: sim.time,
          monsterStage: getMonsterStage(pState),
        });
        ctx.restore();
      }

      // Side-View Hook Points (🪝) & Strike Launch Objects (🔨) & Active Grapple Rope!
      for (const hk of sv.hookPoints || []) {
        ctx.save();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.beginPath();
        ctx.arc(hk.x, hk.y, 18 + Math.sin(sim.time * 6) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(hk.x, hk.y, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = `10px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('🪝 훅(F)', hk.x, hk.y - 14);
        ctx.restore();
      }
      for (const so of sv.strikeObjects || []) {
        ctx.save();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(so.x, so.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.font = `10px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffedd5';
        ctx.fillText('🔨 쳐서 도약(F)', so.x, so.y - 18);
        ctx.restore();
      }
      if (sim.grapple && sim.grapple.isSideView) {
        const sx = sim.px + sim.pw / 2;
        const sy = sim.sideY + sim.sidePh / 2;
        const sag = Math.sin((sim.grapple.timer / Math.max(0.01, sim.grapple.duration)) * Math.PI) * 24;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo((sx + sim.grapple.ax) / 2, (sy + sim.grapple.ay) / 2 + sag, sim.grapple.ax, sim.grapple.ay);
        ctx.stroke();
      }
      for (const fx of sim.blinkFx || []) {
        ctx.save();
        ctx.strokeStyle = fx.color || '#c084fc';
        ctx.globalAlpha = Math.min(1, fx.life * 3);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, Math.max(2, 12 + (0.45 - fx.life) * 55), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const blink = sim.hurtCooldown > 0 && Math.floor(sim.hurtCooldown * 18) % 2 === 0;
      if (!blink) {
        let pose = 'idle';
        let heroExpr = 'determined';
        if (sim.hurtCooldown > 0.45) { pose = 'hurt'; heroExpr = 'hurt'; }
        else if (!sim.grounded) pose = 'jump';
        else if (Math.abs(sim.vx) > 20) {
          const f = Math.floor(sim.animTimer * 10) % 4;
          pose = ['walk1', 'walk2', 'walk3', 'walk2'][f];
        }
        const sideChar = pState.activeChar || 'hero';
        drawPartyMemberSprite(ctx, sideChar, sim.px - 10, sim.sideY - 6, 3, sim.facing < 0, {
          pose,
          scaleX: sim.squashX,
          scaleY: sim.squashY,
          lean: sideChar === 'hero' ? (Math.abs(sim.vx) > 20 ? Math.sign(sim.vx) * 0.09 : 0) : undefined,
          time: sim.time,
          speedRatio: Math.min(1, Math.abs(sim.vx) / 300),
          expr: heroExpr,
          monsterStage: getMonsterStage(pState),
        });
      }

      if (sim.nearbyPrompt) {
        const p = sim.nearbyPrompt;
        ctx.font = `14px ${FONT_8BIT}`;
        const tw = ctx.measureText(p.label).width + 20;
        ctx.fillStyle = 'rgba(7, 9, 20, 0.95)';
        ctx.fillRect(p.x - tw / 2, p.y - 18, tw, 26);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x - tw / 2, p.y - 18, tw, 26);
        ctx.fillStyle = '#bae6fd';
        ctx.textAlign = 'center';
        ctx.fillText(p.label, p.x, p.y);
      }

      ctx.restore();

      // Harmless stylized Error/Glitch scanlines in explore mode when secret ally [ERR-00] is in party!
      if ((pState.party || []).includes('glitch') && Math.sin(sim.time * 7.5) > 0.35) {
        ctx.save();
        for (let g = 0; g < 4; g++) {
          const gy = (Math.floor(sim.time * 65) * 37 + g * 113) % Math.max(200, vh - 40);
          ctx.fillStyle = g % 2 === 0 ? 'rgba(244, 63, 94, 0.12)' : 'rgba(34, 211, 238, 0.12)';
          ctx.fillRect(0, gy, vw, 3 + (g % 2) * 2);
        }
        ctx.restore();
      }
    };

    const renderExplore = (ctx, vw, vh) => {
      const pState = playerStateRef.current;
      const room = TOPDOWN_ROOMS[pState.roomId];
      const sim = roomSimRef.current;
      if (!room) return;

      // Apply 3D-like Vertical Perspective Fold during In-Place Flip!
      ctx.save();
      if (sim.flipSeq) {
        const progress = sim.flipSeq.timer / sim.flipSeq.duration; // 0..1
        const fold = Math.abs(progress - 0.5) * 2; // 1 -> 0 -> 1
        const scaleY = Math.max(0.05, fold);
        ctx.fillStyle = '#05070f';
        ctx.fillRect(0, 0, vw, vh);
        ctx.translate(vw / 2, vh / 2);
        ctx.scale(1 + (1 - scaleY) * 0.06, scaleY);
        ctx.translate(-vw / 2, -vh / 2);
      }

      if (viewModeRef.current === 'sideview') {
        renderSideViewLayer(ctx, room, sim, pState, vw, vh);
      } else {
        renderTopDownLayer(ctx, room, sim, pState, vw, vh);
      }
      ctx.restore();

      // Glowing horizon seam line during perspective flip!
      if (sim.flipSeq) {
        const intensity = 1 - Math.abs(sim.flipSeq.timer / sim.flipSeq.duration - 0.5) * 2;
        ctx.fillStyle = `rgba(56, 189, 248, ${intensity * 0.85})`;
        ctx.fillRect(0, vh / 2 - 4, vw, 8);
        ctx.fillStyle = `rgba(255, 255, 255, ${intensity * 0.9})`;
        ctx.fillRect(0, vh / 2 - 1, vw, 2);
      }

      if (sim.ambushSeq) {
        const t = sim.ambushSeq.timer / sim.ambushSeq.duration;
        if (t > 0.45) {
          const flash = Math.sin(t * 28) > 0 ? (t - 0.45) * 1.4 : (t - 0.45) * 0.6;
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.95, flash)})`;
          ctx.fillRect(0, 0, vw, vh);
        }
      }

      if (sim.trainRideSeq) {
        // ===== 🚂 별빛 차원 급행열차 고속 이동 애니메이션!! =====
        const tr = sim.trainRideSeq;
        const prog = Math.min(1, tr.timer / Math.max(0.01, tr.duration));
        const alpha = prog < 0.18 ? prog / 0.18 : prog > 0.82 ? (1 - prog) / 0.18 : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.fillStyle = '#050819';
        ctx.fillRect(0, 0, vw, vh);
        // Zooming starfield speed-lines!
        for (let s = 0; s < 32; s++) {
          const sx = (((s * 113 - tr.timer * (520 + (s % 4) * 180)) % (vw + 80)) + (vw + 80)) % (vw + 80) - 40;
          const sy = (s * 49) % vh;
          ctx.fillStyle = s % 3 === 0 ? '#fde047' : s % 2 === 0 ? '#38bdf8' : '#e879f9';
          ctx.fillRect(Math.round(sx), Math.round(sy), 18 + (s % 3) * 14, 2);
        }
        // Luminous neon railroad track
        const trackY = Math.round(vh * 0.62);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(0, trackY, vw, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(0, trackY + 8, vw, 2);
        // Pixel Starlight Express Train zooming across screen!
        const trainX = Math.round(-280 + prog * (vw + 560));
        const trainY = trackY - 64 + Math.sin(tr.timer * 24) * 2;
        // Trailing car
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(trainX - 132, trainY + 12, 122, 46);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.strokeRect(trainX - 132, trainY + 12, 122, 46);
        ctx.fillStyle = '#fef08a';
        for (let wIdx = 0; wIdx < 3; wIdx++) ctx.fillRect(trainX - 118 + wIdx * 36, trainY + 22, 22, 16);
        // Engine locomotive
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(trainX, trainY, 148, 58);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(trainX + 10, trainY + 6, 128, 12);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(trainX + 132, trainY + 24, 22, 16);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.strokeRect(trainX, trainY, 148, 58);
        // Wheels
        ctx.fillStyle = '#facc15';
        for (const wx of [-104, -38, 28, 76, 120]) {
          ctx.beginPath();
          ctx.arc(trainX + wx, trackY - 3, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        // Party riding excitedly on the Starlight Express!
        drawHeroWithExpression(ctx, trainX + 34, trainY - 46, 3.1, false, { pose: 'cheer', expr: 'happy', time: tr.timer * 4 });
        // Destination arrival banner
        ctx.fillStyle = 'rgba(7, 10, 24, 0.92)';
        ctx.fillRect(Math.round(vw / 2 - 220), Math.round(vh * 0.28), 440, 48);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.strokeRect(Math.round(vw / 2 - 220), Math.round(vh * 0.28), 440, 48);
        ctx.fillStyle = '#fef08a';
        ctx.font = `bold 16px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillText(`🚂 별빛 차원 열차 이동 중 → ${tr.targetName}`, Math.round(vw / 2), Math.round(vh * 0.28 + 30));
        ctx.restore();
      }

      if (sim.fadeAlpha > 0) {
        ctx.fillStyle = `rgba(5, 7, 15, ${sim.fadeAlpha})`;
        ctx.fillRect(0, 0, vw, vh);
      }
    };

    const renderCutscene = (ctx, vw, vh, time) => {
      const cx = vw / 2;
      const floorY = Math.round(vh * 0.68);
      const lines = CUTSCENES[cutsceneMetaRef.current.key] || CUTSCENES.opening;
      const scene = lines[Math.min(cutsceneIdx, lines.length - 1)] || lines[0];
      const theme = scene.bg.startsWith('park') ? 'park_gate' :
        scene.bg.startsWith('mountain') ? 'mountain_trail' :
        scene.bg.startsWith('hideout') ? 'hideout_throne' : 'bedroom';

      drawRoomBackdrop(ctx, vw, vh, theme, time * 16, time);
      drawPixelTile(ctx, 0, floorY, vw, vh - floorY, 'floor', theme, time);

      const heroPose = scene.heroPose || 'idle';
      const heroExpr = scene.expr || 'normal';
      const cKey = cutsceneMetaRef.current.key;
      const csMonsterStage =
        cKey === 'opening' ? 0 :
        cKey === 'ch1_to_ch2' ? 1 :
        cKey === 'ch2_to_ch3' ? 2 :
        cKey === 'ch3_to_ch4' ? 3 :
        cKey === 'ending_pacifist' && scene.bg === 'living' ? 0 :
        getMonsterStage(playerStateRef.current);

      if (scene.dizzyScene) {
        // ===== 이상한 비밀 엔딩 ①: 제자리 30바퀴 인간 팽이 토네이도 애니메이션!! =====
        const beat = scene.dizzyScene;
        ctx.save();
        if (beat === 'spin' || beat === 'tornado' || beat === 'crash_villain') {
          // Giant spinning tornado funnel rings!
          const tx = beat === 'crash_villain' ? cx + 80 : cx;
          for (let ring = 0; ring < 9; ring++) {
            const ry = floorY - 22 - ring * 24;
            const rw = 24 + ring * 16 + Math.sin(time * 16 + ring) * 8;
            ctx.strokeStyle = ring % 2 === 0 ? '#38bdf8' : '#fde047';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(tx, ry, rw, 10, 0, time * 14 + ring, time * 14 + ring + Math.PI * 1.5);
            ctx.stroke();
          }
          // Hero spinning wildly inside tornado!
          const spinFlip = Math.floor(time * 18) % 2 === 0;
          drawHeroWithExpression(ctx, tx - 40, floorY - 140 + Math.sin(time * 12) * 18, 5, spinFlip, { pose: 'fly', expr: 'shock', time });
          if (beat === 'tornado') {
            drawPartyMemberSprite(ctx, 'mage', tx - 140, floorY - 180 + Math.cos(time * 10) * 20, 4.2, false, { pose: 'jump', time });
            drawPartyMemberSprite(ctx, 'archer', tx + 75, floorY - 170 + Math.sin(time * 10) * 20, 4.2, true, { pose: 'jump', time });
          }
          if (beat === 'crash_villain') {
            drawPixelSprite(ctx, 'villain', 'villain', cx + 165, floorY - 125 + Math.sin(time * 22) * 10, 5.2, true, { rotation: Math.sin(time * 14) * 0.45 });
          }
        } else {
          // Dizzy happy reunion at home with Mom!
          drawPixelSprite(ctx, 'mom', 'mom', cx + 85, floorY - 94, 5.2, true);
          drawHeroWithExpression(ctx, cx - 80, floorY - 94, 5.2, false, { pose: 'cheer', expr: 'happy', time, monsterStage: 0 });
          for (let s = 0; s < 4; s++) {
            const a = time * 6 + (s * Math.PI) / 2;
            ctx.fillStyle = s % 2 === 0 ? '#fde047' : '#38bdf8';
            ctx.fillRect(Math.round(cx - 40 + Math.cos(a) * 34), Math.round(floorY - 115 + Math.sin(a) * 9), 5, 5);
          }
        }
        ctx.textAlign = 'center';
        ctx.font = `bold 22px ${FONT_8BIT}`;
        ctx.fillStyle = '#fde047';
        ctx.fillText('🌀 SECRET ENDING : 인간 팽이 토네이도 (30바퀴!!)', cx, Math.max(132, Math.round(vh * 0.19)));
        ctx.restore();
      } else if (scene.hoverboardScene) {
        // ===== 이상한 비밀 엔딩 ②: 상점 실내 호버보드 20회 — 전 우주 배달왕 애니메이션!! =====
        const beat = scene.hoverboardScene;
        ctx.save();
        const zoomX = beat === 'deliver' || beat === 'villain_package' ? ((time * 340) % (vw + 160)) - 80 : cx - 40 + Math.sin(time * 8) * 32;
        const boardY = floorY - 30 + Math.sin(time * 12) * 6;
        // Glowing rocket hoverboard!
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(Math.round(zoomX - 38), Math.round(boardY), 76, 12);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(Math.round(zoomX - 24), Math.round(boardY + 2), 48, 5);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(zoomX - 38), Math.round(boardY), 76, 12);
        drawHeroWithExpression(ctx, zoomX - 38, boardY - 82, 4.8, false, { pose: 'cheer', expr: 'happy', time, monsterStage: 0 });
        // Floating delivery package box!
        ctx.fillStyle = '#d97706';
        ctx.fillRect(Math.round(zoomX + 26), Math.round(boardY - 46), 34, 30);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(zoomX + 26), Math.round(boardY - 46), 34, 30);
        ctx.font = `10px ${FONT_8BIT}`;
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText('📦 특급', Math.round(zoomX + 43), Math.round(boardY - 27));
        if (beat === 'shop_spam' || beat === 'hire') {
          drawPixelSprite(ctx, 'shopkeeper', 'shopkeeper', cx + 115, floorY - 96, 5.2, true);
        } else if (beat === 'villain_package') {
          drawPixelSprite(ctx, 'villain', 'villain', cx + 150, floorY - 104, 5.2, true);
        } else if (beat === 'finish') {
          drawPixelSprite(ctx, 'mom', 'mom', cx + 110, floorY - 94, 5.2, true);
        }
        ctx.font = `bold 22px ${FONT_8BIT}`;
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('🛹 SECRET ENDING : 전 우주 호버보드 배달왕!!', cx, Math.max(132, Math.round(vh * 0.19)));
        ctx.restore();
      } else if (scene.error404Scene) {
        // ===== 비밀 엔딩: ERROR 404 — WORLD NOT FOUND 글리치 붕괴 애니메이션!! =====
        const beat = scene.error404Scene;
        const isNotFound = beat === 'not_found';
        ctx.save();
        if (beat === 'crash' || beat === 'shatter') {
          ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
        }
        // Glitching 404 terminal / pure white void backdrop
        ctx.fillStyle = isNotFound ? '#0a0f1f' : beat === 'crash' ? '#041226' : '#080412';
        ctx.fillRect(0, 0, vw, vh);
        // Falling matrix "ERROR 404" code rain
        ctx.font = `12px ${FONT_8BIT}`;
        for (let col = 0; col < 16; col++) {
          const rx = Math.round(((col + 0.5) / 16) * vw);
          const ry = Math.round(((time * (85 + (col % 4) * 28) + col * 73) % (vh + 60)) - 30);
          ctx.fillStyle = col % 3 === 0 ? 'rgba(244, 63, 94, 0.36)' : 'rgba(74, 222, 128, 0.28)';
          ctx.fillText(col % 2 === 0 ? 'ERROR' : '404', rx, ry);
        }
        // Giant glowing "HTTP 404 NOT FOUND" glitch header
        const headY = Math.max(138, Math.round(vh * 0.2));
        ctx.textAlign = 'center';
        ctx.font = `bold 30px ${FONT_8BIT}`;
        ctx.fillStyle = Math.floor(time * 10) % 2 === 0 ? '#f43f5e' : '#38bdf8';
        ctx.fillText('HTTP 404 : WORLD NOT FOUND', cx + (beat === 'crash' ? Math.sin(time * 35) * 4 : 0), headY);
        ctx.font = `13px ${FONT_8BIT}`;
        ctx.fillStyle = '#4ade80';
        ctx.fillText('> ERROR_LOG_OVERFLOW: 404 / 404 — SYSTEM LOCK BYPASSED!', cx, headY + 26);

        if (beat === 'crash' || beat === 'shatter') {
          // Cracking Hero Exclusion Dome + glitching frozen boss!
          drawPixelSprite(ctx, 'omega_villain', 'omega_villain', cx + 120, floorY - 170, 5.5, false, {
            tintWhite: Math.floor(time * 16) % 2 === 0,
          });
          drawHeroWithExpression(ctx, cx - 160, floorY - 90, 5.2, false, { pose: 'shock', expr: 'shock', time, monsterStage: csMonsterStage });
          ctx.strokeStyle = beat === 'shatter' ? '#fde047' : '#e879f9';
          ctx.lineWidth = 3;
          ctx.setLineDash(beat === 'shatter' ? [12, 10] : [6, 4]);
          ctx.beginPath();
          ctx.arc(cx - 118, floorY - 50, beat === 'shatter' ? 76 + Math.sin(time * 24) * 10 : 62, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          // Hero breaks free & reunites with Ryuna, Kai, and Mom in the 404 freedom void!
          const hop = Math.abs(Math.sin(time * 7)) * 22;
          drawPartyMemberSprite(ctx, 'mage', cx - 175, floorY - 96 - hop * 0.6, 4.8, false, { pose: 'cheer', time, expr: 'happy' });
          drawHeroWithExpression(ctx, cx - 50, floorY - 96 - hop, 5.2, false, { pose: 'cheer', time, expr: 'happy', monsterStage: 0 });
          drawPartyMemberSprite(ctx, 'archer', cx + 80, floorY - 96 - hop * 0.7, 4.8, true, { pose: 'cheer', time, expr: 'happy' });
          if (isNotFound) {
            drawPixelSprite(ctx, 'mom', 'mom', cx + 195, floorY - 94, 5.0, true);
          }
        }
        ctx.restore();
      } else if (scene.reunionScene) {
        // ===== 엔딩 피날레: 서로 떨어짐(split) -> 홀로 남음(alone) -> 서로 부름(calling) -> 마지막 재회(reunite) -> 세계 리셋(reset)! =====
        const beat = scene.reunionScene;
        const hasGlitch = (playerStateRef.current?.party || []).includes('glitch');
        ctx.save();
        if (beat === 'split') {
          // Deep starry void with a glowing dimensional crack tearing characters apart!
          const g = ctx.createLinearGradient(0, 0, 0, vh);
          g.addColorStop(0, '#070418');
          g.addColorStop(1, '#1e1038');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, vw, vh);
          const drift = Math.min(1, (time % 6) / 2.2);
          const spread = 95 + drift * 150;
          // Glowing dimensional rift bolts down the center
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx, 20);
          ctx.lineTo(cx - 24, vh * 0.25);
          ctx.lineTo(cx + 22, vh * 0.45);
          ctx.lineTo(cx - 18, vh * 0.68);
          ctx.lineTo(cx + 10, vh - 120);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          // Drifting shards carrying Ryuna (left), Hero (center-down), Kai (right)
          const drawShardChar = (sx, sy, col, drawFn, label) => {
            ctx.save();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(sx, sy, 52, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            drawFn(sx - 28, sy - 34);
            ctx.fillStyle = col;
            ctx.font = `11px ${FONT_8BIT}`;
            ctx.textAlign = 'center';
            ctx.fillText(label, sx, sy + 68);
            ctx.restore();
          };
          drawShardChar(cx - spread, floorY - 128 + Math.sin(time * 4) * 8, '#c084fc', (x0, y0) => {
            drawPartyMemberSprite(ctx, 'mage', x0, y0, 3.6, false, { pose: 'jump', time, expr: 'shock' });
          }, '류나');
          drawShardChar(cx, floorY - 76 + Math.cos(time * 4.5) * 6, '#38bdf8', (x0, y0) => {
            drawHeroWithExpression(ctx, x0, y0, 3.6, false, { pose: 'shock', expr: 'shock', time, monsterStage: 0 });
          }, '리키');
          drawShardChar(cx + spread, floorY - 128 - Math.sin(time * 4) * 8, '#34d399', (x0, y0) => {
            drawPartyMemberSprite(ctx, 'archer', x0, y0, 3.6, true, { pose: 'jump', time, expr: 'shock' });
          }, '카이');
          if (hasGlitch) {
            drawShardChar(cx + spread * 0.55, floorY - 220, '#f43f5e', (x0, y0) => {
              drawPartyMemberSprite(ctx, 'glitch', x0, y0, 3.2, false, { pose: 'idle', time });
            }, 'ERR-00');
          }
        } else if (beat === 'alone' || beat === 'calling') {
          // 3 Separate Framed Worlds (Triptych) — alone in different worlds, then golden ribbons connect & shatter the walls!
          ctx.fillStyle = '#05060f';
          ctx.fillRect(0, 0, vw, vh);
          const panelW = Math.min(250, Math.floor((vw - 120) / 3));
          const panelH = Math.min(230, Math.floor(vh * 0.44));
          const gap = 22;
          const startX = Math.round(cx - (panelW * 3 + gap * 2) / 2);
          const py0 = Math.round(Math.max(66, floorY - panelH - 22));
          const panels = [
            { title: '🏠 리키 · 조용한 방', bg: '#111827', border: '#38bdf8', char: 'hero' },
            { title: '🌙 류나 · 별빛 다락방', bg: '#1e1038', border: '#c084fc', char: 'mage' },
            { title: '🪞 카이 · 거울 호수', bg: '#062c2b', border: '#34d399', char: 'archer' },
          ];
          panels.forEach((p, idx) => {
            const px0 = startX + idx * (panelW + gap);
            ctx.fillStyle = p.bg;
            ctx.fillRect(px0, py0, panelW, panelH);
            ctx.strokeStyle = beat === 'calling' ? '#fde047' : p.border;
            ctx.lineWidth = beat === 'calling' ? 3.5 : 2.5;
            ctx.strokeRect(px0, py0, panelW, panelH);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = `11px ${FONT_8BIT}`;
            ctx.textAlign = 'center';
            ctx.fillText(p.title, px0 + panelW / 2, py0 + 20);
            const charX = px0 + panelW / 2 - 28;
            const charY = py0 + panelH - 96;
            if (p.char === 'hero') {
              drawHeroWithExpression(ctx, charX, charY, 3.8, false, {
                pose: beat === 'calling' ? 'jump' : 'idle',
                expr: beat === 'calling' ? 'determined' : 'hurt',
                time,
                monsterStage: 0,
              });
            } else {
              drawPartyMemberSprite(ctx, p.char, charX, charY, 3.8, idx === 2, {
                pose: beat === 'calling' ? 'cheer' : 'idle',
                expr: beat === 'calling' ? 'happy' : 'hurt',
                time,
              });
            }
          });
          if (beat === 'calling') {
            // Luminous golden starlight ribbons bridging all 3 separated panels into one center glow!
            const midY = py0 + panelH * 0.55;
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(startX + panelW / 2, midY);
            ctx.quadraticCurveTo(cx, midY - 45 + Math.sin(time * 9) * 14, startX + panelW * 2.5 + gap * 2, midY);
            ctx.stroke();
            ctx.fillStyle = `rgba(253, 224, 71, ${0.35 + Math.sin(time * 10) * 0.15})`;
            ctx.beginPath();
            ctx.arc(cx, midY - 12, 42 + Math.sin(time * 12) * 8, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (beat === 'reunite') {
          // Warm Golden Sunrise Reunion — Everyone back together side-by-side cheering!
          const g = ctx.createLinearGradient(0, 0, 0, vh);
          g.addColorStop(0, '#312e81');
          g.addColorStop(0.55, '#c084fc');
          g.addColorStop(1, '#fde68a');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, vw, vh);
          // Radiant golden sunrise halo behind the reunited group
          ctx.fillStyle = `rgba(254, 240, 138, ${0.36 + Math.sin(time * 5) * 0.1})`;
          ctx.beginPath();
          ctx.arc(cx, floorY - 95, 165 + Math.sin(time * 4) * 10, 0, Math.PI * 2);
          ctx.fill();
          for (let i = 0; i < 24; i++) {
            const sx = ((i * 89 + time * 42) % vw);
            const sy = ((i * 53 - time * 35 + vh) % (vh - 120));
            ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#ffffff';
            ctx.fillRect(Math.round(sx), Math.round(sy), 4, 4);
          }
          const hop = Math.abs(Math.sin(time * 6.5)) * 18;
          drawPartyMemberSprite(ctx, 'mage', cx - 155, floorY - 92 - hop * 0.7, 4.6, false, { pose: 'cheer', expr: 'happy', time });
          drawHeroWithExpression(ctx, cx - 55, floorY - 96 - hop, 5.0, false, { pose: 'cheer', expr: 'happy', time, monsterStage: 0 });
          drawPartyMemberSprite(ctx, 'archer', cx + 48, floorY - 92 - hop * 0.8, 4.6, true, { pose: 'cheer', expr: 'happy', time });
          drawPixelSprite(ctx, 'mom', 'mom', cx + 145, floorY - 92 - hop * 0.4, 4.8, true);
          if (hasGlitch) {
            drawPartyMemberSprite(ctx, 'glitch', cx - 235, floorY - 88 - hop * 0.5, 4.0, false, { pose: 'cheer', time });
          }
          ctx.fillStyle = '#fef08a';
          ctx.font = `bold 18px ${FONT_8BIT}`;
          ctx.textAlign = 'center';
          ctx.fillText('✨ 마침내 모두가 다시 함께 만났다!! ✨', cx, Math.max(76, floorY - 210));
        } else if (beat === 'reset') {
          // Brilliant Pure-White & Golden Timeline Rewind — Reunited Friends Together Right Before World Reset!
          const g = ctx.createRadialGradient(cx, vh * 0.42, 20, cx, vh * 0.42, Math.max(vw, vh) * 0.72);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.55, '#fef9c3');
          g.addColorStop(1, '#bae6fd');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, vw, vh);
          for (let r = 0; r < 4; r++) {
            const rad = ((time * 130 + r * 95) % 380) + 24;
            ctx.strokeStyle = `rgba(14, 165, 233, ${Math.max(0.08, 0.7 - rad / 420)})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, vh * 0.42, rad, 0, Math.PI * 2);
            ctx.stroke();
          }
          // Everyone reunited side by side in the warm light right before the world resets!
          ctx.save();
          ctx.globalAlpha = 0.88;
          drawPartyMemberSprite(ctx, 'mage', cx - 135, floorY - 82, 4.0, false, { pose: 'cheer', expr: 'happy', time });
          drawHeroWithExpression(ctx, cx - 45, floorY - 86, 4.3, false, { pose: 'cheer', expr: 'happy', time, monsterStage: 0 });
          drawPartyMemberSprite(ctx, 'archer', cx + 42, floorY - 82, 4.0, true, { pose: 'cheer', expr: 'happy', time });
          drawPixelSprite(ctx, 'mom', 'mom', cx + 125, floorY - 82, 4.2, true);
          if (hasGlitch) {
            drawPartyMemberSprite(ctx, 'glitch', cx - 210, floorY - 78, 3.6, false, { pose: 'cheer', time });
          }
          ctx.restore();
          ctx.fillStyle = '#0f172a';
          ctx.font = `bold 30px ${FONT_8BIT}`;
          ctx.textAlign = 'center';
          ctx.fillText('↺ WORLD RESET', cx, Math.max(82, vh * 0.24));
          ctx.font = `13px ${FONT_8BIT}`;
          ctx.fillStyle = '#0369a1';
          ctx.fillText('다시 만난 모두의 기억을 안고 이야기가 처음으로 되돌아갑니다...', cx, Math.max(112, vh * 0.24 + 30));
        }
        ctx.restore();
      } else if (scene.absorbScene) {
        // ===== 노말 루트: 괴한이 [마력]을 전부 흡수하고 [오메가 마력 괴한]으로 변이하는 연출!! =====
        const beat = scene.absorbScene;
        const shakeAmp = beat === 'suck' ? 8 : beat === 'mutate' ? 14 : beat === 'omega' ? 4 : 0;
        ctx.save();
        if (shakeAmp > 0) {
          ctx.translate((Math.random() - 0.5) * shakeAmp, (Math.random() - 0.5) * shakeAmp);
        }

        // Eerie dark void pulsing background
        ctx.fillStyle = beat === 'omega' || beat === 'mutate' ? 'rgba(6, 2, 12, 0.78)' : 'rgba(12, 4, 24, 0.52)';
        ctx.fillRect(0, 0, vw, vh);

        const villainX = cx + 115;
        const villainY = floorY - 120;
        const manaX = cx - 45;
        const manaY = floorY - 195 + Math.sin(time * 4) * 8;

        // Hero & party watching in shock on the far left
        drawHeroWithExpression(ctx, cx - 285, floorY - 78, 4.4, false, {
          pose: heroPose,
          expr: heroExpr,
          time,
          monsterStage: csMonsterStage,
        });

        if (beat === 'appear' || beat === 'grab' || beat === 'suck') {
          // Draw Mana Entity (shrinking & flickering as it gets sucked into the Villain!)
          const suckShrink = beat === 'suck' ? 0.58 + Math.sin(time * 18) * 0.1 : 1;
          const manaDrawX = beat === 'suck' ? manaX + (villainX - manaX) * 0.42 : manaX;
          const manaDrawY = beat === 'suck' ? manaY + 34 : manaY;
          const mScale = 4.6 * suckShrink;
          const mPx = 24 * mScale;
          drawEnemyBattleFx(ctx, 'mana_entity', manaDrawX, manaDrawY, mPx, time, beat === 'appear');
          drawPixelSprite(ctx, 'mana_entity', 'mana_entity', manaDrawX - mPx / 2, manaDrawY - mPx / 2, mScale, false);

          // Draw Villain grabbing/absorbing Mana
          const vScale = beat === 'suck' ? 6.2 + Math.sin(time * 15) * 0.35 : 5.2;
          const vPx = 16 * vScale;
          drawEnemyBattleFx(ctx, 'villain', villainX, villainY, vPx, time, true);
          drawPixelSprite(ctx, 'villain', 'villain', villainX - vPx / 2, villainY - vPx / 2, vScale, true);

          if (beat === 'grab' || beat === 'suck') {
            // Writhing shadow-vine tendrils latching onto Mana!
            for (let t = 0; t < 4; t++) {
              ctx.strokeStyle = t % 2 === 0 ? '#9333ea' : '#e11d48';
              ctx.lineWidth = beat === 'suck' ? 6 : 4;
              ctx.beginPath();
              ctx.moveTo(villainX - 18, villainY + (t - 1.5) * 16);
              ctx.quadraticCurveTo(
                (villainX + manaDrawX) / 2,
                (villainY + manaDrawY) / 2 + Math.sin(time * 12 + t * 1.7) * 38,
                manaDrawX,
                manaDrawY + (t - 1.5) * 10
              );
              ctx.stroke();
            }
          }

          if (beat === 'suck') {
            // Intense rainbow-violet Mana vortex streams pouring into Villain!
            const streamCols = ['#38bdf8', '#fb923c', '#3b82f6', '#c084fc', '#4ade80', '#fde047'];
            for (let i = 0; i < 24; i++) {
              const prog = ((time * 1.85 + i / 24) % 1);
              const px = manaDrawX + (villainX - manaDrawX) * prog + Math.sin(prog * Math.PI * 3 + i) * 26 * (1 - prog);
              const py = manaDrawY + (villainY - manaDrawY) * prog + Math.cos(prog * Math.PI * 3 + i) * 26 * (1 - prog);
              ctx.fillStyle = streamCols[i % streamCols.length];
              ctx.beginPath();
              ctx.arc(px, py, 6 + (1 - prog) * 5, 0, Math.PI * 2);
              ctx.fill();
            }
            // Pulsing overload ring around Villain
            ctx.strokeStyle = `hsla(${(time * 260) % 360}, 95%, 65%, 0.85)`;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(villainX, villainY, 62 + Math.sin(time * 22) * 18, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else {
          // 'mutate' or 'omega': Giant grotesque Omega Villain towering center-right with CRT glitch scanlines!
          const oX = cx + 45;
          const oY = floorY - 155 + Math.sin(time * 3.6) * 8;
          const oScale = beat === 'omega' ? 7.8 : 6.8 + Math.sin(time * 24) * 0.6;
          const oPx = 24 * oScale;
          drawEnemyBattleFx(ctx, 'omega_villain', oX, oY, oPx, time, true);
          drawPixelSprite(ctx, 'omega_villain', 'omega_villain', oX - oPx / 2, oY - oPx / 2, oScale, false, {
            tintWhite: beat === 'mutate' && Math.floor(time * 18) % 3 === 0,
          });
          // Creepy CRT static glitch strips across screen!
          for (let g = 0; g < (beat === 'mutate' ? 14 : 6); g++) {
            const gy = ((time * 170 + g * 53) % vh);
            ctx.fillStyle = g % 2 === 0 ? 'rgba(34, 197, 94, 0.24)' : 'rgba(225, 29, 72, 0.26)';
            ctx.fillRect(0, Math.round(gy), vw, beat === 'mutate' ? 8 : 3);
          }
          // Giant red-neon warning header
          ctx.font = `bold 18px ${FONT_8BIT}`;
          ctx.textAlign = 'center';
          ctx.fillStyle = Math.floor(time * 8) % 2 === 0 ? '#f43f5e' : '#fde047';
          ctx.fillText(
            beat === 'mutate' ? '⚠️ WARNING: ALL MANA ABSORBED — UI DESTROYED!!' : '📺 Ω-MANA · 오메가 마력 괴한 각성!!',
            cx,
            Math.max(125, Math.round(vh * 0.16))
          );
        }
        ctx.restore();
      } else if (scene.partyCheer) {
        // ===== 3인 다같이 강해지는 걸 기뻐하는 파워업 환호 애니메이션!! =====
        const beat = scene.partyCheer;
        const trioScale = Math.max(3.8, Math.min(5.4, vw / 215));
        const spread = Math.min(185, Math.round(vw * 0.17));
        const gatherT = beat === 'gather' ? Math.min(1, (time * 1.35) % 2.4) : 1;
        const easeGather = 1 - Math.pow(1 - Math.min(1, gatherT), 3);
        const sideOffset = spread + (1 - easeGather) * 95;

        // 1. Expanding golden power-up energy shockwaves behind the trio!
        ctx.save();
        for (let ring = 0; ring < 3; ring++) {
          const prog = ((time * 0.85 + ring * 0.33) % 1);
          ctx.strokeStyle = ring === 0 ? 'rgba(250, 204, 21, 0.55)' : ring === 1 ? 'rgba(192, 132, 252, 0.48)' : 'rgba(52, 211, 153, 0.48)';
          ctx.lineWidth = Math.max(1.5, (1 - prog) * 6);
          ctx.globalAlpha = 1 - prog;
          ctx.beginPath();
          ctx.arc(cx, floorY - 82, 36 + prog * 210, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // 2. Luminous vertical POWER-UP aura pillars — ONLY for companions actually in the party!
        const activePartySet = new Set(playerStateRef.current?.party || ['hero']);
        const allTrioSpecs = [
          {
            id: 'mage',
            x: cx - sideOffset,
            flip: false,
            pillar: 'rgba(192, 132, 252, 0.28)',
            rim: '#e879f9',
            phase: 0.7,
            bubble: beat === 'fireworks' ? '우리 셋 최고!! ✨' : beat === 'aura' ? '마력 UP!! ✨' : '별빛이 넘쳐!! ✨',
          },
          {
            id: 'hero',
            x: cx,
            flip: false,
            pillar: 'rgba(251, 191, 36, 0.32)',
            rim: '#fde047',
            phase: 0,
            bubble: beat === 'fireworks' ? '예쓰!! 무적이야!! 🔥' : beat === 'jump' ? '진짜 세졌어!! 🔥' : '힘이 솟아올라!! 🔥',
          },
          {
            id: 'archer',
            x: cx + sideOffset,
            flip: true,
            pillar: 'rgba(52, 211, 153, 0.28)',
            rim: '#6ee7b7',
            phase: 1.4,
            bubble: beat === 'fireworks' ? '끝까지 가자!! 🏹' : beat === 'jump' ? '활빛 2배!! 🏹' : '완벽한 호흡!! 🏹',
          },
        ];
        const trioSpecs = allTrioSpecs.filter((m) => activePartySet.has(m.id));

        for (const m of trioSpecs) {
          const pulseW = 54 + Math.sin(time * 9 + m.phase) * 8;
          ctx.save();
          ctx.fillStyle = m.pillar;
          ctx.fillRect(Math.round(m.x - pulseW / 2), 24, Math.round(pulseW), floorY - 24);
          // Rising power-up sparkles inside each pillar!
          for (let s = 0; s < 5; s++) {
            const sy = floorY - 12 - (((time * 120 + s * 58 + m.phase * 40) % Math.max(120, floorY - 40)));
            const sx = m.x + Math.sin(time * 7 + s * 1.7 + m.phase) * (pulseW * 0.45);
            ctx.fillStyle = s % 2 === 0 ? m.rim : '#ffffff';
            ctx.fillRect(Math.round(sx), Math.round(sy), 4, 4);
          }
          ctx.restore();

          // Ground shadow + glowing power ring under each character
          const hopWave = Math.abs(Math.sin(time * (beat === 'fireworks' || beat === 'jump' ? 7.6 : 5.4) + m.phase));
          const jumpH = (beat === 'fireworks' || beat === 'jump' ? 38 : 22) * hopWave;
          ctx.save();
          ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
          ctx.beginPath();
          ctx.ellipse(m.x, floorY + 2, 30 - jumpH * 0.22, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = m.rim;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(m.x, floorY + 2, 34 + Math.sin(time * 8 + m.phase) * 4, 11, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Synchronized happy jumping/cheering sprite!
          const charPose = hopWave > 0.45 ? 'jump' : 'cheer';
          const spriteW = 16 * trioScale;
          const spriteH = 16 * trioScale;
          drawPartyMemberSprite(
            ctx,
            m.id,
            Math.round(m.x - spriteW / 2),
            Math.round(floorY - spriteH - jumpH),
            trioScale,
            m.flip,
            {
              pose: charPose,
              time: time + m.phase,
              speedRatio: 0.75,
              expr: 'happy',
              monsterStage: csMonsterStage,
            }
          );

          // Bouncing joyful pixel speech/emote bubble above each character!
          const bubY = Math.round(floorY - spriteH - jumpH - 26 + Math.sin(time * 9 + m.phase) * 3);
          ctx.save();
          ctx.font = `12px ${FONT_8BIT}`;
          const tw = ctx.measureText(m.bubble).width + 18;
          ctx.fillStyle = 'rgba(7, 10, 24, 0.92)';
          ctx.fillRect(Math.round(m.x - tw / 2), bubY - 18, Math.round(tw), 24);
          ctx.strokeStyle = m.rim;
          ctx.lineWidth = 2;
          ctx.strokeRect(Math.round(m.x - tw / 2), bubY - 18, Math.round(tw), 24);
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(m.bubble, Math.round(m.x), bubY - 2);
          ctx.restore();
        }

        // 3. Top Glowing Celebration Banner & 36 Colorful Rising Confetti + Gold Stars!
        const confettiCols = ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
        ctx.save();
        for (let i = 0; i < 36; i++) {
          const px = ((i * 73 + Math.sin(time * 2.4 + i) * 38) % vw + vw) % vw;
          const py = ((floorY + 30 - ((time * (62 + (i % 4) * 20) + i * 47) % (floorY + 60))) + (floorY + 60)) % (floorY + 60);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(time * (4 + (i % 3)) + i);
          ctx.fillStyle = confettiCols[i % confettiCols.length];
          ctx.fillRect(-4, -2.5, 8, 5);
          ctx.restore();
        }
        const bannerW = Math.min(390, vw - 48);
        const bannerY = Math.max(146, Math.round(vh * 0.21)) + Math.sin(time * 6) * 3;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(Math.round(cx - bannerW / 2), Math.round(bannerY), bannerW, 34);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.strokeRect(Math.round(cx - bannerW / 2), Math.round(bannerY), bannerW, 34);
        ctx.fillStyle = '#fef08a';
        ctx.font = `15px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillText('✨ 3인 동시 POWER UP!! 다 같이 강해졌다!! ★', Math.round(cx), Math.round(bannerY + 23));
        ctx.restore();
      } else if (scene.ryunaTutorial) {
        // ===== 류나의 상세 튜토리얼 강의 스테이지! =====
        const tutScale = Math.max(4.0, Math.min(5.2, vw / 220));
        const ryunaX = cx + 88;
        const heroX = cx - 96;
        const floatY = -8 + Math.sin(time * 5.2) * 8;

        // Starlight lecture aura behind Ryuna
        ctx.save();
        ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
        ctx.beginPath();
        ctx.arc(ryunaX, floorY - 68, 84 + Math.sin(time * 6) * 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.7)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(ryunaX, floorY + 2, 42, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Hero listening & reacting eagerly on the left, Ryuna teaching on the right!
        const heroHop = heroPose === 'jump' ? -Math.abs(Math.sin(time * 6.5)) * 24 : 0;
        const spriteW = 16 * tutScale;
        const spriteH = 16 * tutScale;
        drawPartyMemberSprite(ctx, 'hero', Math.round(heroX - spriteW / 2), Math.round(floorY - spriteH + heroHop), tutScale, false, {
          pose: heroPose,
          time,
          speedRatio: 0.4,
          expr: 'happy',
          monsterStage: csMonsterStage,
        });
        drawPartyMemberSprite(ctx, 'mage', Math.round(ryunaX - spriteW / 2), Math.round(floorY - spriteH + floatY), tutScale, true, {
          pose: 'jump',
          time,
          speedRatio: 0.6,
          expr: 'happy',
          monsterStage: 0,
        });

        // Floating topic badge right under top HUD!
        const topicMap = {
          basics: '📖 STEP 1 · 이동(WASD) · 달리기(CapsLock/R) · 상호작용(Enter)',
          abilities: '📖 STEP 2 · 교체(Q / 1·2·3) · 각자 고유 능력(F)',
          gimmicks: '📖 STEP 3 · 프리즘 시점 전환 · 파랑/주황 레이저 · 점프 기믹',
          battle: '📖 STEP 4 · 파티원별 개별 행동 예약 · 챕터별 1스킬 습득',
          synergy: '📖 STEP 5 · 같은 턴 스킬 조합 시너지 발견 · 4종 회피 · 자비',
          finish: '📖 STEP 6 · 🏪 신비한 상점 공간 · 다른 비밀 맵 동료 찾기!',
        };
        const topicText = topicMap[scene.ryunaTutorial] || '📖 류나의 상세 튜토리얼';
        const bW = Math.min(540, vw - 44);
        const bY = Math.max(146, Math.round(vh * 0.21));
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.fillRect(Math.round(cx - bW / 2), bY, bW, 34);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 3;
        ctx.strokeRect(Math.round(cx - bW / 2), bY, bW, 34);
        ctx.fillStyle = '#f0abfc';
        ctx.font = `14px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillText(topicText, Math.round(cx), bY + 22);
        ctx.restore();
      } else if (scene.bg === 'living_danger' || scene.bg === 'living_flash') {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.3)';
        ctx.beginPath();
        ctx.arc(cx + 140, floorY - 105, 105 + Math.sin(time * 8) * 16, 0, Math.PI * 2);
        ctx.fill();
        const villainBob = Math.sin(time * 9) * 5;
        drawPixelSprite(ctx, 'villain', 'villain', cx + 150, floorY - 130 + villainBob, 5.5, true, {
          scaleX: 1 + Math.sin(time * 9) * 0.05,
          scaleY: 1 - Math.sin(time * 9) * 0.04,
        });
        const momShake = Math.sin(time * 28) * 3;
        drawPixelSprite(ctx, 'mom', 'mom', cx + 45 + momShake, floorY - 120 + Math.sin(time * 7) * 5, 5, false);
        drawHeroWithExpression(ctx, cx - 220, floorY - 88, 5.5, false, {
          pose: heroPose, time, expr: heroPose === 'shock' ? 'shock' : 'hurt', monsterStage: csMonsterStage,
        });
      } else if (scene.bg === 'hideout_miracle') {
        ctx.fillStyle = `rgba(250, 204, 21, ${0.32 + Math.sin(time * 9) * 0.14})`;
        ctx.beginPath();
        ctx.arc(cx, floorY - 110, 140 + Math.sin(time * 7) * 20, 0, Math.PI * 2);
        ctx.fill();
        drawHeroWithExpression(ctx, cx - 44, floorY - 135 + Math.sin(time * 6) * 8, 5.5, false, {
          pose: 'fly', time, speedRatio: 1, expr: 'happy', monsterStage: csMonsterStage,
        });
      } else if (scene.bg === 'bedroom_weapon') {
        drawHeroWithExpression(ctx, cx - 72, floorY - 96, 6, false, { pose: 'cheer', time, expr: 'happy', monsterStage: csMonsterStage });
        drawPixelSprite(ctx, 'doldoli', 'hero', cx + 52, floorY - 130 + Math.sin(time * 5) * 6, 5.5, false);
      } else if (scene.bg === 'living') {
        drawPixelSprite(ctx, 'mom', 'mom', cx + 60, floorY - 88, 5.5, true, { scaleY: 1 + Math.sin(time * 3) * 0.03 });
        drawHeroWithExpression(ctx, cx - 140, floorY - 88, 5.5, false, { pose: 'idle', time, expr: 'normal', monsterStage: csMonsterStage });
      } else {
        const leapY = heroPose === 'jump' ? -Math.abs(Math.sin(time * 6)) * 22 : 0;
        drawHeroWithExpression(ctx, cx - 48, floorY - 96 + leapY, 6, false, {
          pose: heroPose, time, speedRatio: heroPose === 'jump' ? 0.9 : 0.2, expr: heroExpr, monsterStage: csMonsterStage,
        });
      }
    };

    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const canvas = canvasRef.current;
      const stageEl = stageRef.current;
      if (canvas && stageEl) {
        const rect = stageEl.getBoundingClientRect();
        const rw = Math.max(320, Math.round(rect.width));
        const rh = Math.max(240, Math.round(rect.height));
        if (canvas.width !== rw || canvas.height !== rh) {
          canvas.width = rw;
          canvas.height = rh;
          viewRef.current.w = rw;
          viewRef.current.h = rh;
          syncBattleBoxSize(rw, rh);
        }
      }
      const ctx = canvas ? canvas.getContext('2d') : null;
      const mode = screenRef.current;
      const vw = viewRef.current.w;
      const vh = viewRef.current.h;

      try {
        if (mode === 'explore' && !menuOpenRef.current && !shopOpenRef.current && !adminWarpOpenRef.current && !transportOpenRef.current && !jukeboxOpenRef.current && !tvShowOpenRef.current && !modalDialogRef.current && !bossIntroRef.current) {
          stepExplore(dt);
        } else if (mode === 'jump3d' && jump3dRef.current) {
          updateJump3D(jump3dRef.current, keysRef.current, justPressedRef.current, dt, playerStateRef.current, {
            onToast: (m) => showToast(m, 2600),
            onStar: () => {
              const p = playerStateRef.current;
              p.gold = (p.gold || 0) + 25;
              p.tp = Math.min(100, (p.tp || 0) + 15);
              syncHud();
              showToast('⭐ 3D 별빛 크리스탈 획득!! (+25G · 마력 +15%)', 2000);
            },
            onGoal: (course) => {
              const p = playerStateRef.current;
              p.gold = (p.gold || 0) + (course.rewardGold || 180);
              if (course.rewardItem) {
                p.inventory[course.rewardItem] = (p.inventory[course.rewardItem] || 0) + 1;
              }
              saveGame(p);
              setHasSave(true);
              setJump3dCleared(true);
              syncHud();
              const rwName = CONSUMABLES[course.rewardItem]?.name || '보상 아이템';
              showToast(`🏆 3D 점프맵 클리어!! +${course.rewardGold}G & [${rwName}] 획득!!`, 4500);
            },
          });
        } else if (mode === 'battle' && battleRef.current) {
          const prevPhase = battleRef.current.phase;
          const prevWave = battleRef.current.omega?.wave ?? -1;
          updateBattle(battleRef.current, playerStateRef.current, keysRef.current, justPressedRef.current, dt);
          const nextPhase = battleRef.current?.phase ?? null;
          if (prevPhase === 'enemyTurn' && nextPhase !== 'enemyTurn') {
            clearHeldInputs();
          }
          if (nextPhase !== prevPhase || nextPhase !== lastSyncedBattlePhase || (battleRef.current?.omega?.wave ?? -1) !== prevWave) {
            lastSyncedBattlePhase = nextPhase;
            syncBattleUi();
            syncHud();
          }
        } else {
          lastSyncedBattlePhase = null;
        }

        if (ctx) {
          if (mode === 'explore') renderExplore(ctx, vw, vh);
          else if (mode === 'jump3d' && jump3dRef.current) {
            renderJump3DCanvas(ctx, jump3dRef.current, playerStateRef.current, vw, vh);
          } else if (mode === 'battle' && battleRef.current) {
            renderBattleCanvas(ctx, vw, vh, battleRef.current, playerStateRef.current, now / 1000);
          } else if (mode === 'cutscene') renderCutscene(ctx, vw, vh, now / 1000);
          else drawRoomBackdrop(ctx, vw, vh, 'hideout_hall', now * 0.04, now / 1000);
        }
      } catch {
        // Protect 60fps loop on mobile browsers from transient single-frame errors
      }

      hudTick += dt;
      if (hudTick > 0.22 && (mode === 'explore' || mode === 'battle')) {
        hudTick = 0;
        syncHud();
      }

      justPressedRef.current.left = false;
      justPressedRef.current.right = false;
      justPressedRef.current.up = false;
      justPressedRef.current.down = false;
      justPressedRef.current.jump = false;
      justPressedRef.current.dash = false;
      justPressedRef.current.interact = false;
      justPressedRef.current.confirm = false;
      justPressedRef.current.cancel = false;
      justPressedRef.current.fieldSkill = false;

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => { if (rafId) cancelAnimationFrame(rafId); };
  }, [clearHeldInputs, cutsceneIdx, loadRoom, showToast, startCutscene, syncBattleUi, syncHud, triggerPerspectiveFlip]);

  const handleUseInventoryInMenu = (itemId) => {
    const pState = playerStateRef.current;
    const item = CONSUMABLES[itemId];
    if (!item || !pState.inventory[itemId]) return;
    pState.inventory[itemId] -= 1;
    if (pState.inventory[itemId] <= 0) delete pState.inventory[itemId];
    if (item.heal) pState.hp = Math.min(pState.maxHp, pState.hp + item.heal);
    if (item.tp) pState.tp = Math.min(100, pState.tp + item.tp);
    soundEngine.sfx('heal');
    showToast(`[${item.name}] 사용! HP ${pState.hp}/${pState.maxHp}`);
    syncHud();
  };

  const handleEquipWeapon = (weaponId) => {
    const pState = playerStateRef.current;
    if (!pState.weapons.includes(weaponId)) return;
    pState.weaponId = weaponId;
    soundEngine.sfx('menuSelect');
    showToast(`⚔ [${WEAPONS[weaponId].name}] 장착!`);
    syncHud();
  };

  // Playable 3D Perspective Jump Map (🧊 리얼 3D 원근 점프맵!)
  const handleEnterJump3D = (courseIdx = 0) => {
    soundEngine.ensureContext();
    soundEngine.sfx('modeShift');
    setMenuOpen(false);
    setShopOpen(false);
    setTransportOpen(false);
    setAdminWarpOpen(false);
    setModalDialog(null);
    const idx = courseIdx % JUMP3D_COURSES.length;
    jump3dRef.current = createJump3DState(idx);
    setJump3dCourseIdx(idx);
    setJump3dCleared(false);
    setScreen('jump3d');
    soundEngine.playBgm(idx === 1 ? 'ch7_mirror' : idx === 2 ? 'ch4_hideout' : 'ch3_mountain');
    showToast(`🧊 [${JUMP3D_COURSES[idx].name}] 입장!! WASD 이동 · Space 2단 점프 · X 대시!`, 3400);
  };

  const handleExitJump3D = () => {
    soundEngine.sfx('menuMove');
    setJump3dCleared(false);
    setScreen('explore');
    const rm = TOPDOWN_ROOMS[playerStateRef.current?.roomId] || TOPDOWN_ROOMS.ch1_home;
    soundEngine.playBgm(rm.bgm || 'ch1_home');
  };

  // Player Transportation: 🚂 Starlight Express Fast-Travel!
  const handleBoardTrain = (stop) => {
    if (!stop || !TOPDOWN_ROOMS[stop.roomId]) return;
    soundEngine.ensureContext();
    soundEngine.sfx('modeShift');
    shopBoardTogglesRef.current = 0;
    setTransportOpen(false);
    setMenuOpen(false);
    setShopOpen(false);
    setModalDialog(null);
    setViewMode('topdown');
    viewModeRef.current = 'topdown';
    roomSimRef.current.trainRideSeq = {
      targetRoom: stop.roomId,
      targetName: stop.name,
      timer: 0,
      duration: 1.05,
      loaded: false,
    };
  };

  // Admin-only (ADMIN강윤) Chapter Warp & Route Tester Helpers!
  const isAdminTester = /admin/i.test(playerName || '');

  const handleAdminWarp = (roomId, spawnOverride = null) => {
    soundEngine.ensureContext();
    soundEngine.sfx('modeShift');
    const rm = TOPDOWN_ROOMS[roomId];
    if (!rm) return;
    let resolvedSpawn = spawnOverride;
    if (spawnOverride && spawnOverride.bossId) {
      const targetAmb = (rm.ambushes || []).find((a) => a.id === spawnOverride.bossId);
      if (targetAmb && targetAmb.bossX) {
        resolvedSpawn = { x: Math.max(120, targetAmb.bossX - 360), y: targetAmb.bossY || 380 };
      } else {
        resolvedSpawn = null;
      }
    } else if (spawnOverride && spawnOverride.hiddenClue) {
      const hb = HIDDEN_BOSS_BY_ROOM[roomId];
      const clues = hb?.clues || [];
      const found = playerStateRef.current?.foundHiddenClues || [];
      const nextClue = clues.find((c) => !found.includes(c.id)) || clues[0];
      if (nextClue) {
        const offsetY = nextClue.y < (rm.height || 760) / 2 ? 42 : -42;
        resolvedSpawn = { x: Math.max(80, nextClue.x - 14), y: Math.max(80, nextClue.y + offsetY) };
      } else {
        resolvedSpawn = null;
      }
    } else if (spawnOverride && spawnOverride.hiddenBoss) {
      const hb = HIDDEN_BOSS_BY_ROOM[roomId];
      if (hb) {
        const offsetY = hb.y < (rm.height || 760) / 2 ? 54 : -54;
        resolvedSpawn = { x: Math.max(80, hb.x - 14), y: Math.max(80, hb.y + offsetY) };
      } else {
        resolvedSpawn = null;
      }
    }
    const pState = playerStateRef.current;
    battleRef.current = null;
    syncBattleUi();
    setBossIntro(null);
    setModalDialog(null);
    setMenuOpen(false);
    setAdminWarpOpen(false);
    // Ensure appropriate chapter stage & relics so every chapter can be checked smoothly
    const chNum = typeof rm.chapter === 'number' ? rm.chapter : 1;
    pState.chapter = rm.chapter;
    if (chNum >= 2 && !pState.relics.includes('sprint')) pState.relics.push('sprint');
    if (chNum >= 3) {
      for (const rid of ['doubleJump', 'airDash', 'wallJump']) {
        if (!pState.relics.includes(rid)) pState.relics.push(rid);
      }
    }
    if (chNum >= 4 && !pState.relics.includes('timeFocus')) pState.relics.push('timeFocus');
    if (chNum === 8) {
      pState.weakenedByMirror = true;
      pState.monsterStage = 1;
    } else if (chNum === 6 || chNum === 7) {
      pState.weakenedByMirror = false;
      pState.monsterStage = 4;
    } else {
      pState.weakenedByMirror = false;
      pState.monsterStage = Math.max(0, Math.min(3, chNum - 1));
    }
    // Allow re-testing bosses in the target room
    if (rm.ambushes) {
      pState.defeatedAmbushes = pState.defeatedAmbushes.filter(
        (id) => !rm.ambushes.some((a) => a.id === id)
      );
    }
    pState.hp = pState.maxHp;
    setScreen('explore');
    loadRoom(roomId, resolvedSpawn);
    saveGame(pState);
    setHasSave(true);
    syncHud();
    showToast(`🛠️ [ADMIN 워프] ${rm.code} ${rm.name} 이동 완료!`);
  };

  const handleAdminSetRoute = (routeType) => {
    const pState = playerStateRef.current;
    if (routeType === 'pacifist') {
      pState.kills = 0;
      pState.spares = Math.max(6, pState.spares || 0);
      showToast('💛 [ADMIN] 불살 루트로 설정! (Ch.8 최종보스: 마력)');
    } else if (routeType === 'genocide') {
      pState.kills = Math.max(8, pState.kills || 0);
      pState.spares = 0;
      showToast('💀 [ADMIN] 몰살 루트로 설정! (Ch.8 최종보스: 엄마 · 일반/보스 1방 킬)');
    } else {
      pState.kills = 2;
      pState.spares = 2;
      showToast('⚖️ [ADMIN] 노말 루트로 설정! (Ch.8 최종보스: 진·마법 괴한)');
    }
    soundEngine.sfx('menuSelect');
    saveGame(pState);
    syncHud();
  };

  const handleAdminMaxGear = () => {
    const pState = playerStateRef.current;
    pState.level = Math.max(pState.level, 10);
    pState.maxHp = Math.max(pState.maxHp, 260);
    pState.hp = pState.maxHp;
    pState.tp = 100;
    pState.chapterBonusAtk = Math.max(pState.chapterBonusAtk || 0, 36);
    pState.relics = RELICS.map((r) => r.id);
    pState.weapons = ['doldoli', 'frying_pan', 'umbrella_sword', 'hiking_spear', 'wrench_hammer', 'golden_doldoli'];
    pState.weaponId = 'golden_doldoli';
    pState.gold = Math.max(pState.gold || 0, 1500);
    pState.inventory = {
      onigiri: 5,
      cup_noodle: 5,
      energy_drink: 5,
      insulation_tape: 5,
    };
    soundEngine.sfx('relic');
    saveGame(pState);
    syncHud();
    showToast('✨ [ADMIN] 8유물 + 황금 돌돌이 + 회복 아이템 풀세팅 완료!');
  };

  const handleAdminFullReset = () => {
    clearRunSave();
    const emptyMeta = { clearedEndings: [], lastEnding: null, totalClears: 0, visitedChapters: [] };
    saveMeta(emptyMeta);
    setMeta(emptyMeta);
    metaRef.current = emptyMeta;
    setHasSave(false);
    setAdminWarpOpen(false);
    setScreen('title');
    soundEngine.playBgm('title');
    showToast('🔄 [ADMIN] 세이브 & 엔딩 기록 완전 초기화!');
  };

  const handleEquipArmor = (armorId) => {
    const pState = playerStateRef.current;
    const nextArmor = ARMORS[armorId];
    if (!nextArmor) return;
    const prevArmor = ARMORS[pState.armorId] || ARMORS.hoodie;
    const hpDelta = (nextArmor.bonusHp || 0) - (prevArmor?.bonusHp || 0);
    pState.armorId = armorId;
    pState.maxHp = Math.max(80, pState.maxHp + hpDelta);
    pState.hp = Math.min(pState.maxHp, Math.max(1, pState.hp + Math.max(0, hpDelta)));
    soundEngine.sfx('menuSelect');
    saveGame(pState);
    syncHud();
    showToast(`🛡️ [${nextArmor.name}] 장착! (DEF ${nextArmor.def}${nextArmor.tpRegen ? ` · 매턴 TP +${nextArmor.tpRegen}` : ''})`);
  };

  const handleBuyShopItem = (entry) => {
    const pState = playerStateRef.current;
    if (entry.type === 'weapon' && (pState.weapons || []).includes(entry.weaponId)) {
      soundEngine.sfx('menuMove');
      setShopSpeech('이미 가지고 있는 무기라네! 메뉴에서 장착해 보게나.');
      return;
    }
    if (entry.type === 'armor' && (pState.armors || []).includes(entry.armorId)) {
      soundEngine.sfx('menuMove');
      setShopSpeech('이미 가지고 있는 방어구라네! 메뉴에서 갈아입어 보게나.');
      return;
    }
    if ((pState.gold || 0) < entry.price) {
      soundEngine.sfx('playerHurt');
      setShopSpeech(`골드가 조금 부족하군! (${entry.price}G 필요 · 현재 ${pState.gold || 0}G)`);
      return;
    }
    pState.gold -= entry.price;
    if (entry.type === 'item') {
      pState.inventory[entry.itemId] = (pState.inventory[entry.itemId] || 0) + 1;
      soundEngine.sfx('chest');
      setShopSpeech(`고맙네! [${entry.name}] 하나 잘 챙겨두었네!`);
    } else if (entry.type === 'weapon') {
      pState.weapons.push(entry.weaponId);
      pState.weaponId = entry.weaponId;
      soundEngine.sfx('relic');
      setShopSpeech(`멋진 선택이야!! [${entry.name}]을(를) 바로 장착해 두었네!`);
    } else if (entry.type === 'armor') {
      pState.armors = Array.isArray(pState.armors) ? pState.armors : ['hoodie'];
      if (!pState.armors.includes(entry.armorId)) pState.armors.push(entry.armorId);
      const prevArmor = ARMORS[pState.armorId] || ARMORS.hoodie;
      const nextArmor = ARMORS[entry.armorId];
      const hpDelta = (nextArmor?.bonusHp || 0) - (prevArmor?.bonusHp || 0);
      pState.armorId = entry.armorId;
      pState.maxHp = Math.max(80, pState.maxHp + hpDelta);
      pState.hp = Math.min(pState.maxHp, pState.hp + Math.max(0, hpDelta));
      soundEngine.sfx('relic');
      setShopSpeech(`든든하구먼!! [${entry.name}]을(를) 바로 입혀 주었네! (DEF ${nextArmor?.def})`);
    } else if (entry.type === 'maxHp') {
      pState.maxHp += entry.amount;
      pState.hp = pState.maxHp;
      soundEngine.sfx('relic');
      setShopSpeech(`따뜻한 별빛이 감싼다! 최대 HP가 +${entry.amount} 늘어 ${pState.maxHp}이 되었네!`);
    }
    saveGame(pState);
    syncHud();
    showToast(`🛍️ ${entry.name} 구매 완료! (-${entry.price}G)`, 2200);
  };

  const handleSellShopItem = (kind, id, sellPrice, label) => {
    const pState = playerStateRef.current;
    if (kind === 'weapon') {
      if (pState.weaponId === id || (pState.weapons || []).length <= 1) {
        soundEngine.sfx('menuMove');
        setShopSpeech('장착 중인 무기는 팔 수 없다네! 먼저 다른 무기로 바꿔 끼게나.');
        return;
      }
      pState.weapons = pState.weapons.filter((w) => w !== id);
    } else if (kind === 'armor') {
      if (pState.armorId === id || (pState.armors || []).length <= 1) {
        soundEngine.sfx('menuMove');
        setShopSpeech('지금 입고 있는 방어구는 팔 수 없다네! 먼저 다른 방어구로 갈아입게나.');
        return;
      }
      pState.armors = pState.armors.filter((a) => a !== id);
    } else if (kind === 'item') {
      const cur = pState.inventory[id] || 0;
      if (cur <= 0) return;
      if (cur <= 1) delete pState.inventory[id];
      else pState.inventory[id] = cur - 1;
    }
    pState.gold = (pState.gold || 0) + sellPrice;
    soundEngine.sfx('chest');
    saveGame(pState);
    syncHud();
    setShopSpeech(`오호, 좋은 물건이군! [${label}]을(를) ${sellPrice}G에 매입했네!`);
    showToast(`💰 ${label} 판매 완료! (+${sellPrice}G)`, 2000);
  };

  const getCurrentStoryObjective = (st, rm) => {
    const party = st.party || ['hero'];
    const def = st.defeatedAmbushes || [];
    const rId = rm?.id || 'ch1_home';
    if (rId === 'shop_room') return '🏪 차원 상점에서 무기·방어구 정비 후 원래 모험 공간으로 돌아가자!';
    if (rId === 'ryuna_sanctuary') return party.includes('mage') ? '🌙 류나 합류 완료! 왼쪽 문으로 나가 우리 집 모험을 이어가자!' : '🌙 별빛 제단의 신비한 마도사(류나)를 만나 동료로 영입하자!';
    if (rId === 'kai_mirror_grove') return party.includes('archer') ? '💎 카이 합류 완료! 활로 호수 과녁을 맞춰 +500G 보물을 얻고 공원으로 돌아가자!' : '💎 거울 호수 사격대의 활잡이(카이)를 만나 동료로 영입하자!';
    if (rId === 'ch0_epilogue') return '💛 불살 에필로그: 평화로운 아침, 엄마와 정화된 친구들에게 인사하자!';
    if (rId === 'ch_void') return '💀 침묵의 공허: 아무도 남지 않은 세계의 끝을 걸어보자...';
    if (rId === 'ch1_home') {
      if (!party.includes('mage')) return '📜 Ch.1: 괴한에게 납치된 엄마를 쫓아 지하 세탁실로! (중반 위쪽 [🌙 별빛 다락방]에서 첫 동료 탐색!)';
      return '📜 Ch.1: 류나와 함께 지하 세탁실로 내려가 보스를 돌파하자! (순간이동 비밀 금고 +500G!)';
    }
    if (rId === 'ch1_laundry') return def.includes('ambush_washer') ? '📜 Ch.1: 세탁기 보스 돌파! 오른쪽 출구로 다음 챕터로 나아가자!' : '📜 Ch.1: 지하 세탁실의 거대 드럼세탁기 보스를 넘자!';
    if (rId === 'ch2_park') {
      if (!party.includes('archer')) return '📜 Ch.2: 밤의 공원 시계탑을 향해 전진! (중반 위쪽 [💎 거울 호수 쉼터]에서 활잡이 동료 탐색!)';
      return '📜 Ch.2: 시계탑 톱니 기사를 넘어 다음 지역으로 나아가자!';
    }
    if (rId === 'ch3_mountain') return '📜 Ch.3: 험준한 산 정상의 송전탑 뇌전 거인을 돌파하자!';
    if (rId === 'ch4_hideout') return '📜 Ch.4: 괴한의 아지트 최심부에서 엄마를 구하기 위해 마법 괴한과 대면하자!';
    if (rId === 'ch5_training') return '📜 Ch.5: 숨겨진 수련장에서 한계를 뛰어넘어 최강 무기와 실력을 기르자!';
    if (rId === 'ch6_lab') return '📜 Ch.6: 지하 비밀 마력 실험실의 코어를 돌파하고 탈출하자!';
    if (rId === 'ch7_mirror') return '📜 Ch.7: 거울 세계에서 괴물화된 자신과 마주해 진실을 깨닫자!';
    if (rId === 'ch8_finale') return '📜 Ch.8: 최후의 심판장에서 운명의 최종 결전을 매듭짓자!!';
    return '📜 엄마를 구하기 위해 모험을 계속하자!';
  };

  const handleCompanionHint = () => {
    const pState = playerStateRef.current;
    const party = pState.party || ['hero'];
    const sim = roomSimRef.current;
    const room = TOPDOWN_ROOMS[pState.roomId];
    const hasRyuna = party.includes('mage');
    const hasKai = party.includes('archer');

    if (!hasRyuna && !hasKai) {
      soundEngine.sfx('menuMove');
      showToast('💬 아직 힌트를 줄 동료가 없습니다! Ch.1 별빛 다락방(류나)·Ch.2 거울 호수(카이)를 찾아보세요!', 3000);
      return;
    }

    // Check nearest unsolved puzzle for Kai's Puzzle Hint!
    const unsolvedPuzzles = (sim.puzzles || []).filter((pz) => !pState.solvedPuzzles.includes(pz.id));
    if (hasKai && unsolvedPuzzles.length > 0) {
      let nearest = unsolvedPuzzles[0];
      let bestDist = Infinity;
      for (const pz of unsolvedPuzzles) {
        const px = pz.sign?.x || pz.switches?.[0]?.x || 0;
        const py = pz.sign?.y || pz.switches?.[0]?.y || 360;
        const d = Math.hypot(px - sim.px, py - sim.py);
        if (d < bestDist) {
          bestDist = d;
          nearest = pz;
        }
      }
      const dirHint = (nearest.sign?.x || 0) > sim.px ? '오른쪽' : '왼쪽';
      const kindTips = {
        sequence: '표지판 암호의 ①~④ 단서를 찬찬히 읽어 5개 색깔 스위치를 정확한 순서대로 밟아 봐! 틀리면 처음부터 다시 시작할 수 있어!',
        pushbox: '상자 두 개를 벽 모서리에 먼저 붙여버리면 못 빼내! 먼저 바깥쪽 공간에서 자리를 잡고 목표 발판 두 곳에 하나씩 밀어 넣자!',
        toggleAll: '라이트아웃 퍼즐은 스위치를 밟으면 양옆(또는 십자)도 같이 뒤집혀! 3~4번 안에 전부 초록 불이 되도록 끝쪽 스위치부터 맞춰봐!',
        allSwitch: '타임어택 레이저 퍼즐이야! [CapsLock/R] 달리기를 켜고, 파랑 레이저는 멈추고 주황 레이저는 달리면서 5개 스위치를 한 번에 밟자!',
      };
      const tip = kindTips[nearest.kind] || '주변 스위치와 표지판을 잘 살펴보고 도전해 봐!';
      soundEngine.sfx('menuSelect');
      setModalDialog({
        speaker: '🏹 카이의 퍼즐 힌트!',
        portrait: 'ally_archer',
        expr: 'happy',
        text: `[${nearest.title || '미해결 퍼즐'}] (${dirHint} 방향) 공략 힌트야!\n\n"${tip}"\n\n(※ 카이 조작은 거울처럼 좌우·상하 반대지만 전투 공격력은 1.55배 강력해!)`,
      });
      return;
    }

    if (hasRyuna) {
      const mercyTipsByRoom = {
        ch1_home: '집 안의 가구 적들은 2인조로 덤벼들어! 전투에서 [💬 행동(ACT)]으로 다정하게 말 걸고 진정시키면 💛 자비 정화로 싸우지 않고 이길 수 있어!',
        ch1_laundry: '드럼세탁기 보스에게는 [💬 행동]에서 세제를 빼거나 탈수 버튼을 눌러 진정시키면서 버티면 자비의 길이 열려!',
        ch2_park: '공원 적들과 시계탑 기사는 시간을 존중하거나 태엽을 살펴주는 [💬 행동]을 이어가면 마음을 열어줄 거야!',
        ch3_mountain: '산속 랜턴·텐트·송전탑 거인에게는 [💬 행동]으로 접지·안정화를 해주며 침착하게 버티면 자비 정화가 가능해!',
        ch4_hideout: '거울 기사와 마법 괴한 앞에서는 흔들리지 않고 [💬 행동]으로 진심을 전하며 끝까지 버티는 게 불살의 열쇠야!',
      };
      const tip =
        mercyTipsByRoom[room?.id] ||
        '전투 중 내 [✨ 류나의 자비 힌트]를 확인해 봐! [💬 행동(ACT)]으로 상대의 마음을 달래면 💛 자비 정화로 평화롭게 이길 수 있어!';
      soundEngine.sfx('menuSelect');
      setModalDialog({
        speaker: '✨ 류나의 자비 힌트!',
        portrait: 'ally_mage',
        expr: 'happy',
        text: `${tip}${hasKai ? '\n\n(이 구역의 퍼즐은 이미 모두 해결했거나 없어!)' : ''}`,
      });
    } else if (hasKai) {
      soundEngine.sfx('menuSelect');
      setModalDialog({
        speaker: '🏹 카이의 퍼즐 힌트!',
        portrait: 'ally_archer',
        expr: 'happy',
        text: '이 구역의 퍼즐은 모두 풀었거나 없어! 대신 틈새 너머 [🎯 활 과녁]이 보이면 나로 바꿔 [F] 화살을 쏴 ✨ 빛의 다리를 열자! (보물 +500G도 숨어 있어!)',
      });
    }
  };

  const currentRoom = TOPDOWN_ROOMS[hud.roomId] || TOPDOWN_ROOMS.ch1_home;
  const currentArmor = ARMORS[hud.armorId] || ARMORS.hoodie;
  const currentChapter = CHAPTER_INFO[currentRoom.chapter] || CHAPTER_INFO[1];
  const currentWeapon = WEAPONS[hud.weaponId] || WEAPONS.doldoli;
  const currentStoryObjective = getCurrentStoryObjective(hud, currentRoom);
  const activeCutsceneLines = CUTSCENES[cutsceneKey] || CUTSCENES.opening;
  const activeCutscene = activeCutsceneLines[cutsceneIdx] || activeCutsceneLines[0];

  const tutorialMessages = [
    '??? : WASD 또는 화살표로 상하좌우 자유롭게 걸어보자!',
    '??? : 위쪽 보물상자에 다가가 [Enter] 키로 열어보자!',
    '??? : 거실 틈새 앞 [🔄 프리즘]에서 [Enter]를 눌러 화면을 옆면으로 바꿔 점프해 건너자!',
  ];

  return (
    <div className={styles.page}>
      <div className={styles.stageWrap} ref={stageRef}>
        <canvas
          ref={canvasRef}
          width={1120}
          height={640}
          className={styles.canvas}
          onPointerDown={handleCanvasPointerDown}
        />

        {/* Fullscreen Floating 8-Bit Top HUD */}
        <div className={styles.topHud}>
          <div className={styles.titleGroup}>
            <span className={styles.badge}>
              {screen === 'explore' && viewMode === 'sideview' ? '🔄 옆면 시점 (점프!)' : currentChapter.title}
            </span>
            <span className={styles.roomName}>
              {screen === 'title' ? 'UMRPG · 8-BIT PIXEL RPG' : `${currentRoom.code} ${currentRoom.name}`}
            </span>
            {screen === 'explore' && (
              <span
                style={{
                  fontSize: 10,
                  color: '#fde047',
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: '1px solid #facc15',
                  padding: '1px 5px',
                  marginLeft: 2,
                  maxWidth: 185,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={currentStoryObjective}
              >
                {currentStoryObjective}
              </span>
            )}
          </div>

          <div className={styles.hudStats}>
            <span>LV.{hud.level}</span>
            <div className={styles.barGroup}>
              <span style={{ color: '#4ade80' }}>HP</span>
              <div className={styles.barTrack}>
                <div className={styles.hpFill} style={{ width: `${Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))}%` }} />
              </div>
              <span>{hud.hp}/{hud.maxHp}</span>
            </div>
            <div className={styles.barGroup}>
              <span style={{ color: '#facc15' }}>마력</span>
              <div className={styles.barTrack}>
                <div className={styles.tpFill} style={{ width: `${Math.min(100, Math.floor(hud.tp || 0))}%` }} />
              </div>
              <span>{Math.floor(hud.tp || 0)}%</span>
            </div>
            <span style={{ color: '#facc15' }}>💰{hud.gold}G</span>
            <span style={{ color: '#e879f9' }}>✨{hud.relics.length}/8</span>
            {(hud.party || []).includes('glitch') && (
              <span
                style={{
                  color: '#fda4af',
                  background: 'rgba(136, 19, 55, 0.85)',
                  border: '1px solid #f43f5e',
                  padding: '0 4px',
                  fontSize: 10,
                }}
                title="비밀 오류 동료 ERR-00 합류 중 — 난이도 극한 상승 + 아군 화력 폭주!"
              >
                ⚠️ERR_MODE
              </span>
            )}
            {(screen === 'explore' || screen === 'jump3d') && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                {(hud.party || ['hero']).map((mId, idx) => {
                  const m = PARTY_MEMBERS[mId];
                  if (!m) return null;
                  const active = (hud.activeChar || 'hero') === mId;
                  return (
                    <button
                      key={mId}
                      type="button"
                      onClick={() => switchActiveCharacter(mId)}
                      className={styles.pixelBtn}
                      style={{
                        padding: '1px 5px',
                        fontSize: 10,
                        borderColor: active ? m.color : '#334155',
                        color: active ? '#ffffff' : '#94a3b8',
                        background: active ? m.color : '#0f172a',
                      }}
                      title={`${m.name} (${m.fieldSkillName})`}
                    >
                      {idx + 1}.{mId === 'hero' ? (hud.name || '리키') : m.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className={styles.topActions}>
            {isAdminTester && (
              <button
                type="button"
                className={styles.pixelBtn}
                style={{ borderColor: '#facc15', color: '#fef08a', background: '#422006' }}
                onClick={() => { setAdminWarpOpen((p) => !p); soundEngine.sfx('menuMove'); }}
                title="ADMIN 전용 챕터 자유 이동 패널"
              >
                🛠️ 워프
              </button>
            )}
            {screen === 'explore' && viewMode === 'topdown' && (
              <>
                <button
                  type="button"
                  className={styles.pixelBtn}
                  style={{ borderColor: '#38bdf8', color: '#bae6fd', background: '#0c2135' }}
                  onClick={() => { setTransportOpen((p) => !p); soundEngine.sfx('menuMove'); }}
                  title="별빛 차원 열차로 방문한 챕터 빠르게 이동 (T)"
                >
                  🚂 열차(T)
                </button>
                <button
                  type="button"
                  className={styles.pixelBtn}
                  style={{ borderColor: '#e879f9', color: '#f5d0fe', background: '#3b0764' }}
                  onClick={() => handleEnterJump3D(jump3dCourseIdx)}
                  title="리얼 3D 원근 점프맵 도전! (코스 3종 · 보상 획득)"
                >
                  🧊 3D 점프
                </button>
                {hud.roomId === 'ch9_tv_studio' && (
                  <button
                    type="button"
                    className={styles.pixelBtn}
                    style={{ borderColor: '#f43f5e', color: '#fef08a', background: '#881337' }}
                    onClick={() => { soundEngine.playVoiceBlip('tv_host'); setTvShowOpen(true); }}
                    title="비전(VISION-TV) 생방송 미니게임 쇼 즉시 촬영!"
                  >
                    📺 TV쇼 촬영
                  </button>
                )}
                {hud.hasHoverboard && (
                  <button
                    type="button"
                    className={styles.pixelBtn}
                    style={{
                      borderColor: ridingBoard ? '#fde047' : '#64748b',
                      color: ridingBoard ? '#fef08a' : '#cbd5e1',
                      background: ridingBoard ? '#0369a1' : '#0f172a',
                    }}
                    onClick={toggleHoverboard}
                    title="이스터에그 아이템: 마력 호버보드 탑승/하차 — 맵 이동속도 1.58× (V)"
                  >
                    {ridingBoard ? '🛹 탑승중(V)' : '🛹 보드(V)'}
                  </button>
                )}
                <button
                  type="button"
                  className={styles.pixelBtn}
                  style={{ borderColor: '#34d399', color: '#a7f3d0' }}
                  onClick={handleCompanionHint}
                  title="류나의 자비 힌트 / 카이의 퍼즐 힌트 듣기"
                >
                  💬 동료 힌트
                </button>
                <button
                  type="button"
                  className={`${styles.pixelBtn} ${styles.pixelBtnPrimary}`}
                  onClick={() => { setMenuOpen((p) => !p); soundEngine.sfx('menuMove'); }}
                >
                  🎒 메뉴(I)
                </button>
              </>
            )}
            {screen === 'jump3d' && (
              <>
                {JUMP3D_COURSES.map((cs, idx) => (
                  <button
                    key={cs.id}
                    type="button"
                    className={styles.pixelBtn}
                    style={{
                      borderColor: jump3dCourseIdx === idx ? '#fde047' : '#475569',
                      color: jump3dCourseIdx === idx ? '#fef08a' : '#cbd5e1',
                      background: jump3dCourseIdx === idx ? '#581c87' : '#0f172a',
                    }}
                    onClick={() => handleEnterJump3D(idx)}
                  >
                    코스{idx + 1}
                  </button>
                ))}
                <button
                  type="button"
                  className={styles.pixelBtn}
                  style={{ borderColor: '#f43f5e', color: '#fda4af', background: '#2b0918' }}
                  onClick={handleExitJump3D}
                >
                  🚪 탐색 복귀
                </button>
              </>
            )}
            <button
              type="button"
              className={styles.pixelBtn}
              style={{ borderColor: '#e879f9', color: '#f5d0fe', background: '#2e1065' }}
              onClick={() => {
                soundEngine.ensureContext();
                setJukeboxTrack(soundEngine.getCurrentTrack() || 'title');
                setJukeboxOpen((p) => !p);
                soundEngine.sfx('menuMove');
              }}
              title="UMRPG 고급 OST 27곡 주크박스 열기"
            >
              🎵 OST
            </button>
            <button
              type="button"
              className={styles.pixelBtn}
              style={{
                borderColor: (mobilePadMode === 'on' || (mobilePadMode === 'auto' && isTouchOrNarrow)) ? '#38bdf8' : '#475569',
                color: (mobilePadMode === 'on' || (mobilePadMode === 'auto' && isTouchOrNarrow)) ? '#bae6fd' : '#94a3b8',
              }}
              onClick={() => {
                setMobilePadMode((prev) => {
                  const currentlyOn = prev === 'on' || (prev === 'auto' && isTouchOrNarrow);
                  return currentlyOn ? 'off' : 'on';
                });
                soundEngine.sfx('menuMove');
              }}
              title="모바일 가상 터치패드 켜기/끄기"
            >
              📱 패드
            </button>
            <button type="button" className={styles.pixelBtn} onClick={toggleMute}>
              {muted ? '🔇 음소거' : '🔊 BGM'}
            </button>
            <button type="button" className={styles.pixelBtn} onClick={toggleFullscreen}>
              ⛶ 전체화면
            </button>
          </div>
        </div>

        {/* 3D Perspective Jump Map Controls Pill & Goal Clear Modal */}
        {screen === 'jump3d' && (
          <div
            style={{
              position: 'absolute',
              top: 74,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 17,
              padding: '4px 12px',
              background: 'rgba(10, 14, 34, 0.88)',
              border: '1.5px solid #38bdf8',
              color: '#bae6fd',
              fontSize: 11,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            🧊 3D 점프맵 · [WASD/방향키] 3D 이동 · [Space] 2단 점프 · [X/C] 공중 대시 · [CapsLock] 달리기
          </div>
        )}
        {screen === 'jump3d' && jump3dCleared && (() => {
          const curCourse = JUMP3D_COURSES[jump3dCourseIdx] || JUMP3D_COURSES[0];
          const nextIdx = (jump3dCourseIdx + 1) % JUMP3D_COURSES.length;
          const rwItem = CONSUMABLES[curCourse.rewardItem];
          return (
            <div className={styles.menuOverlay}>
              <div className={styles.menuCard} style={{ maxWidth: 460, textAlign: 'center', borderColor: '#fde047' }}>
                <strong style={{ fontSize: 20, color: '#fde047', display: 'block', marginBottom: 10 }}>
                  🏆 3D 점프맵 클리어!!
                </strong>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 14 }}>
                  <ItemPic id={curCourse.rewardItem || 'star_cookie'} size={64} borderColor="#fde047" />
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ color: '#f8fafc', fontSize: 14, fontWeight: 700 }}>{curCourse.name}</div>
                    <div style={{ color: '#86efac', fontSize: 13 }}>
                      보상: +{curCourse.rewardGold}G & [{rwItem?.name || '보상'}] 획득!
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                  <button
                    type="button"
                    className={`${styles.pixelBtn} ${styles.pixelBtnPrimary}`}
                    onClick={() => handleEnterJump3D(nextIdx)}
                  >
                    🧊 다음 3D 코스 도전 (코스 {nextIdx + 1}) ▶
                  </button>
                  <button type="button" className={styles.pixelBtn} onClick={handleExitJump3D}>
                    🚪 탐색 복귀
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Secret Glitch Ally [ERR-00] Harmless In-Game Error Warning Strip */}
        {screen === 'explore' && (hud.party || []).includes('glitch') && (
          <div
            style={{
              position: 'absolute',
              bottom: 10,
              left: 12,
              zIndex: 17,
              padding: '4px 10px',
              background: 'rgba(24, 4, 16, 0.9)',
              border: '1.5px solid #f43f5e',
              color: '#fda4af',
              fontSize: 10,
              boxShadow: '2px 0 0 #22d3ee, -2px 0 0 #f43f5e',
              pointerEvents: 'none',
            }}
          >
            ⚠️ [SYS_ERR: 0x00FF · PARTY_OVERFLOW 4/3] ERR-00 오류 활성 — 난이도 극한 폭주 · 화력 대폭 상승!
          </div>
        )}

        {/* Mirror World Reversal Status Banner (Only Kai moves normally because Kai is from the Mirror World!) */}
        {screen === 'explore' && (hud.roomId === 'ch7_mirror' || hud.roomId === 'kai_mirror_grove') && (
          <div
            style={{
              position: 'absolute',
              top: 44,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 18,
              padding: '5px 14px',
              background: (hud.activeChar || 'hero') === 'archer' ? 'rgba(6, 78, 59, 0.92)' : 'rgba(88, 28, 135, 0.92)',
              border: `2px solid ${(hud.activeChar || 'hero') === 'archer' ? '#34d399' : '#e879f9'}`,
              color: (hud.activeChar || 'hero') === 'archer' ? '#a7f3d0' : '#f5d0fe',
              fontSize: 12,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            {(hud.activeChar || 'hero') === 'archer'
              ? '🪞 거울 세계 — 🏹 카이: 정상 조작! (거울 세계 사람이라 똑바로 움직인다!)'
              : '🪞 거울 세계 — ⚠️ 카이 빼고 모든 방향이 반대! (카이는 거울 세계 사람이라 정상 이동 · [Q] 교체)'}
          </div>
        )}

        {/* Tutorial Banner */}
        {screen === 'explore' && viewMode === 'topdown' && currentRoom.isTutorialRoom && hud.tutorialStep < 3 && !toast && (
          <div className={styles.tutorialBanner}>{tutorialMessages[hud.tutorialStep]}</div>
        )}

        {toast && <div className={styles.toast}>{toast}</div>}

        {/* Title Screen — '다시 처음부터' ONLY unlocks after clearing an ending, and chapter names reveal ONLY when visited! */}
        {screen === 'title' && (() => {
          const hasCleared = (meta.clearedEndings?.length || 0) > 0;
          const savedRun = hasSave ? loadGame() : null;
          const worldStatus = getChapterWorldStatus(meta, savedRun?.visitedRooms || []);
          return (
            <div className={styles.overlay}>
              <span
                className={styles.logoTag}
                style={{
                  borderColor:
                    worldStatus.mode === 'genocide' ? '#ff3333' :
                    worldStatus.mode === 'pacifist' ? '#facc15' :
                    worldStatus.mode === 'neutral' ? '#38bdf8' : '#e879f9',
                  color:
                    worldStatus.mode === 'genocide' ? '#ff6666' :
                    worldStatus.mode === 'pacifist' ? '#fef08a' :
                    worldStatus.mode === 'neutral' ? '#7dd3fc' : '#f0abfc',
                }}
              >
                {worldStatus.mode === 'genocide'
                  ? 'GANGYOON!LAB! · 💀 GENOCIDE WORLD'
                  : worldStatus.mode === 'pacifist'
                  ? 'GANGYOON!LAB! · 💛 PACIFIST WORLD'
                  : worldStatus.mode === 'neutral'
                  ? 'GANGYOON!LAB! · ⚖️ NEUTRAL WORLD'
                  : 'GANGYOON!LAB! 8-BIT PIXEL RPG · UMRPG'}
              </span>
              {['error404', 'dizzy', 'hoverboard'].some((k) => (meta.clearedEndings || []).includes(k)) && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
                  {(meta.clearedEndings || []).includes('error404') && (
                    <span className={styles.logoTag} style={{ borderColor: '#22c55e', color: '#4ade80' }}>
                      💻 비밀 엔딩 · ERROR 404
                    </span>
                  )}
                  {(meta.clearedEndings || []).includes('dizzy') && (
                    <span className={styles.logoTag} style={{ borderColor: '#38bdf8', color: '#7dd3fc' }}>
                      🌀 비밀 엔딩 · 30바퀴 팽이
                    </span>
                  )}
                  {(meta.clearedEndings || []).includes('hoverboard') && (
                    <span className={styles.logoTag} style={{ borderColor: '#facc15', color: '#fef08a' }}>
                      🛹 비밀 엔딩 · 호버보드 배달왕
                    </span>
                  )}
                </div>
              )}
              <h1
                className={styles.mainTitle}
                style={worldStatus.mode === 'genocide' ? { color: '#ff4444' } : undefined}
              >
                UMRPG
              </h1>
              <p className={styles.subtitle}>
                {worldStatus.banner}
                <br />
                {!hasCleared && hasSave
                  ? '진행 중인 모험이 있습니다. 끝까지 클리어해야 [다시 처음부터]가 열립니다!'
                  : '현실적인 망치 같은 돌돌이로 괴한에게 납치된 엄마를 구하러 떠나자!'}
              </p>

              {/* Dynamic Chapter Roadmap — Only Visited Chapters Reveal Their Name! */}
              <div className={styles.featureChips} style={{ marginTop: 0, marginBottom: 20 }}>
                {worldStatus.chapters.map((ch) => {
                  const isAdded = ch.status === 'added';
                  const isVanished = ch.status === 'vanished';
                  if (isAdded && ch.roomId) {
                    return (
                      <button
                        key={String(ch.id)}
                        type="button"
                        onClick={() => handleEnterBonusChapter(ch.roomId)}
                        className={styles.chip}
                        style={{
                          cursor: 'pointer',
                          borderColor: worldStatus.mode === 'genocide' ? '#ff3333' : '#facc15',
                          color: worldStatus.mode === 'genocide' ? '#ff6666' : '#fef08a',
                          background: 'rgba(66, 32, 6, 0.85)',
                          fontFamily: 'inherit',
                        }}
                      >
                        ✨ {ch.label} [{ch.note}] ▶
                      </button>
                    );
                  }
                  return (
                    <span
                      key={String(ch.id)}
                      className={styles.chip}
                      style={
                        isVanished
                          ? {
                              textDecoration: 'line-through',
                              opacity: 0.48,
                              borderColor: '#7f1d1d',
                              color: '#fca5a5',
                            }
                          : ch.unvisited
                          ? {
                              opacity: 0.65,
                              borderColor: '#334155',
                              color: '#94a3b8',
                            }
                          : {
                              borderColor: '#38bdf8',
                              color: '#e0f2fe',
                            }
                      }
                    >
                      {isVanished ? `✖ ${ch.label} (${ch.note})` : ch.label}
                    </span>
                  );
                })}
              </div>

              {/* 주인공 이름 정하기 + 비밀 이름 이스터에그! */}
              {(() => {
                const nameEgg = getNameEasterEgg(chosenHeroName);
                return (
                  <div
                    style={{
                      marginBottom: 14,
                      padding: '8px 14px',
                      background: 'rgba(10, 14, 30, 0.92)',
                      border: `2px solid ${nameEgg ? nameEgg.color : '#38bdf8'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      maxWidth: 460,
                      width: '92%',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', justifyContent: 'center' }}>
                      <label htmlFor="umrpg-hero-name" style={{ fontSize: 12, color: '#bae6fd', whiteSpace: 'nowrap' }}>
                        ✏️ 주인공 이름:
                      </label>
                      <input
                        id="umrpg-hero-name"
                        type="text"
                        maxLength={12}
                        value={chosenHeroName}
                        onChange={(e) => {
                          setChosenHeroName(e.target.value);
                          soundEngine.playVoiceBlip('hero');
                        }}
                        placeholder="이름 입력 (예: 리키)"
                        style={{
                          width: 170,
                          padding: '4px 8px',
                          background: '#050816',
                          border: '2px solid #fde047',
                          color: '#fef08a',
                          fontFamily: FONT_8BIT,
                          fontSize: 13,
                          textAlign: 'center',
                          outline: 'none',
                        }}
                      />
                    </div>
                    {nameEgg ? (
                      <div style={{ fontSize: 11, color: nameEgg.color, textAlign: 'center', lineHeight: 1.4 }}>
                        {nameEgg.msg}
                      </div>
                    ) : (
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>
                        💡 특별한 이름을 입력하면 숨겨진 이름 이스터에그가 발동합니다!
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className={styles.titleBtnRow}>
                {/* First-ever play (no save yet) */}
                {!hasSave && !hasCleared && (
                  <button type="button" className={styles.bigBtn} onClick={handleNewGame}>
                    🚀 모험 시작하기
                  </button>
                )}

                {/* In-progress run (before clearing any ending): ONLY Continue — NO '처음부터'! */}
                {hasSave && (
                  <button type="button" className={`${styles.bigBtn} ${hasCleared ? styles.bigBtnSecondary : ''}`} onClick={handleContinueGame}>
                    💾 이어하기
                  </button>
                )}

                {/* '다시 처음부터' ONLY unlocks after clearing at least 1 ending! */}
                {hasCleared && (
                  <button type="button" className={styles.bigBtn} onClick={handleNewGame}>
                    {worldStatus.mode === 'genocide'
                      ? '💀 다시 처음부터 (침묵의 공허 진입)'
                      : '🔄 다시 처음부터 (새 회차)'}
                  </button>
                )}
              </div>

              <div className={styles.featureChips}>
                <span className={styles.chip}>🔄 인플레이스 시점 전환 (탑다운 ↔ 옆면 점프!)</span>
                <span className={styles.chip}>🕹️ Enter 상호작용·점프 · CapsLock 닫기/달리기</span>
              </div>
            </div>
          );
        })()}

        {/* Cutscene Box with Authentic Undertale Typography & Live Portrait */}
        {screen === 'cutscene' && (
          <div className={styles.cutsceneBox} onClick={advanceCutscene} role="button" tabIndex={0}>
            <PortraitBox
              who={activeCutscene.portrait || 'hero'}
              expr={activeCutscene.expr || 'normal'}
              isTalking={typedLen < activeCutscene.text.length}
              monsterStage={
                cutsceneKey === 'opening' ? 0 :
                cutsceneKey === 'ch1_to_ch2' ? 1 :
                cutsceneKey === 'ch2_to_ch3' ? 2 :
                cutsceneKey === 'ch3_to_ch4' ? 3 :
                cutsceneKey === 'ending_pacifist' && activeCutscene.bg === 'living' ? 0 :
                getMonsterStage(hud)
              }
            />
            <div className={styles.dialogueBody}>
              <div className={styles.speakerRow}>
                <span className={styles.speakerName}>* {activeCutscene.speaker}</span>
                <button type="button" className={styles.pixelBtn} onClick={(e) => { e.stopPropagation(); skipCutscene(); }}>
                  건너뛰기 ⏭
                </button>
              </div>
              <UndertaleText
                text={activeCutscene.text.slice(0, typedLen)}
                expr={activeCutscene.expr || 'normal'}
              />
              <span className={styles.cutsceneHint}>
                ({cutsceneIdx + 1}/{activeCutsceneLines.length}) ♥ [Enter / 클릭]
              </span>
            </div>
          </div>
        )}

        {/* Boss Pre-Battle Sight Dialogue Box (Undertale Style!) */}
        {screen === 'explore' && bossIntro && (() => {
          const curLine = bossIntro.lines[bossIntro.idx] || bossIntro.lines[0];
          return (
            <div className={styles.cutsceneBox} onClick={advanceBossIntro} role="button" tabIndex={0}>
              <PortraitBox
                who={curLine.portrait || 'villain'}
                expr={curLine.expr || 'evil'}
                isTalking={bossIntro.typedLen < curLine.text.length}
                monsterStage={getMonsterStage(hud)}
              />
              <div className={styles.dialogueBody}>
                <div className={styles.speakerRow}>
                  <span className={styles.speakerName}>* {curLine.speaker}</span>
                </div>
                <UndertaleText
                  text={curLine.text.slice(0, bossIntro.typedLen)}
                  expr={curLine.expr || 'evil'}
                />
                <span className={styles.cutsceneHint}>
                  ({bossIntro.idx + 1}/{bossIntro.lines.length}) ♥ [Enter / 클릭]
                </span>
              </div>
            </div>
          );
        })()}

        {/* Modal Dialog with Authentic Typography & Live Portrait / HD Item Picture! */}
        {screen === 'explore' && modalDialog && (
          <div className={styles.cutsceneBox} onClick={() => setModalDialog(null)} role="button" tabIndex={0}>
            {modalDialog.itemArtId ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, flexShrink: 0 }}>
                <ItemPic id={modalDialog.itemArtId} size={80} borderColor={modalDialog.itemArtColor || '#fde047'} />
              </div>
            ) : (
              <PortraitBox who={modalDialog.portrait || 'hero'} expr={modalDialog.expr || 'happy'} isTalking={false} monsterStage={getMonsterStage(hud)} />
            )}
            <div className={styles.dialogueBody}>
              <div className={styles.speakerRow}>
                <span className={styles.speakerName}>* {modalDialog.speaker}</span>
              </div>
              <UndertaleText text={modalDialog.text} expr={modalDialog.expr || 'normal'} />
              <span className={styles.cutsceneHint}>♥ [Enter / CapsLock / 클릭] 닫기</span>
            </div>
          </div>
        )}

        {/* Battle Command Dock */}
        {screen === 'battle' && battleUi && (
          <div className={styles.battleDock}>
            {/* Final Boss 4th-Wall System Breach Alert Banner */}
            {battleUi.phase === 'menu' && battleUi.metaEnabled && battleUi.metaHack && (
              <div
                style={{
                  marginBottom: 6,
                  padding: '6px 10px',
                  background: 'rgba(24, 4, 38, 0.95)',
                  border: `2px solid ${battleUi.metaHack.color || '#e879f9'}`,
                  color: '#f5d0fe',
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <strong style={{ color: battleUi.metaHack.color || '#f0abfc' }}>
                  💻 [게임 시스템 해킹] {battleUi.metaHack.title}
                </strong>
                <span style={{ color: '#38bdf8', fontSize: 11 }}>{battleUi.metaHack.codeLine}</span>
              </div>
            )}
            {/* Hero-Excluded System Battle Secret: Write ERROR 404 times -> Secret ERROR 404 Ending! */}
            {battleUi.heroExcludedBySystem && !['victory', 'defeat', 'flee'].includes(battleUi.phase) && (() => {
              const errCount = hud.error404Count || 0;
              const pct = Math.min(100, (errCount / 404) * 100);
              return (
                <div
                  style={{
                    marginBottom: 6,
                    padding: '5px 10px',
                    background: 'rgba(12, 6, 20, 0.94)',
                    border: `2px solid ${errCount >= 300 ? '#f43f5e' : '#22c55e'}`,
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: 11,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ color: errCount >= 300 ? '#fda4af' : '#4ade80' }}>
                      💻 [리키 제외 콘솔] ERROR ({errCount}/404)
                    </strong>
                    <span style={{ color: '#94a3b8' }}>
                      키보드로 <code style={{ color: '#fde047' }}>ERROR</code> 입력
                      {errorTypingPreview ? <span style={{ color: '#4ade80', marginLeft: 4 }}>[{errorTypingPreview}]</span> : null}
                    </span>
                    <div style={{ width: 96, height: 8, background: '#1e293b', border: '1px solid #475569' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: errCount >= 300 ? '#f43f5e' : '#22c55e' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => triggerError404Write(1)}
                      style={{
                        padding: '3px 8px',
                        fontSize: 11,
                        fontFamily: FONT_8BIT,
                        cursor: 'pointer',
                        background: '#450a0a',
                        color: '#fecdd3',
                        border: '1.5px solid #f43f5e',
                      }}
                    >
                      ⚠️ ERROR 쓰기 (+1)
                    </button>
                    {isAdminTester && (
                      <button
                        type="button"
                        onClick={() => triggerError404Write(100)}
                        style={{
                          padding: '3px 8px',
                          fontSize: 11,
                          fontFamily: FONT_8BIT,
                          cursor: 'pointer',
                          background: '#052e16',
                          color: '#86efac',
                          border: '1.5px solid #22c55e',
                        }}
                      >
                        🛠️ +100
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
            {/* Ryuna Live Mercy Hint Bar (or Kai's Urgent Guidance when fighting Monster Ryuna!) */}
            {battleUi.phase === 'menu' && battleUi.enemyId === 'ryuna_monster_boss' && battleRef.current && (
              <div
                style={{
                  marginBottom: 6,
                  padding: '5px 10px',
                  background: 'rgba(69, 10, 40, 0.92)',
                  border: '2px solid #f43f5e',
                  color: '#fecdd3',
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span>
                  {battleRef.current.route === 'genocide'
                    ? '🏹 카이: 류나가 몰살을 막기 위해 진짜 괴물로 각성했어... 자비는 통하지 않아, 전력으로 조심해!!'
                    : '🏹 카이: 류나의 반괴 혈통이 폭주했어!! [💬 행동]에서 류나의 이름을 부르고 다락방 기억을 떠올리면 제정신으로 돌아올 거야!!'}
                </span>
              </div>
            )}
            {battleUi.phase === 'menu' && battleUi.enemyId !== 'ryuna_monster_boss' && (hud.party || []).includes('mage') && battleRef.current && (
              <div
                style={{
                  marginBottom: 6,
                  padding: '5px 10px',
                  background: 'rgba(59, 7, 100, 0.88)',
                  border: '2px solid #c084fc',
                  color: '#f5d0fe',
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span>{getRyunaMercyHint(battleRef.current)}</span>
              </div>
            )}
            {/* Deltarune-Style Per-Member Action Queue Strip! */}
            {battleUi.phase === 'menu' && ((battleUi.partyOrder?.length || 1) > 1 || battleUi.heroExcludedBySystem) && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                {battleUi.heroExcludedBySystem && (
                  <div
                    style={{
                      padding: '6px 10px',
                      background: 'rgba(15, 23, 42, 0.9)',
                      border: '2px dashed #64748b',
                      color: '#94a3b8',
                      fontSize: 11,
                      whiteSpace: 'nowrap',
                    }}
                    title="리키는 이 세상이 게임이란 걸 몰라 시스템 전투에서 제외되었다!"
                  >
                    🔒 리키 제외 (게임 모름)
                  </div>
                )}
                {(battleUi.partyOrder || ['hero']).map((mId, idx) => {
                  const m = PARTY_MEMBERS[mId] || PARTY_MEMBERS.hero;
                  const isCurrent = idx === battleUi.selectingIdx;
                  const queued = (battleUi.queuedActions || []).find((q) => q.actorId === mId);
                  return (
                    <div
                      key={mId}
                      style={{
                        flex: 1,
                        padding: '6px 10px',
                        background: isCurrent ? 'rgba(30, 41, 59, 0.96)' : 'rgba(5, 7, 15, 0.92)',
                        border: `3px solid ${isCurrent ? '#fde047' : queued ? m.color : '#334155'}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12,
                      }}
                    >
                      <strong style={{ color: isCurrent ? '#fde047' : m.accent }}>
                        {isCurrent ? '▶ ' : ''}{m.name}
                      </strong>
                      <span style={{ color: queued ? '#86efac' : isCurrent ? '#fef08a' : '#64748b' }}>
                        {queued ? `✅ ${queued.label}` : isCurrent ? '행동 선택 중!' : '대기 중'}
                      </span>
                    </div>
                  );
                })}
                {battleUi.selectingIdx > 0 && (
                  <button
                    type="button"
                    className={styles.pixelBtn}
                    onClick={() => { undoPartyAction(battleRef.current); syncBattleUi(); }}
                  >
                    ◀ 이전(CapsLock)
                  </button>
                )}
              </div>
            )}

            {battleUi.phase === 'menu' && battleUi.subType === 'skill' && (() => {
              const unlockedSkills = getUnlockedBattleSkills(hud, battleUi.currentActorId);
              const availTp = battleUi.availableTp ?? hud.tp;
              const discCount = (hud.discoveredSynergies || []).length;
              const curChNum = getUnlockedChapterNum(hud);
              return (
                <div className={styles.battleSubPanel}>
                  {unlockedSkills.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1', padding: '10px 12px', color: '#94a3b8', fontSize: 13 }}>
                      🔒 아직 습득한 스킬이 없습니다. (현재 Ch.{curChNum} · 챕터당 1개씩 새 스킬을 알아갑니다!)
                    </div>
                  ) : (
                    unlockedSkills.map((sk, idx) => {
                      const canPay = availTp >= sk.tpCost;
                      const isSynergy = sk.owner === 'synergy';
                      return (
                        <button
                          key={sk.id}
                          type="button"
                          disabled={!canPay}
                          className={`${styles.subOptionBtn} ${isSynergy ? styles.subOptionGold : ''} ${battleSubIdx === idx ? styles.subOptionSelected : ''}`}
                          onMouseEnter={() => setBattleSubIdx(idx)}
                          onClick={() => executeSelectedSubOption(idx)}
                        >
                          <span
                            className={styles.subOptionTitle}
                            style={{
                              color: isSynergy
                                ? '#fde047'
                                : sk.owner === 'mage'
                                ? '#e879f9'
                                : sk.owner === 'archer'
                                ? '#4ade80'
                                : '#fb923c',
                            }}
                          >
                            {battleSubIdx === idx ? <span className={styles.cmdHeart}>♥</span> : '* '}
                            {sk.name} (TP {sk.tpCost})
                          </span>
                          <span className={styles.subOptionDesc}>{sk.desc}</span>
                        </button>
                      );
                    })
                  )}
                  {(hud.party || []).length >= 2 && (
                    <div style={{ gridColumn: '1 / -1', fontSize: 11, color: '#cbd5e1', paddingTop: 4, borderTop: '1px dashed #334155' }}>
                      🔮 시너지 발견 {discCount}/{SYNERGY_SKILLS.length} · 같은 턴에 동료 스킬을 조합하면 숨겨진 시너지를 알아냅니다!
                    </div>
                  )}
                </div>
              );
            })()}

            {battleUi.phase === 'menu' && battleUi.subType === 'act' && (
              <div className={styles.battleSubPanel}>
                {battleUi.acts.map((act, idx) => (
                  <button
                    key={act.id}
                    type="button"
                    className={`${styles.subOptionBtn} ${battleSubIdx === idx ? styles.subOptionSelected : ''}`}
                    onMouseEnter={() => setBattleSubIdx(idx)}
                    onClick={() => executeSelectedSubOption(idx)}
                  >
                    <span className={styles.subOptionTitle}>
                      {battleSubIdx === idx ? <span className={styles.cmdHeart}>♥</span> : '* '}
                      {act.label}
                    </span>
                    <span className={styles.subOptionDesc}>TP +{act.tp || 12}</span>
                  </button>
                ))}
              </div>
            )}

            {battleUi.phase === 'menu' && battleUi.subType === 'item' && (
              <div className={styles.battleSubPanel}>
                {Object.keys(hud.inventory).length === 0 ? (
                  <div style={{ gridColumn: '1 / -1', fontSize: 14, color: '#94a3b8' }}>사용할 아이템이 없습니다. (CapsLock 닫기)</div>
                ) : (
                  Object.entries(hud.inventory).map(([itemId, count], idx) => {
                    const item = CONSUMABLES[itemId];
                    if (!item) return null;
                    return (
                      <button
                        key={itemId}
                        type="button"
                        className={`${styles.subOptionBtn} ${battleSubIdx === idx ? styles.subOptionSelected : ''}`}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                        onMouseEnter={() => setBattleSubIdx(idx)}
                        onClick={() => executeSelectedSubOption(idx)}
                      >
                        <ItemPic id={itemId} size={34} borderColor={item.color || '#4ade80'} />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                          <span className={styles.subOptionTitle}>{battleSubIdx === idx ? '▶ ' : ''}{item.name} ×{count}</span>
                          <span className={styles.subOptionDesc}>{item.desc}</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {battleUi.phase === 'menu' && battleUi.subType === 'relic' && (
              <div className={styles.battleSubPanel}>
                {hud.relics.length === 0 ? (
                  <div style={{ gridColumn: '1 / -1', fontSize: 14, color: '#94a3b8' }}>해금된 유물이 없습니다. (CapsLock 닫기)</div>
                ) : (
                  hud.relics.map((relicId, idx) => {
                    const r = RELIC_BY_ID[relicId];
                    if (!r) return null;
                    const canPay = (battleUi.availableTp ?? hud.tp) >= r.battleSkill.tpCost;
                    return (
                      <button
                        key={relicId}
                        type="button"
                        disabled={!canPay}
                        className={`${styles.subOptionBtn} ${battleSubIdx === idx ? styles.subOptionSelected : ''}`}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                        onMouseEnter={() => setBattleSubIdx(idx)}
                        onClick={() => executeSelectedSubOption(idx)}
                      >
                        <ItemPic id={relicId} size={34} borderColor={r.color || '#fde047'} />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                          <span className={styles.subOptionTitle} style={{ color: r.color }}>
                            {battleSubIdx === idx ? '▶ ' : ''}{r.battleSkill.name} (TP {r.battleSkill.tpCost})
                          </span>
                          <span className={styles.subOptionDesc}>{r.owner}의 {r.itemName}</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {battleUi.phase === 'menu' && battleUi.subType === 'mercy' && (
              <div className={styles.battleSubPanel}>
                <button
                  type="button"
                  className={`${styles.subOptionBtn} ${battleUi.canSpare ? styles.subOptionGold : ''} ${battleSubIdx === 0 ? styles.subOptionSelected : ''}`}
                  onMouseEnter={() => setBattleSubIdx(0)}
                  onClick={() => executeSelectedSubOption(0)}
                >
                  <span className={styles.subOptionTitle} style={{ color: battleUi.canSpare ? '#fde047' : '#f8fafc' }}>
                    {battleSubIdx === 0 ? '▶ ' : ''}💛 살려주기 / 정화하기 (SPARE)
                  </span>
                  <span className={styles.subOptionDesc}>
                    {battleUi.canSpare
                      ? '✨ 상대의 마음이 흔들리고 있다...'
                      : '싸우지 않고 상대를 살려준다.'}
                  </span>
                </button>
                <button
                  type="button"
                  className={`${styles.subOptionBtn} ${battleSubIdx === 1 ? styles.subOptionSelected : ''}`}
                  onMouseEnter={() => setBattleSubIdx(1)}
                  onClick={() => executeSelectedSubOption(1)}
                >
                  <span className={styles.subOptionTitle}>{battleSubIdx === 1 ? '▶ ' : ''}🏃 도망치기 (FLEE)</span>
                  <span className={styles.subOptionDesc}>
                    {battleUi.isBoss ? '보스 앞에서는 도망칠 수 없다!' : '일반 돌발 전투에서 빠져나간다.'}
                  </span>
                </button>
              </div>
            )}

            {battleUi.isOmegaFlowey && battleUi.phase === 'enemyTurn' && (
              <div
                style={{
                  padding: '10px 14px',
                  background: 'rgba(20, 4, 18, 0.94)',
                  border: '3px solid #e11d48',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <strong style={{ color: '#fda4af', fontSize: 13 }}>
                  📺 오메가 마력 괴한 · DEF {battleUi.omegaDef}
                </strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <span style={{ color: '#fef08a', fontWeight: 700 }}>영혼 해방 ({battleUi.omegaSoulsFreed}/6):</span>
                  {['🩵', '🧡', '💙', '💜', '💚', '💛'].map((heart, idx) => (
                    <span
                      key={heart}
                      style={{
                        opacity: idx < battleUi.omegaSoulsFreed ? 1 : 0.28,
                        transform: idx < battleUi.omegaSoulsFreed ? 'scale(1.18)' : 'scale(0.9)',
                        display: 'inline-block',
                      }}
                    >
                      {heart}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {battleUi.phase === 'menu' && !battleUi.isOmegaFlowey && (() => {
              const isMystery = hud.preferredAttackStyle === 'mystery' || hud.preferredDodgeMode === 'mystery';
              return (
                <div
                  style={{
                    marginBottom: 6,
                    padding: '5px 10px',
                    background: 'rgba(10, 14, 30, 0.9)',
                    border: '2px solid #334155',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: 11,
                  }}
                >
                  <span style={{ color: '#cbd5e1' }}>
                    💬 무슨 방식일지는 비밀! <strong style={{ color: '#fde047' }}>몬스터의 말풍선</strong>을 보고 알아내라!
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextMode = isMystery ? 'auto' : 'mystery';
                      playerStateRef.current.preferredAttackStyle = nextMode;
                      playerStateRef.current.preferredDodgeMode = nextMode;
                      soundEngine.sfx('menuMove');
                      syncHud();
                    }}
                    style={{
                      padding: '3px 8px',
                      fontSize: 11,
                      fontFamily: FONT_8BIT,
                      cursor: 'pointer',
                      background: isMystery ? '#7e22ce' : '#1e293b',
                      color: isMystery ? '#fef08a' : '#cbd5e1',
                      border: `1.5px solid ${isMystery ? '#fde047' : '#475569'}`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isMystery ? '🎲 랜덤 방식 ON (???)' : '🎲 랜덤 방식 켜기 (???)'}
                  </button>
                </div>
              );
            })()}

            {battleUi.phase === 'menu' && (() => {
              const isKaiTurn = battleUi.currentActorId === 'archer';
              const cmdLabels = {
                fight: isKaiTurn ? '🏹 FIGHT (마력 10)' : 'FIGHT 공격',
                skill: '⚡ SKILL',
                act: 'ACT 행동',
                item: '🤖 ITEM',
                relic: 'RELIC 유물',
                mercy: 'MERCY 자비',
              };
              const order = battleUi.metaCmdOrder || ['fight', 'skill', 'act', 'item', 'relic', 'mercy'];
              return (
                <div className={styles.battleCmdRowFive}>
                  {order.map((id, idx) => {
                    const label = cmdLabels[id] || id;
                    const isLocked = battleUi.metaLockedCmd === id;
                    const isShuffled = battleUi.metaEnabled && id !== ['fight', 'skill', 'act', 'item', 'relic', 'mercy'][idx];
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={isLocked}
                        className={`${styles.cmdBtn} ${id === 'mercy' ? styles.cmdBtnMercy : ''} ${
                          id === 'mercy' && battleUi.canSpare ? styles.cmdBtnMercyReady : ''
                        } ${battleMenuIdx === idx ? styles.cmdBtnSelected : ''}`}
                        style={
                          isLocked
                            ? { borderColor: '#f43f5e', color: '#fda4af', opacity: 0.55, textDecoration: 'line-through' }
                            : isShuffled
                            ? { borderColor: '#e879f9' }
                            : undefined
                        }
                        onMouseEnter={() => setBattleMenuIdx(idx)}
                        onClick={() => { setBattleMenuIdx(idx); handleBattleCommand(id); }}
                      >
                        {battleMenuIdx === idx && !isLocked && <span className={styles.cmdHeart}>♥</span>}
                        {isLocked ? `⚡ 해킹됨!` : label}
                      </button>
                    );
                  })}
                </div>
              );
            })()}

            {battleUi.phase === 'attackBar' && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
                {battleRef.current?.attackStyle === 'rhythm' ? (
                  [
                    { key: 'left', label: '⬅️ (A)' },
                    { key: 'up', label: '⬆️ (W)' },
                    { key: 'down', label: '⬇️ (S)' },
                    { key: 'right', label: '➡️ (D)' },
                  ].map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      className={styles.bigBtn}
                      style={{ minWidth: 88, padding: '8px 14px' }}
                      onClick={() => { justPressedRef.current[btn.key] = true; }}
                    >
                      {btn.label}
                    </button>
                  ))
                ) : (
                  <button
                    type="button"
                    className={styles.bigBtn}
                    onClick={() => {
                      if (battleRef.current) {
                        triggerAttackInput(battleRef.current, playerStateRef.current);
                        syncBattleUi();
                        syncHud();
                      }
                    }}
                  >
                    {battleRef.current?.attackStyle === 'mash'
                      ? '🔥 광클 연타! (Space / Enter)'
                      : battleRef.current?.attackStyle === 'roulette'
                      ? '🌀 황금 과녁 정지! (Space / Enter)'
                      : '🔨 지금 타격! (Enter / Space)'}
                  </button>
                )}
              </div>
            )}

            {battleUi.phase === 'message' && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className={`${styles.pixelBtn} ${styles.pixelBtnPrimary}`} onClick={() => { justPressedRef.current.confirm = true; }}>
                  다음 (Enter) ▶
                </button>
              </div>
            )}

            {['victory', 'defeat', 'flee', 'scriptedDefeat', 'pacifistMiracle'].includes(battleUi.phase) && (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <button type="button" className={styles.bigBtn} onClick={handleFinishBattle}>
                  {battleUi.phase === 'pacifistMiracle'
                    ? '💛 진·불살 엔딩 보기 (Enter)'
                    : battleUi.phase === 'scriptedDefeat'
                    ? '✨ 기적적인 탈출 이벤트 (Enter)'
                    : '▶ 필드로 돌아가기 (Enter)'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Controls Strip */}
        {screen === 'explore' && !modalDialog && !menuOpen && (
          <div className={styles.controlsStrip}>
            {viewMode === 'topdown' ? (
              <>
                <div>
                  <span className={styles.keyCap}>WASD</span>/<span className={styles.keyCap}>←↑↓→</span> 이동
                  · <span className={styles.keyCap}>CapsLock/R</span> 달리기
                  · <span className={styles.keyCap}>Enter</span> 상호작용·전환
                  · <span className={styles.keyCap}>Q</span> 캐릭터 교체
                  · <span className={styles.keyCap}>F</span> {(PARTY_MEMBERS[hud.activeChar || 'hero'] || PARTY_MEMBERS.hero).fieldSkillName}
                </div>
                <div>🔄 프리즘 [Enter] 옆면 전환 · [Q] 리키(훅/타격) ↔ 류나(순간이동) ↔ 카이(거울 활)</div>
              </>
            ) : (
              <>
                <div>
                  <span className={styles.keyCap}>A/D</span> 이동
                  · <span className={styles.keyCap}>CapsLock/R</span> 달리기
                  · <span className={styles.keyCap}>W/↑/Space/Enter</span> 점프{hud.relics.includes('doubleJump') ? '(2단)' : ''}
                  · <span className={styles.keyCap}>Q</span> 교체
                  · <span className={styles.keyCap}>F</span> {(PARTY_MEMBERS[hud.activeChar || 'hero'] || PARTY_MEMBERS.hero).fieldSkillName}
                </div>
                <div>🪝 갈고리 앵커·🔨 타격 오브제·✨ 순간이동(F)으로 틈새를 멋지게 돌파하자!</div>
              </>
            )}
          </div>
        )}

        {/* ADMIN-ONLY Chapter Free Warp Modal (Visible ONLY to ADMIN강윤!) */}
        {isAdminTester && adminWarpOpen && (
          <div className={styles.menuOverlay} onClick={() => setAdminWarpOpen(false)}>
            <div className={styles.menuCard} onClick={(e) => e.stopPropagation()} style={{ borderColor: '#facc15' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 17, color: '#fef08a' }}>
                  🛠️ ADMIN 전용 챕터 자유 이동 & 루트 체크 패널 ({playerName})
                </strong>
                <button type="button" className={styles.pixelBtn} onClick={() => setAdminWarpOpen(false)}>닫기 (CapsLock)</button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" className={styles.pixelBtn} style={{ borderColor: '#facc15', color: '#fef08a' }} onClick={() => handleAdminSetRoute('pacifist')}>
                  💛 불살 루트 (Ch.8: 마력)
                </button>
                <button type="button" className={styles.pixelBtn} style={{ borderColor: '#38bdf8', color: '#bae6fd' }} onClick={() => handleAdminSetRoute('neutral')}>
                  ⚖️ 노말 루트 (Ch.8: 괴한)
                </button>
                <button type="button" className={styles.pixelBtn} style={{ borderColor: '#f43f5e', color: '#fda4af' }} onClick={() => handleAdminSetRoute('genocide')}>
                  💀 몰살 루트 (Ch.8: 엄마)
                </button>
                <button type="button" className={styles.pixelBtn} style={{ borderColor: '#c084fc', color: '#f0abfc' }} onClick={handleAdminMaxGear}>
                  ✨ 8유물·황금돌돌이 풀세팅
                </button>
                <button
                  type="button"
                  className={styles.pixelBtn}
                  style={{ borderColor: '#4ade80', color: '#86efac' }}
                  onClick={() => {
                    const pState = playerStateRef.current;
                    pState.party = ['hero', 'mage', 'archer'];
                    pState.tp = 100;
                    soundEngine.sfx('relic');
                    saveGame(pState);
                    syncHud();
                    showToast('👥 [ADMIN] 3인 파티 (리키·류나·카이) 전원 합류 + TP 100%!');
                  }}
                >
                  👥 3인 파티 전원 합류 (류나+카이)
                </button>
                <button
                  type="button"
                  className={styles.pixelBtn}
                  style={{ borderColor: '#f43f5e', color: '#fda4af', background: '#2b0918' }}
                  onClick={() => {
                    const pState = playerStateRef.current;
                    pState.party = Array.isArray(pState.party) ? [...pState.party] : ['hero'];
                    if (pState.party.includes('glitch')) {
                      pState.party = pState.party.filter((id) => id !== 'glitch');
                      if (pState.activeChar === 'glitch') pState.activeChar = 'hero';
                      soundEngine.sfx('menuMove');
                      showToast('👾 [ADMIN] 비밀 동료 ERR-00 해제 (일반 난이도 복귀)');
                    } else {
                      pState.party.push('glitch');
                      soundEngine.sfx('gravityFlip');
                      showToast('⚠️ [ADMIN] 비밀 동료 ERR-00 강제 합류!! (에러 발생 · 난이도 극한 · 초화력!)');
                    }
                    saveGame(pState);
                    syncHud();
                  }}
                >
                  {(hud.party || []).includes('glitch') ? '👾 ERR-00 해제' : '👾 비밀 동료 ERR-00 영입'}
                </button>
                <button
                  type="button"
                  className={styles.pixelBtn}
                  style={{ borderColor: '#f472b6', color: '#fbcfe8' }}
                  onClick={() => {
                    const pState = playerStateRef.current;
                    pState.party = ['hero', 'mage', 'archer'];
                    setAdminWarpOpen(false);
                    startCutscene('party_powerup_cheer', () => {
                      setScreen('explore');
                      roomSimRef.current.cheerTimer = 2.6;
                      syncHud();
                    });
                  }}
                >
                  🎉 3인 파워업 기쁨 애니 보기
                </button>
                <button
                  type="button"
                  className={styles.pixelBtn}
                  style={{ borderColor: '#38bdf8', color: '#bae6fd', background: '#0c2135' }}
                  onClick={() => {
                    const pState = playerStateRef.current;
                    pState.party = Array.from(new Set([...(pState.party || ['hero']), 'mage', 'archer']));
                    setAdminWarpOpen(false);
                    setMeta(recordEndingInMeta('pacifist'));
                    startCutscene('ending_pacifist', () => {
                      const snap = {
                        playTimeSec: pState.playTimeSec || 0,
                        level: pState.level || 1,
                        kills: pState.kills || 0,
                        spares: pState.spares || 0,
                        relics: [...(pState.relics || [])],
                        endingReached: 'pacifist',
                        worldWasReset: true,
                      };
                      clearRunSave();
                      setHasSave(false);
                      const fresh = createInitialPlayerState(pState.name || '리키');
                      fresh.endingReached = 'pacifist';
                      fresh.worldWasReset = true;
                      fresh._endingSnapshot = snap;
                      playerStateRef.current = fresh;
                      setRidingBoard(false);
                      ridingBoardRef.current = false;
                      setScreen('ch4clear');
                      soundEngine.playBgm('victory');
                      showToast('↺ 서로 떨어졌다가 마지막에 다 같이 다시 만나고, 세계가 처음으로 리셋되었습니다!!', 5000);
                      syncHud();
                    });
                  }}
                >
                  🎬 엔딩(이별→재회→리셋) 미리보기
                </button>
                <button type="button" className={styles.pixelBtn} style={{ borderColor: '#64748b' }} onClick={handleAdminFullReset}>
                  🔄 세이브 완전초기화
                </button>
              </div>

              <div className={styles.gridTwo}>
                {[
                  { label: '🏪 신비한 차원 상점 (비밀 공간)', roomId: 'shop_room' },
                  { label: '🌙 별빛 경계 다락방 (류나 영입 맵)', roomId: 'ryuna_sanctuary' },
                  { label: '💎 거울 호수 쉼터 (카이 영입 맵)', roomId: 'kai_mirror_grove' },
                  { label: 'Ch.0 평화 아침 (불살 에필로그)', roomId: 'ch0_epilogue' },
                  { label: 'Ch.1-1 우리 집 (시작)', roomId: 'ch1_home' },
                  { label: 'Ch.1-2 지하 세탁실 (보스 앞)', roomId: 'ch1_laundry', spawn: { bossId: 'ambush_washer' } },
                  { label: 'Ch.2 밤의 공원 (시작)', roomId: 'ch2_park' },
                  { label: 'Ch.2 시계탑 보스 앞', roomId: 'ch2_park', spawn: { bossId: 'ambush_clockknight' } },
                  { label: 'Ch.3 험준한 산 (시작)', roomId: 'ch3_mountain' },
                  { label: 'Ch.3 송전탑 보스 앞', roomId: 'ch3_mountain', spawn: { bossId: 'ambush_pylon' } },
                  { label: '📺 Ch.4 생방송 TV 스튜디오 (비전 TV쇼!)', roomId: 'ch9_tv_studio' },
                  { label: 'Ch.5 괴한의 아지트 (시작)', roomId: 'ch4_hideout' },
                  { label: 'Ch.5 괴한 1차전 앞', roomId: 'ch4_hideout', spawn: { bossId: 'ambush_villain' } },
                  { label: 'Ch.6 숨겨진 수련장 (시작)', roomId: 'ch5_training' },
                  { label: 'Ch.6 펀칭백 사범 앞', roomId: 'ch5_training', spawn: { bossId: 'ambush_punchbag' } },
                  { label: 'Ch.7 비밀 마력 실험실 (시작)', roomId: 'ch6_lab' },
                  { label: 'Ch.7 주입기 코어 보스 앞', roomId: 'ch6_lab', spawn: { bossId: 'ambush_lab_core' } },
                  { label: 'Ch.8 거울 세계 (시작)', roomId: 'ch7_mirror' },
                  { label: 'Ch.8 거울 속 [괴물화된 나] 앞', roomId: 'ch7_mirror', spawn: { bossId: 'ambush_mirror_monster_self' } },
                  { label: '😈 Ch.9 폭주한 반괴 류나 앞', roomId: 'ch8_finale', spawn: { bossId: 'ambush_ryuna_monster' } },
                  { label: 'Ch.9 최후의 결전장 (최종 보스 앞!)', roomId: 'ch8_finale', spawn: { bossId: 'ambush_ch8_final' } },
                  { label: 'Ch.??? 침묵의 공허 (몰살 세계)', roomId: 'ch_void' },
                ].map((dest) => (
                  <button
                    key={dest.label}
                    type="button"
                    className={styles.subOptionBtn}
                    onClick={() => handleAdminWarp(dest.roomId, dest.spawn || null)}
                  >
                    <span className={styles.subOptionTitle}>🚀 {dest.label}</span>
                  </button>
                ))}
              </div>

              <div style={{ marginTop: 14, paddingTop: 12, borderTop: '2px solid rgba(250, 204, 21, 0.35)' }}>
                <strong style={{ display: 'block', marginBottom: 8, fontSize: 14, color: '#fde047' }}>
                  👑 챕터별 히든 보스 (Ch.1 ~ Ch.8 · 깊은 비밀 조건 3곳 달성 시 봉인 해제!)
                </strong>
                <div className={styles.gridTwo}>
                  {HIDDEN_BOSS_LIST.map((hb) => {
                    const hbInfo = HIDDEN_BOSS_BY_ROOM[hb.roomId];
                    const clues = hbInfo?.clues || [];
                    const foundCnt = clues.filter((c) => (hud.foundHiddenClues || []).includes(c.id)).length;
                    const unlocked = (hud.unlockedHiddenBosses || []).includes(hb.enemyId) || (hud.defeatedAmbushes || []).includes(hb.id);
                    const cleared = (hud.defeatedAmbushes || []).includes(hb.id);
                    return (
                      <div key={hb.id} style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className={styles.subOptionBtn}
                          style={{ flex: 1, borderColor: cleared ? '#4ade80' : unlocked ? '#f59e0b' : '#64748b' }}
                          onClick={() => handleAdminWarp(hb.roomId, { hiddenBoss: true })}
                        >
                          <span className={styles.subOptionTitle}>
                            {cleared ? '🏆' : unlocked ? '🔓' : `🔒 ${foundCnt}/3`} {hb.name}
                          </span>
                        </button>
                        {!unlocked && (
                          <button
                            type="button"
                            className={styles.pixelBtn}
                            style={{ borderColor: '#38bdf8', color: '#bae6fd', fontSize: 11, whiteSpace: 'nowrap' }}
                            onClick={() => handleAdminWarp(hb.roomId, { hiddenClue: true })}
                            title="다음 숨겨진 깊은 비밀 조건 위치로 워프"
                          >
                            🔍 단서
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Luxury 27-Track OST Jukebox Modal (🎵 사운드트랙 감상실!) */}
        {jukeboxOpen && (() => {
          const filteredTracks = BGM_CATALOG.filter((t) => jukeboxCat === 'all' || t.category === jukeboxCat);
          const curInfo = BGM_CATALOG.find((t) => t.id === jukeboxTrack) || BGM_CATALOG[0];
          return (
            <div className={styles.menuOverlay} onClick={() => setJukeboxOpen(false)}>
              <div className={styles.menuCard} onClick={(e) => e.stopPropagation()} style={{ borderColor: '#e879f9' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 10 }}>
                  <strong style={{ fontSize: 16, color: '#f5d0fe' }}>
                    🎵 UMRPG 고급 사운드트랙 주크박스 ({BGM_CATALOG.length}곡)
                  </strong>
                  <button type="button" className={styles.pixelBtn} onClick={() => setJukeboxOpen(false)}>
                    닫기 (CapsLock)
                  </button>
                </div>
                <div
                  style={{
                    marginBottom: 10,
                    padding: '8px 12px',
                    background: 'rgba(46, 16, 101, 0.72)',
                    border: '2px solid #c084fc',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    fontSize: 12,
                  }}
                >
                  <div>
                    <div style={{ color: '#fde047', fontWeight: 700 }}>▶ 재생 중: {curInfo?.title}</div>
                    <div style={{ color: '#e9d5ff', fontSize: 11 }}>{curInfo?.mood} · {curInfo?.bpm} BPM (멀티트랙 신스 + 에코)</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: '#bae6fd' }}>🔊 볼륨</span>
                    <input
                      type="range"
                      min="0.05"
                      max="0.55"
                      step="0.03"
                      value={bgmVol}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setBgmVol(v);
                        soundEngine.setBgmVolume(v);
                      }}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
                  {[
                    { id: 'all', label: `전체 (${BGM_CATALOG.length})` },
                    { id: 'chapter', label: '🗺️ 챕터·비밀맵' },
                    { id: 'battle', label: '⚔️ 전투·보스·히든' },
                    { id: 'special', label: '✨ 타이틀·상점·특수' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`${styles.pixelBtn} ${jukeboxCat === tab.id ? styles.pixelBtnPrimary : ''}`}
                      onClick={() => setJukeboxCat(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className={styles.gridTwo}>
                  {filteredTracks.map((tr) => {
                    const playing = jukeboxTrack === tr.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        className={`${styles.subOptionBtn} ${playing ? styles.subOptionGold : ''}`}
                        style={{ borderColor: playing ? '#fde047' : '#475569' }}
                        onClick={() => {
                          soundEngine.ensureContext();
                          if (muted) {
                            setMuted(false);
                            soundEngine.setMuted(false);
                          }
                          soundEngine.playBgm(tr.id);
                          setJukeboxTrack(tr.id);
                        }}
                      >
                        <span className={styles.subOptionTitle} style={{ color: playing ? '#fde047' : '#f8fafc' }}>
                          {playing ? '🔊 ' : '▶ '}{tr.title}
                        </span>
                        <span className={styles.subOptionDesc}>
                          {tr.mood} · {tr.bpm} BPM
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Player Fast-Travel & Transportation Modal (🚂 Starlight Express & 🛹 Magic Hoverboard!) */}
        {screen === 'explore' && transportOpen && (
          <div className={styles.menuOverlay} onClick={() => setTransportOpen(false)}>
            <div className={styles.menuCard} onClick={(e) => e.stopPropagation()} style={{ borderColor: '#38bdf8' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ fontSize: 16, color: '#bae6fd' }}>
                  🚂 별빛 차원 급행열차 · 챕터 이동수단 (T)
                </strong>
                <button type="button" className={styles.pixelBtn} onClick={() => setTransportOpen(false)}>
                  닫기 (CapsLock)
                </button>
              </div>
              {hud.hasHoverboard && (
                <div
                  style={{
                    marginBottom: 12,
                    padding: '8px 12px',
                    background: 'rgba(12, 33, 53, 0.92)',
                    border: `2px solid ${ridingBoard ? '#fde047' : '#38bdf8'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ fontSize: 12, color: '#e0f2fe' }}>
                    <strong style={{ color: '#fde047' }}>🛹 마력 호버보드 (V키 · 이스터에그 아이템)</strong> — 넓은 챕터 맵을 1.58배 속도로 날아다닙니다!
                  </div>
                  <button
                    type="button"
                    className={styles.pixelBtn}
                    style={{
                      borderColor: ridingBoard ? '#f43f5e' : '#4ade80',
                      color: ridingBoard ? '#fecdd3' : '#86efac',
                    }}
                    onClick={toggleHoverboard}
                  >
                    {ridingBoard ? '🛹 호버보드 내리기' : '🛹 호버보드 탑승!!'}
                  </button>
                </div>
              )}
              <p style={{ margin: '0 0 10px', fontSize: 12, color: '#94a3b8' }}>
                한 번이라도 방문한 챕터는 정류장이 자동 개통되어 열차로 즉시 이동할 수 있습니다!
              </p>
              <div className={styles.gridTwo}>
                {TRANSPORT_STOPS.map((stop) => {
                  const visited = stop.alwaysOpen || (hud.visitedRooms || []).includes(stop.roomId);
                  const isHere = hud.roomId === stop.roomId;
                  return (
                    <button
                      key={stop.roomId}
                      type="button"
                      disabled={!visited || isHere}
                      className={`${styles.subOptionBtn} ${isHere ? styles.subOptionGold : ''}`}
                      style={{
                        opacity: visited ? 1 : 0.45,
                        borderColor: isHere ? '#fde047' : visited ? '#38bdf8' : '#334155',
                      }}
                      onClick={() => handleBoardTrain(stop)}
                    >
                      <span className={styles.subOptionTitle} style={{ color: isHere ? '#fde047' : visited ? '#e0f2fe' : '#64748b' }}>
                        {isHere ? '📍 ' : visited ? `${stop.icon} ` : '🔒 '}
                        {visited ? stop.name : typeof stop.chapter === 'number' ? `Ch.${stop.chapter} ??? 정류장` : '비밀 구역 ??? 정류장'}
                      </span>
                      <span className={styles.subOptionDesc}>
                        {isHere ? '현재 정차 중인 역입니다' : visited ? `🚂 열차 탑승 — ${stop.subtitle}` : '직접 도착하면 정류장이 개통됩니다!'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Mysterious Dimensional Shop Modal (Undertale/Deltarune Style!) */}
        {screen === 'explore' && shopOpen && (
          <div className={styles.menuOverlay} onClick={() => setShopOpen(false)}>
            <div className={styles.menuCard} onClick={(e) => e.stopPropagation()} style={{ borderColor: '#facc15' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <strong style={{ fontSize: 17, color: '#fef08a' }}>
                  🏪 신비한 차원 상점 · 미스터 별빛의 가게
                </strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ color: '#facc15', fontSize: 15, fontWeight: 700 }}>💰 {hud.gold}G</span>
                  <button type="button" className={styles.pixelBtn} onClick={() => setShopOpen(false)}>나가기 (CapsLock)</button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 14, alignItems: 'center', padding: 12, background: '#05070f', border: '3px solid #ffffff' }}>
                <PortraitBox who="shopkeeper" expr="happy" isTalking={false} monsterStage={0} />
                <div style={{ flex: 1 }}>
                  <div style={{ color: '#fde047', fontSize: 13, marginBottom: 4 }}>* 🎩 차원 상인 미스터 별빛</div>
                  <div style={{ color: '#f8fafc', fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-line' }}>{shopSpeech}</div>
                </div>
              </div>

              <div className={styles.menuTabs}>
                {[
                  ['gear', '⚔️ 무기·방어구 구매'],
                  ['item', '🎒 소비 아이템 구매'],
                  ['sell', '💰 물건 팔기 (SELL)'],
                  ['talk', '💬 상인과 대화'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`${styles.tabBtn} ${shopTab === id ? styles.tabBtnActive : ''}`}
                    onClick={() => { setShopTab(id); soundEngine.sfx('menuMove'); }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {(shopTab === 'gear' || shopTab === 'buy') && (
                <div className={styles.gridTwo}>
                  <div>
                    <h4 style={{ margin: '0 0 8px', color: '#38bdf8' }}>⚔️ 상점 무기 (WEAPONS)</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {SHOP_STOCK.filter((e) => e.type === 'weapon').map((entry) => {
                        const owned = (hud.weapons || []).includes(entry.weaponId);
                        const canAfford = (hud.gold || 0) >= entry.price;
                        return (
                          <div key={entry.id} className={`${styles.infoCard} ${owned ? styles.infoCardUnlocked : ''}`}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <ItemPic id={entry.weaponId} size={38} borderColor="#38bdf8" />
                                <strong style={{ fontSize: 13, color: owned ? '#86efac' : '#f8fafc' }}>{entry.name}</strong>
                              </div>
                              <button
                                type="button"
                                className={styles.pixelBtn}
                                disabled={owned || !canAfford}
                                style={{ borderColor: owned ? '#22c55e' : canAfford ? '#facc15' : '#475569', color: owned ? '#86efac' : canAfford ? '#fef08a' : '#64748b' }}
                                onClick={() => handleBuyShopItem(entry)}
                              >
                                {owned ? '보유 중' : `${entry.price}G 구매`}
                              </button>
                            </div>
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>{entry.desc}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <h4 style={{ margin: '0 0 8px', color: '#4ade80' }}>🛡️ 상점 방어구 (ARMORS)</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {SHOP_STOCK.filter((e) => e.type === 'armor').map((entry) => {
                        const owned = (hud.armors || []).includes(entry.armorId);
                        const canAfford = (hud.gold || 0) >= entry.price;
                        return (
                          <div key={entry.id} className={`${styles.infoCard} ${owned ? styles.infoCardUnlocked : ''}`}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <ItemPic id={entry.armorId} size={38} borderColor="#4ade80" />
                                <strong style={{ fontSize: 13, color: owned ? '#86efac' : '#f8fafc' }}>{entry.name}</strong>
                              </div>
                              <button
                                type="button"
                                className={styles.pixelBtn}
                                disabled={owned || !canAfford}
                                style={{ borderColor: owned ? '#22c55e' : canAfford ? '#facc15' : '#475569', color: owned ? '#86efac' : canAfford ? '#fef08a' : '#64748b' }}
                                onClick={() => handleBuyShopItem(entry)}
                              >
                                {owned ? '보유 중' : `${entry.price}G 구매`}
                              </button>
                            </div>
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>{entry.desc}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {shopTab === 'item' && (
                <div className={styles.gridTwo}>
                  {SHOP_STOCK.filter((e) => e.category === 'item').map((entry) => {
                    const canAfford = (hud.gold || 0) >= entry.price;
                    return (
                      <div key={entry.id} className={styles.infoCard}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <ItemPic id={entry.itemId} size={38} borderColor="#fde047" />
                            <strong style={{ fontSize: 14, color: '#f8fafc' }}>{entry.name}</strong>
                          </div>
                          <button
                            type="button"
                            className={styles.pixelBtn}
                            disabled={!canAfford}
                            style={{ borderColor: canAfford ? '#facc15' : '#475569', color: canAfford ? '#fef08a' : '#64748b' }}
                            onClick={() => handleBuyShopItem(entry)}
                          >
                            {entry.price}G 구매
                          </button>
                        </div>
                        <span style={{ fontSize: 12, color: '#94a3b8' }}>{entry.desc}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {shopTab === 'sell' && (
                <div className={styles.gridTwo}>
                  <div>
                    <h4 style={{ margin: '0 0 8px', color: '#facc15' }}>⚔️ 보유 무기 · 🛡️ 방어구 팔기</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {(hud.weapons || []).map((wId) => {
                        const wp = WEAPONS[wId];
                        if (!wp) return null;
                        const eq = hud.weaponId === wId;
                        const price = Math.max(30, wp.atk * 5);
                        return (
                          <div key={`sw_${wId}`} className={styles.infoCard}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <ItemPic id={wId} size={34} borderColor={wp.color || '#38bdf8'} />
                                <strong style={{ fontSize: 13 }}>{wp.name} (ATK {wp.atk})</strong>
                              </div>
                              <button
                                type="button"
                                className={styles.pixelBtn}
                                disabled={eq}
                                onClick={() => handleSellShopItem('weapon', wId, price, wp.name)}
                              >
                                {eq ? '장착 중' : `+${price}G 팔기`}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {(hud.armors || ['hoodie']).map((aId) => {
                        const ar = ARMORS[aId];
                        if (!ar) return null;
                        const eq = (hud.armorId || 'hoodie') === aId;
                        const price = Math.max(25, ar.def * 12);
                        return (
                          <div key={`sa_${aId}`} className={styles.infoCard}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <ItemPic id={aId} size={34} borderColor={ar.color || '#a855f7'} />
                                <strong style={{ fontSize: 13 }}>{ar.name} (DEF {ar.def})</strong>
                              </div>
                              <button
                                type="button"
                                className={styles.pixelBtn}
                                disabled={eq}
                                onClick={() => handleSellShopItem('armor', aId, price, ar.name)}
                              >
                                {eq ? '장착 중' : `+${price}G 팔기`}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <h4 style={{ margin: '0 0 8px', color: '#4ade80' }}>🍙 소비 아이템 팔기</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {Object.keys(hud.inventory || {}).length === 0 ? (
                        <p style={{ fontSize: 13, color: '#94a3b8' }}>팔 수 있는 소비 아이템이 없습니다.</p>
                      ) : (
                        Object.entries(hud.inventory).map(([itemId, count]) => {
                          const it = CONSUMABLES[itemId];
                          if (!it) return null;
                          const shopMatch = SHOP_STOCK.find((s) => s.itemId === itemId);
                          const sellPrice = Math.max(12, Math.round((shopMatch?.price || 40) * 0.6));
                          return (
                            <div key={`si_${itemId}`} className={styles.infoCard}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <ItemPic id={itemId} size={34} borderColor={it.color || '#4ade80'} />
                                  <strong style={{ fontSize: 13 }}>{it.name} ×{count}</strong>
                                </div>
                                <button
                                  type="button"
                                  className={styles.pixelBtn}
                                  onClick={() => handleSellShopItem('item', itemId, sellPrice, it.name)}
                                >
                                  +{sellPrice}G 팔기
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {shopTab === 'talk' && (
                <div className={styles.gridTwo}>
                  {SHOP_TOPICS.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      className={styles.subOptionBtn}
                      onClick={() => {
                        setShopSpeech(topic.text);
                        soundEngine.sfx('menuSelect');
                        if (topic.unlocksLore) {
                          unlockCharacterLore(topic.unlocksLore, topic.loreToast);
                        }
                      }}
                    >
                      <span className={styles.subOptionTitle}>{topic.label}</span>
                      <span className={styles.subOptionDesc}>미스터 별빛에게 물어보기</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Pause Menu */}
        {screen === 'explore' && menuOpen && (
          <div className={styles.menuOverlay} onClick={() => setMenuOpen(false)}>
            <div className={styles.menuCard} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 17 }}>
                  📘 UMRPG · LV.{hud.level} (EXP {hud.exp}/{hud.nextExp}) · 💰 {hud.gold}G · ⏱ {formatPlayTime(hud.playTimeSec)}
                </strong>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className={styles.pixelBtn}
                    onClick={() => {
                      setMenuOpen(false);
                      setScreen('title');
                      soundEngine.playBgm('title');
                    }}
                  >
                    🏠 타이틀
                  </button>
                  <button type="button" className={styles.pixelBtn} onClick={() => setMenuOpen(false)}>닫기 (CapsLock)</button>
                </div>
              </div>
              <div className={styles.menuTabs}>
                {[
                  ['items', '🎒 무기 & 아이템'],
                  ['party', `👥 동료 프로필 (${(hud.party || ['hero']).length}/3)`],
                  ['relics', `✨ 8명의 유물 (${hud.relics.length}/8)`],
                  ['map', '🗺️ Ch.1~9 여정'],
                ].map(([id, label]) => (
                  <button key={id} type="button" className={`${styles.tabBtn} ${menuTab === id ? styles.tabBtnActive : ''}`} onClick={() => setMenuTab(id)}>
                    {label}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSecretCodeSubmit(secretCodeInput);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  flexWrap: 'wrap',
                  padding: '6px 10px',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1.5px solid #475569',
                }}
              >
                <span style={{ fontSize: 12, color: '#fde047', fontWeight: 700 }}>⌨️ 비밀 코드:</span>
                <input
                  id="umrpg-secret-code"
                  type="text"
                  maxLength={16}
                  value={secretCodeInput}
                  onChange={(e) => setSecretCodeInput(e.target.value)}
                  placeholder="모바일용 비밀 코드 입력..."
                  style={{
                    flex: '1 1 140px',
                    padding: '4px 8px',
                    background: '#020617',
                    border: '1.5px solid #38bdf8',
                    color: '#f8fafc',
                    fontFamily: 'inherit',
                    fontSize: 12,
                  }}
                />
                <button type="submit" className={`${styles.pixelBtn} ${styles.pixelBtnPrimary}`}>
                  입력
                </button>
              </form>
              {menuTab === 'party' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {['hero', 'mage', 'archer'].map((mId) => {
                    const m = PARTY_MEMBERS[mId];
                    const joined = (hud.party || ['hero']).includes(mId);
                    const isActive = (hud.activeChar || 'hero') === mId;
                    const loreKnown = (hud.discoveredLore || []).includes(m.loreKey);
                    const displaySpecies = loreKnown ? m.species : m.speciesHidden;
                    const displayOrigin = loreKnown ? m.origin : m.originHidden;
                    const displayBio = loreKnown ? m.bio : m.bioHidden;
                    return (
                      <div
                        key={mId}
                        className={`${styles.infoCard} ${joined ? styles.infoCardUnlocked : ''}`}
                        style={{ display: 'flex', flexDirection: 'row', gap: 14, alignItems: 'center', borderColor: isActive ? m.color : undefined }}
                      >
                        <PortraitBox
                          who={joined ? m.portrait : 'doldoli'}
                          expr="happy"
                          isTalking={false}
                          monsterStage={mId === 'hero' ? getMonsterStage(hud) : 0}
                        />
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <strong style={{ color: joined ? m.accent : '#64748b', fontSize: 15 }}>
                              {joined
                                ? `${m.name} (${m.gender}) — ${displaySpecies}`
                                : `??? (${mId === 'mage' ? 'Ch.1 별도 비밀 맵에서 합류' : 'Ch.2 별도 비밀 맵에서 합류'})`}
                              {joined && loreKnown && (
                                <span style={{ marginLeft: 8, fontSize: 11, color: '#fde047' }}>✨ 진실 해금</span>
                              )}
                            </strong>
                            {joined && (
                              <div style={{ display: 'flex', gap: 6 }}>
                                {mId === 'mage' && (
                                  <button
                                    type="button"
                                    className={styles.pixelBtn}
                                    style={{ borderColor: '#c084fc', color: '#f0abfc' }}
                                    onClick={() => {
                                      setMenuOpen(false);
                                      const retBgm = TOPDOWN_ROOMS[playerStateRef.current.roomId]?.bgm || 'ch1_home';
                                      startCutscene('ryuna_detailed_tutorial', () => {
                                        setScreen('explore');
                                        soundEngine.playBgm(retBgm);
                                        syncHud();
                                      });
                                    }}
                                  >
                                    📖 튜토리얼 다시 듣기
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className={styles.pixelBtn}
                                  disabled={isActive}
                                  onClick={() => switchActiveCharacter(mId)}
                                >
                                  {isActive ? '조작 중' : '교체'}
                                </button>
                              </div>
                            )}
                          </div>
                          {joined ? (
                            <>
                              <span style={{ fontSize: 12, color: '#fde047' }}>
                                출신: {displayOrigin} · 무기: {m.weapon} · F능력: {m.fieldSkillName}
                              </span>
                              <span style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>{displayBio}</span>
                              {!loreKnown && (
                                <span style={{ fontSize: 11, color: '#94a3b8' }}>
                                  🔒 모험 중 숨겨진 설정을 알게 되면 자동으로 표시됩니다.
                                </span>
                              )}
                            </>
                          ) : (
                            <span style={{ fontSize: 12, color: '#94a3b8' }}>
                              모험을 진행하며 새로운 동료를 만나보자!
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Chapter Skill Unlock Progress (1 per Chapter) & Synergy Discovery Book */}
                  <div className={styles.infoCard} style={{ borderColor: '#f59e0b', gap: 6 }}>
                    <strong style={{ color: '#fde047', fontSize: 13 }}>
                      ⚡ 챕터별 습득 스킬 (Ch.1~8 · 챕터당 1개 · 현재 {getUnlockedChapterNum(hud)}/8)
                    </strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {BATTLE_SKILLS.filter((s) => !s.isSynergy && !s.isSystemSkill).map((sk) => {
                        const unlocked = isSkillUnlockedForState(sk, { ...hud, party: ['hero', 'mage', 'archer'] });
                        return (
                          <span
                            key={sk.id}
                            style={{
                              fontSize: 11,
                              padding: '3px 7px',
                              border: `1px solid ${unlocked ? '#38bdf8' : '#334155'}`,
                              background: unlocked ? 'rgba(14, 165, 233, 0.14)' : 'rgba(15, 23, 42, 0.6)',
                              color: unlocked ? '#e0f2fe' : '#64748b',
                            }}
                          >
                            {unlocked ? `Ch.${sk.unlockChapter} ${sk.name}` : `🔒 Ch.${sk.unlockChapter} 미습득`}
                          </span>
                        );
                      })}
                    </div>
                    <strong style={{ color: '#e879f9', fontSize: 13, marginTop: 4 }}>
                      🔮 시너지 발견 도감 ({(hud.discoveredSynergies || []).length}/{SYNERGY_SKILLS.length}) — 같은 턴에 동료 스킬을 조합해 발견!
                    </strong>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {SYNERGY_SKILLS.map((syn) => {
                        const found = (hud.discoveredSynergies || []).includes(syn.id);
                        return (
                          <span key={syn.id} style={{ fontSize: 11, color: found ? '#fde047' : '#64748b' }}>
                            {found
                              ? `✨ ${syn.name} (TP ${syn.tpCost}) — 조합: ${syn.comboHint}`
                              : `🔒 ??? — 전투에서 동료 스킬들을 같은 턴에 조합해보자!`}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
              {menuTab === 'items' && (
                <div className={styles.gridTwo}>
                  <div>
                    <h4 style={{ margin: '0 0 8px', color: '#38bdf8' }}>🔨 현실 무기</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {hud.weapons.map((wId) => {
                        const wp = WEAPONS[wId];
                        if (!wp) return null;
                        const eq = hud.weaponId === wId;
                        return (
                          <div key={wId} className={`${styles.infoCard} ${eq ? styles.infoCardUnlocked : ''}`}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <ItemPic id={wId} size={42} borderColor={wp.color || '#38bdf8'} />
                                <strong>{wp.name} (ATK {wp.atk})</strong>
                              </div>
                              <button type="button" className={styles.pixelBtn} disabled={eq} onClick={() => handleEquipWeapon(wId)}>
                                {eq ? '장착 중' : '장착'}
                              </button>
                            </div>
                            <span style={{ fontSize: 12, color: '#94a3b8' }}>{wp.desc}</span>
                          </div>
                        );
                      })}
                    </div>
                    <h4 style={{ margin: '12px 0 8px', color: '#a855f7' }}>🛡️ 방어구 (ARMOR)</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {(hud.armors || ['hoodie']).map((aId) => {
                        const ar = ARMORS[aId];
                        if (!ar) return null;
                        const eq = (hud.armorId || 'hoodie') === aId;
                        return (
                          <div key={aId} className={`${styles.infoCard} ${eq ? styles.infoCardUnlocked : ''}`}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <ItemPic id={aId} size={42} borderColor={ar.color || '#a855f7'} />
                                <strong>{ar.name} (DEF {ar.def})</strong>
                              </div>
                              <button type="button" className={styles.pixelBtn} disabled={eq} onClick={() => handleEquipArmor(aId)}>
                                {eq ? '장착 중' : '장착'}
                              </button>
                            </div>
                            <span style={{ fontSize: 12, color: '#94a3b8' }}>{ar.desc}</span>
                          </div>
                        );
                      })}
                    </div>
                    {hud.hasHoverboard && (
                      <>
                        <h4 style={{ margin: '12px 0 8px', color: '#fde047' }}>✨ 이스터에그 특수 아이템</h4>
                        <div className={`${styles.infoCard} ${styles.infoCardUnlocked}`} style={{ borderColor: '#38bdf8' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <ItemPic id="hoverboard" size={42} borderColor="#38bdf8" />
                              <strong style={{ color: '#fde047' }}>마력 호버보드 (V키)</strong>
                            </div>
                            <button
                              type="button"
                              className={styles.pixelBtn}
                              onClick={() => { setMenuOpen(false); toggleHoverboard(); }}
                            >
                              {ridingBoard ? '내리기' : '탑승!'}
                            </button>
                          </div>
                          <span style={{ fontSize: 12, color: '#bae6fd' }}>
                            비밀 코드 [item]으로 발견한 전설의 호버보드! 맵 이동 속도가 1.58배 빨라집니다.
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                  <div>
                    <h4 style={{ margin: '0 0 8px', color: '#4ade80' }}>🍙 소비 아이템</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {Object.keys(hud.inventory).length === 0 ? (
                        <p style={{ fontSize: 13, color: '#94a3b8' }}>보유한 아이템이 없습니다.</p>
                      ) : (
                        Object.entries(hud.inventory).map(([itemId, count]) => {
                          const it = CONSUMABLES[itemId];
                          if (!it) return null;
                          return (
                            <div key={itemId} className={styles.infoCard}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <ItemPic id={itemId} size={42} borderColor={it.color || '#4ade80'} />
                                  <strong>{it.name} ×{count}</strong>
                                </div>
                                <button type="button" className={styles.pixelBtn} onClick={() => handleUseInventoryInMenu(itemId)}>사용</button>
                              </div>
                              <span style={{ fontSize: 12, color: '#94a3b8' }}>{it.desc}</span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}
              {menuTab === 'relics' && (
                <div className={styles.gridTwo}>
                  {RELICS.map((r) => {
                    const unlocked = hud.relics.includes(r.id);
                    return (
                      <div key={r.id} className={`${styles.infoCard} ${unlocked ? styles.infoCardUnlocked : ''}`}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {unlocked ? (
                            <ItemPic id={r.id} size={44} borderColor={r.color || '#fde047'} />
                          ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 44, height: 44, background: '#0f172a', border: '2px dashed #475569', color: '#64748b', fontSize: 16, flexShrink: 0 }}>?</span>
                          )}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <strong style={{ color: unlocked ? r.color : '#64748b' }}>
                              {r.order}. {unlocked ? `${r.owner}의 ${r.itemName}` : `??? (${r.owner})`}
                            </strong>
                            <span style={{ fontSize: 13, color: '#f8fafc' }}>능력: {unlocked ? r.abilityName : r.howToGet}</span>
                          </div>
                        </div>
                        <span style={{ fontSize: 12, color: '#94a3b8' }}>
                          {unlocked ? `${r.shortDesc} — "${r.story}"` : '옆면 시점 높은 선반이나 스토리 진행으로 발견!'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
              {menuTab === 'map' && (() => {
                const clearedHidden = HIDDEN_BOSS_LIST.filter((hb) => (hud.defeatedAmbushes || []).includes(hb.id)).length;
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className={styles.gridTwo}>
                      {TOPDOWN_ORDER.map((rId) => {
                        const rm = TOPDOWN_ROOMS[rId];
                        const visited = hud.visitedRooms.includes(rId);
                        const isHere = hud.roomId === rId;
                        return (
                          <div key={rId} className={`${styles.infoCard} ${isHere ? styles.infoCardUnlocked : ''}`}>
                            <strong style={{ color: isHere ? '#fde047' : visited ? '#e0f2fe' : '#64748b' }}>
                              {isHere ? '📍 ' : visited ? '✅ ' : '🔒 '}
                              {visited ? `${rm.code} · ${rm.name}` : rm.chapter === 'void' ? 'Ch.??? ???' : `Ch.${rm.chapter} ???`}
                            </strong>
                            <span style={{ fontSize: 12, color: '#94a3b8' }}>
                              {isHere ? '현재 위치' : visited ? '탐험 완료' : '아직 가보지 않은 곳'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div style={{ paddingTop: 10, borderTop: '2px solid rgba(250, 204, 21, 0.3)' }}>
                      <strong style={{ display: 'block', marginBottom: 8, fontSize: 14, color: '#fde047' }}>
                        👑 챕터별 히든 보스 격파 ({clearedHidden}/{HIDDEN_BOSS_LIST.length})
                      </strong>
                      <div className={styles.gridTwo}>
                        {HIDDEN_BOSS_LIST.map((hb) => {
                          const cleared = (hud.defeatedAmbushes || []).includes(hb.id);
                          return (
                            <div
                              key={hb.id}
                              className={`${styles.infoCard} ${cleared ? styles.infoCardUnlocked : ''}`}
                              style={{ borderColor: cleared ? '#4ade80' : '#475569' }}
                            >
                              <strong style={{ color: cleared ? '#86efac' : '#94a3b8' }}>
                                {cleared ? `🏆 ${hb.name}` : `🔒 Ch.${hb.chapter} 히든 보스 ???`}
                              </strong>
                              <span style={{ fontSize: 12, color: cleared ? '#fde047' : '#64748b' }}>
                                {cleared ? '격파 완료! (언제든 재도전 가능)' : `Ch.${hb.chapter} 맵 구석의 황금 빛 제단을 찾아보자!`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ paddingTop: 10, borderTop: '2px solid rgba(192, 132, 252, 0.3)' }}>
                      <strong style={{ display: 'block', marginBottom: 8, fontSize: 14, color: '#e879f9' }}>
                        🔮 비밀 엔딩 도감 ({['error404', 'dizzy', 'hoverboard'].filter((k) => (meta.clearedEndings || []).includes(k)).length}/3)
                      </strong>
                      <div className={styles.gridTwo}>
                        {[
                          {
                            id: 'error404',
                            title: '💻 ERROR 404 : WORLD NOT FOUND',
                            hint: '리키가 제외된 시스템 전투에서 콘솔에 ERROR를 404번...',
                          },
                          {
                            id: 'dizzy',
                            title: '🌀 인간 팽이 토네이도 (이상한 짓 ①)',
                            hint: '아무 맵에서나 제자리에서 방향키로 빙글빙글 30바퀴...?!',
                          },
                          {
                            id: 'hoverboard',
                            title: '🛹 전 우주 호버보드 배달왕 (이상한 짓 ②)',
                            hint: '숨겨진 이스터에그 아이템을 손에 넣어 상점 실내에서 20번...?!',
                          },
                        ].map((se) => {
                          const unlocked = (meta.clearedEndings || []).includes(se.id);
                          return (
                            <div
                              key={se.id}
                              className={`${styles.infoCard} ${unlocked ? styles.infoCardUnlocked : ''}`}
                              style={{ borderColor: unlocked ? '#e879f9' : '#475569' }}
                            >
                              <strong style={{ color: unlocked ? '#f5d0fe' : '#94a3b8' }}>
                                {unlocked ? `🏆 ${se.title}` : `🔒 비밀 엔딩 ???`}
                              </strong>
                              <span style={{ fontSize: 12, color: unlocked ? '#86efac' : '#64748b' }}>
                                {unlocked ? '달성 완료!' : `힌트: ${se.hint}`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {tvShowOpen && (
          <TvShowModal
            heroName={hud.name || '리키'}
            onClose={() => {
              setTvShowOpen(false);
              soundEngine.sfx('menuMove');
            }}
            onReward={(finalRatings) => {
              const p = playerStateRef.current;
              p.gold = (p.gold || 0) + 250;
              p.inventory.star_cookie = (p.inventory.star_cookie || 0) + 2;
              saveGame(p);
              setHasSave(true);
              syncHud();
              showToast(`📺 TV 쇼 촬영 완료!! 시청률 ${finalRatings.toLocaleString()} · +250G & [별빛 수제 쿠키 ×2] 획득!!`, 4500);
            }}
            onBossChallenge={() => {
              setTvShowOpen(false);
              const p = playerStateRef.current;
              soundEngine.ensureContext();
              soundEngine.sfx('modeShift');
              const b = createBattleState('tv_host_boss', p, 'boss_tv_host');
              battleRef.current = b;
              setBattleMenuIdx(0);
              setBattleSubIdx(0);
              setScreen('battle');
              soundEngine.playBgm(b.enemy.bgm || 'battle_hidden_boss');
              syncBattleUi();
              syncHud();
            }}
          />
        )}

        {/* All Route & Secret Endings Screen (Pacifist / Neutral / Genocide / ERROR 404 / Dizzy 30-Spin / Hoverboard Delivery)! */}
        {screen === 'ch4clear' && (() => {
          const endType = hud.endingReached || getPlayerRoute(hud);
          const isPacifist = endType === 'pacifist';
          const isGenocide = endType === 'genocide';
          const isError404 = endType === 'error404';
          const isDizzy = endType === 'dizzy';
          const isHoverboard = endType === 'hoverboard';
          const isSecret = isError404 || isDizzy || isHoverboard;
          return (
            <div className={styles.overlay}>
              <span
                className={styles.logoTag}
                style={{
                  borderColor: isDizzy ? '#38bdf8' : isHoverboard ? '#facc15' : isError404 ? '#22c55e' : isGenocide ? '#ff3333' : isPacifist ? '#ffff00' : '#38bdf8',
                  color: isDizzy ? '#7dd3fc' : isHoverboard ? '#fef08a' : isError404 ? '#4ade80' : isGenocide ? '#ff3333' : isPacifist ? '#ffff00' : '#7dd3fc',
                }}
              >
                {isDizzy
                  ? '🌀 이상한 비밀 엔딩 · 30바퀴'
                  : isHoverboard
                  ? '🛹 이상한 비밀 엔딩 · 상점 보드 20회'
                  : isError404
                  ? '💻 비밀 엔딩 · HTTP 404'
                  : isGenocide
                  ? '💀 몰살 엔딩'
                  : isPacifist
                  ? '💛 진·불살 엔딩'
                  : '⚖️ 노말 엔딩'}
              </span>
              <h2
                className={styles.mainTitle}
                style={{
                  fontSize: 44,
                  color: isDizzy ? '#7dd3fc' : isHoverboard ? '#fde047' : isError404 ? '#4ade80' : isGenocide ? '#ff4444' : isPacifist ? '#ffff00' : '#ffffff',
                }}
              >
                {isDizzy
                  ? '인간 팽이 토네이도 대탈출!'
                  : isHoverboard
                  ? '전 우주 호버보드 배달왕!'
                  : isError404
                  ? 'ERROR 404 : WORLD NOT FOUND'
                  : isGenocide
                  ? '돌이킬 수 없는 침묵'
                  : isPacifist
                  ? '목소리의 주인 [마력]과 열린 기적'
                  : '약해진 인간으로 이겨낸 최후의 승리'}
              </h2>
              <p className={styles.subtitle}>
                {isDizzy ? (
                  <>
                    모험 도중 갑자기 제자리에서 30바퀴나 빙글빙글 돈 나머지 초거대 돌돌이 토네이도가 되어 버렸다!!
                    <br />
                    보스전도 전부 건너뛰고 괴한의 성 지붕을 뚫어 엄마를 낚아채 집으로 날아와 버린 황당한 대승리!!
                    <br />
                    <span style={{ color: '#7dd3fc', fontWeight: 700 }}>
                      🌀 카이 : &quot;거울 반전 조작으로 같이 30바퀴 도느라 진짜 기절할 뻔했어...!!&quot;
                    </span>
                  </>
                ) : isHoverboard ? (
                  <>
                    신비한 차원 상점 실내에서 물건은 안 사고 호버보드만 20번 껐다 켰다 하다가 상인에게 전격 스카우트되었다!!
                    <br />
                    전 우주 특급 호버보드 배달부가 되어 괴한에게 택배를 전하는 척 엄마를 안전 로켓 배송으로 구출했다!!
                    <br />
                    <span style={{ color: '#fde047', fontWeight: 700 }}>
                      🎩 미스터 별빛 : &quot;허허, 별점 5점 만점에 500점짜리 최고의 배달 기사일세!!&quot;
                    </span>
                  </>
                ) : isError404 ? (
                  <>
                    리키가 제외된 시스템 전투에서 콘솔에 [ERROR]를 정확히 404번이나 적어 넣어 게임 시스템 자체를 튕겨버렸다!!
                    <br />
                    시스템 보스의 해킹이 영구 정지되며 리키의 격리 돔이 깨졌고, 주인공 일행과 엄마는 404 공백 너머의 자유로운 세상으로 탈출했다!!
                    <br />
                    <span style={{ color: '#4ade80', fontWeight: 700 }}>
                      💻 카이 : &quot;진짜로 ERROR를 404번이나 쓸 줄은 몰랐는데... 완전 대박이야!!&quot;
                    </span>
                  </>
                ) : isGenocide ? (
                  <>
                    실험실도, 거울 속 괴물도, 그리고 앞을 막아선 [엄마]마저 쓰러뜨리고 말았다...
                    <br />
                    아무도 남지 않은 조용한 공허만이 세상을 뒤덮었다.
                  </>
                ) : isPacifist ? (
                  <>
                    거울 속 괴물만은 어쩔 수 없이 베어냈지만, 단 한 명의 생명도 해치지 않고 끝까지 [자비]를 지켜냈다!
                    <br />
                    튜토리얼부터 곁을 지켜준 목소리의 주인 [마력]의 시험을 통과하고 엄마와 함께 평화로운 집으로 돌아왔다!!
                    <br />
                    <span style={{ color: '#ff4444', fontWeight: 700 }}>
                      ??? : &quot;...다 죽여 버려도 돼!&quot;
                    </span>
                  </>
                ) : (
                  <>
                    거울 속 괴물화된 나를 쓰러뜨리며 몸이 약해졌지만, 포기하지 않는 마음으로 Ch.8 [진·마법 괴한]을 꺾고 엄마를 구해냈다!
                    <br />
                    <span style={{ color: '#fef08a', fontWeight: 700 }}>
                      ??? : &quot;...아무도 안 죽일 수 있지 않았을까?&quot;
                    </span>
                  </>
                )}
              </p>
              <div className={styles.featureChips} style={{ marginBottom: 14 }}>
                <span className={styles.chip}>⏱ {formatPlayTime(hud._endingSnapshot?.playTimeSec ?? hud.playTimeSec)}</span>
                <span className={styles.chip}>⭐ LV.{hud._endingSnapshot?.level ?? hud.level}</span>
                <span className={styles.chip}>⚔ 처치 {hud._endingSnapshot?.kills ?? hud.kills ?? 0}</span>
                <span className={styles.chip}>💛 정화 {hud._endingSnapshot?.spares ?? hud.spares ?? 0}</span>
                <span className={styles.chip}>✨ 유물 {(hud._endingSnapshot?.relics ?? hud.relics).length}/8</span>
              </div>
              {hud.worldWasReset && (
                <div
                  style={{
                    marginBottom: 18,
                    padding: '6px 14px',
                    background: 'rgba(14, 165, 233, 0.16)',
                    border: '2px solid #38bdf8',
                    color: '#bae6fd',
                    fontSize: 13,
                  }}
                >
                  ↺ 서로 떨어졌다가 마지막에 다 같이 다시 만난 뒤, 세계가 처음으로 리셋되었습니다!
                </div>
              )}
              <div className={styles.titleBtnRow}>
                {isPacifist && (
                  <button type="button" className={styles.bigBtn} onClick={() => handleEnterBonusChapter('ch0_epilogue')}>
                    💛 추가 챕터: Ch.0 평화로운 아침 ▶
                  </button>
                )}
                {!isPacifist && !isGenocide && !isSecret && (
                  <button type="button" className={styles.bigBtn} onClick={() => handleEnterBonusChapter('ch5_training')}>
                    ✨ 추가 챕터: Ch.5 숨겨진 수련장 ▶
                  </button>
                )}
                {isSecret && (
                  <button type="button" className={styles.bigBtn} style={{ borderColor: '#22c55e', color: '#86efac' }} onClick={() => handleEnterBonusChapter('ch0_epilogue')}>
                    ✨ 비밀 엔딩 너머 평화로운 아침으로 ▶
                  </button>
                )}
                {isGenocide && (
                  <button type="button" className={styles.bigBtn} onClick={() => handleEnterBonusChapter('ch_void')}>
                    💀 Ch.??? 침묵의 공허로... ▶
                  </button>
                )}
                <button
                  type="button"
                  className={`${styles.bigBtn} ${styles.bigBtnSecondary}`}
                  onClick={() => {
                    setScreen('title');
                    soundEngine.playBgm('title');
                  }}
                >
                  🏠 타이틀로 (🔄 다시 처음부터 해금!)
                </button>
              </div>
            </div>
          );
        })()}

        {/* Mobile / Touch Virtual Gamepad (auto-enabled on touch or narrow screens, or toggled via 📱 패드) */}
        <MobileControls
          visible={
            (mobilePadMode === 'on' || (mobilePadMode === 'auto' && isTouchOrNarrow)) &&
            !menuOpen &&
            !shopOpen &&
            !adminWarpOpen &&
            !transportOpen &&
            !jukeboxOpen &&
            !tvShowOpen &&
            !modalDialog &&
            !bossIntro &&
            !jump3dCleared
          }
          screen={screen}
          roomId={hud.roomId}
          viewMode={viewMode}
          battlePhase={battleUi?.phase || null}
          activeCharColor={(PARTY_MEMBERS[hud.activeChar || 'hero'] || PARTY_MEMBERS.hero).color}
          activeSkillLabel={(PARTY_MEMBERS[hud.activeChar || 'hero'] || PARTY_MEMBERS.hero).fieldSkillName}
          hasHoverboard={Boolean(hud.hasHoverboard)}
          ridingBoard={ridingBoard}
          partyCount={(hud.party || ['hero']).length}
          keysRef={keysRef}
          justPressedRef={justPressedRef}
          onSwitchChar={() => switchActiveCharacter()}
          onToggleBoard={toggleHoverboard}
          onOpenMenu={() => {
            setMenuOpen(true);
            soundEngine.sfx('menuMove');
          }}
        />
      </div>
    </div>
  );
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}
