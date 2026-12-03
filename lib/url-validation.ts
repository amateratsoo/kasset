const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const SPOTIFY_PATH_REGEX = /^\/(playlist|album|track)\/([a-zA-Z0-9]{22})(?:\/)?$/;

export interface ParsedSpotifyUrl {
  type: 'playlist' | 'album' | 'track';
  id: string;
  embedUrl: string;
  canonicalUrl: string;
}

export function isValidYoutubeId(id: unknown): id is string {
  return typeof id === 'string' && YOUTUBE_ID_REGEX.test(id);
}

/**
 * Strictly validates a user-supplied Spotify URL against an exact host allowlist
 * (open.spotify.com) and strict HTTPS scheme to prevent SSRF.
 */
export function parseSpotifyUrl(rawInput: string): ParsedSpotifyUrl | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 300) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.hostname !== 'open.spotify.com') return null;
  if (parsed.port !== '') return null;

  // Strip optional locale prefix like /intl-en/playlist/...
  const normalizedPath = parsed.pathname.replace(/^\/intl-[a-z]{2}(?:-[a-z]{2})?\//i, '/');
  const match = normalizedPath.match(SPOTIFY_PATH_REGEX);
  if (!match) return null;

  const type = match[1] as 'playlist' | 'album' | 'track';
  const id = match[2];

  return {
    type,
    id,
    embedUrl: `https://open.spotify.com/embed/${type}/${id}`,
    canonicalUrl: `https://open.spotify.com/${type}/${id}`,
  };
}

/**
 * Sanitizes artwork URLs so only safe https:// or root-relative / paths are rendered.
 */
export function sanitizeArtworkUrl(url?: string | null): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function normalizeSearchQuery(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Formats an estimated listening duration for a list of tracks (e.g. "~14 min" or "~1 hr 12 min").
 */
export function formatListeningTime(
  tracks: ReadonlyArray<{ duration?: number }>,
  elapsedSeconds = 0
): string {
  const rawTotal = tracks.reduce((sum, item) => {
    const dur = item.duration;
    return sum + (typeof dur === 'number' && Number.isFinite(dur) && dur > 0 ? dur : 0);
  }, 0);
  if (rawTotal <= 0) return '';

  const remaining = Math.max(0, rawTotal - Math.max(0, Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0));
  if (remaining < 60) return '< 1 min';

  const totalMinutes = Math.round(remaining / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins === 0 ? `${hours} hr` : `${hours} hr ${mins} min`;
}

