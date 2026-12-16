const { Sequelize } = require('sequelize');
const env = require('./env');

const sequelize = new Sequelize(env.databaseUrl, {
  dialect: 'postgres',
  logging: false,
  define: { underscored: true },
  pool: { max: 10, min: 0, idle: 10000 },
});

module.exports = sequelize;
