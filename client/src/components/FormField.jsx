import { useId } from 'react';

/** Accessible label + control + error wiring. `children` receives the props to spread on the control. */
export default function FormField({ label, error, hint, children }) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      {children({ id, 'aria-invalid': error ? 'true' : 'false', 'aria-describedby': describedBy, className: 'field-input' })}
      {hint && !error && <p id={hintId} className="mt-1.5 text-xs text-ink-mute">{hint}</p>}
      {error && <p id={errorId} role="alert" className="field-error">{error}</p>}
    </div>
  );
}
