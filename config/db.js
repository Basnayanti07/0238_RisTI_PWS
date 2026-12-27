const db = require("../models");

/**
 * Menghubungkan Sequelize ke PostgreSQL.
 *
 * Penyesuaian tabel (sync alter) hanya dijalankan:
 * - di development (laptop), atau
 * - saat dipanggil dengan { sync: true }, yaitu oleh seeder (npm run seed).
 *
 * Di production (Vercel) tabel TIDAK disesuaikan pada setiap cold start, karena beberapa
 * instance bisa menyala bersamaan lalu menjalankan ALTER TABLE yang saling bertabrakan
 * ("Unknown constraint error"). Tabel online dibuat sekali lewat seeder.
 *
 * Jika gagal, error dilempar ke pemanggil (middleware di index.js) agar dibalas
 * 500 dalam format JSON, bukan mematikan proses seperti process.exit().
 */
async function connectDatabase(options = {}) {
  await db.sequelize.authenticate();
  console.log("Database connected successfully");

  const perluSync = options.sync ?? process.env.NODE_ENV !== "production";
  if (perluSync) {
    await db.sequelize.sync({ alter: true });
    console.log("Database synchronized");
  }
}

module.exports = connectDatabase;