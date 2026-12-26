const bcrypt = require("bcrypt");
const { Op, literal } = require("sequelize");
const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");
const { teks, emailValid, hanyaAngka, idDariParam } = require("../helpers/validasi");

/**
 * Akun reviewer dikelola admin (SRS REQ-45..50, BR-01): reviewer tidak bisa mendaftar sendiri.
 * Setiap reviewer punya satu universitas dan satu bidang keahlian (kategori).
 */

/** Data reviewer yang dikirim ke client (tanpa password_hash). */
const ATRIBUT_REVIEWER = [
  "id", "nama", "nidn", "email", "universitas_id", "kategori_id",
  [literal('(SELECT COUNT(*) FROM karya k WHERE k.reviewer_id = "Reviewer"."id")::int'), "jumlah_karya"]
];
const RELASI_REVIEWER = [
  { model: db.Universitas, as: "universitas", attributes: ["id", "nama", "singkatan"] },
  { model: db.Kategori, as: "keahlian", attributes: ["id", "nama"] }
];

/**
 * Validasi body reviewer. Password wajib saat tambah, opsional saat ubah
 * (kosong = password lama tidak diganti).
 */
async function validasiReviewer(body, passwordWajib) {
  const data = {
    nama: teks(body.nama),
    nidn: teks(body.nidn),
    universitas_id: teks(body.universitas_id),
    kategori_id: teks(body.kategori_id),
    email: teks(body.email).toLowerCase()
  };
  const password = body.password === undefined || body.password === null ? "" : String(body.password);

  if (!data.nama || !data.nidn || !data.universitas_id || !data.kategori_id || !data.email || (passwordWajib && !password)) {
    return {
      pesan: passwordWajib
        ? "Nama, NIDN, universitas, keahlian, email, dan password wajib diisi"
        : "Nama, NIDN, universitas, keahlian, dan email wajib diisi"
    };
  }
  if (data.nama.length > 100) return { pesan: "Nama maksimal 100 karakter" };
  if (data.nidn.length !== 10 || !hanyaAngka(data.nidn)) return { pesan: "NIDN harus 10 digit angka" };
  if (!emailValid(data.email)) return { pesan: "Format email tidak valid" };
  if (password && password.length < 8) return { pesan: "Password minimal 8 karakter" };

  if (!hanyaAngka(data.universitas_id) || !(await db.Universitas.findByPk(Number(data.universitas_id)))) {
    return { pesan: "Universitas tidak ditemukan" };
  }
  if (!hanyaAngka(data.kategori_id) || !(await db.Kategori.findByPk(Number(data.kategori_id)))) {
    return { pesan: "Keahlian tidak ditemukan" };
  }

  data.universitas_id = Number(data.universitas_id);
  data.kategori_id = Number(data.kategori_id);
  return { data, password };
}

/** BR-07: email unik di semua akun (users dan reviewer); NIDN unik antar-reviewer. */
async function cekDuplikat(data, kecualiId = null) {
  const bukanDiriSendiri = kecualiId ? { id: { [Op.ne]: kecualiId } } : {};

  const emailDipakai =
    (await db.User.findOne({ where: { email: data.email } })) ||
    (await db.Reviewer.findOne({ where: { email: data.email, ...bukanDiriSendiri } }));
  if (emailDipakai) return "Email sudah dipakai akun lain";

  if (await db.Reviewer.findOne({ where: { nidn: data.nidn, ...bukanDiriSendiri } })) {
    return "NIDN sudah terdaftar";
  }
  return null;
}

/**
 * GET /api/admin/reviewer?q=   (admin)
 * Pencarian pada nama, NIDN, nama universitas, atau singkatan universitas.
 */
const index = async (req, res) => {
  try {
    const q = teks(req.query.q);
    const where = q
      ? {
          [Op.or]: [
            { nama: { [Op.iLike]: `%${q}%` } },
            { nidn: { [Op.iLike]: `%${q}%` } },
            { "$universitas.nama$": { [Op.iLike]: `%${q}%` } },
            { "$universitas.singkatan$": { [Op.iLike]: `%${q}%` } }
          ]
        }
      : {};

    const reviewer = await db.Reviewer.findAll({
      attributes: ATRIBUT_REVIEWER,
      include: RELASI_REVIEWER,
      where,
      order: [["nama", "ASC"]]
    });
    return sukses(res, 200, "Daftar reviewer", reviewer);
  } catch (error) {
    console.error("reviewer.index:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** GET /api/admin/reviewer/:id   (admin) */
const show = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const reviewer = id && (await db.Reviewer.findByPk(id, { attributes: ATRIBUT_REVIEWER, include: RELASI_REVIEWER }));
    if (!reviewer) {
      return gagal(res, 404, "Reviewer tidak ditemukan");
    }
    return sukses(res, 200, "Detail reviewer", reviewer);
  } catch (error) {
    console.error("reviewer.show:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** POST /api/admin/reviewer   (admin)   Body: nama, nidn, universitas_id, kategori_id, email, password */
const store = async (req, res) => {
  try {
    const { data, password, pesan } = await validasiReviewer(req.body, true);
    if (pesan) return gagal(res, 422, pesan);

    const duplikat = await cekDuplikat(data);
    if (duplikat) return gagal(res, 409, duplikat);

    const reviewer = await db.Reviewer.create({ ...data, password_hash: await bcrypt.hash(password, 10) });
    const hasil = await db.Reviewer.findByPk(reviewer.id, { attributes: ATRIBUT_REVIEWER, include: RELASI_REVIEWER });
    return sukses(res, 201, "Reviewer ditambahkan", hasil);
  } catch (error) {
    console.error("reviewer.store:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * PUT /api/admin/reviewer/:id   (admin)
 * Password boleh dikosongkan (tidak diganti). Jika password diganti, semua sesi reviewer
 * tersebut dicabut (refresh token dihapus) sehingga ia harus login ulang dengan password baru.
 */
const update = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const reviewer = id && (await db.Reviewer.findByPk(id));
    if (!reviewer) {
      return gagal(res, 404, "Reviewer tidak ditemukan");
    }

    const { data, password, pesan } = await validasiReviewer(req.body, false);
    if (pesan) return gagal(res, 422, pesan);

    const duplikat = await cekDuplikat(data, id);
    if (duplikat) return gagal(res, 409, duplikat);

    if (password) {
      data.password_hash = await bcrypt.hash(password, 10);
    }
    await reviewer.update(data);

    if (password) {
      await db.RefreshToken.destroy({ where: { reviewer_id: id } });
    }

    const hasil = await db.Reviewer.findByPk(id, { attributes: ATRIBUT_REVIEWER, include: RELASI_REVIEWER });
    return sukses(res, 200, "Reviewer diperbarui", hasil);
  } catch (error) {
    console.error("reviewer.update:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * DELETE /api/admin/reviewer/:id   (admin)
 * BR-10: reviewer yang masih memiliki karya tidak boleh dihapus.
 */
const destroy = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const reviewer = id && (await db.Reviewer.findByPk(id));
    if (!reviewer) {
      return gagal(res, 404, "Reviewer tidak ditemukan");
    }

    if ((await db.Karya.count({ where: { reviewer_id: id } })) > 0) {
      return gagal(res, 409, "Reviewer masih memiliki karya sehingga tidak dapat dihapus");
    }

    await reviewer.destroy();
    return sukses(res, 200, "Reviewer dihapus");
  } catch (error) {
    console.error("reviewer.destroy:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { index, show, store, update, destroy };