const readingService = require('../services/readingService');
const asyncHandler = require('../utils/asyncHandler');

exports.create = asyncHandler(async (req, res) => {
  const reading = await readingService.create(req.user.id, req.valid.body, req.today);
  res.status(201).json({ success: true, data: { reading } });
});

exports.list = asyncHandler(async (req, res) => {
  const data = await readingService.list(req.user.id, req.valid.query);
  res.json({ success: true, data });
});

exports.getOne = asyncHandler(async (req, res) => {
  const reading = await readingService.getOne(req.user.id, req.valid.params.id);
  res.json({ success: true, data: { reading } });
});

exports.update = asyncHandler(async (req, res) => {
  const reading = await readingService.update(req.user.id, req.valid.params.id, req.valid.body, req.today);
  res.json({ success: true, data: { reading } });
});

exports.remove = asyncHandler(async (req, res) => {
  await readingService.remove(req.user.id, req.valid.params.id);
  res.json({ success: true, data: { message: 'Reading deleted.' } });
});
