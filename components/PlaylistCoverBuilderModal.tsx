'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlignCenter,
  AlignLeft,
  ArrowDownToLine,
  Check,
  ImagePlus,
  Minus,
  Palette,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  COVER_BACKGROUNDS,
  COVER_EFFECTS,
  COVER_STICKERS,
  COVER_TEXT_COLORS,
  COVER_TEXT_STYLES,
  MAX_COVER_STICKERS,
  addCoverSticker,
  createDefaultCoverConfig,
  moveCoverSticker,
  randomizeCoverConfig,
  removeCoverSticker,
  sanitizeCoverImageUrl,
  toggleCoverStickerPin,
  updateCoverStickerTransform,
  type CoverBuilderConfig,
  type CoverTextAlign,
} from '@/lib/playlist-cover';
import {
  PHYSICAL_STICKER_CATEGORIES,
  type PhysicalStickerCategory,
} from '@/lib/physical-stickers';
import { TRANSITION_BASE, TRANSITION_FAST } from '@/lib/motion-presets';
import type { PlaylistCover, UserPlaylist } from '@/lib/types';
import PhysicalStickerVisual from './PhysicalStickerVisual';
import PlaylistCoverArt from './PlaylistCoverArt';

interface PlaylistCoverBuilderModalProps {
  playlist: UserPlaylist | null;
  onClose: () => void;
  onSave: (playlistId: string, cover: PlaylistCover | undefined) => void;
}

type BuilderTab = 'text' | 'backdrop' | 'image' | 'effects' | 'stickers';

/**
 * Resizes and center-crops an uploaded image file to a crisp 512x512 JPEG data URL
 * so custom covers stay sharp while keeping IndexedDB storage lightweight.
 */
function resizeImageFileToSquareDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function getInitialDraft(playlist: UserPlaylist): CoverBuilderConfig {
  if (playlist.cover?.type === 'builder' && playlist.cover.builder) {
    return {
      ...playlist.cover.builder,
      stickers: playlist.cover.builder.stickers.map((s) => ({ ...s })),
    };
  }
  return createDefaultCoverConfig(playlist.name);
}

function CoverBuilderBody({
  playlist,
  onClose,
  onSave,
}: {
  playlist: UserPlaylist;
  onClose: () => void;
  onSave: (playlistId: string, cover: PlaylistCover | undefined) => void;
}) {
  const [draft, setDraft] = useState<CoverBuilderConfig>(() => getInitialDraft(playlist));
  const [activeTab, setActiveTab] = useState<BuilderTab>('text');
  const [stickerCategory, setStickerCategory] = useState<
    'all' | PhysicalStickerCategory
  >('all');
  const [selectedStickerUid, setSelectedStickerUid] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const uniqueTrackArtworks = Array.from(
    new Set(
      playlist.tracks
        .map((t) => sanitizeCoverImageUrl(t.artwork))
        .filter((url): url is string => Boolean(url))
    )
  ).slice(0, 8);

  const selectedSticker =
    draft.stickers.find((s) => s.uid === selectedStickerUid) ?? null;

  const handleUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setUploadError('Choose a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Image must be under 10 MB.');
      return;
    }
    try {
      const dataUrl = await resizeImageFileToSquareDataUrl(file);
      setDraft((prev) => ({
        ...prev,
        photoUrl: dataUrl,
        photoOverlayOpacity: prev.photoOverlayOpacity > 0 ? prev.photoOverlayOpacity : 0.36,
      }));
    } catch {
      setUploadError('Could not process that image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSurprise = () => {
    const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
    setDraft((prev) => randomizeCoverConfig(prev.title || playlist.name, seed, prev.photoUrl));
    setSelectedStickerUid(null);
  };

  const toolTabs: Array<{ id: BuilderTab; label: string; icon: React.ReactNode }> = [
    { id: 'text', label: 'Text', icon: <Type className="w-3.5 h-3.5" /> },
    { id: 'backdrop', label: 'Color', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'image', label: 'Photo', icon: <ImagePlus className="w-3.5 h-3.5" /> },
    { id: 'effects', label: 'Effects', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'stickers', label: 'Stickers', icon: <Sticker className="w-3.5 h-3.5" /> },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 6 }}
      transition={TRANSITION_BASE}
      className="surface-chassis w-full max-w-lg rounded-2xl border border-white/60 dark:border-white/12 p-4 sm:p-5 flex flex-col max-h-[92dvh] overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Fixed Header */}
      <div className="shrink-0 flex items-start justify-between gap-3 pb-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[#16181D] dark:text-[#F4F6F9]">
            Create Cover Art
          </h2>
          <p className="text-xs text-[#5E6572] dark:text-[#989FAB] truncate mt-0.5">
            {playlist.name}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close cover builder"
          className="tactile-key w-8 h-8 rounded-full flex items-center justify-center text-[#3A404B] dark:text-[#D1D6E0] shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Pinned Live Square Canvas + Thumbnail Readability Check */}
      <div className="shrink-0 rounded-2xl bg-gradient-to-b from-[#1D2027] to-[#111318] border border-black/30 dark:border-white/10 p-3 flex flex-col items-center gap-2.5 shadow-inner">
        <div className="w-full flex flex-row items-center justify-center gap-3 sm:gap-4">
          <PlaylistCoverArt
            liveConfig={draft}
            alt={`${draft.title || playlist.name} live cover preview`}
            size="canvas"
            className="!w-[172px] !h-[172px] sm:!w-[208px] sm:!h-[208px]"
            interactive
            selectedStickerUid={selectedStickerUid}
            onSelectSticker={setSelectedStickerUid}
            onMoveSticker={(uid, x, y) =>
              setDraft((prev) => moveCoverSticker(prev, uid, x, y))
            }
          />

          {/* Compact Thumbnail Scale Preview (Ensures crisp readability at small sizes) */}
          <div className="flex sm:flex-col items-center gap-2.5 sm:self-end pb-0.5">
            <PlaylistCoverArt
              liveConfig={draft}
              alt="Thumbnail preview"
              size="sm"
              className="ring-1 ring-white/20"
            />
            <div className="text-left sm:text-center">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#C6CDD9] font-semibold">
                Thumb Preview
              </p>
              <p className="text-[10px] text-[#8E96A5]">
                {draft.stickers.length > 0 ? 'Drag stickers' : '52×52 scale'}
              </p>
            </div>
          </div>
        </div>

        {/* Inline Sticker Transform & Pin Bar when a sticker on canvas is selected */}
        {selectedSticker && (
          <div
            data-testid="sticker-transform-bar"
            className="w-full pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#E5E9F0]"
          >
            <span className="text-[11px] font-mono text-[#A6AEBC]">
              {selectedSticker.pinned ? 'Pinned in place' : 'Drag anywhere'}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="cover-pin-btn"
                onClick={() =>
                  setDraft((prev) =>
                    toggleCoverStickerPin(prev, selectedSticker.uid)
                  )
                }
                aria-label={selectedSticker.pinned ? 'Unpin sticker' : 'Pin sticker'}
                aria-pressed={Boolean(selectedSticker.pinned)}
                className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                  selectedSticker.pinned
                    ? 'bg-[#EA582A] text-white'
                    : 'bg-white/10 hover:bg-white/18 text-[#E5E9F0]'
                }`}
              >
                {selectedSticker.pinned ? (
                  <PinOff className="w-3 h-3" />
                ) : (
                  <Pin className="w-3 h-3" />
                )}
                <span>{selectedSticker.pinned ? 'Unpin' : 'Pin'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) =>
                    updateCoverStickerTransform(prev, selectedSticker.uid, {
                      scaleDelta: -0.15,
                    })
                  )
                }
                aria-label="Shrink sticker"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/18 flex items-center justify-center"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) =>
                    updateCoverStickerTransform(prev, selectedSticker.uid, {
                      scaleDelta: 0.15,
                    })
                  )
                }
                aria-label="Enlarge sticker"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/18 flex items-center justify-center"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) =>
                    updateCoverStickerTransform(prev, selectedSticker.uid, {
                      rotationDelta: -10,
                    })
                  )
                }
                aria-label="Rotate sticker left"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/18 flex items-center justify-center"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) =>
                    updateCoverStickerTransform(prev, selectedSticker.uid, {
                      rotationDelta: 10,
                    })
                  )
                }
                aria-label="Rotate sticker right"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/18 flex items-center justify-center"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft((prev) => removeCoverSticker(prev, selectedSticker.uid));
                  setSelectedStickerUid(null);
                }}
                aria-label="Remove selected sticker"
                className="w-7 h-7 rounded-lg bg-red-500/20 hover:bg-red-500/35 text-red-300 flex items-center justify-center ml-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5-Tab Visual Tool Bar (Spotify-style compact icon tabs) */}
      <div
        role="tablist"
        aria-label="Cover editor tools"
        className="shrink-0 mt-3 surface-recessed rounded-xl p-1 grid grid-cols-5 gap-1"
      >
        {toolTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`h-9 sm:h-10 rounded-lg text-[11px] font-semibold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition-colors ${
                active
                  ? 'tactile-orange text-white'
                  : 'text-[#454B57] dark:text-[#A9B1BE] hover:text-[#16181D] dark:hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Independently Scrollable Active Tool Panel (live cover preview stays visible above) */}
      <div className="flex-1 min-h-0 overflow-y-auto deck-scroll mt-3 pr-0.5 pb-1">
        {activeTab === 'text' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="cover-title-input"
                  className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]"
                >
                  Cover Title
                </label>
                <input
                  id="cover-title-input"
                  type="text"
                  maxLength={36}
                  value={draft.title}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Playlist title..."
                  className="h-9 px-3 rounded-xl surface-recessed text-sm font-semibold text-[#16181D] dark:text-white focus:outline-2 focus:outline-[#EA582A]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="cover-subtitle-input"
                  className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]"
                >
                  Tagline (Optional)
                </label>
                <input
                  id="cover-subtitle-input"
                  type="text"
                  maxLength={24}
                  value={draft.subtitle ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  placeholder="e.g. VOL. 01 · 2026"
                  className="h-9 px-3 rounded-xl surface-recessed text-xs font-mono text-[#16181D] dark:text-white focus:outline-2 focus:outline-[#EA582A]"
                />
              </div>
            </div>

            {/* Text Style Presets */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
                Text Style
              </span>
              <div className="flex flex-wrap gap-1.5">
                {COVER_TEXT_STYLES.map((style) => {
                  const active = draft.textStyleId === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, textStyleId: style.id }))
                      }
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#181A1F] text-white dark:bg-[#EA582A]'
                          : 'tactile-key text-[#3A404B] dark:text-[#D1D6E0]'
                      }`}
                    >
                      {style.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Alignment + Text Color */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'bottom-left', label: 'Bottom', icon: <ArrowDownToLine className="w-3.5 h-3.5" /> },
                    { id: 'left', label: 'Left', icon: <AlignLeft className="w-3.5 h-3.5" /> },
                    { id: 'center', label: 'Center', icon: <AlignCenter className="w-3.5 h-3.5" /> },
                  ] as Array<{ id: CoverTextAlign; label: string; icon: React.ReactNode }>
                ).map((align) => {
                  const active = draft.textAlign === align.id;
                  return (
                    <button
                      key={align.id}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, textAlign: align.id }))
                      }
                      aria-label={`Align text ${align.label}`}
                      aria-pressed={active}
                      className={`h-8 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                        active
                          ? 'bg-[#181A1F] text-white dark:bg-[#EA582A]'
                          : 'tactile-key text-[#3A404B] dark:text-[#D1D6E0]'
                      }`}
                    >
                      {align.icon}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                {COVER_TEXT_COLORS.map((col) => {
                  const active = draft.textColor === col.hex;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, textColor: col.hex }))
                      }
                      aria-label={`Text color ${col.label}`}
                      aria-pressed={active}
                      style={{ backgroundColor: col.hex }}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${
                        active
                          ? 'border-[#EA582A] scale-110 shadow-sm'
                          : 'border-black/20 dark:border-white/30 hover:scale-105'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'backdrop' && (
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
              Backgrounds &amp; Gradients
            </span>
            <div className="grid grid-cols-4 gap-2">
              {COVER_BACKGROUNDS.map((bg) => {
                const active = draft.backgroundId === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        backgroundId: bg.id,
                        textColor: prev.photoUrl ? prev.textColor : bg.defaultTextColor,
                      }))
                    }
                    aria-pressed={active}
                    className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 transition-colors ${
                      active
                        ? 'border-[#EA582A] bg-[#EA582A]/12 text-[#16181D] dark:text-white'
                        : 'border-black/10 dark:border-white/10 bg-white/50 dark:bg-[#191B20]/80 text-[#3F4550] dark:text-[#B4BCC8]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      style={{ background: bg.css }}
                      className="w-full h-8 rounded-lg border border-black/15 relative flex items-center justify-center"
                    >
                      {active && (
                        <Check className="w-3.5 h-3.5 text-white drop-shadow" />
                      )}
                    </span>
                    <span className="text-[10px] font-semibold truncate w-full text-center">
                      {bg.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'image' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void handleUploadChange(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="tactile-orange px-3.5 py-2 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Photo
              </button>
              {draft.photoUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      photoUrl: undefined,
                      photoOverlayOpacity: 0,
                    }))
                  }
                  className="tactile-key px-3 py-2 rounded-xl text-xs font-semibold text-[#454B57] dark:text-[#C8CED9] inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Photo
                </button>
              )}
            </div>

            {uploadError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {uploadError}
              </p>
            )}

            {draft.photoUrl && (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
                    Color Tint &amp; Contrast
                  </span>
                  <span className="font-mono text-[#5E6572] dark:text-[#9BA3B0]">
                    {Math.round(draft.photoOverlayOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Photo tint opacity"
                  min={0}
                  max={75}
                  value={Math.round(draft.photoOverlayOpacity * 100)}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      photoOverlayOpacity: Number(e.target.value) / 100,
                    }))
                  }
                  className="w-full accent-[#EA582A] cursor-pointer"
                />
              </div>
            )}

            {uniqueTrackArtworks.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
                  From Playlist Tracks
                </span>
                <div className="flex flex-wrap gap-2">
                  {uniqueTrackArtworks.map((artUrl, idx) => {
                    const active = draft.photoUrl === artUrl;
                    return (
                      <button
                        key={artUrl}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            photoUrl: artUrl,
                            photoOverlayOpacity:
                              prev.photoOverlayOpacity > 0 ? prev.photoOverlayOpacity : 0.36,
                          }))
                        }
                        aria-label={`Use track artwork ${idx + 1}`}
                        aria-pressed={active}
                        className={`w-12 h-12 rounded-xl overflow-hidden border-2 transition-transform ${
                          active
                            ? 'border-[#EA582A] scale-105 shadow-md'
                            : 'border-black/15 dark:border-white/15 hover:scale-105'
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={artUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'effects' && (
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
              Texture &amp; Lighting Effects
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {COVER_EFFECTS.map((fx) => {
                const active = draft.effectId === fx.id;
                return (
                  <button
                    key={fx.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, effectId: fx.id }))}
                    aria-pressed={active}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#EA582A] bg-[#EA582A]/12 text-[#16181D] dark:text-white'
                        : 'border-black/10 dark:border-white/10 bg-white/50 dark:bg-[#191B20]/80 text-[#3F4550] dark:text-[#C0C6D2]'
                    }`}
                  >
                    {fx.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'stickers' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
                Physical Stickers ({draft.stickers.length}/{MAX_COVER_STICKERS})
              </span>
              {draft.stickers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft((prev) => ({ ...prev, stickers: [] }));
                    setSelectedStickerUid(null);
                  }}
                  className="text-[11px] font-semibold text-[#5E6572] dark:text-[#9BA3B0] hover:text-[#EA582A] transition-colors"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {PHYSICAL_STICKER_CATEGORIES.map((cat) => {
                const active = stickerCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setStickerCategory(cat.id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#181A1F] text-white dark:bg-[#EA582A]'
                        : 'tactile-key text-[#454B57] dark:text-[#C0C6D2]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {(stickerCategory === 'all'
                ? COVER_STICKERS
                : COVER_STICKERS.filter((s) => s.category === stickerCategory)
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    const { config, addedUid } = addCoverSticker(draft, st.id);
                    setDraft(config);
                    if (addedUid) setSelectedStickerUid(addedUid);
                  }}
                  className="px-1.5 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-white/55 dark:bg-[#191B20]/80 hover:border-[#EA582A]/60 flex flex-col items-center justify-center gap-1 transition-colors"
                >
                  <div className="h-10 flex items-center justify-center">
                    <PhysicalStickerVisual def={st} sizeMode="picker" />
                  </div>
                  <span className="text-[10px] font-semibold text-[#4A515E] dark:text-[#B4BCC8] truncate max-w-full">
                    {st.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pinned Footer Actions */}
      <div className="shrink-0 mt-3 pt-3 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSurprise}
            className="tactile-key px-3 py-2 rounded-xl text-xs font-semibold text-[#181A1F] dark:text-[#F1F3F6] inline-flex items-center gap-1.5"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#EA582A]" />
            Surprise
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(playlist.id, undefined);
              onClose();
            }}
            className="tactile-key px-3 py-2 rounded-xl text-xs font-semibold text-[#454B57] dark:text-[#C8CED9] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Default Art
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="tactile-key px-3 py-2 rounded-xl text-xs font-semibold text-[#454B57] dark:text-[#C8CED9]"
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="save-cover-btn"
            onClick={() => {
              onSave(playlist.id, { type: 'builder', builder: draft });
              onClose();
            }}
            className="tactile-orange px-4 py-2 rounded-xl text-xs font-semibold text-white"
          >
            Save Cover
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function PlaylistCoverBuilderModal({
  playlist,
  onClose,
  onSave,
}: PlaylistCoverBuilderModalProps) {
  return (
    <AnimatePresence>
      {playlist && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Create playlist cover art"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={TRANSITION_FAST}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-4"
          onClick={onClose}
        >
          <CoverBuilderBody
            key={playlist.id}
            playlist={playlist}
            onClose={onClose}
            onSave={onSave}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
