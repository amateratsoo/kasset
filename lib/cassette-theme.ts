import type { Track } from './types';
import {
  DEFAULT_CASSETTE_STICKER_SLOTS,
  MAX_CASSETTE_STICKERS,
  getPhysicalStickerById,
  resolvePhysicalStickerId,
  type StickerPlacement,
} from './physical-stickers';

/**
 * Physical cassette body architecture — ALWAYS determined by the song's
 * mood, genre, or era (distinct silhouette, cutout window, screws, hubs, and texture).
 */
export type CassetteBodyVariant =
  | 'classic-70s'
  | 'transparent-90s'
  | 'cyber-studio'
  | 'lofi-deck'
  | 'metal-pro'
  | 'mini-pocket';

export type CassetteShellId =
  | 'charcoal'
  | 'smoke'
  | 'ivory'
  | 'amber'
  | 'cobalt'
  | 'crimson'
  | 'mint'
  | 'lavender';

export type CassetteLabelStyle =
  | 'racing-stripe'
  | 'twin-band'
  | 'studio-slash'
  | 'ruled-mixtape'
  | 'chrome-grid';

export type CassetteStickerCategory = 'meme' | 'classic';

export type CassetteStickerId = string;

export type WashiTapeStyle = 'none' | 'checkered' | 'rainbow' | 'pastel-dots' | 'kraft';

export interface CassetteBodySpec {
  id: CassetteBodyVariant;
  name: string;
  eraTag: string;
  cornerClass: string;
  windowShape: 'stadium' | 'panoramic' | 'porthole' | 'slit' | 'trapezoid' | 'binocular';
  screwStyle: 'phillips' | 'hex' | 'flathead' | 'chrome';
  hubStyle: 'standard-6' | 'metal-3' | 'vintage-cream' | 'gunmetal-6' | 'spoked-playful';
  textureStyle: 'ribs' | 'clear-frame' | 'vents' | 'dimples' | 'knurled' | 'glossy';
  bridgeStyle: 'standard' | 'exposed-rollers' | 'dual-step' | 'heavy-rivet';
}

export interface CassetteDesign {
  /** Layer 0: Song-driven physical body architecture */
  bodyVariant: CassetteBodyVariant;
  bodySpec: CassetteBodySpec;
  /** Decorative layers (user-customized or auto-randomized) */
  shell: CassetteShellId;
  labelStyle: CassetteLabelStyle;
  accentColor: string;
  stripeMidColor: string;
  stripeLowColor: string;
  secondaryColor: string;
  tapeType: 'C-60' | 'C-90' | 'TYPE II CrO2' | 'METAL IV';
  /** Legacy primary sticker (kept synced with stickerPlacements[0] for compatibility) */
  sticker: CassetteStickerId;
  /** Legacy sticker ID list (kept synced with stickerPlacements) */
  stickers: CassetteStickerId[];
  /** Freely positioned, draggable, pinnable physical stickers on the cassette */
  stickerPlacements: StickerPlacement[];
  /** Optional diagonal masking / washi tape decal */
  washiTape: WashiTapeStyle;
  sideLabel: 'SIDE A' | 'SIDE B';
  customNote: string;
  serialCode: string;
  isUserCustomized: boolean;
}

export interface CassetteCustomization {
  shell?: CassetteShellId;
  labelStyle?: CassetteLabelStyle;
  accentColor?: string;
  sticker?: CassetteStickerId;
  stickers?: CassetteStickerId[];
  stickerPlacements?: StickerPlacement[];
  washiTape?: WashiTapeStyle;
  customNote?: string;
  /** Set true whenever saved by the user; undefined/false for auto-randomized layers */
  isUserCustomized?: boolean;
}

export const CASSETTE_BODIES: Record<CassetteBodyVariant, CassetteBodySpec> = {
  'classic-70s': {
    id: 'classic-70s',
    name: 'Classic 70s Deck',
    eraTag: '70s Soul & Hip-Hop',
    cornerClass: 'rounded-[11px]',
    windowShape: 'stadium',
    screwStyle: 'phillips',
    hubStyle: 'standard-6',
    textureStyle: 'ribs',
    bridgeStyle: 'standard',
  },
  'transparent-90s': {
    id: 'transparent-90s',
    name: '90s Clear Shell',
    eraTag: '90s Dream & Indie',
    cornerClass: 'rounded-[12px]',
    windowShape: 'panoramic',
    screwStyle: 'chrome',
    hubStyle: 'standard-6',
    textureStyle: 'clear-frame',
    bridgeStyle: 'exposed-rollers',
  },
  'cyber-studio': {
    id: 'cyber-studio',
    name: 'Studio Master DAT',
    eraTag: 'Synth & Electronic',
    cornerClass: 'rounded-[6px]',
    windowShape: 'porthole',
    screwStyle: 'hex',
    hubStyle: 'metal-3',
    textureStyle: 'vents',
    bridgeStyle: 'dual-step',
  },
  'lofi-deck': {
    id: 'lofi-deck',
    name: 'Lo-Fi Warm Tape',
    eraTag: 'Jazz & Lo-Fi',
    cornerClass: 'rounded-[14px]',
    windowShape: 'slit',
    screwStyle: 'flathead',
    hubStyle: 'vintage-cream',
    textureStyle: 'dimples',
    bridgeStyle: 'standard',
  },
  'metal-pro': {
    id: 'metal-pro',
    name: 'Metal IV Master',
    eraTag: 'Alt & Rock',
    cornerClass: 'rounded-[7px]',
    windowShape: 'trapezoid',
    screwStyle: 'hex',
    hubStyle: 'gunmetal-6',
    textureStyle: 'knurled',
    bridgeStyle: 'heavy-rivet',
  },
  'mini-pocket': {
    id: 'mini-pocket',
    name: 'Pocket Walkman',
    eraTag: 'Pop & Funk',
    cornerClass: 'rounded-[15px]',
    windowShape: 'binocular',
    screwStyle: 'chrome',
    hubStyle: 'spoked-playful',
    textureStyle: 'glossy',
    bridgeStyle: 'standard',
  },
};

export const CASSETTE_SHELLS: Record<
  CassetteShellId,
  {
    name: string;
    shortName: string;
    shellBg: string;
    border: string;
    bridgeBg: string;
    screwBg: string;
    screwSlot: string;
    collarBg: string;
    textOnShell: string;
    swatch: string;
    isTranslucent?: boolean;
    isLightShell?: boolean;
  }
> = {
  charcoal: {
    name: 'Anodized Charcoal',
    shortName: 'Charcoal',
    shellBg: 'linear-gradient(180deg, #2D3036 0%, #202328 52%, #181A1E 100%)',
    border: 'rgba(255,255,255,0.14)',
    bridgeBg: 'linear-gradient(180deg, #292C32 0%, #1A1C20 100%)',
    screwBg: '#4A4F59',
    screwSlot: 'rgba(0,0,0,0.68)',
    collarBg: '#15171B',
    textOnShell: '#A5ACB8',
    swatch: '#23262C',
  },
  smoke: {
    name: 'Crystal Clear',
    shortName: 'Crystal',
    shellBg:
      'linear-gradient(180deg, rgba(226,236,244,0.34) 0%, rgba(190,206,218,0.22) 52%, rgba(155,172,186,0.28) 100%)',
    border: 'rgba(235,245,255,0.42)',
    bridgeBg:
      'linear-gradient(180deg, rgba(220,232,242,0.36) 0%, rgba(175,190,204,0.26) 100%)',
    screwBg: '#B8C3CE',
    screwSlot: 'rgba(20,28,36,0.55)',
    collarBg: '#1D2128',
    textOnShell: '#DCE4EE',
    swatch: '#B9C7D4',
    isTranslucent: true,
  },
  ivory: {
    name: 'Vintage Ivory',
    shortName: 'Ivory',
    shellBg: 'linear-gradient(180deg, #D8D1C0 0%, #C8C0AE 55%, #B9B09D 100%)',
    border: 'rgba(255,252,244,0.72)',
    bridgeBg: 'linear-gradient(180deg, #CFC7B5 0%, #B4AB97 100%)',
    screwBg: '#8E8778',
    screwSlot: 'rgba(24,22,18,0.6)',
    collarBg: '#A8A08E',
    textOnShell: '#4F4A3F',
    swatch: '#CEC6B4',
    isLightShell: true,
  },
  amber: {
    name: 'Translucent Amber',
    shortName: 'Amber',
    shellBg:
      'linear-gradient(180deg, rgba(168,94,24,0.84) 0%, rgba(114,58,12,0.88) 56%, rgba(78,38,7,0.92) 100%)',
    border: 'rgba(255,204,132,0.38)',
    bridgeBg:
      'linear-gradient(180deg, rgba(148,80,18,0.88) 0%, rgba(88,44,9,0.92) 100%)',
    screwBg: '#C78A47',
    screwSlot: 'rgba(42,18,4,0.68)',
    collarBg: '#2B1506',
    textOnShell: '#F5CEA2',
    swatch: '#A45A17',
    isTranslucent: true,
  },
  cobalt: {
    name: 'Retro Sky Blue',
    shortName: 'Sky Blue',
    shellBg: 'linear-gradient(180deg, #1E9BE8 0%, #1582CA 56%, #106DAC 100%)',
    border: 'rgba(175,228,255,0.42)',
    bridgeBg: 'linear-gradient(180deg, #1A8DD6 0%, #0F67A3 100%)',
    screwBg: '#125380',
    screwSlot: 'rgba(6,28,46,0.65)',
    collarBg: '#1277BA',
    textOnShell: '#E2F4FF',
    swatch: '#1A8CD8',
  },
  crimson: {
    name: 'Studio Ruby',
    shortName: 'Ruby',
    shellBg: 'linear-gradient(180deg, #74212C 0%, #4E141D 58%, #360D14 100%)',
    border: 'rgba(255,155,170,0.28)',
    bridgeBg: 'linear-gradient(180deg, #621B24 0%, #3E1017 100%)',
    screwBg: '#AC5966',
    screwSlot: 'rgba(30,6,10,0.68)',
    collarBg: '#280A0F',
    textOnShell: '#F0B6BF',
    swatch: '#74212C',
  },
  mint: {
    name: 'Tokyo Mint',
    shortName: 'Mint',
    shellBg: 'linear-gradient(180deg, #63C7AE 0%, #43A98F 58%, #2E8B73 100%)',
    border: 'rgba(210,255,244,0.48)',
    bridgeBg: 'linear-gradient(180deg, #4FB69C 0%, #2D816B 100%)',
    screwBg: '#246655',
    screwSlot: 'rgba(8,30,24,0.65)',
    collarBg: '#1E5B4C',
    textOnShell: '#E8FFF9',
    swatch: '#4FB69C',
    isTranslucent: true,
  },
  lavender: {
    name: 'Dream Lavender',
    shortName: 'Lavender',
    shellBg: 'linear-gradient(180deg, #8B7AD8 0%, #6D5BBF 58%, #5443A2 100%)',
    border: 'rgba(232,224,255,0.45)',
    bridgeBg: 'linear-gradient(180deg, #7B69CC 0%, #503F9A 100%)',
    screwBg: '#463787',
    screwSlot: 'rgba(18,12,42,0.65)',
    collarBg: '#392C73',
    textOnShell: '#F1ECFF',
    swatch: '#7967C9',
    isTranslucent: true,
  },
};

export const CASSETTE_ACCENTS = [
  {
    id: 'signal-orange',
    name: 'Sunset Orange',
    color: '#E85D2C',
    mid: '#F59B1A',
    low: '#F3D02A',
    secondary: '#F5EFE2',
  },
  {
    id: 'electric-cobalt',
    name: 'Retro Teal & Blue',
    color: '#12648A',
    mid: '#E7A73B',
    low: '#2694D8',
    secondary: '#F4F6F8',
  },
  {
    id: 'acid-emerald',
    name: 'Teal & Vermilion',
    color: '#115D6E',
    mid: '#D93B32',
    low: '#1E8293',
    secondary: '#F3F1EC',
  },
  {
    id: 'golden-ochre',
    name: 'Trevi Mustard',
    color: '#F2B926',
    mid: '#1E2126',
    low: '#E59B16',
    secondary: '#FAF6EA',
  },
  {
    id: 'crimson-tape',
    name: 'Studio Crimson',
    color: '#C9323B',
    mid: '#E86A33',
    low: '#F0B43C',
    secondary: '#F6F0EC',
  },
  {
    id: 'plum-velvet',
    name: 'California Violet',
    color: '#8B5CF6',
    mid: '#64A9F5',
    low: '#C48EFB',
    secondary: '#F4F1FA',
  },
];

export interface CassetteStickerSpec {
  id: CassetteStickerId;
  label: string;
  badgeText: string;
  emoji?: string;
  category: CassetteStickerCategory;
  bg: string;
  textColor: string;
  tilt: number;
}

export const CASSETTE_STICKERS: CassetteStickerSpec[] = [
  {
    id: 'vibing-cat',
    label: 'Vibing Cat',
    badgeText: 'VIBE',
    emoji: '🐱',
    category: 'meme',
    bg: '#FFE27A',
    textColor: '#181A1F',
    tilt: -5,
  },
  {
    id: 'cool-cat',
    label: 'Cool Cat',
    badgeText: 'SO COOL',
    emoji: '😼',
    category: 'meme',
    bg: '#38BDF8',
    textColor: '#0F172A',
    tilt: 4,
  },
  {
    id: 'yelling-cat',
    label: 'No Skips Cat',
    badgeText: 'NO SKIPS',
    emoji: '🙀',
    category: 'meme',
    bg: '#FB7185',
    textColor: '#FFFFFF',
    tilt: -4,
  },
  {
    id: 'sleepy-cat',
    label: '2AM Lo-Fi Cat',
    badgeText: '2AM',
    emoji: '😴',
    category: 'meme',
    bg: '#C4B5FD',
    textColor: '#1E1B4B',
    tilt: 5,
  },
  {
    id: 'space-cat',
    label: 'Cosmic Cat',
    badgeText: 'ASTRO',
    emoji: '🐈',
    category: 'meme',
    bg: '#1E1B4B',
    textColor: '#FDE047',
    tilt: -6,
  },
  {
    id: 'nyan-sparkle',
    label: 'Nyan Pop',
    badgeText: 'NYAN',
    emoji: '🌈',
    category: 'meme',
    bg: '#F472B6',
    textColor: '#FFFFFF',
    tilt: 3,
  },
  {
    id: 'chill-frog',
    label: 'Chill Frog',
    badgeText: 'CHILL',
    emoji: '🐸',
    category: 'meme',
    bg: '#86EFAC',
    textColor: '#14532D',
    tilt: -3,
  },
  {
    id: 'certified-fire',
    label: 'Certified Heat',
    badgeText: 'BANGER',
    emoji: '🔥',
    category: 'meme',
    bg: '#EA582A',
    textColor: '#FFFFFF',
    tilt: 6,
  },
  {
    id: 'peak-sparkle',
    label: 'Peak Audio',
    badgeText: 'PEAK',
    emoji: '✨',
    category: 'meme',
    bg: '#FDE68A',
    textColor: '#78350F',
    tilt: -4,
  },
  {
    id: 'too-good-skull',
    label: 'Too Good',
    badgeText: 'REAL',
    emoji: '💀',
    category: 'meme',
    bg: '#181A1F',
    textColor: '#F8FAFC',
    tilt: 4,
  },
  {
    id: 'bongo-cat',
    label: 'Bongo Cat',
    badgeText: 'BONGO',
    emoji: '🐾',
    category: 'meme',
    bg: '#FDBA74',
    textColor: '#431407',
    tilt: -5,
  },
  {
    id: 'feels-cat',
    label: 'Feels Cat',
    badgeText: 'FEELS',
    emoji: '😿',
    category: 'meme',
    bg: '#93C5FD',
    textColor: '#1E3A8A',
    tilt: 3,
  },
  {
    id: 'star',
    label: 'Gold Star',
    badgeText: '★ HIT',
    category: 'classic',
    bg: '#E8A518',
    textColor: '#FFFFFF',
    tilt: -2,
  },
  {
    id: 'bolt',
    label: 'High Voltage',
    badgeText: '⚡ HI-NRG',
    category: 'classic',
    bg: '#1E5EDB',
    textColor: '#FFFFFF',
    tilt: 3,
  },
  {
    id: 'heart',
    label: 'Mixtape Heart',
    badgeText: '♥ FAV',
    category: 'classic',
    bg: '#D93B4E',
    textColor: '#FFFFFF',
    tilt: -3,
  },
  {
    id: 'hifi',
    label: 'Hi-Fi Stereo',
    badgeText: 'HR SOUND',
    category: 'classic',
    bg: '#17191E',
    textColor: '#FFFFFF',
    tilt: 0,
  },
  {
    id: 'mixtape',
    label: 'Mix 90',
    badgeText: 'MIX 90',
    category: 'classic',
    bg: '#115D6E',
    textColor: '#FFFFFF',
    tilt: 2,
  },
];

export const WASHI_TAPES: Array<{
  id: WashiTapeStyle;
  label: string;
  previewBg: string;
}> = [
  { id: 'none', label: 'None', previewBg: 'transparent' },
  {
    id: 'checkered',
    label: 'Checker',
    previewBg:
      'repeating-conic-gradient(#181A1F 0% 25%, #F8FAFC 0% 50%) 50% / 8px 8px',
  },
  {
    id: 'rainbow',
    label: 'Prism',
    previewBg:
      'linear-gradient(90deg, #FB7185 0%, #FBBF24 33%, #34D399 66%, #60A5FA 100%)',
  },
  {
    id: 'pastel-dots',
    label: 'Polka',
    previewBg:
      'radial-gradient(circle, #F472B6 2px, transparent 2.5px) 0 0 / 8px 8px, #FEF3C7',
  },
  {
    id: 'kraft',
    label: 'Masking',
    previewBg:
      'repeating-linear-gradient(45deg, #E5D4B3 0 6px, #DCC8A1 6px 12px)',
  },
];

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function seededPick<T>(items: readonly T[], seed: number, salt: number): T {
  const mixed = Math.abs(Math.imul(seed ^ (salt * 2654435761), 1597334677));
  return items[mixed % items.length];
}

interface SongMoodProfile {
  bodyVariant: CassetteBodyVariant;
  tapeType: CassetteDesign['tapeType'];
  shells: CassetteShellId[];
  labelStyles: CassetteLabelStyle[];
  accentIndices: number[];
  stickerPool: CassetteStickerId[];
  washiPool: WashiTapeStyle[];
}

/**
 * Maps a track's artist, title, and album cues to a physical cassette body
 * architecture plus a cohesive pool of song-appropriate decoration choices.
 */
export function resolveSongMoodProfile(track: Track | null): SongMoodProfile {
  if (!track) {
    return {
      bodyVariant: 'classic-70s',
      tapeType: 'C-90',
      shells: ['charcoal'],
      labelStyles: ['racing-stripe'],
      accentIndices: [0],
      stickerPool: ['groovy-sun'],
      washiPool: ['none'],
    };
  }

  const hay = `${track.title} ${track.artist} ${track.album ?? ''}`.toLowerCase();
  const h = hashString(`${track.id}:${track.title}:${track.artist}`);

  // 1. Lo-Fi / Jazz / Instrumental / Chill -> Lo-Fi Warm Tape body
  if (
    hay.includes('nujabes') ||
    hay.includes('lofi') ||
    hay.includes('lo-fi') ||
    hay.includes('jazz') ||
    hay.includes('khruangbin') ||
    hay.includes('chill') ||
    hay.includes('study')
  ) {
    return {
      bodyVariant: 'lofi-deck',
      tapeType: 'C-60',
      shells: ['ivory', 'amber', 'mint'],
      labelStyles: ['ruled-mixtape', 'twin-band', 'racing-stripe'],
      accentIndices: [2, 3, 0],
      stickerPool: [
        'raccoon-chill',
        'retro-stay-up',
        'groovy-daisy',
        'retro-dont-worry',
        'raccoon-raincoat',
        'badge-2am',
      ],
      washiPool: ['kraft', 'pastel-dots', 'none'],
    };
  }

  // 2. Warm Soul / Modern Hip-Hop / Classic Groove -> Classic 70s Deck
  if (
    hay.includes('tyler') ||
    hay.includes('flower boy') ||
    hay.includes('frank ocean') ||
    hay.includes('mac miller') ||
    hay.includes('sza') ||
    hay.includes('soul') ||
    hay.includes('kendrick')
  ) {
    return {
      bodyVariant: 'classic-70s',
      tapeType: hay.includes('mac miller') ? 'C-60' : 'C-90',
      shells: ['charcoal', 'amber', 'ivory'],
      labelStyles: ['racing-stripe', 'ruled-mixtape', 'twin-band'],
      accentIndices: [0, 3, 4],
      stickerPool: [
        'groovy-sun',
        'groovy-cherries',
        'groovy-peace',
        'cat-this-is-fine',
        'groovy-heart',
        'retro-dont-worry',
      ],
      washiPool: ['none', 'kraft', 'checkered'],
    };
  }

  // 3. Electronic / French House / Synth -> Cyber Studio DAT body
  if (
    hay.includes('daft punk') ||
    hay.includes('parcels') ||
    hay.includes('synth') ||
    hay.includes('electronic') ||
    hay.includes('justice') ||
    hay.includes('kaytranada')
  ) {
    return {
      bodyVariant: 'cyber-studio',
      tapeType: 'METAL IV',
      shells: ['cobalt', 'charcoal', 'smoke'],
      labelStyles: ['twin-band', 'chrome-grid', 'studio-slash'],
      accentIndices: [1, 5, 0],
      stickerPool: [
        'retro-boombox',
        'retro-90s',
        'retro-yolo',
        'retro-cool',
        'groovy-trippy-smile',
        'raccoon-detective',
      ],
      washiPool: ['none', 'rainbow', 'checkered'],
    };
  }

  // 4. Dream Pop / Psychedelic / Bedroom Indie -> 90s Clear Translucent Shell
  if (
    hay.includes('tame impala') ||
    hay.includes('currents') ||
    hay.includes('men i trust') ||
    hay.includes('beach house') ||
    hay.includes('clairo') ||
    hay.includes('indie') ||
    hay.includes('dream')
  ) {
    return {
      bodyVariant: 'transparent-90s',
      tapeType: 'TYPE II CrO2',
      shells: ['smoke', 'lavender', 'mint'],
      labelStyles: ['studio-slash', 'twin-band', 'racing-stripe'],
      accentIndices: [5, 1, 2],
      stickerPool: [
        'retro-rainbow',
        'groovy-flower',
        'groovy-trippy-smile',
        'retro-stay-up',
        'groovy-daisy',
        'raccoon-raincoat',
      ],
      washiPool: ['pastel-dots', 'rainbow', 'none'],
    };
  }

  // 5. Alt Rock / Trip-Hop / Dark -> Metal IV Pro body
  if (
    hay.includes('radiohead') ||
    hay.includes('rock') ||
    hay.includes('gorillaz') ||
    hay.includes('portishead') ||
    hay.includes('metal') ||
    hay.includes('punk') ||
    hay.includes('arctic')
  ) {
    return {
      bodyVariant: 'metal-pro',
      tapeType: 'METAL IV',
      shells: ['crimson', 'charcoal', 'smoke'],
      labelStyles: ['chrome-grid', 'studio-slash', 'ruled-mixtape'],
      accentIndices: [4, 0, 3],
      stickerPool: [
        'cat-this-is-fine',
        'raccoon-stonks',
        'raccoon-detective',
        'retro-ticket',
        'retro-yolo',
        'badge-no-skips',
      ],
      washiPool: ['checkered', 'none', 'kraft'],
    };
  }

  // 6. Deterministic physical body architecture from track identity
  const allBodies: CassetteBodyVariant[] = [
    'classic-70s',
    'transparent-90s',
    'cyber-studio',
    'lofi-deck',
    'metal-pro',
    'mini-pocket',
  ];
  const chosenBody = allBodies[h % allBodies.length];
  const fallbackMap: Record<CassetteBodyVariant, SongMoodProfile> = {
    'classic-70s': {
      bodyVariant: 'classic-70s',
      tapeType: 'C-90',
      shells: ['charcoal', 'ivory', 'amber'],
      labelStyles: ['racing-stripe', 'ruled-mixtape'],
      accentIndices: [0, 3],
      stickerPool: ['groovy-sun', 'groovy-cherries', 'groovy-peace', 'groovy-heart'],
      washiPool: ['none', 'kraft'],
    },
    'transparent-90s': {
      bodyVariant: 'transparent-90s',
      tapeType: 'TYPE II CrO2',
      shells: ['smoke', 'lavender', 'mint'],
      labelStyles: ['studio-slash', 'twin-band'],
      accentIndices: [5, 1],
      stickerPool: ['retro-rainbow', 'groovy-daisy', 'retro-stay-up', 'groovy-flower'],
      washiPool: ['rainbow', 'pastel-dots', 'none'],
    },
    'cyber-studio': {
      bodyVariant: 'cyber-studio',
      tapeType: 'METAL IV',
      shells: ['cobalt', 'charcoal', 'smoke'],
      labelStyles: ['chrome-grid', 'twin-band'],
      accentIndices: [1, 5],
      stickerPool: ['retro-boombox', 'retro-cool', 'retro-90s', 'retro-yolo'],
      washiPool: ['none', 'checkered'],
    },
    'lofi-deck': {
      bodyVariant: 'lofi-deck',
      tapeType: 'C-60',
      shells: ['ivory', 'amber', 'mint'],
      labelStyles: ['ruled-mixtape', 'twin-band'],
      accentIndices: [2, 3],
      stickerPool: ['raccoon-chill', 'retro-stay-up', 'groovy-daisy', 'raccoon-raincoat'],
      washiPool: ['kraft', 'pastel-dots'],
    },
    'metal-pro': {
      bodyVariant: 'metal-pro',
      tapeType: 'METAL IV',
      shells: ['crimson', 'charcoal'],
      labelStyles: ['chrome-grid', 'studio-slash'],
      accentIndices: [4, 0],
      stickerPool: ['cat-this-is-fine', 'raccoon-stonks', 'raccoon-detective', 'retro-ticket'],
      washiPool: ['checkered', 'none'],
    },
    'mini-pocket': {
      bodyVariant: 'mini-pocket',
      tapeType: 'C-60',
      shells: ['mint', 'cobalt', 'lavender', 'ivory'],
      labelStyles: ['racing-stripe', 'studio-slash', 'twin-band'],
      accentIndices: [0, 3, 5],
      stickerPool: ['retro-90s', 'groovy-flower', 'retro-dont-worry', 'raccoon-chill'],
      washiPool: ['pastel-dots', 'rainbow', 'none'],
    },
  };

  return fallbackMap[chosenBody];
}

function buildPlacementsFromIds(
  ids: CassetteStickerId[],
  seed: number
): StickerPlacement[] {
  return ids
    .map((rawId) => resolvePhysicalStickerId(rawId))
    .filter((id): id is string => Boolean(id))
    .slice(0, MAX_CASSETTE_STICKERS)
    .map((stickerId, idx) => {
      const slot =
        DEFAULT_CASSETTE_STICKER_SLOTS[idx % DEFAULT_CASSETTE_STICKER_SLOTS.length];
      const def = getPhysicalStickerById(stickerId);
      const jitter = (((seed >> (idx * 3)) % 7) - 3) * 1.4;
      const baseTilt = def ? def.defaultTilt : slot.rotation;
      return {
        uid: `auto-${seed}-${idx}-${stickerId}`,
        stickerId,
        x: slot.x,
        y: slot.y,
        scale: slot.scale ?? 0.96,
        rotation: Math.round((baseTilt + jitter) * 10) / 10,
        pinned: false,
      };
    });
}

/**
 * Generates a cohesive, playful, song-appropriate randomized decoration layer
 * for an untouched cassette using a numeric seed.
 */
export function generateAutoDecorationForTrack(
  track: Track | null,
  randomSeed: number
): CassetteCustomization {
  const profile = resolveSongMoodProfile(track);
  const shell = seededPick(profile.shells, randomSeed, 11);
  const labelStyle = seededPick(profile.labelStyles, randomSeed, 23);
  const accentIdx = seededPick(profile.accentIndices, randomSeed, 37);
  const accent = CASSETTE_ACCENTS[accentIdx] ?? CASSETTE_ACCENTS[0];
  const washiTape = seededPick(profile.washiPool, randomSeed, 53);

  // Pick 1 or 2 distinct cohesive physical stickers placed cleanly along the shell edges
  const firstSticker = seededPick(profile.stickerPool, randomSeed, 71);
  const wantSecond = Math.abs(Math.imul(randomSeed, 97)) % 10 < 6;
  const remainingPool = profile.stickerPool.filter((s) => s !== firstSticker);
  const stickers: CassetteStickerId[] = [firstSticker];
  if (wantSecond && remainingPool.length > 0) {
    stickers.push(seededPick(remainingPool, randomSeed, 89));
  }
  const stickerPlacements = buildPlacementsFromIds(stickers, randomSeed);

  return {
    shell,
    labelStyle,
    accentColor: accent.color,
    sticker: stickers[0],
    stickers,
    stickerPlacements,
    washiTape,
    customNote: '',
    isUserCustomized: false,
  };
}

export function normalizeStickerList(
  custom?: CassetteCustomization
): CassetteStickerId[] | undefined {
  if (!custom) return undefined;
  if (Array.isArray(custom.stickerPlacements)) {
    return custom.stickerPlacements.map((p) => p.stickerId).slice(0, MAX_CASSETTE_STICKERS);
  }
  if (Array.isArray(custom.stickers)) {
    return custom.stickers
      .filter((s) => s !== 'none')
      .map((s) => resolvePhysicalStickerId(s) ?? s)
      .slice(0, MAX_CASSETTE_STICKERS);
  }
  if (custom.sticker !== undefined) {
    if (custom.sticker === 'none') return [];
    const resolved = resolvePhysicalStickerId(custom.sticker);
    return resolved ? [resolved] : [];
  }
  return undefined;
}

/**
 * Builds the complete cassette design by combining:
 * 1. Layer 0 (Physical Body): ALWAYS derived from the song's mood, genre, or era
 * 2. Decorative Layers: User customization if present, otherwise cohesive auto-randomized decorations
 */
export function getCassetteDesignForTrack(
  track: Track | null,
  userCustom?: CassetteCustomization,
  autoRandomSeed?: number
): CassetteDesign {
  const profile = resolveSongMoodProfile(track);
  const bodySpec = CASSETTE_BODIES[profile.bodyVariant];
  const baseHash = track
    ? hashString(`${track.id}:${track.title}:${track.artist}`)
    : 0;

  const autoSeed =
    typeof autoRandomSeed === 'number' && Number.isFinite(autoRandomSeed)
      ? autoRandomSeed
      : baseHash;

  const autoLayer = generateAutoDecorationForTrack(track, autoSeed);
  const hasUserOverride = Boolean(
    userCustom &&
      (userCustom.isUserCustomized ||
        userCustom.shell !== undefined ||
        userCustom.labelStyle !== undefined ||
        userCustom.accentColor !== undefined ||
        userCustom.sticker !== undefined ||
        userCustom.stickers !== undefined ||
        userCustom.stickerPlacements !== undefined ||
        userCustom.washiTape !== undefined ||
        (userCustom.customNote !== undefined && userCustom.customNote.length > 0))
  );

  const shell = userCustom?.shell ?? autoLayer.shell ?? 'charcoal';
  const labelStyle = userCustom?.labelStyle ?? autoLayer.labelStyle ?? 'racing-stripe';
  const accentColor =
    userCustom?.accentColor ?? autoLayer.accentColor ?? CASSETTE_ACCENTS[0].color;
  const chosenAccent =
    CASSETTE_ACCENTS.find((a) => a.color === accentColor) ?? CASSETTE_ACCENTS[0];

  let stickerPlacements: StickerPlacement[];
  if (Array.isArray(userCustom?.stickerPlacements)) {
    stickerPlacements = userCustom.stickerPlacements
      .map((p) => {
        const resolved = resolvePhysicalStickerId(p.stickerId);
        return resolved ? { ...p, stickerId: resolved } : null;
      })
      .filter((p): p is StickerPlacement => Boolean(p))
      .slice(0, MAX_CASSETTE_STICKERS);
  } else {
    const legacyIds = normalizeStickerList(userCustom);
    if (legacyIds !== undefined) {
      stickerPlacements = buildPlacementsFromIds(legacyIds, baseHash || 17);
    } else {
      stickerPlacements = autoLayer.stickerPlacements ?? [];
    }
  }

  const stickers = stickerPlacements.map((p) => p.stickerId);
  const primarySticker: CassetteStickerId = stickers[0] ?? 'none';
  const washiTape = userCustom?.washiTape ?? autoLayer.washiTape ?? 'none';
  const serialNum = track ? String((baseHash % 899) + 100) : '000';

  return {
    bodyVariant: profile.bodyVariant,
    bodySpec,
    shell,
    labelStyle,
    accentColor: chosenAccent.color,
    stripeMidColor: chosenAccent.mid,
    stripeLowColor: chosenAccent.low,
    secondaryColor: chosenAccent.secondary,
    tapeType: profile.tapeType,
    sticker: primarySticker,
    stickers,
    stickerPlacements,
    washiTape,
    sideLabel: baseHash % 2 === 0 ? 'SIDE A' : 'SIDE B',
    customNote: userCustom?.customNote ?? '',
    serialCode: `KS-${serialNum}`,
    isUserCustomized: hasUserOverride,
  };
}
