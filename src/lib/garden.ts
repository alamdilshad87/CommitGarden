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
  /** Light that pools along the horizon under the sun. */
  glow: string;
  night: boolean;
}

/** One sky per month, so a year of posters reads as a year. Late autumn turns to dusk, December to night. */
export const PALETTES: SkyPalette[] = [
  { name: 'Frost', top: '#4f86c4', bottom: '#f6e4d6', glow: '#ffcfa6', hillFar: '#a9bfd8', hillMid: '#7e9fb8', hillNear: '#5d8496', groundTop: '#6f9e8c', groundBottom: '#2f5b52', sun: '#fff1d6', night: false },
  { name: 'Thaw', top: '#5e9fd6', bottom: '#fde6cb', glow: '#ffc58a', hillFar: '#b5cbc4', hillMid: '#86ad9c', hillNear: '#5f9178', groundTop: '#7fb37e', groundBottom: '#386b48', sun: '#ffe6b0', night: false },
  { name: 'Sprout', top: '#2f9fdc', bottom: '#e6f8cf', glow: '#fff0a0', hillFar: '#a7dbb7', hillMid: '#6fc08c', hillNear: '#43a06a', groundTop: '#7fcf6a', groundBottom: '#2f7f45', sun: '#fff4a8', night: false },
  { name: 'Blossom', top: '#e383b2', bottom: '#ffe4cf', glow: '#ffc9a0', hillFar: '#e3b8d2', hillMid: '#b9c9a4', hillNear: '#78b37c', groundTop: '#8fd17a', groundBottom: '#3a8a4c', sun: '#fff2c0', night: false },
  { name: 'Meadow', top: '#2196dd', bottom: '#c6f0ea', glow: '#fff2a6', hillFar: '#8fd6c0', hillMid: '#55b98a', hillNear: '#2f9a63', groundTop: '#62c460', groundBottom: '#237a3e', sun: '#ffe866', night: false },
  { name: 'High sun', top: '#1584d8', bottom: '#bde9f7', glow: '#fffbcf', hillFar: '#7fd0bd', hillMid: '#3fb07e', hillNear: '#1f8f58', groundTop: '#4fbf55', groundBottom: '#1a7034', sun: '#fff27a', night: false },
  { name: 'Heat', top: '#ff7a33', bottom: '#ffdc98', glow: '#fff0bc', hillFar: '#f0b26e', hillMid: '#c9a24f', hillNear: '#8f9a3e', groundTop: '#a7bb4c', groundBottom: '#5d7a2a', sun: '#fff6d0', night: false },
  { name: 'Monsoon', top: '#33607d', bottom: '#a6c7cd', glow: '#e3f1ec', hillFar: '#7c9fa8', hillMid: '#4f8384', hillNear: '#2f6864', groundTop: '#4f9474', groundBottom: '#1f5446', sun: '#f2f6ee', night: false },
  { name: 'Harvest', top: '#e86f34', bottom: '#ffd394', glow: '#ffe4a8', hillFar: '#e0a46e', hillMid: '#b8874f', hillNear: '#80683a', groundTop: '#a99245', groundBottom: '#5e5a24', sun: '#fff0c4', night: false },
  { name: 'Ember', top: '#6e2a66', bottom: '#ff9655', glow: '#ffbe66', hillFar: '#b0607a', hillMid: '#7d3f62', hillNear: '#4f2a4a', groundTop: '#5f5a48', groundBottom: '#36302f', sun: '#ffd98a', night: false },
  { name: 'Dusk', top: '#25235a', bottom: '#ec8a78', glow: '#ffb08a', hillFar: '#8a5f86', hillMid: '#5a4170', hillNear: '#3a2e58', groundTop: '#3c5859', groundBottom: '#21323b', sun: '#ffd2a8', night: false },
  { name: 'Midnight', top: '#060a1d', bottom: '#1f2d5c', glow: '#6f7dff', hillFar: '#26345e', hillMid: '#1c2850', hillNear: '#141f42', groundTop: '#1f4152', groundBottom: '#0b1d27', sun: '#f4f1de', night: true },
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
