import Link from 'next/link';
import { MiniGarden, Poster } from '@/components/Poster';
import { UsernameForm } from '@/components/UsernameForm';
import { buildDemoYear, showcaseMonth } from '@/lib/demo';
import { PERSONAS } from '@/lib/persona';
import { formatNumber, monthName } from '@/lib/stats';
import { iconSvg } from '@/lib/svg';

export const revalidate = 3600;

const GUIDE = [
  {
    icon: 'tree' as const,
    title: 'Trees are repositories',
    body: 'More commits, taller tree. TypeScript grows a birch, Python a willow, Rust a pine.',
  },
  {
    icon: 'flower' as const,
    title: 'Flowers are active days',
    body: 'Every day you committed opens a flower, as tall as the day was busy.',
  },
  {
    icon: 'bee' as const,
    title: 'Bees are bug fixes',
    body: 'Every commit that mentions a fix buzzes in. Debugging months get loud.',
  },
  {
    icon: 'butterfly' as const,
    title: 'Butterflies are pull requests',
    body: 'Each PR flutters in, wearing the colour of a language you wrote.',
  },
];

const TRY = ['demo', 'torvalds', 'gaearon', 'sindresorhus'];

export default function Home() {
  const now = new Date();
  const { year, month } = showcaseMonth(now);
  const demo = buildDemoYear(year, now);
  const hero = demo.months[month - 1];
  const strip = demo.months.filter((m) => m.days.length > 0);

  return (
    <main className="home">
      <section className="hero-band" id="grow">
        <div className="hero-band__glow" aria-hidden="true" />
        <div className="petals" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} style={{ ['--i' as string]: i }} />
          ))}
        </div>
        <div className="wrap hero">
          <div className="hero__copy">
            <p className="eyebrow">
              <span className="eyebrow__dot" /> Free · No sign-in · Ready in 10 seconds
            </p>
            <h1 className="display hero__title">
              Your commits,
              <br />
              <span className="hero__accent">in bloom.</span>
            </h1>
            <p className="lede">
              Type a GitHub username and watch a year of code grow into an illustrated garden. Post it, print it, or plant
              it in your README.
            </p>
            <UsernameForm />
            <p className="try">
              <span className="muted">Try</span>
              {TRY.map((u) => (
                <Link key={u} href={`/garden/${u}`} className="try__chip">
                  @{u}
                </Link>
              ))}
            </p>
          </div>
          <div className="hero__poster">
            <div className="hero__halo" aria-hidden="true" />
            <span className="hero__sheet hero__sheet--1" aria-hidden="true" />
            <span className="hero__sheet hero__sheet--2" aria-hidden="true" />
            <Poster month={hero} username="demo" uid="hero" animate />
            <span className="float-badge float-badge--a" aria-hidden="true">
              <span className="float-badge__icon">🐝</span>
              <span>
                <b>{formatNumber(hero.fixes)}</b>bug fixes
              </span>
            </span>
            <span className="float-badge float-badge--b" aria-hidden="true">
              <span className="float-badge__icon">🦋</span>
              <span>
                <b>{formatNumber(hero.pullRequests)}</b>pull requests
              </span>
            </span>
            <span className="float-badge float-badge--c" aria-hidden="true">
              <span className="float-badge__icon">🌳</span>
              <span>
                <b>{hero.repos.length}</b>repos
              </span>
            </span>
          </div>
        </div>
      </section>

      <section className="marquee" aria-label="A year of sample gardens">
        <div className="marquee__track">
          {[...strip, ...strip].map((m, i) => (
            <Link
              key={`${m.month}-${i}`}
              href={`/garden/demo?year=${year}&month=${m.month}`}
              className="marquee__item"
              tabIndex={i >= strip.length ? -1 : undefined}
              aria-hidden={i >= strip.length ? true : undefined}
            >
              <MiniGarden month={m} username="demo" uid={`mq${i}`} label={`${monthName(m.month)} demo garden`} />
              <span>{monthName(m.month)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap guide" aria-labelledby="guide-title">
        <p className="kicker">The field guide</p>
        <h2 id="guide-title" className="display section-title">
          How a garden grows
        </h2>
        <ul className="guide__list">
          {GUIDE.map((g) => (
            <li key={g.title} className="card">
              <div className="guide__icon" dangerouslySetInnerHTML={{ __html: iconSvg(g.icon) }} />
              <h3>{g.title}</h3>
              <p>{g.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap personas" aria-labelledby="personas-title">
        <p className="kicker">Find out in one click</p>
        <h2 id="personas-title" className="display section-title">
          Which gardener are you?
        </h2>
        <ul className="persona-grid">
          {PERSONAS.map((p) => (
            <li key={p.title} className="persona">
              <span className="persona__emoji" aria-hidden="true">
                {p.emoji}
              </span>
              <strong>{p.title}</strong>
              <span>{p.blurb}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap showcase" aria-labelledby="share-title">
        <p className="kicker">Made to be shown off</p>
        <h2 id="share-title" className="display section-title">
          One garden, everywhere you are
        </h2>
        <div className="showcase__grid">
          <article className="card showcase__card showcase__card--wide">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/api/og/demo" alt="Link preview card for a demo garden" width={1200} height={630} loading="lazy" />
            <h3>Links that unfurl beautifully</h3>
            <p>Every garden link turns into a picture card on X, LinkedIn, Slack, Discord and iMessage.</p>
          </article>
          <article className="card showcase__card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/api/card/demo?style=scene" alt="README garden for the demo account" width={1000} height={880} loading="lazy" />
            <h3>A README that regrows</h3>
            <p>One line of markdown puts your garden on your GitHub profile. It updates every month.</p>
          </article>
          <article className="card showcase__card">
            <div className="showcase__year">
              <span className="display">{year}</span>
              <span>in code</span>
            </div>
            <h3>A year on one page</h3>
            <p>
              Totals, streaks, languages and twelve tiny gardens. <Link href="/year/demo">See an example</Link>.
            </p>
          </article>
        </div>
      </section>

      <section className="wrap cta-band" aria-labelledby="cta-title">
        <div className="cta-band__inner">
          <h2 id="cta-title" className="display">
            What did you grow this year?
          </h2>
          <p>It takes ten seconds and costs nothing. Your friends will ask how you made it.</p>
          <UsernameForm id="username-cta" />
        </div>
      </section>
    </main>
  );
}
