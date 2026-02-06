'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

const PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export function UsernameForm({ defaultValue = '', buttonLabel = 'Grow my garden' }: { defaultValue?: string; buttonLabel?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const name = value.trim().replace(/^@/, '');
    if (!PATTERN.test(name)) {
      setError('GitHub usernames use letters, numbers and single hyphens, up to 39 characters.');
      return;
    }
    setError(null);
    router.push(`/garden/${encodeURIComponent(name)}`);
  }

  return (
    <form className="username-form" onSubmit={onSubmit} noValidate>
      <label htmlFor="username" className="visually-hidden">
        GitHub username
      </label>
      <div className="username-form__row">
        <span className="username-form__at" aria-hidden="true">
          @
        </span>
        <input
          id="username"
          name="username"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="github-username"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'username-error' : undefined}
        />
        <button type="submit" className="button">
          {buttonLabel}
        </button>
      </div>
      {error && (
        <p id="username-error" className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
