const authService = require('../services/authService');
const { setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

exports.register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.valid.body);
  setAuthCookie(res, user);
  res.status(201).json({ success: true, data: { user: publicUser(user) } });
});

exports.login = asyncHandler(async (req, res) => {
  const user = await authService.login(req.valid.body);
  setAuthCookie(res, user);
  res.json({ success: true, data: { user: publicUser(user) } });
});

exports.logout = (req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, data: { message: 'Logged out.' } });
};

exports.me = (req, res) => {
  res.json({ success: true, data: { user: publicUser(req.user) } });
};
