import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LogoutIcon } from '../components/icons.jsx';
import { PageHeader, Spinner } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { getSummary } from '../services/reportService.js';
import { formatDate, todayISO } from '../utils/date.js';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data, loading } = useAsync(() => getSummary(todayISO()), []);

  async function handleLogout() {
    await logout();
    toast.success('You have been logged out.');
    navigate('/login', { replace: true });
  }

  const initials = user.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Profile" subtitle="Your account details." />
      <div className="card p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-lilac-100 font-display text-2xl font-semibold text-lilac-700" aria-hidden="true">{initials}</div>
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-semibold">{user.name}</h2>
            <p className="truncate text-ink-soft">{user.email}</p>
          </div>
        </div>

        <dl className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-lilac-25 p-4">
            <dt className="text-sm text-ink-soft">Member since</dt>
            <dd className="mt-1 font-semibold">{formatDate(user.createdAt.slice(0, 10))}</dd>
          </div>
          <div className="rounded-2xl bg-lilac-25 p-4">
            <dt className="text-sm text-ink-soft">Readings logged</dt>
            <dd className="mt-1 font-semibold">{loading ? <Spinner label="Counting" className="!justify-start !py-0" /> : data?.overall.count ?? '–'}</dd>
          </div>
        </dl>

        <p className="mt-6 text-sm text-ink-soft">
          Sweety is a personal logbook, not a medical device. Share your trends with your care team and follow their advice about targets.
        </p>

        <button type="button" onClick={handleLogout} className="btn-ghost mt-8">
          <LogoutIcon className="h-4 w-4" /> Log out
        </button>
      </div>
    </div>
  );
}
