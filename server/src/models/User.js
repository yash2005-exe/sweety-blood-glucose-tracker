const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

class User extends Model {
  // Never leak the password hash through any serialisation path.
  toJSON() {
    const { passwordHash, ...safe } = this.get();
    return safe;
  }
}

User.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    passwordHash: { type: DataTypes.STRING(255), allowNull: false, field: 'password_hash' },
  },
  { sequelize, modelName: 'User', tableName: 'users', underscored: true }
);

module.exports = User;
