'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import { Heart, ListMusic, ListOrdered, Search } from 'lucide-react';
import {
  CATALOG_ALBUMS,
  CATALOG_ARTISTS,
  CATALOG_SPOTIFY_PLAYLISTS,
  CATALOG_TRACKS,
  DEFAULT_INITIAL_QUEUE,
  DEFAULT_USER_PLAYLISTS,
} from '@/lib/catalog';
import {
  addTrackToPlaylist,
  advanceQueue,
  appendToQueue,
  clearUpcomingQueue,
  createInitialPlayerState,
  createPlaylist,
  cycleRepeatMode,
  deletePlaylist,
  getCurrentTrack,
  goToPreviousTrack,
  patchQueueTrack,
  playTrackNow,
  removeFromQueue,
  removeTrackFromPlaylist,
  renamePlaylist,
  replaceQueueAndPlay,
  setPlaylistTracksOrder,
  setQueueOrder,
  toggleFavoriteTrack,
  updatePlaylistCover,
} from '@/lib/player-engine';
import {
  EASE_OUT,
  TRANSITION_BASE,
  TRANSITION_FAST,
} from '@/lib/motion-presets';
import type {
  DeckTheme,
  PlayerState,
  PlaylistResult,
  RightTab,
  ScreenMode,
  SearchResults,
  Track,
  UserPlaylist,
} from '@/lib/types';
import {
  generateAutoDecorationForTrack,
  getCassetteDesignForTrack,
  type CassetteCustomization,
} from '@/lib/cassette-theme';
import {
  deleteCassetteCustomizationFromDb,
  loadAllAppData,
  loadTinyPreferences,
  saveCassetteCustomizationToDb,
  saveFavoritesToDb,
  saveLyricsMetaToDb,
  saveLyricsSettingsToDb,
  savePlaylistsToDb,
  saveQueueStateToDb,
  saveTinyPreferences,
  upsertSongsToDb,
} from '@/lib/db';
import {
  DEFAULT_LYRICS_SETTINGS,
  sanitizeLyricsSettings,
  type LyricsPayload,
  type LyricsSettings,
} from '@/lib/lyrics';
import CassetteDeck from './CassetteDeck';
import LyricsScreen from './LyricsScreen';
import SearchPanel from './SearchPanel';
import QueuePanel from './QueuePanel';
import PlaylistsPanel from './PlaylistsPanel';
import FavoritesPanel from './FavoritesPanel';
import AddToPlaylistModal from './AddToPlaylistModal';
import CassetteCustomizerModal from './CassetteCustomizerModal';
import type { PlayerBridgeHandle } from './YouTubePlayerBridge';

const INITIAL_SEARCH_RESULTS: SearchResults = {
  query: '',
  songs: CATALOG_TRACKS.slice(0, 8),
  artists: CATALOG_ARTISTS,
  albums: CATALOG_ALBUMS,
  playlists: CATALOG_SPOTIFY_PLAYLISTS,
  videos: CATALOG_TRACKS.filter((t) => t.source === 'youtube'),
};

function generateRandomSeed(): number {
  return Math.floor(Math.random() * 1_000_000_000) + 1;
}

export default function MusicDeckApp() {
  const [playerState, setPlayerState] = useState<PlayerState>(() =>
    createInitialPlayerState(DEFAULT_INITIAL_QUEUE)
  );
  const [progressState, setProgressState] = useState<{
    key: string;
    currentTime: number;
    duration: number;
  }>({
    key: '',
    currentTime: 0,
    duration: DEFAULT_INITIAL_QUEUE[0]?.duration ?? 0,
  });
  const [theme, setTheme] = useState<DeckTheme>('silver');
  const [screenMode, setScreenMode] = useState<ScreenMode>('cassette');
  const [activeTab, setActiveTab] = useState<RightTab>('search');

  const [playlists, setPlaylists] = useState<UserPlaylist[]>(DEFAULT_USER_PLAYLISTS);
  const [favorites, setFavorites] = useState<Track[]>([
    CATALOG_TRACKS[3],
    CATALOG_TRACKS[1],
  ]);
  const [hydrated, setHydrated] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResults>(INITIAL_SEARCH_RESULTS);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Resolution + modal + toast + cassette style + auto-randomization seeds + lyrics state
  const [isResolvingTrack, setIsResolvingTrack] = useState(false);
  const [modalTrack, setModalTrack] = useState<Track | null>(null);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [cassetteCustomizations, setCassetteCustomizations] = useState<
    Record<string, CassetteCustomization>
  >({});
  const [autoSeeds, setAutoSeeds] = useState<Record<string, number>>({});
  const [lyricsState, setLyricsState] = useState<{
    trackId: string | null;
    payload: LyricsPayload | null;
    loading: boolean;
  }>({ trackId: null, payload: null, loading: false });
  const [lyricsSettings, setLyricsSettings] = useState<LyricsSettings>(
    DEFAULT_LYRICS_SETTINGS
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const bridgeRef = useRef<PlayerBridgeHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const resolveCacheRef = useRef<
    Map<string, { youtubeId: string; duration?: number; artwork?: string }>
  >(new Map());
  const lyricsCacheRef = useRef<Map<string, LyricsPayload>>(new Map());
  const inFlightResolvesRef = useRef<Set<string>>(new Set());
  const failedYoutubeIdsRef = useRef<Set<string>>(new Set());
  const searchAbortRef = useRef<AbortController | null>(null);
  const searchDebounceRef = useRef<number | null>(null);
  const currentTimeRef = useRef(0);
  const lastQueueTimeSaveRef = useRef(0);
  const screenModeTouchedRef = useRef(false);
  const lyricsSettingsTouchedRef = useRef(false);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  // Hydrate tiny preferences from localStorage + all structured app data from IndexedDB
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      const tinyPrefs = loadTinyPreferences();
      if (!cancelled) {
        if (tinyPrefs.theme) setTheme(tinyPrefs.theme);
        if (tinyPrefs.screenMode && !screenModeTouchedRef.current) {
          setScreenMode(tinyPrefs.screenMode);
        }
        if (tinyPrefs.activeTab) setActiveTab(tinyPrefs.activeTab);
      }

      const dbData = await loadAllAppData();
      if (cancelled) return;

      // Populate in-memory caches from IndexedDB stores
      for (const song of Object.values(dbData.songs)) {
        if (song.youtubeId) {
          const cacheKey = `${song.artist.toLowerCase()}::${song.title.toLowerCase()}`;
          resolveCacheRef.current.set(cacheKey, {
            youtubeId: song.youtubeId,
            duration: song.duration,
            artwork: song.artwork,
          });
        }
      }
      for (const [trackId, payload] of Object.entries(dbData.lyricsMeta)) {
        if (payload.version === 2) {
          lyricsCacheRef.current.set(trackId, payload);
        }
      }

      if (!lyricsSettingsTouchedRef.current) {
        setLyricsSettings(dbData.lyricsSettings);
      }

      if (dbData.playlists !== null) {
        setPlaylists(dbData.playlists);
      } else {
        void savePlaylistsToDb(DEFAULT_USER_PLAYLISTS);
      }

      if (dbData.favorites !== null) {
        setFavorites(dbData.favorites);
      } else {
        void saveFavoritesToDb([CATALOG_TRACKS[3], CATALOG_TRACKS[1]]);
      }

      if (Object.keys(dbData.cassetteCustomizations).length > 0) {
        setCassetteCustomizations(dbData.cassetteCustomizations);
      }

      if (dbData.queueState && dbData.queueState.queue.length > 0) {
        const qs = dbData.queueState;
        const clampedIdx = Math.min(
          Math.max(0, qs.currentIndex),
          qs.queue.length - 1
        );
        const restoredTrack = qs.queue[clampedIdx];
        setPlayerState((prev) => ({
          ...prev,
          queue: qs.queue,
          currentIndex: clampedIdx,
          repeatMode: qs.repeatMode ?? prev.repeatMode,
          isShuffled: Boolean(qs.isShuffled),
          isPlaying: false,
          volume: tinyPrefs.volume ?? prev.volume,
        }));
        if (restoredTrack) {
          setProgressState({
            key: `${restoredTrack.id}:0`,
            currentTime: Math.max(0, qs.currentTime ?? 0),
            duration: restoredTrack.duration ?? 0,
          });
        }
      } else if (tinyPrefs.volume !== undefined) {
        setPlayerState((prev) => ({ ...prev, volume: tinyPrefs.volume! }));
      }

      // Ensure baseline catalog songs exist in IndexedDB songs store
      void upsertSongsToDb(CATALOG_TRACKS);
      setHydrated(true);
    };

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, []);

  // Persist playlists & their songs to IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    void savePlaylistsToDb(playlists);
    const playlistTracks = playlists.flatMap((pl) => pl.tracks);
    if (playlistTracks.length > 0) {
      void upsertSongsToDb(playlistTracks);
    }
  }, [playlists, hydrated]);

  // Persist favorites & their songs to IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    void saveFavoritesToDb(favorites);
    if (favorites.length > 0) {
      void upsertSongsToDb(favorites);
    }
  }, [favorites, hydrated]);

  // Persist queue state & queued songs to IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    void saveQueueStateToDb({
      queue: playerState.queue,
      currentIndex: playerState.currentIndex,
      repeatMode: playerState.repeatMode,
      isShuffled: playerState.isShuffled,
      currentTime: currentTimeRef.current,
    });
    if (playerState.queue.length > 0) {
      void upsertSongsToDb(playerState.queue);
    }
  }, [
    hydrated,
    playerState.queue,
    playerState.currentIndex,
    playerState.repeatMode,
    playerState.isShuffled,
    playerState.isPlaying,
  ]);

  // Persist tiny UI preferences ONLY in localStorage (theme, volume, last-opened screen/tab)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'obsidian');
    if (!hydrated) return;
    saveTinyPreferences({ theme });
  }, [theme, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveTinyPreferences({ volume: playerState.volume });
  }, [playerState.volume, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveTinyPreferences({ screenMode });
  }, [screenMode, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveTinyPreferences({ activeTab });
  }, [activeTab, hydrated]);

  const currentTrack = useMemo(() => getCurrentTrack(playerState), [playerState]);

  const nextTrack = useMemo(() => {
    if (playerState.queue.length === 0 || playerState.currentIndex < 0) return null;
    if (playerState.currentIndex + 1 < playerState.queue.length) {
      return playerState.queue[playerState.currentIndex + 1];
    }
    if (playerState.repeatMode === 'all') {
      return playerState.queue[0];
    }
    return null;
  }, [playerState.queue, playerState.currentIndex, playerState.repeatMode]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((t) => t.id)),
    [favorites]
  );

  const savedSourcePlaylistIds = useMemo(
    () =>
      new Set(
        playlists
          .map((pl) => pl.sourcePlaylistId)
          .filter((id): id is string => Boolean(id))
      ),
    [playlists]
  );

  // Resolve a Spotify/song track to a full-length YouTube ID (never 30s previews)
  const resolveTrackInQueue = useCallback(
    async (track: Track, isActiveTrack: boolean) => {
      if (track.youtubeId) return;
      const cacheKey = `${track.artist.toLowerCase()}::${track.title.toLowerCase()}`;
      const cached = resolveCacheRef.current.get(cacheKey);
      if (cached) {
        const updatedTrack: Track = {
          ...track,
          youtubeId: cached.youtubeId,
          duration: cached.duration || track.duration,
          artwork: track.artwork || cached.artwork,
        };
        setPlayerState((prev) =>
          patchQueueTrack(prev, track.id, {
            youtubeId: updatedTrack.youtubeId,
            duration: updatedTrack.duration,
            artwork: updatedTrack.artwork,
          })
        );
        void upsertSongsToDb([updatedTrack]);
        return;
      }

      if (inFlightResolvesRef.current.has(track.id)) return;
      inFlightResolvesRef.current.add(track.id);
      if (isActiveTrack) setIsResolvingTrack(true);

      try {
        const res = await fetch(
          `/api/resolve-youtube?title=${encodeURIComponent(track.title)}&artist=${encodeURIComponent(track.artist)}`
        );
        if (!res.ok) throw new Error('Resolution failed');
        const data = (await res.json()) as {
          youtubeId?: string;
          duration?: number;
          artwork?: string;
        };

        if (data.youtubeId) {
          resolveCacheRef.current.set(cacheKey, {
            youtubeId: data.youtubeId,
            duration: data.duration,
            artwork: data.artwork,
          });
          const resolvedTrack: Track = {
            ...track,
            youtubeId: data.youtubeId,
            duration: data.duration || track.duration,
            artwork: track.artwork || data.artwork,
          };
          setPlayerState((prev) =>
            patchQueueTrack(prev, track.id, {
              youtubeId: resolvedTrack.youtubeId,
              duration: resolvedTrack.duration,
              artwork: resolvedTrack.artwork,
            })
          );
          void upsertSongsToDb([resolvedTrack]);
        } else if (isActiveTrack) {
          showToast(`No YouTube match for "${track.title}" — advancing queue`);
          setPlayerState((prev) => advanceQueue(prev, 'auto'));
        }
      } catch {
        if (isActiveTrack) {
          showToast(`Could not route "${track.title}" — advancing queue`);
          setPlayerState((prev) => advanceQueue(prev, 'auto'));
        }
      } finally {
        inFlightResolvesRef.current.delete(track.id);
        if (isActiveTrack) setIsResolvingTrack(false);
      }
    },
    [showToast]
  );

  // Auto-resolve active track AND pre-resolve the next 2 upcoming tracks for instant autoplay
  const currentTrackId = currentTrack?.id ?? null;
  const currentTrackYtId = currentTrack?.youtubeId ?? null;
  useEffect(() => {
    if (!currentTrack) return;
    if (!currentTrack.youtubeId) {
      void resolveTrackInQueue(currentTrack, true);
    }

    const upcoming = playerState.queue.slice(
      playerState.currentIndex + 1,
      playerState.currentIndex + 3
    );
    for (const up of upcoming) {
      if (!up.youtubeId) {
        void resolveTrackInQueue(up, false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrackId, currentTrackYtId, playerState.currentIndex, playerState.queue.length]);

  // Assign a client-side random seed for untouched cassettes so their decorative layers auto-randomize
  const hasCustomForCurrent = Boolean(
    currentTrackId && cassetteCustomizations[currentTrackId]
  );
  const hasAutoSeedForCurrent = Boolean(currentTrackId && autoSeeds[currentTrackId]);
  useEffect(() => {
    if (!hydrated || !currentTrackId || hasCustomForCurrent || hasAutoSeedForCurrent) {
      return;
    }
    const seed = generateRandomSeed();
    queueMicrotask(() => {
      setAutoSeeds((prev) =>
        prev[currentTrackId] ? prev : { ...prev, [currentTrackId]: seed }
      );
    });
  }, [hydrated, currentTrackId, hasCustomForCurrent, hasAutoSeedForCurrent]);

  const activeTrackKey = `${currentTrackId ?? 'none'}:${playerState.playbackNonce}`;
  const currentTime =
    progressState.key === activeTrackKey ? progressState.currentTime : 0;
  const duration =
    progressState.key === activeTrackKey && progressState.duration > 0
      ? progressState.duration
      : currentTrack?.duration ?? 0;

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  const cassetteDesign = useMemo(
    () =>
      getCassetteDesignForTrack(
        currentTrack,
        currentTrack ? cassetteCustomizations[currentTrack.id] : undefined,
        currentTrack ? autoSeeds[currentTrack.id] : undefined
      ),
    [currentTrack, cassetteCustomizations, autoSeeds]
  );

  // Fetch synchronized lyrics for the active track (cached in memory AND IndexedDB lyrics_meta)
  const currentTrackTitle = currentTrack?.title ?? '';
  const currentTrackArtist = currentTrack?.artist ?? '';
  const currentTrackDuration = currentTrack?.duration ?? 0;
  useEffect(() => {
    if (!hydrated || !currentTrackId || !currentTrackTitle) return;

    const cached = lyricsCacheRef.current.get(currentTrackId);
    if (cached) {
      queueMicrotask(() => {
        setLyricsState({ trackId: currentTrackId, payload: cached, loading: false });
      });
      return;
    }

    const controller = new AbortController();
    queueMicrotask(() => {
      setLyricsState({ trackId: currentTrackId, payload: null, loading: true });
    });

    const params = new URLSearchParams({
      title: currentTrackTitle,
      artist: currentTrackArtist,
    });
    if (currentTrackDuration > 0) {
      params.set('duration', String(Math.round(currentTrackDuration)));
    }

    fetch(`/api/lyrics?${params.toString()}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LyricsPayload | null) => {
        if (controller.signal.aborted) return;
        const payload: LyricsPayload = data ?? {
          synced: [],
          plain: null,
          instrumental: false,
          source: 'none',
        };
        lyricsCacheRef.current.set(currentTrackId, payload);
        void saveLyricsMetaToDb(currentTrackId, payload);
        setLyricsState({ trackId: currentTrackId, payload, loading: false });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setLyricsState({
          trackId: currentTrackId,
          payload: { synced: [], plain: null, instrumental: false, source: 'none' },
          loading: false,
        });
      });

    return () => controller.abort();
  }, [hydrated, currentTrackId, currentTrackTitle, currentTrackArtist, currentTrackDuration]);

  const activeLyrics =
    lyricsState.trackId === currentTrackId ? lyricsState.payload : null;
  const isLyricsLoading =
    lyricsState.trackId === currentTrackId ? lyricsState.loading : false;

  // Execute unified search against /api/search
  const runSearch = useCallback(async (q: string) => {
    if (searchDebounceRef.current) {
      window.clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
    const trimmed = q.trim();
    if (!trimmed) {
      if (searchAbortRef.current) searchAbortRef.current.abort();
      setSearchResults(INITIAL_SEARCH_RESULTS);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    if (searchAbortRef.current) searchAbortRef.current.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setIsSearching(true);
    setSearchError(null);

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error('Search request failed');
      const data = (await res.json()) as SearchResults;
      setSearchResults(data);
      if (data.songs.length > 0) {
        void upsertSongsToDb(data.songs.slice(0, 12));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setSearchError('Search hit a temporary snag. Showing local catalog matches.');
    } finally {
      if (!controller.signal.aborted) {
        setIsSearching(false);
      }
    }
  }, []);

  // Fast typeahead debounce when user types
  useEffect(() => {
    searchDebounceRef.current = window.setTimeout(() => {
      void runSearch(searchQuery);
    }, 320);
    return () => {
      if (searchDebounceRef.current) {
        window.clearTimeout(searchDebounceRef.current);
      }
    };
  }, [searchQuery, runSearch]);

  // Playback Handlers
  const handleTogglePlay = useCallback(() => {
    setPlayerState((prev) => {
      if (prev.queue.length === 0) return prev;
      const nextIdx = prev.currentIndex < 0 ? 0 : prev.currentIndex;
      return {
        ...prev,
        currentIndex: nextIdx,
        isPlaying: !prev.isPlaying,
      };
    });
  }, []);

  const handleTrackEnded = useCallback(() => {
    setPlayerState((prev) => advanceQueue(prev, 'auto'));
  }, []);

  const handleNext = useCallback(() => {
    setPlayerState((prev) => advanceQueue(prev, 'manual'));
  }, []);

  const handlePrevious = useCallback(() => {
    let shouldRestart = false;
    setPlayerState((prev) => {
      const result = goToPreviousTrack(prev, currentTimeRef.current);
      shouldRestart = result.shouldRestartCurrent;
      return result.nextState;
    });
    if (shouldRestart) {
      bridgeRef.current?.seekTo(0);
    }
  }, []);

  const handleSeek = useCallback(
    (seconds: number) => {
      currentTimeRef.current = seconds;
      setProgressState((prev) => ({
        key: activeTrackKey,
        currentTime: seconds,
        duration:
          prev.key === activeTrackKey ? prev.duration : currentTrack?.duration ?? 0,
      }));
      bridgeRef.current?.seekTo(seconds);
      if (hydrated) {
        void saveQueueStateToDb({
          queue: playerState.queue,
          currentIndex: playerState.currentIndex,
          repeatMode: playerState.repeatMode,
          isShuffled: playerState.isShuffled,
          currentTime: seconds,
        });
      }
    },
    [
      activeTrackKey,
      currentTrack?.duration,
      hydrated,
      playerState.queue,
      playerState.currentIndex,
      playerState.repeatMode,
      playerState.isShuffled,
    ]
  );

  const handleProgress = useCallback(
    (cur: number, dur: number) => {
      currentTimeRef.current = cur;
      setProgressState((prev) => ({
        key: activeTrackKey,
        currentTime: cur,
        duration:
          dur > 0
            ? dur
            : prev.key === activeTrackKey
              ? prev.duration
              : currentTrack?.duration ?? 0,
      }));

      // Throttle IndexedDB queue timestamp updates to once every 3 seconds
      const now = Date.now();
      if (hydrated && now - lastQueueTimeSaveRef.current > 3000) {
        lastQueueTimeSaveRef.current = now;
        void saveQueueStateToDb({
          queue: playerState.queue,
          currentIndex: playerState.currentIndex,
          repeatMode: playerState.repeatMode,
          isShuffled: playerState.isShuffled,
          currentTime: cur,
        });
      }
    },
    [
      activeTrackKey,
      currentTrack?.duration,
      hydrated,
      playerState.queue,
      playerState.currentIndex,
      playerState.repeatMode,
      playerState.isShuffled,
    ]
  );

  const handleExternalPlayStateChange = useCallback((playing: boolean) => {
    setPlayerState((prev) =>
      prev.isPlaying === playing ? prev : { ...prev, isPlaying: playing }
    );
  }, []);

  const handlePlaybackError = useCallback(
    (failedTrack: Track) => {
      if (failedTrack.youtubeId) {
        failedYoutubeIdsRef.current.add(failedTrack.youtubeId);
      }
      showToast(`Skipped restricted video "${failedTrack.title}" — playing next`);
      setPlayerState((prev) => advanceQueue(prev, 'auto'));
    },
    [showToast]
  );

  const handlePlaySingleTrack = useCallback(
    (track: Track) => {
      if (currentTrack && currentTrack.id === track.id) {
        handleTogglePlay();
        return;
      }
      setPlayerState((prev) => playTrackNow(prev, track));
    },
    [currentTrack, handleTogglePlay]
  );

  const handlePlayCollection = useCallback(
    (tracks: Track[], startIndex = 0) => {
      if (tracks.length === 0) return;
      setPlayerState((prev) => replaceQueueAndPlay(prev, tracks, startIndex));
      showToast(`Playing ${tracks.length} tracks`);
    },
    [showToast]
  );

  const handleQueueCollection = useCallback(
    (tracks: Track[]) => {
      if (tracks.length === 0) return;
      setPlayerState((prev) => appendToQueue(prev, tracks));
      showToast(`Queued ${tracks.length} tracks`);
    },
    [showToast]
  );

  const handleAddSingleToQueue = useCallback(
    (track: Track) => {
      setPlayerState((prev) => appendToQueue(prev, [track]));
      showToast(`Queued "${track.title}"`);
    },
    [showToast]
  );

  const handleToggleFavorite = useCallback(
    (track: Track) => {
      const wasFav = favorites.some((f) => f.id === track.id);
      setFavorites((prev) => toggleFavoriteTrack(prev, track));
      showToast(wasFav ? 'Removed from favorites' : 'Saved to favorites');
    },
    [favorites, showToast]
  );

  const handleSaveExternalPlaylist = useCallback(
    (playlist: PlaylistResult, tracks: Track[]) => {
      if (savedSourcePlaylistIds.has(playlist.id)) {
        showToast(`"${playlist.title}" is already in Playlists`);
        return;
      }
      const newPlaylist: UserPlaylist = {
        id: `pl-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        name: playlist.title.slice(0, 80),
        createdAt: Date.now(),
        tracks: tracks.map((t) => ({ ...t, queueItemId: undefined })),
        sourcePlaylistId: playlist.id,
      };
      setPlaylists((prev) => [newPlaylist, ...prev]);
      showToast(`Saved "${playlist.title}" to Playlists`);
    },
    [savedSourcePlaylistIds, showToast]
  );

  const handleUpdateCassetteStyle = useCallback(
    (patch: CassetteCustomization) => {
      if (!currentTrack) return;
      const trackId = currentTrack.id;
      setCassetteCustomizations((prev) => {
        // Snapshot currently visible auto-randomized decoration fields on first manual edit
        // so changing one layer (e.g. adding a cat sticker) preserves the rest cleanly
        const base: CassetteCustomization = prev[trackId] ?? {
          shell: cassetteDesign.shell,
          labelStyle: cassetteDesign.labelStyle,
          accentColor: cassetteDesign.accentColor,
          sticker: cassetteDesign.sticker,
          stickers: cassetteDesign.stickers,
          stickerPlacements: cassetteDesign.stickerPlacements,
          washiTape: cassetteDesign.washiTape,
          customNote: cassetteDesign.customNote,
        };
        const merged: CassetteCustomization = {
          ...base,
          ...patch,
          isUserCustomized: true,
        };
        void saveCassetteCustomizationToDb(trackId, merged);
        return { ...prev, [trackId]: merged };
      });
    },
    [currentTrack, cassetteDesign]
  );

  const handleShuffleCassetteDecor = useCallback(() => {
    if (!currentTrack) return;
    const freshSeed = generateRandomSeed();
    const rolled = generateAutoDecorationForTrack(currentTrack, freshSeed);
    const saved: CassetteCustomization = {
      ...rolled,
      customNote: cassetteDesign.customNote,
      isUserCustomized: true,
    };
    setCassetteCustomizations((prev) => ({
      ...prev,
      [currentTrack.id]: saved,
    }));
    void saveCassetteCustomizationToDb(currentTrack.id, saved);
  }, [currentTrack, cassetteDesign.customNote]);

  const handleResetCassetteAuto = useCallback(() => {
    if (!currentTrack) return;
    const trackId = currentTrack.id;
    setCassetteCustomizations((prev) => {
      const next = { ...prev };
      delete next[trackId];
      return next;
    });
    setAutoSeeds((prev) => ({
      ...prev,
      [trackId]: generateRandomSeed(),
    }));
    void deleteCassetteCustomizationFromDb(trackId);
    showToast('Switched to auto-randomized decor');
  }, [currentTrack, showToast]);

  const handleUpdateLyricsSettings = useCallback(
    (patch: Partial<LyricsSettings>) => {
      lyricsSettingsTouchedRef.current = true;
      setLyricsSettings((prev) => {
        const next = sanitizeLyricsSettings({ ...prev, ...patch });
        void saveLyricsSettingsToDb(next);
        return next;
      });
      if (patch.placement === 'deck') {
        screenModeTouchedRef.current = true;
        setScreenMode('lyrics');
      } else if (patch.placement === 'side' || patch.placement === 'stage') {
        screenModeTouchedRef.current = true;
        setScreenMode((prev) => (prev === 'lyrics' ? 'cassette' : prev));
      }
    },
    []
  );

  const handleToggleScreenMode = useCallback(
    (mode: ScreenMode) => {
      screenModeTouchedRef.current = true;
      if (mode === 'lyrics' && lyricsSettings.placement !== 'deck') {
        lyricsSettingsTouchedRef.current = true;
        setLyricsSettings((prev) => {
          const next = { ...prev, placement: 'deck' as const };
          void saveLyricsSettingsToDb(next);
          return next;
        });
      }
      setScreenMode(mode);
    },
    [lyricsSettings.placement]
  );

  // Global keyboard shortcuts when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lyricsSettings.placement === 'stage') {
        handleUpdateLyricsSettings({ placement: 'deck' });
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key.toLowerCase() === 'm') {
        setPlayerState((prev) => ({ ...prev, isMuted: !prev.isMuted }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleUpdateLyricsSettings, lyricsSettings.placement]);

  const tabs: Array<{
    id: RightTab;
    label: string;
    count?: number;
    icon: React.ReactNode;
  }> = [
    { id: 'search', label: 'Search', icon: <Search className="w-4 h-4" /> },
    {
      id: 'queue',
      label: 'Queue',
      count: playerState.queue.length,
      icon: <ListOrdered className="w-4 h-4" />,
    },
    {
      id: 'playlists',
      label: 'Playlists',
      count: playlists.length,
      icon: <ListMusic className="w-4 h-4" />,
    },
    {
      id: 'favorites',
      label: 'Favorites',
      count: favorites.length,
      icon: <Heart className="w-4 h-4" />,
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <main
        data-hydrated={hydrated ? 'true' : 'false'}
        data-lyrics-placement={lyricsSettings.placement}
        className="min-h-screen w-full px-3 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8"
      >
        <div
          className={`mx-auto flex flex-col lg:flex-row items-start gap-5 ${
            lyricsSettings.placement === 'side'
              ? 'max-w-[1520px] xl:gap-6'
              : 'max-w-[1320px] lg:gap-7'
          }`}
        >
          {/* LEFT CONSOLE: Physical Retro Skeuomorphic Deck */}
          <div
            className={`w-full lg:sticky lg:top-6 shrink-0 ${
              lyricsSettings.placement === 'side'
                ? 'lg:w-[400px] xl:w-[430px]'
                : 'lg:w-[460px] xl:w-[500px]'
            }`}
          >
            <CassetteDeck
              currentTrack={currentTrack}
              nextTrack={nextTrack}
              isPlaying={playerState.isPlaying}
              isResolving={isResolvingTrack}
              currentTime={currentTime}
              duration={duration}
              volume={playerState.volume}
              isMuted={playerState.isMuted}
              repeatMode={playerState.repeatMode}
              isShuffled={playerState.isShuffled}
              isFavorite={Boolean(currentTrack && favoriteIds.has(currentTrack.id))}
              playbackNonce={playerState.playbackNonce}
              theme={theme}
              screenMode={screenMode}
              cassetteDesign={cassetteDesign}
              lyrics={activeLyrics}
              isLyricsLoading={isLyricsLoading}
              lyricsSettings={lyricsSettings}
              bridgeRef={bridgeRef}
              onTogglePlay={handleTogglePlay}
              onNext={handleNext}
              onPrevious={handlePrevious}
              onSeek={handleSeek}
              onVolumeChange={(vol) =>
                setPlayerState((prev) => ({
                  ...prev,
                  volume: vol,
                  isMuted: vol === 0 ? true : false,
                }))
              }
              onToggleMute={() =>
                setPlayerState((prev) => ({ ...prev, isMuted: !prev.isMuted }))
              }
              onToggleShuffle={() =>
                setPlayerState((prev) => ({ ...prev, isShuffled: !prev.isShuffled }))
              }
              onCycleRepeat={() =>
                setPlayerState((prev) => ({
                  ...prev,
                  repeatMode: cycleRepeatMode(prev.repeatMode),
                }))
              }
              onToggleFavorite={() => {
                if (currentTrack) handleToggleFavorite(currentTrack);
              }}
              onOpenAddToPlaylist={() => {
                if (currentTrack) setModalTrack(currentTrack);
              }}
              onOpenCassetteCustomizer={() => setCustomizerOpen(true)}
              onToggleTheme={() =>
                setTheme((prev) => (prev === 'silver' ? 'obsidian' : 'silver'))
              }
              onToggleScreenMode={handleToggleScreenMode}
              onUpdateLyricsSettings={handleUpdateLyricsSettings}
              onProgress={handleProgress}
              onTrackEnded={handleTrackEnded}
              onExternalPlayStateChange={handleExternalPlayStateChange}
              onPlaybackError={handlePlaybackError}
            />
          </div>

          {/* RIGHT CONSOLE: Search, Queue, Playlists & Favorites */}
          <section
            aria-label="Music Library and Search Console"
            className="w-full flex-1 min-w-0 surface-chassis rounded-[28px] border border-white/70 dark:border-white/10 p-4 sm:p-6 flex flex-col gap-5"
          >
            {/* Hardware Segmented Navigation Deck */}
            <LayoutGroup id="console-nav">
              <nav
                aria-label="Library sections"
                className="surface-recessed rounded-2xl p-1.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5"
              >
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative h-11 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#EA582A] ${
                        isActive
                          ? 'text-white'
                          : 'text-[#3F4550] dark:text-[#A9B1BE] hover:text-[#16181D] dark:hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="active-console-tab"
                          transition={{ duration: 0.18, ease: EASE_OUT }}
                          aria-hidden="true"
                          className="tactile-orange !transition-none absolute inset-0 rounded-xl pointer-events-none"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-2">
                        {tab.icon}
                        <span>{tab.label}</span>
                        {tab.count !== undefined && (
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              isActive ? 'text-white/90' : 'opacity-65'
                            }`}
                          >
                            {tab.count}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </LayoutGroup>

            {/* Active Panel Viewport */}
            <div className="min-h-[540px]">
              <motion.div
                key={activeTab}
                initial={hydrated ? { opacity: 0, y: 4 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={TRANSITION_FAST}
              >
                {activeTab === 'search' && (
                  <SearchPanel
                    query={searchQuery}
                    results={searchResults}
                    isLoading={isSearching}
                    error={searchError}
                    activeTrackId={currentTrack?.id}
                    isPlaying={playerState.isPlaying}
                    favoriteIds={favoriteIds}
                    savedSourcePlaylistIds={savedSourcePlaylistIds}
                    onQueryChange={setSearchQuery}
                    onSubmitSearch={(q) => void runSearch(q)}
                    onPlayTrack={handlePlaySingleTrack}
                    onPlayCollection={handlePlayCollection}
                    onQueueCollection={handleQueueCollection}
                    onAddToQueue={handleAddSingleToQueue}
                    onToggleFavorite={handleToggleFavorite}
                    onAddToPlaylist={setModalTrack}
                    onSavePlaylist={handleSaveExternalPlaylist}
                  />
                )}

                {activeTab === 'queue' && (
                  <QueuePanel
                    queue={playerState.queue}
                    currentIndex={playerState.currentIndex}
                    currentTime={currentTime}
                    isPlaying={playerState.isPlaying}
                    onSelectIndex={(idx) =>
                      setPlayerState((prev) => {
                        if (idx === prev.currentIndex) {
                          return { ...prev, isPlaying: !prev.isPlaying };
                        }
                        return {
                          ...prev,
                          currentIndex: idx,
                          isPlaying: true,
                          playbackNonce: prev.playbackNonce + 1,
                        };
                      })
                    }
                    onReorderQueue={(nextQueue) =>
                      setPlayerState((prev) => setQueueOrder(prev, nextQueue))
                    }
                    onRemoveItem={(idx) =>
                      setPlayerState((prev) => removeFromQueue(prev, idx))
                    }
                    onClearUpcoming={() => {
                      setPlayerState((prev) => clearUpcomingQueue(prev));
                      showToast('Cleared up next');
                    }}
                  />
                )}

                {activeTab === 'playlists' && (
                  <PlaylistsPanel
                    playlists={playlists}
                    activeTrackId={currentTrack?.id}
                    isPlaying={playerState.isPlaying}
                    favoriteIds={favoriteIds}
                    onCreatePlaylist={(name) => {
                      setPlaylists((prev) => createPlaylist(prev, name));
                      showToast(`Created "${name}"`);
                    }}
                    onRenamePlaylist={(id, name) => {
                      setPlaylists((prev) => renamePlaylist(prev, id, name));
                      showToast(`Renamed to "${name}"`);
                    }}
                    onDeletePlaylist={(id) => {
                      setPlaylists((prev) => deletePlaylist(prev, id));
                      showToast('Deleted playlist');
                    }}
                    onUpdateCover={(plId, cover) => {
                      setPlaylists((prev) => updatePlaylistCover(prev, plId, cover));
                      showToast(cover ? 'Saved playlist cover' : 'Reset to default cover');
                    }}
                    onReorderTracks={(plId, nextTracks) =>
                      setPlaylists((prev) =>
                        setPlaylistTracksOrder(prev, plId, nextTracks)
                      )
                    }
                    onRemoveTrack={(plId, idx) =>
                      setPlaylists((prev) => removeTrackFromPlaylist(prev, plId, idx))
                    }
                    onPlayPlaylist={handlePlayCollection}
                    onQueuePlaylist={handleQueueCollection}
                    onAddToQueue={handleAddSingleToQueue}
                    onToggleFavorite={handleToggleFavorite}
                    onAddToPlaylist={setModalTrack}
                  />
                )}

                {activeTab === 'favorites' && (
                  <FavoritesPanel
                    favorites={favorites}
                    activeTrackId={currentTrack?.id}
                    isPlaying={playerState.isPlaying}
                    onPlayFavorites={handlePlayCollection}
                    onQueueFavorites={handleQueueCollection}
                    onAddToQueue={handleAddSingleToQueue}
                    onToggleFavorite={handleToggleFavorite}
                    onAddToPlaylist={setModalTrack}
                  />
                )}
              </motion.div>
            </div>
          </section>

          {/* OPTIONAL RIGHT-SIDE SPICY LYRICS PANEL */}
          {lyricsSettings.placement === 'side' && (
            <aside
              aria-label="Synchronized Lyrics Side Panel"
              className="w-full lg:w-[340px] xl:w-[385px] h-[480px] lg:h-[calc(100vh-3rem)] lg:max-h-[840px] lg:sticky lg:top-6 shrink-0 rounded-[28px] overflow-hidden border border-white/15 shadow-2xl"
            >
              <LyricsScreen
                variant="side"
                track={currentTrack}
                lyrics={activeLyrics}
                isLoading={isLyricsLoading}
                isVisible={true}
                isPlaying={playerState.isPlaying}
                currentTime={currentTime}
                duration={duration}
                settings={lyricsSettings}
                onSeek={handleSeek}
                onUpdateSettings={handleUpdateLyricsSettings}
              />
            </aside>
          )}
        </div>

        {/* FULL-STAGE SPICY LYRICS VIEW */}
        {lyricsSettings.placement === 'stage' && (
          <LyricsScreen
            variant="stage"
            track={currentTrack}
            lyrics={activeLyrics}
            isLoading={isLyricsLoading}
            isVisible={true}
            isPlaying={playerState.isPlaying}
            currentTime={currentTime}
            duration={duration}
            settings={lyricsSettings}
            onSeek={handleSeek}
            onUpdateSettings={handleUpdateLyricsSettings}
            onTogglePlay={handleTogglePlay}
            onNext={handleNext}
            onPrevious={handlePrevious}
          />
        )}

        {/* Add-to-Playlist Modal */}
        <AddToPlaylistModal
          track={modalTrack}
          playlists={playlists}
          onClose={() => setModalTrack(null)}
          onSelectPlaylist={(playlistId, track) => {
            setPlaylists((prev) => addTrackToPlaylist(prev, playlistId, track));
            const target = playlists.find((p) => p.id === playlistId);
            showToast(`Saved "${track.title}" to ${target?.name ?? 'playlist'}`);
          }}
          onCreateAndAdd={(name, track) => {
            setPlaylists((prev) => {
              const created = createPlaylist(prev, name);
              const newest = created[0];
              if (!newest) return prev;
              return addTrackToPlaylist(created, newest.id, track);
            });
            showToast(`Created "${name}" and added "${track.title}"`);
          }}
        />

        {/* Mixtape Cassette Studio Modal */}
        <CassetteCustomizerModal
          open={customizerOpen}
          track={currentTrack}
          currentDesign={cassetteDesign}
          onClose={() => setCustomizerOpen(false)}
          onUpdate={handleUpdateCassetteStyle}
          onShuffleDecor={handleShuffleCassetteDecor}
          onResetAuto={handleResetCassetteAuto}
        />

        {/* Subtle Hardware Action Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              key={toastMessage}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={TRANSITION_BASE}
              className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#181A1F] dark:bg-[#F1F3F6] text-white dark:text-[#15171C] text-xs font-medium shadow-xl border border-white/10 dark:border-black/10"
            >
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
