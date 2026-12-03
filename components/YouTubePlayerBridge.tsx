'use client';

import { useEffect, useRef, useState } from 'react';
import { decideVideoLoadAction } from '@/lib/player-engine';
import type { ScreenMode, Track } from '@/lib/types';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        config: Record<string, unknown>
      ) => YTPlayerInstance;
      PlayerState: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  loadVideoById: (arg: string | { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (arg: string | { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

export interface PlayerBridgeHandle {
  seekTo: (seconds: number) => void;
}

interface YouTubePlayerBridgeProps {
  track: Track | null;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  playbackNonce: number;
  screenMode: ScreenMode;
  bridgeRef: React.MutableRefObject<PlayerBridgeHandle | null>;
  onProgress: (currentTime: number, duration: number) => void;
  onTrackEnded: () => void;
  onExternalPlayStateChange: (playing: boolean) => void;
  onPlaybackError: (track: Track) => void;
}

let ytScriptPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve();
  }
  if (ytScriptPromise) return ytScriptPromise;

  ytScriptPromise = new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      reject(new Error('YouTube IFrame API load timeout'));
    }, 6000);

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      if (prevCallback) prevCallback();
      resolve();
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('YouTube IFrame API script failed to load'));
      };
      document.head.appendChild(tag);
    }
  });

  return ytScriptPromise;
}

export default function YouTubePlayerBridge({
  track,
  isPlaying,
  volume,
  isMuted,
  playbackNonce,
  screenMode,
  bridgeRef,
  onProgress,
  onTrackEnded,
  onExternalPlayStateChange,
  onPlaybackError,
}: YouTubePlayerBridgeProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const isReadyRef = useRef(false);
  const [fallbackMode, setFallbackMode] = useState(false);

  // Refs to prevent stale closures inside long-lived YT.Player event callbacks
  const trackRef = useRef<Track | null>(track);
  const isPlayingRef = useRef(isPlaying);
  const playbackNonceRef = useRef(playbackNonce);
  const volumeRef = useRef(volume);
  const isMutedRef = useRef(isMuted);
  const onProgressRef = useRef(onProgress);
  const onTrackEndedRef = useRef(onTrackEnded);
  const onExternalPlayStateChangeRef = useRef(onExternalPlayStateChange);
  const onPlaybackErrorRef = useRef(onPlaybackError);

  const loadedVideoIdRef = useRef<string | null>(null);
  const loadedNonceRef = useRef<number>(-1);
  const endFiredForNonceRef = useRef<number>(-1);
  const simulatedTimeRef = useRef(0);
  const lastSeekAtRef = useRef(0);

  useEffect(() => {
    trackRef.current = track;
    isPlayingRef.current = isPlaying;
    playbackNonceRef.current = playbackNonce;
    volumeRef.current = volume;
    isMutedRef.current = isMuted;
    onProgressRef.current = onProgress;
    onTrackEndedRef.current = onTrackEnded;
    onExternalPlayStateChangeRef.current = onExternalPlayStateChange;
    onPlaybackErrorRef.current = onPlaybackError;
  }, [
    track,
    isPlaying,
    playbackNonce,
    volume,
    isMuted,
    onProgress,
    onTrackEnded,
    onExternalPlayStateChange,
    onPlaybackError,
  ]);

  const fireEndedOnce = () => {
    const activeNonce = loadedNonceRef.current;
    if (endFiredForNonceRef.current === activeNonce) return;
    endFiredForNonceRef.current = activeNonce;
    onTrackEndedRef.current();
  };

  // Expose imperative seek handle to scrubber
  useEffect(() => {
    bridgeRef.current = {
      seekTo: (seconds: number) => {
        const clamped = Math.max(0, seconds);
        simulatedTimeRef.current = clamped;
        lastSeekAtRef.current = Date.now();
        const dur =
          isReadyRef.current && playerRef.current
            ? playerRef.current.getDuration() || trackRef.current?.duration || 0
            : trackRef.current?.duration || 0;
        onProgressRef.current(clamped, dur);

        if (isReadyRef.current && playerRef.current) {
          try {
            playerRef.current.seekTo(clamped, true);
          } catch {
            // Ignore seek failure if player is mid-transition
          }
        }
      },
    };
    return () => {
      bridgeRef.current = null;
    };
  }, [bridgeRef]);

  // Mount persistent YT.Player ONCE
  useEffect(() => {
    let cancelled = false;

    loadYouTubeIframeApi()
      .then(() => {
        if (cancelled || !hostRef.current || !window.YT) return;

        // Create dedicated inner node so React reconciliation never touches YT's iframe
        const mountEl = document.createElement('div');
        mountEl.className = 'w-full h-full';
        hostRef.current.innerHTML = '';
        hostRef.current.appendChild(mountEl);

        const initialVideoId = trackRef.current?.youtubeId;

        const player = new window.YT.Player(mountEl, {
          width: '100%',
          height: '100%',
          videoId: initialVideoId || undefined,
          playerVars: {
            autoplay: isPlayingRef.current ? 1 : 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev: { target: YTPlayerInstance }) => {
              if (cancelled) return;
              isReadyRef.current = true;
              setFallbackMode(false);
              ev.target.setVolume(volumeRef.current);
              if (isMutedRef.current) {
                ev.target.mute();
              } else {
                ev.target.unMute();
              }
              const active = trackRef.current;
              if (active?.youtubeId) {
                loadedVideoIdRef.current = active.youtubeId;
                loadedNonceRef.current = playbackNonceRef.current;
                if (isPlayingRef.current) {
                  ev.target.loadVideoById({ videoId: active.youtubeId, startSeconds: 0 });
                  ev.target.playVideo();
                } else {
                  ev.target.cueVideoById({ videoId: active.youtubeId, startSeconds: 0 });
                }
              }
            },
            onStateChange: (ev: { data: number; target: YTPlayerInstance }) => {
              if (cancelled || !window.YT) return;
              const YTState = window.YT.PlayerState;
              if (ev.data === YTState.ENDED) {
                // CRITICAL: Instant seamless autoplay of the next item in the queue!
                fireEndedOnce();
              } else if (ev.data === YTState.PLAYING) {
                const dur = ev.target.getDuration() || trackRef.current?.duration || 0;
                const cur = ev.target.getCurrentTime() || 0;
                onProgressRef.current(cur, dur);
                if (!isPlayingRef.current) {
                  onExternalPlayStateChangeRef.current(true);
                }
              } else if (ev.data === YTState.PAUSED) {
                // Only sync pause if user paused inside the iframe while we thought it was playing
                // Ignore brief pauses during video switching
                const dur = ev.target.getDuration() || 0;
                const cur = ev.target.getCurrentTime() || 0;
                if (dur > 0 && cur > 0.4 && dur - cur < 0.6) {
                  fireEndedOnce();
                }
              }
            },
            onError: () => {
              if (cancelled) return;
              const active = trackRef.current;
              if (active) {
                onPlaybackErrorRef.current(active);
              }
            },
          },
        });

        playerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) {
          setFallbackMode(true);
        }
      });

    return () => {
      cancelled = true;
      isReadyRef.current = false;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore teardown errors
        }
        playerRef.current = null;
      }
    };
    // Mount once for the lifetime of the deck
  }, []);

  // Load new video or replay ONLY when track / youtubeId / playbackNonce actually changes
  // (never on pause/unpause toggles of the same loaded track!)
  const activeYoutubeId = track?.youtubeId ?? null;
  useEffect(() => {
    const action = decideVideoLoadAction({
      activeYoutubeId,
      loadedYoutubeId: loadedVideoIdRef.current,
      playbackNonce,
      loadedNonce: loadedNonceRef.current,
      isPlaying: isPlayingRef.current,
    });

    if (action === 'pause-empty') {
      simulatedTimeRef.current = 0;
      loadedVideoIdRef.current = null;
      loadedNonceRef.current = playbackNonce;
      endFiredForNonceRef.current = -1;
      if (isReadyRef.current && playerRef.current) {
        try {
          playerRef.current.pauseVideo();
        } catch {
          // ignore
        }
      }
      return;
    }

    if (action === 'none') return;

    simulatedTimeRef.current = 0;
    loadedNonceRef.current = playbackNonce;
    endFiredForNonceRef.current = -1;

    if (!isReadyRef.current || !playerRef.current || !activeYoutubeId) return;

    loadedVideoIdRef.current = activeYoutubeId;
    try {
      if (action === 'load-and-play') {
        // Immediately load & play without requiring another click!
        playerRef.current.loadVideoById({ videoId: activeYoutubeId, startSeconds: 0 });
        playerRef.current.playVideo();
      } else {
        playerRef.current.cueVideoById({ videoId: activeYoutubeId, startSeconds: 0 });
      }
    } catch {
      // Ignore transient player state error
    }
  }, [activeYoutubeId, playbackNonce]);

  // Sync play / pause toggles in-place without restarting the loaded video
  useEffect(() => {
    if (!isReadyRef.current || !playerRef.current || !activeYoutubeId) return;
    try {
      const state = playerRef.current.getPlayerState();
      if (isPlaying && state !== 1 && state !== 3) {
        playerRef.current.playVideo();
      } else if (!isPlaying && (state === 1 || state === 3)) {
        playerRef.current.pauseVideo();
      }
    } catch {
      // Ignore if YT player is still initializing
    }
  }, [isPlaying, activeYoutubeId]);

  // Sync volume & mute
  useEffect(() => {
    if (!isReadyRef.current || !playerRef.current) return;
    try {
      playerRef.current.setVolume(volume);
      if (isMuted) {
        playerRef.current.mute();
      } else {
        playerRef.current.unMute();
      }
    } catch {
      // Ignore
    }
  }, [volume, isMuted]);

  // 250ms progress poller + near-end watchdog (ensures autoplay never stalls!)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const active = trackRef.current;
      if (!active) return;

      if (isReadyRef.current && playerRef.current && !fallbackMode) {
        try {
          const ytState = playerRef.current.getPlayerState();
          const cur = playerRef.current.getCurrentTime() || 0;
          const dur = playerRef.current.getDuration() || active.duration || 0;

          if (ytState === 1) {
            // Avoid overwriting a fresh user seek with stale pre-seek getCurrentTime() while YouTube buffers
            if (Date.now() - lastSeekAtRef.current > 600) {
              simulatedTimeRef.current = cur;
              onProgressRef.current(cur, dur);
            }
            // End-of-track watchdog: if within 0.35s of the very end, advance cleanly
            if (dur > 5 && cur >= dur - 0.35) {
              fireEndedOnce();
            }
          } else if (ytState === 0 && isPlayingRef.current) {
            fireEndedOnce();
          }
          return;
        } catch {
          // Fall through to simulated clock if iframe call failed
        }
      }

      // Deterministic timer fallback when YouTube iframe API cannot load (e.g. offline/sandboxed)
      if (isPlayingRef.current && (fallbackMode || !isReadyRef.current)) {
        const dur = active.duration || 180;
        simulatedTimeRef.current = Math.min(dur, simulatedTimeRef.current + 0.25);
        onProgressRef.current(simulatedTimeRef.current, dur);
        if (simulatedTimeRef.current >= dur - 0.1) {
          fireEndedOnce();
        }
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [fallbackMode]);

  return (
    <div
      data-testid="youtube-player-layer"
      className={`absolute inset-0 transition-opacity duration-200 ${
        screenMode === 'video'
          ? 'opacity-100 pointer-events-auto z-10'
          : 'opacity-0 pointer-events-none z-0'
      }`}
    >
      <div ref={hostRef} className="w-full h-full bg-black" />
      {fallbackMode && screenMode === 'video' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0D0F12]/95 text-center p-4">
          <p className="text-xs font-medium text-[#E2E6EC]">
            YouTube video stream is blocked in this network environment.
          </p>
          <p className="text-[11px] text-[#8E95A0] mt-1">
            Deck timer and queue autoplay remain active.
          </p>
        </div>
      )}
    </div>
  );
}
