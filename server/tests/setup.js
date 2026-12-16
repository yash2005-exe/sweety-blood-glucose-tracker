const { sequelize } = require('../src/models');

// Every test starts from an empty (test) database.
beforeEach(async () => {
  await sequelize.query('TRUNCATE TABLE readings, users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await sequelize.close();
});
