/**
 * Renders demo posters to scripts/out so you can look at the art without starting Next.js.
 *   npm run poster:demo            → the showcase month
 *   npm run poster:demo -- 2026 12 → a specific month
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { buildDemoYear, showcaseMonth } from '../src/lib/demo';
import { layoutGarden } from '../src/lib/garden';
import { posterSvg } from '../src/lib/svg';

async function main() {
  const now = new Date();
  const [yArg, mArg] = process.argv.slice(2);
  const pick = yArg && mArg ? { year: Number(yArg), month: Number(mArg) } : showcaseMonth(now);

  const data = buildDemoYear(pick.year, now);
  const month = data.months[pick.month - 1];
  const layout = layoutGarden(month, data.username);
  const svg = posterSvg({ layout, month, username: data.username, uid: 'demo', animate: false });

  const dir = join(process.cwd(), 'scripts', 'out');
  mkdirSync(dir, { recursive: true });
  const base = `demo-${pick.year}-${String(pick.month).padStart(2, '0')}`;
  writeFileSync(join(dir, `${base}.svg`), svg);
  await sharp(Buffer.from(svg)).png().toFile(join(dir, `${base}.png`));
  console.log(`wrote scripts/out/${base}.svg and .png  (${month.commits} commits, ${month.fixes} fixes, ${month.pullRequests} PRs)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
