import Link from 'next/link';
import { Poster } from '@/components/Poster';
import { UsernameForm } from '@/components/UsernameForm';
import { buildDemoYear, showcaseMonth } from '@/lib/demo';
import { iconSvg } from '@/lib/svg';

export const revalidate = 3600;

const GUIDE = [
  {
    icon: 'tree' as const,
    title: 'Trees are repositories',
    body: 'More commits, taller tree. The species follows the main language, so a TypeScript project grows a birch and a Python one a willow.',
  },
  {
    icon: 'flower' as const,
    title: 'Flowers are active days',
    body: 'Each day you committed opens a flower, as tall as the day was busy. Quiet days stay as grass.',
  },
  {
    icon: 'bee' as const,
    title: 'Bees are bug fixes',
    body: 'Every commit whose message mentions a fix arrives as a bee. Busy debugging months get noisy skies.',
  },
  {
    icon: 'butterfly' as const,
    title: 'Butterflies are pull requests',
    body: 'Each pull request you opened flutters in, wearing the colour of a language you wrote that month.',
  },
];

export default function Home() {
  const now = new Date();
  const { year, month } = showcaseMonth(now);
  const demo = buildDemoYear(year, now);

  return (
    <main>
      <section className="wrap hero">
        <div className="hero__copy">
          <h1 className="display hero__title">Your commits, in bloom.</h1>
          <p className="lede">
            Enter a GitHub username. Every repository, active day, bug fix and pull request becomes part of an illustrated
            garden you can print, post, or hand to a recruiter.
          </p>
          <UsernameForm />
          <p className="muted small">
            No sign-in, and only public activity is read. Want to look around first?{' '}
            <Link href="/garden/demo">Open the demo garden</Link>.
          </p>
        </div>
        <div className="hero__poster">
          <Poster month={demo.months[month - 1]} username="demo" uid="hero" animate className="poster--lifted poster--tilt" />
        </div>
      </section>

      <section className="wrap guide" aria-labelledby="guide-title">
        <h2 id="guide-title" className="display section-title">
          How a garden grows
        </h2>
        <ul className="guide__list">
          {GUIDE.map((g) => (
            <li key={g.title}>
              <div className="guide__icon" dangerouslySetInnerHTML={{ __html: iconSvg(g.icon) }} />
              <h3>{g.title}</h3>
              <p>{g.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap recruiter" aria-labelledby="recruiter-title">
        <div>
          <h2 id="recruiter-title" className="display section-title">
            A year in code, on one page
          </h2>
          <p className="lede">
            Every garden comes with a summary a hiring manager can read in a minute: totals, streaks, languages, top
            repositories and twelve small gardens, one per month. Copy the link or print it to PDF.
          </p>
          <Link href="/year/demo" className="button">
            See an example
          </Link>
        </div>
      </section>
    </main>
  );
}
