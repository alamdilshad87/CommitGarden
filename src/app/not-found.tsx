import Link from 'next/link';
import { UsernameForm } from '@/components/UsernameForm';
import { FEATURED_USER } from '@/lib/site';

export default function NotFound() {
  return (
    <main className="wrap notice">
      <h1 className="display notice__title">Nothing grows here</h1>
      <p className="lede">That page does not exist. Try a GitHub username instead.</p>
      <div className="notice__form">
        <UsernameForm />
      </div>
      <p className="muted small">
        Or open <Link href={`/garden/${FEATURED_USER}`}>a featured garden</Link>.
      </p>
    </main>
  );
}
