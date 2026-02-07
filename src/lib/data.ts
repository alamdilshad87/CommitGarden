import { cache } from 'react';
import type { YearData } from './types';
import { buildDemoYear } from './demo';
import { fetchGithubYear, USERNAME_PATTERN } from './github';

export const isValidUsername = (value: string): boolean => USERNAME_PATTERN.test(value);

export const getYearData = cache(async (username: string, year: number): Promise<YearData> => {
  if (username.toLowerCase() === 'demo') return buildDemoYear(year);
  return fetchGithubYear(username, year);
});

export function currentYear(): number {
  return new Date().getUTCFullYear();
}

export function parseYear(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = Number(raw);
  const now = currentYear();
  return Number.isInteger(n) && n >= 2008 && n <= now ? n : now;
}

export function parseMonth(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

/** The latest month that has any activity, or the current one when the year is brand new. */
export function defaultMonth(data: YearData): number {
  const now = new Date();
  const limit = data.year === now.getUTCFullYear() ? now.getUTCMonth() + 1 : 12;
  for (let m = limit; m >= 1; m--) {
    if (data.months[m - 1].commits > 0) return m;
  }
  return limit;
}
