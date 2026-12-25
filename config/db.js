const db = require("../models");

/**
 * Menghubungkan Sequelize ke PostgreSQL lalu menyesuaikan tabel dengan model.
 * Jika gagal, error dilempar ke pemanggil (middleware di index.js) agar dibalas
 * 500 dalam format JSON, bukan mematikan proses seperti process.exit().
 */
async function connectDatabase() {
  await db.sequelize.authenticate();
  console.log("Database connected successfully");

  await db.sequelize.sync({ alter: true });
  console.log("Database synchronized");
}

module.exports = connectDatabase;