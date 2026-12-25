"use strict";

module.exports = (sequelize, DataTypes) => {
  const Kategori = sequelize.define(
    "Kategori",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nama: { type: DataTypes.STRING(50), allowNull: false }
    },
    {
      tableName: "kategori",
      timestamps: false,
      indexes: [{ name: "uq_kategori_nama", unique: true, fields: ["nama"] }]
    }
  );

  Kategori.associate = (models) => {
    const tolakHapus = { onUpdate: "CASCADE", onDelete: "RESTRICT" };

    // Kategori dipakai sebagai kategori karya sekaligus keahlian reviewer.
    Kategori.hasMany(models.Karya, { foreignKey: "kategori_id", as: "karya", ...tolakHapus });
    Kategori.hasMany(models.Reviewer, { foreignKey: "kategori_id", as: "reviewer", ...tolakHapus });
  };

  return Kategori;
};