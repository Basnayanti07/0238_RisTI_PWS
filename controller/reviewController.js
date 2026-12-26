const { Op } = require("sequelize");
const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");
const { teks, idDariParam } = require("../helpers/validasi");

/**
 * Review karya oleh reviewer (SRS 3.10). Berbeda dengan reviewerController (admin mengelola akun reviewer).
 *
 * Double blind (BR-13): respons di sini tidak pernah memuat nama, NIM, maupun universitas penulis.
 * Reviewer hanya dapat melihat dan mereview karya yang ditugaskan kepadanya (REQ-41).
 */
const STATUS = ["Menunggu", "Disetujui", "Ditolak"];

/** Alasan penolakan minimal 10 karakter (REQ-40). */
const MIN_ALASAN = 10;

/**
 * GET /api/review/karya?status=&q=   (reviewer)
 * Karya yang ditugaskan kepada reviewer, jumlah per status untuk label tab, dan pencarian judul (REQ-37).
 * Respons: { jumlah: { Menunggu, Disetujui, Ditolak }, karya: [...] }
 */
const index = async (req, res) => {
  try {
    const status = teks(req.query.status);
    if (status && !STATUS.includes(status)) {
      return gagal(res, 422, "Status harus Menunggu, Disetujui, atau Ditolak");
    }

    const where = { reviewer_id: req.user.id };
    const q = teks(req.query.q);
    if (q) where.judul = { [Op.iLike]: `%${q}%` };

    // Jumlah per status dihitung sebelum filter status diterapkan.
    const jumlah = { Menunggu: 0, Disetujui: 0, Ditolak: 0 };
    const hitung = await db.Karya.count({ where, group: ["status"] });
    hitung.forEach((baris) => {
      jumlah[baris.status] = Number(baris.count);
    });

    if (status) where.status = status;

    // Kolom penulis sengaja tidak diambil (double blind).
    const karya = await db.Karya.findAll({
      attributes: ["id", "judul", "abstrak", "tahun", "status", "alasan_penolakan", "kategori_id", "jenis_id", "created_at", "updated_at"],
      include: [
        { model: db.Kategori, as: "kategori", attributes: ["nama"] },
        { model: db.JenisKarya, as: "jenis", attributes: ["nama"] }
      ],
      where,
      order: [
        [db.sequelize.literal(`("Karya"."status" = 'Menunggu')`), "DESC"],
        ["updated_at", "DESC"],
        ["id", "DESC"]
      ]
    });

    const data = karya.map((k) => ({
      id: k.id,
      judul: k.judul,
      abstrak: k.abstrak,
      tahun: k.tahun,
      status: k.status,
      alasan_penolakan: k.alasan_penolakan,
      kategori_id: k.kategori_id,
      kategori: k.kategori.nama,
      jenis_id: k.jenis_id,
      jenis: k.jenis.nama,
      created_at: k.created_at,
      updated_at: k.updated_at
    }));

    return sukses(res, 200, "Daftar karya untuk direview", { jumlah, karya: data });
  } catch (error) {
    console.error("review.index:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * PATCH /api/review/karya/:id/status   (reviewer)
 * Body: { "status": "Disetujui" } atau { "status": "Ditolak", "alasan": "..." }
 * REQ-39: Setujui menghapus alasan lama. REQ-40: Tolak wajib beralasan minimal 10 karakter.
 * REQ-41: karya yang tidak ditugaskan kepada reviewer ini ditolak (403).
 */
const ubahStatus = async (req, res) => {
  try {
    const status = teks(req.body.status);
    const alasan = teks(req.body.alasan);

    if (!["Disetujui", "Ditolak"].includes(status)) {
      return gagal(res, 422, "Status harus Disetujui atau Ditolak");
    }
    if (status === "Ditolak" && alasan.length < MIN_ALASAN) {
      return gagal(res, 422, `Alasan penolakan minimal ${MIN_ALASAN} karakter`);
    }

    const id = idDariParam(req.params.id);
    const karya = id && (await db.Karya.findByPk(id));
    if (!karya) {
      return gagal(res, 404, "Karya tidak ditemukan");
    }
    if (karya.reviewer_id !== req.user.id) {
      return gagal(res, 403, "Karya ini tidak ditugaskan kepada Anda");
    }

    await karya.update({ status, alasan_penolakan: status === "Ditolak" ? alasan : null });

    return sukses(
      res,
      200,
      status === "Disetujui" ? "Karya disetujui" : "Karya ditolak dan alasan dikirim ke penulis",
      { id: karya.id, status: karya.status }
    );
  } catch (error) {
    console.error("review.ubahStatus:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { index, ubahStatus };