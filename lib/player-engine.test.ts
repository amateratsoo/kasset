import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialPlayerState,
  getCurrentTrack,
  playTrackNow,
  replaceQueueAndPlay,
  appendToQueue,
  insertPlayNext,
  removeFromQueue,
  reorderQueue,
  setQueueOrder,
  advanceQueue,
  goToPreviousTrack,
  cycleRepeatMode,
  toggleFavoriteTrack,
  createPlaylist,
  renamePlaylist,
  deletePlaylist,
  addTrackToPlaylist,
  removeTrackFromPlaylist,
  reorderPlaylistTrack,
  setPlaylistTracksOrder,
  updatePlaylistCover,
  decideVideoLoadAction,
} from './player-engine';
import {
  createDefaultCoverConfig,
  randomizeCoverConfig,
  addCoverSticker,
  moveCoverSticker,
  toggleCoverStickerPin,
  updateCoverStickerTransform,
  removeCoverSticker,
  sanitizeCoverImageUrl,
  MAX_COVER_STICKERS,
} from './playlist-cover';
import {
  PHYSICAL_STICKERS,
  DEFAULT_CASSETTE_STICKER_SLOTS,
  addStickerPlacement,
  moveStickerPlacement,
  toggleStickerPin,
  updateStickerTransform,
  removeStickerPlacement,
  resolvePhysicalStickerId,
  getStickerRealismMetrics,
} from './physical-stickers';
import {
  parseSpotifyUrl,
  isValidYoutubeId,
  sanitizeArtworkUrl,
  formatTime,
  formatListeningTime,
} from './url-validation';
import type { Track } from './types';

const t1: Track = {
  id: 't1',
  title: 'Track One',
  artist: 'Artist A',
  duration: 180,
  youtubeId: 'a5uQMwRMHcs',
  source: 'youtube',
};
const t2: Track = {
  id: 't2',
  title: 'Track Two',
  artist: 'Artist B',
  duration: 210,
  youtubeId: '2SUwOgmvzK4',
  source: 'spotify-routed',
};
const t3: Track = {
  id: 't3',
  title: 'Track Three',
  artist: 'Artist C',
  duration: 240,
  youtubeId: 'TGgcC5xg9YI',
  source: 'youtube',
};
const t4: Track = {
  id: 't4',
  title: 'Track Four',
  artist: 'Artist D',
  duration: 200,
  youtubeId: 'SsKT0s5J8ko',
  source: 'spotify-routed',
};

test('autoplay advances seamlessly through queue and stops cleanly at end when repeat is off', () => {
  let state = createInitialPlayerState([t1, t2, t3]);
  state = { ...state, isPlaying: true };
  assert.equal(getCurrentTrack(state)?.id, 't1');

  // Song 1 ends -> Song 2 plays automatically
  state = advanceQueue(state, 'auto');
  assert.equal(state.currentIndex, 1);
  assert.equal(getCurrentTrack(state)?.id, 't2');
  assert.equal(state.isPlaying, true);

  // Song 2 ends -> Song 3 plays automatically
  state = advanceQueue(state, 'auto');
  assert.equal(state.currentIndex, 2);
  assert.equal(getCurrentTrack(state)?.id, 't3');
  assert.equal(state.isPlaying, true);

  // Song 3 ends with repeat off -> stops at end
  state = advanceQueue(state, 'auto');
  assert.equal(state.currentIndex, 2);
  assert.equal(state.isPlaying, false);
});

test('autoplay respects repeat all and repeat one modes', () => {
  let state = createInitialPlayerState([t1, t2]);
  state = { ...state, currentIndex: 1, isPlaying: true, repeatMode: 'all' };

  state = advanceQueue(state, 'auto');
  assert.equal(state.currentIndex, 0);
  assert.equal(state.isPlaying, true);

  state = { ...state, repeatMode: 'one' };
  const prevNonce = state.playbackNonce;
  state = advanceQueue(state, 'auto');
  assert.equal(state.currentIndex, 0);
  assert.equal(state.isPlaying, true);
  assert.equal(state.playbackNonce, prevNonce + 1);
});

test('mutating or reordering queue mid-playback preserves active track and subsequent autoplay order', () => {
  let state = createInitialPlayerState([t1, t2, t3]);
  state = { ...state, currentIndex: 1, isPlaying: true }; // playing t2

  // Insert t4 right after t2 via Play Next
  state = insertPlayNext(state, t4);
  assert.deepEqual(
    state.queue.map((t) => t.id),
    ['t1', 't2', 't4', 't3']
  );
  assert.equal(getCurrentTrack(state)?.id, 't2');

  // Move t3 (index 3) above t2 (index 0) -> currentIndex should shift from 1 to 2
  state = reorderQueue(state, 3, 0);
  assert.deepEqual(
    state.queue.map((t) => t.id),
    ['t3', 't1', 't2', 't4']
  );
  assert.equal(state.currentIndex, 2);
  assert.equal(getCurrentTrack(state)?.id, 't2');

  // Remove t3 before currentIndex -> currentIndex shifts from 2 to 1
  state = removeFromQueue(state, 0);
  assert.equal(state.currentIndex, 1);
  assert.equal(getCurrentTrack(state)?.id, 't2');

  // Now t2 ends -> autoplay immediately moves to t4
  state = advanceQueue(state, 'auto');
  assert.equal(getCurrentTrack(state)?.id, 't4');
  assert.equal(state.isPlaying, true);
});

test('playTrackNow and replaceQueueAndPlay start playback immediately', () => {
  let state = createInitialPlayerState([t1, t2]);
  state = playTrackNow(state, t3);
  assert.equal(getCurrentTrack(state)?.id, 't3');
  assert.equal(state.isPlaying, true);

  state = replaceQueueAndPlay(state, [t4, t1], 1);
  assert.equal(state.queue.length, 2);
  assert.equal(getCurrentTrack(state)?.id, 't1');
  assert.equal(state.isPlaying, true);

  state = appendToQueue(state, [t2]);
  assert.equal(state.queue.length, 3);
  assert.equal(getCurrentTrack(state)?.id, 't1');
});

test('previous track restarts if > 3s into song, otherwise steps backward', () => {
  const state = { ...createInitialPlayerState([t1, t2, t3]), currentIndex: 1, isPlaying: true };
  const restarted = goToPreviousTrack(state, 12);
  assert.equal(restarted.shouldRestartCurrent, true);
  assert.equal(restarted.nextState.currentIndex, 1);

  const stepped = goToPreviousTrack(state, 1.5);
  assert.equal(stepped.shouldRestartCurrent, false);
  assert.equal(stepped.nextState.currentIndex, 0);
  assert.equal(cycleRepeatMode('off'), 'all');
  assert.equal(cycleRepeatMode('all'), 'one');
  assert.equal(cycleRepeatMode('one'), 'off');
});

test('playlist CRUD and favorites toggle work deterministically', () => {
  let favs = toggleFavoriteTrack([], t1);
  assert.equal(favs.length, 1);
  favs = toggleFavoriteTrack(favs, t1);
  assert.equal(favs.length, 0);

  let playlists = createPlaylist([], 'Night Tape');
  assert.equal(playlists.length, 1);
  const plId = playlists[0].id;

  playlists = renamePlaylist(playlists, plId, 'Midnight Tape');
  assert.equal(playlists[0].name, 'Midnight Tape');

  playlists = addTrackToPlaylist(playlists, plId, t1);
  playlists = addTrackToPlaylist(playlists, plId, t2);
  playlists = addTrackToPlaylist(playlists, plId, t1); // duplicate ignored
  assert.deepEqual(
    playlists[0].tracks.map((t) => t.id),
    ['t1', 't2']
  );

  playlists = reorderPlaylistTrack(playlists, plId, 0, 1);
  assert.deepEqual(
    playlists[0].tracks.map((t) => t.id),
    ['t2', 't1']
  );

  playlists = setPlaylistTracksOrder(playlists, plId, [t1, t2]);
  assert.deepEqual(
    playlists[0].tracks.map((t) => t.id),
    ['t1', 't2']
  );

  // Mismatched length is safely ignored
  playlists = setPlaylistTracksOrder(playlists, plId, [t1]);
  assert.deepEqual(
    playlists[0].tracks.map((t) => t.id),
    ['t1', 't2']
  );

  playlists = removeTrackFromPlaylist(playlists, plId, 0);
  assert.deepEqual(
    playlists[0].tracks.map((t) => t.id),
    ['t2']
  );

  playlists = deletePlaylist(playlists, plId);
  assert.equal(playlists.length, 0);
});

test('URL validation enforces strict Spotify allowlist and blocks SSRF/unsafe schemes', () => {
  const valid = parseSpotifyUrl('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc');
  assert.ok(valid);
  assert.equal(valid.type, 'playlist');
  assert.equal(valid.id, '37i9dQZF1DXcBWIGoYBM5M');

  assert.equal(parseSpotifyUrl('http://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M'), null);
  assert.equal(parseSpotifyUrl('https://127.0.0.1/playlist/37i9dQZF1DXcBWIGoYBM5M'), null);
  assert.equal(parseSpotifyUrl('https://evil.com/open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M'), null);
  assert.equal(parseSpotifyUrl('javascript:alert(1)'), null);

  assert.equal(isValidYoutubeId('a5uQMwRMHcs'), true);
  assert.equal(isValidYoutubeId('short'), false);
  assert.equal(isValidYoutubeId('bad/id?x=12'), false);

  assert.equal(sanitizeArtworkUrl('https://i.ytimg.com/vi/a5uQMwRMHcs/hqdefault.jpg'), 'https://i.ytimg.com/vi/a5uQMwRMHcs/hqdefault.jpg');
  assert.equal(sanitizeArtworkUrl('javascript:alert(1)'), undefined);
  assert.equal(sanitizeArtworkUrl('data:text/html,foo'), undefined);
  assert.equal(formatTime(125), '2:05');
});

import {
  parseLrc,
  findActiveLyricIndex,
  cleanTrackMetadataForLyrics,
} from './lyrics';
import { getCassetteDesignForTrack } from './cassette-theme';

test('parseLrc and findActiveLyricIndex synchronize timestamps accurately', () => {
  const sampleLrc = [
    '[ti:See You Again]',
    '[00:05.50]Okay, okay, okay, okay',
    '[00:10.00][00:45.25]You live in my dream state',
    '[00:18.20]Relocate my fantasy',
  ].join('\n');

  const lines = parseLrc(sampleLrc);
  assert.equal(lines.length, 4);
  assert.equal(lines[0].time, 5.5);
  assert.equal(lines[1].time, 10);
  assert.equal(lines[2].time, 18.2);
  assert.equal(lines[3].time, 45.25);

  assert.equal(findActiveLyricIndex(lines, 1.0), -1);
  assert.equal(findActiveLyricIndex(lines, 5.6), 0);
  assert.equal(findActiveLyricIndex(lines, 15.0), 1);
  assert.equal(findActiveLyricIndex(lines, 20.0), 2);
  assert.equal(findActiveLyricIndex(lines, 46.0), 3);

  const cleaned = cleanTrackMetadataForLyrics(
    'Daft Punk - Instant Crush (Official Video) ft. Julian Casablancas',
    'Daft Punk - Topic'
  );
  assert.equal(cleaned.cleanTitle, 'Instant Crush');
  assert.equal(cleaned.cleanArtist, 'Daft Punk');
});

test('getCassetteDesignForTrack drives physical body by song, auto-randomizes untouched decor, and layers user overrides', () => {
  const tylerTrack: Track = {
    id: 'trk-tyler',
    title: 'See You Again',
    artist: 'Tyler, The Creator',
    album: 'Flower Boy',
    duration: 180,
    source: 'spotify-routed',
  };
  const daftTrack: Track = {
    id: 'trk-daft',
    title: 'Instant Crush',
    artist: 'Daft Punk',
    album: 'Random Access Memories',
    duration: 337,
    source: 'youtube',
  };
  const tameTrack: Track = {
    id: 'trk-tame',
    title: 'The Less I Know The Better',
    artist: 'Tame Impala',
    album: 'Currents',
    duration: 216,
    source: 'spotify-routed',
  };
  const nujabesTrack: Track = {
    id: 'trk-nujabes',
    title: 'Feather',
    artist: 'Nujabes',
    album: 'Modal Soul',
    duration: 175,
    source: 'spotify-routed',
  };

  // Song-driven physical bodies are deterministic and distinct per genre/mood/era
  const tylerDesign = getCassetteDesignForTrack(tylerTrack, undefined, 101);
  const daftDesign = getCassetteDesignForTrack(daftTrack, undefined, 202);
  const tameDesign = getCassetteDesignForTrack(tameTrack, undefined, 303);
  const nujabesDesign = getCassetteDesignForTrack(nujabesTrack, undefined, 404);

  assert.equal(tylerDesign.bodyVariant, 'classic-70s');
  assert.equal(daftDesign.bodyVariant, 'cyber-studio');
  assert.equal(tameDesign.bodyVariant, 'transparent-90s');
  assert.equal(nujabesDesign.bodyVariant, 'lofi-deck');
  assert.equal(tylerDesign.isUserCustomized, false);
  assert.ok(tylerDesign.stickers.length >= 1);

  // Different random seeds vary auto-randomized decorations while preserving the song's physical body
  const variants = new Set<string>();
  for (const seed of [11, 22, 33, 44, 55, 66]) {
    const rolled = getCassetteDesignForTrack(tylerTrack, undefined, seed);
    assert.equal(rolled.bodyVariant, 'classic-70s');
    assert.equal(rolled.isUserCustomized, false);
    variants.add(`${rolled.shell}|${rolled.labelStyle}|${rolled.stickers.join(',')}|${rolled.washiTape}`);
  }
  assert.ok(variants.size > 1, 'Auto-randomization should produce varied cohesive decorations across seeds');

  // User customization layers sit on top without changing the song's physical body
  // Legacy sticker IDs seamlessly migrate into physical sticker placements
  const customized = getCassetteDesignForTrack(
    daftTrack,
    {
      shell: 'ivory',
      stickers: ['vibing-cat', 'nyan-sparkle', 'chill-frog', 'star'],
      washiTape: 'rainbow',
      customNote: 'Roadtrip Mix',
      isUserCustomized: true,
    },
    999
  );
  assert.equal(customized.bodyVariant, 'cyber-studio');
  assert.equal(customized.isUserCustomized, true);
  assert.equal(customized.shell, 'ivory');
  assert.equal(customized.stickerPlacements.length, 4);
  assert.equal(customized.stickers[0], resolvePhysicalStickerId('vibing-cat'));
  assert.equal(customized.sticker, resolvePhysicalStickerId('vibing-cat'));
  assert.equal(customized.washiTape, 'rainbow');
  assert.equal(customized.customNote, 'Roadtrip Mix');
});

test('decideVideoLoadAction resumes in-place on pause/unpause and reloads only on track or nonce change', () => {
  // Pausing an already-loaded song (even when playbackNonce > 0) must NOT reload or cue from 0
  assert.equal(
    decideVideoLoadAction({
      activeYoutubeId: 'a5uQMwRMHcs',
      loadedYoutubeId: 'a5uQMwRMHcs',
      playbackNonce: 4,
      loadedNonce: 4,
      isPlaying: false,
    }),
    'none'
  );

  // Unpausing the same loaded song must NOT reload from 0:00
  assert.equal(
    decideVideoLoadAction({
      activeYoutubeId: 'a5uQMwRMHcs',
      loadedYoutubeId: 'a5uQMwRMHcs',
      playbackNonce: 4,
      loadedNonce: 4,
      isPlaying: true,
    }),
    'none'
  );

  // Advancing to a new song (or Repeat One incrementing playbackNonce) must load-and-play
  assert.equal(
    decideVideoLoadAction({
      activeYoutubeId: 'sBzrzS1Ag_g',
      loadedYoutubeId: 'a5uQMwRMHcs',
      playbackNonce: 5,
      loadedNonce: 4,
      isPlaying: true,
    }),
    'load-and-play'
  );
  assert.equal(
    decideVideoLoadAction({
      activeYoutubeId: 'a5uQMwRMHcs',
      loadedYoutubeId: 'a5uQMwRMHcs',
      playbackNonce: 5,
      loadedNonce: 4,
      isPlaying: true,
    }),
    'load-and-play'
  );

  // Missing YouTube ID pauses cleanly
  assert.equal(
    decideVideoLoadAction({
      activeYoutubeId: null,
      loadedYoutubeId: 'a5uQMwRMHcs',
      playbackNonce: 5,
      loadedNonce: 4,
      isPlaying: true,
    }),
    'pause-empty'
  );
});

test('setQueueOrder preserves active track index and autoplay during drag-and-drop reordering', () => {
  let state = createInitialPlayerState([t1, t2, t3, t4]);
  state = { ...state, currentIndex: 1, isPlaying: true }; // playing t2
  const nonceBefore = state.playbackNonce;
  const [q0, q1, q2, q3] = state.queue;

  // Drag t4 to top and t2 to third position -> [q3, q0, q1, q2]
  state = setQueueOrder(state, [q3, q0, q1, q2]);
  assert.deepEqual(
    state.queue.map((t) => t.id),
    ['t4', 't1', 't2', 't3']
  );
  assert.equal(state.currentIndex, 2);
  assert.equal(getCurrentTrack(state)?.id, 't2');
  assert.equal(state.playbackNonce, nonceBefore);

  // Next autoplay advances smoothly to t3
  state = advanceQueue(state, 'auto');
  assert.equal(getCurrentTrack(state)?.id, 't3');
});

test('formatListeningTime computes concise estimated listening durations', () => {
  assert.equal(formatListeningTime([]), '');
  assert.equal(formatListeningTime([{ duration: 42 }]), '< 1 min');
  assert.equal(formatListeningTime([t1, t2, t3]), '11 min'); // 630s = 10.5 min -> 11 min
  assert.equal(formatListeningTime([t1, t2], 350), '< 1 min'); // 390 - 350 = 40s
  assert.equal(
    formatListeningTime([{ duration: 2400 }, { duration: 1500 }]),
    '1 hr 5 min'
  );
  assert.equal(formatListeningTime([{ duration: 3600 }]), '1 hr');
});

test('playlist cover builder helpers manage stickers, bounds, sanitization, and playlist cover updates', () => {
  let config = createDefaultCoverConfig('Midnight Drive');
  assert.equal(config.title, 'Midnight Drive');
  assert.equal(config.stickers.length, 0);

  // Add stickers and enforce MAX_COVER_STICKERS cap
  let lastUid = '';
  for (let i = 0; i < MAX_COVER_STICKERS + 2; i += 1) {
    const res = addCoverSticker(config, 'cat-vibe', () => `u-${i}`);
    config = res.config;
    lastUid = res.addedUid ?? '';
  }
  assert.equal(config.stickers.length, MAX_COVER_STICKERS);
  assert.equal(config.stickers[config.stickers.length - 1].uid, lastUid);

  // Move sticker clamps cleanly inside 10..90% safe thumbnail bounds
  config = moveCoverSticker(config, lastUid, 2, 99);
  const moved = config.stickers.find((s) => s.uid === lastUid)!;
  assert.equal(moved.x, 10);
  assert.equal(moved.y, 90);

  // Scale & rotate transforms clamp cleanly
  config = updateCoverStickerTransform(config, lastUid, {
    scaleDelta: 2,
    rotationDelta: -90,
  });
  const transformed = config.stickers.find((s) => s.uid === lastUid)!;
  assert.equal(transformed.scale, 1.75);
  assert.equal(transformed.rotation, -45);

  config = removeCoverSticker(config, lastUid);
  assert.equal(config.stickers.length, MAX_COVER_STICKERS - 1);

  // Randomize produces cohesive cover with title preserved
  const randomized = randomizeCoverConfig('Gym Tape', 42);
  assert.equal(randomized.title, 'Gym Tape');
  assert.equal(randomized.stickers.length, 2);

  // Image sanitizer allows HTTPS + raster data URLs and blocks SVG/XSS
  assert.equal(
    sanitizeCoverImageUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='),
    'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
  );
  assert.equal(sanitizeCoverImageUrl('data:image/svg+xml;base64,PHN2Zz4='), undefined);
  assert.equal(sanitizeCoverImageUrl('javascript:alert(1)'), undefined);

  // updatePlaylistCover attaches and clears builder cover cleanly
  let playlists = createPlaylist([], 'Roadtrip');
  const plId = playlists[0].id;
  playlists = updatePlaylistCover(playlists, plId, { type: 'builder', builder: randomized });
  assert.equal(playlists[0].cover?.type, 'builder');
  assert.equal(playlists[0].cover?.builder?.title, 'Gym Tape');

  playlists = updatePlaylistCover(playlists, plId, undefined);
  assert.equal(playlists[0].cover, undefined);
});

test('physical sticker placement supports free drag, pin-locking, eviction protection, and cover pinning', () => {
  assert.ok(PHYSICAL_STICKERS.length >= 20);
  assert.equal(resolvePhysicalStickerId('cat-this-is-fine'), 'cat-this-is-fine');
  assert.equal(resolvePhysicalStickerId('vibing-cat'), 'cat-this-is-fine');

  // Add stickers up to max cap of 3
  let placements: ReturnType<typeof addStickerPlacement>['placements'] = [];
  const r1 = addStickerPlacement(placements, 'cat-this-is-fine', 3, DEFAULT_CASSETTE_STICKER_SLOTS, () => 'p1');
  placements = r1.placements;
  const r2 = addStickerPlacement(placements, 'raccoon-stonks', 3, DEFAULT_CASSETTE_STICKER_SLOTS, () => 'p2');
  placements = r2.placements;
  const r3 = addStickerPlacement(placements, 'groovy-sun', 3, DEFAULT_CASSETTE_STICKER_SLOTS, () => 'p3');
  placements = r3.placements;
  assert.equal(placements.length, 3);

  // Drag p1 freely within bounds
  placements = moveStickerPlacement(placements, 'p1', 42, 65, { minX: 8, maxX: 92, minY: 10, maxY: 90 });
  assert.equal(placements.find((p) => p.uid === 'p1')?.x, 42);
  assert.equal(placements.find((p) => p.uid === 'p1')?.y, 65);

  // Pin p1 -> dragging p1 is now blocked
  placements = toggleStickerPin(placements, 'p1');
  assert.equal(placements.find((p) => p.uid === 'p1')?.pinned, true);
  placements = moveStickerPlacement(placements, 'p1', 80, 20);
  assert.equal(placements.find((p) => p.uid === 'p1')?.x, 42);
  assert.equal(placements.find((p) => p.uid === 'p1')?.y, 65);

  // Adding a 4th sticker evicts oldest UNPINNED sticker (p2), keeping pinned p1 intact
  const r4 = addStickerPlacement(placements, 'retro-90s', 3, DEFAULT_CASSETTE_STICKER_SLOTS, () => 'p4');
  placements = r4.placements;
  assert.deepEqual(
    placements.map((p) => p.uid),
    ['p1', 'p3', 'p4']
  );

  // Transform scale & rotation clamps cleanly
  placements = updateStickerTransform(placements, 'p4', { scaleDelta: 5, rotationDelta: 120 });
  const p4 = placements.find((p) => p.uid === 'p4')!;
  assert.equal(p4.scale, 1.75);
  assert.equal(p4.rotation, 45);

  // Remove placement works
  placements = removeStickerPlacement(placements, 'p3');
  assert.deepEqual(
    placements.map((p) => p.uid),
    ['p1', 'p4']
  );

  // Realism metrics are deterministic per sticker
  const m1 = getStickerRealismMetrics('p1', 'enamel');
  const m2 = getStickerRealismMetrics('p1', 'enamel');
  assert.deepEqual(m1, m2);

  // Cover builder pinning locks cover sticker movement too
  let cover = createDefaultCoverConfig('Sticker Tape');
  const addedCover = addCoverSticker(cover, 'cat-this-is-fine', () => 'c1');
  cover = addedCover.config;
  cover = moveCoverSticker(cover, 'c1', 35, 40);
  assert.equal(cover.stickers[0].x, 35);
  cover = toggleCoverStickerPin(cover, 'c1');
  assert.equal(cover.stickers[0].pinned, true);
  cover = moveCoverSticker(cover, 'c1', 75, 80);
  assert.equal(cover.stickers[0].x, 35);
  assert.equal(cover.stickers[0].y, 40);
});

import {
  parseLrcLibYaml,
  parseTtml,
  getWordPlaybackStatus,
  getEffectivePlaybackTime,
  getActiveInterlude,
  determineTimingMode,
  sanitizeLyricsSettings,
  DEFAULT_LYRICS_SETTINGS,
} from './lyrics';

test('parseLrcLibYaml, Enhanced LRC, and parseTtml extract accurate word-level timings', () => {
  const sampleYaml = [
    "version: '1.0'",
    'metadata:',
    '  title: Instant Crush',
    '  artist: Daft Punk',
    'lines:',
    "- text: I didn't want to forget",
    '  start_ms: 29240',
    '  end_ms: 32314',
    '  words:',
    "  - text: 'I '",
    '    start_ms: 29240',
    "  - text: 'didn''t '",
    '    start_ms: 29307',
    "  - text: 'want '",
    '    start_ms: 29813',
    "  - text: 'to '",
    '    start_ms: 30373',
    '  - text: forget',
    '    start_ms: 31572',
    'plain: |',
    "  I didn't want to forget",
  ].join('\n');

  const yamlLines = parseLrcLibYaml(sampleYaml);
  assert.equal(yamlLines.length, 1);
  assert.equal(yamlLines[0].words?.length, 5);
  assert.equal(yamlLines[0].words?.[1].text, "didn't ");
  assert.equal(yamlLines[0].words?.[1].time, 29.307);
  assert.equal(yamlLines[0].words?.[1].endTime, 29.813);
  assert.equal(determineTimingMode({ synced: yamlLines, plain: null }), 'word');

  const enhancedLrc =
    '[00:10.00] <00:10.00>But <00:10.40>I <00:10.80>wait <00:11.60>for <00:12.00>you';
  const enhancedLines = parseLrc(enhancedLrc);
  assert.equal(enhancedLines.length, 1);
  assert.equal(enhancedLines[0].text, 'But I wait for you');
  assert.equal(enhancedLines[0].words?.length, 5);
  assert.equal(determineTimingMode({ synced: enhancedLines, plain: null }), 'word');

  const lineOnly = parseLrc('[00:04.00] Line level only');
  assert.equal(determineTimingMode({ synced: lineOnly, plain: null }), 'line');

  const sampleTtml =
    '<tt><body><div><p begin="00:05.000" end="00:08.000"><span begin="00:05.000" end="00:05.800">Hello</span> <span begin="00:05.900" end="00:07.500">world</span></p></div></body></tt>';
  const ttmlLines = parseTtml(sampleTtml);
  assert.equal(ttmlLines.length, 1);
  assert.equal(ttmlLines[0].words?.length, 2);
  assert.equal(ttmlLines[0].words?.[0].text, 'Hello ');
  assert.equal(ttmlLines[0].words?.[1].endTime, 7.5);
});

test('word progress sweep, 60fps clock anchoring, interludes, and lyrics settings sanitization behave accurately', () => {
  const words = [
    { text: 'But ', time: 10.0, endTime: 10.5 },
    { text: 'you', time: 10.5, endTime: 12.0 },
  ];

  // Before first word
  assert.equal(getWordPlaybackStatus(words[0], words[1], 9.5).state, 'upcoming');
  // Mid-way through sustained second word ("you", 1.5s long -> isHeld = true)
  const mid = getWordPlaybackStatus(words[1], undefined, 11.2);
  assert.equal(mid.state, 'active');
  assert.ok(mid.progress > 0.3 && mid.progress < 0.8);
  assert.equal(mid.isHeld, true);
  // After word completes
  assert.equal(getWordPlaybackStatus(words[1], undefined, 12.5).state, 'past');

  // Effective playback time freezes on pause and caps jitter drift when playing
  assert.equal(
    getEffectivePlaybackTime({
      anchorTimeSec: 14.2,
      anchorPerfMs: 1000,
      nowPerfMs: 2500,
      isPlaying: false,
      durationSec: 180,
    }),
    14.2
  );
  const playingTime = getEffectivePlaybackTime({
    anchorTimeSec: 14.2,
    anchorPerfMs: 1000,
    nowPerfMs: 1200,
    isPlaying: true,
    durationSec: 180,
  });
  assert.ok(Math.abs(playingTime - 14.4) < 0.001);
  const cappedTime = getEffectivePlaybackTime({
    anchorTimeSec: 14.2,
    anchorPerfMs: 1000,
    nowPerfMs: 5000,
    isPlaying: true,
    durationSec: 180,
  });
  assert.ok(Math.abs(cappedTime - 14.65) < 0.001);

  // Interlude detection works on long intro & mid-song instrumental breaks
  const lines = [
    { time: 12.0, endTime: 15.0, text: 'First verse' },
    { time: 28.0, endTime: 32.0, text: 'Second verse' },
  ];
  const introGap = getActiveInterlude(lines, 5.0, -1);
  assert.ok(introGap?.active);
  assert.equal(introGap?.insertBeforeIndex, 0);

  const midGap = getActiveInterlude(lines, 20.0, 0);
  assert.ok(midGap?.active);
  assert.equal(midGap?.insertBeforeIndex, 1);
  assert.equal(getActiveInterlude(lines, 13.0, 0), null);

  // Settings sanitizer preserves valid fields and recovers safely from invalid fields
  const clean = sanitizeLyricsSettings({
    placement: 'side',
    background: 'artwork',
    motionIntensity: 'expressive',
    alignment: 'center',
    focusBlur: false,
    fontScale: 'large',
  });
  assert.deepEqual(clean, {
    placement: 'side',
    background: 'artwork',
    motionIntensity: 'expressive',
    alignment: 'center',
    focusBlur: false,
    fontScale: 'large',
  });
  assert.deepEqual(
    sanitizeLyricsSettings({ placement: 'bogus' as 'deck' }),
    DEFAULT_LYRICS_SETTINGS
  );
});




