'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { saveLastUser } from '@/lib/lastUser';

const PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export function UsernameForm({
  defaultValue = '',
  buttonLabel = 'Grow my garden',
  id = 'username',
}: {
  defaultValue?: string;
  buttonLabel?: string;
  id?: string;
}) {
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
    saveLastUser(name);
    router.push(`/garden/${encodeURIComponent(name)}`);
  }

  return (
    <form className="username-form" onSubmit={onSubmit} noValidate>
      <label htmlFor={id} className="visually-hidden">
        GitHub username
      </label>
      <div className="username-form__row">
        <span className="username-form__at" aria-hidden="true">
          @
        </span>
        <input
          id={id}
          name="username"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="github-username"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button type="submit" className="button button--glow">
          {buttonLabel}
          <span aria-hidden="true">→</span>
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
