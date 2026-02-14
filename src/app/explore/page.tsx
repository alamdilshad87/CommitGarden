import type { Metadata } from 'next';
import Link from 'next/link';
import { monthName } from '@/lib/stats';
import { FEATURED_USER } from '@/lib/site';
import { recentSnapshots } from '@/lib/supabase';

export const metadata: Metadata = { title: 'Shared gardens' };
export const dynamic = 'force-dynamic';

export default async function ExplorePage() {
  const shared = await recentSnapshots(24);
  return (
    <main className="wrap explore">
      <h1 className="display section-title section-title--xl">Shared gardens</h1>

      {shared.length > 0 ? (
        <ul className="gallery">
          {shared.map((s) => (
            <li key={`${s.username}-${s.year}-${s.month}`}>
              <Link href={`/garden/${encodeURIComponent(s.username)}?year=${s.year}&month=${s.month}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.poster_url as string}
                  alt={`${monthName(s.month)} ${s.year} garden for ${s.username}`}
                  width={540}
                  height={675}
                  loading="lazy"
                />
                <span className="gallery__caption">
                  <strong>{s.display_name ?? `@${s.username}`}</strong>
                  <span>
                    {monthName(s.month)} {s.year}, {s.commits.toLocaleString('en-US')} commits
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p className="lede">
            Nothing has been shared yet. Open any garden, choose a month and press Add to gallery, and it lands here.
          </p>
          <Link href={`/garden/${encodeURIComponent(FEATURED_USER)}`} className="button button--glow">
            See a featured garden <span aria-hidden="true">→</span>
          </Link>
        </>
      )}
    </main>
  );
}
