"use strict";

module.exports = (sequelize, DataTypes) => {
  const Universitas = sequelize.define(
    "Universitas",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      kode_pt: { type: DataTypes.CHAR(6), allowNull: false },
      nama: { type: DataTypes.STRING(150), allowNull: false },
      singkatan: { type: DataTypes.STRING(20), allowNull: false },
      kota: { type: DataTypes.STRING(50), allowNull: false }
    },
    {
      tableName: "universitas",
      timestamps: false,
      indexes: [
        { name: "uq_universitas_kode_pt", unique: true, fields: ["kode_pt"] },
        { name: "uq_universitas_nama", unique: true, fields: ["nama"] }
      ]
    }
  );

  Universitas.associate = (models) => {
    // Universitas yang masih punya mahasiswa/reviewer tidak boleh dihapus.
    const tolakHapus = { onUpdate: "CASCADE", onDelete: "RESTRICT" };

    Universitas.hasMany(models.User, { foreignKey: "universitas_id", as: "mahasiswa", ...tolakHapus });
    Universitas.hasMany(models.Reviewer, { foreignKey: "universitas_id", as: "reviewer", ...tolakHapus });
  };

  return Universitas;
};