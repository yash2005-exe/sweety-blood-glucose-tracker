import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import ReadingForm from '../components/ReadingForm.jsx';
import { ErrorState, PageHeader, Spinner } from '../components/ui.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { getReading, listReadings, updateReading } from '../services/readingService.js';

export default function EditReading() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: reading, loading, error, reload } = useAsync(() => getReading(id), [id]);
  const fetchExisting = useCallback((d) => listReadings({ from: d, to: d, limit: 10 }).then((r) => r.readings), []);

  async function handleSubmit(payload) {
    await updateReading(id, payload);
    toast.success('Reading updated.');
    navigate('/history');
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Edit reading" subtitle="Change the date, slot or value." />
      <div className="card p-6 sm:p-8">
        {loading ? (
          <Spinner label="Loading reading" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : (
          <ReadingForm
            initialValues={reading}
            editingId={reading.id}
            submitLabel="Update reading"
            fetchExisting={fetchExisting}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/history')}
          />
        )}
      </div>
    </div>
  );
}
