"use strict";

module.exports = (sequelize, DataTypes) => {
  // Refresh token disimpan dalam bentuk hash. Pemiliknya tepat satu:
  // mahasiswa/admin (user_id) atau reviewer (reviewer_id).
  const RefreshToken = sequelize.define(
    "RefreshToken",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: { type: DataTypes.INTEGER, allowNull: true },
      reviewer_id: { type: DataTypes.INTEGER, allowNull: true },
      token_hash: { type: DataTypes.STRING(255), allowNull: false },
      expires_at: { type: DataTypes.DATE, allowNull: false }
    },
    {
      tableName: "refresh_tokens",
      timestamps: false,
      indexes: [
        { name: "uq_refresh_tokens_hash", unique: true, fields: ["token_hash"] },
        { name: "idx_refresh_tokens_user", fields: ["user_id"] },
        { name: "idx_refresh_tokens_reviewer", fields: ["reviewer_id"] }
      ],
      validate: {
        pemilikTepatSatu() {
          if ((this.user_id == null) === (this.reviewer_id == null)) {
            throw new Error("Refresh token harus dimiliki tepat satu akun");
          }
        }
      }
    }
  );

  RefreshToken.associate = (models) => {
    RefreshToken.belongsTo(models.User, { foreignKey: "user_id", as: "user", onDelete: "CASCADE" });
    RefreshToken.belongsTo(models.Reviewer, { foreignKey: "reviewer_id", as: "reviewer", onDelete: "CASCADE" });
  };

  return RefreshToken;
};