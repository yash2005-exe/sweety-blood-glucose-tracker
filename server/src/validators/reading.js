const { z } = require('zod');
const { SLOT_VALUES, MIN_VALUE, MAX_VALUE } = require('../utils/slots');
const { isValidISODate } = require('../utils/dates');

const MESSAGES = {
  valueRequired: 'Please enter a glucose value.',
  valueRange: `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`,
  valueWhole: 'Value must be a whole number.',
  dateRequired: 'Please select a date.',
  dateInvalid: 'Please select a valid date.',
  slotInvalid: 'Please select a valid time slot.',
};

const isBlank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

const value = z.any().transform((raw, ctx) => {
  if (isBlank(raw)) {
    ctx.addIssue({ code: 'custom', message: MESSAGES.valueRequired });
    return z.NEVER;
  }
  const n = typeof raw === 'number' ? raw : typeof raw === 'string' && /^-?\d+(\.\d+)?$/.test(raw.trim()) ? Number(raw) : NaN;
  if (!Number.isFinite(n)) {
    ctx.addIssue({ code: 'custom', message: MESSAGES.valueWhole });
    return z.NEVER;
  }
  if (!Number.isInteger(n)) {
    ctx.addIssue({ code: 'custom', message: MESSAGES.valueWhole });
    return z.NEVER;
  }
  if (n < MIN_VALUE || n > MAX_VALUE) {
    ctx.addIssue({ code: 'custom', message: MESSAGES.valueRange });
    return z.NEVER;
  }
  return n;
});

const date = z.any().transform((raw, ctx) => {
  if (isBlank(raw)) {
    ctx.addIssue({ code: 'custom', message: MESSAGES.dateRequired });
    return z.NEVER;
  }
  if (!isValidISODate(raw)) {
    ctx.addIssue({ code: 'custom', message: MESSAGES.dateInvalid });
    return z.NEVER;
  }
  return raw;
});

const slot = z.any().transform((raw, ctx) => {
  if (!SLOT_VALUES.includes(raw)) {
    ctx.addIssue({ code: 'custom', message: MESSAGES.slotInvalid });
    return z.NEVER;
  }
  return raw;
});

// Used for both POST and PUT (PUT replaces the editable fields).
const readingBodySchema = z.object({ date, slot, value });

const idParamSchema = z.object({ id: z.string().uuid() });

const optionalDate = z
  .string()
  .optional()
  .refine((v) => v === undefined || v === '' || isValidISODate(v), 'Date must be in YYYY-MM-DD format.')
  .transform((v) => (v === '' ? undefined : v));

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(20),
  from: optionalDate,
  to: optionalDate,
  slot: z.enum(SLOT_VALUES).optional(),
});

module.exports = { readingBodySchema, idParamSchema, listQuerySchema, MESSAGES };
