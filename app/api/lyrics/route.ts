import { NextRequest, NextResponse } from 'next/server';
import {
  cleanTrackMetadataForLyrics,
  determineTimingMode,
  parseLrc,
  parseLrcLibYaml,
  type LyricLine,
  type LyricsPayload,
} from '@/lib/lyrics';
import { normalizeSearchQuery } from '@/lib/url-validation';

interface LrcLibRecord {
  id?: number;
  trackName?: string;
  artistName?: string;
  duration?: number;
  instrumental?: boolean;
  hasWordSync?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
  lyricsfile?: string | null;
}

const LYRICS_CACHE = new Map<string, LyricsPayload>();
const MAX_LYRICS_CACHE = 200;

const UNWANTED_VARIANT_TOKENS = [
  'sped up',
  'slowed',
  'reverb',
  'nightcore',
  '8d',
  'karaoke',
  'cover',
  'instrumental',
  'remix',
  'mashup',
  'acoustic',
  'live',
];

async function fetchLrcJson<T>(url: string, timeoutMs = 4500): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'KassetMusicDeck/2.0',
        Accept: 'application/json',
      },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function normalizeCmp(str?: string): string {
  return (str ?? '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasDisallowedVariant(
  candidateTitle: string,
  requestedTitle: string
): boolean {
  const cand = candidateTitle.toLowerCase();
  const req = requestedTitle.toLowerCase();
  for (const token of UNWANTED_VARIANT_TOKENS) {
    if (cand.includes(token) && !req.includes(token)) {
      return true;
    }
  }
  return false;
}

function hasEnhancedWordTags(syncedLyrics?: string | null): boolean {
  if (!syncedLyrics) return false;
  return /<\d{1,3}:\d{2}(?:\.\d{1,3})?>/.test(syncedLyrics);
}

function scoreCandidate(
  record: LrcLibRecord,
  cleanTitle: string,
  cleanArtist: string,
  rawTitle: string,
  durationSec: number
): number {
  const candTitle = normalizeCmp(record.trackName);
  const candArtist = normalizeCmp(record.artistName);
  const reqTitle = normalizeCmp(cleanTitle);
  const reqArtist = normalizeCmp(cleanArtist);

  if (hasDisallowedVariant(record.trackName ?? '', rawTitle)) {
    return -1000;
  }

  let score = 0;

  // Title closeness
  if (candTitle === reqTitle) {
    score += 45;
  } else if (reqTitle && candTitle.includes(reqTitle)) {
    score += 26;
  } else if (reqTitle && reqTitle.includes(candTitle) && candTitle.length > 2) {
    score += 18;
  } else {
    score -= 25;
  }

  // Artist closeness
  if (reqArtist) {
    const firstArtistToken = reqArtist.split(' ')[0] ?? '';
    if (candArtist === reqArtist || candArtist.includes(reqArtist)) {
      score += 35;
    } else if (firstArtistToken && candArtist.includes(firstArtistToken)) {
      score += 20;
    } else {
      score -= 20;
    }
  }

  // Duration closeness
  if (durationSec > 0 && typeof record.duration === 'number' && record.duration > 0) {
    const diff = Math.abs(record.duration - durationSec);
    if (diff <= 3) score += 28;
    else if (diff <= 8) score += 18;
    else if (diff <= 15) score += 6;
    else if (diff > 30) score -= 45;
  }

  // Sync fidelity preference: true word-sync > enhanced LRC > line-synced LRC > plain
  if (record.hasWordSync && record.lyricsfile) {
    score += 65;
  } else if (hasEnhancedWordTags(record.syncedLyrics)) {
    score += 55;
  } else if (record.syncedLyrics) {
    score += 30;
  } else if (record.plainLyrics) {
    score += 10;
  } else if (record.instrumental) {
    score += 5;
  }

  return score;
}

function toPayload(record: LrcLibRecord): LyricsPayload {
  let synced: LyricLine[] = [];

  if (record.hasWordSync && record.lyricsfile) {
    const yamlLines = parseLrcLibYaml(record.lyricsfile);
    if (yamlLines.some((line) => line.words && line.words.length > 0)) {
      synced = yamlLines;
    }
  }

  if (synced.length === 0 && record.syncedLyrics) {
    synced = parseLrc(record.syncedLyrics);
  }

  const plain =
    typeof record.plainLyrics === 'string' && record.plainLyrics.trim()
      ? record.plainLyrics.trim()
      : null;

  const instrumental = Boolean(record.instrumental) && synced.length === 0 && !plain;
  const source: 'lrclib' | 'none' =
    synced.length > 0 || plain || instrumental ? 'lrclib' : 'none';

  return {
    version: 2,
    synced,
    plain,
    instrumental,
    source,
    timingMode: determineTimingMode({ synced, plain }),
    matchedTrackName: record.trackName,
    matchedArtistName: record.artistName,
  };
}

function setCache(cacheKey: string, payload: LyricsPayload): void {
  if (LYRICS_CACHE.size >= MAX_LYRICS_CACHE) {
    const first = LYRICS_CACHE.keys().next().value;
    if (first) LYRICS_CACHE.delete(first);
  }
  LYRICS_CACHE.set(cacheKey, payload);
}

export async function GET(req: NextRequest) {
  const rawTitle = normalizeSearchQuery(req.nextUrl.searchParams.get('title') ?? '');
  const rawArtist = normalizeSearchQuery(req.nextUrl.searchParams.get('artist') ?? '');
  const rawDuration = Number(req.nextUrl.searchParams.get('duration') ?? '0');
  const durationSec =
    Number.isFinite(rawDuration) && rawDuration > 0 ? Math.round(rawDuration) : 0;

  if (!rawTitle) {
    return NextResponse.json({ error: 'Track title is required.' }, { status: 400 });
  }

  const { cleanTitle, cleanArtist } = cleanTrackMetadataForLyrics(rawTitle, rawArtist);
  const cacheKey = `${cleanArtist.toLowerCase()}::${cleanTitle.toLowerCase()}::${durationSec}`;

  const cached = LYRICS_CACHE.get(cacheKey);
  if (cached) {
    return NextResponse.json(cached, { status: 200 });
  }

  const candidates: LrcLibRecord[] = [];

  // 1) Check LRCLIB exact match
  if (cleanArtist) {
    const params = new URLSearchParams({
      track_name: cleanTitle,
      artist_name: cleanArtist,
    });
    if (durationSec > 0) {
      params.set('duration', String(durationSec));
    }
    const exact = await fetchLrcJson<LrcLibRecord>(
      `https://lrclib.net/api/get?${params.toString()}`
    );
    if (exact && (exact.syncedLyrics || exact.lyricsfile || exact.plainLyrics || exact.instrumental)) {
      candidates.push(exact);
      // Fast-path return when exact match already delivers real word-level sync
      if (exact.hasWordSync && exact.lyricsfile) {
        const payload = toPayload(exact);
        if (payload.timingMode === 'word') {
          setCache(cacheKey, payload);
          return NextResponse.json(payload, { status: 200 });
        }
      }
    }
  }

  // 2) Query LRCLIB search so we can find word-synced entries or closest duration/title matches
  const searchQuery = cleanArtist ? `${cleanArtist} ${cleanTitle}` : cleanTitle;
  const searchResults = await fetchLrcJson<LrcLibRecord[]>(
    `https://lrclib.net/api/search?q=${encodeURIComponent(searchQuery)}`
  );
  if (Array.isArray(searchResults)) {
    candidates.push(...searchResults);
  }

  let bestPayload: LyricsPayload = {
    version: 2,
    synced: [],
    plain: null,
    instrumental: false,
    source: 'none',
    timingMode: 'none',
  };

  if (candidates.length > 0) {
    const ranked = [...candidates]
      .map((rec) => ({
        rec,
        score: scoreCandidate(rec, cleanTitle, cleanArtist, rawTitle, durationSec),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    for (const { rec } of ranked) {
      const parsed = toPayload(rec);
      if (parsed.source !== 'none') {
        bestPayload = parsed;
        break;
      }
    }
  }

  setCache(cacheKey, bestPayload);
  return NextResponse.json(bestPayload, { status: 200 });
}
