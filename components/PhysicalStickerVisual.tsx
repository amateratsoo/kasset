'use client';

import {
  getStickerRealismMetrics,
  type PhysicalStickerDef,
} from '@/lib/physical-stickers';

interface PhysicalStickerVisualProps {
  def: PhysicalStickerDef;
  uid?: string;
  /** Size styling applied to image or badge (supports px or cqw responsive units) */
  sizeMode: 'cassette' | 'cover' | 'picker';
  className?: string;
}

/**
 * Renders a real physical die-cut vinyl/paper sticker or glossy hard-enamel pin
 * with realistic pasted-on contour shadows, subtle surface imperfection, and natural edges.
 */
export default function PhysicalStickerVisual({
  def,
  uid = def.id,
  sizeMode,
  className = '',
}: PhysicalStickerVisualProps) {
  const realism = getStickerRealismMetrics(uid, def.finish);

  if (def.kind === 'badge') {
    const isCover = sizeMode === 'cover';
    const isPicker = sizeMode === 'picker';

    return (
      <span
        style={{
          backgroundColor: def.bg ?? '#16181D',
          color: def.fg ?? '#FAF7F0',
          filter: realism.shadowFilter,
          transform: `skewX(${realism.microSkewDeg}deg)`,
          ...(isCover
            ? {
                fontSize: '5.3cqw',
                padding: '1.9cqw 3.8cqw',
                borderWidth: '1cqw',
              }
            : {}),
        }}
        className={`relative inline-flex items-center justify-center rounded-full border-[#FAF7F0] font-mono font-black tracking-wider leading-none whitespace-nowrap overflow-hidden ${
          isCover
            ? ''
            : isPicker
              ? 'px-2 py-1 text-[9.5px] border-[1.5px]'
              : 'px-2 py-[3px] text-[8.5px] border-[1.8px]'
        } ${className}`}
      >
        {/* Subtle printed paper grain + satin highlight */}
        <span
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-br from-white/24 via-transparent to-black/14"
        />
        <span className="relative z-10">{def.badgeText ?? def.label}</span>
      </span>
    );
  }

  const sizeClass =
    sizeMode === 'cover'
      ? 'w-[25cqw] h-[25cqw]'
      : sizeMode === 'picker'
        ? 'w-10 h-10'
        : 'w-[44px] h-[44px] sm:w-[50px] sm:h-[50px]';

  return (
    <span
      style={{
        filter: realism.shadowFilter,
        transform: `skewX(${realism.microSkewDeg}deg)`,
      }}
      className={`relative inline-flex items-center justify-center ${sizeClass} ${
        def.finish === 'enamel' ? 'sticker-enamel-feel' : 'sticker-vinyl-feel'
      } ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={def.src}
        alt=""
        aria-hidden="true"
        draggable={false}
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain pointer-events-none select-none"
      />
    </span>
  );
}
