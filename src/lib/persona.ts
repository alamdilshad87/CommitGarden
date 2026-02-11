import type { MonthData } from './types';
import { languageBreakdown } from './stats';

export interface Persona {
  emoji: string;
  title: string;
  blurb: string;
}

/**
 * A playful label for a stretch of activity. It is what people screenshot,
 * so every rule is based on numbers already shown on the page.
 */
export function personaFor(months: MonthData[]): Persona {
  const commits = months.reduce((s, m) => s + m.commits, 0);
  const prs = months.reduce((s, m) => s + m.pullRequests, 0);
  const fixes = months.reduce((s, m) => s + m.fixes, 0);
  const reviews = months.reduce((s, m) => s + m.reviews, 0);
  const active = months.reduce((s, m) => s + m.activeDays, 0);
  const elapsed = months.reduce((s, m) => s + m.days.length, 0) || 1;
  const streak = Math.max(0, ...months.map((m) => m.longestStreak));
  const langs = languageBreakdown(months).filter((l) => l.language !== 'Other').length;

  if (commits === 0) return { emoji: '🌱', title: 'Seed Saver', blurb: 'The soil is ready. Something is about to sprout.' };
  if (streak >= 21 || active / elapsed >= 0.8)
    return { emoji: '🔥', title: 'Evergreen', blurb: 'Shows up every single day. The garden never sleeps.' };
  if (fixes >= 8 && fixes / commits >= 0.25)
    return { emoji: '🐝', title: 'Bug Whisperer', blurb: 'The hive is buzzing. Things break, then they don’t.' };
  if (prs + reviews >= 12 && (prs + reviews) / commits >= 0.15)
    return { emoji: '🦋', title: 'Pollinator', blurb: 'Carries ideas from repo to repo. Collaboration in full flight.' };
  if (langs >= 4) return { emoji: '🌈', title: 'Polyglot Botanist', blurb: 'Plants a little of everything. A wildflower meadow of languages.' };
  if (active > 0 && commits / active >= 12)
    return { emoji: '⚡', title: 'Storm Grower', blurb: 'Few days, huge bursts. Everything shoots up overnight.' };
  if (active / elapsed >= 0.45) return { emoji: '🌳', title: 'Steady Oak', blurb: 'Consistent, rooted, quietly huge.' };
  return { emoji: '🌷', title: 'Weekend Bloomer', blurb: 'Comes and goes, and leaves something lovely each time.' };
}

/** Every persona, for the "which gardener are you" grid. */
export const PERSONAS: Persona[] = [
  { emoji: '🔥', title: 'Evergreen', blurb: 'Commits nearly every day. Three-week streaks are normal.' },
  { emoji: '🐝', title: 'Bug Whisperer', blurb: 'A quarter of the commits are fixes. The hive never rests.' },
  { emoji: '🦋', title: 'Pollinator', blurb: 'Lives in pull requests and reviews.' },
  { emoji: '🌈', title: 'Polyglot Botanist', blurb: 'Four or more languages in one season.' },
  { emoji: '⚡', title: 'Storm Grower', blurb: 'Few days, huge bursts of commits.' },
  { emoji: '🌳', title: 'Steady Oak', blurb: 'Active on almost half of all days.' },
  { emoji: '🌷', title: 'Weekend Bloomer', blurb: 'Drops by now and then, always leaves a flower.' },
  { emoji: '🌱', title: 'Seed Saver', blurb: 'Nothing planted yet. Every garden starts here.' },
];

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}
