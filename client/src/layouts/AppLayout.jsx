import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { ChartIcon, DropIcon, HomeIcon, ListIcon, LogoutIcon, PlusIcon, UserIcon } from '../components/icons.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: HomeIcon, end: true },
  { to: '/readings/new', label: 'Add reading', icon: PlusIcon },
  { to: '/history', label: 'History', icon: ListIcon },
  { to: '/reports', label: 'Reports', icon: ChartIcon },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
    isActive ? 'bg-lilac-600 text-white shadow-card' : 'text-ink-soft hover:bg-lilac-50 hover:text-lilac-700'
  }`;

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    toast.success('You have been logged out.');
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-lilac-100 bg-white/80 p-5 backdrop-blur md:flex md:sticky md:top-0 md:h-screen">
        <div className="mb-8 flex items-center gap-2.5 px-1">
          <DropIcon size={36} />
          <span className="font-display text-2xl font-semibold tracking-tight">Sweety</span>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-1.5">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon className="h-5 w-5" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="rounded-2xl bg-lilac-50 p-4">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-ink-soft">{user.email}</p>
          <button type="button" onClick={handleLogout} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-lilac-700 hover:underline">
            <LogoutIcon className="h-4 w-4" /> Log out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-lilac-100 bg-white/80 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex items-center gap-2">
            <DropIcon size={30} />
            <span className="font-display text-xl font-semibold">Sweety</span>
          </div>
          <button type="button" onClick={handleLogout} className="btn-soft !px-3.5 !py-2" aria-label="Log out">
            <LogoutIcon className="h-4 w-4" /> Log out
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-12 md:pt-10 lg:px-10">
          <Outlet />
        </main>

        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-lilac-100 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur md:hidden">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold ${isActive ? 'text-lilac-700' : 'text-ink-mute'}`}
            >
              {({ isActive }) => (
                <>
                  <span className={`grid h-8 w-12 place-items-center rounded-full ${isActive ? 'bg-lilac-100' : ''}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  {label === 'Add reading' ? 'Add' : label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
