import { describe, expect, test } from 'vitest';
import { validateReading, MESSAGES } from '../src/utils/validation.js';

const TODAY = '2026-10-15';
const ok = { date: '2026-10-14', slot: 'MORNING', value: '110' };
const run = (v, existing = []) => validateReading({ ...ok, ...v }, { today: TODAY, existing });

describe('validateReading', () => {
  test('accepts a valid reading', () => expect(run({})).toEqual({}));

  test.each([[''], ['   '], [null], [undefined]])('missing value %p', (value) => {
    expect(run({ value }).value).toBe('Please enter a glucose value.');
  });

  test.each([['39'], ['601'], ['0'], ['-1']])('out-of-range value %p', (value) => {
    expect(run({ value }).value).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test.each([['40'], ['600']])('boundary %p is valid', (value) => expect(run({ value })).toEqual({}));

  test.each([['110.5'], ['abc']])('non-whole value %p', (value) => {
    expect(run({ value }).value).toBe(MESSAGES.valueWhole);
  });

  test('future date is rejected, today is fine', () => {
    expect(run({ date: '2026-10-16' }).date).toBe('Date cannot be in the future.');
    expect(run({ date: TODAY })).toEqual({});
  });

  test('missing and impossible dates', () => {
    expect(run({ date: '' }).date).toBe(MESSAGES.dateRequired);
    expect(run({ date: '2026-02-30' }).date).toBe(MESSAGES.dateInvalid);
  });

  test('duplicate slot on the same day', () => {
    const errors = run({ slot: 'AFTER_LUNCH' }, [{ slot: 'AFTER_LUNCH' }]);
    expect(errors.slot).toBe('You already have an After lunch reading for this date.');
  });

  test('a full day (4 readings) is rejected with the max-per-day message', () => {
    const full = ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'].map((slot) => ({ slot }));
    expect(run({}, full).date).toBe('You can add only 4 readings per day.');
  });
});
