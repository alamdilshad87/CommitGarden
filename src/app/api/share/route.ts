import { NextResponse } from 'next/server';
import { cloudinaryConfigured, posterPublicId, uploadPoster } from '@/lib/cloudinary';
import { getYearData, isValidUsername } from '@/lib/data';
import { layoutGarden } from '@/lib/garden';
import { errorResponse } from '@/lib/http';
import { saveSnapshot } from '@/lib/supabase';
import { siteUrl } from '@/lib/site';
import { posterSvg } from '@/lib/svg';

export const runtime = 'nodejs';

/* A small in-memory limiter. Swap for Upstash or Vercel KV if you expect real traffic. */
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 500) hits.delete(hits.keys().next().value as string);
  return recent.length > 8;
}

/**
 * POST /api/share { username, year, month }
 * Rebuilds the poster on the server (so numbers cannot be faked from the browser),
 * uploads it to Cloudinary as a PNG, and records a snapshot in Supabase.
 */
export async function POST(req: Request) {
  // x-real-ip is set by the platform (Vercel) and cannot be forged; the first x-forwarded-for entry can.
  const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ?? 'local';
  if (limited(ip)) {
    return NextResponse.json({ error: 'Too many shares in a row. Try again in a minute.' }, { status: 429 });
  }

  const body = (await req.json().catch(() => null)) as { username?: unknown; year?: unknown; month?: unknown } | null;
  const username = typeof body?.username === 'string' ? body.username : '';
  const year = Number(body?.year);
  const month = Number(body?.month);

  if (!isValidUsername(username) || !Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return NextResponse.json({ error: 'Send a username, a year and a month between 1 and 12.' }, { status: 400 });
  }

  let data;
  try {
    data = await getYearData(username, year);
  } catch (error) {
    return errorResponse(error);
  }

  const m = data.months[month - 1];
  const origin = siteUrl();
  const pageUrl = `${origin}/garden/${encodeURIComponent(data.username)}?year=${year}&month=${month}`;

  // The demo garden is sample data: share the link, but never host or list it.
  if (data.source === 'demo') {
    return NextResponse.json({ pageUrl, posterUrl: null, saved: false, note: 'Demo gardens are not saved or listed.' });
  }

  const layout = layoutGarden(m, data.username);
  const svg = posterSvg({ layout, month: m, username: data.username, uid: 'share', animate: false });

  let posterUrl: string | null = null;
  let warning: string | undefined;
  if (cloudinaryConfigured()) {
    try {
      posterUrl = await uploadPoster(svg, posterPublicId(data.username, year, month));
    } catch (error) {
      console.error(
        '[api/share] Cloudinary poster upload failed:',
        error instanceof Error ? error.message : 'Unknown error',
      );
      warning = 'The poster image could not be uploaded, but the link still works.';
    }
  }

  const saved = await saveSnapshot({ username: data.username, displayName: data.name, month: m, posterUrl });
  return NextResponse.json({ pageUrl, posterUrl, saved, warning });
}
