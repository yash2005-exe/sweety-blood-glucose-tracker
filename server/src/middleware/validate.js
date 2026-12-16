const ApiError = require('../utils/ApiError');

/** Validate req[source] with a zod schema; parsed data is exposed on req.valid[source]. */
module.exports = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const errors = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || source;
      if (!errors[key]) errors[key] = issue.message;
    }
    const first = Object.values(errors)[0];
    return next(new ApiError(422, first || 'Validation failed.', errors));
  }
  req.valid = { ...(req.valid || {}), [source]: result.data };
  return next();
};
