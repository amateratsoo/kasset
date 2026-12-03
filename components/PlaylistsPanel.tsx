'use client';

import { useState } from 'react';
import { AnimatePresence, Reorder, motion, useDragControls } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Disc,
  GripVertical,
  Heart,
  ListPlus,
  Palette,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { SPRING_SNAPPY, TRANSITION_FAST } from '@/lib/motion-presets';
import type { PlaylistCover, Track, UserPlaylist } from '@/lib/types';
import { formatListeningTime, formatTime } from '@/lib/url-validation';
import PlaylistCoverArt from './PlaylistCoverArt';
import PlaylistCoverBuilderModal from './PlaylistCoverBuilderModal';
import TrackArtwork from './TrackArtwork';

interface PlaylistsPanelProps {
  playlists: UserPlaylist[];
  activeTrackId?: string;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  onCreatePlaylist: (name: string) => void;
  onRenamePlaylist: (playlistId: string, newName: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onUpdateCover: (playlistId: string, cover: PlaylistCover | undefined) => void;
  onReorderTracks: (playlistId: string, nextTracks: Track[]) => void;
  onRemoveTrack: (playlistId: string, trackIndex: number) => void;
  onPlayPlaylist: (tracks: Track[], startIndex?: number) => void;
  onQueuePlaylist: (tracks: Track[]) => void;
  onAddToQueue: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
  onAddToPlaylist: (track: Track) => void;
}

interface PlaylistTrackItemProps {
  track: Track;
  index: number;
  total: number;
  playlistName: string;
  isActive: boolean;
  isPlaying: boolean;
  isFavorite: boolean;
  onPlay: () => void;
  onAddToQueue: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
  onAddToPlaylist: (track: Track) => void;
  onRemove: () => void;
  onKeyboardMove: (from: number, to: number) => void;
}

function PlaylistTrackItem({
  track,
  index,
  total,
  playlistName,
  isActive,
  isPlaying,
  isFavorite,
  onPlay,
  onAddToQueue,
  onToggleFavorite,
  onAddToPlaylist,
  onRemove,
  onKeyboardMove,
}: PlaylistTrackItemProps) {
  const dragControls = useDragControls();
  const [isDragging, setIsDragging] = useState(false);

  return (
    <Reorder.Item
      value={track}
      dragListener={false}
      dragControls={dragControls}
      onDragStart={() => setIsDragging(true)}
      onDragEnd={() => setIsDragging(false)}
      layout="position"
      transition={SPRING_SNAPPY}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: TRANSITION_FAST }}
      style={{ zIndex: isDragging ? 30 : 'auto' }}
      data-testid="playlist-track-item"
      data-track-id={track.id}
      className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl border select-none transition-colors ${
        isDragging
          ? 'bg-white dark:bg-[#252831] border-[#EA582A]/65 shadow-[0_14px_28px_-10px_rgba(15,20,28,0.28)]'
          : isActive
            ? 'bg-white/90 dark:bg-[#23262D] border-[#EA582A]/50 shadow-sm'
            : 'bg-white/45 dark:bg-[#191B20]/70 border-black/6 dark:border-white/6 hover:bg-white/80 dark:hover:bg-[#202329]'
      }`}
    >
      <span className="w-5 text-center font-mono text-[11px] tabular-nums text-[#767D8A] dark:text-[#7E8594] shrink-0">
        {index + 1}
      </span>

      <button
        type="button"
        onClick={onPlay}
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
        onClick={onPlay}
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
          {track.artist}
        </p>
      </button>

      <span className="font-mono text-xs tabular-nums text-[#676E7C] dark:text-[#8E95A2] shrink-0 hidden sm:inline">
        {formatTime(track.duration)}
      </span>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            dragControls.start(e);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' && index > 0) {
              e.preventDefault();
              onKeyboardMove(index, index - 1);
            } else if (e.key === 'ArrowDown' && index < total - 1) {
              e.preventDefault();
              onKeyboardMove(index, index + 1);
            }
          }}
          aria-label={`Drag to reorder ${track.title} in ${playlistName}`}
          title="Drag to reorder"
          data-testid="playlist-drag-handle"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#68707D] dark:text-[#9AA1AE] hover:text-[#181A1F] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/8 cursor-grab active:cursor-grabbing touch-none transition-colors focus-visible:outline-2 focus-visible:outline-[#EA582A]"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${track.title} from ${playlistName}`}
          className="tactile-key w-7 h-7 rounded-lg flex items-center justify-center text-[#68707D] hover:text-red-600 dark:hover:text-red-400"
        >
          <X className="w-3.5 h-3.5" />
        </button>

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
    </Reorder.Item>
  );
}

export default function PlaylistsPanel({
  playlists,
  activeTrackId,
  isPlaying,
  favoriteIds,
  onCreatePlaylist,
  onRenamePlaylist,
  onDeletePlaylist,
  onUpdateCover,
  onReorderTracks,
  onRemoveTrack,
  onPlayPlaylist,
  onQueuePlaylist,
  onAddToQueue,
  onToggleFavorite,
  onAddToPlaylist,
}: PlaylistsPanelProps) {
  const [newName, setNewName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [coverBuilderPlaylistId, setCoverBuilderPlaylistId] = useState<string | null>(null);

  const selectedPlaylist = playlists.find((pl) => pl.id === selectedId) ?? null;
  const coverBuilderPlaylist =
    playlists.find((pl) => pl.id === coverBuilderPlaylistId) ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setFormError('Enter a playlist name.');
      return;
    }
    onCreatePlaylist(trimmed);
    setNewName('');
    setFormError(null);
  };

  const startRename = (pl: UserPlaylist) => {
    setEditingId(pl.id);
    setEditValue(pl.name);
  };

  const commitRename = (playlistId: string) => {
    const trimmed = editValue.trim();
    if (trimmed) {
      onRenamePlaylist(playlistId, trimmed);
    }
    setEditingId(null);
  };

  if (selectedPlaylist) {
    const listeningTime = formatListeningTime(selectedPlaylist.tracks);

    const handleKeyboardMove = (from: number, to: number) => {
      if (from === to || to < 0 || to >= selectedPlaylist.tracks.length) return;
      const next = [...selectedPlaylist.tracks];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      onReorderTracks(selectedPlaylist.id, next);
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={TRANSITION_FAST}
        className="flex flex-col gap-4"
      >
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#4E5562] dark:text-[#A4ACB8] hover:text-[#181A1F] dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Playlists
        </button>

        <div className="p-4 rounded-2xl bg-white/60 dark:bg-[#191B20]/85 border border-black/8 dark:border-white/8 flex flex-col sm:flex-row sm:items-center gap-4">
          <button
            type="button"
            onClick={() => setCoverBuilderPlaylistId(selectedPlaylist.id)}
            aria-label={`Customize cover for ${selectedPlaylist.name}`}
            data-testid="playlist-detail-cover-btn"
            className="group relative self-start shrink-0 rounded-xl focus-visible:outline-2 focus-visible:outline-[#EA582A]"
          >
            <PlaylistCoverArt
              cover={selectedPlaylist.cover}
              fallbackArtwork={selectedPlaylist.tracks[0]?.artwork}
              alt={`${selectedPlaylist.name} cover`}
              size="lg"
            />
            <span className="absolute inset-0 rounded-xl bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-0.5 text-white text-[10px] font-semibold">
              <Palette className="w-4 h-4" />
              <span>Edit</span>
            </span>
          </button>
          <div className="flex-1 min-w-0">
            {editingId === selectedPlaylist.id ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label="Edit playlist name"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename(selectedPlaylist.id);
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                  className="flex-1 h-9 px-3 rounded-lg surface-recessed text-sm font-semibold text-[#16181D] dark:text-white focus:outline-2 focus:outline-[#EA582A]"
                />
                <button
                  type="button"
                  onClick={() => commitRename(selectedPlaylist.id)}
                  aria-label="Save playlist name"
                  className="tactile-orange h-9 px-3 rounded-lg text-white"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#16181D] dark:text-[#F4F6F9] truncate">
                  {selectedPlaylist.name}
                </h2>
                <button
                  type="button"
                  onClick={() => startRename(selectedPlaylist)}
                  aria-label={`Rename ${selectedPlaylist.name}`}
                  className="tactile-key w-7 h-7 rounded-lg flex items-center justify-center text-[#545B68] dark:text-[#B4BCC8]"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <p className="text-xs text-[#616875] dark:text-[#969DA9] mt-0.5 tabular-nums">
              {selectedPlaylist.tracks.length}{' '}
              {selectedPlaylist.tracks.length === 1 ? 'track' : 'tracks'}
              {listeningTime ? ` · ~${listeningTime}` : ''}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <button
                type="button"
                disabled={selectedPlaylist.tracks.length === 0}
                onClick={() => onPlayPlaylist(selectedPlaylist.tracks, 0)}
                className="tactile-orange px-4 py-2 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Play All
              </button>
              <button
                type="button"
                disabled={selectedPlaylist.tracks.length === 0}
                onClick={() => onQueuePlaylist(selectedPlaylist.tracks)}
                className="tactile-key px-3.5 py-2 rounded-xl text-xs font-semibold text-[#23262D] dark:text-[#E5E8EE] inline-flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Queue All
              </button>
              <button
                type="button"
                onClick={() => setCoverBuilderPlaylistId(selectedPlaylist.id)}
                data-testid="edit-cover-btn"
                className="tactile-key px-3 py-2 rounded-xl text-xs font-semibold text-[#23262D] dark:text-[#E5E8EE] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Palette className="w-3.5 h-3.5 text-[#EA582A]" />
                Edit Cover
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeletePlaylist(selectedPlaylist.id);
                  setSelectedId(null);
                }}
                aria-label={`Delete playlist ${selectedPlaylist.name}`}
                className="tactile-key px-3 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>
        </div>

        {selectedPlaylist.tracks.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-2xl bg-white/40 dark:bg-[#191B20]/60 border border-black/8 dark:border-white/8">
            <p className="text-sm font-semibold text-[#181A1F] dark:text-[#F1F3F6]">
              No tracks yet
            </p>
            <p className="text-xs text-[#616875] dark:text-[#969DA9] mt-1">
              Save tracks here from Search or the player.
            </p>
          </div>
        ) : (
          <Reorder.Group
            axis="y"
            values={selectedPlaylist.tracks}
            onReorder={(nextTracks) => onReorderTracks(selectedPlaylist.id, nextTracks)}
            className="flex flex-col gap-2 list-none m-0 p-0"
            data-testid="playlist-tracks-list"
          >
            <AnimatePresence initial={false}>
              {selectedPlaylist.tracks.map((track, idx) => (
                <PlaylistTrackItem
                  key={track.id}
                  track={track}
                  index={idx}
                  total={selectedPlaylist.tracks.length}
                  playlistName={selectedPlaylist.name}
                  isActive={activeTrackId === track.id}
                  isPlaying={isPlaying}
                  isFavorite={favoriteIds.has(track.id)}
                  onPlay={() => onPlayPlaylist(selectedPlaylist.tracks, idx)}
                  onAddToQueue={onAddToQueue}
                  onToggleFavorite={onToggleFavorite}
                  onAddToPlaylist={onAddToPlaylist}
                  onRemove={() => onRemoveTrack(selectedPlaylist.id, idx)}
                  onKeyboardMove={handleKeyboardMove}
                />
              ))}
            </AnimatePresence>
          </Reorder.Group>
        )}

        <PlaylistCoverBuilderModal
          playlist={coverBuilderPlaylist}
          onClose={() => setCoverBuilderPlaylistId(null)}
          onSave={onUpdateCover}
        />
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Create New Playlist Form */}
      <form onSubmit={handleCreate} className="flex flex-col gap-1.5">
        <label
          htmlFor="new-playlist-name"
          className="text-xs font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]"
        >
          New Playlist
        </label>
        <div className="flex items-center gap-2">
          <input
            id="new-playlist-name"
            type="text"
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Late Night Roadtrip..."
            maxLength={80}
            className="flex-1 h-10 px-3.5 rounded-xl surface-recessed text-sm text-[#16181D] dark:text-[#F4F6F9] placeholder:text-[#6C7380] focus:outline-2 focus:outline-[#EA582A]"
          />
          <button
            type="submit"
            className="tactile-orange h-10 px-4 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create
          </button>
        </div>
        {formError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {formError}
          </p>
        )}
      </form>

      {/* Playlists List */}
      {playlists.length === 0 ? (
        <div className="py-12 px-4 text-center rounded-2xl bg-white/40 dark:bg-[#191B20]/60 border border-black/8 dark:border-white/8">
          <Disc
            className="w-8 h-8 mx-auto text-[#7B8290] dark:text-[#7E8594] mb-2"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-[#181A1F] dark:text-[#F1F3F6]">
            No playlists yet
          </p>
          <p className="text-xs text-[#616875] dark:text-[#969DA9] mt-1">
            Create one above to start collecting tracks.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5" data-testid="playlists-list">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              className="p-3 rounded-xl bg-white/55 dark:bg-[#191B20]/80 border border-black/8 dark:border-white/8 hover:bg-white/85 dark:hover:bg-[#22252C] transition-colors flex items-center gap-3"
            >
              <button
                type="button"
                onClick={() => setSelectedId(pl.id)}
                aria-label={`Open playlist ${pl.name}`}
                className="shrink-0"
              >
                <PlaylistCoverArt
                  cover={pl.cover}
                  fallbackArtwork={pl.tracks[0]?.artwork}
                  alt={`${pl.name} artwork`}
                  size="md"
                />
              </button>

              <div className="flex-1 min-w-0">
                {editingId === pl.id ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      aria-label={`Rename ${pl.name}`}
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(pl.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="flex-1 h-8 px-2.5 rounded-lg surface-recessed text-xs font-semibold text-[#16181D] dark:text-white focus:outline-2 focus:outline-[#EA582A]"
                    />
                    <button
                      type="button"
                      onClick={() => commitRename(pl.id)}
                      aria-label="Confirm rename"
                      className="tactile-orange w-8 h-8 rounded-lg flex items-center justify-center text-white"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedId(pl.id)}
                    className="text-left block w-full"
                  >
                    <p className="text-sm font-semibold text-[#16181D] dark:text-[#F4F6F9] truncate">
                      {pl.name}
                    </p>
                    <p className="text-xs text-[#616875] dark:text-[#969DA9] truncate">
                      {pl.tracks.length} {pl.tracks.length === 1 ? 'track' : 'tracks'}
                    </p>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={pl.tracks.length === 0}
                  onClick={() => onPlayPlaylist(pl.tracks, 0)}
                  aria-label={`Play playlist ${pl.name}`}
                  className="tactile-orange w-8 h-8 rounded-lg flex items-center justify-center text-white disabled:opacity-40"
                >
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => startRename(pl)}
                  aria-label={`Rename playlist ${pl.name}`}
                  className="tactile-key w-8 h-8 rounded-lg flex items-center justify-center text-[#454B57] dark:text-[#C5CBD6]"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePlaylist(pl.id)}
                  aria-label={`Delete playlist ${pl.name}`}
                  className="tactile-key w-8 h-8 rounded-lg flex items-center justify-center text-[#68707D] hover:text-red-600 dark:hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <PlaylistCoverBuilderModal
        playlist={coverBuilderPlaylist}
        onClose={() => setCoverBuilderPlaylistId(null)}
        onSave={onUpdateCover}
      />
    </div>
  );
}
