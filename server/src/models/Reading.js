const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const { SLOT_VALUES } = require('../utils/slots');

class Reading extends Model {}

Reading.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
    // DATEONLY maps to a Postgres DATE and is exchanged as a 'YYYY-MM-DD' string: no timezone drift.
    date: { type: DataTypes.DATEONLY, allowNull: false },
    slot: { type: DataTypes.STRING(20), allowNull: false, validate: { isIn: [SLOT_VALUES] } },
    value: { type: DataTypes.INTEGER, allowNull: false },
  },
  { sequelize, modelName: 'Reading', tableName: 'readings', underscored: true }
);

module.exports = Reading;
