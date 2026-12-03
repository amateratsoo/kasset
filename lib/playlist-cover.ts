import {
  DEFAULT_COVER_STICKER_SLOTS,
  PHYSICAL_STICKERS,
  addStickerPlacement,
  getPhysicalStickerById,
  moveStickerPlacement,
  removeStickerPlacement,
  toggleStickerPin,
  updateStickerTransform,
  type PhysicalStickerDef,
  type StickerPlacement,
} from './physical-stickers';

export type CoverBackgroundId =
  | 'sunset-tape'
  | 'electric-cobalt'
  | 'acid-lime'
  | 'berry-haze'
  | 'velvet-noir'
  | 'vapor-peach'
  | 'emerald-dub'
  | 'cyber-indigo'
  | 'butter-cream'
  | 'crimson-club'
  | 'lavender-cloud'
  | 'terracotta-sun';

export type CoverEffectId =
  | 'none'
  | 'grain'
  | 'halftone'
  | 'grid'
  | 'vignette'
  | 'duotone-glow'
  | 'sunburst';

export type CoverTextStyleId =
  | 'bold-poster'
  | 'editorial-serif'
  | 'mono-tape'
  | 'retro-pill'
  | 'outline-pop';

export type CoverTextAlign = 'left' | 'center' | 'bottom-left';

export type CoverStickerPlacement = StickerPlacement;

export interface CoverBuilderConfig {
  title: string;
  subtitle?: string;
  backgroundId: CoverBackgroundId;
  effectId: CoverEffectId;
  textStyleId: CoverTextStyleId;
  textColor: string;
  textAlign: CoverTextAlign;
  /** Optional uploaded image (resized data URL) or safe HTTPS track artwork URL */
  photoUrl?: string;
  /** 0..0.75 dark/color tint over photo for crisp text legibility */
  photoOverlayOpacity: number;
  stickers: CoverStickerPlacement[];
}

export interface CoverBackgroundPreset {
  id: CoverBackgroundId;
  name: string;
  css: string;
  defaultTextColor: string;
  accentHex: string;
}

export interface CoverEffectPreset {
  id: CoverEffectId;
  name: string;
}

export interface CoverTextStylePreset {
  id: CoverTextStyleId;
  name: string;
}

export type CoverStickerDef = PhysicalStickerDef;

export const COVER_BACKGROUNDS: CoverBackgroundPreset[] = [
  {
    id: 'sunset-tape',
    name: 'Sunset Tape',
    css: 'linear-gradient(135deg, #FF5E3A 0%, #EA582A 46%, #7C1D4B 100%)',
    defaultTextColor: '#FFFFFF',
    accentHex: '#FF5E3A',
  },
  {
    id: 'electric-cobalt',
    name: 'Electric Blue',
    css: 'linear-gradient(140deg, #0EA5E9 0%, #2563EB 52%, #1E1B4B 100%)',
    defaultTextColor: '#FFFFFF',
    accentHex: '#2563EB',
  },
  {
    id: 'acid-lime',
    name: 'Acid Pop',
    css: 'linear-gradient(135deg, #D9F99D 0%, #84CC16 55%, #15803D 100%)',
    defaultTextColor: '#0F172A',
    accentHex: '#84CC16',
  },
  {
    id: 'berry-haze',
    name: 'Berry Haze',
    css: 'radial-gradient(circle at 20% 20%, #FB7185 0%, #C026D3 52%, #3B0764 100%)',
    defaultTextColor: '#FFFFFF',
    accentHex: '#C026D3',
  },
  {
    id: 'velvet-noir',
    name: 'Studio Noir',
    css: 'linear-gradient(160deg, #2B303A 0%, #15181E 62%, #090A0D 100%)',
    defaultTextColor: '#F8FAFC',
    accentHex: '#15181E',
  },
  {
    id: 'vapor-peach',
    name: 'Peach Glow',
    css: 'radial-gradient(circle at 80% 18%, #FDE047 0%, #FB923C 48%, #EC4899 100%)',
    defaultTextColor: '#18181B',
    accentHex: '#FB923C',
  },
  {
    id: 'emerald-dub',
    name: 'Emerald Dub',
    css: 'linear-gradient(135deg, #2DD4BF 0%, #0D9488 48%, #064E3B 100%)',
    defaultTextColor: '#FFFFFF',
    accentHex: '#0D9488',
  },
  {
    id: 'cyber-indigo',
    name: 'Midnight Aura',
    css: 'radial-gradient(circle at 75% 80%, #38BDF8 0%, #4F46E5 46%, #0F172A 100%)',
    defaultTextColor: '#FFFFFF',
    accentHex: '#4F46E5',
  },
  {
    id: 'butter-cream',
    name: 'Warm Cream',
    css: 'linear-gradient(145deg, #FEF3C7 0%, #FDE68A 55%, #F59E0B 100%)',
    defaultTextColor: '#1C1917',
    accentHex: '#F59E0B',
  },
  {
    id: 'crimson-club',
    name: 'Ruby Club',
    css: 'linear-gradient(145deg, #EF4444 0%, #B91C1C 55%, #450A0A 100%)',
    defaultTextColor: '#FFFFFF',
    accentHex: '#B91C1C',
  },
  {
    id: 'lavender-cloud',
    name: 'Dream Lilac',
    css: 'radial-gradient(circle at 22% 82%, #F472B6 0%, #A78BFA 48%, #312E81 100%)',
    defaultTextColor: '#FFFFFF',
    accentHex: '#8B5CF6',
  },
  {
    id: 'terracotta-sun',
    name: 'Vinyl Ochre',
    css: 'linear-gradient(135deg, #F59E0B 0%, #D97706 48%, #78350F 100%)',
    defaultTextColor: '#FFFBEB',
    accentHex: '#D97706',
  },
];

export const COVER_EFFECTS: CoverEffectPreset[] = [
  { id: 'none', name: 'Clean' },
  { id: 'grain', name: 'Film Grain' },
  { id: 'halftone', name: 'Halftone' },
  { id: 'grid', name: 'Tape Grid' },
  { id: 'vignette', name: 'Vignette' },
  { id: 'duotone-glow', name: 'Aura Glow' },
  { id: 'sunburst', name: 'Sunburst' },
];

export const COVER_TEXT_STYLES: CoverTextStylePreset[] = [
  { id: 'bold-poster', name: 'Poster' },
  { id: 'editorial-serif', name: 'Editorial' },
  { id: 'mono-tape', name: 'Mixtape' },
  { id: 'retro-pill', name: 'Label Stamp' },
  { id: 'outline-pop', name: 'Outline' },
];

export const COVER_TEXT_COLORS = [
  { id: 'white', label: 'White', hex: '#FFFFFF' },
  { id: 'ink', label: 'Ink Black', hex: '#12141A' },
  { id: 'butter', label: 'Cream Yellow', hex: '#FEF08A' },
  { id: 'orange', label: 'Signal Orange', hex: '#FF6B3D' },
  { id: 'mint', label: 'Neon Mint', hex: '#5EEAD4' },
  { id: 'pink', label: 'Pop Pink', hex: '#F9A8D4' },
];

export const COVER_STICKERS: CoverStickerDef[] = PHYSICAL_STICKERS;

export const MAX_COVER_STICKERS = 6;

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function getCoverBackground(id: CoverBackgroundId): CoverBackgroundPreset {
  return COVER_BACKGROUNDS.find((bg) => bg.id === id) ?? COVER_BACKGROUNDS[0];
}

export function getCoverStickerDef(stickerId: string): CoverStickerDef | undefined {
  return getPhysicalStickerById(stickerId);
}

/**
 * Allows only safe HTTPS artwork URLs or safe raster data URLs (PNG/JPEG/WebP).
 * Explicitly blocks SVG, HTML, javascript:, and arbitrary schemes.
 */
export function sanitizeCoverImageUrl(raw?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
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

export function createDefaultCoverConfig(
  playlistName: string,
  fallbackPhotoUrl?: string
): CoverBuilderConfig {
  const safePhoto = sanitizeCoverImageUrl(fallbackPhotoUrl);
  return {
    title: playlistName.trim().slice(0, 36) || 'My Mix',
    subtitle: '',
    backgroundId: 'sunset-tape',
    effectId: 'grain',
    textStyleId: 'bold-poster',
    textColor: '#FFFFFF',
    textAlign: 'bottom-left',
    photoUrl: safePhoto,
    photoOverlayOpacity: safePhoto ? 0.36 : 0,
    stickers: [],
  };
}

export function randomizeCoverConfig(
  playlistName: string,
  seed: number,
  keepPhotoUrl?: string
): CoverBuilderConfig {
  const pick = <T,>(arr: readonly T[], salt: number): T => {
    const idx = Math.abs(Math.imul(seed ^ (salt * 2654435761), 1597334677)) % arr.length;
    return arr[idx];
  };

  const bg = pick(COVER_BACKGROUNDS, 7);
  const effect = pick(COVER_EFFECTS, 19);
  const textStyle = pick(COVER_TEXT_STYLES, 31);
  const textAlign = pick<CoverTextAlign>(['left', 'center', 'bottom-left'], 43);
  const stickerA = pick(COVER_STICKERS, 59);
  const stickerB = pick(
    COVER_STICKERS.filter((s) => s.id !== stickerA.id),
    73
  );

  const safePhoto = sanitizeCoverImageUrl(keepPhotoUrl);

  return {
    title: playlistName.trim().slice(0, 36) || 'My Mix',
    subtitle: '',
    backgroundId: bg.id,
    effectId: effect.id,
    textStyleId: textStyle.id,
    textColor: safePhoto ? '#FFFFFF' : bg.defaultTextColor,
    textAlign,
    photoUrl: safePhoto,
    photoOverlayOpacity: safePhoto ? 0.42 : 0,
    stickers: [
      {
        uid: `stk-r1-${seed}`,
        stickerId: stickerA.id,
        x: 79,
        y: 22,
        scale: 1,
        rotation: 10,
      },
      {
        uid: `stk-r2-${seed}`,
        stickerId: stickerB.id,
        x: 21,
        y: 22,
        scale: 0.92,
        rotation: -9,
      },
    ],
  };
}

export function addCoverSticker(
  config: CoverBuilderConfig,
  stickerId: string,
  uidFactory: () => string = () => `stk-${Date.now()}-${Math.floor(Math.random() * 10000)}`
): { config: CoverBuilderConfig; addedUid: string | null } {
  const { placements, addedUid } = addStickerPlacement(
    config.stickers,
    stickerId,
    MAX_COVER_STICKERS,
    DEFAULT_COVER_STICKER_SLOTS,
    uidFactory
  );
  return {
    config: { ...config, stickers: placements },
    addedUid,
  };
}

export function moveCoverSticker(
  config: CoverBuilderConfig,
  uid: string,
  xPercent: number,
  yPercent: number
): CoverBuilderConfig {
  return {
    ...config,
    stickers: moveStickerPlacement(config.stickers, uid, xPercent, yPercent, {
      minX: 10,
      maxX: 90,
      minY: 10,
      maxY: 90,
    }),
  };
}

export function toggleCoverStickerPin(
  config: CoverBuilderConfig,
  uid: string
): CoverBuilderConfig {
  return {
    ...config,
    stickers: toggleStickerPin(config.stickers, uid),
  };
}

export function updateCoverStickerTransform(
  config: CoverBuilderConfig,
  uid: string,
  patch: { scaleDelta?: number; rotationDelta?: number }
): CoverBuilderConfig {
  return {
    ...config,
    stickers: updateStickerTransform(config.stickers, uid, patch),
  };
}

export function removeCoverSticker(
  config: CoverBuilderConfig,
  uid: string
): CoverBuilderConfig {
  return {
    ...config,
    stickers: removeStickerPlacement(config.stickers, uid),
  };
}
