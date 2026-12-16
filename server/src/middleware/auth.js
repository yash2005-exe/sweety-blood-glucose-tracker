const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/',
});

const signToken = (user) => jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

const setAuthCookie = (res, user) =>
  res.cookie(env.cookieName, signToken(user), { ...cookieOptions(), maxAge: env.cookieMaxAgeMs });

const clearAuthCookie = (res) => res.clearCookie(env.cookieName, cookieOptions());

const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.get('Authorization');
  const token = req.cookies?.[env.cookieName] || (header?.startsWith('Bearer ') ? header.slice(7) : null);
  if (!token) throw new ApiError(401, 'Authentication required. Please log in.');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Your session is invalid or has expired. Please log in again.');
  }

  const user = await User.findByPk(payload.sub);
  if (!user) throw new ApiError(401, 'Your session is invalid or has expired. Please log in again.');
  req.user = user;
  next();
});

module.exports = { requireAuth, setAuthCookie, clearAuthCookie };
