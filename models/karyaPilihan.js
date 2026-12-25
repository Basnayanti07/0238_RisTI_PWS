"use strict";

module.exports = (sequelize, DataTypes) => {
  // Banner karya pilihan di beranda, dikelola admin.
  const KaryaPilihan = sequelize.define(
    "KaryaPilihan",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      karya_id: { type: DataTypes.INTEGER, allowNull: false },
      label: { type: DataTypes.STRING(50), allowNull: false },
      warna: { type: DataTypes.STRING(7), allowNull: false }
    },
    {
      tableName: "karya_pilihan",
      timestamps: false,
      indexes: [{ name: "uq_karya_pilihan_karya", unique: true, fields: ["karya_id"] }]
    }
  );

  KaryaPilihan.associate = (models) => {
    KaryaPilihan.belongsTo(models.Karya, {
      foreignKey: "karya_id",
      as: "karya",
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    });
  };

  return KaryaPilihan;
};