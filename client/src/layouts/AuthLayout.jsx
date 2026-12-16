import { Outlet } from 'react-router-dom';
import { DropIcon } from '../components/icons.jsx';

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-lilac-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-blush-300/30 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-lilac-400/50 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <span className="rounded-2xl bg-white/20 p-1"><DropIcon size={40} /></span>
          <span className="font-display text-3xl font-semibold">Sweety</span>
        </div>
        <div className="relative max-w-md">
          <h2 className="text-5xl font-semibold leading-[1.1] tracking-tight">Four readings a day. One calm picture.</h2>
          <p className="mt-5 text-lg text-lilac-100">
            Log fasting, after-breakfast, after-lunch and after-dinner glucose in seconds, and see how your month is really going.
          </p>
        </div>
        <p className="relative text-sm text-lilac-200">Sweety is a personal logbook, not a medical device. Always follow your care team’s advice.</p>
      </section>

      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <DropIcon size={36} />
            <span className="font-display text-2xl font-semibold">Sweety</span>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
