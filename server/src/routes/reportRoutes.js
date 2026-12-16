const router = require('express').Router();
const controller = require('../controllers/reportController');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { reportQuerySchema, summaryQuerySchema } = require('../validators/report');

router.use(requireAuth);

router.get('/summary', validate(summaryQuerySchema, 'query'), controller.summary);
router.get('/daily', validate(reportQuerySchema, 'query'), controller.daily);
router.get('/month-to-date', validate(reportQuerySchema, 'query'), controller.monthToDate);
router.get('/previous-month', validate(reportQuerySchema, 'query'), controller.previousMonth);

module.exports = router;
