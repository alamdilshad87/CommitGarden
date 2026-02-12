'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { layoutGarden } from '@/lib/garden';
import { POSTER_H, POSTER_W, posterSvg } from '@/lib/svg';
import { personaFor } from '@/lib/persona';
import { formatNumber, languageBreakdown, monthName } from '@/lib/stats';
import { ShareBar } from './ShareBar';
import type { YearData } from '@/lib/types';

interface Props {
  data: YearData;
  initialMonth: number;
  currentYear: number;
  currentMonth: number;
  origin: string;
}

type ShareState =
  | { status: 'idle' }
  | { status: 'working' }
  | { status: 'done'; pageUrl: string; posterUrl: string | null; saved: boolean; warning?: string; note?: string }
  | { status: 'error'; message: string };

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function svgToPng(svg: string, scale = 2): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('The poster could not be drawn.'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = POSTER_W * scale;
    canvas.height = POSTER_H * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Your browser cannot export images.');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The image export failed.'))), 'image/png'),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function GardenExplorer({ data, initialMonth, currentYear, currentMonth, origin }: Props) {
  const [month, setMonth] = useState(initialMonth);
  const [share, setShare] = useState<ShareState>({ status: 'idle' });
  const [copied, setCopied] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const m = data.months[month - 1];
  const maxCommits = Math.max(1, ...data.months.map((x) => x.commits));
  const layout = useMemo(() => layoutGarden(m, data.username), [m, data.username]);
  const html = useMemo(
    () => posterSvg({ layout, month: m, username: data.username, uid: `p${data.year}-${month}`, animate: true }),
    [layout, m, data.username, data.year, month],
  );
  const langs = useMemo(() => languageBreakdown([m]), [m]);
  const persona = useMemo(() => personaFor([m]), [m]);
  const userPath = encodeURIComponent(data.username);
  const shareUrl = `/garden/${userPath}?year=${data.year}&month=${month}`;
  const shareText =
    m.commits === 0
      ? `My ${monthName(month)} garden is still a seed 🌱 Grow yours from your GitHub:`
      : `My ${monthName(month)} ${data.year} on GitHub grew into a garden 🌳 ${formatNumber(m.commits)} commits, ${layout.trees.length} trees, ${formatNumber(m.fixes)} bees. I'm a ${persona.title} ${persona.emoji} What does yours look like?`;
  const embedUser = data.source === 'demo' ? 'YOUR-USERNAME' : userPath;
  const embed = `[![My commit garden]({origin}/api/card/${embedUser})]({origin}/garden/${embedUser})`;

  const isFutureMonth = (n: number) => data.year === currentYear && n > currentMonth;
  const exportSvg = () => posterSvg({ layout, month: m, username: data.username, uid: 'export', animate: false });
  const fileBase = `commit-garden-${data.username}-${data.year}-${String(month).padStart(2, '0')}`;
  const approx = m.fixesSource === 'estimated' && m.commits > 0;

  function pickMonth(n: number) {
    if (isFutureMonth(n)) return;
    setMonth(n);
    setShare({ status: 'idle' });
    window.history.replaceState(null, '', `?year=${data.year}&month=${n}`);
  }

  async function downloadPng() {
    setExportError(null);
    try {
      saveBlob(await svgToPng(exportSvg()), `${fileBase}.png`);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'The image export failed.');
    }
  }

  function downloadSvg() {
    saveBlob(new Blob([exportSvg()], { type: 'image/svg+xml' }), `${fileBase}.svg`);
  }

  async function sharePoster() {
    setShare({ status: 'working' });
    try {
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: data.username, year: data.year, month }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'The poster could not be shared.');
      setShare({ status: 'done', ...json });
    } catch (e) {
      setShare({ status: 'error', message: e instanceof Error ? e.message : 'The poster could not be shared.' });
    }
  }

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link', url);
    }
  }

  const yearLink = (y: number) => `/garden/${encodeURIComponent(data.username)}?year=${y}`;

  return (
    <main className="wrap explorer">
      <div className="explorer__poster">
        <div key={`${data.year}-${month}`} className="poster poster--lifted" dangerouslySetInnerHTML={{ __html: html }} />
      </div>

      <div className="explorer__panel">
        <header className="explorer__head">
          <h1 className="display">{data.name ?? `@${data.username}`}</h1>
          <p className="handle">
            @{data.username}
            {data.source === 'demo' ? ', sample data' : ''}
          </p>
          <p className="persona-badge" key={`${data.year}-${month}`}>
            <span className="persona-badge__emoji" aria-hidden="true">
              {persona.emoji}
            </span>
            <span>
              <strong>{persona.title}</strong>
              <span className="persona-badge__blurb">{persona.blurb}</span>
            </span>
          </p>
          <nav className="year-nav" aria-label="Year">
            <Link href={yearLink(data.year - 1)} rel="nofollow">
              {data.year - 1}
            </Link>
            <strong aria-current="page">{data.year}</strong>
            {data.year < currentYear ? (
              <Link href={yearLink(data.year + 1)} rel="nofollow">
                {data.year + 1}
              </Link>
            ) : (
              <span aria-hidden="true" />
            )}
          </nav>
        </header>

        <section aria-labelledby="months-label">
          <h2 id="months-label" className="panel-label">
            Pick a month
          </h2>
          <div className="months" role="group" aria-labelledby="months-label">
            {data.months.map((x) => {
              const future = isFutureMonth(x.month);
              const height = x.commits === 0 ? 3 : 6 + Math.round((x.commits / maxCommits) * 26);
              return (
                <button
                  key={x.month}
                  type="button"
                  className="month"
                  aria-pressed={x.month === month}
                  disabled={future}
                  onClick={() => pickMonth(x.month)}
                  title={future ? 'Not grown yet' : `${monthName(x.month)}: ${formatNumber(x.commits)} commits`}
                >
                  <span className="month__bar" style={{ height }} aria-hidden="true" />
                  <span className="month__name">{monthName(x.month, true)}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section aria-label={`${monthName(month)} ${data.year} totals`}>
          <dl className="stats" key={`${data.year}-${month}`}>
            <div>
              <dt>Commits</dt>
              <dd>{formatNumber(m.commits)}</dd>
            </div>
            <div>
              <dt>Pull requests</dt>
              <dd>{formatNumber(m.pullRequests)}</dd>
            </div>
            <div>
              <dt>{approx ? 'Bug fixes (estimated)' : 'Bug fixes'}</dt>
              <dd>
                {approx ? '~' : ''}
                {formatNumber(m.fixes)}
              </dd>
            </div>
            <div>
              <dt>Active days</dt>
              <dd>
                {m.activeDays}
                <small> of {m.days.length}</small>
              </dd>
            </div>
            <div>
              <dt>Longest streak</dt>
              <dd>
                {m.longestStreak}
                <small> {m.longestStreak === 1 ? 'day' : 'days'}</small>
              </dd>
            </div>
            <div>
              <dt>Code reviews</dt>
              <dd>{formatNumber(m.reviews)}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="grew-label">
          <h2 id="grew-label" className="panel-label">
            What grew this month
          </h2>
          {layout.trees.length === 0 ? (
            <p className="muted">Nothing was planted in {monthName(month)}. Pick another month to see it in bloom.</p>
          ) : (
            <ul className="herd">
              {[...layout.trees]
                .sort((a, b) => b.commits - a.commits)
                .map((t) => (
                  <li key={t.repo}>
                    <span className="swatch" style={{ background: t.color }} aria-hidden="true" />
                    <span className="herd__name">{t.repo}</span>
                    <span className="herd__meta">
                      {formatNumber(t.commits)} commit{t.commits === 1 ? '' : 's'}
                      {t.language ? `, ${t.language} as ${t.plant.toLowerCase()}` : ''}
                    </span>
                  </li>
                ))}
            </ul>
          )}
          {langs.length > 1 && <p className="muted small">Flower colours follow the language of the repository each day&rsquo;s work landed in.</p>}
        </section>

        <section className="actions" aria-label="Export and share">
          <button type="button" className="button" onClick={downloadPng}>
            Download PNG
          </button>
          <button type="button" className="button button--quiet" onClick={downloadSvg}>
            Download SVG
          </button>
          <button type="button" className="button button--quiet" onClick={sharePoster} disabled={share.status === 'working'}>
            {share.status === 'working' ? 'Publishing…' : 'Add to gallery'}
          </button>
          <Link className="button button--ghost" href={`/year/${encodeURIComponent(data.username)}?year=${data.year}`}>
            Open year in code
          </Link>
        </section>

        <ShareBar url={shareUrl} origin={origin} text={shareText} embed={embed} />

        <div aria-live="polite">
          {exportError && <p className="form-error">{exportError}</p>}
          {share.status === 'error' && <p className="form-error">{share.message}</p>}
          {share.status === 'done' && (
            <div className="share-result">
              <label htmlFor="share-link">Published! Link to this poster</label>
              <div className="share-result__row">
                <input id="share-link" readOnly value={share.pageUrl} onFocus={(e) => e.currentTarget.select()} />
                <button type="button" className="button" onClick={() => copyLink(share.pageUrl)}>
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              {share.posterUrl && (
                <p className="small">
                  <a href={share.posterUrl} target="_blank" rel="noreferrer">
                    Open the hosted PNG
                  </a>
                  {share.saved ? ', and it now appears in shared gardens.' : '.'}
                </p>
              )}
              {!share.posterUrl && !share.note && (
                <p className="muted small">Poster hosting is not set up on this deployment, so the link will not carry a preview image.</p>
              )}
              {share.note && <p className="muted small">{share.note}</p>}
              {share.warning && <p className="muted small">{share.warning}</p>}
            </div>
          )}
        </div>

        {data.source === 'github' && (
          <p className="muted small">
            Public activity only. Bug fixes are commits whose message mentions a fix.
            {approx ? ' This month’s count is estimated because GitHub’s search limit was reached.' : ''}
          </p>
        )}
      </div>
    </main>
  );
}
