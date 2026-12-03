'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookmarkPlus,
  Check,
  Disc3,
  ListMusic,
  Loader2,
  Play,
  Plus,
  Search,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import { SPRING_SNAPPY, TRANSITION_FAST } from '@/lib/motion-presets';
import type {
  AlbumResult,
  ArtistResult,
  PlaylistResult,
  SearchResults,
  Track,
} from '@/lib/types';
import { formatListeningTime } from '@/lib/url-validation';
import TrackArtwork from './TrackArtwork';
import TrackRow from './TrackRow';

type SearchFilter = 'all' | 'songs' | 'artists' | 'albums' | 'playlists' | 'videos';

type CollectionDetail =
  | { kind: 'artist'; data: ArtistResult }
  | { kind: 'album'; data: AlbumResult }
  | { kind: 'playlist'; data: PlaylistResult };

interface SearchPanelProps {
  query: string;
  results: SearchResults;
  isLoading: boolean;
  error: string | null;
  activeTrackId?: string;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  savedSourcePlaylistIds: Set<string>;
  onQueryChange: (q: string) => void;
  onSubmitSearch: (q: string) => void;
  onPlayTrack: (track: Track) => void;
  onPlayCollection: (tracks: Track[], startIndex?: number) => void;
  onQueueCollection: (tracks: Track[]) => void;
  onAddToQueue: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
  onAddToPlaylist: (track: Track) => void;
  onSavePlaylist: (playlist: PlaylistResult, tracks: Track[]) => void;
}

const FILTER_TABS: Array<{ id: SearchFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'songs', label: 'Songs' },
  { id: 'artists', label: 'Artists' },
  { id: 'albums', label: 'Albums' },
  { id: 'playlists', label: 'Spotify Playlists' },
  { id: 'videos', label: 'YouTube Videos' },
];

export default function SearchPanel({
  query,
  results,
  isLoading,
  error,
  activeTrackId,
  isPlaying,
  favoriteIds,
  savedSourcePlaylistIds,
  onQueryChange,
  onSubmitSearch,
  onPlayTrack,
  onPlayCollection,
  onQueueCollection,
  onAddToQueue,
  onToggleFavorite,
  onAddToPlaylist,
  onSavePlaylist,
}: SearchPanelProps) {
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [detail, setDetail] = useState<CollectionDetail | null>(null);
  const [loadingPlaylistId, setLoadingPlaylistId] = useState<string | null>(null);
  const [playlistCache, setPlaylistCache] = useState<Record<string, Track[]>>({});

  const ensurePlaylistTracks = async (playlist: PlaylistResult): Promise<Track[]> => {
    if (playlist.tracks.length > 0) return playlist.tracks;
    if (playlistCache[playlist.id]?.length) return playlistCache[playlist.id];
    if (!playlist.externalProvider || !playlist.externalId) return [];

    setLoadingPlaylistId(playlist.id);
    try {
      const res = await fetch(
        `/api/playlist-tracks?provider=${encodeURIComponent(playlist.externalProvider)}&id=${encodeURIComponent(playlist.externalId)}`
      );
      if (!res.ok) return [];
      const data = (await res.json()) as { tracks?: Track[] };
      const fetched = Array.isArray(data.tracks) ? data.tracks : [];
      if (fetched.length > 0) {
        setPlaylistCache((prev) => ({ ...prev, [playlist.id]: fetched }));
      }
      return fetched;
    } catch {
      return [];
    } finally {
      setLoadingPlaylistId(null);
    }
  };

  const handleOpenPlaylist = async (playlist: PlaylistResult) => {
    const tracks = await ensurePlaylistTracks(playlist);
    setDetail({ kind: 'playlist', data: { ...playlist, tracks } });
  };

  const handlePlayPublicPlaylist = async (playlist: PlaylistResult) => {
    const tracks = await ensurePlaylistTracks(playlist);
    if (tracks.length > 0) {
      onPlayCollection(tracks, 0);
    }
  };

  const handleSavePublicPlaylist = async (playlist: PlaylistResult) => {
    const tracks = await ensurePlaylistTracks(playlist);
    onSavePlaylist(playlist, tracks);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDetail(null);
    onSubmitSearch(query);
  };

  if (detail) {
    const title =
      detail.kind === 'artist' ? detail.data.name : detail.data.title;
    const subtitle =
      detail.kind === 'artist'
        ? detail.data.genre || 'Artist'
        : detail.kind === 'album'
          ? `${detail.data.artist}${detail.data.year ? ` · ${detail.data.year}` : ''}`
          : detail.data.curator;
    const tracks =
      detail.kind === 'artist' ? detail.data.topTracks : detail.data.tracks;
    const artwork = detail.data.artwork;
    const listeningTime = formatListeningTime(tracks);

    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={TRANSITION_FAST}
        className="flex flex-col gap-4"
      >
        <button
          type="button"
          onClick={() => setDetail(null)}
          className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#4E5562] dark:text-[#A4ACB8] hover:text-[#181A1F] dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-white/60 dark:bg-[#191B20]/85 border border-black/8 dark:border-white/8">
          <TrackArtwork src={artwork} alt={`${title} cover`} size="lg" />
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-[#16181D] dark:text-[#F4F6F9] truncate">
              {title}
            </h2>
            <p className="text-xs text-[#5E6572] dark:text-[#989FAB] mt-0.5 tabular-nums">
              {subtitle ? `${subtitle} · ` : ''}
              {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
              {listeningTime ? ` · ~${listeningTime}` : ''}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <button
                type="button"
                onClick={() => onPlayCollection(tracks, 0)}
                className="tactile-orange px-4 py-2 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Play All
              </button>
              <button
                type="button"
                onClick={() => onQueueCollection(tracks)}
                className="tactile-key px-3.5 py-2 rounded-xl text-xs font-semibold text-[#23262D] dark:text-[#E5E8EE] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Queue All
              </button>
              {detail.kind === 'playlist' && (
                <button
                  type="button"
                  onClick={() => onSavePlaylist(detail.data, tracks)}
                  aria-label={`Save playlist ${detail.data.title} to my playlists`}
                  className={`tactile-key px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                    savedSourcePlaylistIds.has(detail.data.id)
                      ? 'text-[#EA582A]'
                      : 'text-[#23262D] dark:text-[#E5E8EE]'
                  }`}
                >
                  {savedSourcePlaylistIds.has(detail.data.id) ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <BookmarkPlus className="w-3.5 h-3.5" />
                  )}
                  {savedSourcePlaylistIds.has(detail.data.id) ? 'Saved' : 'Save Playlist'}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {tracks.map((track, idx) => (
            <TrackRow
              key={`${track.id}-${idx}`}
              track={track}
              indexLabel={idx + 1}
              isActive={activeTrackId === track.id}
              isPlaying={isPlaying}
              isFavorite={favoriteIds.has(track.id)}
              onPlay={() => onPlayCollection(tracks, idx)}
              onAddToQueue={onAddToQueue}
              onToggleFavorite={onToggleFavorite}
              onAddToPlaylist={onAddToPlaylist}
            />
          ))}
        </div>
      </motion.div>
    );
  }

  const showSongs = filter === 'all' || filter === 'songs';
  const showArtists = filter === 'all' || filter === 'artists';
  const showAlbums = filter === 'all' || filter === 'albums';
  const showPlaylists = filter === 'all' || filter === 'playlists';
  const showVideos = filter === 'all' || filter === 'videos';

  return (
    <div className="flex flex-col gap-4">
      {/* Tactile Recessed Search Input */}
      <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <label htmlFor="deck-search-input" className="sr-only">
            Search songs, artists, albums, Spotify playlists, or YouTube videos
          </label>
          <Search
            className="w-4 h-4 text-[#6A717E] dark:text-[#8E95A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="deck-search-input"
            type="text"
            role="searchbox"
            enterKeyHint="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search songs, artists, YouTube, or Spotify URL..."
            className="w-full h-11 pl-10 pr-9 rounded-xl surface-recessed text-sm text-[#16181D] dark:text-[#F4F6F9] placeholder:text-[#6C7380] dark:placeholder:text-[#7E8694] focus:outline-2 focus:outline-[#EA582A]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                onSubmitSearch('');
              }}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-[#6A717E] hover:text-[#16181D] dark:hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          type="submit"
          aria-label="Search music"
          className="tactile-orange h-11 px-4 rounded-xl text-xs font-semibold text-white whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-[#EA582A]"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            'Search'
          )}
        </button>
      </form>

      {/* Segmented Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter search results"
        className="flex flex-wrap items-center gap-1.5 pb-1"
      >
        {FILTER_TABS.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'text-white'
                  : 'bg-black/5 dark:bg-white/6 text-[#4D5460] dark:text-[#A4ACB8] hover:text-[#16181D] dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="active-search-filter"
                  transition={SPRING_SNAPPY}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-lg bg-[#181A1F] dark:bg-[#EA582A] shadow-sm"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Optional Spotify Routing Banner */}
      {results.spotifyNotice && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#EA582A]/10 border border-[#EA582A]/30 text-xs text-[#9E3512] dark:text-[#F89C7B]">
          {results.spotifyNotice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Grouped Results Sections */}
      <div className="flex flex-col gap-6">
        {/* SONGS */}
        {showSongs && results.songs.length > 0 && (
          <section aria-label="Songs">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-bold tracking-wide uppercase text-[#565D6A] dark:text-[#98A0AD]">
                Songs
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-[#767D8A]">
                {results.songs.length} results
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {(filter === 'all' ? results.songs.slice(0, 4) : results.songs).map(
                (track) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    isActive={activeTrackId === track.id}
                    isPlaying={isPlaying}
                    isFavorite={favoriteIds.has(track.id)}
                    onPlay={onPlayTrack}
                    onAddToQueue={onAddToQueue}
                    onToggleFavorite={onToggleFavorite}
                    onAddToPlaylist={onAddToPlaylist}
                  />
                )
              )}
            </div>
          </section>
        )}

        {/* SPOTIFY PLAYLISTS */}
        {showPlaylists && results.playlists.length > 0 && (
          <section aria-label="Spotify Playlists">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-bold tracking-wide uppercase text-[#565D6A] dark:text-[#98A0AD]">
                Spotify Playlists
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-[#767D8A]">
                {results.playlists.length} lists
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {results.playlists.map((playlist) => {
                const isLoadingPl = loadingPlaylistId === playlist.id;
                const count =
                  playlistCache[playlist.id]?.length ||
                  playlist.tracks.length ||
                  playlist.trackCount ||
                  0;
                return (
                  <div
                    key={playlist.id}
                    className="p-3 rounded-xl bg-white/55 dark:bg-[#191B20]/80 border border-black/8 dark:border-white/8 flex items-center gap-3 hover:bg-white/85 dark:hover:bg-[#22252C] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => void handleOpenPlaylist(playlist)}
                      aria-label={`Open playlist ${playlist.title}`}
                      className="shrink-0 focus-visible:outline-2 focus-visible:outline-[#EA582A] rounded-xl"
                    >
                      <TrackArtwork
                        src={playlist.artwork}
                        alt={`${playlist.title} cover`}
                        size="md"
                      />
                    </button>
                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => void handleOpenPlaylist(playlist)}
                        className="text-left block w-full focus-visible:outline-2 focus-visible:outline-[#EA582A] rounded"
                      >
                        <p className="text-sm font-semibold text-[#16181D] dark:text-[#F4F6F9] truncate">
                          {playlist.title}
                        </p>
                        <p className="text-xs text-[#616875] dark:text-[#969DA9] truncate">
                          {[
                            playlist.ownerName ? `by ${playlist.ownerName}` : null,
                            count > 0
                              ? `${count} ${count === 1 ? 'track' : 'tracks'}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Playlist'}
                        </p>
                      </button>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <button
                          type="button"
                          disabled={isLoadingPl}
                          onClick={() => void handlePlayPublicPlaylist(playlist)}
                          aria-label={`Play playlist ${playlist.title}`}
                          className="tactile-orange px-2.5 py-1 rounded-lg text-[11px] font-semibold text-white inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-60"
                        >
                          {isLoadingPl ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Play className="w-3 h-3 fill-current" />
                          )}
                          {isLoadingPl ? 'Loading...' : 'Play'}
                        </button>
                        <button
                          type="button"
                          disabled={isLoadingPl}
                          onClick={() => void handleOpenPlaylist(playlist)}
                          className="tactile-key px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#2A2D34] dark:text-[#D9DEE7] inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-60"
                        >
                          <ListMusic className="w-3 h-3" />
                          Tracks
                        </button>
                        <button
                          type="button"
                          disabled={isLoadingPl}
                          onClick={() => void handleSavePublicPlaylist(playlist)}
                          aria-label={`Save playlist ${playlist.title} to my playlists`}
                          className={`tactile-key px-2.5 py-1 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-60 ${
                            savedSourcePlaylistIds.has(playlist.id)
                              ? 'text-[#EA582A]'
                              : 'text-[#2A2D34] dark:text-[#D9DEE7]'
                          }`}
                        >
                          {savedSourcePlaylistIds.has(playlist.id) ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <BookmarkPlus className="w-3 h-3" />
                          )}
                          {savedSourcePlaylistIds.has(playlist.id) ? 'Saved' : 'Save'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* YOUTUBE VIDEOS */}
        {showVideos && results.videos.length > 0 && (
          <section aria-label="YouTube Videos">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-bold tracking-wide uppercase text-[#565D6A] dark:text-[#98A0AD] flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-[#EA582A]" aria-hidden="true" />
                YouTube Videos
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-[#767D8A]">
                {results.videos.length} videos
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {(filter === 'all' ? results.videos.slice(0, 4) : results.videos).map(
                (video) => (
                  <TrackRow
                    key={`vid-${video.id}`}
                    track={video}
                    isActive={activeTrackId === video.id}
                    isPlaying={isPlaying}
                    isFavorite={favoriteIds.has(video.id)}
                    onPlay={onPlayTrack}
                    onAddToQueue={onAddToQueue}
                    onToggleFavorite={onToggleFavorite}
                    onAddToPlaylist={onAddToPlaylist}
                  />
                )
              )}
            </div>
          </section>
        )}

        {/* ARTISTS */}
        {showArtists && results.artists.length > 0 && (
          <section aria-label="Artists">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-bold tracking-wide uppercase text-[#565D6A] dark:text-[#98A0AD] flex items-center gap-1.5">
                <UserRound className="w-3.5 h-3.5" aria-hidden="true" />
                Artists
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-[#767D8A]">
                {results.artists.length}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {results.artists.map((artist) => (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() => setDetail({ kind: 'artist', data: artist })}
                  className="p-3 rounded-xl bg-white/55 dark:bg-[#191B20]/80 border border-black/8 dark:border-white/8 hover:bg-white/85 dark:hover:bg-[#22252C] transition-colors flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#EA582A]"
                >
                  <TrackArtwork
                    src={artist.artwork}
                    alt={`${artist.name} portrait`}
                    size="sm"
                    className="rounded-full"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#16181D] dark:text-[#F4F6F9] truncate">
                      {artist.name}
                    </p>
                    <p className="text-xs text-[#616875] dark:text-[#969DA9] truncate">
                      {artist.genre || 'Artist'} · {artist.topTracks.length} top tracks
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ALBUMS */}
        {showAlbums && results.albums.length > 0 && (
          <section aria-label="Albums">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-bold tracking-wide uppercase text-[#565D6A] dark:text-[#98A0AD] flex items-center gap-1.5">
                <Disc3 className="w-3.5 h-3.5" aria-hidden="true" />
                Albums
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-[#767D8A]">
                {results.albums.length}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {results.albums.map((album) => (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => setDetail({ kind: 'album', data: album })}
                  className="p-3 rounded-xl bg-white/55 dark:bg-[#191B20]/80 border border-black/8 dark:border-white/8 hover:bg-white/85 dark:hover:bg-[#22252C] transition-colors flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#EA582A]"
                >
                  <TrackArtwork
                    src={album.artwork}
                    alt={`${album.title} album cover`}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#16181D] dark:text-[#F4F6F9] truncate">
                      {album.title}
                    </p>
                    <p className="text-xs text-[#616875] dark:text-[#969DA9] truncate">
                      {album.artist}
                      {album.year ? ` · ${album.year}` : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
