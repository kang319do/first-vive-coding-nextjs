import { useEffect, useRef, useState } from 'react';
import { AU_YOUTUBE_TRACKS, getAuTrackKey } from '@/game/ausans/auAudio';

let ytApiPromise = null;

function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') return Promise.reject(new Error('SSR'));
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    const timeout = window.setTimeout(() => {
      reject(new Error('YouTube API timeout'));
    }, 8000);

    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      if (typeof prevReady === 'function') {
        try { prevReady(); } catch { /* ignore */ }
      }
      resolve(window.YT);
    };

    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        window.clearTimeout(timeout);
        ytApiPromise = null;
        reject(new Error('YouTube API script blocked'));
      };
      document.head.appendChild(tag);
    }
  });
  return ytApiPromise;
}

export default function AuYouTubePlayer({
  bossId,
  phase = 0,
  active = false,
  muted = false,
  placement = 'battle', // 'battle' | 'lobby'
  onPlayingChange,
  onFallbackToSynth,
  onSwitchToSynth,
}) {
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const loadedVidRef = useRef(null);
  const triedFallbackRef = useRef(false);
  const [status, setStatus] = useState('loading'); // 'loading' | 'playing' | 'paused' | 'error'
  const [minimized, setMinimized] = useState(false);

  const trackKey = bossId ? getAuTrackKey(bossId, phase) : null;
  const track = trackKey ? (AU_YOUTUBE_TRACKS[trackKey] || AU_YOUTUBE_TRACKS[bossId]) : null;
  const primaryVid = track ? track.videoId : null;
  const fallbackVid = track ? track.fallbackId : null;

  const callbacksRef = useRef({ onPlayingChange, onFallbackToSynth });
  callbacksRef.current = { onPlayingChange, onFallbackToSynth };
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const trackMetaRef = useRef({ primaryVid, fallbackVid, trackKey });
  trackMetaRef.current = { primaryVid, fallbackVid, trackKey };

  // Create/destroy YouTube Player when active toggles
  useEffect(() => {
    if (!active || !primaryVid) {
      if (playerRef.current) {
        try { playerRef.current.destroy(); } catch { /* ignore */ }
        playerRef.current = null;
      }
      loadedVidRef.current = null;
      callbacksRef.current.onPlayingChange?.(false);
      return;
    }

    let cancelled = false;
    triedFallbackRef.current = false;
    setStatus('loading');

    const fallbackTimer = window.setTimeout(() => {
      if (cancelled) return;
      const p = playerRef.current;
      let st = -1;
      try { st = p && typeof p.getPlayerState === 'function' ? p.getPlayerState() : -1; } catch { /* ignore */ }
      if (st !== 1) {
        // Still not playing (e.g. autoplay blocked or slow network) -> let synth cover seamlessly until YT plays!
        callbacksRef.current.onFallbackToSynth?.(trackMetaRef.current.trackKey, 'timeout');
      }
    }, 3200);

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !hostRef.current) return;
        const vid = trackMetaRef.current.primaryVid;
        loadedVidRef.current = vid;
        hostRef.current.innerHTML = '';
        const mountNode = document.createElement('div');
        hostRef.current.appendChild(mountNode);

        playerRef.current = new YT.Player(mountNode, {
          width: '100%',
          height: '100%',
          videoId: vid,
          playerVars: {
            autoplay: 1,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            loop: 1,
            playlist: vid,
            iv_load_policy: 3,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              try {
                e.target.setVolume(72);
                if (mutedRef.current) e.target.mute();
                else e.target.unMute();
                e.target.playVideo();
              } catch { /* ignore */ }
            },
            onStateChange: (e) => {
              if (cancelled) return;
              const st = e.data;
              if (st === 1) {
                // PLAYING — real original OST is streaming!
                setStatus('playing');
                callbacksRef.current.onPlayingChange?.(true);
              } else if (st === 0) {
                // ENDED — loop seamlessly!
                try {
                  e.target.seekTo(0);
                  e.target.playVideo();
                } catch { /* ignore */ }
              } else if (st === 2) {
                setStatus('paused');
              }
            },
            onError: () => {
              if (cancelled) return;
              const { fallbackVid: fb, primaryVid: pv, trackKey: tk } = trackMetaRef.current;
              if (!triedFallbackRef.current && fb && fb !== pv && playerRef.current) {
                triedFallbackRef.current = true;
                loadedVidRef.current = fb;
                try {
                  playerRef.current.loadVideoById(fb);
                  return;
                } catch { /* fall through */ }
              }
              setStatus('error');
              callbacksRef.current.onPlayingChange?.(false);
              callbacksRef.current.onFallbackToSynth?.(tk, 'error');
            },
          },
        });
      })
      .catch(() => {
        if (cancelled) return;
        setStatus('error');
        callbacksRef.current.onPlayingChange?.(false);
        callbacksRef.current.onFallbackToSynth?.(trackMetaRef.current.trackKey, 'api_error');
      });

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      if (playerRef.current) {
        try { playerRef.current.destroy(); } catch { /* ignore */ }
        playerRef.current = null;
      }
      loadedVidRef.current = null;
      callbacksRef.current.onPlayingChange?.(false);
    };
  }, [active]);

  // Switch track seamlessly when boss or phase changes while active (e.g. Last Breath P1 -> P2 -> P3!)
  useEffect(() => {
    if (!active || !primaryVid || !playerRef.current) return;
    if (loadedVidRef.current === primaryVid) return;
    triedFallbackRef.current = false;
    loadedVidRef.current = primaryVid;
    setStatus('loading');
    try {
      if (typeof playerRef.current.loadVideoById === 'function') {
        playerRef.current.loadVideoById(primaryVid);
      }
    } catch { /* ignore */ }
  }, [active, primaryVid]);

  // Sync mute state
  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      if (muted && typeof p.mute === 'function') p.mute();
      else if (!muted && typeof p.unMute === 'function') p.unMute();
    } catch { /* ignore */ }
  }, [muted]);

  if (!active || !track) return null;

  const isLobby = placement === 'lobby';

  return (
    <div
      data-testid="ausans-youtube-ost"
      style={{
        position: isLobby ? 'fixed' : 'absolute',
        left: isLobby ? 14 : 10,
        bottom: isLobby ? 14 : 'auto',
        top: isLobby ? 'auto' : 8,
        zIndex: 30,
        width: minimized ? 196 : 210,
        background: 'rgba(0, 0, 0, 0.94)',
        border: `2px solid ${status === 'playing' ? '#4ade80' : '#facc15'}`,
        boxShadow: '0 4px 18px rgba(0,0,0,0.85)',
        fontFamily: "'DungGeunMo', 'Galmuri11', monospace",
        color: '#ffffff',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 4,
          padding: '4px 6px',
          background: '#0f172a',
          borderBottom: minimized ? 'none' : '1px solid #334155',
          fontSize: 10,
        }}
      >
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: status === 'playing' ? '#4ade80' : status === 'error' ? '#f87171' : '#fde047',
            fontWeight: 700,
          }}
          title={`${track.title} — ${track.artist}`}
        >
          {status === 'playing' ? '▶ 원곡: ' : status === 'error' ? '⚠ 신스대체: ' : '⏳ 원곡: '}
          {track.title}
        </span>
        <div style={{ display: 'flex', gap: 3, flexShrink: 0 }}>
          {status === 'paused' && (
            <button
              type="button"
              onClick={() => { try { playerRef.current?.playVideo(); } catch {} }}
              style={{
                padding: '1px 5px',
                background: '#166534',
                border: '1px solid #4ade80',
                color: '#ffffff',
                fontFamily: 'inherit',
                fontSize: 10,
                cursor: 'pointer',
              }}
            >
              ▶
            </button>
          )}
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            title={minimized ? '원곡 플레이어 펼치기' : '원곡 플레이어 접기 (음악 계속 재생)'}
            style={{
              padding: '1px 5px',
              background: '#1e293b',
              border: '1px solid #64748b',
              color: '#e2e8f0',
              fontFamily: 'inherit',
              fontSize: 10,
              cursor: 'pointer',
            }}
          >
            {minimized ? '＋' : '－'}
          </button>
        </div>
      </div>

      {/* Keep iframe mounted even when minimized so YouTube OST continues playing seamlessly! */}
      <div
        style={{
          width: '100%',
          height: minimized ? 1 : 116,
          opacity: minimized ? 0.01 : 1,
          pointerEvents: minimized ? 'none' : 'auto',
          background: '#000000',
        }}
      >
        <div ref={hostRef} style={{ width: '100%', height: '100%' }} />
      </div>

      {!minimized && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '3px 6px',
            background: '#020617',
            fontSize: 9,
            color: '#94a3b8',
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            ♪ {track.artist}
          </span>
          {onSwitchToSynth && (
            <button
              type="button"
              onClick={onSwitchToSynth}
              style={{
                background: 'none',
                border: 'none',
                color: '#38bdf8',
                fontFamily: 'inherit',
                fontSize: 9,
                cursor: 'pointer',
                textDecoration: 'underline',
                flexShrink: 0,
              }}
            >
              8비트신스
            </button>
          )}
        </div>
      )}
    </div>
  );
}
