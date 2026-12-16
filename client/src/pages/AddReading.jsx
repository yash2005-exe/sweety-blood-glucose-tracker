import { useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import ReadingForm from '../components/ReadingForm.jsx';
import { PageHeader } from '../components/ui.jsx';
import { createReading, listReadings } from '../services/readingService.js';
import { isValidISODate, todayISO } from '../utils/date.js';
import { SLOTS } from '../utils/constants.js';

export default function AddReading() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const date = isValidISODate(params.get('date')) ? params.get('date') : todayISO();
  const slot = SLOTS.some((s) => s.value === params.get('slot')) ? params.get('slot') : undefined;

  const fetchExisting = useCallback((d) => listReadings({ from: d, to: d, limit: 10 }).then((r) => r.readings), []);

  async function handleSubmit(payload) {
    await createReading(payload);
    toast.success('Reading saved.');
    navigate('/');
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Add reading" subtitle="Log one glucose value for a time slot." />
      <div className="card p-6 sm:p-8">
        <ReadingForm
          initialValues={{ date, slot }}
          submitLabel="Save reading"
          fetchExisting={fetchExisting}
          onSubmit={handleSubmit}
          onCancel={() => navigate(-1)}
        />
      </div>
    </div>
  );
}
