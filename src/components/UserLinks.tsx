'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LAST_USER_EVENT, readLastUser } from '@/lib/lastUser';
import { FEATURED_USER } from '@/lib/site';

/** The username in /garden/<name> or /year/<name>, if the visitor is on one of those pages. */
function userFromPath(pathname: string | null): string | null {
  const match = pathname?.match(/^\/(?:garden|year)\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * The nav's garden and year links. They point at, in order: the garden being viewed,
 * the last username typed into the search box, or the featured account.
 */
export function UserLinks({ yearClassName }: { yearClassName?: string }) {
  const pathname = usePathname();
  const [typed, setTyped] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setTyped(readLastUser());
    sync();
    window.addEventListener(LAST_USER_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LAST_USER_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const user = userFromPath(pathname) ?? typed ?? FEATURED_USER;
  const isFeatured = user.toLowerCase() === FEATURED_USER.toLowerCase();
  const path = encodeURIComponent(user);

  return (
    <>
      <Link href={`/garden/${path}`} title={`@${user}'s garden`}>
        {isFeatured ? 'Featured' : 'Garden'}
      </Link>
      <Link href={`/year/${path}`} className={yearClassName} title={`@${user}'s year in code`}>
        Year in code
      </Link>
    </>
  );
}
