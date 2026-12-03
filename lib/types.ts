import type { CoverBuilderConfig } from './playlist-cover';

export type TrackSource = 'youtube' | 'spotify-routed' | 'catalog';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  duration: number; // seconds
  artwork?: string;
  youtubeId?: string;
  source: TrackSource;
  spotifyId?: string;
  channel?: string;
  /** Unique instance key when queued multiple times */
  queueItemId?: string;
}

export interface ArtistResult {
  id: string;
  name: string;
  genre?: string;
  artwork?: string;
  topTracks: Track[];
}

export interface AlbumResult {
  id: string;
  title: string;
  artist: string;
  year?: string;
  artwork?: string;
  tracks: Track[];
}

export interface PlaylistResult {
  id: string;
  title: string;
  curator: string;
  ownerName?: string;
  description?: string;
  artwork?: string;
  source: 'spotify' | 'youtube';
  spotifyUrl?: string;
  externalProvider?: 'spotify-embed' | 'spotify-api' | 'community-user';
  externalId?: string;
  trackCount?: number;
  tracks: Track[];
}

export interface SearchResults {
  query: string;
  songs: Track[];
  artists: ArtistResult[];
  albums: AlbumResult[];
  playlists: PlaylistResult[];
  videos: Track[];
  spotifyNotice?: string;
}

export interface PlaylistCover {
  type: 'builder' | 'custom-image' | 'gradient' | 'track-artwork';
  /** Full interactive square cover builder configuration (persisted in IndexedDB) */
  builder?: CoverBuilderConfig;
  /** Resized data URL (stored in IndexedDB) or safe HTTPS image URL */
  imageUrl?: string;
  /** Preset gradient cover ID when type === 'gradient' */
  gradientId?: string;
  /** Optional playful emoji stamp layered on gradient cover */
  emoji?: string;
}

export interface UserPlaylist {
  id: string;
  name: string;
  createdAt: number;
  tracks: Track[];
  cover?: PlaylistCover;
  /** Set when imported/saved from a Spotify or search playlist */
  sourcePlaylistId?: string;
}

export type RepeatMode = 'off' | 'all' | 'one';
export type DeckTheme = 'silver' | 'obsidian';
export type ScreenMode = 'cassette' | 'video' | 'lyrics';
export type RightTab = 'search' | 'queue' | 'playlists' | 'favorites';

export interface PlayerState {
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  repeatMode: RepeatMode;
  isShuffled: boolean;
  volume: number; // 0 to 100
  isMuted: boolean;
  /** Incrementing token to force reload even when replaying same index (repeat-one or restart) */
  playbackNonce: number;
}
