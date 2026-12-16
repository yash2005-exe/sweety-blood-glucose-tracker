const path = require('path');
const { Umzug, SequelizeStorage } = require('umzug');
const sequelize = require('../config/database');

const umzug = new Umzug({
  migrations: { glob: path.join(__dirname, 'migrations', '*.js').replace(/\\/g, '/') },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize, tableName: 'schema_migrations' }),
  logger: process.env.NODE_ENV === 'test' ? undefined : console,
});

async function main() {
  const command = process.argv[2] || 'up';
  if (command === 'up') await umzug.up();
  else if (command === 'down') await umzug.down();
  else if (command === 'status') {
    const executed = (await umzug.executed()).map((m) => m.name);
    const pending = (await umzug.pending()).map((m) => m.name);
    console.log({ executed, pending });
  } else throw new Error(`Unknown command "${command}". Use up | down | status.`);
}

if (require.main === module) {
  main()
    .then(() => sequelize.close())
    .catch(async (err) => {
      console.error(err);
      await sequelize.close();
      process.exit(1);
    });
}

module.exports = { umzug };
