'use client';

import { Heart, Play, Plus } from 'lucide-react';
import type { Track } from '@/lib/types';
import { formatListeningTime } from '@/lib/url-validation';
import TrackRow from './TrackRow';

interface FavoritesPanelProps {
  favorites: Track[];
  activeTrackId?: string;
  isPlaying: boolean;
  onPlayFavorites: (tracks: Track[], startIndex?: number) => void;
  onQueueFavorites: (tracks: Track[]) => void;
  onAddToQueue: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
  onAddToPlaylist: (track: Track) => void;
}

export default function FavoritesPanel({
  favorites,
  activeTrackId,
  isPlaying,
  onPlayFavorites,
  onQueueFavorites,
  onAddToQueue,
  onToggleFavorite,
  onAddToPlaylist,
}: FavoritesPanelProps) {
  if (favorites.length === 0) {
    return (
      <div className="py-12 px-4 text-center rounded-2xl bg-white/40 dark:bg-[#191B20]/60 border border-black/8 dark:border-white/8">
        <Heart
          className="w-8 h-8 mx-auto text-[#7B8290] dark:text-[#7E8594] mb-2"
          aria-hidden="true"
        />
        <p className="text-sm font-semibold text-[#181A1F] dark:text-[#F1F3F6]">
          No favorites yet
        </p>
        <p className="text-xs text-[#616875] dark:text-[#969DA9] mt-1">
          Tap the heart on any track to save it.
        </p>
      </div>
    );
  }

  const listeningTime = formatListeningTime(favorites);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#16181D] dark:text-[#F4F6F9]">
            Favorites
          </h2>
          <p className="text-xs text-[#616875] dark:text-[#969DA9] tabular-nums">
            {favorites.length} {favorites.length === 1 ? 'track' : 'tracks'}
            {listeningTime ? ` · ~${listeningTime}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onPlayFavorites(favorites, 0)}
            className="tactile-orange px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Play All
          </button>
          <button
            type="button"
            onClick={() => onQueueFavorites(favorites)}
            className="tactile-key px-3 py-1.5 rounded-xl text-xs font-semibold text-[#23262D] dark:text-[#E5E8EE] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Queue
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2" data-testid="favorites-list">
        {favorites.map((track, idx) => (
          <TrackRow
            key={track.id}
            track={track}
            indexLabel={idx + 1}
            isActive={activeTrackId === track.id}
            isPlaying={isPlaying}
            isFavorite={true}
            onPlay={() => onPlayFavorites(favorites, idx)}
            onAddToQueue={onAddToQueue}
            onToggleFavorite={onToggleFavorite}
            onAddToPlaylist={onAddToPlaylist}
          />
        ))}
      </div>
    </div>
  );
}
