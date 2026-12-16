const reportService = require('../services/reportService');
const asyncHandler = require('../utils/asyncHandler');

const handler = (fn) =>
  asyncHandler(async (req, res) => {
    const data = await fn(req.user.id, req.valid.query.date);
    res.json({ success: true, data });
  });

exports.daily = handler(reportService.daily);
exports.monthToDate = handler(reportService.monthToDate);
exports.previousMonth = handler(reportService.previousMonth);

exports.summary = asyncHandler(async (req, res) => {
  const date = req.valid.query.date || req.today;
  res.json({ success: true, data: await reportService.summary(req.user.id, date) });
});
