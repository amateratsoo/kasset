export type PhysicalStickerCategory =
  | 'enamel-memes'
  | 'groovy-70s'
  | 'retro-90s'
  | 'mixtape';

export type PhysicalStickerFinish = 'vinyl' | 'enamel' | 'paper';

export interface PhysicalStickerDef {
  id: string;
  label: string;
  category: PhysicalStickerCategory;
  kind: 'image' | 'badge';
  /** Local transparent die-cut PNG under /public/stickers/ */
  src?: string;
  finish: PhysicalStickerFinish;
  /** Default natural tilt in degrees for realistic hand-placed imperfection */
  defaultTilt: number;
  /** Badge text & colors when kind === 'badge' */
  badgeText?: string;
  bg?: string;
  fg?: string;
}

export interface StickerPlacement {
  uid: string;
  stickerId: string;
  /** Percentage 0..100 across host width */
  x: number;
  /** Percentage 0..100 across host height */
  y: number;
  /** Relative scale 0.55..1.75 */
  scale: number;
  /** Rotation in degrees -45..45 */
  rotation: number;
  /** Locked/pinned state so accidental drags do not move the sticker */
  pinned?: boolean;
}

export const PHYSICAL_STICKER_CATEGORIES: Array<{
  id: 'all' | PhysicalStickerCategory;
  label: string;
}> = [
  { id: 'all', label: 'All' },
  { id: 'enamel-memes', label: 'Memes & Pins' },
  { id: 'groovy-70s', label: 'Groovy 70s' },
  { id: 'retro-90s', label: '90s Retro' },
  { id: 'mixtape', label: 'Badges' },
];

export const PHYSICAL_STICKERS: PhysicalStickerDef[] = [
  // Enamel Pins & Playful Meme Characters (from user attachments)
  {
    id: 'cat-this-is-fine',
    label: 'This Is Fine',
    category: 'enamel-memes',
    kind: 'image',
    src: '/stickers/cat-this-is-fine.png',
    finish: 'enamel',
    defaultTilt: -6,
  },
  {
    id: 'raccoon-stonks',
    label: 'Stonks Raccoon',
    category: 'enamel-memes',
    kind: 'image',
    src: '/stickers/raccoon-stonks.png',
    finish: 'enamel',
    defaultTilt: 4,
  },
  {
    id: 'raccoon-chill',
    label: 'Pool Raccoon',
    category: 'enamel-memes',
    kind: 'image',
    src: '/stickers/raccoon-chill.png',
    finish: 'vinyl',
    defaultTilt: -5,
  },
  {
    id: 'raccoon-detective',
    label: 'Sleuth Raccoon',
    category: 'enamel-memes',
    kind: 'image',
    src: '/stickers/raccoon-detective.png',
    finish: 'vinyl',
    defaultTilt: 6,
  },
  {
    id: 'raccoon-raincoat',
    label: 'Rainy Raccoon',
    category: 'enamel-memes',
    kind: 'image',
    src: '/stickers/raccoon-raincoat.png',
    finish: 'vinyl',
    defaultTilt: -4,
  },

  // Groovy 70s Illustrated Vinyl Stickers
  {
    id: 'groovy-sun',
    label: 'Groovy Sun',
    category: 'groovy-70s',
    kind: 'image',
    src: '/stickers/groovy-sun.png',
    finish: 'vinyl',
    defaultTilt: -8,
  },
  {
    id: 'groovy-heart',
    label: 'Retro Heart',
    category: 'groovy-70s',
    kind: 'image',
    src: '/stickers/groovy-heart.png',
    finish: 'vinyl',
    defaultTilt: 7,
  },
  {
    id: 'groovy-daisy',
    label: 'Smile Daisy',
    category: 'groovy-70s',
    kind: 'image',
    src: '/stickers/groovy-daisy.png',
    finish: 'vinyl',
    defaultTilt: -5,
  },
  {
    id: 'groovy-cherries',
    label: 'Cherries',
    category: 'groovy-70s',
    kind: 'image',
    src: '/stickers/groovy-cherries.png',
    finish: 'vinyl',
    defaultTilt: 8,
  },
  {
    id: 'groovy-flower',
    label: 'Red Blossom',
    category: 'groovy-70s',
    kind: 'image',
    src: '/stickers/groovy-flower.png',
    finish: 'vinyl',
    defaultTilt: -6,
  },
  {
    id: 'groovy-trippy-smile',
    label: 'Trippy Smile',
    category: 'groovy-70s',
    kind: 'image',
    src: '/stickers/groovy-trippy-smile.png',
    finish: 'vinyl',
    defaultTilt: 9,
  },
  {
    id: 'groovy-peace',
    label: 'Peace Hand',
    category: 'groovy-70s',
    kind: 'image',
    src: '/stickers/groovy-peace.png',
    finish: 'vinyl',
    defaultTilt: -7,
  },

  // 90s Retro Die-Cut Sticker Pack
  {
    id: 'retro-90s',
    label: "I ♥ '90s",
    category: 'retro-90s',
    kind: 'image',
    src: '/stickers/retro-90s.png',
    finish: 'paper',
    defaultTilt: -6,
  },
  {
    id: 'retro-boombox',
    label: 'Boombox',
    category: 'retro-90s',
    kind: 'image',
    src: '/stickers/retro-boombox.png',
    finish: 'vinyl',
    defaultTilt: 5,
  },
  {
    id: 'retro-yolo',
    label: 'YOLO 3D',
    category: 'retro-90s',
    kind: 'image',
    src: '/stickers/retro-yolo.png',
    finish: 'vinyl',
    defaultTilt: -4,
  },
  {
    id: 'retro-cool',
    label: 'COOL!',
    category: 'retro-90s',
    kind: 'image',
    src: '/stickers/retro-cool.png',
    finish: 'vinyl',
    defaultTilt: 10,
  },
  {
    id: 'retro-stay-up',
    label: 'Stay Up Late',
    category: 'retro-90s',
    kind: 'image',
    src: '/stickers/retro-stay-up.png',
    finish: 'paper',
    defaultTilt: -5,
  },
  {
    id: 'retro-dont-worry',
    label: 'Be Happy',
    category: 'retro-90s',
    kind: 'image',
    src: '/stickers/retro-dont-worry.png',
    finish: 'paper',
    defaultTilt: 6,
  },
  {
    id: 'retro-ticket',
    label: "90's Ticket",
    category: 'retro-90s',
    kind: 'image',
    src: '/stickers/retro-ticket.png',
    finish: 'paper',
    defaultTilt: -8,
  },
  {
    id: 'retro-rainbow',
    label: 'Rainbow',
    category: 'retro-90s',
    kind: 'image',
    src: '/stickers/retro-rainbow.png',
    finish: 'vinyl',
    defaultTilt: 4,
  },

  // Die-Cut Paper Mixtape Label Badges
  {
    id: 'badge-side-a',
    label: 'SIDE A',
    category: 'mixtape',
    kind: 'badge',
    finish: 'paper',
    defaultTilt: -5,
    badgeText: 'SIDE A',
    bg: '#16181D',
    fg: '#FAF7F0',
  },
  {
    id: 'badge-no-skips',
    label: 'NO SKIPS',
    category: 'mixtape',
    kind: 'badge',
    finish: 'paper',
    defaultTilt: 6,
    badgeText: 'NO SKIPS',
    bg: '#FFE066',
    fg: '#16181D',
  },
  {
    id: 'badge-2am',
    label: '2AM',
    category: 'mixtape',
    kind: 'badge',
    finish: 'paper',
    defaultTilt: -7,
    badgeText: '2AM',
    bg: '#C4B5FD',
    fg: '#1E1B4B',
  },
  {
    id: 'badge-mix',
    label: 'MIX 90',
    category: 'mixtape',
    kind: 'badge',
    finish: 'paper',
    defaultTilt: 4,
    badgeText: 'MIX 90',
    bg: '#EA582A',
    fg: '#FFFFFF',
  },
];

/**
 * Maps legacy sticker IDs from earlier versions stored in IndexedDB to their
 * closest physical sticker equivalents so existing user saves stay rich and valid.
 */
const LEGACY_STICKER_ALIAS: Record<string, string> = {
  'vibing-cat': 'cat-this-is-fine',
  'cat-vibe': 'cat-this-is-fine',
  'cool-cat': 'raccoon-chill',
  'cat-cool': 'raccoon-chill',
  'yelling-cat': 'raccoon-stonks',
  'sleepy-cat': 'retro-stay-up',
  'space-cat': 'groovy-trippy-smile',
  'nyan-sparkle': 'retro-rainbow',
  rainbow: 'retro-rainbow',
  'chill-frog': 'raccoon-chill',
  frog: 'raccoon-chill',
  'certified-fire': 'cat-this-is-fine',
  fire: 'cat-this-is-fine',
  'peak-sparkle': 'groovy-sun',
  sparkles: 'groovy-sun',
  'too-good-skull': 'retro-yolo',
  'bongo-cat': 'raccoon-detective',
  'feels-cat': 'raccoon-raincoat',
  star: 'groovy-sun',
  bolt: 'retro-cool',
  heart: 'groovy-heart',
  hifi: 'retro-boombox',
  cassette: 'retro-boombox',
  vinyl: 'retro-90s',
  headphones: 'retro-boombox',
  moon: 'retro-stay-up',
  cherry: 'groovy-cherries',
  mixtape: 'badge-mix',
};

export function resolvePhysicalStickerId(stickerId: string): string | undefined {
  if (PHYSICAL_STICKERS.some((s) => s.id === stickerId)) {
    return stickerId;
  }
  return LEGACY_STICKER_ALIAS[stickerId];
}

export function getPhysicalStickerById(stickerId: string): PhysicalStickerDef | undefined {
  const resolved = resolvePhysicalStickerId(stickerId);
  if (!resolved) return undefined;
  return PHYSICAL_STICKERS.find((s) => s.id === resolved);
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export interface StickerSlotPreset {
  x: number;
  y: number;
  rotation: number;
  scale?: number;
}

export const DEFAULT_CASSETTE_STICKER_SLOTS: StickerSlotPreset[] = [
  { x: 13, y: 58, rotation: -8, scale: 1 },
  { x: 87, y: 56, rotation: 9, scale: 1 },
  { x: 82, y: 82, rotation: -6, scale: 0.92 },
  { x: 18, y: 82, rotation: 7, scale: 0.92 },
  { x: 50, y: 85, rotation: -4, scale: 0.88 },
];

export const DEFAULT_COVER_STICKER_SLOTS: StickerSlotPreset[] = [
  { x: 78, y: 22, rotation: 9, scale: 1 },
  { x: 22, y: 24, rotation: -10, scale: 1 },
  { x: 76, y: 78, rotation: -7, scale: 0.96 },
  { x: 24, y: 76, rotation: 8, scale: 0.96 },
  { x: 52, y: 20, rotation: 4, scale: 0.94 },
  { x: 52, y: 80, rotation: -6, scale: 0.94 },
];

export const MAX_CASSETTE_STICKERS = 5;

export function addStickerPlacement(
  list: StickerPlacement[],
  stickerId: string,
  maxCount: number,
  slots: StickerSlotPreset[],
  uidFactory: () => string = () =>
    `stk-${Date.now()}-${Math.floor(Math.random() * 10000)}`
): { placements: StickerPlacement[]; addedUid: string | null } {
  const def = getPhysicalStickerById(stickerId);
  if (!def) {
    return { placements: list, addedUid: null };
  }
  const slot = slots[list.length % slots.length] ?? { x: 50, y: 50, rotation: 0 };
  const nextItem: StickerPlacement = {
    uid: uidFactory(),
    stickerId: def.id,
    x: slot.x,
    y: slot.y,
    scale: slot.scale ?? 1,
    rotation: slot.rotation ?? def.defaultTilt,
    pinned: false,
  };

  let nextList: StickerPlacement[];
  if (list.length >= maxCount) {
    // Prefer evicting the oldest unpinned sticker so pinned stickers stay respected
    const unpinnedIdx = list.findIndex((item) => !item.pinned);
    if (unpinnedIdx >= 0) {
      nextList = [
        ...list.slice(0, unpinnedIdx),
        ...list.slice(unpinnedIdx + 1),
        nextItem,
      ];
    } else {
      nextList = [...list.slice(1), nextItem];
    }
  } else {
    nextList = [...list, nextItem];
  }

  return { placements: nextList, addedUid: nextItem.uid };
}

export function moveStickerPlacement(
  list: StickerPlacement[],
  uid: string,
  xPercent: number,
  yPercent: number,
  bounds: { minX?: number; maxX?: number; minY?: number; maxY?: number } = {}
): StickerPlacement[] {
  const minX = bounds.minX ?? 8;
  const maxX = bounds.maxX ?? 92;
  const minY = bounds.minY ?? 10;
  const maxY = bounds.maxY ?? 90;
  const clampedX = Math.round(clampNumber(xPercent, minX, maxX) * 10) / 10;
  const clampedY = Math.round(clampNumber(yPercent, minY, maxY) * 10) / 10;

  return list.map((item) => {
    if (item.uid !== uid || item.pinned) return item;
    return { ...item, x: clampedX, y: clampedY };
  });
}

export function toggleStickerPin(
  list: StickerPlacement[],
  uid: string
): StickerPlacement[] {
  return list.map((item) =>
    item.uid === uid ? { ...item, pinned: !item.pinned } : item
  );
}

export function updateStickerTransform(
  list: StickerPlacement[],
  uid: string,
  patch: { scaleDelta?: number; rotationDelta?: number }
): StickerPlacement[] {
  return list.map((item) => {
    if (item.uid !== uid) return item;
    const nextScale =
      patch.scaleDelta !== undefined
        ? Math.round(clampNumber(item.scale + patch.scaleDelta, 0.55, 1.75) * 100) / 100
        : item.scale;
    const nextRot =
      patch.rotationDelta !== undefined
        ? clampNumber(item.rotation + patch.rotationDelta, -45, 45)
        : item.rotation;
    return { ...item, scale: nextScale, rotation: nextRot };
  });
}

export function removeStickerPlacement(
  list: StickerPlacement[],
  uid: string
): StickerPlacement[] {
  return list.filter((item) => item.uid !== uid);
}

/**
 * Deterministic micro-variation for realistic physical pasted-on depth & edge lift
 * (slightly varies shadow vector and subtle surface light angle per sticker uid).
 */
export function getStickerRealismMetrics(uid: string, finish: PhysicalStickerFinish): {
  shadowFilter: string;
  microSkewDeg: number;
} {
  let h = 2166136261;
  for (let i = 0; i < uid.length; i += 1) {
    h ^= uid.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const n = Math.abs(h);
  const dx = ((n % 3) - 1) * 0.4 + 0.6;
  const dy = 1.4 + ((n >> 3) % 3) * 0.35;
  const microSkewDeg = (((n >> 6) % 5) - 2) * 0.35;

  if (finish === 'enamel') {
    return {
      // Raised hard-enamel pin: tight metallic contact shadow + deeper cast shadow + glossy pop
      shadowFilter: `drop-shadow(0px 1px 0.8px rgba(0,0,0,0.62)) drop-shadow(${dx.toFixed(1)}px ${(dy + 1.2).toFixed(1)}px 3.6px rgba(0,0,0,0.48)) contrast(1.04) saturate(1.06)`,
      microSkewDeg,
    };
  }

  if (finish === 'paper') {
    return {
      // Matte printed paper sticker: flat adhered edge + soft natural paper contact shadow
      shadowFilter: `drop-shadow(0px 0.8px 0.7px rgba(0,0,0,0.44)) drop-shadow(${dx.toFixed(1)}px ${dy.toFixed(1)}px 2.2px rgba(0,0,0,0.32)) saturate(0.97)`,
      microSkewDeg,
    };
  }

  // Die-cut satin vinyl sticker: crisp white die-cut lip + gentle lifted-edge depth
  return {
    shadowFilter: `drop-shadow(0px 0.9px 0.8px rgba(0,0,0,0.48)) drop-shadow(${dx.toFixed(1)}px ${(dy + 0.5).toFixed(1)}px 2.8px rgba(0,0,0,0.36)) contrast(1.02)`,
    microSkewDeg,
  };
}
