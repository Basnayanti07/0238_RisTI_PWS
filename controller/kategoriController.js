const { Op, literal } = require("sequelize");
const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");
const { teks, idDariParam } = require("../helpers/validasi");

/**
 * Kategori karya, sekaligus bidang keahlian reviewer.
 * Daftar bisa dibaca semua peran yang sudah login (SRS 4.4); tambah, ubah, dan hapus hanya admin.
 */

/** Validasi nama kategori. Mengembalikan pesan error, atau null jika valid. */
async function validasiNama(nama, kecualiId = null) {
  if (!nama) return { status: 422, pesan: "Nama kategori wajib diisi" };
  if (nama.length > 50) return { status: 422, pesan: "Nama kategori maksimal 50 karakter" };

  const bukanDiriSendiri = kecualiId ? { id: { [Op.ne]: kecualiId } } : {};
  if (await db.Kategori.findOne({ where: { nama: { [Op.iLike]: nama }, ...bukanDiriSendiri } })) {
    return { status: 409, pesan: "Nama kategori sudah ada" };
  }
  return null;
}

/**
 * GET /api/kategori?q=   (semua peran)
 * Untuk admin ditambah jumlah karya dan jumlah reviewer yang memakai kategori tersebut.
 */
const index = async (req, res) => {
  try {
    const q = teks(req.query.q);
    const attributes = ["id", "nama"];

    if (req.user.role === "admin") {
      attributes.push(
        [literal('(SELECT COUNT(*) FROM karya k WHERE k.kategori_id = "Kategori"."id")::int'), "jumlah_karya"],
        [literal('(SELECT COUNT(*) FROM reviewer r WHERE r.kategori_id = "Kategori"."id")::int'), "jumlah_reviewer"]
      );
    }

    const kategori = await db.Kategori.findAll({
      attributes,
      where: q ? { nama: { [Op.iLike]: `%${q}%` } } : {},
      order: [["nama", "ASC"]]
    });
    return sukses(res, 200, "Daftar kategori", kategori);
  } catch (error) {
    console.error("kategori.index:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** GET /api/kategori/:id   (semua peran) */
const show = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const kategori = id && (await db.Kategori.findByPk(id));
    if (!kategori) {
      return gagal(res, 404, "Kategori tidak ditemukan");
    }
    return sukses(res, 200, "Detail kategori", kategori);
  } catch (error) {
    console.error("kategori.show:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** POST /api/kategori   (admin)   Body: nama */
const store = async (req, res) => {
  try {
    const nama = teks(req.body.nama);
    const salah = await validasiNama(nama);
    if (salah) return gagal(res, salah.status, salah.pesan);

    const kategori = await db.Kategori.create({ nama });
    return sukses(res, 201, "Kategori ditambahkan", kategori);
  } catch (error) {
    console.error("kategori.store:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** PUT /api/kategori/:id   (admin)   Body: nama */
const update = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const kategori = id && (await db.Kategori.findByPk(id));
    if (!kategori) {
      return gagal(res, 404, "Kategori tidak ditemukan");
    }

    const nama = teks(req.body.nama);
    const salah = await validasiNama(nama, id);
    if (salah) return gagal(res, salah.status, salah.pesan);

    await kategori.update({ nama });
    return sukses(res, 200, "Kategori diperbarui", kategori);
  } catch (error) {
    console.error("kategori.update:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * DELETE /api/kategori/:id   (admin)
 * BR-10: kategori yang masih dipakai karya atau menjadi keahlian reviewer tidak boleh dihapus.
 */
const destroy = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const kategori = id && (await db.Kategori.findByPk(id));
    if (!kategori) {
      return gagal(res, 404, "Kategori tidak ditemukan");
    }

    const dipakai =
      (await db.Karya.count({ where: { kategori_id: id } })) +
      (await db.Reviewer.count({ where: { kategori_id: id } }));
    if (dipakai > 0) {
      return gagal(res, 409, "Kategori masih dipakai karya atau menjadi keahlian reviewer");
    }

    await kategori.destroy();
    return sukses(res, 200, "Kategori dihapus");
  } catch (error) {
    console.error("kategori.destroy:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { index, show, store, update, destroy };