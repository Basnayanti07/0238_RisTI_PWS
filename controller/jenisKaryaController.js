const { Op, literal } = require("sequelize");
const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");
const { teks, idDariParam } = require("../helpers/validasi");

/**
 * Jenis karya (misalnya Skripsi, Jurnal, Laporan KP).
 * Daftar bisa dibaca semua peran yang sudah login (SRS 4.4); tambah, ubah, dan hapus hanya admin.
 */

/** Validasi nama jenis karya. Mengembalikan pesan error, atau null jika valid. */
async function validasiNama(nama, kecualiId = null) {
  if (!nama) return { status: 422, pesan: "Nama jenis karya wajib diisi" };
  if (nama.length > 30) return { status: 422, pesan: "Nama jenis karya maksimal 30 karakter" };

  const bukanDiriSendiri = kecualiId ? { id: { [Op.ne]: kecualiId } } : {};
  if (await db.JenisKarya.findOne({ where: { nama: { [Op.iLike]: nama }, ...bukanDiriSendiri } })) {
    return { status: 409, pesan: "Nama jenis karya sudah ada" };
  }
  return null;
}

/**
 * GET /api/jenis-karya?q=   (semua peran)
 * Untuk admin ditambah jumlah karya yang memakai jenis tersebut.
 */
const index = async (req, res) => {
  try {
    const q = teks(req.query.q);
    const attributes = ["id", "nama"];

    if (req.user.role === "admin") {
      attributes.push(
        [literal('(SELECT COUNT(*) FROM karya k WHERE k.jenis_id = "JenisKarya"."id")::int'), "jumlah_karya"]
      );
    }

    const jenisKarya = await db.JenisKarya.findAll({
      attributes,
      where: q ? { nama: { [Op.iLike]: `%${q}%` } } : {},
      order: [["nama", "ASC"]]
    });
    return sukses(res, 200, "Daftar jenis karya", jenisKarya);
  } catch (error) {
    console.error("jenisKarya.index:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** GET /api/jenis-karya/:id   (semua peran) */
const show = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const jenisKarya = id && (await db.JenisKarya.findByPk(id));
    if (!jenisKarya) {
      return gagal(res, 404, "Jenis karya tidak ditemukan");
    }
    return sukses(res, 200, "Detail jenis karya", jenisKarya);
  } catch (error) {
    console.error("jenisKarya.show:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** POST /api/jenis-karya   (admin)   Body: nama */
const store = async (req, res) => {
  try {
    const nama = teks(req.body.nama);
    const salah = await validasiNama(nama);
    if (salah) return gagal(res, salah.status, salah.pesan);

    const jenisKarya = await db.JenisKarya.create({ nama });
    return sukses(res, 201, "Jenis karya ditambahkan", jenisKarya);
  } catch (error) {
    console.error("jenisKarya.store:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** PUT /api/jenis-karya/:id   (admin)   Body: nama */
const update = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const jenisKarya = id && (await db.JenisKarya.findByPk(id));
    if (!jenisKarya) {
      return gagal(res, 404, "Jenis karya tidak ditemukan");
    }

    const nama = teks(req.body.nama);
    const salah = await validasiNama(nama, id);
    if (salah) return gagal(res, salah.status, salah.pesan);

    await jenisKarya.update({ nama });
    return sukses(res, 200, "Jenis karya diperbarui", jenisKarya);
  } catch (error) {
    console.error("jenisKarya.update:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * DELETE /api/jenis-karya/:id   (admin)
 * BR-10: jenis karya yang masih dipakai karya tidak boleh dihapus.
 */
const destroy = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const jenisKarya = id && (await db.JenisKarya.findByPk(id));
    if (!jenisKarya) {
      return gagal(res, 404, "Jenis karya tidak ditemukan");
    }

    if ((await db.Karya.count({ where: { jenis_id: id } })) > 0) {
      return gagal(res, 409, "Jenis karya masih dipakai karya");
    }

    await jenisKarya.destroy();
    return sukses(res, 200, "Jenis karya dihapus");
  } catch (error) {
    console.error("jenisKarya.destroy:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { index, show, store, update, destroy };