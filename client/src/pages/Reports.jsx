import { useState } from 'react';
import GlucoseChart from '../components/GlucoseChart.jsx';
import { EmptyState, ErrorState, GlucoseBadge, PageHeader, Spinner, StatCard } from '../components/ui.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { listReadings } from '../services/readingService.js';
import { getDaily, getMonthToDate, getPreviousMonth } from '../services/reportService.js';
import { formatDate, isValidISODate, todayISO } from '../utils/date.js';
import { slotLabel } from '../utils/constants.js';
import { formatAverage } from '../utils/glucose.js';

const rangeLabel = (r) => (r.from === r.to ? formatDate(r.from) : `${formatDate(r.from)} – ${formatDate(r.to)}`);

function StatGrid({ summary }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="Highest" value={summary.highest} unit="mg/dL" />
      <StatCard label="Lowest" value={summary.lowest} unit="mg/dL" />
      <StatCard label="Average" value={formatAverage(summary.average)} unit="mg/dL" />
      <StatCard label="Readings" value={summary.count} />
    </div>
  );
}

function ReportSection({ title, report, children }) {
  return (
    <section className="card p-6" aria-label={title}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        {report.data && <span className="text-sm text-ink-soft">{rangeLabel(report.data.range)}</span>}
      </div>
      {report.loading && !report.data ? (
        <Spinner label="Loading report" />
      ) : report.error ? (
        <ErrorState message={report.error} onRetry={report.reload} />
      ) : report.data.isEmpty ? (
        <EmptyState title="No readings in this period">Nothing was logged between these dates, so there is nothing to summarise.</EmptyState>
      ) : (
        <div className="space-y-5">
          <StatGrid summary={report.data.summary} />
          {children}
        </div>
      )}
    </section>
  );
}

export default function Reports() {
  const [date, setDate] = useState(todayISO());
  const valid = isValidISODate(date);

  const daily = useAsync(() => (valid ? getDaily(date) : Promise.reject(new Error('invalid'))), [date]);
  const mtd = useAsync(() => (valid ? getMonthToDate(date) : Promise.reject(new Error('invalid'))), [date]);
  const prev = useAsync(() => (valid ? getPreviousMonth(date) : Promise.reject(new Error('invalid'))), [date]);
  const mtdReadings = useAsync(
    () => (valid && mtd.data ? listReadings({ from: mtd.data.range.from, to: mtd.data.range.to, limit: 200 }) : Promise.resolve(null)),
    [date, mtd.data?.range.from, mtd.data?.range.to]
  );

  return (
    <>
      <PageHeader title="Reports" subtitle="Daily, month-to-date and previous-month summaries for the date you choose." />

      <div className="card mb-6 flex flex-wrap items-end gap-4 p-5">
        <div className="w-full sm:w-auto">
          <label htmlFor="report-date" className="field-label">Report date</label>
          <input id="report-date" type="date" className="field-input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <button type="button" className="btn-soft" onClick={() => setDate(todayISO())} disabled={date === todayISO()}>Today</button>
        {!valid && <p role="alert" className="field-error w-full !mt-0">Please select a valid date.</p>}
      </div>

      <div className="space-y-6">
        <ReportSection title="Daily report" report={daily}>
          <ul className="grid gap-2.5 sm:grid-cols-2" aria-label="Readings for the day">
            {daily.data?.readings.map((r) => (
              <li key={r.id} className="flex items-center justify-between rounded-2xl bg-lilac-25 px-4 py-3">
                <span className="text-sm font-medium">{slotLabel(r.slot)}</span>
                <span className="flex items-center gap-2.5">
                  <GlucoseBadge value={r.value} />
                  <span className="font-display text-lg font-semibold">{r.value}</span>
                </span>
              </li>
            ))}
          </ul>
        </ReportSection>

        <ReportSection title="Month to date" report={mtd}>
          {mtdReadings.data && mtdReadings.data.readings.length > 0 && <GlucoseChart readings={mtdReadings.data.readings} />}
        </ReportSection>

        <ReportSection title="Previous month" report={prev} />
      </div>
    </>
  );
}
