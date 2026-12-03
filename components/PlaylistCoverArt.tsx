'use client';

import { useRef } from 'react';
import { Pin } from 'lucide-react';
import {
  getCoverBackground,
  getCoverStickerDef,
  sanitizeCoverImageUrl,
  type CoverBuilderConfig,
} from '@/lib/playlist-cover';
import type { PlaylistCover } from '@/lib/types';
import PhysicalStickerVisual from './PhysicalStickerVisual';
import TrackArtwork from './TrackArtwork';

interface PlaylistCoverArtProps {
  cover?: PlaylistCover;
  /** Override config directly during live editing inside the Cover Builder */
  liveConfig?: CoverBuilderConfig;
  fallbackArtwork?: string;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'canvas';
  className?: string;
  /** Enables pointer dragging & selection of stickers on the square canvas */
  interactive?: boolean;
  selectedStickerUid?: string | null;
  onSelectSticker?: (uid: string | null) => void;
  onMoveSticker?: (uid: string, xPercent: number, yPercent: number) => void;
}

const SIZE_CLASSES: Record<NonNullable<PlaylistCoverArtProps['size']>, string> = {
  xs: 'w-11 h-11 rounded-lg',
  sm: 'w-[52px] h-[52px] rounded-xl',
  md: 'w-14 h-14 rounded-xl',
  lg: 'w-20 h-20 rounded-xl',
  canvas: 'w-[228px] h-[228px] sm:w-[256px] sm:h-[256px] rounded-2xl',
};

function getTitleLineSizeCqw(title: string, styleId: CoverBuilderConfig['textStyleId']): number {
  const len = title.trim().length;
  const base =
    styleId === 'mono-tape'
      ? 11.5
      : styleId === 'retro-pill'
        ? 11
        : styleId === 'editorial-serif'
          ? 14
          : 15;
  if (len > 24) return Math.max(9.5, base - 3.2);
  if (len > 15) return Math.max(10.5, base - 1.8);
  return base;
}

export default function PlaylistCoverArt({
  cover,
  liveConfig,
  fallbackArtwork,
  alt,
  size = 'md',
  className = '',
  interactive = false,
  selectedStickerUid = null,
  onSelectSticker,
  onMoveSticker,
}: PlaylistCoverArtProps) {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{ uid: string; pointerId: number } | null>(null);

  const builderConfig: CoverBuilderConfig | undefined =
    liveConfig ?? (cover?.type === 'builder' ? cover.builder : undefined);

  // Graceful fallback to standard track artwork when playlist has no custom builder cover
  if (!builderConfig) {
    const legacyImage = cover?.imageUrl || fallbackArtwork;
    const mappedSize = size === 'lg' ? 'lg' : size === 'md' ? 'md' : 'sm';
    return (
      <TrackArtwork
        src={legacyImage}
        alt={alt}
        size={mappedSize}
        className={className}
      />
    );
  }

  const bg = getCoverBackground(builderConfig.backgroundId);
  const safePhoto = sanitizeCoverImageUrl(builderConfig.photoUrl);
  const displayTitle = builderConfig.title.trim();
  const displaySubtitle = builderConfig.subtitle?.trim() ?? '';
  const titleFontCqw = getTitleLineSizeCqw(displayTitle, builderConfig.textStyleId);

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
    if (!interactive || !draggingRef.current || !canvasRef.current) return;
    if (draggingRef.current.pointerId !== e.pointerId) return;
    const rect = canvasRef.current.getBoundingClientRect();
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

  const alignmentClasses =
    builderConfig.textAlign === 'center'
      ? 'items-center justify-center text-center'
      : builderConfig.textAlign === 'left'
        ? 'items-start justify-center text-left'
        : 'items-start justify-end text-left';

  const titleStyle: React.CSSProperties = {
    fontSize: `${titleFontCqw}cqw`,
    lineHeight: 1.06,
    color: builderConfig.textStyleId === 'outline-pop' ? 'transparent' : builderConfig.textColor,
    WebkitTextStroke:
      builderConfig.textStyleId === 'outline-pop'
        ? `0.9cqw ${builderConfig.textColor}`
        : undefined,
    textShadow:
      builderConfig.textStyleId === 'retro-pill' || builderConfig.textStyleId === 'outline-pop'
        ? undefined
        : '0 2px 12px rgba(0,0,0,0.34)',
  };

  const titleClassName =
    builderConfig.textStyleId === 'editorial-serif'
      ? 'font-serif italic font-bold tracking-tight break-words line-clamp-3'
      : builderConfig.textStyleId === 'mono-tape'
        ? 'font-mono uppercase font-extrabold tracking-tight break-words line-clamp-3'
        : builderConfig.textStyleId === 'retro-pill'
          ? 'font-sans font-black tracking-tight break-words line-clamp-3 bg-black/75 px-[4.5cqw] py-[2.5cqw] rounded-[4cqw] backdrop-blur-[2px]'
          : builderConfig.textStyleId === 'outline-pop'
            ? 'font-sans uppercase font-black tracking-tight break-words line-clamp-3'
            : 'font-sans font-black tracking-[-0.03em] break-words line-clamp-3';

  return (
    <div
      ref={canvasRef}
      role="img"
      aria-label={alt}
      data-testid={interactive ? 'cover-builder-canvas' : 'playlist-custom-cover'}
      data-bg={builderConfig.backgroundId}
      data-effect={builderConfig.effectId}
      data-text-style={builderConfig.textStyleId}
      data-sticker-count={builderConfig.stickers.length}
      onClick={() => {
        if (interactive) onSelectSticker?.(null);
      }}
      style={{
        background: bg.css,
        containerType: 'size',
      }}
      className={`relative shrink-0 overflow-hidden border border-black/15 dark:border-white/14 shadow-inner select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {/* Optional Photo Layer (Uploaded Image or Track Artwork) */}
      {safePhoto && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={safePhoto}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          <div
            aria-hidden="true"
            style={{
              background: bg.css,
              opacity: builderConfig.photoOverlayOpacity,
              mixBlendMode: 'multiply',
            }}
            className="absolute inset-0 pointer-events-none"
          />
          <div
            aria-hidden="true"
            style={{
              opacity: Math.max(0.42, builderConfig.photoOverlayOpacity * 0.95),
            }}
            className={`absolute inset-0 pointer-events-none ${
              builderConfig.textAlign === 'center'
                ? 'bg-gradient-to-b from-black/45 via-black/60 to-black/55'
                : 'bg-gradient-to-t from-black/85 via-black/40 to-black/15'
            }`}
          />
        </>
      )}

      {/* Graphic Effect Overlay Layer */}
      {builderConfig.effectId === 'grain' && (
        <div
          aria-hidden="true"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.22) 1px, transparent 0)',
            backgroundSize: '4px 4px, 5px 5px',
            backgroundPosition: '0 0, 2px 2px',
          }}
          className="absolute inset-0 opacity-45 pointer-events-none"
        />
      )}

      {builderConfig.effectId === 'halftone' && (
        <div
          aria-hidden="true"
          style={{
            backgroundImage: 'radial-gradient(rgba(0,0,0,0.28) 1.5cqw, transparent 1.6cqw)',
            backgroundSize: '6.5cqw 6.5cqw',
          }}
          className="absolute inset-0 opacity-55 pointer-events-none"
        />
      )}

      {builderConfig.effectId === 'grid' && (
        <div
          aria-hidden="true"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.18) 1px, transparent 1px)',
            backgroundSize: '14cqw 14cqw',
          }}
          className="absolute inset-0 opacity-60 pointer-events-none"
        />
      )}

      {builderConfig.effectId === 'vignette' && (
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(circle, transparent 42%, rgba(0,0,0,0.58) 100%)',
          }}
          className="absolute inset-0 pointer-events-none"
        />
      )}

      {builderConfig.effectId === 'duotone-glow' && (
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(circle at 18% 18%, rgba(255,255,255,0.45) 0%, transparent 45%), radial-gradient(circle at 86% 82%, rgba(255,220,120,0.4) 0%, transparent 48%)',
          }}
          className="absolute inset-0 pointer-events-none"
        />
      )}

      {builderConfig.effectId === 'sunburst' && (
        <div
          aria-hidden="true"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(255,255,255,0.16) 0deg 12deg, transparent 12deg 24deg)',
          }}
          className="absolute inset-0 opacity-65 pointer-events-none"
        />
      )}

      {/* Subtle Gloss Rim for Thumbnail Definition */}
      <div
        aria-hidden="true"
        className="absolute inset-0 ring-1 ring-inset ring-white/20 rounded-[inherit] pointer-events-none"
      />

      {/* Typography Layer (Proportional cqw so it stays crisp at 52px thumbnail and 256px canvas) */}
      {(displayTitle || displaySubtitle) && (
        <div
          style={{ padding: '8.5cqw' }}
          className={`absolute inset-0 z-10 flex flex-col gap-[2.5cqw] pointer-events-none ${alignmentClasses}`}
        >
          {displayTitle && (
            <span style={titleStyle} className={titleClassName}>
              {displayTitle}
            </span>
          )}
          {displaySubtitle && (
            <span
              style={{
                fontSize: '5.5cqw',
                lineHeight: 1.15,
                color: builderConfig.textColor,
                textShadow: '0 1px 6px rgba(0,0,0,0.38)',
              }}
              className="font-mono uppercase tracking-[0.1em] font-bold opacity-85 truncate max-w-full"
            >
              {displaySubtitle}
            </span>
          )}
        </div>
      )}

      {/* Draggable / Scaled Physical Stickers Layer */}
      {builderConfig.stickers.map((placement) => {
        const def = getCoverStickerDef(placement.stickerId);
        if (!def) return null;
        const isSelected = interactive && selectedStickerUid === placement.uid;
        const transformValue = `translate(-50%, -50%) rotate(${placement.rotation}deg) scale(${placement.scale})`;

        if (!interactive) {
          return (
            <span
              key={placement.uid}
              aria-hidden="true"
              style={{
                left: `${placement.x}%`,
                top: `${placement.y}%`,
                transform: transformValue,
              }}
              className="absolute z-20 pointer-events-none select-none"
            >
              <PhysicalStickerVisual
                def={def}
                uid={placement.uid}
                sizeMode="cover"
              />
            </span>
          );
        }

        return (
          <button
            key={placement.uid}
            type="button"
            data-testid="canvas-sticker-item"
            data-sticker-uid={placement.uid}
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
            className={`absolute z-20 p-1 rounded-xl touch-none transition-shadow focus-visible:outline-2 focus-visible:outline-[#EA582A] ${
              placement.pinned
                ? 'cursor-pointer'
                : 'cursor-grab active:cursor-grabbing'
            } ${
              isSelected
                ? 'ring-2 ring-white shadow-[0_0_0_4px_rgba(234,88,42,0.55)]'
                : 'hover:ring-1 hover:ring-white/70'
            }`}
          >
            <PhysicalStickerVisual
              def={def}
              uid={placement.uid}
              sizeMode="cover"
            />
            {placement.pinned && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#EA582A] text-white border border-white flex items-center justify-center shadow-sm"
              >
                <Pin className="w-2.5 h-2.5" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
