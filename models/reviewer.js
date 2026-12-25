"use strict";

module.exports = (sequelize, DataTypes) => {
  const Reviewer = sequelize.define(
    "Reviewer",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      universitas_id: { type: DataTypes.INTEGER, allowNull: false },
      kategori_id: { type: DataTypes.INTEGER, allowNull: false },
      nama: { type: DataTypes.STRING(100), allowNull: false },
      nidn: { type: DataTypes.CHAR(10), allowNull: false },
      email: { type: DataTypes.STRING(100), allowNull: false },
      password_hash: { type: DataTypes.STRING(255), allowNull: false }
    },
    {
      tableName: "reviewer",
      timestamps: false,
      indexes: [
        { name: "uq_reviewer_email", unique: true, fields: ["email"] },
        { name: "uq_reviewer_nidn", unique: true, fields: ["nidn"] },
        { name: "idx_reviewer_universitas", fields: ["universitas_id"] },
        { name: "idx_reviewer_kategori", fields: ["kategori_id"] }
      ]
    }
  );

  Reviewer.associate = (models) => {
    Reviewer.belongsTo(models.Universitas, {
      foreignKey: "universitas_id",
      as: "universitas",
      onUpdate: "CASCADE",
      onDelete: "RESTRICT"
    });
    // kategori_id pada reviewer adalah bidang keahliannya.
    Reviewer.belongsTo(models.Kategori, {
      foreignKey: "kategori_id",
      as: "keahlian",
      onUpdate: "CASCADE",
      onDelete: "RESTRICT"
    });
    Reviewer.hasMany(models.Karya, { foreignKey: "reviewer_id", as: "karya", onUpdate: "CASCADE", onDelete: "RESTRICT" });
    Reviewer.hasMany(models.RefreshToken, { foreignKey: "reviewer_id", as: "refreshTokens", onDelete: "CASCADE" });
  };

  return Reviewer;
};