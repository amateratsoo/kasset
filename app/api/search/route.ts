import { NextRequest, NextResponse } from 'next/server';
import { performUnifiedSearch } from '@/lib/youtube-server';
import { normalizeSearchQuery } from '@/lib/url-validation';

export async function GET(req: NextRequest) {
  const rawQuery = req.nextUrl.searchParams.get('q') ?? '';
  const query = normalizeSearchQuery(rawQuery);

  try {
    const results = await performUnifiedSearch(query);
    return NextResponse.json(results, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to complete search right now. Please try again.' },
      { status: 500 }
    );
  }
}
