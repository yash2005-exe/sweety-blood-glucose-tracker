
const { isValidTimeZone, todayInTimeZone } = require('../utils/dates');

module.exports = (req, res, next) => {
  const header = req.get('X-Timezone');
  req.timeZone = header && isValidTimeZone(header) ? header : 'UTC';
  req.today = todayInTimeZone(req.timeZone);
  next();
};
