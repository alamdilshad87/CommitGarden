'use client';

import { useState } from 'react';

export function YearActions() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('Copy this link', window.location.href);
    }
  }

  return (
    <div className="actions no-print">
      <button type="button" className="button" onClick={copy}>
        {copied ? 'Link copied' : 'Copy link'}
      </button>
      <button type="button" className="button button--quiet" onClick={() => window.print()}>
        Print or save as PDF
      </button>
    </div>
  );
}
