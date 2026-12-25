const { Op, literal } = require("sequelize");
const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");
const { teks, hanyaAngka, idDariParam } = require("../helpers/validasi");

/** Kondisi pencarian ?q= pada kode PT, nama, singkatan, atau kota (tidak peka huruf besar/kecil). */
function kondisiCari(q) {
  if (!q) return {};
  const pola = `%${q}%`;
  return {
    [Op.or]: [
      { kode_pt: { [Op.iLike]: pola } },
      { nama: { [Op.iLike]: pola } },
      { singkatan: { [Op.iLike]: pola } },
      { kota: { [Op.iLike]: pola } }
    ]
  };
}

/**
 * Validasi body universitas untuk tambah dan ubah.
 * Mengembalikan { data } jika valid, atau { pesan } jika tidak.
 */
function validasiUniversitas(body) {
  const data = {
    kode_pt: teks(body.kode_pt),
    nama: teks(body.nama),
    singkatan: teks(body.singkatan),
    kota: teks(body.kota)
  };

  if (!data.kode_pt || !data.nama || !data.singkatan || !data.kota) {
    return { pesan: "Kode PT, nama, singkatan, dan kota wajib diisi" };
  }
  if (data.kode_pt.length !== 6 || !hanyaAngka(data.kode_pt)) {
    return { pesan: "Kode PT harus 6 digit angka sesuai PDDikti" };
  }
  if (data.nama.length > 150) return { pesan: "Nama universitas maksimal 150 karakter" };
  if (data.singkatan.length > 20) return { pesan: "Singkatan maksimal 20 karakter" };
  if (data.kota.length > 50) return { pesan: "Kota maksimal 50 karakter" };

  return { data };
}

/** BR-09: kode PT dan nama universitas tidak boleh sama dengan universitas lain. */
async function cekDuplikat(data, kecualiId = null) {
  const bukanDiriSendiri = kecualiId ? { id: { [Op.ne]: kecualiId } } : {};

  if (await db.Universitas.findOne({ where: { kode_pt: data.kode_pt, ...bukanDiriSendiri } })) {
    return "Kode PT sudah terdaftar";
  }
  if (await db.Universitas.findOne({ where: { nama: { [Op.iLike]: data.nama }, ...bukanDiriSendiri } })) {
    return "Nama universitas sudah terdaftar";
  }
  return null;
}

/**
 * GET /api/universitas?q=   (publik)
 * Daftar universitas untuk form registrasi dan filter beranda (SRS REQ-01, REQ-13).
 */
const index = async (req, res) => {
  try {
    const universitas = await db.Universitas.findAll({
      attributes: ["id", "kode_pt", "nama", "singkatan", "kota"],
      where: kondisiCari(teks(req.query.q)),
      order: [["nama", "ASC"]]
    });
    return sukses(res, 200, "Daftar universitas", universitas);
  } catch (error) {
    console.error("universitas.index:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * GET /api/admin/universitas?q=   (admin)
 * Daftar universitas beserta jumlah mahasiswa dan reviewer di setiap universitas.
 */
const adminIndex = async (req, res) => {
  try {
    const universitas = await db.Universitas.findAll({
      attributes: [
        "id", "kode_pt", "nama", "singkatan", "kota",
        [literal('(SELECT COUNT(*) FROM users u WHERE u.universitas_id = "Universitas"."id")::int'), "jumlah_mahasiswa"],
        [literal('(SELECT COUNT(*) FROM reviewer r WHERE r.universitas_id = "Universitas"."id")::int'), "jumlah_reviewer"]
      ],
      where: kondisiCari(teks(req.query.q)),
      order: [["nama", "ASC"]]
    });
    return sukses(res, 200, "Daftar universitas", universitas);
  } catch (error) {
    console.error("universitas.adminIndex:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** GET /api/admin/universitas/:id   (admin) */
const show = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const universitas = id && (await db.Universitas.findByPk(id));
    if (!universitas) {
      return gagal(res, 404, "Universitas tidak ditemukan");
    }
    return sukses(res, 200, "Detail universitas", universitas);
  } catch (error) {
    console.error("universitas.show:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** POST /api/admin/universitas   (admin) */
const store = async (req, res) => {
  try {
    const { data, pesan } = validasiUniversitas(req.body);
    if (pesan) return gagal(res, 422, pesan);

    const duplikat = await cekDuplikat(data);
    if (duplikat) return gagal(res, 409, duplikat);

    const universitas = await db.Universitas.create(data);
    return sukses(res, 201, "Universitas ditambahkan", universitas);
  } catch (error) {
    console.error("universitas.store:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** PUT /api/admin/universitas/:id   (admin) */
const update = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const universitas = id && (await db.Universitas.findByPk(id));
    if (!universitas) {
      return gagal(res, 404, "Universitas tidak ditemukan");
    }

    const { data, pesan } = validasiUniversitas(req.body);
    if (pesan) return gagal(res, 422, pesan);

    const duplikat = await cekDuplikat(data, id);
    if (duplikat) return gagal(res, 409, duplikat);

    await universitas.update(data);
    return sukses(res, 200, "Universitas diperbarui", universitas);
  } catch (error) {
    console.error("universitas.update:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * DELETE /api/admin/universitas/:id   (admin)
 * BR-10: universitas yang masih dipakai mahasiswa atau reviewer tidak boleh dihapus.
 */
const destroy = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const universitas = id && (await db.Universitas.findByPk(id));
    if (!universitas) {
      return gagal(res, 404, "Universitas tidak ditemukan");
    }

    const dipakai =
      (await db.User.count({ where: { universitas_id: id } })) +
      (await db.Reviewer.count({ where: { universitas_id: id } }));
    if (dipakai > 0) {
      return gagal(res, 409, "Universitas masih memiliki mahasiswa atau reviewer");
    }

    await universitas.destroy();
    return sukses(res, 200, "Universitas dihapus");
  } catch (error) {
    console.error("universitas.destroy:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { index, adminIndex, show, store, update, destroy };