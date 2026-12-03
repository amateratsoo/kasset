import {
  CATALOG_ALBUMS,
  CATALOG_ARTISTS,
  CATALOG_SPOTIFY_PLAYLISTS,
  CATALOG_TRACKS,
} from './catalog';
import type {
  AlbumResult,
  ArtistResult,
  PlaylistResult,
  SearchResults,
  Track,
} from './types';
import {
  isValidYoutubeId,
  normalizeSearchQuery,
  parseSpotifyUrl,
  sanitizeArtworkUrl,
} from './url-validation';

const YT_RESOLVE_CACHE = new Map<string, Track | null>();
const MAX_CACHE_ENTRIES = 250;

let spotifyTokenCache: { token: string; expiresAt: number } | null = null;

// Real public Spotify playlists indexed by keywords for instant live embed fetching
const PUBLIC_SPOTIFY_DIRECTORY: Array<{
  spotifyId: string;
  title: string;
  ownerName: string;
  keywords: string[];
}> = [
  {
    spotifyId: '37i9dQZF1DXcBWIGoYBM5M',
    title: "Today's Top Hits",
    ownerName: 'Spotify',
    keywords: ['pop', 'hits', 'top', 'chart', 'trending', 'radio', 'mainstream'],
  },
  {
    spotifyId: '37i9dQZF1DWWQRwui0ExPn',
    title: 'lofi beats',
    ownerName: 'Spotify',
    keywords: ['lofi', 'lo-fi', 'study', 'beats', 'chill', 'focus', 'nujabes', 'ambient', 'rain'],
  },
  {
    spotifyId: '37i9dQZF1DX0XUsuxWHRQd',
    title: 'RapCaviar',
    ownerName: 'Spotify',
    keywords: ['rap', 'hip hop', 'hip-hop', 'tyler', 'mac miller', 'kendrick', 'trap', 'drake'],
  },
  {
    spotifyId: '37i9dQZF1DX4WYpdgoIcn6',
    title: 'Chill Hits',
    ownerName: 'Spotify',
    keywords: ['chill', 'relax', 'evening', 'night', 'frank ocean', 'sza', 'vibes', 'drive'],
  },
  {
    spotifyId: '37i9dQZF1DX2Nc3B70tvx0',
    title: 'Ultimate Indie',
    ownerName: 'Spotify',
    keywords: ['indie', 'tame impala', 'alternative', 'men i trust', 'khruangbin', 'parcels', 'bedroom'],
  },
  {
    spotifyId: '37i9dQZF1DWXRqgorJj26U',
    title: 'Rock Classics',
    ownerName: 'Spotify',
    keywords: ['rock', 'classic', 'guitar', 'radiohead', '90s', '80s', '70s', 'queen'],
  },
  {
    spotifyId: '37i9dQZF1DX4dyzvuaRJ0n',
    title: 'mint',
    ownerName: 'Spotify',
    keywords: ['electronic', 'dance', 'house', 'daft punk', 'edm', 'synth', 'club', 'techno'],
  },
  {
    spotifyId: '37i9dQZF1DX0SM0LYsmbMT',
    title: 'Jazz Vibes',
    ownerName: 'Spotify',
    keywords: ['jazz', 'vinyl', 'coffee', 'lounge', 'instrumental', 'soul', 'smooth'],
  },
  {
    spotifyId: '37i9dQZF1DXbTxeAdrVG2l',
    title: 'All Out 90s',
    ownerName: 'Spotify',
    keywords: ['90s', 'retro', 'throwback', 'nostalgia', 'old school', 'portishead', 'classic'],
  },
];

function parseDurationLabel(label?: string): number {
  if (!label || typeof label !== 'string') return 210;
  const parts = label
    .trim()
    .split(':')
    .map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => !Number.isFinite(n))) return 210;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 210;
}

async function fetchWithTimeout(
  url: string,
  timeoutMs = 3800,
  headers?: Record<string, string>,
  init?: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        ...headers,
      },
      cache: 'no-store',
    });
  } finally {
    clearTimeout(timer);
  }
}

interface RawYtVideo {
  videoId: string;
  title: string;
  channel: string;
  duration: number;
  thumbnail: string;
}

function extractYtVideosFromInitialData(data: unknown, limit = 10): RawYtVideo[] {
  const results: RawYtVideo[] = [];
  const seen = new Set<string>();

  function walk(node: unknown, depth = 0) {
    if (!node || typeof node !== 'object' || depth > 14 || results.length >= limit) {
      return;
    }

    if (Array.isArray(node)) {
      for (const item of node) {
        if (results.length >= limit) break;
        walk(item, depth + 1);
      }
      return;
    }

    const record = node as Record<string, unknown>;
    const vr = record.videoRenderer as Record<string, unknown> | undefined;
    if (vr && typeof vr === 'object') {
      const videoId = vr.videoId;
      if (isValidYoutubeId(videoId) && !seen.has(videoId)) {
        const titleObj = vr.title as { runs?: Array<{ text?: string }>; simpleText?: string } | undefined;
        const title =
          titleObj?.runs?.map((r) => r.text ?? '').join('').trim() ||
          titleObj?.simpleText?.trim() ||
          '';

        const ownerObj = vr.ownerText as { runs?: Array<{ text?: string }> } | undefined;
        const longByline = vr.longBylineText as { runs?: Array<{ text?: string }> } | undefined;
        const channel =
          ownerObj?.runs?.[0]?.text?.trim() ||
          longByline?.runs?.[0]?.text?.trim() ||
          'YouTube';

        const lengthObj = vr.lengthText as { simpleText?: string } | undefined;
        const duration = parseDurationLabel(lengthObj?.simpleText);

        if (title) {
          seen.add(videoId);
          results.push({
            videoId,
            title,
            channel,
            duration,
            thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          });
        }
      }
      return;
    }

    for (const val of Object.values(record)) {
      if (results.length >= limit) break;
      if (val && typeof val === 'object') {
        walk(val, depth + 1);
      }
    }
  }

  walk(data);
  return results;
}

/**
 * Searches YouTube public results page and parses ytInitialData safely.
 */
export async function searchYouTubeRaw(query: string, limit = 8): Promise<RawYtVideo[]> {
  const clean = normalizeSearchQuery(query);
  if (!clean) return [];

  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(clean)}`;
    const res = await fetchWithTimeout(url, 3800);
    if (!res.ok) return [];
    const html = await res.text();

    const marker = 'var ytInitialData = ';
    const startIdx = html.indexOf(marker);
    if (startIdx === -1) return [];

    const jsonStart = startIdx + marker.length;
    const endIdx = html.indexOf(';</script>', jsonStart);
    if (endIdx === -1) return [];

    const jsonStr = html.slice(jsonStart, endIdx);
    const parsed = JSON.parse(jsonStr);
    return extractYtVideosFromInitialData(parsed, limit);
  } catch {
    return [];
  }
}

/**
 * Resolves a song (title + artist) to its best matching full-length YouTube video.
 * Never returns Spotify 30-second previews.
 */
export async function resolveTrackToYouTube(
  title: string,
  artist: string
): Promise<Track | null> {
  const cleanTitle = normalizeSearchQuery(title);
  const cleanArtist = normalizeSearchQuery(artist);
  if (!cleanTitle) return null;

  const cacheKey = `${cleanArtist.toLowerCase()}::${cleanTitle.toLowerCase()}`;
  if (YT_RESOLVE_CACHE.has(cacheKey)) {
    return YT_RESOLVE_CACHE.get(cacheKey) ?? null;
  }

  const localHit = CATALOG_TRACKS.find(
    (t) =>
      t.title.toLowerCase() === cleanTitle.toLowerCase() &&
      (!cleanArtist || t.artist.toLowerCase().includes(cleanArtist.toLowerCase().split(' ')[0]))
  );
  if (localHit && localHit.youtubeId) {
    YT_RESOLVE_CACHE.set(cacheKey, localHit);
    return localHit;
  }

  const searchQuery = cleanArtist
    ? `${cleanArtist} ${cleanTitle} official audio`
    : `${cleanTitle} official audio`;
  const candidates = await searchYouTubeRaw(searchQuery, 6);

  const scored = candidates
    .filter((c) => c.duration >= 45 && c.duration <= 900)
    .map((c) => {
      const lowerTitle = c.title.toLowerCase();
      const lowerChannel = c.channel.toLowerCase();
      let score = 0;
      if (lowerTitle.includes(cleanTitle.toLowerCase())) score += 4;
      if (
        cleanArtist &&
        (lowerTitle.includes(cleanArtist.toLowerCase()) ||
          lowerChannel.includes(cleanArtist.toLowerCase()))
      ) {
        score += 3;
      }
      if (lowerTitle.includes('official audio') || lowerChannel.includes('topic')) score += 3;
      if (lowerTitle.includes('official video') || lowerChannel.includes('vevo')) score += 2;
      if (
        lowerTitle.includes('live') ||
        lowerTitle.includes('cover') ||
        lowerTitle.includes('remix')
      ) {
        score -= 1;
      }
      return { c, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0]?.c ?? candidates[0];
  if (!best) return null;

  const resolved: Track = {
    id: `yt-${best.videoId}`,
    title: cleanTitle,
    artist: cleanArtist || best.channel,
    duration: best.duration,
    youtubeId: best.videoId,
    artwork: best.thumbnail,
    source: 'spotify-routed',
    channel: best.channel,
  };

  if (YT_RESOLVE_CACHE.size >= MAX_CACHE_ENTRIES) {
    const firstKey = YT_RESOLVE_CACHE.keys().next().value;
    if (firstKey) YT_RESOLVE_CACHE.delete(firstKey);
  }
  YT_RESOLVE_CACHE.set(cacheKey, resolved);

  return resolved;
}

// --- Optional Official Spotify Web API (when SPOTIFY_CLIENT_ID & SPOTIFY_CLIENT_SECRET are set) ---

async function getSpotifyAppAccessToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  if (spotifyTokenCache && Date.now() < spotifyTokenCache.expiresAt - 30_000) {
    return spotifyTokenCache.token;
  }

  try {
    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const res = await fetchWithTimeout(
      'https://accounts.spotify.com/api/token',
      3500,
      {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      {
        method: 'POST',
        body: 'grant_type=client_credentials',
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!json.access_token) return null;
    spotifyTokenCache = {
      token: json.access_token,
      expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
    };
    return spotifyTokenCache.token;
  } catch {
    return null;
  }
}

async function searchOfficialSpotifyPlaylists(query: string): Promise<PlaylistResult[]> {
  const token = await getSpotifyAppAccessToken();
  if (!token) return [];

  try {
    const res = await fetchWithTimeout(
      `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=playlist&limit=6`,
      3500,
      { Authorization: `Bearer ${token}` }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      playlists?: {
        items?: Array<{
          id?: string;
          name?: string;
          description?: string;
          owner?: { display_name?: string; id?: string };
          images?: Array<{ url?: string }>;
          tracks?: { total?: number };
          external_urls?: { spotify?: string };
        } | null>;
      };
    };

    const items = (data.playlists?.items ?? []).filter(
      (item): item is NonNullable<typeof item> => Boolean(item && item.id && item.name)
    );

    return items.map((pl) => {
      const owner = pl.owner?.display_name || pl.owner?.id || 'Spotify User';
      return {
        id: `sp-api-${pl.id}`,
        title: pl.name!,
        ownerName: owner,
        curator: `by ${owner}`,
        description: pl.description || '',
        artwork: sanitizeArtworkUrl(pl.images?.[0]?.url),
        source: 'spotify' as const,
        spotifyUrl: pl.external_urls?.spotify,
        externalProvider: 'spotify-api' as const,
        externalId: pl.id!,
        trackCount: pl.tracks?.total ?? 0,
        tracks: [],
      };
    });
  } catch {
    return [];
  }
}

async function fetchOfficialSpotifyPlaylistTracks(spotifyId: string): Promise<Track[]> {
  if (!/^[a-zA-Z0-9]{22}$/.test(spotifyId)) return [];
  const token = await getSpotifyAppAccessToken();
  if (!token) {
    const embed = await fetchSpotifyEmbedPlaylist(
      `https://open.spotify.com/playlist/${spotifyId}`
    );
    return embed?.tracks ?? [];
  }

  try {
    const res = await fetchWithTimeout(
      `https://api.spotify.com/v1/playlists/${spotifyId}/tracks?limit=30`,
      4000,
      { Authorization: `Bearer ${token}` }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      items?: Array<{
        track?: {
          id?: string;
          name?: string;
          duration_ms?: number;
          artists?: Array<{ name?: string }>;
          album?: { name?: string; images?: Array<{ url?: string }> };
        } | null;
      }>;
    };

    const tracks: Track[] = [];
    for (const entry of json.items ?? []) {
      const tr = entry.track;
      if (!tr?.name) continue;
      const artist =
        (tr.artists ?? [])
          .map((a) => a.name)
          .filter(Boolean)
          .join(', ') || 'Unknown Artist';
      // NEVER use tr.preview_url — always route to YouTube
      tracks.push({
        id: `sp-trk-${tr.id ?? `${artist}-${tr.name}`}`,
        title: tr.name,
        artist,
        album: tr.album?.name,
        duration: tr.duration_ms ? Math.round(tr.duration_ms / 1000) : 210,
        artwork: sanitizeArtworkUrl(tr.album?.images?.[0]?.url),
        source: 'spotify-routed',
        spotifyId: tr.id,
      });
    }
    return tracks;
  } catch {
    return [];
  }
}

// --- Live Public User Playlists Search (zero-config fallback + Spotify public embed directory) ---

interface DeezerPlaylistItem {
  id?: number;
  title?: string;
  nb_tracks?: number;
  picture_medium?: string;
  picture_big?: string;
  user?: { name?: string };
}

async function searchCommunityUserPlaylists(query: string): Promise<PlaylistResult[]> {
  try {
    const res = await fetchWithTimeout(
      `https://api.deezer.com/search/playlist?q=${encodeURIComponent(query)}&limit=6`,
      3200
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: DeezerPlaylistItem[] };
    const items = Array.isArray(json.data) ? json.data : [];

    return items
      .filter((p) => p.id && p.title && (p.nb_tracks ?? 0) > 0)
      .slice(0, 4)
      .map((p) => {
        const owner = p.user?.name?.trim() || 'Community Curator';
        return {
          id: `usr-pl-${p.id}`,
          title: p.title!,
          ownerName: owner,
          curator: `by ${owner}`,
          description: '',
          artwork: sanitizeArtworkUrl(p.picture_big || p.picture_medium),
          source: 'spotify' as const,
          externalProvider: 'community-user' as const,
          externalId: String(p.id),
          trackCount: p.nb_tracks ?? 0,
          tracks: [],
        };
      });
  } catch {
    return [];
  }
}

async function fetchCommunityPlaylistTracks(numericId: string): Promise<Track[]> {
  if (!/^\d{1,20}$/.test(numericId)) return [];
  try {
    const res = await fetchWithTimeout(
      `https://api.deezer.com/playlist/${numericId}/tracks?limit=25`,
      3800
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: Array<{
        id?: number;
        title?: string;
        duration?: number;
        artist?: { name?: string };
        album?: { title?: string; cover_medium?: string; cover_big?: string };
      }>;
    };

    const rawTracks: Track[] = (json.data ?? [])
      .filter((t) => Boolean(t.title && t.artist?.name))
      .map((t, idx) => ({
        id: `usr-trk-${numericId}-${t.id ?? idx}`,
        title: t.title!,
        artist: t.artist!.name!,
        album: t.album?.title,
        duration: typeof t.duration === 'number' && t.duration > 0 ? t.duration : 210,
        artwork: sanitizeArtworkUrl(t.album?.cover_big || t.album?.cover_medium),
        // NEVER use 30s preview URL; always resolve to YouTube
        source: 'spotify-routed' as const,
      }));

    // Pre-resolve the first 2 tracks immediately so pressing Play starts instantly
    const resolvedHead = await Promise.all(
      rawTracks.slice(0, 2).map(async (t) => {
        const yt = await resolveTrackToYouTube(t.title, t.artist);
        return yt
          ? {
              ...t,
              youtubeId: yt.youtubeId,
              artwork: t.artwork || yt.artwork,
              duration: yt.duration || t.duration,
            }
          : t;
      })
    );

    return [...resolvedHead, ...rawTracks.slice(2)];
  } catch {
    return [];
  }
}

/**
 * Fetches track list from a validated public Spotify embed URL (open.spotify.com only)
 * and prepares tracks for YouTube playback (never using Spotify 30s audio previews).
 */
export async function fetchSpotifyEmbedPlaylist(rawUrl: string): Promise<PlaylistResult | null> {
  const parsed = parseSpotifyUrl(rawUrl);
  if (!parsed) return null;

  try {
    const res = await fetchWithTimeout(parsed.embedUrl, 4000);
    if (!res.ok) return null;
    const html = await res.text();

    const nextDataMatch = html.match(
      /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/
    );
    if (!nextDataMatch) return null;

    const data = JSON.parse(nextDataMatch[1]);
    const entity = data?.props?.pageProps?.state?.data?.entity;
    if (!entity || typeof entity !== 'object') return null;

    const title = typeof entity.name === 'string' ? entity.name : 'Spotify Collection';
    const ownerName =
      typeof entity.subtitle === 'string' && entity.subtitle
        ? entity.subtitle
        : 'Spotify';
    const curator = `by ${ownerName}`;
    const coverArt = sanitizeArtworkUrl(
      entity.coverArt?.sources?.[0]?.url || entity.visualIdentity?.image?.[0]?.url
    );

    const rawTrackList = Array.isArray(entity.trackList) ? entity.trackList : [];
    const tracks: Track[] = [];

    if (parsed.type === 'track' && entity.name) {
      const artistName = Array.isArray(entity.artists)
        ? entity.artists.map((a: { name?: string }) => a.name).filter(Boolean).join(', ')
        : entity.subtitle || 'Artist';
      tracks.push({
        id: `sp-trk-${parsed.id}`,
        title: String(entity.name),
        artist: String(artistName),
        duration: typeof entity.duration === 'number' ? Math.round(entity.duration / 1000) : 210,
        artwork: coverArt,
        source: 'spotify-routed',
        spotifyId: parsed.id,
      });
    } else {
      for (let i = 0; i < Math.min(rawTrackList.length, 30); i += 1) {
        const item = rawTrackList[i];
        if (!item?.title) continue;
        tracks.push({
          id: `sp-${parsed.id}-${i}`,
          title: String(item.title),
          artist: String(item.subtitle || 'Unknown Artist'),
          duration: typeof item.duration === 'number' ? Math.round(item.duration / 1000) : 210,
          artwork: coverArt,
          source: 'spotify-routed',
          spotifyId: typeof item.uri === 'string' ? item.uri : undefined,
        });
      }
    }

    if (tracks.length === 0) return null;

    const firstResolved = await Promise.all(
      tracks.slice(0, 2).map(async (t) => {
        const yt = await resolveTrackToYouTube(t.title, t.artist);
        return yt
          ? {
              ...t,
              youtubeId: yt.youtubeId,
              artwork: t.artwork || yt.artwork,
              duration: yt.duration || t.duration,
            }
          : t;
      })
    );

    return {
      id: `sp-url-${parsed.id}`,
      title,
      ownerName,
      curator,
      description: '',
      artwork: coverArt || firstResolved[0]?.artwork,
      source: 'spotify',
      spotifyUrl: parsed.canonicalUrl,
      externalProvider: 'spotify-embed',
      externalId: parsed.id,
      trackCount: tracks.length,
      tracks: [...firstResolved, ...tracks.slice(2)],
    };
  } catch {
    return null;
  }
}

export async function fetchPlaylistTracksBySource(
  provider: 'spotify-embed' | 'spotify-api' | 'community-user',
  externalId: string
): Promise<Track[]> {
  if (provider === 'spotify-embed') {
    if (!/^[a-zA-Z0-9]{22}$/.test(externalId)) return [];
    const playlist = await fetchSpotifyEmbedPlaylist(
      `https://open.spotify.com/playlist/${externalId}`
    );
    return playlist?.tracks ?? [];
  }
  if (provider === 'spotify-api') {
    return fetchOfficialSpotifyPlaylistTracks(externalId);
  }
  if (provider === 'community-user') {
    return fetchCommunityPlaylistTracks(externalId);
  }
  return [];
}

interface ITunesItem {
  trackId?: number;
  collectionId?: number;
  artistId?: number;
  trackName?: string;
  collectionName?: string;
  artistName?: string;
  artworkUrl100?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
  releaseDate?: string;
}

async function searchITunesMetadata(query: string): Promise<{
  songs: Track[];
  artists: ArtistResult[];
  albums: AlbumResult[];
}> {
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=14`;
    const res = await fetchWithTimeout(url, 3200);
    if (!res.ok) return { songs: [], artists: [], albums: [] };

    const json = (await res.json()) as { results?: ITunesItem[] };
    const items = Array.isArray(json.results) ? json.results : [];

    const songs: Track[] = [];
    const seenSongIds = new Set<string>();
    const artistMap = new Map<string, ArtistResult>();
    const albumMap = new Map<string, AlbumResult>();

    for (const item of items) {
      if (!item.trackName || !item.artistName) continue;
      const hiResArt = sanitizeArtworkUrl(
        item.artworkUrl100?.replace('100x100bb', '400x400bb')
      );

      const songId = `song-${item.trackId ?? `${item.artistName.toLowerCase()}-${item.trackName.toLowerCase()}`}`;
      const track: Track = {
        id: songId,
        title: item.trackName,
        artist: item.artistName,
        album: item.collectionName,
        duration: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 210,
        artwork: hiResArt,
        source: 'spotify-routed',
      };

      if (!seenSongIds.has(songId) && songs.length < 8) {
        seenSongIds.add(songId);
        songs.push(track);
      }

      const artistId = `art-${item.artistId ?? item.artistName.toLowerCase()}`;
      if (!artistMap.has(artistId) && artistMap.size < 5) {
        artistMap.set(artistId, {
          id: artistId,
          name: item.artistName,
          genre: item.primaryGenreName || 'Music',
          artwork: hiResArt,
          topTracks: [track],
        });
      } else {
        const existingArtist = artistMap.get(artistId);
        if (
          existingArtist &&
          existingArtist.topTracks.length < 5 &&
          !existingArtist.topTracks.some((t) => t.id === track.id)
        ) {
          existingArtist.topTracks.push(track);
        }
      }

      if (item.collectionName) {
        const albumId = `alb-${item.collectionId ?? `${item.artistName.toLowerCase()}::${item.collectionName.toLowerCase()}`}`;
        if (!albumMap.has(albumId) && albumMap.size < 5) {
          albumMap.set(albumId, {
            id: albumId,
            title: item.collectionName,
            artist: item.artistName,
            year: item.releaseDate ? item.releaseDate.slice(0, 4) : undefined,
            artwork: hiResArt,
            tracks: [track],
          });
        } else {
          const existingAlbum = albumMap.get(albumId);
          if (
            existingAlbum &&
            existingAlbum.tracks.length < 8 &&
            !existingAlbum.tracks.some((t) => t.id === track.id)
          ) {
            existingAlbum.tracks.push(track);
          }
        }
      }
    }

    return {
      songs,
      artists: Array.from(artistMap.values()),
      albums: Array.from(albumMap.values()),
    };
  } catch {
    return { songs: [], artists: [], albums: [] };
  }
}

function filterCatalogResults(query: string): SearchResults {
  const q = query.toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);

  const matches = (text: string) =>
    terms.length === 0 || terms.every((term) => text.toLowerCase().includes(term));

  const matchedTracks = CATALOG_TRACKS.filter((t) =>
    matches(`${t.title} ${t.artist} ${t.album ?? ''}`)
  );
  const matchedArtists = CATALOG_ARTISTS.filter((a) =>
    matches(`${a.name} ${a.genre ?? ''}`)
  );
  const matchedAlbums = CATALOG_ALBUMS.filter((a) =>
    matches(`${a.title} ${a.artist}`)
  );
  const matchedPlaylists = CATALOG_SPOTIFY_PLAYLISTS.filter((p) =>
    matches(`${p.title} ${p.description ?? ''} ${p.tracks.map((t) => `${t.title} ${t.artist}`).join(' ')}`)
  );

  return {
    query,
    songs: matchedTracks.length > 0 ? matchedTracks : CATALOG_TRACKS.slice(0, 6),
    artists: matchedArtists.length > 0 ? matchedArtists : CATALOG_ARTISTS.slice(0, 4),
    albums: matchedAlbums.length > 0 ? matchedAlbums : CATALOG_ALBUMS.slice(0, 4),
    playlists: matchedPlaylists.length > 0 ? matchedPlaylists : CATALOG_SPOTIFY_PLAYLISTS,
    videos: matchedTracks.length > 0 ? matchedTracks : CATALOG_TRACKS.slice(0, 6),
  };
}

/**
 * Main unified search returning grouped Songs, Artists, Albums, Public Spotify & User Playlists, and YouTube Videos.
 */
export async function performUnifiedSearch(rawQuery: string): Promise<SearchResults> {
  const query = normalizeSearchQuery(rawQuery);
  if (!query) {
    return filterCatalogResults('');
  }

  // Handle pasted public Spotify playlist / album / track URL directly
  const spotifyUrl = parseSpotifyUrl(query);
  if (spotifyUrl) {
    const imported = await fetchSpotifyEmbedPlaylist(query);
    if (imported) {
      return {
        query,
        songs: imported.tracks,
        artists: [],
        albums: [],
        playlists: [imported],
        videos: imported.tracks.filter((t) => Boolean(t.youtubeId)),
        spotifyNotice: `Loaded "${imported.title}" (${imported.tracks.length} tracks).`,
      };
    }
    return {
      ...filterCatalogResults(''),
      query,
      spotifyNotice:
        'Could not load that Spotify link directly (make sure the playlist is public). Showing curated playlists instead.',
    };
  }

  // Find matching public Spotify directory playlists to live-fetch via embed
  const lowerQuery = query.toLowerCase();
  const matchedSpotifyDir = PUBLIC_SPOTIFY_DIRECTORY.filter(
    (entry) =>
      entry.title.toLowerCase().includes(lowerQuery) ||
      entry.keywords.some((kw) => lowerQuery.includes(kw) || kw.includes(lowerQuery))
  ).slice(0, 2);

  // Run live YouTube, iTunes, official Spotify API (if configured), public user playlists, and matched Spotify embeds in parallel
  const [ytRaw, itunes, officialSpotifyPlaylists, communityUserPlaylists, liveSpotifyEmbeds] =
    await Promise.all([
      searchYouTubeRaw(query, 8),
      searchITunesMetadata(query),
      searchOfficialSpotifyPlaylists(query),
      searchCommunityUserPlaylists(query),
      Promise.all(
        matchedSpotifyDir.map((entry) =>
          fetchSpotifyEmbedPlaylist(`https://open.spotify.com/playlist/${entry.spotifyId}`)
        )
      ),
    ]);

  const videos: Track[] = ytRaw
    .map((v) => ({
      id: `yt-${v.videoId}`,
      title: v.title,
      artist: v.channel,
      duration: v.duration,
      youtubeId: v.videoId,
      artwork: v.thumbnail,
      source: 'youtube' as const,
      channel: v.channel,
    }))
    .sort((a, b) => {
      const aIsMix = a.duration > 900 ? 1 : 0;
      const bIsMix = b.duration > 900 ? 1 : 0;
      return aIsMix - bIsMix;
    });

  const songs: Track[] = itunes.songs.map((song, idx) => {
    const matchingVideo = videos.find(
      (v) =>
        v.title.toLowerCase().includes(song.title.toLowerCase()) &&
        v.title.toLowerCase().includes(song.artist.toLowerCase().split(' ')[0])
    );
    if (matchingVideo) {
      return { ...song, youtubeId: matchingVideo.youtubeId };
    }
    if (idx === 0 && videos[0]) {
      const firstLower = videos[0].title.toLowerCase();
      if (firstLower.includes(song.title.toLowerCase().slice(0, 6))) {
        return { ...song, youtubeId: videos[0].youtubeId };
      }
    }
    return song;
  });

  const validSpotifyEmbeds = liveSpotifyEmbeds.filter(
    (p): p is PlaylistResult => Boolean(p)
  );

  // Combine: Official Spotify API user playlists -> Live Spotify Embed playlists -> Live Public User Playlists -> Dynamic Mix
  const seenPlaylistIds = new Set<string>();
  const combinedPlaylists: PlaylistResult[] = [];

  for (const pl of [
    ...officialSpotifyPlaylists,
    ...validSpotifyEmbeds,
    ...communityUserPlaylists,
  ]) {
    if (!seenPlaylistIds.has(pl.id)) {
      seenPlaylistIds.add(pl.id);
      combinedPlaylists.push(pl);
    }
  }

  if (combinedPlaylists.length < 2 && (songs.length >= 2 || videos.length >= 2)) {
    const mixTracks = (songs.length >= 2 ? songs : videos).slice(0, 6);
    combinedPlaylists.push({
      id: `sp-mix-${encodeURIComponent(query.toLowerCase()).slice(0, 32)}`,
      title: `${query} — Radio Mix`,
      ownerName: 'Kasset Mix',
      curator: 'by Kasset Mix',
      description: '',
      artwork: mixTracks[0]?.artwork,
      source: 'spotify',
      trackCount: mixTracks.length,
      tracks: mixTracks,
    });
  }

  const catalogFallback = filterCatalogResults(query);

  const finalSongs =
    songs.length > 0 ? songs : videos.length > 0 ? videos.slice(0, 6) : catalogFallback.songs;
  const finalVideos = videos.length > 0 ? videos : catalogFallback.videos;
  const finalArtists = itunes.artists.length > 0 ? itunes.artists : catalogFallback.artists;
  const finalAlbums = itunes.albums.length > 0 ? itunes.albums : catalogFallback.albums;
  const finalPlaylists =
    combinedPlaylists.length > 0 ? combinedPlaylists : catalogFallback.playlists;

  return {
    query,
    songs: finalSongs,
    artists: finalArtists,
    albums: finalAlbums,
    playlists: finalPlaylists,
    videos: finalVideos,
  };
}
