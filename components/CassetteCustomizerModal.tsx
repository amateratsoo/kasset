'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Minus,
  Palette,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  CASSETTE_ACCENTS,
  CASSETTE_SHELLS,
  WASHI_TAPES,
  type CassetteCustomization,
  type CassetteDesign,
  type CassetteLabelStyle,
  type CassetteShellId,
} from '@/lib/cassette-theme';
import {
  DEFAULT_CASSETTE_STICKER_SLOTS,
  MAX_CASSETTE_STICKERS,
  PHYSICAL_STICKERS,
  PHYSICAL_STICKER_CATEGORIES,
  addStickerPlacement,
  moveStickerPlacement,
  removeStickerPlacement,
  toggleStickerPin,
  updateStickerTransform,
  type PhysicalStickerCategory,
  type StickerPlacement,
} from '@/lib/physical-stickers';
import { TRANSITION_BASE, TRANSITION_FAST } from '@/lib/motion-presets';
import type { Track } from '@/lib/types';
import PhysicalStickerVisual from './PhysicalStickerVisual';
import RealisticCassette from './RealisticCassette';

interface CassetteCustomizerModalProps {
  open: boolean;
  track: Track | null;
  currentDesign: CassetteDesign;
  onClose: () => void;
  onUpdate: (patch: CassetteCustomization) => void;
  onShuffleDecor: () => void;
  onResetAuto: () => void;
}

type ModalTab = 'stickers' | 'finish';

const LABEL_STYLES: Array<{ id: CassetteLabelStyle; name: string }> = [
  { id: 'racing-stripe', name: 'Racing Stripe' },
  { id: 'twin-band', name: 'Twin Band' },
  { id: 'studio-slash', name: 'Studio Slash' },
  { id: 'ruled-mixtape', name: 'Ruled Mixtape' },
  { id: 'chrome-grid', name: 'Chrome Dark' },
];

export default function CassetteCustomizerModal({
  open,
  track,
  currentDesign,
  onClose,
  onUpdate,
  onShuffleDecor,
  onResetAuto,
}: CassetteCustomizerModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('stickers');
  const [stickerCategory, setStickerCategory] = useState<
    'all' | PhysicalStickerCategory
  >('all');
  const [selectedStickerUid, setSelectedStickerUid] = useState<string | null>(null);

  const placements = currentDesign.stickerPlacements ?? [];
  const selectedPlacement =
    placements.find((p) => p.uid === selectedStickerUid) ?? null;

  const commitPlacements = (next: StickerPlacement[]) => {
    onUpdate({
      stickerPlacements: next,
      stickers: next.map((p) => p.stickerId),
      sticker: next[0]?.stickerId ?? 'none',
      isUserCustomized: true,
    });
  };

  const handleAddSticker = (stickerId: string) => {
    const { placements: next, addedUid } = addStickerPlacement(
      placements,
      stickerId,
      MAX_CASSETTE_STICKERS,
      DEFAULT_CASSETTE_STICKER_SLOTS
    );
    commitPlacements(next);
    if (addedUid) setSelectedStickerUid(addedUid);
  };

  const handleMoveSticker = (uid: string, xPercent: number, yPercent: number) => {
    commitPlacements(
      moveStickerPlacement(placements, uid, xPercent, yPercent, {
        minX: 7,
        maxX: 93,
        minY: 12,
        maxY: 88,
      })
    );
  };

  const visibleStickers =
    stickerCategory === 'all'
      ? PHYSICAL_STICKERS
      : PHYSICAL_STICKERS.filter((s) => s.category === stickerCategory);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Customize cassette tape"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={TRANSITION_FAST}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-4"
          onClick={onClose}
        >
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
                  Cassette Studio
                </h2>
                <p className="text-xs text-[#5E6572] dark:text-[#989FAB] truncate mt-0.5">
                  {track ? `${track.title} — ${track.artist}` : 'Default Shell'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cassette customizer"
                className="tactile-key w-8 h-8 rounded-full flex items-center justify-center text-[#3A404B] dark:text-[#D1D6E0] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Independently Scrollable Editor Body */}
            <div className="flex-1 min-h-0 overflow-y-auto deck-scroll flex flex-col gap-3.5 pr-0.5 pb-1">
              {/* Interactive Live Cassette Stage */}
              <div className="shrink-0 rounded-xl bg-gradient-to-b from-[#1D2027] to-[#111318] border border-black/30 dark:border-white/10 p-3 flex flex-col gap-2 shadow-inner">
                <div className="h-[192px] sm:h-[206px] w-full flex items-center justify-center">
                  <RealisticCassette
                    track={track}
                    design={currentDesign}
                    isPlaying={false}
                    currentTime={45}
                    duration={200}
                    previewOnly
                    interactive
                    selectedStickerUid={selectedStickerUid}
                    onSelectSticker={setSelectedStickerUid}
                    onMoveSticker={handleMoveSticker}
                  />
                </div>

                {/* Inline Sticker Transform & Pin Bar */}
                {selectedPlacement ? (
                  <div
                    data-testid="cassette-sticker-bar"
                    className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#E5E9F0]"
                  >
                    <span className="text-[11px] font-mono text-[#A6AEBC]">
                      {selectedPlacement.pinned ? 'Pinned in place' : 'Drag anywhere'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        data-testid="cassette-pin-btn"
                        onClick={() =>
                          commitPlacements(
                            toggleStickerPin(placements, selectedPlacement.uid)
                          )
                        }
                        aria-label={
                          selectedPlacement.pinned ? 'Unpin sticker' : 'Pin sticker'
                        }
                        aria-pressed={Boolean(selectedPlacement.pinned)}
                        className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                          selectedPlacement.pinned
                            ? 'bg-[#EA582A] text-white'
                            : 'bg-white/10 hover:bg-white/18 text-[#E5E9F0]'
                        }`}
                      >
                        {selectedPlacement.pinned ? (
                          <PinOff className="w-3 h-3" />
                        ) : (
                          <Pin className="w-3 h-3" />
                        )}
                        <span>{selectedPlacement.pinned ? 'Unpin' : 'Pin'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          commitPlacements(
                            updateStickerTransform(placements, selectedPlacement.uid, {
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
                          commitPlacements(
                            updateStickerTransform(placements, selectedPlacement.uid, {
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
                          commitPlacements(
                            updateStickerTransform(placements, selectedPlacement.uid, {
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
                          commitPlacements(
                            updateStickerTransform(placements, selectedPlacement.uid, {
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
                          commitPlacements(
                            removeStickerPlacement(placements, selectedPlacement.uid)
                          );
                          setSelectedStickerUid(null);
                        }}
                        aria-label="Remove selected sticker"
                        className="w-7 h-7 rounded-lg bg-red-500/20 hover:bg-red-500/35 text-red-300 flex items-center justify-center ml-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#A6AEBC] px-0.5">
                    <span className="truncate">
                      Body:{' '}
                      <strong className="text-[#E5E9F0]">
                        {currentDesign.bodySpec.name}
                      </strong>{' '}
                      · {placements.length > 0 ? 'Drag stickers to move' : currentDesign.bodySpec.eraTag}
                    </span>
                    <span className="shrink-0 text-[10px] uppercase tracking-wider text-[#EA582A] font-semibold">
                      {currentDesign.isUserCustomized ? 'Custom' : 'Auto Mix'}
                    </span>
                  </div>
                )}
              </div>

              {/* Clean Layer Tab Switcher */}
              <div
                role="tablist"
                aria-label="Cassette decoration layers"
                className="shrink-0 surface-recessed rounded-xl p-1 grid grid-cols-2 gap-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'stickers'}
                  onClick={() => setActiveTab('stickers')}
                  className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    activeTab === 'stickers'
                      ? 'tactile-orange text-white'
                      : 'text-[#454B57] dark:text-[#A9B1BE] hover:text-[#16181D] dark:hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Stickers &amp; Pins</span>
                  <span className="font-mono text-[10px] opacity-85">
                    {placements.length}/{MAX_CASSETTE_STICKERS}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'finish'}
                  onClick={() => setActiveTab('finish')}
                  className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    activeTab === 'finish'
                      ? 'tactile-orange text-white'
                      : 'text-[#454B57] dark:text-[#A9B1BE] hover:text-[#16181D] dark:hover:text-white'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Shell &amp; Label</span>
                </button>
              </div>

              {activeTab === 'stickers' ? (
                <div className="shrink-0 flex flex-col gap-3">
                  {/* Category Filter + Clear */}
                  <div className="flex items-center justify-between gap-2">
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
                    {placements.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          commitPlacements([]);
                          setSelectedStickerUid(null);
                        }}
                        className="text-[11px] font-semibold text-[#5E6572] dark:text-[#9BA3B0] hover:text-[#EA582A] transition-colors shrink-0"
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  {/* Physical Vinyl & Enamel Sticker Picker */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {visibleStickers.map((st) => {
                      const placedCount = placements.filter(
                        (p) => p.stickerId === st.id
                      ).length;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleAddSticker(st.id)}
                          className={`relative px-1.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${
                            placedCount > 0
                              ? 'border-[#EA582A] bg-[#EA582A]/10 text-[#16181D] dark:text-white'
                              : 'border-black/10 dark:border-white/10 bg-white/55 dark:bg-[#191B20]/80 text-[#3F4550] dark:text-[#C0C6D2] hover:border-[#EA582A]/60'
                          }`}
                        >
                          <div className="h-10 flex items-center justify-center">
                            <PhysicalStickerVisual def={st} sizeMode="picker" />
                          </div>
                          <span className="text-[10px] font-semibold truncate max-w-full">
                            {st.label}
                          </span>
                          {placedCount > 0 && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#EA582A] text-white font-mono text-[9px] font-bold flex items-center justify-center">
                              {placedCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Diagonal Washi Tape */}
                  <div className="flex flex-col gap-1.5 pt-1">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
                      Corner Washi Tape
                    </span>
                    <div className="grid grid-cols-5 gap-1.5">
                      {WASHI_TAPES.map((tape) => {
                        const active = currentDesign.washiTape === tape.id;
                        return (
                          <button
                            key={tape.id}
                            type="button"
                            onClick={() =>
                              onUpdate({ washiTape: tape.id, isUserCustomized: true })
                            }
                            aria-pressed={active}
                            className={`px-2 py-2 rounded-xl border flex flex-col items-center gap-1 transition-colors ${
                              active
                                ? 'border-[#EA582A] bg-[#EA582A]/12 text-[#16181D] dark:text-white'
                                : 'border-black/10 dark:border-white/10 bg-white/50 dark:bg-[#191B20]/80 text-[#3F4550] dark:text-[#B4BCC8]'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              style={{
                                background:
                                  tape.id === 'none'
                                    ? 'repeating-linear-gradient(-45deg, transparent 0 4px, rgba(140,148,160,0.35) 4px 5px)'
                                    : tape.previewBg,
                              }}
                              className="w-full h-3 rounded-[3px] border border-black/15 dark:border-white/15"
                            />
                            <span className="text-[10px] font-semibold">{tape.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="shrink-0 flex flex-col gap-3.5">
                  {/* Handwritten Label Note */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="cassette-custom-note"
                      className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]"
                    >
                      Handwritten Mixtape Note
                    </label>
                    <input
                      id="cassette-custom-note"
                      type="text"
                      maxLength={36}
                      value={currentDesign.customNote}
                      onChange={(e) =>
                        onUpdate({
                          customNote: e.target.value,
                          isUserCustomized: true,
                        })
                      }
                      placeholder="e.g. Late night drive · Summer mix"
                      className="h-10 px-3 rounded-xl surface-recessed font-handwritten text-lg font-semibold text-[#1B2B4B] dark:text-[#FFF1CC] placeholder:font-sans placeholder:text-xs placeholder:text-[#68707D] focus:outline-2 focus:outline-[#EA582A]"
                    />
                  </div>

                  {/* Shell Tint */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
                      Shell Tint
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(Object.keys(CASSETTE_SHELLS) as CassetteShellId[]).map(
                        (shellId) => {
                          const item = CASSETTE_SHELLS[shellId];
                          const active = currentDesign.shell === shellId;
                          return (
                            <button
                              key={shellId}
                              type="button"
                              onClick={() =>
                                onUpdate({ shell: shellId, isUserCustomized: true })
                              }
                              aria-pressed={active}
                              className={`px-2 py-2 rounded-xl border text-left flex items-center gap-1.5 transition-colors ${
                                active
                                  ? 'border-[#EA582A] bg-[#EA582A]/12 text-[#16181D] dark:text-white'
                                  : 'border-black/10 dark:border-white/10 bg-white/50 dark:bg-[#191B20]/80 text-[#3F4550] dark:text-[#B4BCC8]'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                style={{ backgroundColor: item.swatch }}
                                className="w-3.5 h-3.5 rounded-full border border-black/25 shrink-0"
                              />
                              <span className="text-[11px] font-semibold truncate">
                                {item.shortName}
                              </span>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  {/* Label Style */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
                      Paper Label Print
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {LABEL_STYLES.map((style) => {
                        const active = currentDesign.labelStyle === style.id;
                        return (
                          <button
                            key={style.id}
                            type="button"
                            onClick={() =>
                              onUpdate({
                                labelStyle: style.id,
                                isUserCustomized: true,
                              })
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

                  {/* Accent Stripe Swatches */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#565D6A] dark:text-[#98A0AD]">
                      Label Color Palette
                    </span>
                    <div className="flex items-center gap-2">
                      {CASSETTE_ACCENTS.map((accent) => {
                        const active = currentDesign.accentColor === accent.color;
                        return (
                          <button
                            key={accent.id}
                            type="button"
                            onClick={() =>
                              onUpdate({
                                accentColor: accent.color,
                                isUserCustomized: true,
                              })
                            }
                            aria-label={`Stripe color ${accent.name}`}
                            aria-pressed={active}
                            style={{
                              background: `linear-gradient(135deg, ${accent.low} 0%, ${accent.mid} 48%, ${accent.color} 100%)`,
                            }}
                            className={`w-8 h-8 rounded-full border-2 transition-transform ${
                              active
                                ? 'border-[#16181D] dark:border-white scale-110 shadow-md'
                                : 'border-white/60 hover:scale-105'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Pinned Footer Controls */}
            <div className="shrink-0 mt-3 pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onShuffleDecor();
                    setSelectedStickerUid(null);
                  }}
                  className="tactile-key px-3 py-2 rounded-xl text-xs font-semibold text-[#181A1F] dark:text-[#F1F3F6] inline-flex items-center gap-1.5"
                >
                  <Shuffle className="w-3.5 h-3.5 text-[#EA582A]" />
                  Shuffle
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAuto();
                    setSelectedStickerUid(null);
                  }}
                  className="tactile-key px-3 py-2 rounded-xl text-xs font-semibold text-[#454B57] dark:text-[#C8CED9] inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Auto
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="tactile-orange px-4 py-2 rounded-xl text-xs font-semibold text-white"
              >
                Done
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
