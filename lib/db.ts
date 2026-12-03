import type { CassetteCustomization } from './cassette-theme';
import {
  DEFAULT_LYRICS_SETTINGS,
  sanitizeLyricsSettings,
  type LyricsPayload,
  type LyricsSettings,
} from './lyrics';
import type {
  DeckTheme,
  RepeatMode,
  RightTab,
  ScreenMode,
  Track,
  UserPlaylist,
} from './types';

export const KASSET_DB_NAME = 'kasset_db';
export const KASSET_DB_VERSION = 2;

export const STORE_NAMES = {
  playlists: 'playlists',
  songs: 'songs',
  queueState: 'queue_state',
  favorites: 'favorites',
  lyricsMeta: 'lyrics_meta',
  cassetteCustomizations: 'cassette_customizations',
  lyricsSettings: 'lyrics_settings',
} as const;

export const TINY_PREF_KEYS = {
  theme: 'kasset_pref_theme',
  volume: 'kasset_pref_volume',
  screen: 'kasset_pref_screen',
  tab: 'kasset_pref_tab',
} as const;

// Legacy heavy localStorage keys migrated into IndexedDB on first boot
const LEGACY_KEYS = {
  playlists: 'kasset_playlists_v1',
  favorites: 'kasset_favorites_v1',
  theme: 'kasset_theme_v1',
  volume: 'kasset_volume_v1',
  cassetteStyles: 'kasset_cassette_styles_v1',
} as const;

export interface PersistedQueueState {
  key: 'active';
  queue: Track[];
  currentIndex: number;
  repeatMode: RepeatMode;
  isShuffled: boolean;
  currentTime: number;
  updatedAt: number;
}

export interface PersistedLyricsRecord {
  trackId: string;
  payload: LyricsPayload;
  updatedAt: number;
}

export interface PersistedLyricsSettingsRecord {
  key: 'active';
  settings: LyricsSettings;
  updatedAt: number;
}

export interface PersistedCassetteRecord {
  trackId: string;
  customization: CassetteCustomization;
  updatedAt: number;
}

export interface PersistedFavoriteRecord extends Track {
  savedAt: number;
  orderIndex: number;
}

export interface TinyPreferences {
  theme?: DeckTheme;
  volume?: number;
  screenMode?: ScreenMode;
  activeTab?: RightTab;
}

export interface LoadedKassetData {
  playlists: UserPlaylist[] | null;
  favorites: Track[] | null;
  queueState: PersistedQueueState | null;
  songs: Record<string, Track>;
  lyricsMeta: Record<string, LyricsPayload>;
  cassetteCustomizations: Record<string, CassetteCustomization>;
  lyricsSettings: LyricsSettings;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

export function openKassetDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) {
        if (db) db.close();
        return;
      }
      settled = true;
      window.clearTimeout(timer);
      if (!db) {
        dbPromise = null;
      }
      resolve(db);
    };

    const timer = window.setTimeout(() => {
      finish(null);
    }, 2500);

    try {
      const request = window.indexedDB.open(KASSET_DB_NAME, KASSET_DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAMES.playlists)) {
          db.createObjectStore(STORE_NAMES.playlists, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.songs)) {
          db.createObjectStore(STORE_NAMES.songs, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.queueState)) {
          db.createObjectStore(STORE_NAMES.queueState, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.favorites)) {
          db.createObjectStore(STORE_NAMES.favorites, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.lyricsMeta)) {
          db.createObjectStore(STORE_NAMES.lyricsMeta, { keyPath: 'trackId' });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.cassetteCustomizations)) {
          db.createObjectStore(STORE_NAMES.cassetteCustomizations, {
            keyPath: 'trackId',
          });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.lyricsSettings)) {
          db.createObjectStore(STORE_NAMES.lyricsSettings, {
            keyPath: 'key',
          });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        finish(db);
      };

      request.onerror = () => {
        finish(null);
      };

      request.onblocked = () => {
        finish(null);
      };
    } catch {
      finish(null);
    }
  });

  return dbPromise;
}

function readAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

function readOneFromStore<T>(
  db: IDBDatabase,
  storeName: string,
  key: IDBValidKey
): Promise<T | null> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function replaceStoreRecords<T>(
  db: IDBDatabase,
  storeName: string,
  records: T[]
): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const rec of records) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function putStoreRecords<T>(
  db: IDBDatabase,
  storeName: string,
  records: T[]
): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const rec of records) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function deleteStoreKey(
  db: IDBDatabase,
  storeName: string,
  key: IDBValidKey
): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Loads tiny UI preferences from localStorage (theme, volume, last-opened screen/tab)
 * and migrates legacy theme/volume keys if present.
 */
export function loadTinyPreferences(): TinyPreferences {
  if (typeof window === 'undefined') return {};
  const prefs: TinyPreferences = {};
  try {
    const theme =
      window.localStorage.getItem(TINY_PREF_KEYS.theme) ??
      window.localStorage.getItem(LEGACY_KEYS.theme);
    if (theme === 'silver' || theme === 'obsidian') {
      prefs.theme = theme;
      window.localStorage.setItem(TINY_PREF_KEYS.theme, theme);
      window.localStorage.removeItem(LEGACY_KEYS.theme);
    }

    const volRaw =
      window.localStorage.getItem(TINY_PREF_KEYS.volume) ??
      window.localStorage.getItem(LEGACY_KEYS.volume);
    if (volRaw !== null) {
      const num = Number(volRaw);
      if (Number.isFinite(num) && num >= 0 && num <= 100) {
        prefs.volume = Math.round(num);
        window.localStorage.setItem(TINY_PREF_KEYS.volume, String(prefs.volume));
        window.localStorage.removeItem(LEGACY_KEYS.volume);
      }
    }

    const screen = window.localStorage.getItem(TINY_PREF_KEYS.screen);
    if (screen === 'cassette' || screen === 'video' || screen === 'lyrics') {
      prefs.screenMode = screen;
    }

    const tab = window.localStorage.getItem(TINY_PREF_KEYS.tab);
    if (tab === 'search' || tab === 'queue' || tab === 'playlists' || tab === 'favorites') {
      prefs.activeTab = tab;
    }
  } catch {
    // Ignore storage access errors
  }
  return prefs;
}

export function saveTinyPreferences(prefs: TinyPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    if (prefs.theme !== undefined) {
      window.localStorage.setItem(TINY_PREF_KEYS.theme, prefs.theme);
    }
    if (prefs.volume !== undefined) {
      window.localStorage.setItem(TINY_PREF_KEYS.volume, String(Math.round(prefs.volume)));
    }
    if (prefs.screenMode !== undefined) {
      window.localStorage.setItem(TINY_PREF_KEYS.screen, prefs.screenMode);
    }
    if (prefs.activeTab !== undefined) {
      window.localStorage.setItem(TINY_PREF_KEYS.tab, prefs.activeTab);
    }
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Loads all structured app data from IndexedDB. Automatically migrates any legacy
 * heavy localStorage entries (playlists, favorites, cassette styles) into IndexedDB
 * once and cleans them out of localStorage.
 */
export async function loadAllAppData(): Promise<LoadedKassetData> {
  const empty: LoadedKassetData = {
    playlists: null,
    favorites: null,
    queueState: null,
    songs: {},
    lyricsMeta: {},
    cassetteCustomizations: {},
    lyricsSettings: { ...DEFAULT_LYRICS_SETTINGS },
  };

  const db = await openKassetDb();
  if (!db) return empty;

  const [
    rawPlaylists,
    rawFavorites,
    rawQueueState,
    rawSongs,
    rawLyrics,
    rawCustomizations,
    rawLyricsSettings,
  ] = await Promise.all([
    readAllFromStore<UserPlaylist>(db, STORE_NAMES.playlists),
    readAllFromStore<PersistedFavoriteRecord>(db, STORE_NAMES.favorites),
    readOneFromStore<PersistedQueueState>(db, STORE_NAMES.queueState, 'active'),
    readAllFromStore<Track>(db, STORE_NAMES.songs),
    readAllFromStore<PersistedLyricsRecord>(db, STORE_NAMES.lyricsMeta),
    readAllFromStore<PersistedCassetteRecord>(db, STORE_NAMES.cassetteCustomizations),
    readOneFromStore<PersistedLyricsSettingsRecord>(db, STORE_NAMES.lyricsSettings, 'active'),
  ]);

  let playlists: UserPlaylist[] | null =
    rawPlaylists.length > 0
      ? [...rawPlaylists].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
      : null;

  let favorites: Track[] | null =
    rawFavorites.length > 0
      ? [...rawFavorites]
          .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
          .map(({ savedAt: _s, orderIndex: _o, ...track }) => track)
      : null;

  const songs: Record<string, Track> = {};
  for (const song of rawSongs) {
    if (song?.id) songs[song.id] = song;
  }

  const lyricsMeta: Record<string, LyricsPayload> = {};
  for (const rec of rawLyrics) {
    if (rec?.trackId && rec.payload) {
      lyricsMeta[rec.trackId] = rec.payload;
    }
  }

  const cassetteCustomizations: Record<string, CassetteCustomization> = {};
  for (const rec of rawCustomizations) {
    if (rec?.trackId && rec.customization) {
      cassetteCustomizations[rec.trackId] = rec.customization;
    }
  }

  // One-time migration from legacy heavy localStorage keys into IndexedDB
  if (typeof window !== 'undefined') {
    try {
      const legacyPl = window.localStorage.getItem(LEGACY_KEYS.playlists);
      if (legacyPl) {
        if (!playlists) {
          const parsed = JSON.parse(legacyPl);
          if (Array.isArray(parsed)) {
            playlists = parsed as UserPlaylist[];
            await savePlaylistsToDb(playlists);
          }
        }
        window.localStorage.removeItem(LEGACY_KEYS.playlists);
      }

      const legacyFav = window.localStorage.getItem(LEGACY_KEYS.favorites);
      if (legacyFav) {
        if (!favorites) {
          const parsed = JSON.parse(legacyFav);
          if (Array.isArray(parsed)) {
            favorites = parsed as Track[];
            await saveFavoritesToDb(favorites);
          }
        }
        window.localStorage.removeItem(LEGACY_KEYS.favorites);
      }

      const legacyStyles = window.localStorage.getItem(LEGACY_KEYS.cassetteStyles);
      if (legacyStyles) {
        if (Object.keys(cassetteCustomizations).length === 0) {
          const parsed = JSON.parse(legacyStyles);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            for (const [trackId, style] of Object.entries(
              parsed as Record<string, CassetteCustomization>
            )) {
              const normalized: CassetteCustomization = {
                ...style,
                isUserCustomized: true,
              };
              cassetteCustomizations[trackId] = normalized;
              await saveCassetteCustomizationToDb(trackId, normalized);
            }
          }
        }
        window.localStorage.removeItem(LEGACY_KEYS.cassetteStyles);
      }
    } catch {
      // Ignore malformed legacy storage
    }
  }

  return {
    playlists,
    favorites,
    queueState: rawQueueState,
    songs,
    lyricsMeta,
    cassetteCustomizations,
    lyricsSettings: sanitizeLyricsSettings(rawLyricsSettings?.settings),
  };
}

export async function savePlaylistsToDb(playlists: UserPlaylist[]): Promise<void> {
  const db = await openKassetDb();
  if (!db) return;
  await replaceStoreRecords(db, STORE_NAMES.playlists, playlists);
}

export async function saveFavoritesToDb(favorites: Track[]): Promise<void> {
  const db = await openKassetDb();
  if (!db) return;
  const now = Date.now();
  const records: PersistedFavoriteRecord[] = favorites.map((track, idx) => ({
    ...track,
    queueItemId: undefined,
    savedAt: now,
    orderIndex: idx,
  }));
  await replaceStoreRecords(db, STORE_NAMES.favorites, records);
}

export async function saveQueueStateToDb(
  state: Omit<PersistedQueueState, 'key' | 'updatedAt'>
): Promise<void> {
  const db = await openKassetDb();
  if (!db) return;
  const record: PersistedQueueState = {
    key: 'active',
    ...state,
    updatedAt: Date.now(),
  };
  await putStoreRecords(db, STORE_NAMES.queueState, [record]);
}

export async function upsertSongsToDb(tracks: Track[]): Promise<void> {
  if (tracks.length === 0) return;
  const db = await openKassetDb();
  if (!db) return;
  const sanitized = tracks
    .filter((t) => Boolean(t?.id))
    .map(({ queueItemId: _q, ...track }) => track);
  if (sanitized.length === 0) return;
  await putStoreRecords(db, STORE_NAMES.songs, sanitized);
}

export async function saveLyricsMetaToDb(
  trackId: string,
  payload: LyricsPayload
): Promise<void> {
  if (!trackId) return;
  const db = await openKassetDb();
  if (!db) return;
  const record: PersistedLyricsRecord = {
    trackId,
    payload,
    updatedAt: Date.now(),
  };
  await putStoreRecords(db, STORE_NAMES.lyricsMeta, [record]);
}

export async function saveCassetteCustomizationToDb(
  trackId: string,
  customization: CassetteCustomization
): Promise<void> {
  if (!trackId) return;
  const db = await openKassetDb();
  if (!db) return;
  const record: PersistedCassetteRecord = {
    trackId,
    customization: { ...customization, isUserCustomized: true },
    updatedAt: Date.now(),
  };
  await putStoreRecords(db, STORE_NAMES.cassetteCustomizations, [record]);
}

export async function deleteCassetteCustomizationFromDb(trackId: string): Promise<void> {
  if (!trackId) return;
  const db = await openKassetDb();
  if (!db) return;
  await deleteStoreKey(db, STORE_NAMES.cassetteCustomizations, trackId);
}

export async function saveLyricsSettingsToDb(
  settings: LyricsSettings
): Promise<void> {
  const db = await openKassetDb();
  if (!db) return;
  const record: PersistedLyricsSettingsRecord = {
    key: 'active',
    settings: sanitizeLyricsSettings(settings),
    updatedAt: Date.now(),
  };
  await putStoreRecords(db, STORE_NAMES.lyricsSettings, [record]);
}
