import { Link } from 'react-router-dom';
import { DropIcon } from '../components/icons.jsx';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <DropIcon size={56} className="mx-auto" />
        <p className="mt-6 font-display text-7xl font-semibold text-lilac-600">404</p>
        <h1 className="mt-2 text-2xl font-semibold">This page doesn’t exist</h1>
        <p className="mt-2 text-ink-soft">The link may be broken or the page may have moved.</p>
        <Link to="/" className="btn-primary mt-8">Back to dashboard</Link>
      </div>
    </main>
  );
}
