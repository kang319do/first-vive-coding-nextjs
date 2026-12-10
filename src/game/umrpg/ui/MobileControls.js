import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '@/game/umrpg/audio/soundEngine';

const PAD_SIZE = 112;
const KNOB_MAX = 36;
const DEADZONE = 11;

/**
 * UMRPG 모바일/터치 전용 가상 게임패드
 * - 좌측: 8방향 아날로그 가상 조이스틱 (탐험 · 옆면 점프 · 3D 점프 · 전투 탄막 회피 통합 지원)
 * - 우측: 현재 화면(탐험/옆면/3D/전투 회피)에 맞춰 자동으로 바뀌는 액션 버튼
 * - keysRef / justPressedRef를 직접 갱신하므로 기존 4개 엔진과 100% 호환됨
 */
export default function MobileControls({
  visible,
  screen,
  roomId = '',
  viewMode,
  battlePhase,
  activeCharColor = '#38bdf8',
  activeSkillLabel = '스킬',
  hasHoverboard = false,
  ridingBoard = false,
  partyCount = 1,
  keysRef,
  justPressedRef,
  onSwitchChar,
  onToggleBoard,
  onOpenMenu,
}) {
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const [dirs, setDirs] = useState({ left: false, right: false, up: false, down: false });
  const [heldBtns, setHeldBtns] = useState({});
  const joyPointerRef = useRef(null);
  const joyOriginRef = useRef({ x: 0, y: 0 });
  const prevDirsRef = useRef({ left: false, right: false, up: false, down: false });

  const clearAllInputs = useCallback(() => {
    const k = keysRef?.current;
    if (k) {
      k.left = false;
      k.right = false;
      k.up = false;
      k.down = false;
      k.jump = false;
      k.sprint = false;
      k.dash = false;
      k.interact = false;
      k.confirm = false;
    }
    prevDirsRef.current = { left: false, right: false, up: false, down: false };
    joyPointerRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    setDirs({ left: false, right: false, up: false, down: false });
    setHeldBtns({});
  }, [keysRef]);

  // Only show during active gameplay phases where movement/actions are needed
  const showForPhase =
    visible &&
    (screen === 'explore' ||
      screen === 'jump3d' ||
      (screen === 'battle' && battlePhase === 'enemyTurn'));

  // Always clear stuck virtual inputs & snap joystick knob to origin (0, 0) on any screen / room / view / phase / resize transition!
  useEffect(() => {
    clearAllInputs();
  }, [showForPhase, screen, roomId, viewMode, battlePhase, clearAllInputs]);

  useEffect(() => {
    const onReset = () => clearAllInputs();
    const onVis = () => { if (document.hidden) clearAllInputs(); };
    window.addEventListener('blur', onReset);
    window.addEventListener('resize', onReset);
    window.addEventListener('orientationchange', onReset);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('blur', onReset);
      window.removeEventListener('resize', onReset);
      window.removeEventListener('orientationchange', onReset);
      document.removeEventListener('visibilitychange', onVis);
      clearAllInputs();
    };
  }, [clearAllInputs]);

  const updateJoystick = useCallback(
    (clientX, clientY) => {
      const dxRaw = clientX - joyOriginRef.current.x;
      const dyRaw = clientY - joyOriginRef.current.y;
      const dist = Math.hypot(dxRaw, dyRaw);
      const scale = dist > KNOB_MAX ? KNOB_MAX / dist : 1;
      const kx = dxRaw * scale;
      const ky = dyRaw * scale;
      setKnob({ x: kx, y: ky, active: true });

      const next = {
        left: dxRaw < -DEADZONE,
        right: dxRaw > DEADZONE,
        up: dyRaw < -DEADZONE,
        down: dyRaw > DEADZONE,
      };
      const k = keysRef.current;
      const jp = justPressedRef.current;
      const prev = prevDirsRef.current;
      for (const dir of ['left', 'right', 'up', 'down']) {
        if (next[dir] && !prev[dir]) jp[dir] = true;
        k[dir] = next[dir];
      }
      if (next.up && !prev.up && (viewMode === 'sideview' || screen === 'battle')) {
        jp.jump = true;
      }
      prevDirsRef.current = next;
      setDirs(next);
    },
    [justPressedRef, keysRef, screen, viewMode]
  );

  const handleJoyDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    soundEngine.ensureContext();
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    joyPointerRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if synthetic event
    }
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e) => {
    if (joyPointerRef.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyEnd = (e) => {
    if (joyPointerRef.current !== e.pointerId) return;
    e.preventDefault();
    joyPointerRef.current = null;
    const k = keysRef.current;
    k.left = false;
    k.right = false;
    k.up = false;
    k.down = false;
    prevDirsRef.current = { left: false, right: false, up: false, down: false };
    setKnob({ x: 0, y: 0, active: false });
    setDirs({ left: false, right: false, up: false, down: false });
  };

  const bindHoldButton = (id, onPress, onRelease) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      e.stopPropagation();
      soundEngine.ensureContext();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setHeldBtns((prev) => ({ ...prev, [id]: true }));
      onPress();
    },
    onPointerUp: (e) => {
      e.preventDefault();
      e.stopPropagation();
      setHeldBtns((prev) => ({ ...prev, [id]: false }));
      onRelease?.();
    },
    onPointerCancel: (e) => {
      e.preventDefault();
      setHeldBtns((prev) => ({ ...prev, [id]: false }));
      onRelease?.();
    },
  });

  if (!showForPhase) return null;

  const btnBase = {
    fontFamily: "'Galmuri11', 'DungGeunMo', 'Courier New', monospace",
    fontWeight: 700,
    color: '#ffffff',
    borderRadius: '50%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 1.1,
    touchAction: 'none',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(0,0,0,0.55)',
    transition: 'transform 60ms ease',
  };

  const pillBase = {
    fontFamily: "'Galmuri11', 'DungGeunMo', 'Courier New', monospace",
    fontWeight: 700,
    fontSize: 11,
    padding: '5px 10px',
    borderRadius: 999,
    color: '#f8fafc',
    background: 'rgba(15, 23, 42, 0.82)',
    border: '2px solid rgba(148, 163, 184, 0.75)',
    touchAction: 'none',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  };

  const shortSkill = String(activeSkillLabel || '스킬').slice(0, 4);

  return (
    <div
      data-testid="umrpg-mobile-controls"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 22,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
    >
      {/* Left Virtual 8-Way Analog Joystick */}
      <div
        data-testid="mobile-joystick"
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyEnd}
        onPointerCancel={handleJoyEnd}
        onLostPointerCapture={handleJoyEnd}
        style={{
          position: 'absolute',
          left: 14,
          bottom: 16,
          width: PAD_SIZE,
          height: PAD_SIZE,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(30,41,59,0.55), rgba(15,23,42,0.82))',
          border: `3px solid ${knob.active ? '#fde047' : 'rgba(255,255,255,0.55)'}`,
          boxShadow: '0 4px 18px rgba(0,0,0,0.55)',
          pointerEvents: 'auto',
          touchAction: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ position: 'absolute', top: 6, fontSize: 11, color: dirs.up ? '#fde047' : 'rgba(255,255,255,0.45)' }}>▲</span>
        <span style={{ position: 'absolute', bottom: 6, fontSize: 11, color: dirs.down ? '#fde047' : 'rgba(255,255,255,0.45)' }}>▼</span>
        <span style={{ position: 'absolute', left: 8, fontSize: 11, color: dirs.left ? '#fde047' : 'rgba(255,255,255,0.45)' }}>◀</span>
        <span style={{ position: 'absolute', right: 8, fontSize: 11, color: dirs.right ? '#fde047' : 'rgba(255,255,255,0.45)' }}>▶</span>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            background: knob.active
              ? 'radial-gradient(circle at 35% 35%, #fef08a, #f59e0b)'
              : 'radial-gradient(circle at 35% 35%, #e2e8f0, #64748b)',
            border: '2.5px solid #ffffff',
            transform: `translate(${knob.x}px, ${knob.y}px)`,
            boxShadow: '0 2px 8px rgba(0,0,0,0.65)',
            pointerEvents: 'none',
          }}
        />
      </div>

      {/* Right Context-Aware Action Buttons */}
      <div
        style={{
          position: 'absolute',
          right: 14,
          bottom: 14,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 8,
          pointerEvents: 'none',
        }}
      >
        {/* Top Utility Row (Explore only) */}
        {screen === 'explore' && (
          <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
            {hasHoverboard && viewMode === 'topdown' && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); soundEngine.ensureContext(); onToggleBoard?.(); }}
                style={{
                  ...pillBase,
                  borderColor: ridingBoard ? '#fde047' : '#38bdf8',
                  background: ridingBoard ? 'rgba(3, 105, 161, 0.92)' : 'rgba(15, 23, 42, 0.82)',
                  color: ridingBoard ? '#fef08a' : '#bae6fd',
                }}
              >
                {ridingBoard ? '🛹 탑승중' : '🛹 보드'}
              </button>
            )}
            {partyCount > 1 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); soundEngine.ensureContext(); onSwitchChar?.(); }}
                style={{ ...pillBase, borderColor: activeCharColor, color: '#ffffff' }}
              >
                🔄 교체
              </button>
            )}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); soundEngine.ensureContext(); onOpenMenu?.(); }}
              style={{ ...pillBase, borderColor: '#c084fc', color: '#f5d0fe' }}
            >
              🎒 메뉴
            </button>
          </div>
        )}

        {/* Primary Action Cluster */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, pointerEvents: 'auto' }}>
          {screen === 'explore' && (
            <>
              <button
                type="button"
                data-testid="mobile-btn-sprint"
                {...bindHoldButton(
                  'sprint',
                  () => { keysRef.current.sprint = true; },
                  () => { keysRef.current.sprint = false; }
                )}
                style={{
                  ...btnBase,
                  width: 48,
                  height: 48,
                  fontSize: 10,
                  background: heldBtns.sprint ? 'rgba(234, 179, 8, 0.92)' : 'rgba(15, 23, 42, 0.8)',
                  border: `2.5px solid ${heldBtns.sprint ? '#ffffff' : '#facc15'}`,
                  transform: heldBtns.sprint ? 'scale(0.92)' : 'scale(1)',
                }}
              >
                <span>🏃</span>
                <span>달리기</span>
              </button>

              <button
                type="button"
                data-testid="mobile-btn-skill"
                {...bindHoldButton(
                  'skill',
                  () => { justPressedRef.current.fieldSkill = true; },
                  null
                )}
                style={{
                  ...btnBase,
                  width: 56,
                  height: 56,
                  fontSize: 10,
                  background: heldBtns.skill ? activeCharColor : 'rgba(15, 23, 42, 0.84)',
                  border: `3px solid ${activeCharColor}`,
                  transform: heldBtns.skill ? 'scale(0.92)' : 'scale(1)',
                }}
              >
                <span style={{ fontSize: 15 }}>⚡</span>
                <span>{shortSkill}</span>
              </button>

              <button
                type="button"
                data-testid="mobile-btn-confirm"
                {...bindHoldButton(
                  'confirm',
                  () => {
                    const k = keysRef.current;
                    const jp = justPressedRef.current;
                    if (!k.interact) { jp.interact = true; jp.jump = true; }
                    k.interact = true;
                    if (!k.confirm) jp.confirm = true;
                    k.confirm = true;
                    if (viewMode === 'sideview') k.jump = true;
                  },
                  () => {
                    const k = keysRef.current;
                    k.interact = false;
                    k.confirm = false;
                    if (viewMode === 'sideview') k.jump = false;
                  }
                )}
                style={{
                  ...btnBase,
                  width: 66,
                  height: 66,
                  fontSize: 12,
                  background: heldBtns.confirm
                    ? 'rgba(168, 85, 247, 0.95)'
                    : 'rgba(126, 34, 206, 0.88)',
                  border: '3px solid #fde047',
                  transform: heldBtns.confirm ? 'scale(0.92)' : 'scale(1)',
                }}
              >
                <span style={{ fontSize: 17 }}>{viewMode === 'sideview' ? '⬆️' : '✨'}</span>
                <span>{viewMode === 'sideview' ? '점프' : '확인'}</span>
              </button>
            </>
          )}

          {screen === 'jump3d' && (
            <>
              <button
                type="button"
                data-testid="mobile-btn-sprint"
                {...bindHoldButton(
                  'sprint',
                  () => { keysRef.current.sprint = true; },
                  () => { keysRef.current.sprint = false; }
                )}
                style={{
                  ...btnBase,
                  width: 50,
                  height: 50,
                  fontSize: 10,
                  background: heldBtns.sprint ? 'rgba(234, 179, 8, 0.92)' : 'rgba(15, 23, 42, 0.82)',
                  border: '2.5px solid #facc15',
                }}
              >
                <span>🏃</span>
                <span>달리기</span>
              </button>
              <button
                type="button"
                data-testid="mobile-btn-dash"
                {...bindHoldButton(
                  'dash',
                  () => {
                    if (!keysRef.current.dash) justPressedRef.current.dash = true;
                    keysRef.current.dash = true;
                  },
                  () => { keysRef.current.dash = false; }
                )}
                style={{
                  ...btnBase,
                  width: 56,
                  height: 56,
                  fontSize: 11,
                  background: heldBtns.dash ? 'rgba(56, 189, 248, 0.92)' : 'rgba(12, 33, 53, 0.86)',
                  border: '3px solid #38bdf8',
                }}
              >
                <span>💨</span>
                <span>대시</span>
              </button>
              <button
                type="button"
                data-testid="mobile-btn-jump"
                {...bindHoldButton(
                  'jump',
                  () => {
                    if (!keysRef.current.jump) justPressedRef.current.jump = true;
                    keysRef.current.jump = true;
                  },
                  () => { keysRef.current.jump = false; }
                )}
                style={{
                  ...btnBase,
                  width: 68,
                  height: 68,
                  fontSize: 12,
                  background: heldBtns.jump ? 'rgba(168, 85, 247, 0.95)' : 'rgba(126, 34, 206, 0.88)',
                  border: '3px solid #fde047',
                }}
              >
                <span style={{ fontSize: 18 }}>⬆️</span>
                <span>점프</span>
              </button>
            </>
          )}

          {screen === 'battle' && battlePhase === 'enemyTurn' && (
            <>
              <button
                type="button"
                data-testid="mobile-btn-battle-dash"
                {...bindHoldButton(
                  'bdash',
                  () => {
                    if (!keysRef.current.dash) justPressedRef.current.dash = true;
                    keysRef.current.dash = true;
                  },
                  () => { keysRef.current.dash = false; }
                )}
                style={{
                  ...btnBase,
                  width: 54,
                  height: 54,
                  fontSize: 10,
                  background: heldBtns.bdash ? 'rgba(56, 189, 248, 0.92)' : 'rgba(15, 23, 42, 0.84)',
                  border: '2.5px solid #38bdf8',
                }}
              >
                <span>💨</span>
                <span>대시</span>
              </button>
              <button
                type="button"
                data-testid="mobile-btn-battle-action"
                {...bindHoldButton(
                  'bact',
                  () => {
                    const k = keysRef.current;
                    const jp = justPressedRef.current;
                    if (!k.jump) jp.jump = true;
                    k.jump = true;
                    if (!k.confirm) jp.confirm = true;
                    k.confirm = true;
                  },
                  () => {
                    keysRef.current.jump = false;
                    keysRef.current.confirm = false;
                  }
                )}
                style={{
                  ...btnBase,
                  width: 64,
                  height: 64,
                  fontSize: 11,
                  background: heldBtns.bact ? 'rgba(244, 63, 94, 0.95)' : 'rgba(159, 18, 57, 0.88)',
                  border: '3px solid #fde047',
                }}
              >
                <span style={{ fontSize: 16 }}>⚡</span>
                <span>점프/확정</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
