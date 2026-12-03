'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ImagePlus, RotateCcw, X } from 'lucide-react';
import {
  PLAYLIST_COVER_GRADIENTS,
  PLAYLIST_COVER_STAMPS,
  compressCoverImageFile,
} from '@/lib/playlist-covers';
import { TRANSITION_BASE, TRANSITION_FAST } from '@/lib/motion-presets';
import type { PlaylistCover, UserPlaylist } from '@/lib/types';
import PlaylistCoverArtwork from './PlaylistCoverArtwork';

interface PlaylistCoverModalProps {
  playlist: UserPlaylist | null;
  onClose: () => void;
  onSaveCover: (playlistId: string, cover: PlaylistCover | undefined) => void;
}

export default function PlaylistCoverModal({
  playlist,
  onClose,
  onSaveCover,
}: PlaylistCoverModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const uniqueTrackArtworks = playlist
    ? Array.from(
        new Set(
          playlist.tracks
            .map((t) => t.artwork)
            .filter((url): url is string => Boolean(url))
        )
      ).slice(0, 8)
    : [];

  const activeCover = playlist?.cover;
  const activeGradientId =
    activeCover?.type === 'gradient'
      ? activeCover.gradientId ?? PLAYLIST_COVER_GRADIENTS[0].id
      : undefined;
  const activeEmoji = activeCover?.type === 'gradient' ? activeCover.emoji ?? '' : '';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !playlist) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Select an image file (PNG, JPG, or WebP).');
      return;
    }

    setUploadError(null);
    setIsProcessing(true);
    try {
      const dataUrl = await compressCoverImageFile(file);
      onSaveCover(playlist.id, {
        type: 'custom-image',
        imageUrl: dataUrl,
      });
    } catch {
      setUploadError('Could not load that image. Try another file.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <AnimatePresence>
      {playlist && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Customize cover for ${playlist.name}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={TRANSITION_FAST}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={TRANSITION_BASE}
            className="surface-chassis w-full max-w-md rounded-2xl border border-white/60 dark:border-white/12 p-5 flex flex-col gap-4 max-h-[90vh] overflow-y-auto deck-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#16181D] dark:text-[#F4F6F9]">
                  Playlist Cover
                </h2>
                <p className="text-xs text-[#5E6572] dark:text-[#989FAB] truncate mt-0.5">
                  {playlist.name}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cover editor"
                className="tactile-key w-8 h-8 rounded-full flex items-center justify-center text-[#3A404B] dark:text-[#D1D6E0]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Cover Preview + Upload */}
            <div className="p-3.5 rounded-2xl surface-recessed flex items-center gap-4">
              <PlaylistCoverArtwork
                cover={activeCover}
                fallbackArtwork={playlist.tracks[0]?.artwork}
                alt={`${playlist.name} cover preview`}
                size="xl"
              />
              <div className="flex-1 min-w-0 flex flex-col gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleFileChange(e)}
                  className="sr-only"
                  data-testid="playlist-cover-file-input"
                />
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => fileInputRef.current?.click()}
                  className="tactile-orange px-3.5 py-2 rounded-xl text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  {isProcessing ? 'Processing...' : 'Upload Photo'}
                </button>
                <p className="text-[11px] text-[#5E6572] dark:text-[#98A0AD]">
                  Or pick a gradient style or track art below.
                </p>
                {uploadError && (
                  <p role="alert" className="text-[11px] text-red-600 dark:text-red-400">
                    {uploadError}
                  </p>
                )}
              </div>
            </div>

            {/* Gradient Cover Presets */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
                Cover Art Palette
              </span>
              <div className="grid grid-cols-4 gap-2">
                {PLAYLIST_COVER_GRADIENTS.map((preset) => {
                  const isActive = activeGradientId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onSaveCover(playlist.id, {
                          type: 'gradient',
                          gradientId: preset.id,
                          emoji: activeEmoji,
                        })
                      }
                      aria-label={`Cover palette ${preset.name}`}
                      aria-pressed={isActive}
                      className={`group flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-colors ${
                        isActive
                          ? 'border-[#EA582A] bg-[#EA582A]/12'
                          : 'border-black/10 dark:border-white/10 bg-white/45 dark:bg-[#191B20]/75 hover:border-black/20 dark:hover:border-white/20'
                      }`}
                    >
                      <span
                        style={{ background: preset.background }}
                        className="w-full aspect-square rounded-lg border border-black/15 relative flex items-center justify-center shadow-xs"
                      >
                        {isActive && (
                          <span className="w-5 h-5 rounded-full bg-black/55 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] font-semibold text-[#3A404B] dark:text-[#C5CBD6] truncate w-full text-center">
                        {preset.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cover Stamp Overlay */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
                Center Stamp
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PLAYLIST_COVER_STAMPS.map((stamp) => {
                  const isActive =
                    activeCover?.type === 'gradient' && activeEmoji === stamp.emoji;
                  return (
                    <button
                      key={stamp.id}
                      type="button"
                      onClick={() =>
                        onSaveCover(playlist.id, {
                          type: 'gradient',
                          gradientId:
                            activeGradientId ?? PLAYLIST_COVER_GRADIENTS[0].id,
                          emoji: stamp.emoji,
                        })
                      }
                      aria-pressed={isActive}
                      aria-label={`Cover stamp ${stamp.label}`}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                        isActive
                          ? 'bg-[#181A1F] text-white dark:bg-[#EA582A]'
                          : 'tactile-key text-[#3A404B] dark:text-[#D1D6E0]'
                      }`}
                    >
                      {stamp.emoji ? <span>{stamp.emoji}</span> : null}
                      <span>{stamp.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Track Artwork Picker */}
            {uniqueTrackArtworks.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
                  From Playlist Tracks
                </span>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {uniqueTrackArtworks.map((url, idx) => {
                    const isActive =
                      activeCover?.type === 'track-artwork' &&
                      activeCover.imageUrl === url;
                    return (
                      <button
                        key={url}
                        type="button"
                        onClick={() =>
                          onSaveCover(playlist.id, {
                            type: 'track-artwork',
                            imageUrl: url,
                          })
                        }
                        aria-label={`Use track artwork ${idx + 1}`}
                        aria-pressed={isActive}
                        className={`relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border-2 transition-transform ${
                          isActive
                            ? 'border-[#EA582A] scale-105'
                            : 'border-black/15 dark:border-white/15 hover:scale-105'
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="pt-2.5 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSaveCover(playlist.id, undefined)}
                className="tactile-key px-3 py-2 rounded-xl text-xs font-semibold text-[#454B57] dark:text-[#C8CED9] inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={onClose}
                className="tactile-orange px-4 py-2 rounded-xl text-xs font-semibold text-white"
              >
                Done
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
