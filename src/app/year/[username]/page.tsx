import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GardenError } from '@/components/GardenError';
import { MiniGarden } from '@/components/Poster';
import { ShareBar } from '@/components/ShareBar';
import { YearActions } from '@/components/YearActions';
import { personaFor } from '@/lib/persona';
import { siteUrl } from '@/lib/site';
import { getYearData, isValidUsername, parseYear } from '@/lib/data';
import { formatNumber, languageBreakdown, monthName, topRepos, yearTotals } from '@/lib/stats';
import type { YearData } from '@/lib/types';

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ year?: string }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw);
  const year = parseYear((await searchParams).year);
  const title = `@${username}: ${year} in code`;
  const description = `A one-page summary of @${username}'s ${year} on GitHub: commits, languages, streaks and a garden for every month.`;
  const image = `/api/og/${encodeURIComponent(username)}?year=${year}&kind=year`;
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function YearPage({ params, searchParams }: Props) {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw);
  if (!isValidUsername(username)) notFound();

  const year = parseYear((await searchParams).year);

  let data: YearData;
  try {
    data = await getYearData(username, year);
  } catch (error) {
    return <GardenError error={error} username={username} />;
  }

  const totals = yearTotals(data);
  const persona = personaFor(data.months);
  const langs = languageBreakdown(data.months);
  const repos = topRepos(data.months, 8);
  const now = new Date();
  const lastShown = data.year === now.getUTCFullYear() ? now.getUTCMonth() + 1 : 12;
  const maxMonth = Math.max(1, ...data.months.map((m) => m.commits));
  const monthLink = (n: number) => `/garden/${encodeURIComponent(data.username)}?year=${data.year}&month=${n}`;

  const lede =
    totals.commits === 0
      ? `No public commits yet in ${data.year}. The gardens below are waiting.`
      : `${formatNumber(totals.commits)} commits across ${totals.repoCount} ${totals.repoCount === 1 ? 'repository' : 'repositories'}` +
        `${totals.languageCount ? ` in ${totals.languageCount} ${totals.languageCount === 1 ? 'language' : 'languages'}` : ''}, ` +
        `on ${totals.activeDays} active days.`;

  return (
    <main className="wrap year">
      <header className="year__hero">
        <p className="handle">
          @{data.username}
          {data.source === 'demo' ? ', sample data' : ''}
        </p>
        <h1 className="display year__title">
          {data.year} <span className="hero__accent">in code</span>
        </h1>
        <p className="persona-badge persona-badge--lg">
          <span className="persona-badge__emoji" aria-hidden="true">
            {persona.emoji}
          </span>
          <span>
            <strong>{persona.title}</strong>
            <span className="persona-badge__blurb">{persona.blurb}</span>
          </span>
        </p>
        <p className="lede">{lede}</p>
        {data.name && <p className="year__name">{data.name}</p>}
        {data.bio && <p className="muted year__bio">{data.bio}</p>}
        <YearActions />
      </header>

      <section aria-label="Totals">
        <dl className="kpis">
          <div>
            <dt>Commits</dt>
            <dd>{formatNumber(totals.commits)}</dd>
          </div>
          <div>
            <dt>Pull requests</dt>
            <dd>{formatNumber(totals.pullRequests)}</dd>
          </div>
          <div>
            <dt>Code reviews</dt>
            <dd>{formatNumber(totals.reviews)}</dd>
          </div>
          <div>
            <dt>Active days</dt>
            <dd>{formatNumber(totals.activeDays)}</dd>
          </div>
          <div>
            <dt>Longest streak</dt>
            <dd>
              {totals.longestStreak}
              <small> days</small>
            </dd>
          </div>
          <div>
            <dt>Busiest month</dt>
            <dd>{totals.busiestMonth ? monthName(totals.busiestMonth) : 'None yet'}</dd>
          </div>
        </dl>
      </section>

      <div className="year__share">
        <ShareBar
          url={`/year/${encodeURIComponent(data.username)}?year=${data.year}`}
          origin={siteUrl()}
          text={
            totals.commits === 0
              ? `My ${data.year} in code is still a seed 🌱 Grow your GitHub garden:`
              : `My ${data.year} in code: ${formatNumber(totals.commits)} commits, ${formatNumber(totals.activeDays)} active days and a ${totals.longestStreak}-day streak 🌳 Turns out I'm a ${persona.title} ${persona.emoji}`
          }
          title="Share your year"
        />
      </div>

      <section aria-labelledby="seasons-title" className="year__section">
        <h2 id="seasons-title" className="display section-title">
          Season by season
        </h2>
        <ol className="seasons">
          {data.months.slice(0, lastShown).map((m) => (
            <li key={m.month}>
              <Link href={monthLink(m.month)} className="season" aria-label={`Open the ${monthName(m.month)} poster`}>
                <MiniGarden
                  month={m}
                  username={data.username}
                  uid={`y${m.month}`}
                  label={`${monthName(m.month)} ${data.year}: ${m.commits} commits`}
                />
                <span className="season__caption">
                  <span className="season__name">{monthName(m.month)}</span>
                  <span className="season__count">{formatNumber(m.commits)} commits</span>
                </span>
                <span className="season__bar" aria-hidden="true">
                  <span style={{ width: `${Math.round((m.commits / maxMonth) * 100)}%` }} />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <div className="year__columns">
        <section aria-labelledby="langs-title">
          <h2 id="langs-title" className="display section-title">
            What I write
          </h2>
          {langs.length === 0 ? (
            <p className="muted">Languages appear once commits do.</p>
          ) : (
            <>
              <div className="langbar" role="img" aria-label={langs.map((l) => `${l.language} ${Math.round(l.share * 100)} percent`).join(', ')}>
                {langs.map((l) => (
                  <span key={l.language} style={{ flexGrow: l.share, background: l.color }} />
                ))}
              </div>
              <ul className="langlist">
                {langs.slice(0, 7).map((l) => (
                  <li key={l.language}>
                    <span className="swatch" style={{ background: l.color }} aria-hidden="true" />
                    <span className="langlist__name">{l.language}</span>
                    <span className="langlist__meta">
                      {Math.round(l.share * 100)}%, grows as {l.plant.toLowerCase()}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section aria-labelledby="repos-title">
          <h2 id="repos-title" className="display section-title">
            Where the work went
          </h2>
          {repos.length === 0 ? (
            <p className="muted">Repositories appear once commits do.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Repository</th>
                  <th scope="col">Language</th>
                  <th scope="col" className="num">
                    Commits
                  </th>
                  <th scope="col" className="num">
                    Months
                  </th>
                </tr>
              </thead>
              <tbody>
                {repos.map((r) => (
                  <tr key={r.name}>
                    <th scope="row">{r.name}</th>
                    <td>{r.language ?? 'Not set'}</td>
                    <td className="num">{formatNumber(r.commits)}</td>
                    <td className="num">{r.months}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <p className="muted small year__note">
        {data.source === 'demo'
          ? 'This page uses sample data.'
          : `Public activity only. Bug fixes are commits whose message mentions a fix${totals.fixesApprox ? ', and some months are estimated' : ''}.`}{' '}
        {totals.fixes > 0 && `${formatNumber(totals.fixes)} bug fixes in ${data.year}.`}
      </p>
    </main>
  );
}
