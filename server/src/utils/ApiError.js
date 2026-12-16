class ApiError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string} message human readable message
   * @param {Record<string,string>} [errors] field -> message map
   */
  constructor(status, message, errors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}
module.exports = ApiError;
