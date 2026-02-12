import { defaultMonth, getYearData, isValidUsername, parseMonth, parseYear } from '@/lib/data';
import { layoutGarden } from '@/lib/garden';
import { posterSvg, sceneSvg } from '@/lib/svg';

export const runtime = 'nodejs';

/**
 * GET /api/card/octocat → an SVG garden for GitHub READMEs.
 * Without a month it always shows the latest month with activity, so the embed regrows by itself.
 * ?style=scene drops the poster text for a compact banner.
 */
export async function GET(req: Request, ctx: { params: Promise<{ username: string }> }) {
  const { username } = await ctx.params;
  if (!isValidUsername(username)) return new Response('Bad username', { status: 400 });

  const sp = new URL(req.url).searchParams;
  const year = parseYear(sp.get('year') ?? undefined);

  try {
    const data = await getYearData(username, year);
    const month = parseMonth(sp.get('month') ?? undefined) ?? defaultMonth(data);
    const m = data.months[month - 1];
    const layout = layoutGarden(m, data.username);
    const svg =
      sp.get('style') === 'scene'
        ? sceneSvg({ layout, uid: 'card', animate: false, label: `${data.username}'s commit garden` })
        : posterSvg({ layout, month: m, username: data.username, uid: 'card', animate: false });

    return new Response(svg, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400',
      },
    });
  } catch {
    return new Response('Garden not available', { status: 404 });
  }
}
