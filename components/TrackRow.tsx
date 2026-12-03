'use client';

import { Heart, ListPlus, Pause, Play, Plus } from 'lucide-react';
import type { Track } from '@/lib/types';
import { formatTime } from '@/lib/url-validation';
import TrackArtwork from './TrackArtwork';

interface TrackRowProps {
  track: Track;
  indexLabel?: string | number;
  isActive?: boolean;
  isPlaying?: boolean;
  isFavorite: boolean;
  onPlay: (track: Track) => void;
  onAddToQueue: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
  onAddToPlaylist: (track: Track) => void;
  extraControls?: React.ReactNode;
}

export default function TrackRow({
  track,
  indexLabel,
  isActive = false,
  isPlaying = false,
  isFavorite,
  onPlay,
  onAddToQueue,
  onToggleFavorite,
  onAddToPlaylist,
  extraControls,
}: TrackRowProps) {
  return (
    <div
      className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-colors ${
        isActive
          ? 'bg-white/90 dark:bg-[#23262D] border-[#EA582A]/50 shadow-sm'
          : 'bg-white/45 dark:bg-[#191B20]/70 border-black/6 dark:border-white/6 hover:bg-white/80 dark:hover:bg-[#202329]'
      }`}
    >
      {indexLabel !== undefined && (
        <span className="w-5 text-center font-mono text-[11px] tabular-nums text-[#767D8A] dark:text-[#7E8594] shrink-0">
          {indexLabel}
        </span>
      )}

      <button
        type="button"
        onClick={() => onPlay(track)}
        aria-label={isActive && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        className="relative shrink-0 focus-visible:outline-2 focus-visible:outline-[#EA582A] rounded-lg"
      >
        <TrackArtwork src={track.artwork} alt={`${track.title} artwork`} size="sm" />
        <span
          className={`absolute inset-0 rounded-lg flex items-center justify-center transition-opacity ${
            isActive
              ? 'bg-black/45 opacity-100 text-[#EA582A]'
              : 'bg-black/50 opacity-0 group-hover:opacity-100 text-white'
          }`}
        >
          {isActive && isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onPlay(track)}
        className="flex-1 min-w-0 text-left focus-visible:outline-2 focus-visible:outline-[#EA582A] rounded"
      >
        <p
          className={`text-sm font-semibold truncate ${
            isActive
              ? 'text-[#EA582A]'
              : 'text-[#181A1F] dark:text-[#F1F3F6]'
          }`}
        >
          {track.title}
        </p>
        <p className="text-xs text-[#5E6572] dark:text-[#969DA9] truncate">
          <span>{track.artist}</span>
        </p>
      </button>

      <span className="font-mono text-xs tabular-nums text-[#676E7C] dark:text-[#8E95A2] shrink-0 hidden sm:inline">
        {formatTime(track.duration)}
      </span>

      <div className="flex items-center gap-1 shrink-0">
        {extraControls}

        <button
          type="button"
          onClick={() => onAddToQueue(track)}
          aria-label={`Add ${track.title} to queue`}
          title="Add to queue"
          className="tactile-key w-8 h-8 rounded-lg flex items-center justify-center text-[#3A404B] dark:text-[#C8CED9] focus-visible:outline-2 focus-visible:outline-[#EA582A]"
        >
          <Plus className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onToggleFavorite(track)}
          aria-pressed={isFavorite}
          aria-label={
            isFavorite
              ? `Remove ${track.title} from favorites`
              : `Favorite ${track.title}`
          }
          title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
          className={`tactile-key w-8 h-8 rounded-lg flex items-center justify-center focus-visible:outline-2 focus-visible:outline-[#EA582A] ${
            isFavorite
              ? 'text-[#EA582A]'
              : 'text-[#3A404B] dark:text-[#C8CED9]'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => onAddToPlaylist(track)}
          aria-label={`Add ${track.title} to a playlist`}
          title="Add to playlist"
          className="tactile-key w-8 h-8 rounded-lg flex items-center justify-center text-[#3A404B] dark:text-[#C8CED9] focus-visible:outline-2 focus-visible:outline-[#EA582A]"
        >
          <ListPlus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
