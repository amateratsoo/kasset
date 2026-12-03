import type { Metadata } from 'next';
import { Archivo, Caveat, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const archivo = Archivo({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-archivo',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const caveat = Caveat({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-handwritten',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Kasset — Retro Skeuomorphic Music Deck',
  description:
    'A personal retro-futuristic skeuomorphic music player with adaptive realistic cassette tapes, synced lyrics, YouTube playback, public Spotify playlist routing, and seamless queue autoplay.',
  openGraph: {
    title: 'Kasset — Retro Skeuomorphic Music Deck',
    description:
      'A personal retro-futuristic skeuomorphic music player with adaptive realistic cassette tapes, synced lyrics, YouTube playback, public Spotify playlist routing, and seamless queue autoplay.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kasset — Retro Skeuomorphic Music Deck',
    description:
      'A personal retro-futuristic skeuomorphic music player with adaptive realistic cassette tapes, synced lyrics, YouTube playback, public Spotify playlist routing, and seamless queue autoplay.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${jetbrainsMono.variable} ${caveat.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#D8DBE0] text-[#181A1F] dark:bg-[#0D0E11] dark:text-[#F1F3F5] selection:bg-[#EA582A]/20 selection:text-[#EA582A] transition-colors duration-200"
      >
        {children}
      </body>
    </html>
  );
}
