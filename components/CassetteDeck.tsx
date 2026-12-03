'use client';

import { motion } from 'motion/react';
import {
  Heart,
  ListPlus,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sun,
  Tv,
  Disc,
  Loader2,
  AlignLeft,
} from 'lucide-react';
import type { CassetteDesign } from '@/lib/cassette-theme';
import type { LyricsPayload, LyricsSettings } from '@/lib/lyrics';
import { EASE_OUT } from '@/lib/motion-presets';
import type { DeckTheme, RepeatMode, ScreenMode, Track } from '@/lib/types';
import { formatTime } from '@/lib/url-validation';
import RotaryKnob from './RotaryKnob';
import RealisticCassette from './RealisticCassette';
import LyricsScreen from './LyricsScreen';
import YouTubePlayerBridge, { type PlayerBridgeHandle } from './YouTubePlayerBridge';

interface CassetteDeckProps {
  currentTrack: Track | null;
  nextTrack: Track | null;
  isPlaying: boolean;
  isResolving: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  repeatMode: RepeatMode;
  isShuffled: boolean;
  isFavorite: boolean;
  playbackNonce: number;
  theme: DeckTheme;
  screenMode: ScreenMode;
  cassetteDesign: CassetteDesign;
  lyrics: LyricsPayload | null;
  isLyricsLoading: boolean;
  lyricsSettings: LyricsSettings;
  bridgeRef: React.MutableRefObject<PlayerBridgeHandle | null>;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (nextVolume: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: () => void;
  onOpenAddToPlaylist: () => void;
  onOpenCassetteCustomizer: () => void;
  onToggleTheme: () => void;
  onToggleScreenMode: (mode: ScreenMode) => void;
  onUpdateLyricsSettings: (patch: Partial<LyricsSettings>) => void;
  onProgress: (currentTime: number, duration: number) => void;
  onTrackEnded: () => void;
  onExternalPlayStateChange: (playing: boolean) => void;
  onPlaybackError: (track: Track) => void;
}

const SCALE_MARKS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const EQ_COLUMNS = 16;

export default function CassetteDeck({
  currentTrack,
  nextTrack,
  isPlaying,
  isResolving,
  currentTime,
  duration,
  volume,
  isMuted,
  repeatMode,
  isShuffled,
  isFavorite,
  playbackNonce,
  theme,
  screenMode,
  cassetteDesign,
  lyrics,
  isLyricsLoading,
  lyricsSettings,
  bridgeRef,
  onTogglePlay,
  onNext,
  onPrevious,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onOpenAddToPlaylist,
  onOpenCassetteCustomizer,
  onToggleTheme,
  onToggleScreenMode,
  onUpdateLyricsSettings,
  onProgress,
  onTrackEnded,
  onExternalPlayStateChange,
  onPlaybackError,
}: CassetteDeckProps) {
  const effectiveDuration = duration > 0 ? duration : currentTrack?.duration || 0;
  const progressRatio =
    effectiveDuration > 0 ? Math.min(1, Math.max(0, currentTime / effectiveDuration)) : 0;
  const effectiveVolume = isMuted ? 0 : volume;
  const litColumns = Math.round((effectiveVolume / 100) * EQ_COLUMNS);

  return (
    <section
      aria-label="Now Playing Music Deck"
      data-testid="cassette-deck"
      data-playing={isPlaying ? 'true' : 'false'}
      className="surface-chassis rounded-[28px] border border-white/70 dark:border-white/10 p-5 sm:p-6 flex flex-col gap-5"
    >
      {/* Top Hardware Bezel Strip: Brand + Physical Mode Switches */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/10 dark:border-white/10">
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <div className="w-2.5 h-2.5 rounded-full bg-[#EA582A] shadow-[inset_0_1px_2px_rgba(0,0,0,0.35),0_0_8px_rgba(234,88,42,0.55)] shrink-0" />
          <h1 className="text-base font-bold tracking-tight text-[#16181D] dark:text-[#F4F6F9] whitespace-nowrap">
            Kasset
          </h1>
        </div>

        {/* Physical Hardware Switches */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Cassette / Video / Lyrics display toggle */}
          <div
            role="group"
            aria-label="Display mode"
            className="surface-recessed rounded-full p-0.5 flex items-center"
          >
            {(
              [
                {
                  mode: 'cassette' as const,
                  label: 'Tape',
                  ariaLabel: 'Cassette view',
                  icon: <Disc className="w-3 h-3" />,
                },
                {
                  mode: 'video' as const,
                  label: 'Video',
                  ariaLabel: 'YouTube video view',
                  icon: <Tv className="w-3 h-3" />,
                },
                {
                  mode: 'lyrics' as const,
                  label: 'Lyrics',
                  ariaLabel: 'Synchronized lyrics view',
                  icon: <AlignLeft className="w-3 h-3" />,
                },
              ]
            ).map((item) => {
              const active = screenMode === item.mode;
              return (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => onToggleScreenMode(item.mode)}
                  aria-pressed={active}
                  aria-label={item.ariaLabel}
                  className={`relative px-2 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
                    active
                      ? 'text-[#16181D] dark:text-white'
                      : 'text-[#5A606B] dark:text-[#8F96A2] hover:text-[#16181D] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="active-screen-mode"
                      transition={{ duration: 0.16, ease: EASE_OUT }}
                      aria-hidden="true"
                      className="tactile-key !transition-none absolute inset-0 rounded-full pointer-events-none"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1">
                    {item.icon}
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Silver / Obsidian Chassis Switch */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'silver'
                ? 'Switch to obsidian dark chassis'
                : 'Switch to silver aluminum chassis'
            }
            className="tactile-key h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[11px] font-medium text-[#2A2D34] dark:text-[#E5E8EE] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#EA582A]"
          >
            {theme === 'silver' ? (
              <>
                <Moon className="w-3.5 h-3.5" />
                {lyricsSettings.placement !== 'side' && (
                  <span className="hidden sm:inline">Obsidian</span>
                )}
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-[#EA582A]" />
                {lyricsSettings.placement !== 'side' && (
                  <span className="hidden sm:inline">Silver</span>
                )}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Recessed Orange Cord Accent Rail (inspired by Ref 2) */}
      <div className="flex items-center gap-2.5 px-1" aria-hidden="true">
        <span className="w-3 h-3 rounded-full surface-recessed flex items-center justify-center shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#EA582A]" />
        </span>
        <div className="h-[3px] flex-1 rounded-full bg-[#EA582A] shadow-[0_1px_2px_rgba(234,88,42,0.4)]" />
        <span className="font-mono text-[10px] tracking-wider uppercase text-[#666D79] dark:text-[#8A919E]">
          {isResolving
            ? 'Routing'
            : isPlaying
              ? 'Playing'
              : currentTrack
                ? 'Ready'
                : 'Idle'}
        </span>
      </div>

      {/* Main CRT Glass Display Window: Persistent YouTube Player + Tactile Cassette Faceplate */}
      <div className="crt-bezel rounded-[20px] p-2 sm:p-2.5 relative overflow-hidden">
        <div className="relative w-full min-h-[240px] sm:min-h-0 aspect-[4/3] sm:aspect-[16/10] rounded-[13px] overflow-hidden bg-[#101216]">
          {/* Always-mounted YouTube IFrame Player (never unmounts when switching views!) */}
          <YouTubePlayerBridge
            track={currentTrack}
            isPlaying={isPlaying}
            volume={volume}
            isMuted={isMuted}
            playbackNonce={playbackNonce}
            screenMode={screenMode}
            bridgeRef={bridgeRef}
            onProgress={onProgress}
            onTrackEnded={onTrackEnded}
            onExternalPlayStateChange={onExternalPlayStateChange}
            onPlaybackError={onPlaybackError}
          />

          {/* Adaptive Realistic Cassette Faceplate Overlay (visible in Tape view or when lyrics are docked to side/stage) */}
          <div
            className={`absolute inset-0 transition-opacity duration-200 ${
              screenMode === 'cassette' ||
              (screenMode === 'lyrics' && lyricsSettings.placement !== 'deck')
                ? 'opacity-100 visible z-20 pointer-events-auto'
                : 'opacity-0 invisible z-0 pointer-events-none'
            }`}
          >
            <RealisticCassette
              track={currentTrack}
              nextTrack={nextTrack}
              design={cassetteDesign}
              isPlaying={isPlaying}
              isResolving={isResolving}
              currentTime={currentTime}
              duration={effectiveDuration}
              repeatMode={repeatMode}
              onOpenCustomizer={onOpenCassetteCustomizer}
            />
          </div>

          {/* Synchronized Lyrics Display Overlay (visible in Lyrics view when placement is deck) */}
          <div
            className={`absolute inset-0 transition-opacity duration-200 ${
              screenMode === 'lyrics' && lyricsSettings.placement === 'deck'
                ? 'opacity-100 visible z-20 pointer-events-auto'
                : 'opacity-0 invisible z-0 pointer-events-none'
            }`}
          >
            <LyricsScreen
              variant="deck"
              track={currentTrack}
              lyrics={lyrics}
              isLoading={isLyricsLoading}
              isVisible={screenMode === 'lyrics' && lyricsSettings.placement === 'deck'}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={effectiveDuration}
              settings={lyricsSettings}
              onSeek={onSeek}
              onUpdateSettings={onUpdateLyricsSettings}
            />
          </div>
        </div>
      </div>

      {/* Numbered Analog Tape Counter & Seek Scrubber (Ref 3) */}
      <div className="flex flex-col gap-1.5 px-1">
        <div
          className="flex items-center justify-between text-[10px] font-mono text-[#68707D] dark:text-[#8E96A4] px-0.5 select-none"
          aria-hidden="true"
        >
          {SCALE_MARKS.map((mark) => (
            <div key={mark} className="flex flex-col items-center gap-0.5">
              <span>{mark}</span>
              <span className="w-[1px] h-1.5 bg-[#8E95A2]/70 dark:bg-white/25" />
            </div>
          ))}
        </div>

        <div className="relative h-6 flex items-center">
          {/* Recessed Track Slot */}
          <div className="w-full h-2.5 rounded-full surface-recessed overflow-hidden relative">
            <div
              className="h-full bg-[#24272E] dark:bg-[#E2E6EE] rounded-full transition-[width] duration-150"
              style={{ width: `${progressRatio * 100}%` }}
            />
          </div>

          {/* Glowing Orange Needle Marker */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-5 rounded-[3px] bg-[#EA582A] shadow-[0_1px_4px_rgba(234,88,42,0.65)] border border-white/50"
            style={{ left: `${progressRatio * 100}%` }}
          />

          {/* Native Range Input for Full Keyboard + Pointer Scrubbing */}
          <input
            type="range"
            aria-label="Seek track position"
            min={0}
            max={Math.max(1, Math.floor(effectiveDuration))}
            value={Math.min(Math.floor(currentTime), Math.max(1, Math.floor(effectiveDuration)))}
            onChange={(e) => onSeek(Number(e.target.value))}
            disabled={!currentTrack}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />
        </div>

        <div className="flex items-center justify-between font-mono text-xs tabular-nums text-[#4E5561] dark:text-[#A4ACB8]">
          <span>{formatTime(currentTime)}</span>
          <span className="text-[11px] text-[#6B7280] dark:text-[#868E9B] truncate max-w-[180px]">
            {currentTrack?.album || currentTrack?.channel || ''}
          </span>
          <span>{formatTime(effectiveDuration)}</span>
        </div>
      </div>

      {/* Mechanical Piano-Key Transport Deck (Ref 3) + Secondary Tactile Controls */}
      <div className="flex flex-col gap-3.5">
        <div className="grid grid-cols-3 gap-2 surface-recessed p-2 rounded-2xl">
          <button
            type="button"
            onClick={onPrevious}
            disabled={!currentTrack}
            aria-label="Previous track"
            className="tactile-key active:!transform-none knurled-surface h-14 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[#1B1E24] dark:text-[#F1F3F6] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#EA582A]"
          >
            <SkipBack className="w-5 h-5 fill-current" />
            <span className="font-mono text-[9px] uppercase tracking-wider opacity-70">
              Prev
            </span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!currentTrack && !isResolving}
            aria-label={isPlaying ? 'Pause playback' : 'Play track'}
            data-testid="play-pause-btn"
            className={`${
              isPlaying ? 'tactile-orange' : 'tactile-key'
            } active:!transform-none knurled-surface h-14 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[#1B1E24] dark:text-[#F1F3F6] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#EA582A]`}
          >
            {isResolving ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
            <span className="font-mono text-[9px] uppercase tracking-wider opacity-70">
              {isResolving ? 'Load' : isPlaying ? 'Pause' : 'Play'}
            </span>
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!currentTrack}
            aria-label="Next track"
            className="tactile-key active:!transform-none knurled-surface h-14 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[#1B1E24] dark:text-[#F1F3F6] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#EA582A]"
          >
            <SkipForward className="w-5 h-5 fill-current" />
            <span className="font-mono text-[9px] uppercase tracking-wider opacity-70">
              Next
            </span>
          </button>
        </div>

        {/* Recessed Circular Utility Buttons (Shuffle, Favorite, Add to Playlist, Repeat) */}
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-pressed={isShuffled}
            aria-label={isShuffled ? 'Disable shuffle' : 'Enable shuffle'}
            className={`tactile-key h-10 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#EA582A] ${
              isShuffled
                ? 'text-[#EA582A]'
                : 'text-[#3F4550] dark:text-[#C5CBD6]'
            }`}
          >
            <Shuffle className="w-4 h-4" />
            <span className="hidden sm:inline">Shuffle</span>
          </button>

          <button
            type="button"
            onClick={onToggleFavorite}
            disabled={!currentTrack}
            aria-pressed={isFavorite}
            aria-label={
              isFavorite ? 'Remove current track from favorites' : 'Save current track to favorites'
            }
            className={`tactile-key h-10 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#EA582A] ${
              isFavorite
                ? 'text-[#EA582A]'
                : 'text-[#3F4550] dark:text-[#C5CBD6]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">Fav</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddToPlaylist}
            disabled={!currentTrack}
            aria-label="Add current track to playlist"
            className="tactile-key h-10 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium text-[#3F4550] dark:text-[#C5CBD6] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#EA582A]"
          >
            <ListPlus className="w-4 h-4" />
            <span className="hidden sm:inline">Save</span>
          </button>

          <button
            type="button"
            onClick={onCycleRepeat}
            aria-label={`Repeat mode: ${repeatMode}`}
            className={`tactile-key h-10 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#EA582A] ${
              repeatMode !== 'off'
                ? 'text-[#EA582A]'
                : 'text-[#3F4550] dark:text-[#C5CBD6]'
            }`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="w-4 h-4" />
            ) : (
              <Repeat className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">
              {repeatMode === 'one' ? 'One' : repeatMode === 'all' ? 'All' : 'Off'}
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Analog Instrument Cluster: Dot-Matrix Level Meter + Speaker Grille + Rotary Volume Dial */}
      <div className="pt-4 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-4">
        <div className="flex-1 flex flex-col gap-3 min-w-0">
          {/* Recessed LED Dot-Matrix Equalizer (Ref 2) */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono text-[#646B78] dark:text-[#8E96A4]">
              <span>OUTPUT LEVEL</span>
              <span className="tabular-nums">{isPlaying ? 'ACTIVE' : 'STBY'}</span>
            </div>
            <div
              className="surface-recessed rounded-xl p-2.5 grid grid-cols-16 gap-1"
              aria-hidden="true"
            >
              {Array.from({ length: 3 }).map((_, row) =>
                Array.from({ length: EQ_COLUMNS }).map((__, col) => {
                  const isActiveCol = col < litColumns;
                  const pulseMask = isPlaying
                    ? (col * 3 + row) % 4 !== 0 || row === 2
                    : row === 2 && isActiveCol;
                  const lit = isActiveCol && pulseMask;
                  return (
                    <span
                      key={`${row}-${col}`}
                      className={`w-2 h-2 rounded-full transition-colors duration-200 ${
                        lit
                          ? col > 12
                            ? 'bg-[#EA582A] shadow-[0_0_5px_rgba(234,88,42,0.75)]'
                            : 'bg-[#EA582A]/85'
                          : 'bg-[#AEB4BE]/70 dark:bg-white/12'
                      }`}
                    />
                  );
                })
              )}
            </div>
          </div>

          {/* Perforated Speaker Grille (Ref 1) */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <div
              className="grid grid-cols-8 gap-1.5 opacity-70"
              aria-hidden="true"
            >
              {Array.from({ length: 16 }).map((_, idx) => (
                <span
                  key={idx}
                  className="w-1.5 h-1.5 rounded-full bg-[#24272D] dark:bg-black shadow-[0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[0_1px_0_rgba(255,255,255,0.12)]"
                />
              ))}
            </div>
          </div>
        </div>

        {/* Brushed Metal Rotary Volume Knob */}
        <RotaryKnob
          volume={volume}
          isMuted={isMuted}
          onVolumeChange={onVolumeChange}
          onToggleMute={onToggleMute}
        />
      </div>
    </section>
  );
}
