import { layoutGarden } from '@/lib/garden';
import { posterSvg, sceneSvg } from '@/lib/svg';
import type { MonthData } from '@/lib/types';

interface PosterProps {
  month: MonthData;
  username: string;
  uid: string;
  animate?: boolean;
  className?: string;
}

/** The full monthly poster. The SVG comes from our own renderer, with all text escaped. */
export function Poster({ month, username, uid, animate = false, className = '' }: PosterProps) {
  const layout = layoutGarden(month, username);
  const html = posterSvg({ layout, month, username, uid, animate });
  return <div className={`poster ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Just the scene, for grids of twelve. */
export function MiniGarden({ month, username, uid, label }: Omit<PosterProps, 'animate' | 'className'> & { label: string }) {
  const layout = layoutGarden(month, username);
  const html = sceneSvg({ layout, uid, animate: false, label });
  return <div className="mini" dangerouslySetInnerHTML={{ __html: html }} />;
}
