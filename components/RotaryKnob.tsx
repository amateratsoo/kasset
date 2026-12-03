'use client';

import { useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface RotaryKnobProps {
  volume: number; // 0-100
  isMuted: boolean;
  onVolumeChange: (nextVolume: number) => void;
  onToggleMute: () => void;
}

const TICKS = Array.from({ length: 19 }, (_, idx) => -135 + idx * 15);

export default function RotaryKnob({
  volume,
  isMuted,
  onVolumeChange,
  onToggleMute,
}: RotaryKnobProps) {
  const dragStartRef = useRef<{ y: number; initialVolume: number } | null>(null);
  const effectiveVolume = isMuted ? 0 : volume;
  // Map 0..100 -> -135deg..135deg
  const rotationDeg = -135 + (effectiveVolume / 100) * 270;

  const clampVol = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { y: e.clientY, initialVolume: volume };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const deltaY = dragStartRef.current.y - e.clientY;
    const next = clampVol(dragStartRef.current.initialVolume + deltaY * 0.75);
    onVolumeChange(next);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStartRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 5 : -5;
    onVolumeChange(clampVol(volume + step));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onVolumeChange(clampVol(volume + 5));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onVolumeChange(clampVol(volume - 5));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onVolumeChange(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onVolumeChange(100);
    }
  };

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <div className="relative w-24 h-24 flex items-center justify-center">
        {/* Radial tick marks around the dial */}
        {TICKS.map((deg, idx) => {
          const threshold = (idx / (TICKS.length - 1)) * 100;
          const isLit = effectiveVolume > 0 && threshold <= effectiveVolume;
          return (
            <span
              key={deg}
              aria-hidden="true"
              style={{
                transform: `rotate(${deg}deg) translateY(-42px)`,
              }}
              className={`absolute w-[2px] h-2 rounded-full transition-colors duration-150 ${
                isLit
                  ? 'bg-[#EA582A]'
                  : 'bg-[#8F96A2]/60 dark:bg-white/20'
              }`}
            />
          );
        })}

        {/* Recessed socket */}
        <div className="w-[68px] h-[68px] rounded-full surface-recessed p-1.5 flex items-center justify-center">
          {/* Interactive brushed-metal rotary cap */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Volume dial"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={effectiveVolume}
            aria-valuetext={isMuted ? 'Muted' : `${volume}%`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            onKeyDown={handleKeyDown}
            title="Drag vertically or scroll to adjust volume"
            className="w-full h-full rounded-full knob-metal cursor-ns-resize relative flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA582A]"
            style={{ transform: `rotate(${rotationDeg}deg)` }}
          >
            {/* Indicator LED notch on the dial */}
            <span
              aria-hidden="true"
              className={`absolute top-2 w-2 h-2 rounded-full transition-colors ${
                isMuted
                  ? 'bg-neutral-500'
                  : 'bg-[#EA582A] shadow-[0_0_6px_rgba(234,88,42,0.8)]'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Compact volume readout + mute button */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          className="tactile-key w-7 h-7 rounded-full flex items-center justify-center text-[#2B2E34] dark:text-[#E2E6EC] focus-visible:outline-2 focus-visible:outline-[#EA582A]"
        >
          {isMuted || volume === 0 ? (
            <VolumeX className="w-3.5 h-3.5 text-[#EA582A]" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
        </button>
        <span className="font-mono text-[11px] font-medium tabular-nums text-[#4B515C] dark:text-[#A4ABB6] w-9 text-right">
          {isMuted ? 'MUTE' : `${volume}%`}
        </span>
      </div>
    </div>
  );
}
