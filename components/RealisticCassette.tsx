'use client';

import { useRef } from 'react';
import { motion } from 'motion/react';
import { Pin, SlidersHorizontal } from 'lucide-react';
import {
  CASSETTE_SHELLS,
  WASHI_TAPES,
  type CassetteBodySpec,
  type CassetteDesign,
} from '@/lib/cassette-theme';
import { getPhysicalStickerById } from '@/lib/physical-stickers';
import { TRANSITION_BASE } from '@/lib/motion-presets';
import type { RepeatMode, Track } from '@/lib/types';
import { formatTime } from '@/lib/url-validation';
import PhysicalStickerVisual from './PhysicalStickerVisual';
import TrackArtwork from './TrackArtwork';

interface RealisticCassetteProps {
  track: Track | null;
  nextTrack?: Track | null;
  design: CassetteDesign;
  isPlaying: boolean;
  isResolving?: boolean;
  currentTime?: number;
  duration?: number;
  repeatMode?: RepeatMode;
  onOpenCustomizer?: () => void;
  /** Render only the physical cassette shell (used inside Cassette Studio live preview) */
  previewOnly?: boolean;
  /** Enables dragging & selecting physical stickers directly on the cassette */
  interactive?: boolean;
  selectedStickerUid?: string | null;
  onSelectSticker?: (uid: string | null) => void;
  onMoveSticker?: (uid: string, xPercent: number, yPercent: number) => void;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

function BodyScrew({
  color,
  slotColor,
  style,
  size = 'sm',
}: {
  color: string;
  slotColor: string;
  style: CassetteBodySpec['screwStyle'];
  size?: 'xs' | 'sm';
}) {
  const dim = size === 'xs' ? 'w-2 h-2' : 'w-2.5 h-2.5';
  const slot = size === 'xs' ? 'w-1' : 'w-1.5';

  if (style === 'hex') {
    return (
      <span
        aria-hidden="true"
        style={{ backgroundColor: color }}
        className={`${dim} rounded-[2px] rotate-45 shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.62),0_0.5px_0_rgba(255,255,255,0.28)] relative flex items-center justify-center shrink-0`}
      >
        <span
          style={{ backgroundColor: slotColor }}
          className="w-1 h-1 rounded-[1px]"
        />
      </span>
    );
  }

  if (style === 'flathead') {
    return (
      <span
        aria-hidden="true"
        style={{ backgroundColor: color }}
        className={`${dim} rounded-full shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.58),0_0.5px_0_rgba(255,255,255,0.3)] relative flex items-center justify-center shrink-0`}
      >
        <span
          style={{ backgroundColor: slotColor }}
          className={`${slot} h-[1.2px] rotate-12 absolute`}
        />
      </span>
    );
  }

  if (style === 'chrome') {
    return (
      <span
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #CBD4DF 52%, #7D8794 100%)',
        }}
        className={`${dim} rounded-full shadow-[inset_0_0.5px_1px_rgba(255,255,255,0.9),0_1px_2px_rgba(0,0,0,0.45)] relative flex items-center justify-center shrink-0`}
      >
        <span className={`${slot} h-[1px] bg-[#2D343E]/70 rotate-45 absolute`} />
        <span className={`${slot} h-[1px] bg-[#2D343E]/70 -rotate-45 absolute`} />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: color }}
      className={`${dim} rounded-full shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.58),0_0.5px_0_rgba(255,255,255,0.28)] relative flex items-center justify-center shrink-0`}
    >
      <span
        style={{ backgroundColor: slotColor }}
        className={`${slot} h-[1px] rotate-45 absolute`}
      />
      <span
        style={{ backgroundColor: slotColor }}
        className={`${slot} h-[1px] -rotate-45 absolute`}
      />
    </span>
  );
}

function ReelHub({
  isPlaying,
  hubStyle,
  accentColor,
}: {
  isPlaying: boolean;
  hubStyle: CassetteBodySpec['hubStyle'];
  accentColor: string;
}) {
  const spinClass = isPlaying ? 'animate-reel' : 'animate-reel-paused';

  if (hubStyle === 'metal-3') {
    return (
      <div
        className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-[#E2E7EE] via-[#9AA4B2] to-[#586170] border-[1.5px] border-[#F1F5F9]/70 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55),0_1px_2px_rgba(0,0,0,0.5)] flex items-center justify-center shrink-0 ${spinClass}`}
      >
        <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#15181E] relative flex items-center justify-center">
          {[0, 120, 240].map((deg) => (
            <span
              key={deg}
              style={{ transform: `rotate(${deg}deg) translateY(-6.5px)` }}
              className="absolute w-[3px] h-[4.5px] rounded-[1px] bg-[#E2E8F0]"
            />
          ))}
          <span className="w-1.5 h-1.5 rounded-full bg-[#94A3B8]" />
        </span>
      </div>
    );
  }

  if (hubStyle === 'gunmetal-6') {
    return (
      <div
        className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#363B44] border-[2px] border-[#5D6574] shadow-[inset_0_1px_3px_rgba(0,0,0,0.7),0_1px_2px_rgba(0,0,0,0.55)] flex items-center justify-center shrink-0 ${spinClass}`}
      >
        <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#101216] relative flex items-center justify-center">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <span
              key={deg}
              style={{ transform: `rotate(${deg}deg) translateY(-6px)` }}
              className="absolute w-[2.5px] h-[3.5px] rounded-[0.5px] bg-[#CBD5E1]"
            />
          ))}
        </span>
      </div>
    );
  }

  if (hubStyle === 'vintage-cream') {
    return (
      <div
        className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#EFE5CE] border-[2px] border-[#C9B795] shadow-[inset_0_1px_2px_rgba(84,58,28,0.45),0_1px_2px_rgba(0,0,0,0.45)] flex items-center justify-center shrink-0 ${spinClass}`}
      >
        <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#241B14] relative flex items-center justify-center">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <span
              key={deg}
              style={{ transform: `rotate(${deg}deg) translateY(-6px)` }}
              className="absolute w-[2.5px] h-[3.5px] rounded-[0.5px] bg-[#EFE5CE]"
            />
          ))}
        </span>
      </div>
    );
  }

  if (hubStyle === 'spoked-playful') {
    return (
      <div
        style={{ borderColor: accentColor }}
        className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FFFFFF] border-[2.5px] shadow-[inset_0_1px_2px_rgba(0,0,0,0.35),0_1px_3px_rgba(0,0,0,0.45)] flex items-center justify-center shrink-0 ${spinClass}`}
      >
        <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#1C2029] relative flex items-center justify-center">
          {[0, 72, 144, 216, 288].map((deg) => (
            <span
              key={deg}
              style={{ transform: `rotate(${deg}deg) translateY(-6px)` }}
              className="absolute w-[2.5px] h-[3.5px] rounded-full bg-white"
            />
          ))}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#ECEEEB] border-[2px] border-[#C7CBC5] shadow-[inset_0_1px_2px_rgba(0,0,0,0.45),0_1px_2px_rgba(0,0,0,0.5)] flex items-center justify-center shrink-0 ${spinClass}`}
    >
      <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#1B1E24] shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)] relative flex items-center justify-center">
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <span
            key={deg}
            style={{ transform: `rotate(${deg}deg) translateY(-6px)` }}
            className="absolute w-[2.5px] h-[3.5px] rounded-[0.5px] bg-[#ECEEEB]"
          />
        ))}
      </span>
    </div>
  );
}

export default function RealisticCassette({
  track,
  design,
  isPlaying,
  isResolving = false,
  currentTime = 0,
  duration = 0,
  onOpenCustomizer,
  previewOnly = false,
  interactive = false,
  selectedStickerUid = null,
  onSelectSticker,
  onMoveSticker,
}: RealisticCassetteProps) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{ uid: string; pointerId: number } | null>(null);

  const shell = CASSETTE_SHELLS[design.shell];
  const body = design.bodySpec;
  const activePlacements = design.stickerPlacements ?? [];
  const washiInfo = WASHI_TAPES.find((w) => w.id === design.washiTape);

  const handleStickerPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    uid: string,
    pinned?: boolean
  ) => {
    if (!interactive) return;
    e.stopPropagation();
    e.preventDefault();
    onSelectSticker?.(uid);
    if (pinned) return;
    draggingRef.current = { uid, pointerId: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleStickerPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!interactive || !draggingRef.current || !shellRef.current) return;
    if (draggingRef.current.pointerId !== e.pointerId) return;
    const rect = shellRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    onMoveSticker?.(draggingRef.current.uid, xPct, yPct);
  };

  const handleStickerPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || draggingRef.current.pointerId !== e.pointerId) return;
    draggingRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const progressRatio =
    duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  const leftSpoolScale = 1 - progressRatio * 0.34;
  const rightSpoolScale = 0.66 + progressRatio * 0.34;
  const leftTapeEdgePx = Math.round(14 - progressRatio * 8);
  const rightTapeEdgePx = Math.round(6 + progressRatio * 8);

  const isChromeDark = design.labelStyle === 'chrome-grid';
  const isRuledTrevi = design.labelStyle === 'ruled-mixtape';
  const isTwinBand = design.labelStyle === 'twin-band';
  const isStudioSlash = design.labelStyle === 'studio-slash';
  const isRacingStripe = design.labelStyle === 'racing-stripe';

  const topPaperBg = isChromeDark
    ? '#181B21'
    : isRuledTrevi
      ? design.accentColor
      : design.secondaryColor;

  const topIsDark = isChromeDark || (isRuledTrevi && !isLightHex(design.accentColor));
  const bottomBandBg = isRuledTrevi
    ? '#17191E'
    : isChromeDark
      ? '#14171C'
      : design.accentColor;
  const bottomIsDark = isRuledTrevi || isChromeDark || !isLightHex(design.accentColor);

  const sideLetter = design.sideLabel === 'SIDE B' ? 'B' : 'A';
  const shortTapeCode =
    design.tapeType === 'TYPE II CrO2'
      ? 'CrO2'
      : design.tapeType === 'METAL IV'
        ? 'METAL'
        : design.tapeType;

  // Physical body cutout collar styling per song-driven body variant
  const windowCollarClass =
    body.windowShape === 'panoramic'
      ? 'max-w-[266px] h-10 sm:h-11 rounded-[10px] px-1.5 sm:px-2'
      : body.windowShape === 'porthole'
        ? 'max-w-[238px] h-10 sm:h-11 rounded-[6px] px-2'
        : body.windowShape === 'slit'
          ? 'max-w-[234px] h-9 sm:h-10 rounded-full px-1.5'
          : body.windowShape === 'trapezoid'
            ? 'max-w-[248px] h-10 sm:h-11 rounded-[5px] px-1.5 sm:px-2'
            : body.windowShape === 'binocular'
              ? 'max-w-[242px] h-10 sm:h-11 rounded-[22px] px-1.5 sm:px-2'
              : 'max-w-[244px] h-10 sm:h-11 rounded-full px-1.5 sm:px-2';

  const centerMeterWindowClass =
    body.windowShape === 'slit'
      ? 'h-4 sm:h-4.5 rounded-full bg-[#EFE7D5] border border-black/60'
      : body.windowShape === 'porthole'
        ? 'h-6 sm:h-7 rounded-[2px] bg-[#161B24] border border-white/20'
        : body.windowShape === 'panoramic'
          ? 'h-7 sm:h-8 rounded-[6px] bg-[#EEF3F7]/95 border border-black/45'
          : body.windowShape === 'trapezoid'
            ? 'h-6 sm:h-7 rounded-[2px] bg-[#DCE2E8] border border-black/65'
            : 'h-6 sm:h-7 rounded-[4px] bg-[#E8ECEF] border border-black/55';

  // Physical body surface texture layer
  const bodyTextureStyle: React.CSSProperties =
    body.textureStyle === 'ribs'
      ? {
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 1px, transparent 1px, transparent 4px)',
        }
      : body.textureStyle === 'dimples'
        ? {
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.16) 0.75px, transparent 0.75px)',
            backgroundSize: '5px 5px',
          }
        : body.textureStyle === 'knurled'
          ? {
              backgroundImage:
                'repeating-linear-gradient(45deg, rgba(255,255,255,0.07) 0 2px, transparent 2px 5px), repeating-linear-gradient(-45deg, rgba(0,0,0,0.16) 0 2px, transparent 2px 5px)',
            }
          : body.textureStyle === 'vents'
            ? {
                backgroundImage:
                  'repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 6px)',
              }
            : body.textureStyle === 'glossy'
              ? {
                  backgroundImage:
                    'linear-gradient(125deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 36%, transparent 50%, rgba(255,255,255,0.14) 100%)',
                }
              : {
                  backgroundImage:
                    'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, transparent 45%, rgba(0,0,0,0.12) 100%)',
                };

  const showInternalPancakes = shell.isTranslucent || body.textureStyle === 'clear-frame';

  const cassetteShellNode = (
    <motion.div
      ref={shellRef}
      key={previewOnly ? `preview-${design.bodyVariant}` : (track?.id ?? 'empty-tape')}
      initial={previewOnly ? false : { opacity: 0.72, scale: 0.97, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={TRANSITION_BASE}
      onClick={() => {
        if (interactive) onSelectSticker?.(null);
      }}
      data-testid={previewOnly ? 'cassette-preview' : 'realistic-cassette'}
      data-body-variant={design.bodyVariant}
      data-shell={design.shell}
      data-label-style={design.labelStyle}
      data-sticker={design.sticker}
      data-stickers={design.stickers.join(',')}
      data-washi={design.washiTape}
      data-customized={design.isUserCustomized ? 'true' : 'false'}
      style={{
        background: shell.shellBg,
        borderColor: shell.border,
      }}
      className={`relative w-full max-w-[384px] h-full max-h-[214px] ${body.cornerClass} border shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-2px_4px_rgba(0,0,0,0.35),0_10px_22px_rgba(0,0,0,0.65)] px-2 pt-2 pb-1 flex flex-col justify-between overflow-hidden`}
    >
      {/* LAYER 0: Song-Driven Physical Body Surface Texture */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-35"
        style={bodyTextureStyle}
      />

      {/* Body-specific structural reinforcement details (Cyber vents / Clear 90s ribs / Metal rivets) */}
      {body.textureStyle === 'vents' && (
        <>
          <div
            aria-hidden="true"
            className="absolute left-0.5 top-8 bottom-10 w-1.5 flex flex-col justify-center gap-1 pointer-events-none z-20 opacity-65"
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="w-full h-[2px] rounded-full bg-black/60" />
            ))}
          </div>
          <div
            aria-hidden="true"
            className="absolute right-0.5 top-8 bottom-10 w-1.5 flex flex-col justify-center gap-1 pointer-events-none z-20 opacity-65"
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="w-full h-[2px] rounded-full bg-black/60" />
            ))}
          </div>
        </>
      )}

      {body.textureStyle === 'clear-frame' && (
        <div
          aria-hidden="true"
          className="absolute inset-[5px] rounded-[8px] border border-white/25 pointer-events-none z-10"
        />
      )}

      {/* Translucent Shell / 90s Clear Body Internal Magnetic Tape Pancakes */}
      {showInternalPancakes && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            style={{ transform: `translate(-50%, -50%) scale(${leftSpoolScale})` }}
            className={`absolute left-[31%] top-[53%] w-24 h-24 rounded-full bg-[radial-gradient(circle,transparent_28%,#17110C_30%,#271C14_78%,#120D09_100%)] transition-transform duration-300 ${
              shell.isTranslucent ? 'opacity-65' : 'opacity-28'
            }`}
          />
          <div
            style={{ transform: `translate(-50%, -50%) scale(${rightSpoolScale})` }}
            className={`absolute left-[69%] top-[53%] w-24 h-24 rounded-full bg-[radial-gradient(circle,transparent_28%,#17110C_30%,#271C14_78%,#120D09_100%)] transition-transform duration-300 ${
              shell.isTranslucent ? 'opacity-65' : 'opacity-28'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-white/22 via-transparent to-black/15" />
        </div>
      )}

      {/* 4 Corner Physical Body Screws (Phillips / Hex / Flathead / Chrome) */}
      <div className="absolute top-1.5 left-1.5 z-30">
        <BodyScrew color={shell.screwBg} slotColor={shell.screwSlot} style={body.screwStyle} />
      </div>
      <div className="absolute top-1.5 right-1.5 z-30">
        <BodyScrew color={shell.screwBg} slotColor={shell.screwSlot} style={body.screwStyle} />
      </div>
      <div className="absolute bottom-1.5 left-1.5 z-30">
        <BodyScrew color={shell.screwBg} slotColor={shell.screwSlot} style={body.screwStyle} />
      </div>
      <div className="absolute bottom-1.5 right-1.5 z-30">
        <BodyScrew color={shell.screwBg} slotColor={shell.screwSlot} style={body.screwStyle} />
      </div>

      {/* Molded Side Grip Shoulders */}
      <span
        aria-hidden="true"
        className="absolute left-0 bottom-5 w-[3px] h-7 rounded-r-sm bg-black/25 border-y border-white/15"
      />
      <span
        aria-hidden="true"
        className="absolute right-0 bottom-5 w-[3px] h-7 rounded-l-sm bg-black/25 border-y border-white/15"
      />

      {/* DECORATIVE LAYER: Diagonal Corner Washi Tape Strip */}
      {washiInfo && washiInfo.id !== 'none' && (
        <span
          aria-hidden="true"
          data-testid="cassette-washi-tape"
          style={{ background: washiInfo.previewBg }}
          className="absolute -left-3.5 top-2 w-16 h-3.5 -rotate-[35deg] z-30 opacity-92 shadow-[0_1.5px_4px_rgba(0,0,0,0.4)] border-y border-white/50 pointer-events-none"
        />
      )}

      {/* DECORATIVE LAYER: Printed Paper Cassette Label */}
      <div
        style={{ backgroundColor: topPaperBg }}
        className={`relative z-10 mx-2.5 mt-0.5 flex-1 ${
          body.id === 'cyber-studio' || body.id === 'metal-pro'
            ? 'rounded-[4px]'
            : body.id === 'mini-pocket'
              ? 'rounded-[10px]'
              : 'rounded-[7px]'
        } border border-black/30 shadow-[0_1.5px_4px_rgba(0,0,0,0.35)] overflow-hidden flex flex-col justify-between cassette-paper-grain`}
      >
        {/* Background Graphic Stripes Behind the Central Reel Cutout */}
        {isRacingStripe && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[56%] flex flex-col pointer-events-none"
          >
            <div style={{ backgroundColor: design.stripeLowColor }} className="h-[22%]" />
            <div style={{ backgroundColor: design.stripeMidColor }} className="h-[34%]" />
            <div style={{ backgroundColor: design.accentColor }} className="flex-1" />
          </div>
        )}

        {isTwinBand && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[56%] flex flex-col pointer-events-none"
          >
            <div style={{ backgroundColor: design.stripeMidColor }} className="h-[28%]" />
            <div style={{ backgroundColor: design.accentColor }} className="flex-1" />
          </div>
        )}

        {isStudioSlash && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(118deg, ${design.secondaryColor} 0%, ${design.secondaryColor} 46%, ${design.stripeLowColor} 46.5%, ${design.stripeMidColor} 64%, ${design.accentColor} 64.5%, ${design.accentColor} 100%)`,
            }}
          />
        )}

        {isRuledTrevi && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[47%] flex flex-col pointer-events-none"
          >
            <div className="h-[3px] bg-[#17191E]" />
            <div style={{ backgroundColor: design.accentColor }} className="h-[2px]" />
            <div className="flex-1 bg-[#17191E]" />
          </div>
        )}

        {isChromeDark && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[54%] flex flex-col pointer-events-none"
          >
            <div style={{ backgroundColor: design.accentColor }} className="h-[3px]" />
            <div className="h-[2px] bg-[#181B21]" />
            <div style={{ backgroundColor: design.stripeMidColor }} className="h-[5px] opacity-90" />
            <div className="flex-1 bg-[#12151A]" />
          </div>
        )}

        {/* UPPER PAPER WRITING ZONE: Side Badge + Ruled Lines + Title/Artist + Art */}
        <div className="relative z-10 px-2.5 pt-1.5 pb-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              style={{
                backgroundColor: isRuledTrevi ? '#17191E' : design.accentColor,
                color:
                  isRuledTrevi || !isLightHex(design.accentColor)
                    ? '#FFFFFF'
                    : '#16181D',
              }}
              className="w-5 h-5 rounded-[3px] font-mono text-[11px] font-extrabold flex items-center justify-center shrink-0 shadow-[0_1px_1px_rgba(0,0,0,0.2)]"
            >
              {sideLetter}
            </span>

            <div className="min-w-0 flex-1 flex flex-col">
              <p
                data-testid={previewOnly ? undefined : 'now-playing-title'}
                className={`text-[11.5px] sm:text-xs font-extrabold tracking-tight truncate leading-tight border-b pb-[1px] ${
                  topIsDark
                    ? 'text-[#F4F6F9] border-white/20'
                    : 'text-[#15171C] border-black/20'
                }`}
              >
                {track ? track.title : 'No Tape Loaded'}
              </p>
              <p
                data-testid={previewOnly ? undefined : 'now-playing-artist'}
                className={`text-[10px] font-medium truncate leading-tight pt-[1px] border-b pb-[1px] flex items-baseline gap-1.5 ${
                  topIsDark
                    ? 'text-[#C2C8D3] border-white/15'
                    : 'text-[#3F4652] border-black/15'
                }`}
              >
                <span className="truncate shrink">
                  {track ? track.artist : 'Select a track to load'}
                </span>
                {design.customNote && (
                  <span
                    data-testid="cassette-handwritten-note"
                    className={`font-handwritten text-[14px] sm:text-[15px] font-bold leading-none -rotate-[0.8deg] inline-block truncate shrink-0 max-w-[58%] ${
                      topIsDark ? 'text-[#FFF1CC]' : 'text-[#1B2B4B]'
                    }`}
                  >
                    {design.customNote}
                  </span>
                )}
              </p>
            </div>
          </div>

          {track && (
            <TrackArtwork
              src={track.artwork}
              alt={`${track.title} cover`}
              size="sm"
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-[4px] border border-black/25 shadow-xs shrink-0"
            />
          )}
        </div>

        {/* CENTRAL SONG-DRIVEN REEL CUTOUT WINDOW */}
        <div className="relative z-10 px-4 sm:px-6 flex items-center justify-center my-auto">
          <div
            style={{ backgroundColor: shell.collarBg }}
            className={`w-full ${windowCollarClass} flex items-center justify-between gap-2 border border-black/45 shadow-[inset_0_2px_6px_rgba(0,0,0,0.75),0_1px_0_rgba(255,255,255,0.22)]`}
          >
            <ReelHub
              isPlaying={isPlaying}
              hubStyle={body.hubStyle}
              accentColor={design.accentColor}
            />

            <div
              className={`relative flex-1 ${centerMeterWindowClass} shadow-[inset_0_2px_5px_rgba(0,0,0,0.45)] overflow-hidden flex items-center justify-center`}
            >
              <div
                aria-hidden="true"
                style={{ width: `${leftTapeEdgePx}px` }}
                className="absolute left-0 inset-y-0 bg-gradient-to-r from-[#1D140E] to-[#342318] rounded-r-full transition-[width] duration-300 shadow-[1px_0_2px_rgba(0,0,0,0.4)]"
              />
              <div
                aria-hidden="true"
                style={{ width: `${rightTapeEdgePx}px` }}
                className="absolute right-0 inset-y-0 bg-gradient-to-l from-[#1D140E] to-[#342318] rounded-l-full transition-[width] duration-300 shadow-[-1px_0_2px_rgba(0,0,0,0.4)]"
              />
              <div
                aria-hidden="true"
                className={`relative z-10 w-[56%] flex items-center justify-between ${
                  body.windowShape === 'porthole' ? 'opacity-70' : 'opacity-45'
                }`}
              >
                {Array.from({ length: 5 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-[1px] ${
                      body.windowShape === 'porthole' ? 'bg-[#60A5FA]' : 'bg-[#181B20]'
                    } ${idx === 2 ? 'h-2.5' : 'h-1.5'}`}
                  />
                ))}
              </div>
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/35 to-transparent pointer-events-none"
              />
            </div>

            <ReelHub
              isPlaying={isPlaying}
              hubStyle={body.hubStyle}
              accentColor={design.accentColor}
            />
          </div>
        </div>

        {/* BOTTOM PRINTED LABEL SPEC STRIP */}
        <div
          style={{ backgroundColor: bottomBandBg }}
          className={`relative z-10 px-3 py-1 flex items-center justify-between font-mono text-[9px] font-bold tracking-wider ${
            bottomIsDark ? 'text-white/95' : 'text-[#16181D]'
          }`}
        >
          <span className="uppercase">STEREO</span>
          <span className="text-[8px] font-medium opacity-80 truncate px-2">
            {isResolving ? 'LOADING...' : `${body.name.toUpperCase()} · ${design.serialCode}`}
          </span>
          <span className="uppercase tabular-nums">{shortTapeCode}</span>
        </div>
      </div>

      {/* DECORATIVE LAYER: Freely Positioned Physical Vinyl & Enamel Stickers */}
      {activePlacements.map((placement) => {
        const def = getPhysicalStickerById(placement.stickerId);
        if (!def) return null;
        const isSelected = interactive && selectedStickerUid === placement.uid;
        const transformValue = `translate(-50%, -50%) rotate(${placement.rotation}deg) scale(${placement.scale})`;

        if (!interactive) {
          return (
            <span
              key={placement.uid}
              data-testid="cassette-sticker-chip"
              data-sticker-id={def.id}
              data-pinned={placement.pinned ? 'true' : 'false'}
              style={{
                left: `${placement.x}%`,
                top: `${placement.y}%`,
                transform: transformValue,
              }}
              className="absolute z-30 pointer-events-none select-none"
            >
              <PhysicalStickerVisual
                def={def}
                uid={placement.uid}
                sizeMode="cassette"
              />
            </span>
          );
        }

        return (
          <button
            key={placement.uid}
            type="button"
            data-testid="cassette-sticker-item"
            data-sticker-uid={placement.uid}
            data-sticker-id={def.id}
            data-pinned={placement.pinned ? 'true' : 'false'}
            aria-label={`${placement.pinned ? 'Pinned ' : 'Move '}${def.label} sticker`}
            onPointerDown={(e) =>
              handleStickerPointerDown(e, placement.uid, placement.pinned)
            }
            onPointerMove={handleStickerPointerMove}
            onPointerUp={handleStickerPointerUp}
            onClick={(e) => e.stopPropagation()}
            style={{
              left: `${placement.x}%`,
              top: `${placement.y}%`,
              transform: transformValue,
            }}
            className={`absolute z-30 p-0.5 rounded-xl touch-none focus-visible:outline-2 focus-visible:outline-[#EA582A] ${
              placement.pinned
                ? 'cursor-pointer'
                : 'cursor-grab active:cursor-grabbing'
            } ${
              isSelected
                ? 'ring-2 ring-white shadow-[0_0_0_4px_rgba(234,88,42,0.55)]'
                : 'hover:ring-1 hover:ring-white/65'
            }`}
          >
            <PhysicalStickerVisual
              def={def}
              uid={placement.uid}
              sizeMode="cassette"
            />
            {placement.pinned && (
              <span
                aria-hidden="true"
                className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#EA582A] text-white border border-white flex items-center justify-center shadow-sm"
              >
                <Pin className="w-2.5 h-2.5" />
              </span>
            )}
          </button>
        );
      })}

      {/* BOTTOM SONG-DRIVEN MECHANISM BRIDGE */}
      <div className="relative z-10 mt-1 flex items-end justify-center px-6 sm:px-9">
        <div
          style={{
            background: shell.bridgeBg,
            borderColor: shell.border,
            clipPath:
              body.bridgeStyle === 'dual-step'
                ? 'polygon(3% 0%, 97% 0%, 100% 100%, 0% 100%)'
                : 'polygon(6% 0%, 94% 0%, 100% 100%, 0% 100%)',
          }}
          className="w-full h-6 sm:h-7 border-t px-4 sm:px-6 pt-1 pb-1 flex flex-col items-center justify-between shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
        >
          <div className="w-full flex items-center justify-center gap-3">
            {body.bridgeStyle === 'heavy-rivet' && (
              <span className="w-1.5 h-1.5 rounded-full bg-white/35 border border-black/50" />
            )}
            <BodyScrew
              color={shell.screwBg}
              slotColor={shell.screwSlot}
              style={body.screwStyle}
              size="xs"
            />
            {body.bridgeStyle === 'heavy-rivet' && (
              <span className="w-1.5 h-1.5 rounded-full bg-white/35 border border-black/50" />
            )}
          </div>

          <div
            aria-hidden="true"
            className="w-full flex items-center justify-between px-1"
          >
            {body.bridgeStyle === 'exposed-rollers' ? (
              <span className="w-2.5 h-2.5 rounded-full bg-[#D1D8E0] border-[1.5px] border-[#333B47] shadow-inner" />
            ) : (
              <span className="w-2.5 h-2.5 rounded-full bg-[#090B0E] border border-white/15 shadow-inner" />
            )}
            <span className="w-2.5 h-2 rounded-[2px] bg-[#090B0E] border border-white/15 shadow-inner" />
            <span className="w-3.5 h-1.5 rounded-[1px] bg-[#8E4A29] border border-black/40 opacity-85" />
            <span className="w-2.5 h-2 rounded-[2px] bg-[#090B0E] border border-white/15 shadow-inner" />
            {body.bridgeStyle === 'exposed-rollers' ? (
              <span className="w-2.5 h-2.5 rounded-full bg-[#D1D8E0] border-[1.5px] border-[#333B47] shadow-inner" />
            ) : (
              <span className="w-2.5 h-2.5 rounded-full bg-[#090B0E] border border-white/15 shadow-inner" />
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );

  if (previewOnly) {
    return (
      <div className="w-full h-full flex items-center justify-center select-none">
        {cassetteShellNode}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex flex-col justify-between px-2.5 sm:px-3.5 py-2 sm:py-2.5 bg-gradient-to-b from-[#1C1F25] via-[#14171C] to-[#0E1014] select-none overflow-hidden">
      {/* Subtle album ambient tint inside the deck window */}
      {track?.artwork && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={track.artwork}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-14 blur-2xl scale-110 pointer-events-none"
        />
      )}

      {/* Subtle Deck Window Header Bar */}
      <div className="relative z-20 flex items-center justify-end gap-2 px-0.5">
        {onOpenCustomizer && (
          <button
            type="button"
            onClick={onOpenCustomizer}
            aria-label="Customize cassette tape design"
            className="px-2 py-0.5 rounded-md bg-white/8 hover:bg-white/15 border border-white/14 text-[10px] font-mono font-medium text-[#E5E8EE] inline-flex items-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-[#EA582A]"
          >
            <SlidersHorizontal className="w-2.5 h-2.5" />
            <span>Style</span>
          </button>
        )}
      </div>

      {/* Physical Molded Audio Cassette Shell */}
      <div className="relative z-10 flex-1 flex items-center justify-center py-1 min-h-0">
        {cassetteShellNode}
      </div>

      {/* Subtle Deck Window Footer Readout */}
      <div className="relative z-20 flex items-center justify-end gap-2 px-0.5 font-mono text-[9px] text-[#98A0AE]">
        <span className="tabular-nums shrink-0 text-[#BAC1CE]">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>

      {/* Subtle Outer Deck Glass Sheen */}
      <div className="crt-glass-glare absolute inset-0 pointer-events-none z-20" />
    </div>
  );
}
