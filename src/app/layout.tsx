import type { Metadata } from 'next';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/newsreader';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: { default: 'Commit Gardens', template: '%s | Commit Gardens' },
  description:
    'Turn GitHub activity into an illustrated garden. Print a poster for every month, or share a one-page year in code.',
  openGraph: { type: 'website', siteName: 'Commit Gardens' },
};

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
          <div className="wrap">
            <p>Built with Next.js, Supabase and Cloudinary. Only public GitHub activity is ever read.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
