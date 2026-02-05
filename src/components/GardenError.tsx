import Link from 'next/link';
import { GitHubError } from '@/lib/github';
import { UsernameForm } from './UsernameForm';

export function GardenError({ error, username }: { error: unknown; username: string }) {
  const kind = error instanceof GitHubError ? error.kind : 'upstream';
  const detail = error instanceof GitHubError ? error.message : 'Something unexpected happened.';

  let title: string;
  let body: React.ReactNode;

  switch (kind) {
    case 'not-found':
      title = `No GitHub user called @${username}`;
      body = <p>Check the spelling and try again. Usernames are not case sensitive.</p>;
      break;
    case 'no-token':
    case 'bad-token':
      title = 'Real GitHub accounts are not switched on yet';
      body = (
        <>
          <p>
            {kind === 'bad-token' ? 'GitHub rejected the token on this server. ' : ''}
            Add a <code>GITHUB_TOKEN</code> environment variable (a token with no scopes is enough, because only public
            activity is read), then restart. The README has the two-minute setup.
          </p>
          <p>
            Until then, <Link href="/garden/demo">the demo garden</Link> runs on sample data.
          </p>
        </>
      );
      break;
    case 'rate-limit':
      title = 'GitHub asked us to slow down';
      body = <p>Too many lookups in a short time. Wait a few minutes and try again.</p>;
      break;
    default:
      title = 'GitHub did not answer cleanly';
      body = <p>{detail} Try again in a moment.</p>;
  }

  return (
    <main className="wrap notice">
      <h1 className="display notice__title">{title}</h1>
      <div className="prose">{body}</div>
      {kind !== 'no-token' && kind !== 'bad-token' && (
        <div className="notice__form">
          <UsernameForm defaultValue={kind === 'not-found' ? '' : username} buttonLabel="Try another username" />
        </div>
      )}
    </main>
  );
}
