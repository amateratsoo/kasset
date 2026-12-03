import { NextRequest, NextResponse } from 'next/server';
import { resolveTrackToYouTube } from '@/lib/youtube-server';
import { normalizeSearchQuery } from '@/lib/url-validation';

export async function GET(req: NextRequest) {
  const title = normalizeSearchQuery(req.nextUrl.searchParams.get('title') ?? '');
  const artist = normalizeSearchQuery(req.nextUrl.searchParams.get('artist') ?? '');

  if (!title) {
    return NextResponse.json({ error: 'Track title is required.' }, { status: 400 });
  }

  try {
    const resolved = await resolveTrackToYouTube(title, artist);
    if (!resolved || !resolved.youtubeId) {
      return NextResponse.json(
        { error: 'No playable YouTube match found for this track.' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        youtubeId: resolved.youtubeId,
        duration: resolved.duration,
        artwork: resolved.artwork,
        channel: resolved.channel,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Failed to resolve YouTube match.' },
      { status: 500 }
    );
  }
}
