const { UniqueConstraintError, ValidationError, DatabaseError } = require('sequelize');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

const notFound = (req, res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = 500;
  let message = 'Something went wrong on our side. Please try again.';
  let errors;

  if (err instanceof ApiError) {
    ({ status, message, errors } = err);
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body contains invalid JSON.';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large.';
  } else if (err instanceof UniqueConstraintError) {
    status = 409;
    message = 'That record already exists.';
  } else if (err instanceof ValidationError || err instanceof DatabaseError) {
    status = 400;
    message = 'The data could not be saved. Please check your input.';
  }

  if (status >= 500 && !env.isTest) console.error(err);

  res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });
};

module.exports = { notFound, errorHandler };
