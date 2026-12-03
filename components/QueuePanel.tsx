'use client';

import { useState } from 'react';
import { AnimatePresence, Reorder, motion, useDragControls } from 'motion/react';
import { GripVertical, ListMusic, Pause, Play, Trash2, X } from 'lucide-react';
import type { Track } from '@/lib/types';
import { formatListeningTime, formatTime } from '@/lib/url-validation';
import { SPRING_SNAPPY, TRANSITION_FAST } from '@/lib/motion-presets';
import TrackArtwork from './TrackArtwork';

interface QueuePanelProps {
  queue: Track[];
  currentIndex: number;
  currentTime: number;
  isPlaying: boolean;
  onSelectIndex: (index: number) => void;
  onReorderQueue: (nextQueue: Track[]) => void;
  onRemoveItem: (index: number) => void;
  onClearUpcoming: () => void;
}

interface QueueRowItemProps {
  track: Track;
  index: number;
  total: number;
  isCurrent: boolean;
  isPast: boolean;
  isPlaying: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onKeyboardMove: (from: number, to: number) => void;
}

function QueueRowItem({
  track,
  index,
  total,
  isCurrent,
  isPast,
  isPlaying,
  onSelect,
  onRemove,
  onKeyboardMove,
}: QueueRowItemProps) {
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
      data-testid="queue-item"
      data-track-id={track.id}
      className={`relative flex items-center gap-2.5 px-3 py-2 rounded-xl border select-none transition-colors ${
        isDragging
          ? 'bg-white dark:bg-[#252831] border-[#EA582A]/65 shadow-[0_14px_28px_-10px_rgba(15,20,28,0.28)]'
          : isCurrent
            ? 'bg-[#EA582A]/10 border-[#EA582A]/40'
            : isPast
              ? 'bg-white/30 dark:bg-[#16181D]/55 border-black/5 dark:border-white/5 opacity-70'
              : 'bg-white/60 dark:bg-[#1A1D23]/80 border-black/8 dark:border-white/8'
      }`}
    >
      <span className="w-5 text-center font-mono text-[11px] tabular-nums text-[#6E7583] shrink-0">
        {index + 1}
      </span>

      <button
        type="button"
        onClick={onSelect}
        aria-label={`Play queue item ${track.title}`}
        className="tactile-key w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-[#1E2128] dark:text-[#E5E8EE]"
      >
        {isCurrent && isPlaying ? (
          <Pause className="w-3.5 h-3.5 fill-current text-[#EA582A]" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
        )}
      </button>

      <button
        type="button"
        onClick={onSelect}
        className="flex-1 min-w-0 text-left"
      >
        <p
          className={`text-xs sm:text-sm font-semibold truncate ${
            isCurrent
              ? 'text-[#EA582A]'
              : 'text-[#181A1F] dark:text-[#F1F3F6]'
          }`}
        >
          {track.title}
        </p>
        <p className="text-[11px] text-[#606775] dark:text-[#959CA8] truncate">
          {track.artist}
        </p>
      </button>

      <span className="font-mono text-[11px] tabular-nums text-[#767D8A] dark:text-[#8E96A4] hidden sm:inline shrink-0">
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
          aria-label={`Drag to reorder ${track.title}`}
          title="Drag to reorder"
          data-testid="queue-drag-handle"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#68707D] dark:text-[#9AA1AE] hover:text-[#181A1F] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/8 cursor-grab active:cursor-grabbing touch-none transition-colors focus-visible:outline-2 focus-visible:outline-[#EA582A]"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${track.title} from queue`}
          className="tactile-key w-7 h-7 rounded-lg flex items-center justify-center text-[#68707D] hover:text-red-600 dark:hover:text-red-400"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </Reorder.Item>
  );
}

export default function QueuePanel({
  queue,
  currentIndex,
  currentTime,
  isPlaying,
  onSelectIndex,
  onReorderQueue,
  onRemoveItem,
  onClearUpcoming,
}: QueuePanelProps) {
  const currentTrack =
    currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;
  const upcomingCount =
    currentIndex >= 0 ? Math.max(0, queue.length - currentIndex - 1) : queue.length;

  const remainingTracks = currentIndex >= 0 ? queue.slice(currentIndex) : queue;
  const estimatedTime = formatListeningTime(
    remainingTracks,
    currentIndex >= 0 ? currentTime : 0
  );

  const handleKeyboardMove = (from: number, to: number) => {
    if (from === to || to < 0 || to >= queue.length) return;
    const next = [...queue];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onReorderQueue(next);
  };

  if (queue.length === 0) {
    return (
      <div className="py-12 px-4 text-center rounded-2xl bg-white/40 dark:bg-[#191B20]/60 border border-black/8 dark:border-white/8">
        <ListMusic
          className="w-8 h-8 mx-auto text-[#7B8290] dark:text-[#7E8594] mb-2"
          aria-hidden="true"
        />
        <p className="text-sm font-semibold text-[#181A1F] dark:text-[#F1F3F6]">
          Queue is empty
        </p>
        <p className="text-xs text-[#616875] dark:text-[#969DA9] mt-1">
          Add tracks from Search or Playlists.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header Summary */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#16181D] dark:text-[#F4F6F9]">
            Queue
          </h2>
          <p
            data-testid="queue-listening-time"
            className="text-xs text-[#616875] dark:text-[#969DA9] tabular-nums"
          >
            {upcomingCount > 0
              ? `${upcomingCount} up next`
              : `${queue.length} ${queue.length === 1 ? 'track' : 'tracks'}`}
            {estimatedTime ? ` · ~${estimatedTime} left` : ''}
          </p>
        </div>
        {upcomingCount > 0 && (
          <button
            type="button"
            onClick={onClearUpcoming}
            className="tactile-key px-3 py-1.5 rounded-lg text-xs font-medium text-[#3A404B] dark:text-[#D5DAE4] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Up Next
          </button>
        )}
      </div>

      {/* Now Playing Highlight */}
      {currentTrack && (
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#EA582A] mb-2">
            Now Playing
          </p>
          <motion.div
            key={currentTrack.queueItemId || currentTrack.id}
            initial={{ opacity: 0.7, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={TRANSITION_FAST}
            className="flex items-center gap-3 p-3 rounded-xl bg-white/90 dark:bg-[#23262E] border border-[#EA582A]/50 shadow-sm"
          >
            <TrackArtwork
              src={currentTrack.artwork}
              alt={`${currentTrack.title} cover`}
              size="sm"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#EA582A] truncate">
                {currentTrack.title}
              </p>
              <p className="text-xs text-[#5E6572] dark:text-[#9AA1AE] truncate">
                {currentTrack.artist}
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#616875] dark:text-[#98A0AD]">
              {formatTime(currentTrack.duration)}
            </span>
          </motion.div>
        </div>
      )}

      {/* Drag-and-Drop Queue List */}
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A616E] dark:text-[#9098A6] mb-2">
          Tracks ({queue.length})
        </p>
        <Reorder.Group
          axis="y"
          values={queue}
          onReorder={onReorderQueue}
          className="flex flex-col gap-1.5 list-none m-0 p-0"
          data-testid="queue-list"
        >
          <AnimatePresence initial={false}>
            {queue.map((track, idx) => (
              <QueueRowItem
                key={track.queueItemId || `${track.id}-${idx}`}
                track={track}
                index={idx}
                total={queue.length}
                isCurrent={idx === currentIndex}
                isPast={idx < currentIndex}
                isPlaying={isPlaying}
                onSelect={() => onSelectIndex(idx)}
                onRemove={() => onRemoveItem(idx)}
                onKeyboardMove={handleKeyboardMove}
              />
            ))}
          </AnimatePresence>
        </Reorder.Group>
      </div>
    </div>
  );
}
