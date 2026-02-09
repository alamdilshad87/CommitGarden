import type { DayActivity, MonthData, YearData } from './types';
import { speciesFor } from './species';

const NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function monthName(month: number, short = false): string {
  const name = NAMES[month - 1] ?? '';
  return short ? name.slice(0, 3) : name;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function dayStats(days: DayActivity[]): { activeDays: number; longestStreak: number } {
  let active = 0;
  let best = 0;
  let run = 0;
  for (const d of days) {
    if (d.count > 0) {
      active++;
      run++;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  return { activeDays: active, longestStreak: best };
}

export function emptyMonth(year: number, month: number): MonthData {
  return {
    year,
    month,
    daysInMonth: daysInMonth(year, month),
    days: [],
    repos: [],
    commits: 0,
    pullRequests: 0,
    issues: 0,
    reviews: 0,
    fixes: 0,
    fixesSource: 'estimated',
    activeDays: 0,
    longestStreak: 0,
  };
}

export interface LangStat {
  language: string;
  plant: string;
  color: string;
  commits: number;
  share: number;
}

export function languageBreakdown(months: MonthData[]): LangStat[] {
  const map = new Map<string, { commits: number; ghColor: string | null }>();
  for (const m of months) {
    for (const r of m.repos) {
      const key = r.language ?? 'Other';
      const prev = map.get(key) ?? { commits: 0, ghColor: r.color };
      prev.commits += r.commits;
      map.set(key, prev);
    }
  }
  const total = [...map.values()].reduce((s, v) => s + v.commits, 0) || 1;
  return [...map.entries()]
    .map(([language, v]) => {
      const sp = speciesFor(language === 'Other' ? null : language, v.ghColor);
      return { language, plant: sp.plant, color: sp.color, commits: v.commits, share: v.commits / total };
    })
    .sort((a, b) => b.commits - a.commits);
}

export interface RepoStat {
  name: string;
  language: string | null;
  commits: number;
  months: number;
}

export function topRepos(months: MonthData[], limit = 8): RepoStat[] {
  const map = new Map<string, RepoStat>();
  for (const m of months) {
    for (const r of m.repos) {
      const prev = map.get(r.name) ?? { name: r.name, language: r.language, commits: 0, months: 0 };
      prev.commits += r.commits;
      prev.months += 1;
      map.set(r.name, prev);
    }
  }
  return [...map.values()].sort((a, b) => b.commits - a.commits).slice(0, limit);
}

export interface YearTotals {
  commits: number;
  pullRequests: number;
  issues: number;
  reviews: number;
  fixes: number;
  activeDays: number;
  longestStreak: number;
  repoCount: number;
  languageCount: number;
  busiestMonth: number | null;
  bestDay: DayActivity | null;
  /** True when any month's bug-fix count is an estimate rather than a measurement. */
  fixesApprox: boolean;
}

export function yearTotals(data: YearData): YearTotals {
  const ms = data.months;
  const all = ms.flatMap((m) => m.days);
  const repoNames = new Set(ms.flatMap((m) => m.repos.map((r) => r.name)));
  const langs = new Set(ms.flatMap((m) => m.repos.map((r) => r.language).filter(Boolean)));
  const busiest = ms.reduce<MonthData | null>((best, m) => (m.commits > (best?.commits ?? 0) ? m : best), null);
  const bestDay = all.reduce<DayActivity | null>((best, d) => (d.count > (best?.count ?? 0) ? d : best), null);
  const { longestStreak } = dayStats(all);

  return {
    commits: sum(ms, (m) => m.commits),
    pullRequests: sum(ms, (m) => m.pullRequests),
    issues: sum(ms, (m) => m.issues),
    reviews: sum(ms, (m) => m.reviews),
    fixes: sum(ms, (m) => m.fixes),
    activeDays: sum(ms, (m) => m.activeDays),
    longestStreak,
    repoCount: repoNames.size,
    languageCount: langs.size,
    busiestMonth: busiest ? busiest.month : null,
    bestDay,
    fixesApprox: ms.some((m) => m.commits > 0 && m.fixesSource === 'estimated'),
  };
}

function sum<T>(items: T[], pick: (item: T) => number): number {
  return items.reduce((s, i) => s + pick(i), 0);
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}
