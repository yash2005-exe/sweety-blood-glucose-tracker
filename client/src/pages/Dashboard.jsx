import { Link } from 'react-router-dom';
import DayRing from '../components/DayRing.jsx';
import GlucoseChart from '../components/GlucoseChart.jsx';
import { PlusIcon } from '../components/icons.jsx';
import { EmptyState, ErrorState, GlucoseBadge, Spinner, StatCard, slotShort } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { listReadings } from '../services/readingService.js';
import { getSummary } from '../services/reportService.js';
import { firstOfMonthISO, formatDate, formatLongDate, formatMonth, todayISO } from '../utils/date.js';
import { formatAverage, glucoseStatus } from '../utils/glucose.js';
import { slotLabel } from '../utils/constants.js';

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const { user } = useAuth();
  const today = todayISO();
  const summary = useAsync(() => getSummary(today), [today]);
  const month = useAsync(() => listReadings({ from: firstOfMonthISO(today), to: today, limit: 200 }), [today]);

  const firstName = user.name.split(' ')[0];
  const d = summary.data;

  return (
    <>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-ink-soft">{formatLongDate(today)}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{greeting()}, {firstName}</h1>
        </div>
        <Link to="/readings/new" className="btn-primary">
          <PlusIcon className="h-4 w-4" strokeWidth={2.4} /> Quick add reading
        </Link>
      </header>

      {summary.loading && !d ? (
        <div className="card"><Spinner label="Loading your dashboard" /></div>
      ) : summary.error ? (
        <div className="card"><ErrorState message={summary.error} onRetry={summary.reload} /></div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-5">
            <section className="card p-6 lg:col-span-2" aria-labelledby="today-heading">
              <h2 id="today-heading" className="mb-5 text-xl font-semibold">Today’s progress</h2>
              <DayRing readings={d.today.readings} date={today} />
            </section>

            <section className="grid gap-4 sm:grid-cols-2 lg:col-span-3" aria-label="Glucose statistics">
              <StatCard
                label="Latest reading"
                value={d.latest?.value}
                unit="mg/dL"
                hint={d.latest ? `${slotLabel(d.latest.slot)} · ${formatDate(d.latest.date, { day: 'numeric', month: 'short' })}` : 'No readings yet'}
              />
              <StatCard label="Average" value={formatAverage(d.overall.average)} unit="mg/dL" hint={`All time · ${d.overall.count} readings`} tone="mint" />
              <StatCard label="Highest" value={d.overall.highest} unit="mg/dL" hint="All time" tone="amber" />
              <StatCard label="Lowest" value={d.overall.lowest} unit="mg/dL" hint="All time" tone="blush" />
            </section>
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <section className="card p-6 lg:col-span-3" aria-labelledby="chart-heading">
              <div className="mb-4 flex items-baseline justify-between gap-2">
                <h2 id="chart-heading" className="text-xl font-semibold">{formatMonth(today)}</h2>
                <span className="text-xs text-ink-mute">Daily average · shaded band is 70–180 mg/dL</span>
              </div>
              {month.loading && !month.data ? (
                <Spinner label="Loading chart" />
              ) : month.error ? (
                <ErrorState message={month.error} onRetry={month.reload} />
              ) : month.data.readings.length === 0 ? (
                <EmptyState title="Nothing logged this month yet">Add a reading and your trend line will appear here.</EmptyState>
              ) : (
                <GlucoseChart readings={month.data.readings} />
              )}
            </section>

            <section className="card p-6 lg:col-span-2" aria-labelledby="recent-heading">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 id="recent-heading" className="text-xl font-semibold">Recent readings</h2>
                <Link to="/history" className="text-sm font-semibold text-lilac-700 hover:underline">View all</Link>
              </div>
              {d.recent.length === 0 ? (
                <EmptyState title="No readings yet" action={<Link to="/readings/new" className="btn-primary">Add your first reading</Link>}>
                  Log your first glucose value to get started.
                </EmptyState>
              ) : (
                <ul className="divide-y divide-lilac-100">
                  {d.recent.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{slotShort(r.slot)}</p>
                        <p className="text-xs text-ink-mute">{formatDate(r.date)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <GlucoseBadge value={r.value} />
                        <span className="w-12 text-right font-display text-xl font-semibold" aria-label={`${r.value} mg/dL, ${glucoseStatus(r.value).label}`}>{r.value}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  );
}
