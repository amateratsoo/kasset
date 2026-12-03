'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Plus, X } from 'lucide-react';
import { TRANSITION_BASE, TRANSITION_FAST } from '@/lib/motion-presets';
import type { Track, UserPlaylist } from '@/lib/types';
import PlaylistCoverArt from './PlaylistCoverArt';

interface AddToPlaylistModalProps {
  track: Track | null;
  playlists: UserPlaylist[];
  onClose: () => void;
  onSelectPlaylist: (playlistId: string, track: Track) => void;
  onCreateAndAdd: (playlistName: string, track: Track) => void;
}

export default function AddToPlaylistModal({
  track,
  playlists,
  onClose,
  onSelectPlaylist,
  onCreateAndAdd,
}: AddToPlaylistModalProps) {
  const [newName, setNewName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!track) return;
    const trimmed = newName.trim();
    if (!trimmed) {
      setError('Enter a playlist name.');
      return;
    }
    onCreateAndAdd(trimmed, track);
    setNewName('');
    setError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {track && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Add track to playlist"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={TRANSITION_FAST}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={TRANSITION_BASE}
            className="surface-chassis w-full max-w-md rounded-2xl border border-white/60 dark:border-white/12 p-5 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#16181D] dark:text-[#F4F6F9]">
                  Save to Playlist
                </h2>
                <p className="text-xs text-[#5E6572] dark:text-[#989FAB] truncate mt-0.5">
                  {track.title} — {track.artist}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close playlist picker"
                className="tactile-key w-8 h-8 rounded-full flex items-center justify-center text-[#3A404B] dark:text-[#D1D6E0]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto deck-scroll">
              {playlists.length === 0 ? (
                <p className="text-xs text-[#616875] dark:text-[#969DA9] py-2">
                  No playlists yet.
                </p>
              ) : (
                playlists.map((pl) => {
                  const alreadyAdded = pl.tracks.some((t) => t.id === track.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        onSelectPlaylist(pl.id, track);
                        onClose();
                      }}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/60 dark:bg-[#191B20]/90 border border-black/8 dark:border-white/8 hover:bg-white/95 dark:hover:bg-[#242730] text-left transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PlaylistCoverArt
                          cover={pl.cover}
                          fallbackArtwork={pl.tracks[0]?.artwork}
                          alt={`${pl.name} cover`}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#16181D] dark:text-[#F4F6F9] truncate">
                            {pl.name}
                          </p>
                          <p className="text-xs text-[#616875] dark:text-[#969DA9]">
                            {pl.tracks.length} {pl.tracks.length === 1 ? 'track' : 'tracks'}
                          </p>
                        </div>
                      </div>
                      {alreadyAdded ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA582A]">
                          <Check className="w-3.5 h-3.5" />
                          Added
                        </span>
                      ) : (
                        <Plus className="w-4 h-4 text-[#5A616E] dark:text-[#A4ACB8]" />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <form onSubmit={handleCreate} className="pt-3 border-t border-black/10 dark:border-white/10 flex flex-col gap-1.5">
              <label
                htmlFor="modal-new-playlist"
                className="text-xs font-semibold text-[#4E5562] dark:text-[#A4ACB8]"
              >
                New playlist
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="modal-new-playlist"
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Playlist name..."
                  className="flex-1 h-10 px-3 rounded-xl surface-recessed text-sm text-[#16181D] dark:text-white focus:outline-2 focus:outline-[#EA582A]"
                />
                <button
                  type="submit"
                  className="tactile-orange h-10 px-3.5 rounded-xl text-xs font-semibold text-white whitespace-nowrap"
                >
                  Create & Add
                </button>
              </div>
              {error && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {error}
                </p>
              )}
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
