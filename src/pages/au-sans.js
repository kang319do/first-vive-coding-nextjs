import { useCallback, useEffect, useRef, useState } from 'react';
import styles from '@/styles/AuSans.module.css';
import { AU_BOSSES, AU_BOSS_BY_ID } from '@/game/ausans/auBossData';
import { AU_YOUTUBE_TRACKS, auAudio, getAuTrackKey } from '@/game/ausans/auAudio';
import AuYouTubePlayer from '@/game/ausans/AuYouTubePlayer';
import { drawAuBossSprite, preloadAllAuSprites } from '@/game/ausans/auSprites';
import {
  continueAuSurvivalTurn,
  createAuBattle,
  createAuEmergencyAttack,
  createAuEmergencyItem,
  drawAuBattleBackdrop,
  executeAuAct,
  executeAuItem,
  executeAuSpare,
  renderAuBattle,
  skipAuCinematic,
  startAuAttackBar,
  startAuEnemyTurn,
  syncAuBox,
  triggerAuAttackHit,
  updateAuBattle,
} from '@/game/ausans/auBattleEngine';

const CLEAR_KEY = 'au-sans-clears-v1';

function BossPreviewCanvas({ boss }) {
  const ref = useRef(null);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const draw = (now) => {
      const c = ref.current;
      if (c) {
        const ctx = c.getContext('2d');
        const t = (now - t0) / 1000;
        drawAuBattleBackdrop(ctx, boss.id, c.width, c.height, t, 0, true);
        drawAuBossSprite(ctx, boss.id, c.width / 2, c.height * 0.56, 0.72, t, 0, false, 0);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [boss]);
  return <canvas ref={ref} width={260} height={126} className={styles.cardPreview} />;
}

export default function AuSansPage({ playerName = '' }) {
  const [selectedBossId, setSelectedBossId] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('all'); // 'all' | 'au' | 'deltarune' | 'undertale'
  const [previewBgmId, setPreviewBgmId] = useState(null);
  const [bgmMode, setBgmMode] = useState('youtube'); // 'youtube' (실제 원곡 OST + 즉시 신스 폴백) | 'synth' (내장 8비트 신스)
  const [ytPlaying, setYtPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [clearedIds, setClearedIds] = useState([]);
  const [subMenu, setSubMenu] = useState(null); // null | 'act' | 'item'
  const [cmdIdx, setCmdIdx] = useState(0); // 0: FIGHT, 1: ACT, 2: ITEM, 3: MERCY
  const [subIdx, setSubIdx] = useState(0);
  const [uiSnap, setUiSnap] = useState(null);
  const [padMode, setPadMode] = useState('auto'); // 'auto' | 'on' | 'off'
  const [isMobileView, setIsMobileView] = useState(false);

  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const battleRef = useRef(null);
  const subMenuRef = useRef(null);
  const cmdIdxRef = useRef(0);
  const subIdxRef = useRef(0);
  subMenuRef.current = subMenu;
  cmdIdxRef.current = cmdIdx;
  subIdxRef.current = subIdx;
  const keysRef = useRef({ left: false, right: false, up: false, down: false, jump: false });
  const justPressedRef = useRef({ confirm: false });
  const joyPtrRef = useRef(null);
  const joyCenterRef = useRef({ x: 0, y: 0 });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });

  useEffect(() => {
    preloadAllAuSprites();
    try {
      const saved = JSON.parse(window.localStorage.getItem(CLEAR_KEY) || '[]');
      if (Array.isArray(saved)) setClearedIds(saved);
    } catch {
      // ignore
    }
    const checkMobile = () => {
      const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      setIsMobileView(Boolean(coarse || window.innerWidth <= 900));
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => {
      window.removeEventListener('resize', checkMobile);
      auAudio.stopBgm();
    };
  }, []);

  const recordClear = useCallback((bossId) => {
    setClearedIds((prev) => {
      if (prev.includes(bossId)) return prev;
      const next = [...prev, bossId];
      try {
        window.localStorage.setItem(CLEAR_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const syncUi = useCallback(() => {
    const b = battleRef.current;
    if (!b) return;
    setUiSnap({
      state: b.state,
      phase: b.phase,
      totalPhases: b.totalPhases,
      playerHp: Math.ceil(b.playerHp),
      playerMaxHp: b.playerMaxHp,
      karma: Math.ceil(b.karma),
      bossHp: b.bossHp,
      bossMaxHp: b.bossMaxHp,
      dodgesLeft: b.dodgesLeft,
      soulMode: b.soul.mode,
      items: b.items.map((x) => ({ ...x })),
      turnCount: b.turnCount,
      inCinematic: Boolean(b.introCinematic || b.phaseCinematic || b.buttonBreakCinematic),
      brokenButtons: {
        fight: Boolean(b.brokenButtons?.fight),
        act: Boolean(b.brokenButtons?.act),
        item: Boolean(b.brokenButtons?.item),
        mercy: Boolean(b.brokenButtons?.mercy),
      },
      eCreateLeft: b.eCreateLeft ?? 0,
      bttSurviveTarget: b.bttSurviveTarget ?? 6,
      mercyHighlight: Boolean(b.mercyHighlight),
    });
    if (b.state === 'victory' || b.state === 'spare') {
      recordClear(b.boss.id);
    }
  }, [recordClear]);

  const ytBossId = selectedBossId || previewBgmId;
  const ytPhase = selectedBossId ? (uiSnap?.phase || 0) : 0;
  const hasCustomTrack = Boolean(ytBossId && auAudio.hasCustomTrack(ytBossId));
  const ytActive = Boolean(ytBossId && bgmMode === 'youtube' && !hasCustomTrack);

  // Only suppress built-in WebAudio OST when YouTube is CONFIRMED outputting live audio!
  // Otherwise play rich WebAudio OST immediately so there is NEVER silence!
  useEffect(() => {
    const externalLive = Boolean(ytActive && ytPlaying);
    auAudio.setExternalBgmActive(externalLive);
    if (!externalLive && ytBossId) {
      auAudio.playTheme(ytBossId, ytPhase, { forceSynth: true });
    }
  }, [ytActive, ytPlaying, ytBossId, ytPhase]);

  const handleYtPlayingChange = useCallback((isPlaying) => {
    const live = Boolean(isPlaying);
    setYtPlaying(live);
    auAudio.setExternalBgmActive(live);
    if (!live) {
      const activeId = battleRef.current?.boss?.id || previewBgmId;
      const ph = battleRef.current?.phase || 0;
      if (activeId) {
        auAudio.playTheme(activeId, ph, { forceSynth: true });
      }
    }
  }, [previewBgmId]);

  const handleYtFallbackToSynth = useCallback(() => {
    setYtPlaying(false);
    const activeId = battleRef.current?.boss?.id || previewBgmId;
    const ph = battleRef.current?.phase || 0;
    auAudio.setExternalBgmActive(false);
    if (activeId) {
      auAudio.playTheme(activeId, ph, { forceSynth: true });
    }
  }, [previewBgmId]);

  const toggleBgmMode = useCallback(() => {
    auAudio.ensureContext();
    setBgmMode((prev) => {
      const next = prev === 'youtube' ? 'synth' : 'youtube';
      if (next === 'synth') {
        setYtPlaying(false);
        auAudio.setExternalBgmActive(false);
        const activeId = battleRef.current?.boss?.id || previewBgmId;
        const ph = battleRef.current?.phase || 0;
        if (activeId) auAudio.playTheme(activeId, ph, { forceSynth: true });
      } else {
        // Keep synth running seamlessly until hidden YouTube confirms real playback!
        setYtPlaying(false);
        auAudio.setExternalBgmActive(false);
      }
      return next;
    });
  }, [previewBgmId]);

  const startBossFight = useCallback(
    (bossId) => {
      const boss = AU_BOSS_BY_ID[bossId];
      if (!boss) return;
      auAudio.ensureContext();
      setPreviewBgmId(null);
      setSubMenu(null);
      setYtPlaying(false);
      const b = createAuBattle(boss);
      battleRef.current = b;
      setSelectedBossId(bossId);
      // Start WebAudio OST immediately on user click (0ms silence!); hidden YouTube crossfades in once confirmed playing!
      auAudio.setExternalBgmActive(false);
      auAudio.playTheme(boss.id, 0, { forceSynth: true });
      auAudio.playVoice(boss.voice);
      syncUi();
    },
    [syncUi]
  );

  const exitToLobby = useCallback(() => {
    setYtPlaying(false);
    auAudio.setExternalBgmActive(false);
    auAudio.stopBgm();
    battleRef.current = null;
    setSelectedBossId(null);
    setSubMenu(null);
    setUiSnap(null);
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    auAudio.setMuted(next);
  };

  // Unified Full Keyboard Controls during Battle (WASD / A·D / Arrows + Z/Enter/Space + X/CapsLock/Esc!)
  useEffect(() => {
    if (!selectedBossId) return;
    const onDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      auAudio.ensureContext();
      const lower = (e.key || '').toLowerCase();
      const isLeft = e.code === 'ArrowLeft' || e.code === 'KeyA' || lower === 'a';
      const isRight = e.code === 'ArrowRight' || e.code === 'KeyD' || lower === 'd';
      const isUp = e.code === 'ArrowUp' || e.code === 'KeyW' || lower === 'w';
      const isDown = e.code === 'ArrowDown' || e.code === 'KeyS' || lower === 's';
      const isConfirm = e.code === 'Enter' || e.code === 'KeyZ' || e.code === 'Space' || lower === 'z';
      const isCancel = e.code === 'Escape' || e.code === 'KeyX' || e.code === 'CapsLock' || e.code === 'ShiftLeft' || lower === 'x';

      const b = battleRef.current;
      // During entrance / phase / button-shatter cutscene, Enter/Z/Space skips straight into battle!
      if (b && (b.introCinematic || b.phaseCinematic || b.buttonBreakCinematic)) {
        if (isConfirm || isCancel) {
          if (skipAuCinematic(b)) syncUi();
        }
        return;
      }
      // [R] Key Emergency Determination FIGHT when boss deleted ALL buttons (DISABLED for Bad Time Trio — pure dodge + [E] heal survival!)
      if (b && b.state === 'menu' && (e.code === 'KeyR' || lower === 'r')) {
        if (b.brokenButtons?.fight && b.boss.id !== 'bad_time_trio') {
          if (createAuEmergencyAttack(b)) {
            setSubMenu(null);
            syncUi();
          }
          return;
        }
      }
      // [E] Key Emergency Determination Item Creation when boss shattered ACT / ITEM buttons!
      if (b && b.state === 'menu' && (e.code === 'KeyE' || lower === 'e')) {
        if (b.brokenButtons?.act || b.brokenButtons?.item || b.brokenButtons?.fight) {
          if (createAuEmergencyItem(b)) {
            setSubMenu(null);
            syncUi();
          } else {
            auAudio.sfx('glitch');
            b.message = '* 더 이상 결의의 조각을 생성할 수 없다! (남은 횟수 0)';
            syncUi();
          }
          return;
        }
      }
      // Full A/D/W/S + Arrow menu & submenu navigation!
      if (b && b.state === 'menu') {
        const curSub = subMenuRef.current;
        if (!curSub) {
          if (isLeft) { setCmdIdx((p) => (p + 3) % 4); auAudio.sfx('menuMove'); return; }
          if (isRight) { setCmdIdx((p) => (p + 1) % 4); auAudio.sfx('menuMove'); return; }
          if (isConfirm) {
            if (b.boss.id === 'bad_time_trio' && b.brokenButtons?.fight) {
              continueAuSurvivalTurn(b);
              syncUi();
              return;
            }
            const idx = cmdIdxRef.current;
            if (idx === 0) {
              if (b.brokenButtons?.fight) {
                auAudio.sfx('glitch');
                b.message = '* [FIGHT] 버튼까지 삭제되었다!! [R] 키로 결의의 검을 소환해 공격하라!';
                syncUi();
              } else {
                auAudio.sfx('menuSelect');
                startAuAttackBar(b);
                syncUi();
              }
            } else if (idx === 1) {
              if (b.brokenButtons?.act) {
                auAudio.sfx('glitch');
                b.message = '* [ACT] 버튼이 삭제되었다! [E] 키로 회복 아이템을, [R] 키로 공격을 만들어라!';
                syncUi();
              } else {
                auAudio.sfx('menuMove');
                setSubIdx(0);
                setSubMenu('act');
              }
            } else if (idx === 2) {
              if (b.brokenButtons?.item) {
                auAudio.sfx('glitch');
                b.message = '* [ITEM] 버튼이 파괴되었다! [E] 키를 눌러 결의의 회복 아이템을 만들어라!';
                syncUi();
              } else {
                auAudio.sfx('menuMove');
                setSubIdx(0);
                setSubMenu('item');
              }
            } else if (idx === 3) {
              if (b.brokenButtons?.mercy) {
                auAudio.sfx('glitch');
                b.message = '* [MERCY] 버튼까지 삭제되었다!! 자비는 없다 — [R] 키로 반격하라!';
                syncUi();
              } else {
                executeAuSpare(b);
                syncUi();
              }
            }
            return;
          }
        } else {
          const list = curSub === 'act' ? b.boss.acts : b.items.filter((x) => x.count > 0);
          const total = list.length + 1; // +1 for back button
          if (isCancel) {
            auAudio.sfx('menuMove');
            setSubMenu(null);
            return;
          }
          if (isLeft || isUp) { setSubIdx((p) => (p - 1 + total) % total); auAudio.sfx('menuMove'); return; }
          if (isRight || isDown) { setSubIdx((p) => (p + 1) % total); auAudio.sfx('menuMove'); return; }
          if (isConfirm) {
            const si = subIdxRef.current;
            setSubMenu(null);
            if (si < list.length) {
              if (curSub === 'act') executeAuAct(b, list[si]);
              else executeAuItem(b, list[si].id);
              syncUi();
            } else {
              auAudio.sfx('menuMove');
            }
            return;
          }
        }
      }

      const k = keysRef.current;
      if (isLeft) k.left = true;
      if (isRight) k.right = true;
      if (isUp) { k.up = true; k.jump = true; }
      if (isDown) k.down = true;
      if (e.code === 'Space') k.jump = true;
      if (isConfirm) {
        justPressedRef.current.confirm = true;
      }
      if (isCancel) {
        setSubMenu(null);
      }
    };
    const onUp = (e) => {
      const lower = (e.key || '').toLowerCase();
      const k = keysRef.current;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || lower === 'a') k.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD' || lower === 'd') k.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || lower === 'w') { k.up = false; k.jump = false; }
      if (e.code === 'ArrowDown' || e.code === 'KeyS' || lower === 's') k.down = false;
      if (e.code === 'Space') k.jump = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [selectedBossId, syncUi]);

  // 60fps Battle Loop
  useEffect(() => {
    if (!selectedBossId) return;
    let raf = 0;
    let last = performance.now();
    let hudTick = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      const b = battleRef.current;
      if (canvas && stage && b) {
        const rect = stage.getBoundingClientRect();
        const rw = Math.max(320, Math.round(rect.width));
        const rh = Math.max(320, Math.round(rect.height));
        if (canvas.width !== rw || canvas.height !== rh) {
          canvas.width = rw;
          canvas.height = rh;
        }
        syncAuBox(b, rw, rh);
        const prevState = b.state;
        const prevHp = Math.ceil(b.playerHp);
        const prevPhase = b.phase;
        updateAuBattle(b, keysRef.current, justPressedRef.current, dt);
        justPressedRef.current.confirm = false;
        const ctx = canvas.getContext('2d');
        renderAuBattle(ctx, b, rw, rh);
        hudTick += dt;
        if (prevState !== b.state || prevHp !== Math.ceil(b.playerHp) || prevPhase !== b.phase || hudTick > 0.15) {
          hudTick = 0;
          syncUi();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [selectedBossId, syncUi]);

  const handleCanvasTap = () => {
    if (document.activeElement && document.activeElement.tagName === 'IFRAME') {
      try { document.activeElement.blur(); window.focus(); } catch { /* ignore */ }
    }
    auAudio.ensureContext();
    const b = battleRef.current;
    if (!b) return;
    if (skipAuCinematic(b)) {
      syncUi();
      return;
    }
    if (b.state === 'attack') {
      triggerAuAttackHit(b);
      syncUi();
    } else if (b.state === 'message') {
      if (b.nextStateAfterMsg === 'enemyTurn') startAuEnemyTurn(b);
      else b.state = 'menu';
      syncUi();
    }
  };

  // Virtual Joystick handlers for mobile bullet-dodge
  const endJoy = useCallback(() => {
    joyPtrRef.current = null;
    setJoyKnob({ x: 0, y: 0, active: false });
    keysRef.current.left = false;
    keysRef.current.right = false;
    keysRef.current.up = false;
    keysRef.current.down = false;
    keysRef.current.jump = false;
  }, []);

  const updateJoy = (cx, cy) => {
    const dx = cx - joyCenterRef.current.x;
    const dy = cy - joyCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const s = dist > 34 ? 34 / dist : 1;
    setJoyKnob({ x: dx * s, y: dy * s, active: true });
    keysRef.current.left = dx < -10;
    keysRef.current.right = dx > 10;
    keysRef.current.up = dy < -10;
    keysRef.current.down = dy > 10;
  };

  // Always reset mobile joystick back to origin (0, 0) on any screen / turn / phase / cutscene / orientation transition!
  const snapState = uiSnap?.state || null;
  const snapPhase = uiSnap?.phase ?? 0;
  const snapInCine = Boolean(uiSnap?.inCinematic);
  useEffect(() => {
    endJoy();
  }, [selectedBossId, snapState, snapPhase, snapInCine, padMode, endJoy]);

  useEffect(() => {
    const reset = () => endJoy();
    const onVis = () => { if (document.hidden) endJoy(); };
    window.addEventListener('blur', reset);
    window.addEventListener('resize', reset);
    window.addEventListener('orientationchange', reset);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('blur', reset);
      window.removeEventListener('resize', reset);
      window.removeEventListener('orientationchange', reset);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [endJoy]);

  const showPad = padMode === 'on' || (padMode === 'auto' && isMobileView);

  if (!selectedBossId) {
    return (
      <div className={styles.page}>
        <div className={styles.lobby}>
          <div className={styles.lobbyHeader}>
            <div>
              <h1 className={styles.lobbyTitle}>💀 AU 샌즈 & 멀티버스 보스전 ({AU_BOSSES.length}종)</h1>
              <p className={styles.lobbySub}>
                AU 샌즈 31종(잉크 5배 EXTREME · 아젬 · 사츠진키 · 트랜샌트 · 인새니티 · 서든체인지 · 그린 · 알파 · 옴니 · 하드모드 · 델타 등) + 델타룬 보스 3종(제빌 · 스팸톤 NEO · 포효하는 기사) + 언더테일 일반 보스 4종(언다인 · 아스고어 · 메타톤 EX · 아스리엘)! 실제 원곡 OST · 주황 영혼(멈출 수 없음!) · 비(非)MISS 특수 회피/방어 효과 · <strong>🙏 두델파님 감사합니다!</strong>
              </p>
            </div>
            <div className={styles.headerControls}>
              <span className={styles.clearPill}>🏆 클리어 {clearedIds.length} / {AU_BOSSES.length}</span>
              <button
                type="button"
                className={styles.btn}
                style={{ borderColor: bgmMode === 'youtube' ? '#4ade80' : '#38bdf8', color: bgmMode === 'youtube' ? '#86efac' : '#7dd3fc' }}
                onClick={toggleBgmMode}
                title="실제 원곡 유튜브 OST와 내장 8비트 신스 중 선택"
              >
                {bgmMode === 'youtube' ? '🎬 원곡 OST(YT)' : '🎹 8비트 신스'}
              </button>
              <button type="button" className={styles.btn} onClick={toggleMute}>
                {muted ? '🔇 음소거' : '🔊 사운드 켜짐'}
              </button>
              {previewBgmId && (
                <button
                  type="button"
                  className={styles.btn}
                  onClick={() => { auAudio.setExternalBgmActive(false); auAudio.stopBgm(); setPreviewBgmId(null); }}
                >
                  ⏹️ BGM 정지
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {[
              { id: 'all', label: `🌐 전체 (${AU_BOSSES.length})` },
              { id: 'au', label: `💀 AU 샌즈 (${AU_BOSSES.filter((x) => !x.category || x.category === 'au').length})` },
              { id: 'deltarune', label: `🃏 델타룬 보스 (${AU_BOSSES.filter((x) => x.category === 'deltarune').length})` },
              { id: 'undertale', label: `👑 언더테일 보스 (${AU_BOSSES.filter((x) => x.category === 'undertale').length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={styles.btn}
                style={
                  categoryFilter === tab.id
                    ? { borderColor: '#facc15', color: '#fef08a', background: 'rgba(250, 204, 21, 0.16)' }
                    : undefined
                }
                onClick={() => setCategoryFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className={styles.grid}>
            {AU_BOSSES.filter((boss) => {
              if (categoryFilter === 'all') return true;
              const cat = boss.category || 'au';
              return cat === categoryFilter;
            }).map((boss) => {
              const cleared = clearedIds.includes(boss.id);
              const playingPreview = previewBgmId === boss.id;
              return (
                <div
                  key={boss.id}
                  className={styles.bossCard}
                  style={{ borderColor: cleared ? '#4ade80' : boss.accent }}
                >
                  <BossPreviewCanvas boss={boss} />
                  <div className={styles.cardTopRow}>
                    <span className={styles.bossName}>
                      {cleared ? '🏆 ' : ''}{boss.name}
                    </span>
                    <span className={styles.stars}>{'★'.repeat(boss.difficulty)}</span>
                  </div>
                  <div className={styles.bossSub}>{boss.subtitle}</div>
                  <div className={styles.themeTag}>🎵 {boss.themeTitle}</div>
                  <div className={styles.cardBtns}>
                    <button
                      type="button"
                      className={styles.btn}
                      onClick={() => {
                        auAudio.ensureContext();
                        if (playingPreview) {
                          auAudio.setExternalBgmActive(false);
                          auAudio.stopBgm();
                          setPreviewBgmId(null);
                        } else {
                          const useYt = bgmMode === 'youtube' && !auAudio.hasCustomTrack(boss.id);
                          auAudio.setExternalBgmActive(useYt);
                          if (!useYt) auAudio.playTheme(boss.id, 0, { forceSynth: true });
                          setPreviewBgmId(boss.id);
                        }
                      }}
                    >
                      {playingPreview ? '⏹️ 정지' : '🎵 원곡듣기'}
                    </button>
                    <button
                      type="button"
                      className={`${styles.btn} ${styles.btnFight}`}
                      onClick={() => startBossFight(boss.id)}
                    >
                      ⚔️ 보스전 시작!
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <AuYouTubePlayer
          bossId={previewBgmId}
          phase={0}
          active={Boolean(previewBgmId && bgmMode === 'youtube' && !auAudio.hasCustomTrack(previewBgmId))}
          muted={muted}
          placement="lobby"
          onPlayingChange={handleYtPlayingChange}
          onFallbackToSynth={handleYtFallbackToSynth}
          onSwitchToSynth={toggleBgmMode}
        />
      </div>
    );
  }

  const activeBoss = AU_BOSS_BY_ID[selectedBossId];
  const curIdx = AU_BOSSES.findIndex((x) => x.id === selectedBossId);
  const nextBoss = AU_BOSSES[(curIdx + 1) % AU_BOSSES.length];
  const snap = uiSnap || {
    state: 'menu',
    playerHp: 92,
    playerMaxHp: 92,
    karma: 0,
    items: [],
    soulMode: 'red',
  };
  const hpPct = Math.max(0, Math.min(100, (snap.playerHp / Math.max(1, snap.playerMaxHp)) * 100));
  const krPct = Math.max(0, Math.min(hpPct, (snap.karma / Math.max(1, snap.playerMaxHp)) * 100));

  return (
    <div className={styles.battleWrap} ref={stageRef}>
      <canvas ref={canvasRef} className={styles.battleCanvas} onPointerDown={handleCanvasTap} />

      {/* Real Official YouTube OST Mini Player (top-left, collapsible, auto-fallback to 8-bit synth!) */}
      <AuYouTubePlayer
        bossId={selectedBossId}
        phase={snap.phase || 0}
        active={ytActive}
        muted={muted}
        placement="battle"
        onPlayingChange={handleYtPlayingChange}
        onFallbackToSynth={handleYtFallbackToSynth}
        onSwitchToSynth={toggleBgmMode}
      />

      {/* Top Controls */}
      <div className={styles.topBar}>
        <button
          type="button"
          className={styles.btn}
          style={{ borderColor: '#facc15', color: '#fef08a' }}
          onClick={() => {
            const b = battleRef.current;
            if (!b) return;
            const fresh = createAuBattle(b.boss);
            b.introCinematic = fresh.introCinematic;
            b.flashTimer = 0.12;
            syncUi();
          }}
          title="이 보스의 원작 등장 컷신 다시보기"
        >
          🎞️ 컷신
        </button>
        <button
          type="button"
          className={styles.btn}
          style={{ borderColor: bgmMode === 'youtube' ? '#4ade80' : '#38bdf8', color: bgmMode === 'youtube' ? '#86efac' : '#7dd3fc' }}
          onClick={toggleBgmMode}
          title="실제 원곡 유튜브 OST / 내장 8비트 신스 전환"
        >
          {bgmMode === 'youtube' ? '🎬 원곡' : '🎹 신스'}
        </button>
        <button
          type="button"
          className={styles.btn}
          onClick={() => setPadMode((p) => (p === 'on' || (p === 'auto' && isMobileView) ? 'off' : 'on'))}
        >
          📱 패드
        </button>
        <label className={styles.btn} style={{ cursor: 'pointer' }} title="내 MP3/WAV 원곡 파일 불러오기">
          🎵 음원
          <input
            type="file"
            accept="audio/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files && e.target.files[0];
              if (!file || !activeBoss) return;
              const url = URL.createObjectURL(file);
              auAudio.setCustomTrack(activeBoss.id, url);
              auAudio.setExternalBgmActive(false);
              setBgmMode('synth');
              auAudio.playTheme(activeBoss.id, battleRef.current?.phase || 0, { forceSynth: true });
              e.target.value = '';
            }}
          />
        </label>
        <button type="button" className={styles.btn} onClick={toggleMute}>
          {muted ? '🔇 음소거' : '🔊 BGM'}
        </button>
        <button type="button" className={styles.btn} onClick={exitToLobby}>
          ↩️ 보스 선택
        </button>
      </div>

      {/* Mobile Touch Dodge Controls during enemyTurn */}
      {showPad && snap.state === 'enemyTurn' && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 25, touchAction: 'none' }}>
          <div
            data-testid="ausans-mobile-joystick"
            onPointerDown={(e) => {
              e.preventDefault();
              auAudio.ensureContext();
              const r = e.currentTarget.getBoundingClientRect();
              joyCenterRef.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
              joyPtrRef.current = e.pointerId;
              try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
              updateJoy(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => { if (joyPtrRef.current === e.pointerId) updateJoy(e.clientX, e.clientY); }}
            onPointerUp={endJoy}
            onPointerCancel={endJoy}
            onLostPointerCapture={endJoy}
            style={{
              position: 'absolute',
              left: 14,
              bottom: 62,
              width: 108,
              height: 108,
              borderRadius: '50%',
              background: 'rgba(15, 23, 42, 0.78)',
              border: `3px solid ${joyKnob.active ? '#fde047' : 'rgba(255,255,255,0.6)'}`,
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              touchAction: 'none',
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: '50%',
                background: joyKnob.active ? '#facc15' : '#94a3b8',
                border: '2px solid #ffffff',
                transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
              }}
            />
          </div>
          {snap.soulMode === 'blue' && (
            <button
              type="button"
              onPointerDown={(e) => { e.preventDefault(); keysRef.current.jump = true; }}
              onPointerUp={() => { keysRef.current.jump = false; }}
              onPointerCancel={() => { keysRef.current.jump = false; }}
              style={{
                position: 'absolute',
                right: 16,
                bottom: 72,
                width: 68,
                height: 68,
                borderRadius: '50%',
                background: 'rgba(37, 99, 235, 0.9)',
                border: '3px solid #fde047',
                color: '#ffffff',
                fontFamily: 'inherit',
                fontWeight: 700,
                pointerEvents: 'auto',
                touchAction: 'none',
              }}
            >
              ⬆️ 점프
            </button>
          )}
        </div>
      )}

      {/* Bottom Battle HUD & Commands (hidden cleanly during full-screen entrance/phase cutscenes!) */}
      {!snap.inCinematic && (
      <div className={styles.bottomDock}>
        <div className={styles.statusRow}>
          <span>{playerName || '인간'} · LV 19</span>
          <div className={styles.hpBarOuter}>
            <span>HP</span>
            <div className={styles.hpTrack}>
              <div className={styles.hpFill} style={{ width: `${hpPct}%` }} />
              {krPct > 0 && (
                <div className={styles.krFill} style={{ left: `${Math.max(0, hpPct - krPct)}%`, width: `${krPct}%` }} />
              )}
            </div>
            <span style={{ color: snap.karma > 0 ? '#e879f9' : '#fde047' }}>
              {snap.karma > 0 ? 'KR ' : ''}{snap.playerHp}/{snap.playerMaxHp}
            </span>
          </div>
          <span style={{ fontSize: 11, color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span>
              🎵 {(activeBoss && AU_YOUTUBE_TRACKS[getAuTrackKey(activeBoss.id, snap.phase || 0)]?.title) || activeBoss?.themeTitle}
            </span>
            {activeBoss && (
              <a
                href={`https://open.spotify.com/search/${encodeURIComponent(`Undertale ${activeBoss.enName} ${activeBoss.themeTitle.split('(')[0].trim()}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#4ade80', textDecoration: 'underline', fontWeight: 700 }}
              >
                Spotify
              </a>
            )}
          </span>
        </div>

        {snap.state === 'menu' && subMenu === 'act' && (
          <div className={styles.subMenu}>
            {activeBoss.acts.map((act, idx) => (
              <button
                key={act.id}
                type="button"
                className={styles.subBtn}
                style={subIdx === idx ? { borderColor: '#fde047', color: '#fde047' } : undefined}
                onMouseEnter={() => setSubIdx(idx)}
                onClick={() => {
                  setSubMenu(null);
                  executeAuAct(battleRef.current, act);
                  syncUi();
                }}
              >
                {subIdx === idx ? '❤ ' : '* '}{act.label}
              </button>
            ))}
            <button
              type="button"
              className={styles.subBtn}
              style={subIdx === activeBoss.acts.length ? { borderColor: '#fde047', color: '#fde047' } : undefined}
              onMouseEnter={() => setSubIdx(activeBoss.acts.length)}
              onClick={() => setSubMenu(null)}
            >
              {subIdx === activeBoss.acts.length ? '❤ ' : ''}↩️ 돌아가기
            </button>
          </div>
        )}

        {snap.state === 'menu' && subMenu === 'item' && (() => {
          const avail = snap.items.filter((x) => x.count > 0);
          return (
            <div className={styles.subMenu}>
              {avail.map((it, idx) => (
                <button
                  key={it.id}
                  type="button"
                  className={styles.subBtn}
                  style={subIdx === idx ? { borderColor: '#fde047', color: '#fde047' } : undefined}
                  onMouseEnter={() => setSubIdx(idx)}
                  onClick={() => {
                    setSubMenu(null);
                    executeAuItem(battleRef.current, it.id);
                    syncUi();
                  }}
                >
                  {subIdx === idx ? '❤ ' : '* '}{it.name} (×{it.count}) · +{it.heal}HP
                </button>
              ))}
              <button
                type="button"
                className={styles.subBtn}
                style={subIdx === avail.length ? { borderColor: '#fde047', color: '#fde047' } : undefined}
                onMouseEnter={() => setSubIdx(avail.length)}
                onClick={() => setSubMenu(null)}
              >
                {subIdx === avail.length ? '❤ ' : ''}↩️ 돌아가기
              </button>
            </div>
          );
        })()}

        {snap.state === 'menu' && (snap.brokenButtons?.fight || snap.brokenButtons?.act || snap.brokenButtons?.item || snap.brokenButtons?.mercy) && (
          <div className={snap.brokenButtons?.fight ? styles.determRow : undefined}>
            {snap.brokenButtons?.fight && activeBoss?.id === 'bad_time_trio' && (
              <button
                type="button"
                className={styles.rAttackBtn}
                onClick={() => {
                  const b = battleRef.current;
                  if (b && continueAuSurvivalTurn(b)) {
                    setSubMenu(null);
                    syncUi();
                  }
                }}
              >
                🏃 [Enter/Space] 계속 버티기 · 다음 공격 피하기 (생존 {snap.turnCount ?? 0}/{snap.bttSurviveTarget ?? 6}턴)
              </button>
            )}
            {snap.brokenButtons?.fight && activeBoss?.id !== 'bad_time_trio' && (
              <button
                type="button"
                className={styles.rAttackBtn}
                onClick={() => {
                  const b = battleRef.current;
                  if (b && createAuEmergencyAttack(b)) {
                    setSubMenu(null);
                    syncUi();
                  }
                }}
              >
                🔥 [R] 결의의 FIGHT 재창조 (공격!)
              </button>
            )}
            <button
              type="button"
              className={styles.eCreateBtn}
              disabled={(snap.eCreateLeft ?? 0) <= 0}
              onClick={() => {
                const b = battleRef.current;
                if (!b) return;
                if (createAuEmergencyItem(b)) {
                  setSubMenu(null);
                  syncUi();
                } else {
                  auAudio.sfx('glitch');
                  b.message = '* 더 이상 결의의 조각을 생성할 수 없다! (남은 횟수 0)';
                  syncUi();
                }
              }}
            >
              ✨ [E] {activeBoss?.id === 'bad_time_trio' ? '체력 회복' : '결의의 회복 아이템 생성'} (+52HP · 남은 {snap.eCreateLeft ?? 0}회)
            </button>
          </div>
        )}

        {snap.state === 'menu' && (
          <div className={styles.cmdRow}>
            {[
              { id: 'fight', label: '⚔️ FIGHT', broken: Boolean(snap.brokenButtons?.fight) },
              { id: 'act', label: '💬 ACT', broken: Boolean(snap.brokenButtons?.act) },
              { id: 'item', label: '🎒 ITEM', broken: Boolean(snap.brokenButtons?.item) },
              {
                id: 'mercy',
                label: ['disbelief', 'jevil', 'spamton_neo', 'mettaton_ex', 'asriel'].includes(activeBoss?.id)
                  ? '💛 MERCY'
                  : '🚫 MERCY 불가',
                broken: Boolean(snap.brokenButtons?.mercy),
                noMercy: !['disbelief', 'jevil', 'spamton_neo', 'mettaton_ex', 'asriel'].includes(activeBoss?.id),
              },
            ].map((btn, idx) => {
              const active = !btn.broken && ((!subMenu && cmdIdx === idx) || subMenu === btn.id);
              const allDeleted = Boolean(snap.brokenButtons?.fight && snap.brokenButtons?.mercy);
              return (
                <button
                  key={btn.id}
                  type="button"
                  className={`${styles.cmdBtn} ${active ? styles.cmdBtnActive : ''} ${btn.broken ? styles.brokenBtn : ''}`}
                  style={
                  !btn.broken && btn.id === 'mercy' && snap.mercyHighlight
                    ? { borderColor: '#fde047', color: '#fef08a', background: 'rgba(250, 204, 21, 0.28)', boxShadow: '0 0 14px rgba(250,204,21,0.65)' }
                    : !btn.broken && btn.noMercy
                    ? { borderColor: '#7f1d1d', color: '#f87171', opacity: 0.78 }
                    : undefined
                }
                  onMouseEnter={() => setCmdIdx(idx)}
                  onClick={() => {
                    setCmdIdx(idx);
                    if (btn.broken) {
                      const b = battleRef.current;
                      auAudio.sfx('glitch');
                      if (b) {
                        b.message = allDeleted
                          ? (activeBoss?.id === 'bad_time_trio'
                            ? `* [${btn.id.toUpperCase()}] 버튼이 삭제되어 아무것도 할 수 없다!! [Enter/Space]로 피하며 [E]로 체력을 회복하라!`
                            : `* [${btn.id.toUpperCase()}] 버튼이 완전 삭제되었다!! [R] 키로 공격, [E] 키로 회복 아이템을 만들어라!`)
                          : `* [${btn.id.toUpperCase()}] 버튼이 적에게 파괴되었다! [E] 키로 결의의 회복 아이템을 만들어라!`;
                        syncUi();
                      }
                      return;
                    }
                    if (btn.id === 'fight') {
                      setSubMenu(null);
                      auAudio.sfx('menuSelect');
                      startAuAttackBar(battleRef.current);
                      syncUi();
                    } else if (btn.id === 'act' || btn.id === 'item') {
                      auAudio.sfx('menuMove');
                      setSubIdx(0);
                      setSubMenu((p) => (p === btn.id ? null : btn.id));
                    } else {
                      setSubMenu(null);
                      executeAuSpare(battleRef.current);
                      syncUi();
                    }
                  }}
                >
                  {btn.broken ? `${allDeleted ? '❌' : '💥'} ${btn.id.toUpperCase()} ${allDeleted ? '삭제됨' : '파괴됨'}` : `${active ? '❤ ' : ''}${btn.label}`}
                </button>
              );
            })}
          </div>
        )}

        {snap.state === 'attack' && (
          <button
            type="button"
            className={`${styles.cmdBtn} ${styles.cmdBtnActive}`}
            onClick={() => { triggerAuAttackHit(battleRef.current); syncUi(); }}
          >
            ⚔️ 지금 타격!! (Enter / Space / 탭)
          </button>
        )}

        {snap.state === 'message' && (
          <button
            type="button"
            className={`${styles.cmdBtn} ${styles.cmdBtnActive}`}
            onClick={handleCanvasTap}
          >
            ▶ 계속하기 (Enter / 탭)
          </button>
        )}

        {(snap.state === 'victory' || snap.state === 'spare' || snap.state === 'defeat') && (
          <div className={styles.cmdRow} style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <button type="button" className={styles.cmdBtn} onClick={() => startBossFight(selectedBossId)}>
              🔄 다시 도전
            </button>
            <button type="button" className={`${styles.cmdBtn} ${styles.cmdBtnActive}`} onClick={() => startBossFight(nextBoss.id)}>
              ▶ 다음: {nextBoss.name}
            </button>
            <button type="button" className={styles.cmdBtn} onClick={exitToLobby}>
              ↩️ 보스 목록
            </button>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
