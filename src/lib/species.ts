import { hashString } from './rng';

export type TreeKind = 'oak' | 'pine' | 'willow' | 'cherry' | 'palm' | 'birch';
export type FlowerKind = 'daisy' | 'tulip' | 'bell' | 'fern' | 'cactus' | 'lavender' | 'lotus' | 'bamboo';

export interface Species {
  language: string;
  /** Friendly plant name shown in legends. */
  plant: string;
  flower: FlowerKind;
  tree: TreeKind;
  color: string;
}

type Entry = Omit<Species, 'language'>;

/**
 * Every language gets a plant of its own. Add a line here to teach the garden a new one.
 */
const TABLE: Record<string, Entry> = {
  JavaScript: { plant: 'Sunflower', flower: 'daisy', tree: 'oak', color: '#f2c230' },
  TypeScript: { plant: 'Bluebell', flower: 'bell', tree: 'birch', color: '#3b82d6' },
  Python: { plant: 'Fern', flower: 'fern', tree: 'willow', color: '#3d7ab8' },
  Java: { plant: 'Bamboo', flower: 'bamboo', tree: 'palm', color: '#d98a2b' },
  'C#': { plant: 'Lotus', flower: 'lotus', tree: 'oak', color: '#35a04a' },
  'C++': { plant: 'Cactus', flower: 'cactus', tree: 'pine', color: '#f0558a' },
  C: { plant: 'Prickly pear', flower: 'cactus', tree: 'pine', color: '#8f98a8' },
  Go: { plant: 'Sea holly', flower: 'lavender', tree: 'pine', color: '#1cb5d6' },
  Rust: { plant: 'Poppy', flower: 'tulip', tree: 'oak', color: '#e0804f' },
  HTML: { plant: 'Marigold', flower: 'daisy', tree: 'cherry', color: '#ee5a35' },
  CSS: { plant: 'Cherry blossom', flower: 'tulip', tree: 'cherry', color: '#8a5cd0' },
  SCSS: { plant: 'Peony', flower: 'tulip', tree: 'cherry', color: '#d4609a' },
  Ruby: { plant: 'Rose', flower: 'tulip', tree: 'cherry', color: '#d6334a' },
  PHP: { plant: 'Lavender', flower: 'lavender', tree: 'willow', color: '#6f7fc4' },
  Swift: { plant: 'Firebird lily', flower: 'lotus', tree: 'palm', color: '#f56a3c' },
  Kotlin: { plant: 'Violet bell', flower: 'bell', tree: 'birch', color: '#a97bff' },
  Dart: { plant: 'Water lily', flower: 'lotus', tree: 'palm', color: '#17b9b0' },
  Shell: { plant: 'Moss fern', flower: 'fern', tree: 'pine', color: '#7bd24a' },
  Vue: { plant: 'Clover', flower: 'daisy', tree: 'birch', color: '#3fbf87' },
  'Jupyter Notebook': { plant: 'Orchid', flower: 'lotus', tree: 'willow', color: '#f0752a' },
  Dockerfile: { plant: 'Cornflower', flower: 'bell', tree: 'pine', color: '#3a9de0' },
};

const FALLBACK_COLORS = ['#e86a92', '#7c6cf0', '#2bb3a3', '#f09a3e', '#5aa5e8', '#b4c63a'];
const FLOWERS: FlowerKind[] = ['daisy', 'tulip', 'bell', 'fern', 'lavender', 'lotus'];
const TREES: TreeKind[] = ['oak', 'pine', 'willow', 'cherry', 'birch', 'palm'];

export const DEFAULT_COLOR = '#e8a23d';

export function speciesFor(language: string | null, githubColor?: string | null): Species {
  if (!language) {
    return { language: 'Other', plant: 'Wildflower', flower: 'daisy', tree: 'oak', color: DEFAULT_COLOR };
  }
  const known = Object.hasOwn(TABLE, language) ? TABLE[language] : undefined;
  if (known) return { language, ...known };

  const h = hashString(language);
  return {
    language,
    plant: 'Wildflower',
    flower: FLOWERS[h % FLOWERS.length],
    tree: TREES[(h >>> 3) % TREES.length],
    color: githubColor && /^#[0-9a-f]{6}$/i.test(githubColor) ? githubColor : FALLBACK_COLORS[h % FALLBACK_COLORS.length],
  };
}
