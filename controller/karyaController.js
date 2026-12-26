const { Op, QueryTypes } = require("sequelize");
const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");
const { teks, hanyaAngka, idDariParam } = require("../helpers/validasi");
const { isiPdfValid } = require("../middleware/uploadMiddleware");
const penyimpanan = require("../helpers/penyimpanan");

/**
 * Relasi untuk daftar dan detail karya. Data reviewer TIDAK pernah ikut (double blind, BR-13).
 */
const RELASI_KARYA = [
  {
    model: db.User,
    as: "penulis",
    attributes: ["nama"],
    include: [{ model: db.Universitas, as: "universitas", attributes: ["id", "nama", "singkatan"] }]
  },
  { model: db.Kategori, as: "kategori", attributes: ["nama"] },
  { model: db.JenisKarya, as: "jenis", attributes: ["nama"] }
];

/** Mengubah hasil Sequelize menjadi objek datar yang sama untuk daftar dan detail. */
function bentukKarya(karya) {
  return {
    id: karya.id,
    judul: karya.judul,
    abstrak: karya.abstrak,
    tahun: karya.tahun,
    status: karya.status,
    kategori_id: karya.kategori_id,
    kategori: karya.kategori.nama,
    jenis_id: karya.jenis_id,
    jenis: karya.jenis.nama,
    penulis: karya.penulis.nama,
    universitas: karya.penulis.universitas.nama,
    universitas_singkatan: karya.penulis.universitas.singkatan,
    created_at: karya.created_at
  };
}

/**
 * Karya Disetujui boleh dilihat semua peran (REQ-15).
 * Selain itu hanya pemiliknya, reviewer yang ditugaskan, atau admin.
 * Peran ikut dicek karena id mahasiswa dan id reviewer berasal dari tabel berbeda.
 */
function bolehMelihat(karya, user) {
  return (
    karya.status === "Disetujui" ||
    user.role === "admin" ||
    (user.role === "mahasiswa" && karya.user_id === user.id) ||
    (user.role === "reviewer" && karya.reviewer_id === user.id)
  );
}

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

/**
 * GET /api/karya?q=&universitas=&jenis=&kategori=   (semua peran)
 * Beranda: cari judul atau penulis, saring universitas, jenis, dan kategori (REQ-13, REQ-14).
 * Hanya karya berstatus Disetujui (REQ-15).
 */
const index = async (req, res) => {
  try {
    const where = { status: "Disetujui" };

    const q = teks(req.query.q);
    if (q) {
      where[Op.or] = [
        { judul: { [Op.iLike]: `%${q}%` } },
        { "$penulis.nama$": { [Op.iLike]: `%${q}%` } }
      ];
    }

    // Filter berupa id. Kosong atau bukan angka berarti "Semua".
    const universitasId = idDariParam(req.query.universitas);
    const jenisId = idDariParam(req.query.jenis);
    const kategoriId = idDariParam(req.query.kategori);
    if (universitasId) where["$penulis.universitas_id$"] = universitasId;
    if (jenisId) where.jenis_id = jenisId;
    if (kategoriId) where.kategori_id = kategoriId;

    const karya = await db.Karya.findAll({
      include: RELASI_KARYA,
      where,
      order: [["created_at", "DESC"], ["id", "DESC"]]
    });
    return sukses(res, 200, "Daftar karya", karya.map(bentukKarya));
  } catch (error) {
    console.error("karya.index:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * GET /api/karya/:id   (semua peran)
 * Detail karya tanpa identitas reviewer (REQ-17). Karya yang belum Disetujui hanya bisa
 * dilihat pemilik, reviewer yang ditugaskan, atau admin; selain itu dijawab 404.
 */
const show = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const karya = id && (await db.Karya.findByPk(id, { include: RELASI_KARYA }));
    if (!karya || !bolehMelihat(karya, req.user)) {
      return gagal(res, 404, "Karya tidak ditemukan");
    }

    const data = bentukKarya(karya);

    // BR-13: selama review, identitas penulis tidak ditampilkan kepada reviewer.
    if (req.user.role === "reviewer" && karya.status !== "Disetujui") {
      delete data.penulis;
      delete data.universitas;
      delete data.universitas_singkatan;
    }

    // REQ-30: mahasiswa perlu tahu apakah karya ini sudah ada di koleksinya.
    if (req.user.role === "mahasiswa") {
      const koleksi = await db.Koleksi.findOne({ where: { user_id: req.user.id, karya_id: id } });
      data.koleksi_id = koleksi ? koleksi.id : null;
    }

    return sukses(res, 200, "Detail karya", data);
  } catch (error) {
    console.error("karya.show:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * GET /api/karya/:id/berkas   (semua peran yang boleh melihat karya)
 * Mengirim file PDF untuk diunduh (REQ-19) atau dibaca reviewer yang ditugaskan (REQ-38).
 * Nama file unduhan diambil dari judul, tanpa nama penulis, supaya PDF tetap anonim.
 */
const berkas = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const karya = id && (await db.Karya.findByPk(id));
    if (!karya || !bolehMelihat(karya, req.user)) {
      return gagal(res, 404, "Karya tidak ditemukan");
    }

    const isi = await penyimpanan.bacaPdf(karya.berkas);
    if (!isi) {
      return gagal(res, 404, "File PDF tidak ditemukan di server");
    }

    const nama = (karya.judul.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || `karya-${id}`).slice(0, 80);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${nama}.pdf"`);
    return res.status(200).send(isi);
  } catch (error) {
    console.error("karya.berkas:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * Karya milik mahasiswa yang sedang login.
 * 404 bila karya tidak ada, 403 bila karya milik mahasiswa lain (BR-11).
 */
async function karyaMilik(req, res) {
  const id = idDariParam(req.params.id);
  const karya = id && (await db.Karya.findByPk(id));
  if (!karya) {
    gagal(res, 404, "Karya tidak ditemukan");
    return null;
  }
  if (karya.user_id !== req.user.id) {
    gagal(res, 403, "Anda hanya dapat mengelola karya milik sendiri");
    return null;
  }
  return karya;
}

/**
 * GET /api/karya/saya?q=   (mahasiswa)
 * Karya milik sendiri beserta status dan alasan penolakan, tanpa identitas reviewer (REQ-22, REQ-29).
 */
const saya = async (req, res) => {
  try {
    const where = { user_id: req.user.id };
    const q = teks(req.query.q);
    if (q) where.judul = { [Op.iLike]: `%${q}%` };

    const karya = await db.Karya.findAll({
      attributes: ["id", "judul", "abstrak", "tahun", "status", "alasan_penolakan", "kategori_id", "jenis_id", "created_at", "updated_at"],
      include: [
        { model: db.Kategori, as: "kategori", attributes: ["nama"] },
        { model: db.JenisKarya, as: "jenis", attributes: ["nama"] }
      ],
      where,
      order: [["created_at", "DESC"], ["id", "DESC"]]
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
    return sukses(res, 200, "Daftar karya saya", data);
  } catch (error) {
    console.error("karya.saya:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * PUT /api/karya/:id   (mahasiswa pemilik, multipart/form-data)
 * Field sama dengan unggah; file PDF baru bersifat opsional.
 * Status kembali Menunggu, alasan penolakan dihapus, reviewer tetap sama (REQ-27, BR-11).
 */
const update = async (req, res) => {
  let fileBaru = null;
  try {
    const karya = await karyaMilik(req, res);
    if (!karya) return;

    const { data, pesan } = await validasiForm(req.body, req.file, false);
    if (pesan) return gagal(res, 422, pesan);

    const fileLama = karya.berkas;
    if (req.file) {
      fileBaru = await penyimpanan.simpanPdf(req.file.buffer);
    }

    await karya.update({
      ...data,
      berkas: fileBaru || fileLama,
      status: "Menunggu",
      alasan_penolakan: null
    });

    // File lama baru dihapus setelah data berhasil diubah.
    if (fileBaru) await penyimpanan.hapusPdf(fileLama);

    return sukses(res, 200, "Karya berhasil diubah dan menunggu review ulang", {
      id: karya.id,
      judul: karya.judul,
      tahun: karya.tahun,
      kategori_id: karya.kategori_id,
      jenis_id: karya.jenis_id,
      status: karya.status
    });
  } catch (error) {
    if (fileBaru) await penyimpanan.hapusPdf(fileBaru);
    console.error("karya.update:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * DELETE /api/karya/:id   (mahasiswa pemilik)
 * Menghapus karya beserta file PDF; koleksi dan karya pilihan terkait ikut terhapus
 * lewat ON DELETE CASCADE (REQ-28, BR-11).
 */
const destroy = async (req, res) => {
  try {
    const karya = await karyaMilik(req, res);
    if (!karya) return;

    const fileLama = karya.berkas;
    await karya.destroy();
    await penyimpanan.hapusPdf(fileLama);

    return sukses(res, 200, "Karya berhasil dihapus");
  } catch (error) {
    console.error("karya.destroy:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { index, show, berkas, store, saya, update, destroy };