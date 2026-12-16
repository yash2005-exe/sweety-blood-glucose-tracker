const { z } = require('zod');
const { isValidISODate } = require('../utils/dates');

const reportQuerySchema = z.object({
  date: z
    .string({ required_error: 'A date query parameter (YYYY-MM-DD) is required.' })
    .refine(isValidISODate, 'Date must be a valid calendar date in YYYY-MM-DD format.'),
});

// Summary endpoint: date is optional and defaults to "today" in the caller's timezone.
const summaryQuerySchema = z.object({
  date: z
    .string()
    .refine(isValidISODate, 'Date must be a valid calendar date in YYYY-MM-DD format.')
    .optional(),
});

module.exports = { reportQuerySchema, summaryQuerySchema };
