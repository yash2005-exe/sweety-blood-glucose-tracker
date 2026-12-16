const sequelize = require('../config/database');
const User = require('./User');
const Reading = require('./Reading');

User.hasMany(Reading, { foreignKey: 'userId', onDelete: 'CASCADE' });
Reading.belongsTo(User, { foreignKey: 'userId' });

module.exports = { sequelize, User, Reading };
