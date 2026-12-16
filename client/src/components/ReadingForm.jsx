import { useEffect, useRef, useState } from 'react';
import FormField from './FormField.jsx';
import { SLOTS, MIN_VALUE, MAX_VALUE, MAX_READINGS_PER_DAY } from '../utils/constants.js';
import { isFutureDate, isValidISODate, todayISO } from '../utils/date.js';
import { validateReading } from '../utils/validation.js';
import { getApiError } from '../services/api.js';

/**
 * Add / edit form.
 * - fetchExisting(date) -> Promise<Reading[]> (optional): lets the form warn about taken slots
 *   and full days before submitting. The server remains the source of truth.
 * - onSubmit({date, slot, value}) -> Promise: rejects with an axios error on server-side failure.
 */
export default function ReadingForm({ initialValues, submitLabel = 'Save reading', editingId, fetchExisting, onSubmit, onCancel }) {
  const [values, setValues] = useState({
    date: initialValues?.date ?? todayISO(),
    slot: initialValues?.slot ?? SLOTS[0].value,
    value: initialValues?.value != null ? String(initialValues.value) : '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [existing, setExisting] = useState([]);
  const [saving, setSaving] = useState(false);
  // If the caller didn't request a slot, default to the first one that is still free on that day.
  const autoPickSlot = useRef(!initialValues?.slot);

  // Load what's already logged for the chosen day.
  useEffect(() => {
    if (!fetchExisting || !isValidISODate(values.date) || isFutureDate(values.date)) {
      setExisting([]);
      return undefined;
    }
    let active = true;
    fetchExisting(values.date)
      .then((rows) => {
        if (!active) return;
        const others = rows.filter((r) => r.id !== editingId);
        setExisting(others);
        if (autoPickSlot.current) {
          const free = SLOTS.find((s) => !others.some((r) => r.slot === s.value));
          if (free) setValues((v) => (others.some((r) => r.slot === v.slot) ? { ...v, slot: free.value } : v));
        }
      })
      .catch(() => active && setExisting([]));
    return () => {
      active = false;
    };
  }, [values.date, fetchExisting, editingId]);

  const set = (field) => (e) => {
    if (field === 'slot') autoPickSlot.current = false;
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined, ...(field === 'date' ? { slot: undefined } : {}) }));
    setFormError('');
  };

  const taken = new Set(existing.map((r) => r.slot));

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const found = validateReading(values, { existing });
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await onSubmit({ date: values.date, slot: values.slot, value: Number(values.value) });
    } catch (err) {
      const { message, fields } = getApiError(err);
      const known = Object.fromEntries(Object.entries(fields).filter(([k]) => ['date', 'slot', 'value'].includes(k)));
      setErrors(known);
      if (!Object.keys(known).length) setFormError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5" aria-label="Glucose reading form">
      {formError && (
        <div role="alert" className="rounded-xl border border-blush-200 bg-blush-50 px-4 py-3 text-sm font-medium text-blush-600">
          {formError}
        </div>
      )}

      <FormField label="Date" error={errors.date} hint={`${existing.length} of ${MAX_READINGS_PER_DAY} readings logged for this date`}>
        {(p) => <input {...p} type="date" max={todayISO()} value={values.date} onChange={set('date')} />}
      </FormField>

      <FormField label="Time slot" error={errors.slot}>
        {(p) => (
          <select {...p} value={values.slot} onChange={set('slot')}>
            {SLOTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
                {taken.has(s.value) ? ' – already logged' : ''}
              </option>
            ))}
          </select>
        )}
      </FormField>

      <FormField label="Glucose value (mg/dL)" error={errors.value} hint={`Whole number between ${MIN_VALUE} and ${MAX_VALUE}`}>
        {(p) => (
          <input
            {...p}
            type="number"
            inputMode="numeric"
            step="any"
            placeholder="e.g. 110"
            value={values.value}
            onChange={set('value')}
          />
        )}
      </FormField>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
