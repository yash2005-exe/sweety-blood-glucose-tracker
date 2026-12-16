const app = require('./app');
const env = require('./config/env');
const { sequelize } = require('./models');

async function start() {
  await sequelize.authenticate();
  const server = app.listen(env.port, () => {
    console.log(`Sweety API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = () => server.close(() => sequelize.close().then(() => process.exit(0)));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
