import type { Track } from './types';

export interface LyricWord {
  text: string;
  time: number; // seconds
  endTime: number; // seconds
  isBg?: boolean;
}

export interface LyricLine {
  time: number; // seconds
  endTime?: number;
  text: string;
  words?: LyricWord[];
}

export type LyricsTimingMode = 'word' | 'line' | 'plain' | 'none';

export interface LyricsPayload {
  version?: number;
  synced: LyricLine[];
  plain: string | null;
  instrumental: boolean;
  source: 'lrclib' | 'none';
  timingMode?: LyricsTimingMode;
  matchedTrackName?: string;
  matchedArtistName?: string;
}

export type LyricsPlacement = 'deck' | 'side' | 'stage';
export type LyricsBackgroundMode = 'ambient' | 'artwork' | 'minimal';
export type LyricsMotionIntensity = 'minimal' | 'smooth' | 'expressive';
export type LyricsAlignment = 'left' | 'center';
export type LyricsFontScale = 'compact' | 'comfortable' | 'large';

export interface LyricsSettings {
  placement: LyricsPlacement;
  background: LyricsBackgroundMode;
  motionIntensity: LyricsMotionIntensity;
  alignment: LyricsAlignment;
  focusBlur: boolean;
  fontScale: LyricsFontScale;
}

export const DEFAULT_LYRICS_SETTINGS: LyricsSettings = {
  placement: 'deck',
  background: 'ambient',
  motionIntensity: 'smooth',
  alignment: 'left',
  focusBlur: true,
  fontScale: 'comfortable',
};

export function sanitizeLyricsSettings(
  raw: Partial<LyricsSettings> | null | undefined
): LyricsSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_LYRICS_SETTINGS };
  }
  const placement: LyricsPlacement =
    raw.placement === 'deck' || raw.placement === 'side' || raw.placement === 'stage'
      ? raw.placement
      : DEFAULT_LYRICS_SETTINGS.placement;

  const background: LyricsBackgroundMode =
    raw.background === 'ambient' ||
    raw.background === 'artwork' ||
    raw.background === 'minimal'
      ? raw.background
      : DEFAULT_LYRICS_SETTINGS.background;

  const motionIntensity: LyricsMotionIntensity =
    raw.motionIntensity === 'minimal' ||
    raw.motionIntensity === 'smooth' ||
    raw.motionIntensity === 'expressive'
      ? raw.motionIntensity
      : DEFAULT_LYRICS_SETTINGS.motionIntensity;

  const alignment: LyricsAlignment =
    raw.alignment === 'left' || raw.alignment === 'center'
      ? raw.alignment
      : DEFAULT_LYRICS_SETTINGS.alignment;

  const fontScale: LyricsFontScale =
    raw.fontScale === 'compact' ||
    raw.fontScale === 'comfortable' ||
    raw.fontScale === 'large'
      ? raw.fontScale
      : DEFAULT_LYRICS_SETTINGS.fontScale;

  const focusBlur =
    typeof raw.focusBlur === 'boolean'
      ? raw.focusBlur
      : DEFAULT_LYRICS_SETTINGS.focusBlur;

  return {
    placement,
    background,
    motionIntensity,
    alignment,
    focusBlur,
    fontScale,
  };
}

const TIMESTAMP_REGEX = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;
const ENHANCED_WORD_REGEX = /<(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?>([^<]*)/g;

function parseTimestampParts(
  minStr: string,
  secStr: string,
  fracStr?: string
): number | null {
  const minutes = Number.parseInt(minStr, 10);
  const seconds = Number.parseInt(secStr, 10);
  const fracRaw = fracStr ?? '0';
  const fraction =
    fracRaw.length === 1
      ? Number.parseInt(fracRaw, 10) / 10
      : fracRaw.length === 2
        ? Number.parseInt(fracRaw, 10) / 100
        : Number.parseInt(fracRaw.slice(0, 3), 10) / 1000;
  if (!Number.isFinite(minutes) || !Number.isFinite(seconds)) return null;
  return minutes * 60 + seconds + fraction;
}

function finalizeLineAndWordEndTimes(lines: LyricLine[]): LyricLine[] {
  const sorted = [...lines].sort((a, b) => a.time - b.time);

  for (let i = 0; i < sorted.length; i += 1) {
    const line = sorted[i];
    const nextLine = sorted[i + 1];
    if (line.endTime === undefined || !Number.isFinite(line.endTime) || line.endTime <= line.time) {
      if (nextLine) {
        line.endTime = Math.min(nextLine.time, line.time + 7.5);
      } else {
        line.endTime = line.time + 4.5;
      }
    }

    if (line.words && line.words.length > 0) {
      for (let w = 0; w < line.words.length; w += 1) {
        const word = line.words[w];
        const nextWord = line.words[w + 1];
        if (!Number.isFinite(word.endTime) || word.endTime <= word.time) {
          if (nextWord && nextWord.time > word.time) {
            // Cap overly huge gaps slightly before long pauses
            word.endTime = Math.min(nextWord.time, word.time + 2.4);
          } else {
            const fallbackEnd =
              line.endTime && line.endTime > word.time
                ? Math.min(line.endTime, word.time + 2.2)
                : word.time + 0.65;
            word.endTime = Math.max(word.time + 0.16, fallbackEnd);
          }
        }
      }
    }
  }

  return sorted;
}

/**
 * Parses standard LRC AND Enhanced LRC (`<mm:ss.xx>Word`) synced lyrics
 * into sorted LyricLine entries. Preserves exact line counts for standard LRC.
 */
export function parseLrc(lrcContent: string): LyricLine[] {
  if (!lrcContent || typeof lrcContent !== 'string') return [];

  const parsed: LyricLine[] = [];
  const rawLines = lrcContent.split(/\r?\n/);

  for (const rawLine of rawLines) {
    const timestamps: number[] = [];
    let match: RegExpExecArray | null;
    TIMESTAMP_REGEX.lastIndex = 0;

    while ((match = TIMESTAMP_REGEX.exec(rawLine)) !== null) {
      const t = parseTimestampParts(match[1], match[2], match[3]);
      if (t !== null) timestamps.push(t);
    }

    if (timestamps.length === 0) continue;

    const rawBody = rawLine.replace(TIMESTAMP_REGEX, '').trim();
    if (!rawBody) continue;

    // Check for Enhanced LRC inline word timing tags: <00:12.34>Word
    const wordMatches: Array<{ time: number; text: string }> = [];
    ENHANCED_WORD_REGEX.lastIndex = 0;
    let wMatch: RegExpExecArray | null;
    while ((wMatch = ENHANCED_WORD_REGEX.exec(rawBody)) !== null) {
      const wt = parseTimestampParts(wMatch[1], wMatch[2], wMatch[3]);
      if (wt !== null && wMatch[4]) {
        wordMatches.push({ time: wt, text: wMatch[4] });
      }
    }

    if (wordMatches.length > 0) {
      const cleanLineText = wordMatches
        .map((w) => w.text)
        .join('')
        .replace(/\s+/g, ' ')
        .trim();
      if (!cleanLineText) continue;

      for (const baseTime of timestamps) {
        const delta = baseTime - timestamps[0];
        const shiftedWords: LyricWord[] = wordMatches.map((wm, idx) => {
          const next = wordMatches[idx + 1];
          const start = Math.max(0, wm.time + delta);
          const end = next ? Math.max(start + 0.12, next.time + delta) : start + 0.6;
          return {
            text: wm.text,
            time: start,
            endTime: end,
          };
        });
        parsed.push({
          time: baseTime,
          text: cleanLineText,
          words: shiftedWords,
        });
      }
    } else {
      const lyricText = rawBody.replace(/<[^>]+>/g, '').trim();
      if (!lyricText) continue;
      for (const time of timestamps) {
        parsed.push({ time, text: lyricText });
      }
    }
  }

  return finalizeLineAndWordEndTimes(parsed);
}

function unquoteYamlScalar(raw: string): string {
  const trimmed = raw.trimEnd();
  const leadTrimmed = trimmed.trimStart();
  if (leadTrimmed.startsWith("'") && leadTrimmed.endsWith("'") && leadTrimmed.length >= 2) {
    // YAML single-quoted string: '' represents a literal single quote
    return leadTrimmed.slice(1, -1).replace(/''/g, "'");
  }
  if (leadTrimmed.startsWith('"') && leadTrimmed.endsWith('"') && leadTrimmed.length >= 2) {
    return leadTrimmed
      .slice(1, -1)
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
  }
  return leadTrimmed;
}

/**
 * Parses LRCLIB structured YAML `lyricsfile` payloads containing per-word `start_ms`
 * (and optional `end_ms`) timestamps into LyricLine[] with LyricWord[].
 */
export function parseLrcLibYaml(yamlContent: string): LyricLine[] {
  if (!yamlContent || typeof yamlContent !== 'string') return [];

  const rawLines = yamlContent.split(/\r?\n/);
  const lines: LyricLine[] = [];

  let inLinesSection = false;
  let inWordsSection = false;
  let currentLine: {
    text: string;
    startMs: number | null;
    endMs: number | null;
    words: Array<{ text: string; startMs: number; endMs: number | null }>;
  } | null = null;
  let pendingWord: { text: string; startMs: number | null; endMs: number | null } | null = null;

  const flushPendingWord = () => {
    if (
      currentLine &&
      pendingWord &&
      pendingWord.startMs !== null &&
      pendingWord.text.length > 0
    ) {
      currentLine.words.push({
        text: pendingWord.text,
        startMs: pendingWord.startMs,
        endMs: pendingWord.endMs,
      });
    }
    pendingWord = null;
  };

  const flushCurrentLine = () => {
    flushPendingWord();
    if (!currentLine || currentLine.startMs === null) {
      currentLine = null;
      return;
    }

    const lineText = currentLine.text.trim();
    if (!lineText && currentLine.words.length === 0) {
      currentLine = null;
      return;
    }

    const lineTimeSec = currentLine.startMs / 1000;
    const lineEndSec =
      currentLine.endMs !== null && currentLine.endMs > currentLine.startMs
        ? currentLine.endMs / 1000
        : undefined;

    const words: LyricWord[] | undefined =
      currentLine.words.length > 0
        ? currentLine.words.map((w, idx, arr) => {
            const start = w.startMs / 1000;
            const next = arr[idx + 1];
            let end: number;
            if (w.endMs !== null && w.endMs > w.startMs) {
              end = w.endMs / 1000;
            } else if (next && next.startMs > w.startMs) {
              end = Math.min(next.startMs / 1000, start + 2.4);
            } else if (lineEndSec && lineEndSec > start) {
              end = lineEndSec;
            } else {
              end = start + 0.55;
            }
            return {
              text: w.text,
              time: start,
              endTime: Math.max(start + 0.12, end),
            };
          })
        : undefined;

    const resolvedText =
      lineText ||
      (words
        ? words
            .map((w) => w.text)
            .join('')
            .replace(/\s+/g, ' ')
            .trim()
        : '');

    if (resolvedText) {
      lines.push({
        time: lineTimeSec,
        endTime: lineEndSec,
        text: resolvedText,
        words,
      });
    }
    currentLine = null;
  };

  for (const raw of rawLines) {
    if (!raw.trim() || raw.trimStart().startsWith('#')) continue;

    // Detect top-level YAML sections (0 leading spaces)
    if (!raw.startsWith(' ') && !raw.startsWith('-')) {
      const topKey = raw.split(':')[0]?.trim();
      if (topKey === 'lines') {
        inLinesSection = true;
        inWordsSection = false;
        continue;
      }
      if (inLinesSection) {
        flushCurrentLine();
        inLinesSection = false;
        inWordsSection = false;
      }
      continue;
    }

    if (!inLinesSection) continue;

    // New line item `- text: ...` (indent 0 under lines)
    if (raw.startsWith('- ')) {
      flushCurrentLine();
      inWordsSection = false;
      currentLine = { text: '', startMs: null, endMs: null, words: [] };
      const afterDash = raw.slice(2);
      const colonIdx = afterDash.indexOf(':');
      if (colonIdx !== -1) {
        const key = afterDash.slice(0, colonIdx).trim();
        const val = afterDash.slice(colonIdx + 1);
        if (key === 'text') currentLine.text = unquoteYamlScalar(val);
        else if (key === 'start_ms') {
          const n = Number(val.trim());
          if (Number.isFinite(n)) currentLine.startMs = n;
        } else if (key === 'end_ms') {
          const n = Number(val.trim());
          if (Number.isFinite(n)) currentLine.endMs = n;
        }
      }
      continue;
    }

    if (!currentLine) continue;

    const trimmed = raw.trimStart();
    if (trimmed === 'words:' || trimmed.startsWith('words:')) {
      inWordsSection = true;
      continue;
    }

    if (inWordsSection && trimmed.startsWith('- ')) {
      flushPendingWord();
      pendingWord = { text: '', startMs: null, endMs: null };
      const afterDash = trimmed.slice(2);
      const colonIdx = afterDash.indexOf(':');
      if (colonIdx !== -1) {
        const key = afterDash.slice(0, colonIdx).trim();
        const val = afterDash.slice(colonIdx + 1);
        if (key === 'text') pendingWord.text = unquoteYamlScalar(val);
        else if (key === 'start_ms') {
          const n = Number(val.trim());
          if (Number.isFinite(n)) pendingWord.startMs = n;
        } else if (key === 'end_ms') {
          const n = Number(val.trim());
          if (Number.isFinite(n)) pendingWord.endMs = n;
        }
      }
      continue;
    }

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.slice(0, colonIdx).trim();
    const val = trimmed.slice(colonIdx + 1);

    if (inWordsSection && pendingWord) {
      if (key === 'text') pendingWord.text = unquoteYamlScalar(val);
      else if (key === 'start_ms') {
        const n = Number(val.trim());
        if (Number.isFinite(n)) pendingWord.startMs = n;
      } else if (key === 'end_ms') {
        const n = Number(val.trim());
        if (Number.isFinite(n)) pendingWord.endMs = n;
      }
    } else {
      if (key === 'text') currentLine.text = unquoteYamlScalar(val);
      else if (key === 'start_ms') {
        const n = Number(val.trim());
        if (Number.isFinite(n)) currentLine.startMs = n;
      } else if (key === 'end_ms') {
        const n = Number(val.trim());
        if (Number.isFinite(n)) currentLine.endMs = n;
      }
    }
  }

  flushCurrentLine();
  return finalizeLineAndWordEndTimes(lines);
}

function parseTtmlTimestamp(raw: string): number | null {
  const clean = raw.trim();
  if (!clean) return null;
  if (clean.endsWith('s')) {
    const sec = Number.parseFloat(clean.slice(0, -1));
    return Number.isFinite(sec) ? sec : null;
  }
  const parts = clean.split(':').map((p) => Number.parseFloat(p));
  if (parts.some((p) => !Number.isFinite(p))) return null;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 1) {
    return parts[0];
  }
  return null;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'");
}

/**
 * Parses TTML word-timed or line-timed `<p begin="..." end="...">` XML into LyricLine[].
 */
export function parseTtml(ttmlContent: string): LyricLine[] {
  if (!ttmlContent || typeof ttmlContent !== 'string') return [];

  const lines: LyricLine[] = [];
  const pRegex = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
  const spanRegex = /<span\b([^>]*)>([\s\S]*?)<\/span>/gi;

  let pMatch: RegExpExecArray | null;
  while ((pMatch = pRegex.exec(ttmlContent)) !== null) {
    const attrs = pMatch[1];
    const body = pMatch[2];
    const beginMatch = attrs.match(/\bbegin=["']([^"']+)["']/i);
    const endMatch = attrs.match(/\bend=["']([^"']+)["']/i);
    const pBegin = beginMatch ? parseTtmlTimestamp(beginMatch[1]) : null;
    const pEnd = endMatch ? parseTtmlTimestamp(endMatch[1]) : null;
    if (pBegin === null) continue;

    const words: LyricWord[] = [];
    spanRegex.lastIndex = 0;
    let sMatch: RegExpExecArray | null;
    let cursor = 0;

    while ((sMatch = spanRegex.exec(body)) !== null) {
      const sAttrs = sMatch[1];
      const sText = decodeXmlEntities(sMatch[2].replace(/<[^>]+>/g, ''));
      const sBeginM = sAttrs.match(/\bbegin=["']([^"']+)["']/i);
      const sEndM = sAttrs.match(/\bend=["']([^"']+)["']/i);
      const sBegin = sBeginM ? parseTtmlTimestamp(sBeginM[1]) : null;
      const sEnd = sEndM ? parseTtmlTimestamp(sEndM[1]) : null;

      // Capture inter-span whitespace so words maintain natural spacing
      const between = decodeXmlEntities(body.slice(cursor, sMatch.index).replace(/<[^>]+>/g, ''));
      cursor = sMatch.index + sMatch[0].length;
      if (between && words.length > 0 && /^\s+$/.test(between)) {
        words[words.length - 1].text += between;
      }

      if (sBegin !== null && sText) {
        words.push({
          text: sText,
          time: sBegin,
          endTime: sEnd !== null && sEnd > sBegin ? sEnd : sBegin + 0.45,
          isBg: /role=["']x-bg["']/i.test(sAttrs),
        });
      }
    }

    const trailing = decodeXmlEntities(body.slice(cursor).replace(/<[^>]+>/g, ''));
    if (trailing && words.length > 0 && /^\s+$/.test(trailing)) {
      words[words.length - 1].text += trailing;
    }

    const plainBodyText = decodeXmlEntities(body.replace(/<[^>]+>/g, ''))
      .replace(/\s+/g, ' ')
      .trim();

    if (!plainBodyText && words.length === 0) continue;

    lines.push({
      time: pBegin,
      endTime: pEnd ?? undefined,
      text: plainBodyText,
      words: words.length > 0 ? words : undefined,
    });
  }

  return finalizeLineAndWordEndTimes(lines);
}

/**
 * Finds the active lyric line index for a given playback time using binary search.
 * Adds a slight 0.15s visual lead so highlights feel snappy with audio.
 */
export function findActiveLyricIndex(
  lines: LyricLine[],
  currentTimeSeconds: number
): number {
  if (lines.length === 0 || !Number.isFinite(currentTimeSeconds)) return -1;
  const target = currentTimeSeconds + 0.15;

  if (target < lines[0].time) return -1;

  let low = 0;
  let high = lines.length - 1;
  let best = 0;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lines[mid].time <= target) {
      best = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return best;
}

export interface WordPlaybackStatus {
  state: 'past' | 'active' | 'upcoming';
  progress: number; // 0..1
  isHeld: boolean;
}

/**
 * Computes progressive word-level fill ratio (0..1) for smooth karaoke sweep rendering.
 */
export function getWordPlaybackStatus(
  word: LyricWord,
  nextWord: LyricWord | undefined,
  effectiveTimeSeconds: number
): WordPlaybackStatus {
  const leadTime = effectiveTimeSeconds + 0.08;
  const start = word.time;
  const rawEnd = word.endTime > start ? word.endTime : nextWord ? nextWord.time : start + 0.55;
  const duration = Math.max(0.14, rawEnd - start);

  if (leadTime < start) {
    return { state: 'upcoming', progress: 0, isHeld: false };
  }
  if (leadTime >= start + duration) {
    return { state: 'past', progress: 1, isHeld: false };
  }
  const progress = Math.min(1, Math.max(0, (leadTime - start) / duration));
  const isHeld = duration >= 0.72 && progress > 0.08 && progress < 0.94;
  return { state: 'active', progress, isHeld };
}

export interface InterludeState {
  active: boolean;
  progress: number; // 0..1 across the instrumental gap
  insertBeforeIndex: number; // 0 for intro, or index of upcoming line
}

/**
 * Detects long instrumental intros or mid-song breaks (>= 6.5s) for breathing dot indicators.
 */
export function getActiveInterlude(
  lines: LyricLine[],
  currentTimeSeconds: number,
  activeIndex: number
): InterludeState | null {
  if (lines.length === 0 || !Number.isFinite(currentTimeSeconds)) return null;

  // Intro before first lyric
  if (activeIndex < 0) {
    const firstTime = lines[0].time;
    if (firstTime >= 6.0 && currentTimeSeconds >= 0.5 && currentTimeSeconds < firstTime - 0.35) {
      const progress = Math.min(1, Math.max(0, currentTimeSeconds / (firstTime - 0.35)));
      return { active: true, progress, insertBeforeIndex: 0 };
    }
    return null;
  }

  const currentLine = lines[activeIndex];
  const nextLine = lines[activeIndex + 1];
  if (!currentLine || !nextLine) return null;

  const lineWords = currentLine.words;
  const sungEnd =
    lineWords && lineWords.length > 0
      ? lineWords[lineWords.length - 1].endTime
      : currentLine.endTime ?? currentLine.time + 3.5;

  const gapStart = Math.max(currentLine.time + 0.8, sungEnd + 0.6);
  const gapDuration = nextLine.time - gapStart;

  if (gapDuration >= 6.0 && currentTimeSeconds >= gapStart && currentTimeSeconds < nextLine.time - 0.35) {
    const progress = Math.min(
      1,
      Math.max(0, (currentTimeSeconds - gapStart) / (gapDuration - 0.35))
    );
    return { active: true, progress, insertBeforeIndex: activeIndex + 1 };
  }

  return null;
}

/**
 * Computes interpolated playback time at 60fps anchored to the last confirmed player timestamp.
 * Caps drift ahead of the anchor so paused or buffering states never run away.
 */
export function getEffectivePlaybackTime(params: {
  anchorTimeSec: number;
  anchorPerfMs: number;
  nowPerfMs: number;
  isPlaying: boolean;
  durationSec?: number;
}): number {
  const { anchorTimeSec, anchorPerfMs, nowPerfMs, isPlaying, durationSec } = params;
  const safeAnchor = Number.isFinite(anchorTimeSec) ? Math.max(0, anchorTimeSec) : 0;
  if (!isPlaying) return safeAnchor;

  const elapsedSec = Math.max(0, (nowPerfMs - anchorPerfMs) / 1000);
  // 250ms poll interval means normal inter-poll delta is <= 0.25s; cap at 0.45s for jitter tolerance
  const boundedElapsed = Math.min(0.45, elapsedSec);
  const nextTime = safeAnchor + boundedElapsed;

  if (durationSec && durationSec > 0) {
    return Math.min(durationSec, nextTime);
  }
  return nextTime;
}

export function determineTimingMode(payload: Pick<LyricsPayload, 'synced' | 'plain'>): LyricsTimingMode {
  if (payload.synced.some((line) => Boolean(line.words && line.words.length > 0))) {
    return 'word';
  }
  if (payload.synced.length > 0) {
    return 'line';
  }
  if (payload.plain) {
    return 'plain';
  }
  return 'none';
}

export interface AmbientPalette {
  primary: string;
  secondary: string;
  tertiary: string;
  glow: string;
}

const AMBIENT_PALETTES: AmbientPalette[] = [
  {
    primary: '#0f3d28',
    secondary: '#1c6b42',
    tertiary: '#071b13',
    glow: 'rgba(134, 239, 172, 0.34)',
  },
  {
    primary: '#3c291f',
    secondary: '#6b4730',
    tertiary: '#150f0d',
    glow: 'rgba(253, 186, 116, 0.34)',
  },
  {
    primary: '#23273d',
    secondary: '#434b78',
    tertiary: '#0d0f1a',
    glow: 'rgba(165, 180, 252, 0.34)',
  },
  {
    primary: '#45222c',
    secondary: '#7a3548',
    tertiary: '#170c10',
    glow: 'rgba(251, 164, 188, 0.34)',
  },
  {
    primary: '#163842',
    secondary: '#266070',
    tertiary: '#091519',
    glow: 'rgba(125, 211, 252, 0.34)',
  },
  {
    primary: '#353129',
    secondary: '#595142',
    tertiary: '#141311',
    glow: 'rgba(244, 214, 158, 0.32)',
  },
];

export function getAmbientPaletteForTrack(track: Track | null): AmbientPalette {
  if (!track) return AMBIENT_PALETTES[5];
  const key = `${track.id}:${track.title}:${track.artist}`;
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return AMBIENT_PALETTES[hash % AMBIENT_PALETTES.length];
}

/**
 * Strips common YouTube suffixes like "(Official Video)", "[Official Audio]", "ft. ..."
 * to improve LRCLIB lyric match accuracy.
 */
export function cleanTrackMetadataForLyrics(title: string, artist: string): {
  cleanTitle: string;
  cleanArtist: string;
} {
  const cleanTitle = title
    .replace(
      /\s*[\(\[](?:official|audio|video|music video|lyric|lyrics|remastered|hd|hq|feat\.?|ft\.?)[^\)\]]*[\)\]]/gi,
      ''
    )
    .replace(/\s+(?:ft\.?|feat\.?)\s+.*$/i, '')
    .replace(/^.+?\s+-\s+/, (prefix) => {
      const leading = prefix.replace(/\s+-\s+$/, '').trim().toLowerCase();
      if (artist && leading && artist.toLowerCase().includes(leading.split(' ')[0])) {
        return '';
      }
      return prefix;
    })
    .replace(/\s+/g, ' ')
    .trim();

  const cleanArtist = artist
    .replace(/\s+(?:ft\.?|feat\.?|&|,|x)\s+.*$/i, '')
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/\s*VEVO$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    cleanTitle: cleanTitle || title.trim(),
    cleanArtist: cleanArtist || artist.trim(),
  };
}
