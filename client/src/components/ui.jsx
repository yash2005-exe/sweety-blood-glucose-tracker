import { useEffect, useRef } from 'react';
import { AlertIcon } from './icons.jsx';
import { glucoseStatus } from '../utils/glucose.js';
import { SLOTS } from '../utils/constants.js';

export function Spinner({ label = 'Loading', className = '' }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-3 py-10 text-ink-soft ${className}`}>
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-lilac-200 border-t-lilac-600" aria-hidden="true" />
      <span className="text-sm">{label}…</span>
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-lilac-50 text-2xl" aria-hidden="true">
        <span className="text-lilac-500">○</span>
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm text-ink-soft">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <AlertIcon className="h-8 w-8 text-blush-500" />
      <p className="max-w-sm text-sm text-ink-soft">{message}</p>
      {onRetry && (
        <button type="button" className="btn-soft" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function StatCard({ label, value, unit, hint, tone = 'lilac' }) {
  const tones = {
    lilac: 'bg-lilac-50 text-lilac-700',
    blush: 'bg-blush-50 text-blush-600',
    mint: 'bg-mint-50 text-mint-700',
    amber: 'bg-amber-50 text-amber-700',
  };
  return (
    <div className="card p-5">
      <p className="text-sm font-medium text-ink-soft">{label}</p>
      <p className="mt-2 flex items-baseline gap-1.5">
        <span className="font-display text-4xl font-semibold leading-none tracking-tight">{value ?? '–'}</span>
        {value != null && unit && <span className="text-sm text-ink-mute">{unit}</span>}
      </p>
      {hint && <p className={`mt-3 inline-block rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>{hint}</p>}
    </div>
  );
}

export function GlucoseBadge({ value }) {
  const s = glucoseStatus(value);
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${s.className}`}>{s.label}</span>;
}

export const slotShort = (slot) => SLOTS.find((s) => s.value === slot)?.short ?? slot;

export function ConfirmDialog({ title, children, confirmLabel = 'Confirm', busy, onConfirm, onCancel }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-[2px]">
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-body" className="card w-full max-w-sm p-6 shadow-pop">
        <h2 id="confirm-title" className="text-xl font-semibold">{title}</h2>
        <div id="confirm-body" className="mt-2 text-sm text-ink-soft">{children}</div>
        <div className="mt-6 flex justify-end gap-3">
          <button ref={cancelRef} type="button" className="btn-ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-ink-soft">{subtitle}</p>}
      </div>
      {actions}
    </header>
  );
}
