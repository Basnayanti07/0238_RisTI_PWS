const { Op } = require("sequelize");
const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");
const { teks, hanyaAngka, idDariParam } = require("../helpers/validasi");

/**
 * Koleksi pribadi mahasiswa: karya Disetujui yang disimpan sebagai referensi
 * beserta catatan pribadi (SRS 3.8, REQ-30..33, BR-05).
 */

/** Batas panjang catatan pribadi. */
const MAKS_CATATAN = 1000;

/**
 * Koleksi milik mahasiswa yang sedang login.
 * 404 bila tidak ada, 403 bila milik mahasiswa lain.
 */
async function koleksiMilik(req, res) {
  const id = idDariParam(req.params.id);
  const koleksi = id && (await db.Koleksi.findByPk(id));
  if (!koleksi) {
    gagal(res, 404, "Koleksi tidak ditemukan");
    return null;
  }
  if (koleksi.user_id !== req.user.id) {
    gagal(res, 403, "Anda hanya dapat mengelola koleksi milik sendiri");
    return null;
  }
  return koleksi;
}

/**
 * GET /api/koleksi?q=   (mahasiswa)
 * Daftar koleksi berisi judul, penulis, universitas, tahun, dan catatan; dicari berdasarkan judul (REQ-31, REQ-33).
 */
const index = async (req, res) => {
  try {
    const q = teks(req.query.q);
    const koleksi = await db.Koleksi.findAll({
      where: {
        user_id: req.user.id,
        ...(q ? { "$karya.judul$": { [Op.iLike]: `%${q}%` } } : {})
      },
      include: [
        {
          model: db.Karya,
          as: "karya",
          attributes: ["judul", "tahun", "status"],
          include: [
            { model: db.JenisKarya, as: "jenis", attributes: ["nama"] },
            { model: db.Kategori, as: "kategori", attributes: ["nama"] },
            {
              model: db.User,
              as: "penulis",
              attributes: ["nama"],
              include: [{ model: db.Universitas, as: "universitas", attributes: ["singkatan"] }]
            }
          ]
        }
      ],
      order: [["created_at", "DESC"], ["id", "DESC"]]
    });

    const data = koleksi.map((ko) => ({
      id: ko.id,
      karya_id: ko.karya_id,
      catatan: ko.catatan || "",
      created_at: ko.created_at,
      judul: ko.karya.judul,
      tahun: ko.karya.tahun,
      status: ko.karya.status,
      jenis: ko.karya.jenis.nama,
      kategori: ko.karya.kategori.nama,
      penulis: ko.karya.penulis.nama,
      universitas: ko.karya.penulis.universitas.singkatan
    }));
    return sukses(res, 200, "Daftar koleksi", data);
  } catch (error) {
    console.error("koleksi.index:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * POST /api/koleksi   (mahasiswa)   Body: { "karya_id": 5 }
 * Menyimpan karya dengan catatan kosong (REQ-30). BR-05: satu karya hanya sekali per mahasiswa.
 */
const store = async (req, res) => {
  try {
    const karyaId = teks(req.body.karya_id);
    if (!karyaId || !hanyaAngka(karyaId)) {
      return gagal(res, 422, "Karya wajib dipilih");
    }

    // Hanya karya Disetujui yang tampil bagi mahasiswa, jadi hanya itu yang dapat disimpan.
    const karya = await db.Karya.findOne({ where: { id: Number(karyaId), status: "Disetujui" } });
    if (!karya) {
      return gagal(res, 404, "Karya tidak ditemukan");
    }

    if (await db.Koleksi.findOne({ where: { user_id: req.user.id, karya_id: karya.id } })) {
      return gagal(res, 409, "Karya sudah ada di koleksi");
    }

    const koleksi = await db.Koleksi.create({ user_id: req.user.id, karya_id: karya.id, catatan: null });
    return sukses(res, 201, "Karya disimpan ke koleksi", { id: koleksi.id, karya_id: koleksi.karya_id, catatan: "" });
  } catch (error) {
    // Dua klik bersamaan tetap ditolak oleh UNIQUE (user_id, karya_id) di database.
    if (error.name === "SequelizeUniqueConstraintError") {
      return gagal(res, 409, "Karya sudah ada di koleksi");
    }
    console.error("koleksi.store:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * PUT /api/koleksi/:id   (mahasiswa pemilik)   Body: { "catatan": "..." }
 * Mengubah catatan pribadi (REQ-32). Catatan boleh dikosongkan.
 */
const update = async (req, res) => {
  try {
    const koleksi = await koleksiMilik(req, res);
    if (!koleksi) return;

    const catatan = teks(req.body.catatan);
    if (catatan.length > MAKS_CATATAN) {
      return gagal(res, 422, `Catatan maksimal ${MAKS_CATATAN} karakter`);
    }

    await koleksi.update({ catatan: catatan || null });
    return sukses(res, 200, "Catatan disimpan", { id: koleksi.id, catatan });
  } catch (error) {
    console.error("koleksi.update:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** DELETE /api/koleksi/:id   (mahasiswa pemilik)   (REQ-30, REQ-32) */
const destroy = async (req, res) => {
  try {
    const koleksi = await koleksiMilik(req, res);
    if (!koleksi) return;

    await koleksi.destroy();
    return sukses(res, 200, "Karya dihapus dari koleksi");
  } catch (error) {
    console.error("koleksi.destroy:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { index, store, update, destroy };