import Link from 'next/link';
import { UsernameForm } from '@/components/UsernameForm';

export default function NotFound() {
  return (
    <main className="wrap notice">
      <h1 className="display notice__title">Nothing grows here</h1>
      <p className="lede">That page does not exist. Try a GitHub username instead.</p>
      <div className="notice__form">
        <UsernameForm />
      </div>
      <p className="muted small">
        Or open <Link href="/garden/demo">the demo garden</Link>.
      </p>
    </main>
  );
}
