import type { PlayerState, RepeatMode, Track, UserPlaylist } from './types';

let uidCounter = 0;

export function createQueueItemId(prefix = 'q'): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

export function stampQueueTrack(track: Track): Track {
  return {
    ...track,
    queueItemId: track.queueItemId || createQueueItemId(),
  };
}

export function createInitialPlayerState(initialQueue: Track[] = []): PlayerState {
  const stamped = initialQueue.map((t, i) => ({
    ...t,
    queueItemId: t.queueItemId || `seed-${i}`,
  }));
  return {
    queue: stamped,
    currentIndex: stamped.length > 0 ? 0 : -1,
    isPlaying: false,
    repeatMode: 'off',
    isShuffled: false,
    volume: 78,
    isMuted: false,
    playbackNonce: 0,
  };
}

export function getCurrentTrack(state: PlayerState): Track | null {
  if (state.currentIndex < 0 || state.currentIndex >= state.queue.length) {
    return null;
  }
  return state.queue[state.currentIndex];
}

/**
 * Starts playing a single track immediately. If the track is already in the queue,
 * jumps to it; otherwise inserts it right after the current item (or at index 0) and plays it.
 */
export function playTrackNow(state: PlayerState, track: Track): PlayerState {
  const existingIdx = state.queue.findIndex(
    (item) =>
      item.id === track.id ||
      (track.youtubeId && item.youtubeId && item.youtubeId === track.youtubeId)
  );

  if (existingIdx !== -1) {
    // Merge resolved youtubeId if incoming track has one
    const updatedQueue = state.queue.map((item, idx) =>
      idx === existingIdx ? { ...item, ...track, queueItemId: item.queueItemId } : item
    );
    return {
      ...state,
      queue: updatedQueue,
      currentIndex: existingIdx,
      isPlaying: true,
      playbackNonce: state.playbackNonce + 1,
    };
  }

  const stamped = stampQueueTrack(track);
  const insertAt = state.currentIndex >= 0 ? state.currentIndex + 1 : 0;
  const nextQueue = [
    ...state.queue.slice(0, insertAt),
    stamped,
    ...state.queue.slice(insertAt),
  ];

  return {
    ...state,
    queue: nextQueue,
    currentIndex: insertAt,
    isPlaying: true,
    playbackNonce: state.playbackNonce + 1,
  };
}

/**
 * Replaces the active queue with a list of tracks (e.g. Play Album / Play Playlist)
 * and begins playback immediately from startIndex.
 */
export function replaceQueueAndPlay(
  state: PlayerState,
  tracks: Track[],
  startIndex = 0
): PlayerState {
  if (tracks.length === 0) return state;
  const clampedStart = Math.max(0, Math.min(startIndex, tracks.length - 1));
  const nextQueue = tracks.map((t) => ({
    ...t,
    queueItemId: createQueueItemId('pl'),
  }));
  return {
    ...state,
    queue: nextQueue,
    currentIndex: clampedStart,
    isPlaying: true,
    playbackNonce: state.playbackNonce + 1,
  };
}

/** Appends one or more tracks to the end of the queue without interrupting playback. */
export function appendToQueue(state: PlayerState, tracks: Track[]): PlayerState {
  if (tracks.length === 0) return state;
  const additions = tracks.map((t) => ({
    ...t,
    queueItemId: createQueueItemId('add'),
  }));
  const nextQueue = [...state.queue, ...additions];
  const nextIndex = state.currentIndex === -1 ? 0 : state.currentIndex;
  return {
    ...state,
    queue: nextQueue,
    currentIndex: nextIndex,
  };
}

/** Inserts a track immediately after the currently playing item so it plays next. */
export function insertPlayNext(state: PlayerState, track: Track): PlayerState {
  const stamped = { ...track, queueItemId: createQueueItemId('next') };
  if (state.queue.length === 0 || state.currentIndex < 0) {
    return {
      ...state,
      queue: [stamped],
      currentIndex: 0,
    };
  }
  const insertAt = state.currentIndex + 1;
  const nextQueue = [
    ...state.queue.slice(0, insertAt),
    stamped,
    ...state.queue.slice(insertAt),
  ];
  return {
    ...state,
    queue: nextQueue,
  };
}

/**
 * Removes an item from the queue while keeping currentIndex aligned with the active track.
 * If the currently playing track is removed, seamlessly advances to the item now at that index.
 */
export function removeFromQueue(state: PlayerState, indexToRemove: number): PlayerState {
  if (indexToRemove < 0 || indexToRemove >= state.queue.length) {
    return state;
  }

  const nextQueue = state.queue.filter((_, idx) => idx !== indexToRemove);

  if (nextQueue.length === 0) {
    return {
      ...state,
      queue: [],
      currentIndex: -1,
      isPlaying: false,
      playbackNonce: state.playbackNonce + 1,
    };
  }

  if (indexToRemove < state.currentIndex) {
    return {
      ...state,
      queue: nextQueue,
      currentIndex: state.currentIndex - 1,
    };
  }

  if (indexToRemove === state.currentIndex) {
    const nextIdx = Math.min(indexToRemove, nextQueue.length - 1);
    return {
      ...state,
      queue: nextQueue,
      currentIndex: nextIdx,
      isPlaying: state.isPlaying,
      playbackNonce: state.playbackNonce + 1,
    };
  }

  return {
    ...state,
    queue: nextQueue,
  };
}

/**
 * Reorders an item in the queue from `fromIndex` to `toIndex`.
 * Preserves `currentIndex` pointing to the exact currently playing track so playback
 * and upcoming autoplay never break when the user edits the queue mid-song.
 */
export function reorderQueue(
  state: PlayerState,
  fromIndex: number,
  toIndex: number
): PlayerState {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= state.queue.length ||
    toIndex >= state.queue.length
  ) {
    return state;
  }

  const nextQueue = [...state.queue];
  const [moved] = nextQueue.splice(fromIndex, 1);
  nextQueue.splice(toIndex, 0, moved);

  let nextCurrentIndex = state.currentIndex;
  if (state.currentIndex === fromIndex) {
    nextCurrentIndex = toIndex;
  } else if (fromIndex < state.currentIndex && toIndex >= state.currentIndex) {
    nextCurrentIndex = state.currentIndex - 1;
  } else if (fromIndex > state.currentIndex && toIndex <= state.currentIndex) {
    nextCurrentIndex = state.currentIndex + 1;
  }

  return {
    ...state,
    queue: nextQueue,
    currentIndex: nextCurrentIndex,
  };
}

/**
 * Replaces the queue ordering (used by drag-and-drop reordering) while keeping
 * `currentIndex` locked onto the currently active track so playback and autoplay
 * continue uninterrupted.
 */
export function setQueueOrder(state: PlayerState, nextQueue: Track[]): PlayerState {
  if (nextQueue.length !== state.queue.length) return state;
  const activeTrack = getCurrentTrack(state);
  if (!activeTrack) {
    return {
      ...state,
      queue: nextQueue,
    };
  }

  const nextCurrentIndex = nextQueue.findIndex((item) =>
    activeTrack.queueItemId
      ? item.queueItemId === activeTrack.queueItemId
      : item.id === activeTrack.id
  );

  return {
    ...state,
    queue: nextQueue,
    currentIndex: nextCurrentIndex !== -1 ? nextCurrentIndex : state.currentIndex,
  };
}

/** Clears upcoming items after the currently playing track while keeping the active song playing. */
export function clearUpcomingQueue(state: PlayerState): PlayerState {
  if (state.currentIndex < 0 || state.queue.length <= state.currentIndex + 1) {
    return state;
  }
  return {
    ...state,
    queue: state.queue.slice(0, state.currentIndex + 1),
  };
}

/** Updates a track's resolved YouTube ID / duration in-place inside the queue without interrupting playback. */
export function patchQueueTrack(
  state: PlayerState,
  trackId: string,
  patch: Partial<Track>
): PlayerState {
  let changed = false;
  const nextQueue = state.queue.map((item) => {
    if (item.id === trackId) {
      changed = true;
      return { ...item, ...patch, queueItemId: item.queueItemId };
    }
    return item;
  });
  return changed ? { ...state, queue: nextQueue } : state;
}

/**
 * Core Autoplay Engine:
 * Called immediately when the YouTube player fires ENDED (or when user clicks Next).
 * - In 'auto' mode: respects repeatMode ('one' replays current, 'all' wraps to 0, 'off' stops after last track).
 * - In 'manual' mode: always advances (wraps if repeatMode === 'all', stays on last if at end and repeatMode === 'off').
 * - When isShuffled is true and multiple tracks exist, picks a non-repeating index using `randomFn`.
 */
export function advanceQueue(
  state: PlayerState,
  trigger: 'auto' | 'manual',
  randomFn: () => number = Math.random
): PlayerState {
  const len = state.queue.length;
  if (len === 0) {
    return { ...state, currentIndex: -1, isPlaying: false };
  }

  if (trigger === 'auto' && state.repeatMode === 'one') {
    return {
      ...state,
      isPlaying: true,
      playbackNonce: state.playbackNonce + 1,
    };
  }

  if (state.isShuffled && len > 1) {
    const candidates: number[] = [];
    for (let i = 0; i < len; i += 1) {
      if (i !== state.currentIndex) candidates.push(i);
    }
    const pick = candidates[Math.floor(randomFn() * candidates.length) % candidates.length];
    return {
      ...state,
      currentIndex: pick,
      isPlaying: true,
      playbackNonce: state.playbackNonce + 1,
    };
  }

  const nextIdx = state.currentIndex + 1;

  if (nextIdx < len) {
    return {
      ...state,
      currentIndex: nextIdx,
      isPlaying: true,
      playbackNonce: state.playbackNonce + 1,
    };
  }

  // Reached the end of the queue
  if (state.repeatMode === 'all') {
    return {
      ...state,
      currentIndex: 0,
      isPlaying: true,
      playbackNonce: state.playbackNonce + 1,
    };
  }

  if (trigger === 'auto') {
    // Queue completed cleanly
    return {
      ...state,
      isPlaying: false,
    };
  }

  // Manual next at end of queue wraps to start if user keeps pressing next
  return {
    ...state,
    currentIndex: 0,
    isPlaying: true,
    playbackNonce: state.playbackNonce + 1,
  };
}

/** Moves to the previous track in the queue (or restarts current track if currentTime > 3s). */
export function goToPreviousTrack(
  state: PlayerState,
  currentTimeSeconds: number
): { nextState: PlayerState; shouldRestartCurrent: boolean } {
  if (state.queue.length === 0) {
    return { nextState: state, shouldRestartCurrent: false };
  }

  if (currentTimeSeconds > 3) {
    return {
      nextState: {
        ...state,
        isPlaying: true,
        playbackNonce: state.playbackNonce + 1,
      },
      shouldRestartCurrent: true,
    };
  }

  const prevIdx =
    state.currentIndex > 0
      ? state.currentIndex - 1
      : state.repeatMode === 'all'
        ? state.queue.length - 1
        : 0;

  return {
    nextState: {
      ...state,
      currentIndex: prevIdx,
      isPlaying: true,
      playbackNonce: state.playbackNonce + 1,
    },
    shouldRestartCurrent: false,
  };
}

export function cycleRepeatMode(current: RepeatMode): RepeatMode {
  if (current === 'off') return 'all';
  if (current === 'all') return 'one';
  return 'off';
}

// --- Favorites CRUD ---

export function toggleFavoriteTrack(favorites: Track[], track: Track): Track[] {
  const exists = favorites.some((f) => f.id === track.id);
  if (exists) {
    return favorites.filter((f) => f.id !== track.id);
  }
  return [{ ...track, queueItemId: undefined }, ...favorites];
}

// --- Playlists CRUD ---

export function createPlaylist(playlists: UserPlaylist[], name: string): UserPlaylist[] {
  const trimmed = name.trim();
  if (!trimmed) return playlists;
  const newPlaylist: UserPlaylist = {
    id: `pl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmed.slice(0, 80),
    createdAt: Date.now(),
    tracks: [],
  };
  return [newPlaylist, ...playlists];
}

export function renamePlaylist(
  playlists: UserPlaylist[],
  playlistId: string,
  newName: string
): UserPlaylist[] {
  const trimmed = newName.trim();
  if (!trimmed) return playlists;
  return playlists.map((pl) =>
    pl.id === playlistId ? { ...pl, name: trimmed.slice(0, 80) } : pl
  );
}

export function deletePlaylist(playlists: UserPlaylist[], playlistId: string): UserPlaylist[] {
  return playlists.filter((pl) => pl.id !== playlistId);
}

export function addTrackToPlaylist(
  playlists: UserPlaylist[],
  playlistId: string,
  track: Track
): UserPlaylist[] {
  return playlists.map((pl) => {
    if (pl.id !== playlistId) return pl;
    if (pl.tracks.some((t) => t.id === track.id)) return pl;
    return {
      ...pl,
      tracks: [...pl.tracks, { ...track, queueItemId: undefined }],
    };
  });
}

export function removeTrackFromPlaylist(
  playlists: UserPlaylist[],
  playlistId: string,
  trackIndex: number
): UserPlaylist[] {
  return playlists.map((pl) => {
    if (pl.id !== playlistId) return pl;
    return {
      ...pl,
      tracks: pl.tracks.filter((_, idx) => idx !== trackIndex),
    };
  });
}

export function reorderPlaylistTrack(
  playlists: UserPlaylist[],
  playlistId: string,
  fromIndex: number,
  toIndex: number
): UserPlaylist[] {
  return playlists.map((pl) => {
    if (pl.id !== playlistId) return pl;
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= pl.tracks.length ||
      toIndex >= pl.tracks.length
    ) {
      return pl;
    }
    const nextTracks = [...pl.tracks];
    const [moved] = nextTracks.splice(fromIndex, 1);
    nextTracks.splice(toIndex, 0, moved);
    return { ...pl, tracks: nextTracks };
  });
}

export function setPlaylistTracksOrder(
  playlists: UserPlaylist[],
  playlistId: string,
  nextTracks: Track[]
): UserPlaylist[] {
  return playlists.map((pl) => {
    if (pl.id !== playlistId) return pl;
    if (nextTracks.length !== pl.tracks.length) return pl;
    return { ...pl, tracks: nextTracks };
  });
}

export function updatePlaylistCover(
  playlists: UserPlaylist[],
  playlistId: string,
  cover: UserPlaylist['cover']
): UserPlaylist[] {
  return playlists.map((pl) =>
    pl.id === playlistId ? { ...pl, cover } : pl
  );
}

export type VideoLoadAction = 'none' | 'load-and-play' | 'cue' | 'pause-empty';

/**
 * Decides whether the YouTube bridge should reload/cue a video from 0:00 or leave
 * the currently loaded video in place (e.g. during pause/unpause toggles).
 */
export function decideVideoLoadAction(params: {
  activeYoutubeId: string | null;
  loadedYoutubeId: string | null;
  playbackNonce: number;
  loadedNonce: number;
  isPlaying: boolean;
}): VideoLoadAction {
  const { activeYoutubeId, loadedYoutubeId, playbackNonce, loadedNonce, isPlaying } = params;
  if (!activeYoutubeId) return 'pause-empty';
  const trackOrNonceChanged =
    loadedYoutubeId !== activeYoutubeId || loadedNonce !== playbackNonce;
  if (!trackOrNonceChanged) return 'none';
  return isPlaying ? 'load-and-play' : 'cue';
}

