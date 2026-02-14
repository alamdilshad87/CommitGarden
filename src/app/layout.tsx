import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/newsreader';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { FEATURED_USER, siteUrl } from '@/lib/site';

const description =
  'Turn your GitHub activity into an illustrated garden. Trees for repos, flowers for active days, bees for bug fixes. Free, no sign-in, ready to share.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'Commit Gardens: your GitHub, in bloom', template: '%s | Commit Gardens' },
  description,
  keywords: ['GitHub', 'contributions', 'commit graph', 'year in code', 'GitHub wrapped', 'developer portfolio', 'README card'],
  openGraph: {
    type: 'website',
    siteName: 'Commit Gardens',
    title: 'Commit Gardens: your GitHub, in bloom',
    description,
    images: [{ url: `/api/og/${FEATURED_USER}`, width: 1200, height: 630, alt: 'A garden grown from GitHub commits' }],
  },
  twitter: { card: 'summary_large_image', title: 'Commit Gardens: your GitHub, in bloom', description, images: [`/api/og/${FEATURED_USER}`] },
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath d='M3 30 C8 6 30 -2 38 6 C36 24 20 36 3 30Z' fill='%232f6b45'/%3E%3Cpath d='M5 30 Q20 18 34 8' stroke='%23e6eddc' stroke-width='2' fill='none'/%3E%3C/svg%3E",
  },
};

export const viewport: Viewport = { themeColor: '#12231a' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader />
        <div id="main">{children}</div>
        <footer className="site-footer no-print">
          <div className="wrap site-footer__inner">
            <div>
              <p className="site-footer__brand">Commit Gardens</p>
              <p>Every commit plants something. Only public GitHub activity is ever read.</p>
            </div>
            <nav aria-label="Footer">
              <Link href="/">Grow a garden</Link>
              <Link href="/explore">Gallery</Link>
              <Link href={`/garden/${FEATURED_USER}`}>Featured</Link>
              <Link href={`/year/${FEATURED_USER}`}>Year in code</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
