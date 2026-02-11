import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="site-header no-print">
      <div className="wrap site-header__inner">
        <Link href="/" className="brand" aria-label="Commit Gardens home">
          <svg width="30" height="30" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M3 30 C8 6 30 -2 38 6 C36 24 20 36 3 30Z" fill="#2f6b45" />
            <path d="M5 30 Q20 18 34 8" stroke="#e6eddc" strokeWidth="2" fill="none" />
          </svg>
          <span>Commit Gardens</span>
        </Link>
        <nav aria-label="Main">
          <Link href="/explore">Gallery</Link>
          <Link href="/garden/demo">Demo</Link>
          <Link href="/year/demo" className="hide-sm">
            Year in code
          </Link>
          <Link href="/#grow" className="nav-cta">
            Grow yours
          </Link>
        </nav>
      </div>
    </header>
  );
}
