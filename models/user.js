"use strict";

module.exports = (sequelize, DataTypes) => {
  // Akun mahasiswa dan admin. Reviewer disimpan di tabel terpisah.
  const User = sequelize.define(
    "User",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      universitas_id: { type: DataTypes.INTEGER, allowNull: true },
      nama: { type: DataTypes.STRING(100), allowNull: false },
      nim: { type: DataTypes.STRING(11), allowNull: true },
      email: { type: DataTypes.STRING(100), allowNull: false },
      password_hash: { type: DataTypes.STRING(255), allowNull: false },
      role: {
        type: DataTypes.ENUM("mahasiswa", "admin"),
        allowNull: false,
        defaultValue: "mahasiswa"
      }
    },
    {
      tableName: "users",
      timestamps: false,
      indexes: [
        { name: "uq_users_email", unique: true, fields: ["email"] },
        { name: "uq_users_nim", unique: true, fields: ["nim"] },
        { name: "idx_users_universitas", fields: ["universitas_id"] }
      ]
    }
  );

  User.associate = (models) => {
    User.belongsTo(models.Universitas, {
      foreignKey: "universitas_id",
      as: "universitas",
      onUpdate: "CASCADE",
      onDelete: "RESTRICT"
    });
    User.hasMany(models.Karya, { foreignKey: "user_id", as: "karya", onUpdate: "CASCADE", onDelete: "RESTRICT" });
    User.hasMany(models.Koleksi, { foreignKey: "user_id", as: "koleksi", onUpdate: "CASCADE", onDelete: "CASCADE" });
    User.hasMany(models.RefreshToken, { foreignKey: "user_id", as: "refreshTokens", onDelete: "CASCADE" });
  };

  return User;
};