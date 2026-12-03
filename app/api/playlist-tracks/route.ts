import { NextRequest, NextResponse } from 'next/server';
import { fetchPlaylistTracksBySource } from '@/lib/youtube-server';

const ALLOWED_PROVIDERS = new Set(['spotify-embed', 'spotify-api', 'community-user']);

export async function GET(req: NextRequest) {
  const provider = req.nextUrl.searchParams.get('provider') ?? '';
  const id = (req.nextUrl.searchParams.get('id') ?? '').trim();

  if (!ALLOWED_PROVIDERS.has(provider)) {
    return NextResponse.json({ error: 'Unsupported playlist provider.' }, { status: 400 });
  }

  if (!id || id.length > 64) {
    return NextResponse.json({ error: 'Valid playlist ID is required.' }, { status: 400 });
  }

  try {
    const tracks = await fetchPlaylistTracksBySource(
      provider as 'spotify-embed' | 'spotify-api' | 'community-user',
      id
    );
    return NextResponse.json({ tracks }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to load playlist tracks right now.' },
      { status: 500 }
    );
  }
}
