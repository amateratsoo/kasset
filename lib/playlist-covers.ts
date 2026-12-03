export interface PlaylistGradientPreset {
  id: string;
  name: string;
  background: string;
  accentDot: string;
}

export const PLAYLIST_COVER_GRADIENTS: PlaylistGradientPreset[] = [
  {
    id: 'sunset-tape',
    name: 'Sunset Tape',
    background: 'linear-gradient(135deg, #F97316 0%, #EA582A 48%, #9A3412 100%)',
    accentDot: '#FDE047',
  },
  {
    id: 'midnight-synth',
    name: 'Midnight Synth',
    background: 'linear-gradient(135deg, #1E1B4B 0%, #4F46E5 52%, #06B6D4 100%)',
    accentDot: '#67E8F9',
  },
  {
    id: 'tokyo-mint',
    name: 'Tokyo Mint',
    background: 'linear-gradient(135deg, #115E59 0%, #14B8A6 55%, #A7F3D0 100%)',
    accentDot: '#FFFFFF',
  },
  {
    id: 'velvet-rose',
    name: 'Velvet Rose',
    background: 'linear-gradient(135deg, #881337 0%, #EC4899 55%, #FBCFE8 100%)',
    accentDot: '#FFF1F2',
  },
  {
    id: 'amber-vinyl',
    name: 'Amber Vinyl',
    background: 'linear-gradient(135deg, #451A03 0%, #D97706 55%, #FDE68A 100%)',
    accentDot: '#FEF3C7',
  },
  {
    id: 'cobalt-studio',
    name: 'Cobalt Studio',
    background: 'linear-gradient(135deg, #0F172A 0%, #2563EB 58%, #38BDF8 100%)',
    accentDot: '#BAE6FD',
  },
  {
    id: 'lavender-haze',
    name: 'Lavender Haze',
    background: 'linear-gradient(135deg, #4C1D95 0%, #8B5CF6 52%, #F472B6 100%)',
    accentDot: '#F5D0FE',
  },
  {
    id: 'mono-chrome',
    name: 'Mono Chrome',
    background: 'linear-gradient(135deg, #111318 0%, #374151 55%, #9CA3AF 100%)',
    accentDot: '#EA582A',
  },
];

export const PLAYLIST_COVER_STAMPS: Array<{ id: string; label: string; emoji: string }> = [
  { id: 'none', label: 'None', emoji: '' },
  { id: 'cat', label: 'Cat', emoji: '🐱' },
  { id: 'sparkles', label: 'Sparkles', emoji: '✨' },
  { id: 'fire', label: 'Fire', emoji: '🔥' },
  { id: 'moon', label: 'Moon', emoji: '🌙' },
  { id: 'heart', label: 'Heart', emoji: '💘' },
  { id: 'bolt', label: 'Bolt', emoji: '⚡' },
  { id: 'disc', label: 'Vinyl', emoji: '💿' },
  { id: 'frog', label: 'Frog', emoji: '🐸' },
];

export function getGradientPreset(id?: string): PlaylistGradientPreset {
  return (
    PLAYLIST_COVER_GRADIENTS.find((g) => g.id === id) ?? PLAYLIST_COVER_GRADIENTS[0]
  );
}

/**
 * Compresses a user-selected image file to a square cover data URL (max 480x480 JPEG)
 * for snappy IndexedDB persistence and crisp display.
 */
export function compressCoverImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Empty image data'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        try {
          const maxSize = 480;
          const side = Math.min(img.width, img.height);
          const sx = Math.max(0, (img.width - side) / 2);
          const sy = Math.max(0, (img.height - side) / 2);
          const outSize = Math.min(maxSize, side || maxSize);

          const canvas = document.createElement('canvas');
          canvas.width = outSize;
          canvas.height = outSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.drawImage(img, sx, sy, side, side, 0, 0, outSize, outSize);
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        } catch {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
