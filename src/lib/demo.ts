import type { DayActivity, MonthData, RepoActivity, YearData } from './types';
import { hashString, mulberry32, shuffle } from './rng';
import { dayStats, daysInMonth, emptyMonth } from './stats';

const DEMO_REPOS: { name: string; language: string }[] = [
  { name: 'atlas-api', language: 'TypeScript' },
  { name: 'pocket-notes', language: 'Python' },
  { name: 'grid-lab', language: 'JavaScript' },
  { name: 'ledger-core', language: 'C#' },
  { name: 'ml-playground', language: 'Python' },
  { name: 'portfolio-site', language: 'TypeScript' },
  { name: 'rusty-cli', language: 'Rust' },
  { name: 'style-kit', language: 'CSS' },
  { name: 'ship-it', language: 'Shell' },
];

/** How lively each month feels. December is meant to be quiet. */
const INTENSITY = [0.5, 0.7, 1.0, 0.8, 1.1, 0.4, 0.6, 0.9, 1.2, 1.6, 1.3, 0.9];

/** A month that has enough of a story to look good on a poster. */
export function showcaseMonth(now: Date): { year: number; month: number } {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  if (now.getUTCDate() >= 25) return { year, month };
  return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}

export function buildDemoYear(year: number, now: Date = new Date()): YearData {
  const nowYear = now.getUTCFullYear();
  const nowMonth = now.getUTCMonth() + 1;
  const today = now.getUTCDate();

  const months: MonthData[] = [];
  for (let m = 1; m <= 12; m++) {
    const isFuture = year > nowYear || (year === nowYear && m > nowMonth);
    months.push(isFuture ? emptyMonth(year, m) : buildMonth(year, m, year === nowYear && m === nowMonth ? today : 99));
  }

  return {
    username: 'demo',
    name: 'Demo Gardener',
    avatarUrl: null,
    bio: 'Sample data, so you can see the garden without connecting GitHub.',
    year,
    months,
    source: 'demo',
    publicRepos: DEMO_REPOS.length,
    followers: 42,
  };
}

function buildMonth(year: number, month: number, lastDay: number): MonthData {
  const rand = mulberry32(hashString(`demo-${year}-${month}`));
  const total = daysInMonth(year, month);
  const elapsed = Math.min(total, lastDay);
  const intensity = INTENSITY[month - 1];

  const days: DayActivity[] = [];
  for (let d = 1; d <= elapsed; d++) {
    const weekday = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    const burst = d % 11 < 3 ? 1.6 : 1;
    const rest = rand() < (weekend ? 0.5 : 0.14);
    const count = rest ? 0 : Math.max(1, Math.round(intensity * burst * (weekend ? 0.5 : 1) * (1 + rand() * 7)));
    days.push({ date: `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`, count });
  }

  const activity = days.reduce((s, d) => s + d.count, 0);
  const commits = Math.round(activity * 0.82);

  const chosen = shuffle(rand, DEMO_REPOS).slice(0, 3 + Math.floor(rand() * 4));
  const weights = chosen.map(() => 0.2 + rand());
  const weightSum = weights.reduce((s, w) => s + w, 0);
  const repos: RepoActivity[] = chosen
    .map((r, i) => ({
      name: r.name,
      language: r.language,
      color: null,
      commits: Math.max(1, Math.round((weights[i] / weightSum) * commits)),
      isPrivate: false,
    }))
    .sort((a, b) => b.commits - a.commits);

  return {
    year,
    month,
    daysInMonth: total,
    days,
    repos: commits > 0 ? repos : [],
    commits,
    pullRequests: Math.round(commits / 9),
    issues: Math.round(commits / 22),
    reviews: Math.round(commits / 7),
    fixes: Math.round(commits * (0.15 + rand() * 0.12)),
    fixesSource: 'demo',
    ...dayStats(days),
  };
}
