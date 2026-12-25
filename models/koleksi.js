"use strict";

module.exports = (sequelize, DataTypes) => {
  // Karya yang disimpan mahasiswa ke koleksinya, beserta catatan pribadi.
  const Koleksi = sequelize.define(
    "Koleksi",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: { type: DataTypes.INTEGER, allowNull: false },
      karya_id: { type: DataTypes.INTEGER, allowNull: false },
      catatan: { type: DataTypes.TEXT, allowNull: true }
    },
    {
      tableName: "koleksi",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: false,
      indexes: [
        { name: "uq_koleksi_user_karya", unique: true, fields: ["user_id", "karya_id"] },
        { name: "idx_koleksi_karya", fields: ["karya_id"] }
      ]
    }
  );

  Koleksi.associate = (models) => {
    Koleksi.belongsTo(models.User, {
      foreignKey: "user_id",
      as: "pengguna",
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    });
    Koleksi.belongsTo(models.Karya, {
      foreignKey: "karya_id",
      as: "karya",
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    });
  };

  return Koleksi;
};