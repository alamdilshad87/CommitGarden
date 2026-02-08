import type { DayActivity, MonthData, RepoActivity, YearData } from './types';
import { dayStats, daysInMonth, emptyMonth } from './stats';

const API = 'https://api.github.com';

export type GitHubErrorKind = 'not-found' | 'rate-limit' | 'no-token' | 'bad-token' | 'upstream';

export class GitHubError extends Error {
  constructor(
    public kind: GitHubErrorKind,
    message: string,
  ) {
    super(message);
    this.name = 'GitHubError';
  }
}

export const USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

/* ── tiny in-memory cache (per server instance) ─────────────────────── */

const memo = new Map<string, { at: number; value: unknown }>();
const TTL_MS = 30 * 60 * 1000;

async function remember<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as T;
  const value = await fn();
  memo.set(key, { at: Date.now(), value });
  if (memo.size > 200) memo.delete(memo.keys().next().value as string);
  return value;
}

/* ── GraphQL response shapes (only what we read) ────────────────────── */

interface CollectionResponse {
  totalCommitContributions: number;
  totalPullRequestContributions: number;
  totalIssueContributions: number;
  totalPullRequestReviewContributions: number;
  contributionCalendar: { weeks: { contributionDays: { date: string; contributionCount: number }[] }[] };
  commitContributionsByRepository: {
    repository: { nameWithOwner: string; isPrivate: boolean; primaryLanguage: { name: string; color: string | null } | null };
    contributions: { totalCount: number };
  }[];
}

interface UserResponse {
  name: string | null;
  login: string;
  avatarUrl: string;
  bio: string | null;
  followers: { totalCount: number };
  repositories: { totalCount: number };
  [alias: string]: unknown;
}

function authHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'commit-gardens',
  };
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** The months of `year` that have started, with the window to ask GitHub about. */
function monthWindows(year: number, now: Date) {
  const windows: { month: number; from: string; to: string; fromDate: string; toDate: string }[] = [];
  for (let month = 1; month <= 12; month++) {
    const start = new Date(Date.UTC(year, month - 1, 1));
    if (start > now) break;
    const end = new Date(Date.UTC(year, month, 0, 23, 59, 59));
    const to = end > now ? now : end;
    windows.push({
      month,
      from: start.toISOString(),
      to: to.toISOString(),
      fromDate: `${year}-${pad(month)}-01`,
      toDate: `${year}-${pad(month)}-${pad(to.getUTCDate())}`,
    });
  }
  return windows;
}

function buildQuery(windows: ReturnType<typeof monthWindows>): string {
  const fragments = windows
    .map(
      (w) => `m${w.month}: contributionsCollection(from: "${w.from}", to: "${w.to}") {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        contributionCalendar { weeks { contributionDays { date contributionCount } } }
        commitContributionsByRepository(maxRepositories: 12) {
          repository { nameWithOwner isPrivate primaryLanguage { name color } }
          contributions { totalCount }
        }
      }`,
    )
    .join('\n');

  return `query($login: String!) {
    user(login: $login) {
      name login avatarUrl bio
      followers { totalCount }
      repositories(privacy: PUBLIC) { totalCount }
      ${fragments}
    }
  }`;
}

/** Counts commits whose message mentions "fix". Public commits only. */
async function countFixCommits(token: string, username: string, fromDate: string, toDate: string): Promise<number | null> {
  const q = encodeURIComponent(`fix author:${username} author-date:${fromDate}..${toDate}`);
  try {
    const res = await fetch(`${API}/search/commits?q=${q}&per_page=1`, { headers: authHeaders(token), cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as { total_count?: number };
    return typeof json.total_count === 'number' ? json.total_count : null;
  } catch {
    return null;
  }
}

export function fetchGithubYear(username: string, year: number): Promise<YearData> {
  return remember(`gh:${username.toLowerCase()}:${year}`, () => loadYear(username, year));
}

async function loadYear(username: string, year: number): Promise<YearData> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new GitHubError('no-token', 'GITHUB_TOKEN is not set, so real GitHub accounts cannot be loaded.');
  }

  const now = new Date();
  const windows = monthWindows(year, now);
  if (windows.length === 0) {
    throw new GitHubError('upstream', `${year} has not started yet.`);
  }

  const res = await fetch(`${API}/graphql`, {
    method: 'POST',
    headers: { ...authHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: buildQuery(windows), variables: { login: username } }),
    cache: 'no-store',
  });

  if (res.status === 401) throw new GitHubError('bad-token', 'GitHub rejected the token in GITHUB_TOKEN.');
  if (res.status === 403 || res.status === 429) throw new GitHubError('rate-limit', 'GitHub is rate limiting this server. Try again shortly.');
  if (!res.ok) throw new GitHubError('upstream', `GitHub answered with status ${res.status}.`);

  const json = (await res.json()) as {
    data?: { user: UserResponse | null };
    errors?: { type?: string; message: string }[];
  };

  const notFound = json.errors?.some((e) => e.type === 'NOT_FOUND');
  if (notFound || (json.data && json.data.user === null)) {
    throw new GitHubError('not-found', `No GitHub user called ${username}.`);
  }
  if (json.errors?.length || !json.data?.user) {
    const text = json.errors?.[0]?.message ?? 'Unknown GraphQL error';
    if (/rate limit/i.test(text)) throw new GitHubError('rate-limit', text);
    throw new GitHubError('upstream', text);
  }

  const user = json.data.user;
  const months: MonthData[] = Array.from({ length: 12 }, (_, i) => emptyMonth(year, i + 1));

  for (const w of windows) {
    const col = user[`m${w.month}`] as CollectionResponse | undefined;
    if (!col) continue;
    months[w.month - 1] = toMonth(year, w.month, col, now);
  }

  await fillBugFixes(token, username, months, windows);

  return {
    username: user.login,
    name: user.name,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    year,
    months,
    source: 'github',
    publicRepos: user.repositories.totalCount,
    followers: user.followers.totalCount,
  };
}

function toMonth(year: number, month: number, col: CollectionResponse, now: Date): MonthData {
  const total = daysInMonth(year, month);
  const prefix = `${year}-${pad(month)}-`;
  const counts = new Map<string, number>();
  for (const week of col.contributionCalendar.weeks) {
    for (const d of week.contributionDays) {
      if (d.date.startsWith(prefix)) counts.set(d.date, d.contributionCount);
    }
  }

  const isCurrent = now.getUTCFullYear() === year && now.getUTCMonth() + 1 === month;
  const elapsed = isCurrent ? now.getUTCDate() : total;
  const days: DayActivity[] = [];
  for (let d = 1; d <= elapsed; d++) {
    const date = `${prefix}${pad(d)}`;
    days.push({ date, count: counts.get(date) ?? 0 });
  }

  const repos: RepoActivity[] = col.commitContributionsByRepository
    .map((r) => ({
      name: r.repository.isPrivate ? 'private repo' : r.repository.nameWithOwner.split('/').pop() ?? r.repository.nameWithOwner,
      language: r.repository.primaryLanguage?.name ?? null,
      color: r.repository.primaryLanguage?.color ?? null,
      commits: r.contributions.totalCount,
      isPrivate: r.repository.isPrivate,
    }))
    .sort((a, b) => b.commits - a.commits);

  const commits = col.totalCommitContributions;
  return {
    year,
    month,
    daysInMonth: total,
    days,
    repos,
    commits,
    pullRequests: col.totalPullRequestContributions,
    issues: col.totalIssueContributions,
    reviews: col.totalPullRequestReviewContributions,
    fixes: Math.round(commits * 0.18),
    fixesSource: 'estimated',
    ...dayStats(days),
  };
}

/** Search is limited to roughly 30 calls a minute, so ask in small batches. */
async function fillBugFixes(
  token: string,
  username: string,
  months: MonthData[],
  windows: ReturnType<typeof monthWindows>,
): Promise<void> {
  const active = windows.filter((w) => months[w.month - 1].commits > 0);
  for (let i = 0; i < active.length; i += 3) {
    const batch = active.slice(i, i + 3);
    const results = await Promise.all(batch.map((w) => countFixCommits(token, username, w.fromDate, w.toDate)));
    results.forEach((count, idx) => {
      if (count === null) return;
      const m = months[batch[idx].month - 1];
      m.fixes = Math.min(count, m.commits);
      m.fixesSource = 'search';
    });
  }
}
