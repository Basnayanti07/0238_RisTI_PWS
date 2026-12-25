"use strict";

module.exports = (sequelize, DataTypes) => {
  const JenisKarya = sequelize.define(
    "JenisKarya",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nama: { type: DataTypes.STRING(30), allowNull: false }
    },
    {
      tableName: "jenis_karya",
      timestamps: false,
      indexes: [{ name: "uq_jenis_karya_nama", unique: true, fields: ["nama"] }]
    }
  );

  JenisKarya.associate = (models) => {
    JenisKarya.hasMany(models.Karya, { foreignKey: "jenis_id", as: "karya", onUpdate: "CASCADE", onDelete: "RESTRICT" });
  };

  return JenisKarya;
};