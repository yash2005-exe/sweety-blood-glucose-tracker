const bcrypt = require('bcrypt');
const { UniqueConstraintError } = require('sequelize');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

// Compared against when the email is unknown so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', env.bcryptRounds);

async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  try {
    return await User.create({ name, email, passwordHash });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      throw new ApiError(409, 'An account with this email already exists.', {
        email: 'An account with this email already exists.',
      });
    }
    throw err;
  }
}

async function login({ email, password }) {
  const user = await User.findOne({ where: { email } });
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, 'Invalid email or password.');
  return user;
}

module.exports = { register, login };
