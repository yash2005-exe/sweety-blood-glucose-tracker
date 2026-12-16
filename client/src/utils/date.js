const pad = (n) => String(n).padStart(2, '0');

/** Today's date in the user's LOCAL calendar as YYYY-MM-DD (never goes through UTC). */
export function todayISO(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const parts = (iso) => iso.split('-').map(Number);

/** Format a YYYY-MM-DD string for display without any timezone conversion. */
export function formatDate(iso, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!iso) return '';
  const [y, m, d] = parts(iso);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, options);
}

export const formatLongDate = (iso) =>
  formatDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const formatMonth = (iso) => formatDate(iso, { month: 'long', year: 'numeric' });

export const firstOfMonthISO = (iso) => {
  const [y, m] = parts(iso);
  return `${y}-${pad(m)}-01`;
};

export const isFutureDate = (iso, today = todayISO()) => iso > today;

export const isValidISODate = (iso) => {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = parts(iso);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
};
