import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { PencilIcon, PlusIcon, TrashIcon } from '../components/icons.jsx';
import { ConfirmDialog, EmptyState, ErrorState, GlucoseBadge, PageHeader, Spinner } from '../components/ui.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { deleteReading, listReadings } from '../services/readingService.js';
import { getApiError } from '../services/api.js';
import { formatDate } from '../utils/date.js';
import { SLOTS, slotLabel } from '../utils/constants.js';

const PAGE_SIZE = 10;

export default function History() {
  const [filters, setFilters] = useState({ from: '', to: '', slot: '' });
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { data, loading, error, reload } = useAsync(
    () => listReadings({ page, limit: PAGE_SIZE, from: filters.from || undefined, to: filters.to || undefined, slot: filters.slot || undefined }),
    [page, filters.from, filters.to, filters.slot]
  );

  const setFilter = (field) => (e) => {
    setFilters((f) => ({ ...f, [field]: e.target.value }));
    setPage(1);
  };
  const hasFilters = Object.values(filters).some(Boolean);

  async function confirmDelete() {
    setDeleting(true);
    try {
      await deleteReading(toDelete.id);
      toast.success('Reading deleted.');
      setToDelete(null);
      if (data.readings.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast.error(getApiError(err).message);
    } finally {
      setDeleting(false);
    }
  }

  const rows = data?.readings ?? [];
  const pagination = data?.pagination;

  return (
    <>
      <PageHeader
        title="Reading history"
        subtitle="Every value you've logged, newest first."
        actions={<Link to="/readings/new" className="btn-primary"><PlusIcon className="h-4 w-4" strokeWidth={2.4} /> Add reading</Link>}
      />

      <form className="card mb-5 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4 lg:items-end" aria-label="Filter readings" onSubmit={(e) => e.preventDefault()}>
        <div>
          <label htmlFor="f-from" className="field-label">From</label>
          <input id="f-from" type="date" className="field-input" value={filters.from} max={filters.to || undefined} onChange={setFilter('from')} />
        </div>
        <div>
          <label htmlFor="f-to" className="field-label">To</label>
          <input id="f-to" type="date" className="field-input" value={filters.to} min={filters.from || undefined} onChange={setFilter('to')} />
        </div>
        <div>
          <label htmlFor="f-slot" className="field-label">Time slot</label>
          <select id="f-slot" className="field-input" value={filters.slot} onChange={setFilter('slot')}>
            <option value="">All slots</option>
            {SLOTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <button type="button" className="btn-ghost" disabled={!hasFilters} onClick={() => { setFilters({ from: '', to: '', slot: '' }); setPage(1); }}>
          Clear filters
        </button>
      </form>

      <section className="card overflow-hidden" aria-label="Readings">
        {loading && !data ? (
          <Spinner label="Loading readings" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : rows.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No readings match these filters' : 'No readings yet'}
            action={!hasFilters && <Link to="/readings/new" className="btn-primary">Add your first reading</Link>}
          >
            {hasFilters ? 'Try widening the date range or choosing another slot.' : 'Once you log a glucose value it will show up here.'}
          </EmptyState>
        ) : (
          <>
            <table className="hidden w-full text-left text-sm md:table">
              <thead className="bg-lilac-25 text-ink-soft">
                <tr>
                  <th scope="col" className="px-6 py-3.5 font-semibold">Date</th>
                  <th scope="col" className="px-6 py-3.5 font-semibold">Time slot</th>
                  <th scope="col" className="px-6 py-3.5 font-semibold">Glucose</th>
                  <th scope="col" className="px-6 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lilac-100">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-lilac-25">
                    <td className="px-6 py-4 font-medium">{formatDate(r.date)}</td>
                    <td className="px-6 py-4">{slotLabel(r.slot)}</td>
                    <td className="px-6 py-4">
                      <span className="mr-3 font-display text-lg font-semibold">{r.value}</span>
                      <span className="mr-3 text-xs text-ink-mute">mg/dL</span>
                      <GlucoseBadge value={r.value} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <Link to={`/readings/${r.id}/edit`} className="btn-soft !px-3.5 !py-2" aria-label={`Edit reading of ${formatDate(r.date)}, ${slotLabel(r.slot)}`}>
                          <PencilIcon className="h-4 w-4" /> Edit
                        </Link>
                        <button type="button" className="btn-ghost !px-3.5 !py-2 hover:!bg-blush-50 hover:!text-blush-600" onClick={() => setToDelete(r)} aria-label={`Delete reading of ${formatDate(r.date)}, ${slotLabel(r.slot)}`}>
                          <TrashIcon className="h-4 w-4" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="divide-y divide-lilac-100 md:hidden">
              {rows.map((r) => (
                <li key={r.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{slotLabel(r.slot)}</p>
                      <p className="text-xs text-ink-mute">{formatDate(r.date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-2xl font-semibold leading-none">{r.value}<span className="ml-1 font-sans text-xs font-normal text-ink-mute">mg/dL</span></p>
                      <div className="mt-1.5"><GlucoseBadge value={r.value} /></div>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Link to={`/readings/${r.id}/edit`} className="btn-soft flex-1 !py-2"><PencilIcon className="h-4 w-4" /> Edit</Link>
                    <button type="button" className="btn-ghost flex-1 !py-2" onClick={() => setToDelete(r)}><TrashIcon className="h-4 w-4" /> Delete</button>
                  </div>
                </li>
              ))}
            </ul>

            <nav className="flex items-center justify-between border-t border-lilac-100 px-5 py-3.5 text-sm" aria-label="Pagination">
              <span className="text-ink-soft">
                Page {pagination.page} of {pagination.totalPages} · {pagination.total} reading{pagination.total === 1 ? '' : 's'}
              </span>
              <div className="flex gap-2">
                <button type="button" className="btn-ghost !py-2" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <button type="button" className="btn-ghost !py-2" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </nav>
          </>
        )}
      </section>

      {toDelete && (
        <ConfirmDialog title="Delete this reading?" confirmLabel="Delete reading" busy={deleting} onConfirm={confirmDelete} onCancel={() => setToDelete(null)}>
          {slotLabel(toDelete.slot)} on {formatDate(toDelete.date)} ({toDelete.value} mg/dL) will be removed permanently.
        </ConfirmDialog>
      )}
    </>
  );
}
