// Creates the isolated test database if needed and applies migrations to it.
// Safety: config/env.js refuses any TEST_DATABASE_URL whose name doesn't end in "_test".
module.exports = async () => {
  process.env.NODE_ENV = 'test';
  const { Client } = require('pg');
  const env = require('../src/config/env');

  const url = new URL(env.databaseUrl);
  const dbName = decodeURIComponent(url.pathname.slice(1));
  const admin = new URL(env.databaseUrl);
  admin.pathname = '/postgres';

  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (!exists.rowCount) await client.query(`CREATE DATABASE "${dbName.replace(/"/g, '')}"`);
  await client.end();

  const { umzug } = require('../src/db/migrate');
  await umzug.up();
  await require('../src/config/database').close();
};
