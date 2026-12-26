const { QueryTypes } = require("sequelize");
const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");
const { teks, hanyaAngka } = require("../helpers/validasi");
const { isiPdfValid } = require("../middleware/uploadMiddleware");
const penyimpanan = require("../helpers/penyimpanan");

/**
 * Validasi form unggah/ubah karya (SRS REQ-23).
 * File PDF wajib saat unggah ($fileWajib = true) dan opsional saat ubah.
 */
async function validasiForm(body, file, fileWajib) {
  const data = {
    judul: teks(body.judul),
    abstrak: teks(body.abstrak),
    tahun: teks(body.tahun),
    kategori_id: teks(body.kategori_id),
    jenis_id: teks(body.jenis_id)
  };

  if (!data.judul || !data.abstrak || !data.tahun || !data.kategori_id || !data.jenis_id || (fileWajib && !file)) {
    return { pesan: "Semua data wajib diisi" };
  }
  if (data.judul.length > 255) return { pesan: "Judul maksimal 255 karakter" };

  const tahunIni = new Date().getFullYear();
  if (!hanyaAngka(data.tahun) || Number(data.tahun) < 1901 || Number(data.tahun) > tahunIni) {
    return { pesan: "Tahun tidak valid" };
  }
  if (!hanyaAngka(data.kategori_id) || !(await db.Kategori.findByPk(Number(data.kategori_id)))) {
    return { pesan: "Kategori tidak ditemukan" };
  }
  if (!hanyaAngka(data.jenis_id) || !(await db.JenisKarya.findByPk(Number(data.jenis_id)))) {
    return { pesan: "Jenis karya tidak ditemukan" };
  }
  if (file && !isiPdfValid(file)) {
    return { pesan: "File harus berformat PDF" };
  }

  data.tahun = Number(data.tahun);
  data.kategori_id = Number(data.kategori_id);
  data.jenis_id = Number(data.jenis_id);
  return { data };
}

/**
 * Memilih reviewer dari universitas mahasiswa (SRS REQ-24, BR-12):
 * 1. keahlian sesuai kategori karya didahulukan,
 * 2. lalu jumlah karya Menunggu paling sedikit,
 * 3. bila masih sama, id terkecil.
 * Mengembalikan null bila universitas belum punya reviewer (REQ-25).
 */
async function pilihReviewer(universitasId, kategoriId) {
  const [hasil] = await db.sequelize.query(
    `SELECT r.id
       FROM reviewer r
       LEFT JOIN karya k ON k.reviewer_id = r.id AND k.status = 'Menunggu'
      WHERE r.universitas_id = :universitasId
      GROUP BY r.id, r.kategori_id
      ORDER BY (r.kategori_id = :kategoriId) DESC, COUNT(k.id) ASC, r.id ASC
      LIMIT 1`,
    { replacements: { universitasId, kategoriId }, type: QueryTypes.SELECT }
  );
  return hasil ? hasil.id : null;
}

/**
 * POST /api/karya   (mahasiswa, multipart/form-data)
 * Field: judul, abstrak, tahun, kategori_id, jenis_id, berkas (PDF maks. 10 MB).
 * Reviewer dipilih otomatis; identitas reviewer tidak dikirim ke mahasiswa (REQ-23..26, BR-13).
 */
const store = async (req, res) => {
  let namaFile = null;
  try {
    const { data, pesan } = await validasiForm(req.body, req.file, true);
    if (pesan) return gagal(res, 422, pesan);

    const mahasiswa = await db.User.findByPk(req.user.id);
    const reviewerId = await pilihReviewer(mahasiswa.universitas_id, data.kategori_id);
    if (!reviewerId) {
      return gagal(res, 422, "Belum ada reviewer di universitas");
    }

    namaFile = await penyimpanan.simpanPdf(req.file.buffer);
    const karya = await db.Karya.create({
      ...data,
      user_id: req.user.id,
      reviewer_id: reviewerId,
      berkas: namaFile,
      status: "Menunggu"
    });

    return sukses(res, 201, "Karya berhasil diunggah dan menunggu review", {
      id: karya.id,
      judul: karya.judul,
      tahun: karya.tahun,
      kategori_id: karya.kategori_id,
      jenis_id: karya.jenis_id,
      status: karya.status
    });
  } catch (error) {
    // Data gagal disimpan: file yang sudah terlanjur disimpan ikut dibuang.
    if (namaFile) await penyimpanan.hapusPdf(namaFile);
    console.error("karya.store:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { store };