import { MAX_READINGS_PER_DAY, MAX_VALUE, MIN_VALUE, SLOTS, slotLabel } from './constants.js';
import { isFutureDate, isValidISODate, todayISO } from './date.js';

export const MESSAGES = {
  valueRequired: 'Please enter a glucose value.',
  valueRange: `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`,
  valueWhole: 'Value must be a whole number.',
  dateRequired: 'Please select a date.',
  dateInvalid: 'Please select a valid date.',
  dateFuture: 'Date cannot be in the future.',
  slotInvalid: 'Please select a valid time slot.',
  limit: `You can add only ${MAX_READINGS_PER_DAY} readings per day.`,
};

export const duplicateMessage = (slot) => {
  const label = slotLabel(slot);
  return `You already have ${/^[aeiou]/i.test(label) ? 'an' : 'a'} ${label} reading for this date.`;
};

/**
 * Mirrors the server's rules. `existing` = the user's other readings on the chosen date
 * (exclude the reading being edited). Returns {} when valid, otherwise {field: message}.
 */
export function validateReading({ date, slot, value }, { existing = [], today = todayISO() } = {}) {
  const errors = {};

  if (!date) errors.date = MESSAGES.dateRequired;
  else if (!isValidISODate(date)) errors.date = MESSAGES.dateInvalid;
  else if (isFutureDate(date, today)) errors.date = MESSAGES.dateFuture;

  if (!SLOTS.some((s) => s.value === slot)) errors.slot = MESSAGES.slotInvalid;

  const raw = typeof value === 'string' ? value.trim() : value;
  if (raw === '' || raw === null || raw === undefined) errors.value = MESSAGES.valueRequired;
  else {
    const n = Number(raw);
    if (!Number.isFinite(n) || !Number.isInteger(n)) errors.value = MESSAGES.valueWhole;
    else if (n < MIN_VALUE || n > MAX_VALUE) errors.value = MESSAGES.valueRange;
  }

  if (!errors.date) {
    if (existing.length >= MAX_READINGS_PER_DAY) errors.date = MESSAGES.limit;
    else if (!errors.slot && existing.some((r) => r.slot === slot)) errors.slot = duplicateMessage(slot);
  }

  return errors;
}
