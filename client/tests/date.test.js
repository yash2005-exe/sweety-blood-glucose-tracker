import { describe, expect, test } from 'vitest';
import { firstOfMonthISO, isFutureDate, isValidISODate, todayISO, formatDate } from '../src/utils/date.js';

describe('date utils', () => {
  test('todayISO uses the local calendar date, not UTC', () => {
    // 23:30 local on 31 Dec must still be 31 Dec locally regardless of the UTC offset
    expect(todayISO(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
    expect(todayISO(new Date(2027, 0, 1, 0, 5))).toBe('2027-01-01');
  });

  test('isFutureDate compares calendar days', () => {
    expect(isFutureDate('2026-10-16', '2026-10-15')).toBe(true);
    expect(isFutureDate('2026-10-15', '2026-10-15')).toBe(false);
    expect(isFutureDate('2026-10-14', '2026-10-15')).toBe(false);
  });

  test('isValidISODate handles leap years and bad input', () => {
    expect(isValidISODate('2024-02-29')).toBe(true);
    expect(isValidISODate('2026-02-29')).toBe(false);
    expect(isValidISODate('2026-13-01')).toBe(false);
    expect(isValidISODate('15/10/2026')).toBe(false);
    expect(isValidISODate('')).toBe(false);
  });

  test('firstOfMonthISO and formatDate do not shift the day', () => {
    expect(firstOfMonthISO('2026-10-15')).toBe('2026-10-01');
    expect(formatDate('2026-03-01', { day: 'numeric', month: 'numeric', year: 'numeric' })).toMatch(/1/);
    expect(formatDate('2026-03-01', { day: 'numeric' })).toBe('1');
  });
});
