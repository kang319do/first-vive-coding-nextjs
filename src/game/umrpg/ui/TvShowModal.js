import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '@/game/umrpg/audio/soundEngine';
import { drawPixelSprite } from '@/game/umrpg/sprites/pixelArt';

const FONT_8BIT = "'Galmuri11', 'DungGeunMo', monospace";

const TV_QUIZ_QUESTIONS = [
  {
    q: 'Q1. 거울 세계에서 유일하게 방향이 반대가 안 되고 똑바로 움직이는 동료는?!',
    options: ['리키', '카이', '류나'],
    answer: 1,
    okLine: '딩동댕!! 카이는 거울 세계 출신이라 거울 세계에서 정상 조작이죠!! 시청률 +1500!!',
    noLine: '땡!! 정답은 거울 세계 출신 [카이]였습니다! 그래도 생방송은 재밌으니까 +300!!',
  },
  {
    q: 'Q2. 탐색 중 숨겨진 이스터에그 아이템 [마력 호버보드]를 해금하는 비밀 코드는?!',
    options: ['item', 'jump', 'board'],
    answer: 0,
    okLine: '정답!! [item]을 입력하면 호버보드가 튀어나오죠!! 시청률 +1500!!',
    noLine: '아쉽네요!! 정답은 [item]이었습니다!! 관객 박수 보너스 +300!!',
  },
  {
    q: 'Q3. 카이가 전투에서 홀로그램 키보드를 펼치면 일어나는 효과는?!',
    options: ['아군 잠재우기', '우리 팀 버프 & 몬스터 디버프', '상점 문 닫기'],
    answer: 1,
    okLine: '완벽합니다!! 홀로그램 키보드로 우리 팀 버프 & 몬스터 디버프!! 시청률 +1500!!',
    noLine: '땡!! 정답은 [우리 팀 버프 & 몬스터 디버프]입니다!! 다음 라운드로 가죠!!',
  },
];

const POSE_DIRS = [
  { id: 'up', icon: '⬆️', label: '하이 점프 포즈!' },
  { id: 'down', icon: '⬇️', label: '스쿼트 쿨 포즈!' },
  { id: 'left', icon: '⬅️', label: '윙크 왼손 브이!' },
  { id: 'right', icon: '➡️', label: '스타 핑거 포즈!' },
];

export default function TvShowModal({ heroName = '리키', onClose, onReward, onBossChallenge }) {
  const [round, setRound] = useState(0); // 0=intro, 1=quiz, 2=cook, 3=pose, 4=finale
  const [ratings, setRatings] = useState(1200);
  const [hostLine, setHostLine] = useState(
    `레이디스 앤 젠틀멘!! 오늘의 특급 게스트 [${heroName}] 님과 함께하는 생방송 미니게임 TV 쇼타임!!`
  );
  const [quizIdx, setQuizIdx] = useState(0);
  const [cookTime, setCookTime] = useState(10);
  const [cookHits, setCookHits] = useState(0);
  const [poseSeq, setPoseSeq] = useState([]);
  const [poseIdx, setPoseIdx] = useState(0);
  const [poseFlash, setPoseFlash] = useState(false);
  const rewardedRef = useRef(false);

  const hostCanvasRef = useRef(null);
  const cookCanvasRef = useRef(null);
  const cookStateRef = useRef({ panX: 210, keys: { left: false, right: false }, items: [], spawnCd: 0 });

  // Animate TV Host sprite on left panel!
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const draw = (now) => {
      const c = hostCanvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        const t = (now - start) / 1000;
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#180824';
        ctx.fillRect(0, 0, c.width, c.height);
        // Disco studio spotlight cone behind host
        ctx.fillStyle = `rgba(250, 204, 21, ${0.14 + Math.sin(t * 5) * 0.06})`;
        ctx.beginPath();
        ctx.moveTo(c.width / 2, 0);
        ctx.lineTo(10, c.height);
        ctx.lineTo(c.width - 10, c.height);
        ctx.closePath();
        ctx.fill();
        drawPixelSprite(ctx, 'tv_host', 'tv_host', 14, 14 + Math.sin(t * 6) * 4, 4.2, false);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Voice blip whenever hostLine changes!
  useEffect(() => {
    soundEngine.playVoiceBlip('tv_host');
  }, [hostLine]);

  // Round 2: Live Cooking Catch Minigame inside the TV Screen!
  useEffect(() => {
    if (round !== 2) return;
    cookStateRef.current = { panX: 210, keys: { left: false, right: false }, items: [], spawnCd: 0.25 };
    setCookTime(10);
    setCookHits(0);

    const onDown = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') cookStateRef.current.keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') cookStateRef.current.keys.right = true;
    };
    const onUp = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') cookStateRef.current.keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') cookStateRef.current.keys.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      const st = cookStateRef.current;
      const W = 440;
      const H = 220;
      const mv = (st.keys.right ? 1 : 0) - (st.keys.left ? 1 : 0);
      st.panX = Math.max(42, Math.min(W - 42, st.panX + mv * 340 * dt));
      st.spawnCd -= dt;
      if (st.spawnCd <= 0) {
        st.spawnCd = 0.48;
        const isBomb = Math.random() < 0.26;
        st.items.push({
          x: 34 + Math.random() * (W - 68),
          y: -16,
          vy: 145 + Math.random() * 85,
          isBomb,
          icon: isBomb ? '💣' : Math.random() > 0.45 ? '🌟' : '🍙',
        });
      }
      const keep = [];
      for (const it of st.items) {
        it.y += it.vy * dt;
        if (it.y >= H - 46 && it.y <= H - 14 && Math.abs(it.x - st.panX) < 42) {
          if (it.isBomb) {
            soundEngine.sfx('playerHurt');
            setRatings((r) => Math.max(500, r - 150));
          } else {
            soundEngine.sfx('chest');
            setRatings((r) => r + 350);
            setCookHits((h) => h + 1);
          }
          continue;
        }
        if (it.y < H + 24) keep.push(it);
      }
      st.items = keep;

      const c = cookCanvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#090d1f';
        ctx.fillRect(0, 0, W, H);
        // Studio kitchen grid
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
        for (let gx = 0; gx < W; gx += 40) {
          ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
        }
        // Golden Frying Pan catcher
        ctx.fillStyle = '#facc15';
        ctx.fillRect(Math.round(st.panX - 36), H - 30, 72, 14);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(st.panX - 36), H - 30, 72, 14);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(Math.round(st.panX + 36), H - 26, 18, 6);
        // Falling ingredients & bombs
        ctx.font = `22px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        for (const it of st.items) {
          ctx.fillText(it.icon, Math.round(it.x), Math.round(it.y));
        }
      }

      const rem = Math.max(0, 10 - elapsed);
      setCookTime(rem);
      if (rem <= 0) {
        // Advance to Round 3: Rhythm Camera Pose Show!
        const pool = ['up', 'down', 'left', 'right'];
        const seq = Array.from({ length: 6 }, () => pool[Math.floor(Math.random() * pool.length)]);
        setPoseSeq(seq);
        setPoseIdx(0);
        setRound(3);
        setHostLine('멋진 요리 쇼였습니다!! 마지막 라운드 3: 🎸 프라임타임 리듬 카메라 포즈 쇼!! 화살표를 눌러 포즈를 취하세요!!');
        soundEngine.sfx('modeShift');
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [round]);

  // Round 3: Rhythm Camera Pose keyboard listener!
  const handlePoseInput = (dirId) => {
    if (round !== 3 || !poseSeq.length) return;
    if (poseSeq[poseIdx] === dirId) {
      soundEngine.sfx('attackCrit');
      setRatings((r) => r + 450);
      setPoseFlash(true);
      setTimeout(() => setPoseFlash(false), 140);
      const next = poseIdx + 1;
      if (next >= poseSeq.length) {
        setRound(4);
        setHostLine('와아아아!! 생방송 대성공!! 시청률이 폭발했습니다!! 축하합니다!!');
        soundEngine.sfx('victory');
      } else {
        setPoseIdx(next);
      }
    } else {
      soundEngine.sfx('menuMove');
      setRatings((r) => Math.max(500, r - 100));
    }
  };

  useEffect(() => {
    if (round !== 3) return;
    const onKey = (e) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); handlePoseInput('up'); }
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); handlePoseInput('down'); }
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); handlePoseInput('left'); }
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); handlePoseInput('right'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Grant rewards once upon reaching Round 4 finale!
  useEffect(() => {
    if (round === 4 && !rewardedRef.current) {
      rewardedRef.current = true;
      onReward?.(ratings);
    }
  }, [round, ratings, onReward]);

  const handleAnswerQuiz = (optIdx) => {
    const q = TV_QUIZ_QUESTIONS[quizIdx];
    const correct = optIdx === q.answer;
    soundEngine.sfx(correct ? 'relic' : 'menuMove');
    setRatings((r) => r + (correct ? 1500 : 300));
    setHostLine(correct ? q.okLine : q.noLine);
    if (quizIdx + 1 >= TV_QUIZ_QUESTIONS.length) {
      setTimeout(() => {
        setRound(2);
        setHostLine('라운드 2: 🍳 생방송 별빛 요리 캐치 쇼!! A/D(←/→)로 프라이팬을 움직여 별빛 쿠키와 주먹밥을 받으세요!!');
      }, 650);
    } else {
      setQuizIdx(quizIdx + 1);
    }
  };

  const rankLabel = ratings >= 6500 ? '🏆 S+ 전설의 생방송 스타!!' : ratings >= 4000 ? '⭐ A 황금 프라임타임!' : '📺 B 인기 게스트!';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 40,
        background: 'rgba(8, 3, 18, 0.94)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        fontFamily: FONT_8BIT,
      }}
    >
      <div
        style={{
          width: 'min(760px, 96vw)',
          background: '#0f071f',
          border: '4px solid #f43f5e',
          boxShadow: '0 0 32px rgba(244, 63, 94, 0.35)',
          padding: 14,
          maxHeight: '94dvh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {/* Top Broadcast ON-AIR Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, borderBottom: '2px solid #334155', paddingBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ background: '#dc2626', color: '#ffffff', padding: '2px 8px', fontSize: 12, fontWeight: 700 }}>
              ● ON AIR
            </span>
            <strong style={{ color: '#fde047', fontSize: 15 }}>📺 VISION-TV 생방송 미니게임 쇼!</strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ color: '#4ade80', fontSize: 14, fontWeight: 700 }}>📈 시청률 {ratings.toLocaleString()}</span>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '4px 10px',
                background: '#1e293b',
                border: '2px solid #94a3b8',
                color: '#f8fafc',
                fontFamily: FONT_8BIT,
                fontSize: 11,
                cursor: 'pointer',
              }}
            >
              나가기
            </button>
          </div>
        </div>

        {/* Host + Live TV Monitor */}
        <div style={{ display: 'flex', gap: 14, alignItems: 'stretch', flexWrap: 'wrap' }}>
          {/* Left: Animated TV Host 비전 */}
          <div style={{ width: 150, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <canvas
              ref={hostCanvasRef}
              width={132}
              height={132}
              style={{ border: '3px solid #fde047', imageRendering: 'pixelated', background: '#180824' }}
            />
            <span style={{ color: '#fda4af', fontSize: 12, fontWeight: 700, textAlign: 'center' }}>
              📺 비전 (VISION-TV)
            </span>
          </div>

          {/* Right: Live CRT Broadcast Screen */}
          <div
            style={{
              flex: 1,
              minWidth: 320,
              background: poseFlash ? '#fef08a' : '#050816',
              border: '3px solid #38bdf8',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              justifyContent: 'space-between',
            }}
          >
            <div style={{ background: 'rgba(30, 41, 59, 0.85)', border: '2px solid #facc15', padding: '8px 10px', color: '#fef08a', fontSize: 12, lineHeight: 1.5 }}>
              📺 비전: &quot;{hostLine}&quot;
            </div>

            {round === 0 && (
              <div style={{ textAlign: 'center', padding: '16px 8px', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
                <div style={{ fontSize: 16, color: '#f8fafc' }}>
                  🎬 총 3라운드 생방송 미니게임 TV 촬영!!
                </div>
                <div style={{ fontSize: 12, color: '#bae6fd' }}>
                  1R 🎤 퀴즈 버저 쇼 → 2R 🍳 별빛 요리 캐치 → 3R 🎸 리듬 카메라 포즈!!
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.sfx('modeShift');
                    setRound(1);
                    setQuizIdx(0);
                    setHostLine('라운드 1: 🎤 생방송 퀴즈 버저 쇼!! 정답 버튼을 빠르게 눌러 시청률을 올리세요!!');
                  }}
                  style={{
                    padding: '10px 22px',
                    background: '#dc2626',
                    border: '3px solid #fde047',
                    color: '#ffffff',
                    fontFamily: FONT_8BIT,
                    fontSize: 15,
                    cursor: 'pointer',
                  }}
                >
                  🎬 생방송 촬영 시작!! (ACTION!)
                </button>
              </div>
            )}

            {round === 1 && (() => {
              const q = TV_QUIZ_QUESTIONS[quizIdx];
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ color: '#f8fafc', fontSize: 14, fontWeight: 700 }}>{q.q}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {q.options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleAnswerQuiz(idx)}
                        style={{
                          padding: '9px 12px',
                          background: '#1e1b4b',
                          border: '2px solid #38bdf8',
                          color: '#e0f2fe',
                          fontFamily: FONT_8BIT,
                          fontSize: 13,
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        🔔 {idx + 1}. {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            {round === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: 12, color: '#fde047', flexWrap: 'wrap', gap: 4 }}>
                  <span>🍳 터치·드래그 / A·D로 🌟·🍙 캐치! (💣 회피)</span>
                  <span>성공 {cookHits}회 · ⏱ {cookTime.toFixed(1)}s</span>
                </div>
                <canvas
                  ref={cookCanvasRef}
                  width={440}
                  height={220}
                  onPointerDown={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    cookStateRef.current.panX = Math.max(42, Math.min(398, ((e.clientX - rect.left) / rect.width) * 440));
                    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                  }}
                  onPointerMove={(e) => {
                    if (e.pointerType === 'touch' || e.buttons > 0 || e.pointerType === 'mouse') {
                      const rect = e.currentTarget.getBoundingClientRect();
                      cookStateRef.current.panX = Math.max(42, Math.min(398, ((e.clientX - rect.left) / rect.width) * 440));
                    }
                  }}
                  style={{ width: '100%', maxWidth: 440, border: '2px solid #facc15', background: '#090d1f', touchAction: 'none' }}
                />
                <div style={{ display: 'flex', gap: 10, width: '100%', maxWidth: 440 }}>
                  <button
                    type="button"
                    onPointerDown={(e) => { e.preventDefault(); cookStateRef.current.keys.left = true; }}
                    onPointerUp={() => { cookStateRef.current.keys.left = false; }}
                    onPointerLeave={() => { cookStateRef.current.keys.left = false; }}
                    onPointerCancel={() => { cookStateRef.current.keys.left = false; }}
                    style={{
                      flex: 1,
                      padding: '8px 0',
                      background: '#1e293b',
                      border: '2px solid #38bdf8',
                      color: '#e0f2fe',
                      fontFamily: FONT_8BIT,
                      fontSize: 13,
                      touchAction: 'none',
                      userSelect: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    ⬅️ 왼쪽 이동
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => { e.preventDefault(); cookStateRef.current.keys.right = true; }}
                    onPointerUp={() => { cookStateRef.current.keys.right = false; }}
                    onPointerLeave={() => { cookStateRef.current.keys.right = false; }}
                    onPointerCancel={() => { cookStateRef.current.keys.right = false; }}
                    style={{
                      flex: 1,
                      padding: '8px 0',
                      background: '#1e293b',
                      border: '2px solid #38bdf8',
                      color: '#e0f2fe',
                      fontFamily: FONT_8BIT,
                      fontSize: 13,
                      touchAction: 'none',
                      userSelect: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    ➡️ 오른쪽 이동
                  </button>
                </div>
              </div>
            )}

            {round === 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '8px 0' }}>
                <div style={{ fontSize: 13, color: '#f0abfc' }}>
                  🎸 방향키(WASD) 또는 아래 버튼으로 빛나는 포즈를 순서대로 맞추세요! ({poseIdx}/{poseSeq.length})
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {poseSeq.map((d, i) => {
                    const info = POSE_DIRS.find((x) => x.id === d);
                    const done = i < poseIdx;
                    const cur = i === poseIdx;
                    return (
                      <span
                        key={`${d}_${i}`}
                        style={{
                          width: 44,
                          height: 44,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 22,
                          background: done ? '#15803d' : cur ? '#7e22ce' : '#1e293b',
                          border: `3px solid ${done ? '#86efac' : cur ? '#fde047' : '#475569'}`,
                        }}
                      >
                        {info?.icon}
                      </span>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {POSE_DIRS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handlePoseInput(d.id)}
                      style={{
                        padding: '8px 14px',
                        background: '#1e293b',
                        border: '2px solid #38bdf8',
                        color: '#ffffff',
                        fontSize: 18,
                        cursor: 'pointer',
                      }}
                    >
                      {d.icon}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {round === 4 && (
              <div style={{ textAlign: 'center', padding: '10px 4px', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
                <div style={{ fontSize: 20, color: '#fde047', fontWeight: 700 }}>{rankLabel}</div>
                <div style={{ fontSize: 14, color: '#86efac' }}>
                  최종 시청률 {ratings.toLocaleString()} 달성! (+250G & [별빛 수제 쿠키 ×2] 지급 완료!)
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button
                    type="button"
                    onClick={onBossChallenge}
                    style={{
                      padding: '9px 16px',
                      background: '#be123c',
                      border: '3px solid #fde047',
                      color: '#ffffff',
                      fontFamily: FONT_8BIT,
                      fontSize: 13,
                      cursor: 'pointer',
                    }}
                  >
                    ⚔️ 피날레 보스전: 📺 비전(VISION-TV)과 대결!!
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    style={{
                      padding: '9px 16px',
                      background: '#1e293b',
                      border: '2px solid #94a3b8',
                      color: '#f8fafc',
                      fontFamily: FONT_8BIT,
                      fontSize: 13,
                      cursor: 'pointer',
                    }}
                  >
                    🚪 스튜디오로 돌아가기
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
