import { ImageResponse } from 'next/og';
import { defaultMonth, getYearData, isValidUsername, parseMonth, parseYear } from '@/lib/data';
import { layoutGarden } from '@/lib/garden';
import { personaFor } from '@/lib/persona';
import { formatNumber, monthName, yearTotals } from '@/lib/stats';
import { sceneSvg } from '@/lib/svg';
import type { MonthData, YearData } from '@/lib/types';

export const runtime = 'nodejs';

const W = 1200;
const H = 630;
const INK = '#12231a';
const SOFT = '#40574a';

/* Bricolage from Google Fonts as TTF (satori cannot read woff2). Falls back to the bundled sans. */
let fontPromise: Promise<ArrayBuffer | null> | null = null;
function displayFont(): Promise<ArrayBuffer | null> {
  fontPromise ??= (async () => {
    try {
      const css = await fetch('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@800&display=swap', {
        headers: { 'User-Agent': 'Mozilla/4.0' },
      }).then((r) => r.text());
      const src = css.match(/src:\s*url\(([^)]+)\)\s*format\('(?:truetype|opentype)'\)/)?.[1];
      if (!src) return null;
      return await fetch(src).then((r) => r.arrayBuffer());
    } catch {
      return null;
    }
  })();
  return fontPromise;
}

function sceneUri(m: MonthData, username: string, uid: string): string {
  const svg = sceneSvg({ layout: layoutGarden(m, username), uid, animate: false, text: false });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', marginRight: 34 }}>
      <div style={{ fontSize: 52, fontFamily: 'Display', color: INK, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 22, color: SOFT, marginTop: 6 }}>{label}</div>
    </div>
  );
}

function Frame({ children, right }: { children: React.ReactNode; right: React.ReactNode }) {
  return (
    <div
      style={{
        width: W,
        height: H,
        display: 'flex',
        background: 'linear-gradient(135deg, #eef2e3 0%, #dfe8d3 55%, #cfe0c0 100%)',
        padding: 48,
        fontFamily: 'Noto Sans',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', width: 520, paddingRight: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 26, color: INK, fontFamily: 'Display' }}>
          <svg width="34" height="34" viewBox="0 0 40 40">
            <path d="M3 30 C8 6 30 -2 38 6 C36 24 20 36 3 30Z" fill="#2f6b45" />
            <path d="M5 30 Q20 18 34 8" stroke="#e6eddc" strokeWidth="2" fill="none" />
          </svg>
          <span style={{ marginLeft: 12 }}>Commit Gardens</span>
        </div>
        {children}
      </div>
      {right}
    </div>
  );
}

function Pill({ text }: { text: string }) {
  return (
    <div
      style={{
        display: 'flex',
        alignSelf: 'flex-start',
        background: INK,
        color: '#f6f3e4',
        fontSize: 24,
        padding: '10px 22px',
        borderRadius: 999,
        marginTop: 22,
      }}
    >
      {text}
    </div>
  );
}

function monthCard(data: YearData, month: number) {
  const m = data.months[month - 1];
  const persona = personaFor([m]);
  return (
    <Frame
      right={
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={sceneUri(m, data.username, 'og')}
          width={560}
          height={493}
          style={{ borderRadius: 28, marginTop: 20, boxShadow: '0 30px 60px -20px rgba(18,35,26,.55)' }}
          alt=""
        />
      }
    >
      <div style={{ display: 'flex', fontSize: 30, color: SOFT, marginTop: 44 }}>@{data.username}</div>
      <div style={{ display: 'flex', fontSize: 92, color: INK, fontFamily: 'Display', lineHeight: 1, letterSpacing: -3, marginTop: 6 }}>
        {monthName(m.month)}
      </div>
      <div style={{ display: 'flex', fontSize: 40, color: SOFT, marginTop: 4 }}>{m.year} garden</div>
      <Pill text={`${persona.title}`} />
      <div style={{ display: 'flex', marginTop: 'auto' }}>
        <Stat value={formatNumber(m.commits)} label="commits" />
        <Stat value={formatNumber(m.pullRequests)} label="PRs" />
        <Stat value={formatNumber(m.fixes)} label="bug fixes" />
      </div>
    </Frame>
  );
}

function yearCard(data: YearData) {
  const totals = yearTotals(data);
  const persona = personaFor(data.months);
  const best = [...data.months]
    .filter((m) => m.days.length > 0)
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 4)
    .sort((a, b) => a.month - b.month);
  return (
    <Frame
      right={
        <div style={{ display: 'flex', flexWrap: 'wrap', width: 584, marginTop: 20 }}>
          {best.map((m) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={m.month}
              src={sceneUri(m, data.username, `oy${m.month}`)}
              width={280}
              height={246}
              style={{ borderRadius: 18, margin: '0 12px 12px 0' }}
              alt=""
            />
          ))}
        </div>
      }
    >
      <div style={{ display: 'flex', fontSize: 30, color: SOFT, marginTop: 44 }}>@{data.username}</div>
      <div style={{ display: 'flex', fontSize: 96, color: INK, fontFamily: 'Display', lineHeight: 1, letterSpacing: -3, marginTop: 6 }}>
        {data.year}
      </div>
      <div style={{ display: 'flex', fontSize: 44, color: SOFT, marginTop: 4 }}>in code</div>
      <Pill text={persona.title} />
      <div style={{ display: 'flex', marginTop: 'auto' }}>
        <Stat value={formatNumber(totals.commits)} label="commits" />
        <Stat value={formatNumber(totals.activeDays)} label="active days" />
        <Stat value={`${totals.longestStreak}d`} label="best streak" />
      </div>
    </Frame>
  );
}

/** GET /api/og/octocat?year=2026&month=10 (or &kind=year) → a 1200 x 630 PNG link preview. */
export async function GET(req: Request, ctx: { params: Promise<{ username: string }> }) {
  const { username } = await ctx.params;
  if (!isValidUsername(username)) return new Response('Bad username', { status: 400 });

  const sp = new URL(req.url).searchParams;
  const year = parseYear(sp.get('year') ?? undefined);

  let data: YearData;
  try {
    data = await getYearData(username, year);
  } catch {
    return new Response('Not available', { status: 404 });
  }

  const font = await displayFont();
  const element = sp.get('kind') === 'year' ? yearCard(data) : monthCard(data, parseMonth(sp.get('month') ?? undefined) ?? defaultMonth(data));

  return new ImageResponse(element, {
    width: W,
    height: H,
    fonts: font ? [{ name: 'Display', data: font, weight: 800, style: 'normal' }] : undefined,
    headers: { 'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400' },
  });
}
