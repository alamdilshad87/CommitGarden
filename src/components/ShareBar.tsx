'use client';

import { useEffect, useState } from 'react';

interface Props {
  /** Absolute or root-relative link to share. Root-relative links are resolved in the browser. */
  url: string;
  /** The sentence that goes with the link. */
  text: string;
  /** Optional README embed (markdown) to offer as a one-click copy. */
  embed?: string;
  title?: string;
}

type Net = { id: string; label: string; href: (u: string, t: string) => string; icon: React.ReactNode };

const NETS: Net[] = [
  {
    id: 'x',
    label: 'X',
    href: (u, t) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(t)}&url=${encodeURIComponent(u)}`,
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M17.8 3h3.1l-6.8 7.7 8 10.3h-6.3l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.8 3h6.4l4.4 5.9L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" />
      </svg>
    ),
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`,
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3V9.5Zm7 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.3 0-2.9-1.8-2.9s-2.1 1.4-2.1 2.8V21h-4V9.5Z" />
      </svg>
    ),
  },
  {
    id: 'bluesky',
    label: 'Bluesky',
    href: (u, t) => `https://bsky.app/intent/compose?text=${encodeURIComponent(`${t} ${u}`)}`,
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M6.3 4.2C8.6 6 11 9.5 12 11.4c1-1.9 3.4-5.4 5.7-7.2 1.7-1.2 4.3-2.2 4.3.8 0 .6-.3 5-.5 5.7-.7 2.5-3.2 3.1-5.5 2.7 4 .7 5 3 2.8 5.2-4.2 4.3-6-1.1-6.5-2.5l-.3-.8-.3.8c-.5 1.4-2.3 6.8-6.5 2.5-2.2-2.2-1.2-4.5 2.8-5.2-2.3.4-4.8-.2-5.5-2.7C2.3 10 2 5.6 2 5c0-3 2.6-2 4.3-.8Z" />
      </svg>
    ),
  },
  {
    id: 'reddit',
    label: 'Reddit',
    href: (u, t) => `https://www.reddit.com/submit?url=${encodeURIComponent(u)}&title=${encodeURIComponent(t)}`,
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M22 12.1a2.2 2.2 0 0 0-3.7-1.6 10.8 10.8 0 0 0-5.8-1.8l1-4.6 3.2.7a1.6 1.6 0 1 0 .2-1l-3.6-.8a.5.5 0 0 0-.6.4l-1.1 5.3a10.8 10.8 0 0 0-5.9 1.8 2.2 2.2 0 1 0-2.4 3.6 4.3 4.3 0 0 0 0 .7c0 3.4 3.9 6.1 8.7 6.1s8.7-2.7 8.7-6.1a4.3 4.3 0 0 0 0-.7 2.2 2.2 0 0 0 1.3-2Zm-14.9 1.6a1.6 1.6 0 1 1 1.6 1.6 1.6 1.6 0 0 1-1.6-1.6Zm8.6 4.1a5.6 5.6 0 0 1-3.7 1.1 5.6 5.6 0 0 1-3.7-1.1.4.4 0 0 1 .6-.6 4.8 4.8 0 0 0 3.1.9 4.8 4.8 0 0 0 3.1-.9.4.4 0 1 1 .6.6Zm-.3-2.5a1.6 1.6 0 1 1 1.6-1.6 1.6 1.6 0 0 1-1.6 1.6Z" />
      </svg>
    ),
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    href: (u, t) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}`,
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4a.5.5 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.7 11.7 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.7-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z" />
      </svg>
    ),
  },
];

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    window.prompt('Copy this', value);
    return false;
  }
}

export function ShareBar({ url, text, embed, title = 'Show it off' }: Props) {
  const [origin, setOrigin] = useState('');
  const abs = origin ? new URL(url, origin).toString() : url;
  const [canNative, setCanNative] = useState(false);
  const [copied, setCopied] = useState<'link' | 'embed' | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanNative(typeof navigator.share === 'function');
  }, []);

  async function copy(kind: 'link' | 'embed', value: string) {
    if (await copyText(value)) {
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: 'Commit Gardens', text, url: abs });
    } catch {
      /* the person closed the sheet */
    }
  }

  const absEmbed = embed?.replaceAll('{origin}', origin);

  return (
    <section className="sharebar no-print" aria-label="Share">
      <div className="sharebar__head">
        <h2 className="panel-label">{title}</h2>
        <p className="sharebar__text">&ldquo;{text}&rdquo;</p>
      </div>
      <div className="sharebar__row">
        {canNative && (
          <button type="button" className="chip chip--primary" onClick={nativeShare}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
            </svg>
            Share
          </button>
        )}
        {NETS.map((n) => (
          <a
            key={n.id}
            className={`chip chip--${n.id}`}
            href={n.href(abs, text)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Share on ${n.label}`}
          >
            {n.icon}
            <span>{n.label}</span>
          </a>
        ))}
        <button type="button" className="chip" onClick={() => copy('link', abs)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
          </svg>
          {copied === 'link' ? 'Copied!' : 'Copy link'}
        </button>
      </div>
      {absEmbed && (
        <div className="embed">
          <div className="embed__head">
            <span className="embed__badge">New</span>
            <strong>Plant it in your GitHub README</strong>
          </div>
          <p className="muted small">Paste this into your profile README. It regrows every month on its own.</p>
          <div className="embed__row">
            <code className="embed__code">{absEmbed}</code>
            <button type="button" className="button button--small" onClick={() => copy('embed', absEmbed)}>
              {copied === 'embed' ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
