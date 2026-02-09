export interface RepoActivity {
  name: string;
  language: string | null;
  /** Language colour as reported by GitHub (used only for unknown languages). */
  color: string | null;
  commits: number;
  isPrivate: boolean;
}

export interface DayActivity {
  /** ISO date, e.g. 2026-10-14 */
  date: string;
  count: number;
}

export interface MonthData {
  year: number;
  /** 1-12 */
  month: number;
  daysInMonth: number;
  /** One entry per elapsed day of the month (future days are left out). */
  days: DayActivity[];
  repos: RepoActivity[];
  commits: number;
  pullRequests: number;
  issues: number;
  reviews: number;
  /** Commits whose message mentions a fix. Drawn as bees. */
  fixes: number;
  fixesSource: 'search' | 'estimated' | 'demo';
  activeDays: number;
  longestStreak: number;
}

export interface YearData {
  username: string;
  name: string | null;
  avatarUrl: string | null;
  bio: string | null;
  year: number;
  months: MonthData[];
  source: 'github' | 'demo';
  publicRepos: number;
  followers: number;
}
