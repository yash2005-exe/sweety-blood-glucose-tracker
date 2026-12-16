const { isValidTimeZone, todayInTimeZone } = require('../utils/dates');

/**
 * Reads the caller's IANA timezone from the X-Timezone header (sent by the web client)
 * so "today" / "future date" are judged in the user's own local calendar. Falls back to UTC.
 */
module.exports = (req, res, next) => {
  const header = req.get('X-Timezone');
  req.timeZone = header && isValidTimeZone(header) ? header : 'UTC';
  req.today = todayInTimeZone(req.timeZone);
  next();
};
