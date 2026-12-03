'use client';

import {
  AlignCenter,
  AlignLeft,
  Eye,
  Maximize2,
  Monitor,
  PanelRight,
  RotateCcw,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import {
  DEFAULT_LYRICS_SETTINGS,
  type LyricsAlignment,
  type LyricsBackgroundMode,
  type LyricsFontScale,
  type LyricsMotionIntensity,
  type LyricsPlacement,
  type LyricsSettings,
  type LyricsTimingMode,
} from '@/lib/lyrics';

interface LyricsSettingsPopoverProps {
  open: boolean;
  settings: LyricsSettings;
  timingMode: LyricsTimingMode;
  onUpdate: (patch: Partial<LyricsSettings>) => void;
  onClose: () => void;
}

const TIMING_LABELS: Record<LyricsTimingMode, string> = {
  word: 'Word-by-word sync active for this track',
  line: 'Line-by-line sync (word timing unavailable for this track)',
  plain: 'Static lyrics (synced timestamps unavailable)',
  none: 'Instrumental or lyrics unavailable',
};

export default function LyricsSettingsPopover({
  open,
  settings,
  timingMode,
  onUpdate,
  onClose,
}: LyricsSettingsPopoverProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Lyrics display settings"
      data-testid="lyrics-settings-popover"
      onClick={(e) => e.stopPropagation()}
      className="w-[min(320px,calc(100vw-2rem))] rounded-2xl bg-[#14171E]/95 border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.65)] p-3.5 text-white z-50"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#EA582A]" />
          <h3 className="text-xs font-bold tracking-tight">Lyrics Appearance</h3>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onUpdate({ ...DEFAULT_LYRICS_SETTINGS })}
            aria-label="Reset lyrics settings to defaults"
            title="Reset defaults"
            className="w-6 h-6 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lyrics settings"
            className="w-6 h-6 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-2.5 text-[11px]">
        {/* Placement */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-white/55">
            Placement
          </span>
          <div className="grid grid-cols-3 gap-1 bg-white/5 p-1 rounded-xl">
            {(
              [
                { id: 'deck' as LyricsPlacement, label: 'Deck', icon: Monitor },
                { id: 'side' as LyricsPlacement, label: 'Side', icon: PanelRight },
                { id: 'stage' as LyricsPlacement, label: 'Stage', icon: Maximize2 },
              ]
            ).map((opt) => {
              const Icon = opt.icon;
              const active = settings.placement === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdate({ placement: opt.id })}
                  aria-pressed={active}
                  className={`h-7 rounded-lg flex items-center justify-center gap-1 font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#12141A]'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Background */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-white/55">
            Atmosphere
          </span>
          <div className="grid grid-cols-3 gap-1 bg-white/5 p-1 rounded-xl">
            {(
              [
                { id: 'ambient' as LyricsBackgroundMode, label: 'Ambient' },
                { id: 'artwork' as LyricsBackgroundMode, label: 'Artwork' },
                { id: 'minimal' as LyricsBackgroundMode, label: 'Minimal' },
              ]
            ).map((opt) => {
              const active = settings.background === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdate({ background: opt.id })}
                  aria-pressed={active}
                  className={`h-7 rounded-lg flex items-center justify-center font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#12141A]'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Motion Intensity */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-white/55">
            Motion
          </span>
          <div className="grid grid-cols-3 gap-1 bg-white/5 p-1 rounded-xl">
            {(
              [
                { id: 'minimal' as LyricsMotionIntensity, label: 'Minimal' },
                { id: 'smooth' as LyricsMotionIntensity, label: 'Smooth' },
                { id: 'expressive' as LyricsMotionIntensity, label: 'Expressive' },
              ]
            ).map((opt) => {
              const active = settings.motionIntensity === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdate({ motionIntensity: opt.id })}
                  aria-pressed={active}
                  className={`h-7 rounded-lg flex items-center justify-center font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#12141A]'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Alignment & Text Size */}
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-white/55">
              Align
            </span>
            <div className="grid grid-cols-2 gap-1 bg-white/5 p-1 rounded-xl">
              {(
                [
                  { id: 'left' as LyricsAlignment, label: 'Left', icon: AlignLeft },
                  { id: 'center' as LyricsAlignment, label: 'Center', icon: AlignCenter },
                ]
              ).map((opt) => {
                const Icon = opt.icon;
                const active = settings.alignment === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate({ alignment: opt.id })}
                    aria-pressed={active}
                    aria-label={`Align lyrics ${opt.label.toLowerCase()}`}
                    className={`h-7 rounded-lg flex items-center justify-center gap-1 font-medium transition-colors ${
                      active
                        ? 'bg-white text-[#12141A]'
                        : 'text-white/70 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-white/55 flex items-center gap-1">
              <Type className="w-3 h-3" />
              Size
            </span>
            <div className="grid grid-cols-3 gap-1 bg-white/5 p-1 rounded-xl">
              {(
                [
                  { id: 'compact' as LyricsFontScale, label: 'S' },
                  { id: 'comfortable' as LyricsFontScale, label: 'M' },
                  { id: 'large' as LyricsFontScale, label: 'L' },
                ]
              ).map((opt) => {
                const active = settings.fontScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate({ fontScale: opt.id })}
                    aria-pressed={active}
                    aria-label={`Text size ${opt.id}`}
                    className={`h-7 rounded-lg flex items-center justify-center font-bold transition-colors ${
                      active
                        ? 'bg-white text-[#12141A]'
                        : 'text-white/70 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Focus Blur Switch */}
        <button
          type="button"
          onClick={() => onUpdate({ focusBlur: !settings.focusBlur })}
          aria-pressed={settings.focusBlur}
          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-left"
        >
          <span className="flex items-center gap-2 text-white/85 font-medium">
            <Eye className="w-3.5 h-3.5 text-white/70" />
            Focus blur on inactive lines
          </span>
          <span
            className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center ${
              settings.focusBlur ? 'bg-[#EA582A] justify-end' : 'bg-white/20 justify-start'
            }`}
          >
            <span className="w-3.5 h-3.5 rounded-full bg-white shadow" />
          </span>
        </button>

        {/* Honest sync precision note */}
        <p className="text-[10px] text-white/55 pt-1 border-t border-white/10 leading-relaxed">
          {TIMING_LABELS[timingMode]}
        </p>
      </div>
    </div>
  );
}
