import { useCallback, useEffect, useRef, useState } from 'react';
import styles from '@/styles/AuSans.module.css';
import { AU_BOSSES, AU_BOSS_BY_ID } from '@/game/ausans/auBossData';
import { auAudio } from '@/game/ausans/auAudio';
import { drawAuBossSprite, preloadAllAuSprites } from '@/game/ausans/auSprites';
import {
  createAuBattle,
  executeAuAct,
  executeAuItem,
  executeAuSpare,
  renderAuBattle,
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
        const g = ctx.createLinearGradient(0, 0, 0, c.height);
        g.addColorStop(0, boss.bgTop);
        g.addColorStop(1, boss.bgBot);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, c.width, c.height);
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
  const [previewBgmId, setPreviewBgmId] = useState(null);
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
    });
    if (b.state === 'victory' || b.state === 'spare') {
      recordClear(b.boss.id);
    }
  }, [recordClear]);

  const startBossFight = useCallback(
    (bossId) => {
      const boss = AU_BOSS_BY_ID[bossId];
      if (!boss) return;
      auAudio.ensureContext();
      setPreviewBgmId(null);
      setSubMenu(null);
      const b = createAuBattle(boss);
      battleRef.current = b;
      setSelectedBossId(bossId);
      auAudio.playTheme(boss.id, 0);
      auAudio.playVoice(boss.voice);
      syncUi();
    },
    [syncUi]
  );

  const exitToLobby = useCallback(() => {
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
      // Full A/D/W/S + Arrow menu & submenu navigation!
      if (b && b.state === 'menu') {
        const curSub = subMenuRef.current;
        if (!curSub) {
          if (isLeft) { setCmdIdx((p) => (p + 3) % 4); auAudio.sfx('menuMove'); return; }
          if (isRight) { setCmdIdx((p) => (p + 1) % 4); auAudio.sfx('menuMove'); return; }
          if (isConfirm) {
            const idx = cmdIdxRef.current;
            if (idx === 0) {
              auAudio.sfx('menuSelect');
              startAuAttackBar(b);
              syncUi();
            } else if (idx === 1) {
              auAudio.sfx('menuMove');
              setSubIdx(0);
              setSubMenu('act');
            } else if (idx === 2) {
              auAudio.sfx('menuMove');
              setSubIdx(0);
              setSubMenu('item');
            } else if (idx === 3) {
              executeAuSpare(b);
              syncUi();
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
    auAudio.ensureContext();
    const b = battleRef.current;
    if (!b) return;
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
  const endJoy = () => {
    joyPtrRef.current = null;
    setJoyKnob({ x: 0, y: 0, active: false });
    keysRef.current.left = false;
    keysRef.current.right = false;
    keysRef.current.up = false;
    keysRef.current.down = false;
  };

  const showPad = padMode === 'on' || (padMode === 'auto' && isMobileView);

  if (!selectedBossId) {
    return (
      <div className={styles.page}>
        <div className={styles.lobby}>
          <div className={styles.lobbyHeader}>
            <div>
              <h1 className={styles.lobbyTitle}>💀 AU 샌즈 멀티버스 보스전</h1>
              <p className={styles.lobbySub}>
                12종의 전설적인 AU 보스들과 고유 테마 BGM · 전용 패턴(가스터 블래스터·파란/주황 뼈·촉수·쌍검·꼭두각시 실·브루미)으로 맞서 싸우세요!
              </p>
            </div>
            <div className={styles.headerControls}>
              <span className={styles.clearPill}>🏆 클리어 {clearedIds.length} / {AU_BOSSES.length}</span>
              <button type="button" className={styles.btn} onClick={toggleMute}>
                {muted ? '🔇 음소거' : '🔊 사운드 켜짐'}
              </button>
              {previewBgmId && (
                <button
                  type="button"
                  className={styles.btn}
                  onClick={() => { auAudio.stopBgm(); setPreviewBgmId(null); }}
                >
                  ⏹️ BGM 정지
                </button>
              )}
            </div>
          </div>

          <div className={styles.grid}>
            {AU_BOSSES.map((boss) => {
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
                          auAudio.stopBgm();
                          setPreviewBgmId(null);
                        } else {
                          auAudio.playTheme(boss.id, 0);
                          setPreviewBgmId(boss.id);
                        }
                      }}
                    >
                      {playingPreview ? '⏹️ 정지' : '🎵 테마'}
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

      {/* Top Controls */}
      <div className={styles.topBar}>
        <button
          type="button"
          className={styles.btn}
          onClick={() => setPadMode((p) => (p === 'on' || (p === 'auto' && isMobileView) ? 'off' : 'on'))}
        >
          📱 패드
        </button>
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

      {/* Bottom Battle HUD & Commands */}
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
          <span style={{ fontSize: 11, color: '#94a3b8' }}>🎵 {activeBoss?.themeTitle}</span>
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

        {snap.state === 'menu' && (
          <div className={styles.cmdRow}>
            {[
              { id: 'fight', label: '⚔️ FIGHT' },
              { id: 'act', label: '💬 ACT' },
              { id: 'item', label: '🎒 ITEM' },
              { id: 'mercy', label: '💛 MERCY' },
            ].map((btn, idx) => {
              const active = (!subMenu && cmdIdx === idx) || subMenu === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  className={`${styles.cmdBtn} ${active ? styles.cmdBtnActive : ''}`}
                  onMouseEnter={() => setCmdIdx(idx)}
                  onClick={() => {
                    setCmdIdx(idx);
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
                  {active ? '❤ ' : ''}{btn.label}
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
    </div>
  );
}
