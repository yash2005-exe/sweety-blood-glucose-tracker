const router = require('express').Router();
const controller = require('../controllers/readingController');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { readingBodySchema, idParamSchema, listQuerySchema } = require('../validators/reading');
const ApiError = require('../utils/ApiError');

// A malformed id can never match a row, so report it as "not found" instead of a 422.
const checkId = (req, res, next) => {
  const parsed = idParamSchema.safeParse(req.params);
  if (!parsed.success) return next(new ApiError(404, 'Reading not found.'));
  req.valid = { ...(req.valid || {}), params: parsed.data };
  return next();
};

router.use(requireAuth);

router.post('/', validate(readingBodySchema), controller.create);
router.get('/', validate(listQuerySchema, 'query'), controller.list);
router.get('/:id', checkId, controller.getOne);
router.put('/:id', checkId, validate(readingBodySchema), controller.update);
router.delete('/:id', checkId, controller.remove);

module.exports = router;
