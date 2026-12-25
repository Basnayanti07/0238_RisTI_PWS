"use strict";

module.exports = (sequelize, DataTypes) => {
  const Karya = sequelize.define(
    "Karya",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: { type: DataTypes.INTEGER, allowNull: false },
      reviewer_id: { type: DataTypes.INTEGER, allowNull: false },
      kategori_id: { type: DataTypes.INTEGER, allowNull: false },
      jenis_id: { type: DataTypes.INTEGER, allowNull: false },
      judul: { type: DataTypes.STRING(255), allowNull: false },
      abstrak: { type: DataTypes.TEXT, allowNull: false },
      tahun: { type: DataTypes.INTEGER, allowNull: false },
      berkas: { type: DataTypes.STRING(255), allowNull: false },
      status: {
        type: DataTypes.ENUM("Menunggu", "Disetujui", "Ditolak"),
        allowNull: false,
        defaultValue: "Menunggu"
      },
      alasan_penolakan: { type: DataTypes.TEXT, allowNull: true }
    },
    {
      tableName: "karya",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      indexes: [
        { name: "idx_karya_user", fields: ["user_id"] },
        { name: "idx_karya_reviewer_status", fields: ["reviewer_id", "status"] },
        { name: "idx_karya_status_created", fields: ["status", "created_at"] },
        { name: "idx_karya_kategori", fields: ["kategori_id"] },
        { name: "idx_karya_jenis", fields: ["jenis_id"] }
      ]
    }
  );

  Karya.associate = (models) => {
    const relasiWajib = { onUpdate: "CASCADE", onDelete: "RESTRICT" };

    Karya.belongsTo(models.User, { foreignKey: "user_id", as: "penulis", ...relasiWajib });
    Karya.belongsTo(models.Reviewer, { foreignKey: "reviewer_id", as: "reviewer", ...relasiWajib });
    Karya.belongsTo(models.Kategori, { foreignKey: "kategori_id", as: "kategori", ...relasiWajib });
    Karya.belongsTo(models.JenisKarya, { foreignKey: "jenis_id", as: "jenis", ...relasiWajib });
    Karya.hasMany(models.Koleksi, { foreignKey: "karya_id", as: "koleksi", onUpdate: "CASCADE", onDelete: "CASCADE" });
    Karya.hasOne(models.KaryaPilihan, { foreignKey: "karya_id", as: "pilihan", onUpdate: "CASCADE", onDelete: "CASCADE" });
  };

  return Karya;
};