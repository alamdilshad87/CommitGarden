import type { MonthData, RepoActivity } from './types';
import { hashString, mulberry32, shuffle, weightedPick } from './rng';
import { speciesFor, type FlowerKind, type TreeKind } from './species';

export const SCENE_W = 1000;
export const SCENE_H = 880;
export const HORIZON = 430;

export interface SkyPalette {
  name: string;
  top: string;
  bottom: string;
  hillFar: string;
  hillMid: string;
  hillNear: string;
  groundTop: string;
  groundBottom: string;
  sun: string;
  night: boolean;
}

/** One sky per month, so a year of posters reads as a year. */
export const PALETTES: SkyPalette[] = [
  { name: 'Frost', top: '#a9c7dd', bottom: '#e9f1f2', hillFar: '#b9cfd6', hillMid: '#9db9bd', hillNear: '#7fa3a0', groundTop: '#7ea58f', groundBottom: '#4f7d69', sun: '#fff2c2', night: false },
  { name: 'Thaw', top: '#b7d3e3', bottom: '#f2f0e3', hillFar: '#c2d6cf', hillMid: '#a4c2b0', hillNear: '#88b095', groundTop: '#86b38f', groundBottom: '#55855f', sun: '#ffe9a8', night: false },
  { name: 'Sprout', top: '#9fd4ea', bottom: '#eaf6dc', hillFar: '#bfe0c4', hillMid: '#9fd0a8', hillNear: '#7bbf8c', groundTop: '#8bcb7a', groundBottom: '#4f9a52', sun: '#fff0a0', night: false },
  { name: 'Blossom', top: '#f6c9d8', bottom: '#fff0e6', hillFar: '#e4cfe0', hillMid: '#c7d6c0', hillNear: '#9ccb9a', groundTop: '#98d18a', groundBottom: '#54a05e', sun: '#fff3b0', night: false },
  { name: 'Meadow', top: '#7fcdf0', bottom: '#e4f6f2', hillFar: '#a8dcc4', hillMid: '#7fc99b', hillNear: '#5db77b', groundTop: '#6fc46f', groundBottom: '#3a8f4e', sun: '#ffe566', night: false },
  { name: 'High sun', top: '#4fb6ea', bottom: '#d9f1fa', hillFar: '#9ad8c0', hillMid: '#6cc08e', hillNear: '#48a870', groundTop: '#5cbc62', groundBottom: '#2f8546', sun: '#ffd93b', night: false },
  { name: 'Heat', top: '#f2b24e', bottom: '#ffe8b8', hillFar: '#e7c77d', hillMid: '#c9bb64', hillNear: '#9fae55', groundTop: '#a9bd5a', groundBottom: '#6f9440', sun: '#fff4cc', night: false },
  { name: 'Monsoon', top: '#6f94a8', bottom: '#c9dbdf', hillFar: '#8fb1b1', hillMid: '#6d9d97', hillNear: '#4f8a7f', groundTop: '#5c9a7d', groundBottom: '#346f5c', sun: '#eef3e6', night: false },
  { name: 'Harvest', top: '#f0a964', bottom: '#fbe3b8', hillFar: '#e0b98a', hillMid: '#c4a56b', hillNear: '#a38f55', groundTop: '#b19a4f', groundBottom: '#7a7a3b', sun: '#fff1c9', night: false },
  { name: 'Ember', top: '#e0704f', bottom: '#f8c895', hillFar: '#cf9078', hillMid: '#b27562', hillNear: '#8a6a52', groundTop: '#a08a4e', groundBottom: '#665c34', sun: '#ffe3a3', night: false },
  { name: 'Mist', top: '#8f9fb0', bottom: '#dde2df', hillFar: '#aab8b8', hillMid: '#8ba2a0', hillNear: '#6e8e8a', groundTop: '#6f9484', groundBottom: '#456c5f', sun: '#f4f1e4', night: false },
  { name: 'Midnight', top: '#121c3a', bottom: '#3b4a7c', hillFar: '#2b3a63', hillMid: '#223055', hillNear: '#1a2848', groundTop: '#24475a', groundBottom: '#112a35', sun: '#f4f1de', night: true },
];

export interface TreeItem {
  x: number;
  y: number;
  h: number;
  kind: TreeKind;
  color: string;
  repo: string;
  commits: number;
  language: string | null;
  plant: string;
  delay: number;
}

export interface FlowerItem {
  x: number;
  y: number;
  h: number;
  kind: FlowerKind;
  color: string;
  date: string;
  count: number;
  language: string | null;
  delay: number;
  sway: number;
}

export interface SproutItem {
  x: number;
  y: number;
  s: number;
  date: string;
}

export interface BeeItem {
  x: number;
  y: number;
  s: number;
  delay: number;
  tilt: number;
}

export interface ButterflyItem {
  x: number;
  y: number;
  s: number;
  color: string;
  delay: number;
  rotate: number;
}

export interface GrassItem {
  x: number;
  y: number;
  s: number;
}

export interface CloudItem {
  x: number;
  y: number;
  s: number;
}

export interface StarItem {
  x: number;
  y: number;
  r: number;
  o: number;
}

export interface GardenLayout {
  palette: SkyPalette;
  trees: TreeItem[];
  flowers: FlowerItem[];
  sprouts: SproutItem[];
  /** Ambient grass that fills the ground. Carries no data. */
  grass: GrassItem[];
  bees: BeeItem[];
  extraBees: number;
  butterflies: ButterflyItem[];
  clouds: CloudItem[];
  stars: StarItem[];
  sun: { x: number; y: number; r: number };
  hills: { far: string; mid: string; near: string };
  fallow: boolean;
}

const persp = (y: number) => Math.max(0.5, Math.min(1.35, 0.55 + ((y - 500) / 300) * 0.8));

function hillPath(rand: () => number, base: number, amp: number): string {
  const phase = rand() * Math.PI * 2;
  const freq = 0.004 + rand() * 0.004;
  const pts: string[] = [];
  for (let x = 0; x <= SCENE_W; x += 20) {
    const y = base - amp * (0.6 * Math.sin(x * freq + phase) + 0.4 * Math.sin(x * freq * 2.3 + phase * 1.7));
    pts.push(`${x} ${Math.round(y * 10) / 10}`);
  }
  return `M${pts.join(' L')} L${SCENE_W} ${SCENE_H} L0 ${SCENE_H}Z`;
}

/**
 * Turns a month of activity into a garden. Pure and seeded: the same username and
 * month always grow the same garden, so posters never change between visits.
 *
 *   repositories  → trees       (height follows commits, species follows language)
 *   active days   → flowers     (height follows that day's contributions)
 *   quiet days    → grass tufts
 *   bug fixes     → bees
 *   pull requests → butterflies
 */
export function layoutGarden(m: MonthData, username: string): GardenLayout {
  const rand = mulberry32(hashString(`${username.toLowerCase()}|${m.year}-${m.month}`));
  const palette = PALETTES[m.month - 1];
  const fallow = m.commits === 0 && m.days.every((d) => d.count === 0);

  /* trees: one per repository, biggest repos tallest */
  let repos: RepoActivity[] = [...m.repos].sort((a, b) => b.commits - a.commits).slice(0, 6);
  if (repos.length === 0 && m.commits > 0) {
    repos = [{ name: 'private work', language: null, color: null, commits: m.commits, isPrivate: true }];
  }
  const maxCommits = Math.max(1, ...repos.map((r) => r.commits));
  const ordered = shuffle(rand, repos);
  const trees: TreeItem[] = ordered.map((r, i) => {
    const sp = speciesFor(r.language, r.color);
    const slot = (i + 0.5) / ordered.length;
    const x = 80 + slot * 840 + (rand() - 0.5) * 40;
    const y = 455 + rand() * 55;
    const h = 150 + 150 * Math.sqrt(r.commits / maxCommits);
    return {
      x,
      y,
      h,
      kind: sp.tree,
      color: sp.color,
      repo: r.name,
      commits: r.commits,
      language: r.language,
      plant: sp.plant,
      delay: 150 + i * 120,
    };
  });

  /* flowers: one per day, spread along the month, language picked by repo weight */
  const weights = repos.filter((r) => !r.isPrivate || repos.length === 1).map((r) => ({ item: r, weight: r.commits }));
  const flowers: FlowerItem[] = [];
  const sprouts: SproutItem[] = [];
  m.days.forEach((d, i) => {
    const t = (i + 0.5) / m.daysInMonth;
    const x = 55 + t * 890 + (rand() - 0.5) * 26;
    const y = 540 + rand() * 300;
    if (d.count === 0) {
      sprouts.push({ x, y, s: persp(y), date: d.date });
      return;
    }
    const repo = weights.length ? weightedPick(rand, weights) : null;
    const sp = speciesFor(repo?.language ?? null, repo?.color);
    const h = Math.min(230, (34 + Math.min(d.count, 18) * 8.5) * persp(y));
    flowers.push({
      x,
      y,
      h,
      kind: sp.flower,
      color: sp.color,
      date: d.date,
      count: d.count,
      language: repo?.language ?? null,
      delay: 650 + i * 34,
      sway: rand() * 5,
    });
  });
  flowers.sort((a, b) => a.y - b.y);
  sprouts.sort((a, b) => a.y - b.y);

  const grass: GrassItem[] = Array.from({ length: 56 }, () => {
    const y = 470 + rand() * 400;
    return { x: rand() * SCENE_W, y, s: persp(y) * 0.9 };
  }).sort((a, b) => a.y - b.y);

  /* bees: bug fixes, capped so the sky stays readable */
  const beeCount = Math.min(m.fixes, 18);
  const bees: BeeItem[] = Array.from({ length: beeCount }, (_, i) => ({
    x: 60 + rand() * 880,
    y: 190 + rand() * 290,
    s: 0.9 + rand() * 0.5,
    delay: 1700 + i * 60,
    tilt: (rand() - 0.5) * 24,
  }));

  /* butterflies: pull requests */
  const palette4 = trees.length ? trees.map((t) => t.color) : ['#e8a23d'];
  const butterflyCount = Math.min(m.pullRequests, 12);
  const butterflies: ButterflyItem[] = Array.from({ length: butterflyCount }, (_, i) => ({
    x: 70 + rand() * 860,
    y: 250 + rand() * 330,
    s: 0.85 + rand() * 0.6,
    color: palette4[i % palette4.length],
    delay: 1900 + i * 70,
    rotate: (rand() - 0.5) * 50,
  }));

  const clouds: CloudItem[] = palette.night
    ? []
    : Array.from({ length: 3 + Math.floor(rand() * 3) }, () => ({
        x: 60 + rand() * 880,
        y: 60 + rand() * 170,
        s: 0.6 + rand() * 0.8,
      }));

  const stars: StarItem[] = palette.night
    ? Array.from({ length: 70 }, () => ({
        x: rand() * SCENE_W,
        y: rand() * 330,
        r: 0.7 + rand() * 1.6,
        o: 0.4 + rand() * 0.6,
      }))
    : [];

  const sun = { x: 130 + rand() * 740, y: 105 + rand() * 60, r: palette.night ? 38 : 46 };

  return {
    palette,
    trees,
    flowers,
    sprouts,
    grass,
    bees,
    extraBees: Math.max(0, m.fixes - beeCount),
    butterflies,
    clouds,
    stars,
    sun,
    hills: {
      far: hillPath(rand, 365, 34),
      mid: hillPath(rand, 398, 30),
      near: hillPath(rand, 425, 24),
    },
    fallow,
  };
}
