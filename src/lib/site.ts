/** The account shown on the home page, in link previews and in the nav. */
export const FEATURED_USER = 'alamdilshad87';

/**
 * The public address of the site, used for share links, link-preview images and README embeds.
 * Order: NEXT_PUBLIC_SITE_URL, then the address Vercel gives the deployment, then localhost.
 * Server only (Vercel's variables are not exposed to the browser).
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  const raw = explicit || (vercel ? `https://${vercel}` : 'http://localhost:3000');
  return raw.replace(/\/+$/, '');
}
