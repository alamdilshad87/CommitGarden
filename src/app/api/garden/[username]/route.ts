import { NextResponse } from 'next/server';
import { getYearData, isValidUsername, parseYear } from '@/lib/data';
import { errorResponse } from '@/lib/http';

export const runtime = 'nodejs';

/** GET /api/garden/octocat?year=2026 → the raw activity the garden is grown from. */
export async function GET(req: Request, ctx: { params: Promise<{ username: string }> }) {
  const { username } = await ctx.params;
  if (!isValidUsername(username)) {
    return NextResponse.json({ error: 'That is not a valid GitHub username.' }, { status: 400 });
  }

  const year = parseYear(new URL(req.url).searchParams.get('year') ?? undefined);
  try {
    const data = await getYearData(username, year);
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
