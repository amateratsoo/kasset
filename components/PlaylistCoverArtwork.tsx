'use client';

import { Disc3 } from 'lucide-react';
import { getGradientPreset } from '@/lib/playlist-covers';
import type { PlaylistCover } from '@/lib/types';
import TrackArtwork from './TrackArtwork';

interface PlaylistCoverArtworkProps {
  cover?: PlaylistCover;
  fallbackArtwork?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlaylistCoverArtworkProps['size']>, string> = {
  sm: 'w-11 h-11 rounded-lg',
  md: 'w-14 h-14 rounded-xl',
  lg: 'w-20 h-20 rounded-2xl',
  xl: 'w-28 h-28 rounded-2xl',
};

const EMOJI_SIZE_CLASSES: Record<NonNullable<PlaylistCoverArtworkProps['size']>, string> = {
  sm: 'text-lg',
  md: 'text-2xl',
  lg: 'text-3xl',
  xl: 'text-4xl',
};

export default function PlaylistCoverArtwork({
  cover,
  fallbackArtwork,
  alt,
  size = 'md',
  className = '',
}: PlaylistCoverArtworkProps) {
  const dim = SIZE_CLASSES[size];

  if (cover?.type === 'gradient') {
    const preset = getGradientPreset(cover.gradientId);
    return (
      <div
        role="img"
        aria-label={alt}
        data-cover-type="gradient"
        data-cover-gradient={preset.id}
        style={{ background: preset.background }}
        className={`${dim} relative shrink-0 overflow-hidden border border-black/15 dark:border-white/15 shadow-sm flex items-center justify-center select-none ${className}`}
      >
        {/* Subtle vinyl/tape surface sheen */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(255,255,255,0.28),transparent_58%)] pointer-events-none"
        />
        {cover.emoji ? (
          <span className={`relative z-10 leading-none drop-shadow-sm ${EMOJI_SIZE_CLASSES[size]}`}>
            {cover.emoji}
          </span>
        ) : (
          <Disc3
            className="relative z-10 w-1/2 h-1/2 text-white/80 drop-shadow-xs"
            aria-hidden="true"
          />
        )}
      </div>
    );
  }

  if (cover?.type === 'custom-image' && cover.imageUrl) {
    return (
      <div
        data-cover-type="custom-image"
        className={`${dim} relative shrink-0 overflow-hidden border border-black/15 dark:border-white/15 shadow-sm bg-[#1A1D23] ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover.imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const resolvedSrc =
    cover?.type === 'track-artwork' && cover.imageUrl
      ? cover.imageUrl
      : fallbackArtwork;

  if (size === 'xl') {
    return (
      <div
        data-cover-type={cover?.type ?? 'default'}
        className={`${dim} relative shrink-0 overflow-hidden border border-black/15 dark:border-white/15 shadow-sm bg-gradient-to-br from-[#2B2F37] to-[#17191E] flex items-center justify-center ${className}`}
      >
        {resolvedSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <Disc3 className="w-10 h-10 text-white/45" aria-hidden="true" />
        )}
      </div>
    );
  }

  return (
    <div data-cover-type={cover?.type ?? 'default'} className="shrink-0">
      <TrackArtwork src={resolvedSrc} alt={alt} size={size} className={className} />
    </div>
  );
}
