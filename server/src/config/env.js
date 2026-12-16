const path = require('path');
const dotenv = require('dotenv');

// Load the repo-root .env first, then an optional server/.env.
dotenv.config({ path: path.resolve(__dirname, '../../../.env'), quiet: true });
dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const isTest = nodeEnv === 'test';
const isProduction = nodeEnv === 'production';

// Tests ALWAYS use TEST_DATABASE_URL and refuse to touch any other database.
const databaseUrl = isTest ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    isTest ? 'TEST_DATABASE_URL is not set.' : 'DATABASE_URL is not set. Copy .env.example to .env.'
  );
}
if (isTest && !/_test(\?.*)?$/.test(databaseUrl)) {
  throw new Error('Refusing to run tests: TEST_DATABASE_URL must point to a database whose name ends in "_test".');
}

const jwtSecret = process.env.JWT_SECRET || (isTest ? 'test-only-secret-not-for-production-use' : '');
if (!jwtSecret || (isProduction && jwtSecret.length < 32)) {
  throw new Error('JWT_SECRET must be set (at least 32 characters in production).');
}

module.exports = {
  nodeEnv,
  isTest,
  isProduction,
  port: Number(process.env.PORT) || 4000,
  databaseUrl,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: 'sweety_token',
  cookieMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProduction,
  cookieSameSite: process.env.COOKIE_SAMESITE || 'lax',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  bcryptRounds: isTest ? 4 : Number(process.env.BCRYPT_ROUNDS) || 12,
};
