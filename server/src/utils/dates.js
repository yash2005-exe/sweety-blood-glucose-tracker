// Dates are handled as plain "YYYY-MM-DD" strings end to end (Postgres DATE column),
// so no timezone conversion can ever shift a reading to a different day.
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (n) => String(n).padStart(2, '0');
const toISO = (y, m, d) => `${String(y).padStart(4, '0')}-${pad(m)}-${pad(d)}`;

/** Returns {y,m,d} for a real calendar date string, otherwise null (rejects 2026-02-30). */
function parseISODate(str) {
  if (typeof str !== 'string') return null;
  const match = ISO_RE.exec(str);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return null;
  return { y, m, d };
}

const isValidISODate = (str) => parseISODate(str) !== null;

function isValidTimeZone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** "Today" as YYYY-MM-DD in the given IANA timezone. */
function todayInTimeZone(tz = 'UTC') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** First day of the month containing `str`. */
function firstOfMonth(str) {
  const { y, m } = parseISODate(str);
  return toISO(y, m, 1);
}

/** Inclusive range covering the whole calendar month before the month of `str`. */
function previousMonthRange(str) {
  const { y, m } = parseISODate(str);
  const start = new Date(Date.UTC(y, m - 2, 1));
  const end = new Date(Date.UTC(y, m - 1, 0)); // day 0 of this month = last day of previous month
  return {
    from: toISO(start.getUTCFullYear(), start.getUTCMonth() + 1, 1),
    to: toISO(end.getUTCFullYear(), end.getUTCMonth() + 1, end.getUTCDate()),
  };
}

module.exports = { parseISODate, isValidISODate, isValidTimeZone, todayInTimeZone, firstOfMonth, previousMonthRange };
