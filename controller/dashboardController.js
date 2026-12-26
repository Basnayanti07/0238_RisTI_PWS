const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");

/**
 * GET /api/admin/stats   (admin)
 * Ringkasan Dashboard admin (SRS REQ-42, REQ-43): jumlah universitas, reviewer, mahasiswa,
 * dan jumlah karya per status. Dihitung ulang setiap kali Dashboard dibuka.
 */
const stats = async (req, res) => {
  try {
    const [universitas, reviewer, mahasiswa, perStatus] = await Promise.all([
      db.Universitas.count(),
      db.Reviewer.count(),
      db.User.count({ where: { role: "mahasiswa" } }),
      db.Karya.count({ group: ["status"] })
    ]);

    const karya = { Menunggu: 0, Disetujui: 0, Ditolak: 0 };
    perStatus.forEach((baris) => {
      karya[baris.status] = Number(baris.count);
    });

    return sukses(res, 200, "Ringkasan dashboard", { universitas, reviewer, mahasiswa, karya });
  } catch (error) {
    console.error("dashboard.stats:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { stats };