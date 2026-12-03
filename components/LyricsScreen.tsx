'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlignCenter,
  AlignLeft,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  Music2,
  Palette,
  PanelRight,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  determineTimingMode,
  findActiveLyricIndex,
  getActiveInterlude,
  getAmbientPaletteForTrack,
  getEffectivePlaybackTime,
  getWordPlaybackStatus,
  type LyricLine,
  type LyricsMotionIntensity,
  type LyricsPayload,
  type LyricsSettings,
} from '@/lib/lyrics';
import { TRANSITION_BASE } from '@/lib/motion-presets';
import type { Track } from '@/lib/types';
import { formatTime } from '@/lib/url-validation';
import LyricsSettingsPopover from './LyricsSettingsPopover';

export interface LyricsScreenProps {
  variant?: 'deck' | 'side' | 'stage';
  track: Track | null;
  lyrics: LyricsPayload | null;
  isLoading: boolean;
  isVisible: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  settings: LyricsSettings;
  onSeek: (seconds: number) => void;
  onUpdateSettings: (patch: Partial<LyricsSettings>) => void;
  onTogglePlay?: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onCloseSide?: () => void;
}

function getTypeClasses(
  variant: 'deck' | 'side' | 'stage',
  fontScale: LyricsSettings['fontScale'],
  isActive: boolean
): string {
  if (variant === 'stage') {
    if (fontScale === 'compact') {
      return isActive ? 'text-[24px] sm:text-[28px]' : 'text-[19px] sm:text-[22px]';
    }
    if (fontScale === 'large') {
      return isActive ? 'text-[32px] sm:text-[42px]' : 'text-[24px] sm:text-[31px]';
    }
    return isActive ? 'text-[28px] sm:text-[36px]' : 'text-[22px] sm:text-[28px]';
  }

  if (variant === 'side') {
    if (fontScale === 'compact') {
      return isActive ? 'text-[20px] sm:text-[22px]' : 'text-[16px] sm:text-[18px]';
    }
    if (fontScale === 'large') {
      return isActive ? 'text-[27px] sm:text-[31px]' : 'text-[22px] sm:text-[25px]';
    }
    return isActive ? 'text-[23px] sm:text-[27px]' : 'text-[19px] sm:text-[22px]';
  }

  // deck (CRT window)
  if (fontScale === 'compact') {
    return isActive ? 'text-[17px] sm:text-[19px]' : 'text-[14px] sm:text-[15px]';
  }
  if (fontScale === 'large') {
    return isActive ? 'text-[22px] sm:text-[24px]' : 'text-[17px] sm:text-[18px]';
  }
  return isActive ? 'text-[19px] sm:text-[22px]' : 'text-[15px] sm:text-[17px]';
}

interface ActiveWordLineProps {
  line: LyricLine;
  anchorRef: React.MutableRefObject<{ time: number; perfNow: number }>;
  isPlaying: boolean;
  isVisible: boolean;
  duration: number;
  currentTime: number;
  motionIntensity: LyricsMotionIntensity;
  glowColor: string;
}

function ActiveWordLine({
  line,
  anchorRef,
  isPlaying,
  isVisible,
  duration,
  currentTime,
  motionIntensity,
  glowColor,
}: ActiveWordLineProps) {
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const words = useMemo(() => line.words ?? [], [line.words]);

  useEffect(() => {
    const applyWordFrame = (effectiveTime: number) => {
      for (let i = 0; i < words.length; i += 1) {
        const el = wordRefs.current[i];
        if (!el) continue;
        const status = getWordPlaybackStatus(words[i], words[i + 1], effectiveTime);
        el.dataset.wordState = status.state;

        if (status.state === 'past') {
          el.className = 'inline-block max-w-full break-words align-baseline lyrics-word-past transition-transform duration-150';
          el.style.removeProperty('--wp');
          el.style.transform = 'translateY(0px)';
          el.style.textShadow =
            motionIntensity === 'minimal'
              ? 'none'
              : `0 0 16px rgba(255,255,255,0.28), 0 0 22px ${glowColor}`;
        } else if (status.state === 'active') {
          const pct = Math.round(status.progress * 100);
          el.className = 'inline-block max-w-full break-words align-baseline lyrics-word-sweep transition-transform duration-150';
          el.style.setProperty('--wp', `${pct}%`);
          const lift =
            motionIntensity === 'expressive'
              ? status.isHeld
                ? -2.5
                : -1.5
              : motionIntensity === 'smooth'
                ? status.isHeld
                  ? -1.5
                  : -0.75
                : 0;
          el.style.transform = lift !== 0 ? `translateY(${lift}px)` : 'translateY(0px)';
          el.style.textShadow =
            motionIntensity === 'minimal'
              ? 'none'
              : `0 0 18px ${glowColor}`;
        } else {
          el.className = 'inline-block max-w-full break-words align-baseline lyrics-word-upcoming transition-transform duration-150';
          el.style.removeProperty('--wp');
          el.style.transform = 'translateY(0px)';
          el.style.textShadow = 'none';
        }
      }
    };

    // Always paint immediately for current pause/seek position
    applyWordFrame(
      isPlaying
        ? getEffectivePlaybackTime({
            anchorTimeSec: anchorRef.current.time,
            anchorPerfMs: anchorRef.current.perfNow,
            nowPerfMs: performance.now(),
            isPlaying: true,
            durationSec: duration,
          })
        : currentTime
    );

    if (!isPlaying || !isVisible) return;

    let rafId = 0;
    const tick = () => {
      const effectiveTime = getEffectivePlaybackTime({
        anchorTimeSec: anchorRef.current.time,
        anchorPerfMs: anchorRef.current.perfNow,
        nowPerfMs: performance.now(),
        isPlaying: true,
        durationSec: duration,
      });
      applyWordFrame(effectiveTime);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [words, anchorRef, isPlaying, isVisible, duration, currentTime, motionIntensity, glowColor]);

  return (
    <span className="inline">
      {words.map((word, idx) => {
        const trimmedCore = word.text.replace(/\s+$/, '');
        const trailingSpace = word.text.slice(trimmedCore.length) || (idx < words.length - 1 ? ' ' : '');
        const initialStatus = getWordPlaybackStatus(word, words[idx + 1], currentTime);
        return (
          <span key={`${word.time}-${idx}`} className="inline">
            <span
              ref={(node) => {
                wordRefs.current[idx] = node;
              }}
              data-word-index={idx}
              data-word-state={initialStatus.state}
              className="inline-block max-w-full break-words align-baseline lyrics-word-upcoming"
            >
              {trimmedCore}
            </span>
            {trailingSpace}
          </span>
        );
      })}
    </span>
  );
}

function InterludeDots({
  progress,
  alignment,
}: {
  progress: number;
  alignment: 'left' | 'center';
}) {
  return (
    <div
      data-testid="lyrics-interlude-dots"
      aria-label="Instrumental interlude"
      className={`flex items-center gap-2 py-2 ${
        alignment === 'center' ? 'justify-center' : 'justify-start'
      }`}
    >
      {[0, 1, 2].map((dotIdx) => {
        const threshold = dotIdx / 3;
        const local = Math.min(1, Math.max(0, (progress - threshold) * 3));
        return (
          <span
            key={dotIdx}
            className="w-2.5 h-2.5 rounded-full bg-white transition-all duration-300"
            style={{
              opacity: 0.25 + local * 0.72,
              transform: `scale(${0.86 + local * 0.28})`,
            }}
          />
        );
      })}
    </div>
  );
}

export default function LyricsScreen({
  variant = 'deck',
  track,
  lyrics,
  isLoading,
  isVisible,
  isPlaying,
  currentTime,
  duration,
  settings,
  onSeek,
  onUpdateSettings,
  onTogglePlay,
  onNext,
  onPrevious,
  onCloseSide,
}: LyricsScreenProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const syncedLines = useMemo(() => lyrics?.synced ?? [], [lyrics?.synced]);
  const activeIndex = findActiveLyricIndex(syncedLines, currentTime);
  const trackId = track?.id ?? null;
  const timingMode = lyrics
    ? lyrics.timingMode ?? determineTimingMode(lyrics)
    : 'none';
  const palette = useMemo(() => getAmbientPaletteForTrack(track), [track]);
  const interlude = useMemo(
    () => getActiveInterlude(syncedLines, currentTime, activeIndex),
    [syncedLines, currentTime, activeIndex]
  );

  // High-frequency clock anchor updated on play/pause/seek/poll ticks
  const anchorRef = useRef<{ time: number; perfNow: number }>({
    time: 0,
    perfNow: 0,
  });

  useEffect(() => {
    anchorRef.current = {
      time: currentTime,
      perfNow: performance.now(),
    };
  }, [currentTime, isPlaying, trackId]);

  // Close settings popover with Escape
  useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settingsOpen]);

  // Smoothly keep the active line centered without horizontal shift
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isVisible || syncedLines.length === 0) return;

    const rafId = window.requestAnimationFrame(() => {
      if (activeIndex < 0) {
        container.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const activeEl = container.querySelector<HTMLElement>(
        `[data-lyric-index="${activeIndex}"]`
      );
      if (!activeEl) return;

      const containerRect = container.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      const targetTop =
        container.scrollTop +
        (activeRect.top - containerRect.top) -
        container.clientHeight / 2 +
        activeRect.height / 2;

      container.scrollTo({
        top: Math.max(0, targetTop),
        behavior: 'smooth',
      });
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [activeIndex, syncedLines.length, isVisible, trackId, variant, settings.fontScale]);

  const effectiveDuration = duration > 0 ? duration : track?.duration || 0;
  const progressRatio =
    effectiveDuration > 0 ? Math.min(1, Math.max(0, currentTime / effectiveDuration)) : 0;

  const isStage = variant === 'stage';
  const isSide = variant === 'side';

  // Eliminate light right-edge scrollbar-gutter strip while full-stage overlay is active
  useEffect(() => {
    if (!isStage) return;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    const prevGutter = html.style.scrollbarGutter;
    html.style.overflow = 'hidden';
    html.style.scrollbarGutter = 'auto';
    return () => {
      html.style.overflow = prevOverflow;
      html.style.scrollbarGutter = prevGutter;
    };
  }, [isStage]);

  const cycleBackground = () => {
    const order: LyricsSettings['background'][] = ['ambient', 'artwork', 'minimal'];
    const next = order[(order.indexOf(settings.background) + 1) % order.length];
    onUpdateSettings({ background: next });
  };

  const toggleAlignment = () => {
    onUpdateSettings({ alignment: settings.alignment === 'left' ? 'center' : 'left' });
  };

  const renderBackdrop = () => (
    <>
      {settings.background === 'ambient' && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none ${
            settings.motionIntensity !== 'minimal' ? 'lyrics-ambient-layer' : ''
          }`}
          style={{
            background: `radial-gradient(circle at 22% 24%, ${palette.secondary} 0%, transparent 56%), radial-gradient(circle at 80% 76%, ${palette.primary} 0%, transparent 58%), linear-gradient(155deg, ${palette.primary} 0%, ${palette.tertiary} 100%)`,
          }}
        />
      )}

      {track?.artwork && settings.background !== 'minimal' && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={track.artwork}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-500 ${
            settings.background === 'artwork'
              ? 'opacity-45 blur-2xl scale-125'
              : 'opacity-25 blur-3xl scale-135 mix-blend-screen'
          }`}
        />
      )}

      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none ${
          settings.background === 'minimal'
            ? 'bg-[#0C0E13]'
            : 'bg-gradient-to-b from-black/45 via-black/30 to-black/70'
        }`}
      />
    </>
  );

  const rootClass = isStage
    ? 'fixed inset-0 z-40 flex flex-col bg-[#0A0C10] text-white overflow-hidden'
    : 'relative w-full h-full flex flex-col bg-[#0D1016] text-white overflow-hidden';

  return (
    <div
      data-testid={variant === 'deck' ? 'lyrics-screen' : `lyrics-screen-${variant}`}
      data-lyrics-variant={variant}
      data-lyrics-timing={timingMode}
      className={rootClass}
    >
      {renderBackdrop()}

      {/* Top Controls: Compact Header (Deck) or Floating Translucent Capsule Bar (Side & Stage) */}
      {isStage || isSide ? (
        <div className="relative z-30 pt-3.5 px-4 flex flex-col items-center gap-2 shrink-0">
          <div className="relative flex items-center gap-1 px-2 py-1.5 rounded-full bg-[#151820]/85 border border-white/15 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
            <button
              type="button"
              onClick={toggleAlignment}
              aria-label={`Switch lyrics alignment to ${settings.alignment === 'left' ? 'center' : 'left'}`}
              title="Toggle text alignment"
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            >
              {settings.alignment === 'left' ? (
                <AlignLeft className="w-4 h-4" />
              ) : (
                <AlignCenter className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={cycleBackground}
              aria-label={`Cycle lyrics background (current: ${settings.background})`}
              title={`Background: ${settings.background}`}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Palette className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-label="Open lyrics appearance settings"
              aria-expanded={settingsOpen}
              title="Lyrics settings"
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                settingsOpen
                  ? 'bg-white text-[#12141A]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {isSide ? (
              <>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ placement: 'stage' })}
                  aria-label="Expand lyrics to full stage"
                  title="Expand stage view"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ placement: 'deck' });
                    onCloseSide?.();
                  }}
                  aria-label="Close side lyrics panel"
                  title="Close side lyrics"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ placement: 'side' })}
                  aria-label="Switch to side panel lyrics"
                  title="Dock to side panel"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <PanelRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ placement: 'deck' })}
                  aria-label="Exit stage lyrics view"
                  title="Exit stage"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Minimize2 className="w-4 h-4" />
                </button>
              </>
            )}

            {settingsOpen && (
              <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50">
                <LyricsSettingsPopover
                  open={settingsOpen}
                  settings={settings}
                  timingMode={timingMode}
                  onUpdate={onUpdateSettings}
                  onClose={() => setSettingsOpen(false)}
                />
              </div>
            )}
          </div>

          {track && (
            <div className="text-center max-w-full px-3">
              <p className="text-xs font-bold text-white/95 truncate">{track.title}</p>
              <p className="text-[11px] text-white/60 truncate">{track.artist}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="relative z-30 px-3.5 py-2 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">
              {track ? track.title : 'Lyrics'}
            </p>
            <p className="text-[10px] text-white/65 truncate">
              {track ? track.artist : 'No track loaded'}
            </p>
          </div>

          <div className="relative flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onUpdateSettings({ placement: 'side' })}
              aria-label="Open side lyrics panel"
              title="Side panel lyrics"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors"
            >
              <PanelRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ placement: 'stage' })}
              aria-label="Expand lyrics stage view"
              title="Stage view"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-label="Open lyrics appearance settings"
              aria-expanded={settingsOpen}
              title="Lyrics settings"
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                settingsOpen
                  ? 'bg-white text-[#12141A]'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            {settingsOpen && (
              <div className="absolute top-9 right-0 z-50">
                <LyricsSettingsPopover
                  open={settingsOpen}
                  settings={settings}
                  timingMode={timingMode}
                  onUpdate={onUpdateSettings}
                  onClose={() => setSettingsOpen(false)}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Scrollable Synchronized Lyrics Body — strict overflow-x-hidden to prevent horizontal scrollbars */}
      <div
        ref={containerRef}
        data-testid={isVisible ? 'lyrics-scroll-container' : undefined}
        onClick={() => {
          if (settingsOpen) setSettingsOpen(false);
        }}
        className={`relative z-10 flex-1 overflow-y-auto overflow-x-hidden deck-scroll ${
          isStage
            ? 'px-6 sm:px-12 py-8'
            : isSide
              ? 'px-5 sm:px-7 py-6'
              : 'px-4 sm:px-5 py-4'
        }`}
      >
        {isLoading ? (
          <div className="h-full min-h-[180px] flex flex-col items-center justify-center gap-2 text-white/75">
            <Loader2 className="w-5 h-5 animate-spin text-[#EA582A]" />
            <p className="text-xs font-medium">Syncing lyrics...</p>
          </div>
        ) : syncedLines.length > 0 ? (
          <div
            className={`flex flex-col w-full max-w-full ${
              isStage
                ? 'max-w-3xl mx-auto gap-5 sm:gap-6 py-20'
                : isSide
                  ? 'gap-4 py-14'
                  : 'gap-3 py-10'
            }`}
          >
            {interlude && interlude.insertBeforeIndex === 0 && (
              <InterludeDots progress={interlude.progress} alignment={settings.alignment} />
            )}

            {syncedLines.map((line, idx) => {
              const isActive = idx === activeIndex;
              const isPast = activeIndex >= 0 && idx < activeIndex;
              const distance = activeIndex >= 0 ? Math.abs(idx - activeIndex) : idx;
              const hasWordSync = Boolean(line.words && line.words.length > 0);
              const sizeClasses = getTypeClasses(variant, settings.fontScale, isActive);

              const blurPx =
                !settings.focusBlur || isActive || distance === 0
                  ? 0
                  : distance === 1
                    ? 0.3
                    : distance === 2
                      ? 0.65
                      : 1.0;

              const targetOpacity = isActive
                ? 1
                : isPast
                  ? Math.max(0.32, 0.5 - distance * 0.04)
                  : Math.max(0.38, 0.64 - distance * 0.05);

              return (
                <div key={`${line.time}-${idx}`} className="w-full max-w-full min-w-0">
                  {interlude && interlude.insertBeforeIndex === idx && idx > 0 && (
                    <InterludeDots
                      progress={interlude.progress}
                      alignment={settings.alignment}
                    />
                  )}

                  <motion.button
                    data-lyric-index={idx}
                    data-lyric-active={isActive ? 'true' : 'false'}
                    data-lyric-word-sync={hasWordSync ? 'true' : 'false'}
                    type="button"
                    onClick={() => onSeek(line.time)}
                    aria-current={isActive ? 'true' : undefined}
                    animate={{
                      opacity: targetOpacity,
                      y:
                        isActive && settings.motionIntensity === 'expressive'
                          ? -2
                          : 0,
                    }}
                    transition={TRANSITION_BASE}
                    style={{
                      filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
                    }}
                    className={`w-full max-w-full min-w-0 whitespace-normal break-words leading-[1.24] tracking-tight transition-[filter,color] duration-300 focus-visible:outline-2 focus-visible:outline-[#EA582A] rounded-lg hover:!blur-none hover:!opacity-100 ${
                      settings.alignment === 'center' ? 'text-center' : 'text-left'
                    } ${sizeClasses} ${
                      isActive
                        ? `font-extrabold text-white ${
                            !hasWordSync && settings.motionIntensity !== 'minimal'
                              ? '[text-shadow:0_0_22px_rgba(255,255,255,0.34),0_0_28px_rgba(234,88,42,0.32)]'
                              : ''
                          }`
                        : 'font-bold text-white/90'
                    }`}
                  >
                    {isActive && hasWordSync ? (
                      <ActiveWordLine
                        line={line}
                        anchorRef={anchorRef}
                        isPlaying={isPlaying}
                        isVisible={isVisible}
                        duration={effectiveDuration}
                        currentTime={currentTime}
                        motionIntensity={settings.motionIntensity}
                        glowColor={palette.glow}
                      />
                    ) : (
                      line.text
                    )}
                  </motion.button>
                </div>
              );
            })}
          </div>
        ) : lyrics?.plain ? (
          <div
            className={`w-full max-w-full min-w-0 whitespace-pre-line break-words font-semibold leading-relaxed text-white/90 py-3 ${
              settings.alignment === 'center' ? 'text-center' : 'text-left'
            } ${
              isStage
                ? 'max-w-3xl mx-auto text-[22px] sm:text-[26px]'
                : isSide
                  ? 'text-[18px] sm:text-[20px]'
                  : 'text-[16px] sm:text-[18px]'
            }`}
          >
            {lyrics.plain}
          </div>
        ) : lyrics?.instrumental ? (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center gap-2 text-white/80 px-4">
            <Music2 className="w-6 h-6 text-white/60" aria-hidden="true" />
            <p className="text-sm font-semibold">Instrumental Track</p>
            <p className="text-xs text-white/55 max-w-xs">
              Sit back and enjoy the music—no vocals detected for this recording.
            </p>
          </div>
        ) : (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center gap-2 text-white/75 px-4">
            <Music2 className="w-6 h-6 text-white/50" aria-hidden="true" />
            <p className="text-sm font-semibold">No lyrics available</p>
            <p className="text-xs text-white/55 max-w-xs">
              Synced lyrics were not found for this track yet.
            </p>
          </div>
        )}
      </div>

      {/* Stage Mode Bottom Mini Transport Bar */}
      {isStage && (
        <div className="relative z-30 border-t border-white/10 bg-[#0D1016]/85 px-4 sm:px-8 py-3 shrink-0">
          <div className="max-w-3xl mx-auto flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] tabular-nums text-white/65 w-10">
                {formatTime(currentTime)}
              </span>
              <div className="relative flex-1 h-4 flex items-center">
                <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full transition-[width] duration-150"
                    style={{ width: `${progressRatio * 100}%` }}
                  />
                </div>
                <input
                  type="range"
                  aria-label="Seek track position in stage view"
                  min={0}
                  max={Math.max(1, Math.floor(effectiveDuration))}
                  value={Math.min(
                    Math.floor(currentTime),
                    Math.max(1, Math.floor(effectiveDuration))
                  )}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  disabled={!track}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
              <span className="font-mono text-[11px] tabular-nums text-white/65 w-10 text-right">
                {formatTime(effectiveDuration)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {track?.artwork && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={track.artwork}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-lg object-cover border border-white/15 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {track?.title ?? 'No track'}
                  </p>
                  <p className="text-[11px] text-white/60 truncate">
                    {track?.artist ?? ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onPrevious}
                  disabled={!track}
                  aria-label="Previous track"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40"
                >
                  <SkipBack className="w-4 h-4 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  disabled={!track}
                  aria-label={isPlaying ? 'Pause playback' : 'Play track'}
                  className="w-10 h-10 rounded-full bg-white text-[#12141A] flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-40"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!track}
                  aria-label="Next track"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40"
                >
                  <SkipForward className="w-4 h-4 fill-current" />
                </button>
              </div>

              <div className="hidden sm:flex items-center justify-end flex-1">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ placement: 'deck' })}
                  aria-label="Return to deck view"
                  className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-[11px] font-medium text-white flex items-center gap-1.5 transition-colors"
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Deck View</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtle glass reflection only in hardware CRT deck */}
      {variant === 'deck' && (
        <div className="crt-glass-glare absolute inset-0 pointer-events-none z-20" />
      )}
    </div>
  );
}
