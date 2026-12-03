'use client';

import { useState } from 'react';
import { Disc3 } from 'lucide-react';
import { sanitizeArtworkUrl } from '@/lib/url-validation';

interface TrackArtworkProps {
  src?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'w-11 h-11 rounded-lg',
  md: 'w-14 h-14 rounded-xl',
  lg: 'w-20 h-20 rounded-xl',
};

export default function TrackArtwork({
  src,
  alt,
  size = 'sm',
  className = '',
}: TrackArtworkProps) {
  const safeSrc = sanitizeArtworkUrl(src);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(safeSrc && failedSrc !== safeSrc);

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-gradient-to-br from-[#2B2E34] via-[#1B1D22] to-[#111216] border border-black/15 dark:border-white/10 shadow-inner flex items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedSrc(safeSrc ?? null)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="flex items-center justify-center w-full h-full text-[#EA582A]/85">
          <Disc3 className="w-5 h-5" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
