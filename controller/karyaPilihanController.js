const { Op } = require("sequelize");
const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");
const { teks, hanyaAngka, idDariParam } = require("../helpers/validasi");

/**
 * Karya pilihan: banner berlabel dan berwarna di Beranda (SRS 3.16).
 * Daftar bisa dibaca semua peran; tambah, ubah, dan hapus hanya admin.
 */

/** Lima warna tetap banner (REQ-61, BR-08): Hijau UMY, Emas, Teal, Biru, Marun. */
const WARNA = ["#0B6B3A", "#B8892B", "#0F7C7A", "#1F4E9E", "#7A1F2B"];

/**
 * Validasi body karya pilihan (REQ-61, REQ-62, BR-08):
 * hanya karya Disetujui, satu karya satu banner, warna dari lima warna tetap.
 * Mengembalikan { data } atau { status, pesan }.
 */
async function validasi(body, kecualiId = null) {
  const karyaId = teks(body.karya_id);
  const label = teks(body.label);
  const warna = teks(body.warna).toUpperCase();

  if (!karyaId || !hanyaAngka(karyaId)) return { status: 422, pesan: "Karya wajib dipilih" };
  if (!label) return { status: 422, pesan: "Label wajib diisi" };
  if (label.length > 50) return { status: 422, pesan: "Label maksimal 50 karakter" };
  if (!WARNA.includes(warna)) {
    return { status: 422, pesan: "Warna banner harus salah satu dari lima warna tetap" };
  }

  const karya = await db.Karya.findByPk(Number(karyaId));
  if (!karya) return { status: 404, pesan: "Karya tidak ditemukan" };
  if (karya.status !== "Disetujui") {
    return { status: 422, pesan: "Hanya karya berstatus Disetujui yang dapat menjadi karya pilihan" };
  }

  const bukanDiriSendiri = kecualiId ? { id: { [Op.ne]: kecualiId } } : {};
  if (await db.KaryaPilihan.findOne({ where: { karya_id: karya.id, ...bukanDiriSendiri } })) {
    return { status: 409, pesan: "Karya ini sudah menjadi karya pilihan" };
  }

  return { data: { karya_id: karya.id, label, warna } };
}

/**
 * GET /api/karya-pilihan?q=   (semua peran)
 * Banner di Beranda (REQ-12). Selain admin, hanya karya Disetujui yang tampil (REQ-15).
 * REQ-64: cari berdasarkan label atau judul karya.
 */
const index = async (req, res) => {
  try {
    const where = {};
    if (req.user.role !== "admin") where["$karya.status$"] = "Disetujui";

    const q = teks(req.query.q);
    if (q) {
      where[Op.or] = [
        { label: { [Op.iLike]: `%${q}%` } },
        { "$karya.judul$": { [Op.iLike]: `%${q}%` } }
      ];
    }

    const pilihan = await db.KaryaPilihan.findAll({
      where,
      include: [
        {
          model: db.Karya,
          as: "karya",
          attributes: ["judul", "tahun", "status"],
          include: [
            {
              model: db.User,
              as: "penulis",
              attributes: ["nama"],
              include: [{ model: db.Universitas, as: "universitas", attributes: ["singkatan"] }]
            }
          ]
        }
      ],
      order: [["id", "DESC"]]
    });

    const data = pilihan.map((p) => ({
      id: p.id,
      karya_id: p.karya_id,
      label: p.label,
      warna: p.warna,
      judul: p.karya.judul,
      tahun: p.karya.tahun,
      status: p.karya.status,
      penulis: p.karya.penulis.nama,
      universitas: p.karya.penulis.universitas.singkatan
    }));
    return sukses(res, 200, "Daftar karya pilihan", data);
  } catch (error) {
    console.error("karyaPilihan.index:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** POST /api/karya-pilihan   (admin)   Body: karya_id, label, warna */
const store = async (req, res) => {
  try {
    const { data, status, pesan } = await validasi(req.body);
    if (pesan) return gagal(res, status, pesan);

    const pilihan = await db.KaryaPilihan.create(data);
    return sukses(res, 201, "Karya pilihan ditambahkan", pilihan);
  } catch (error) {
    console.error("karyaPilihan.store:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** PUT /api/karya-pilihan/:id   (admin)   Body: karya_id, label, warna */
const update = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const pilihan = id && (await db.KaryaPilihan.findByPk(id));
    if (!pilihan) {
      return gagal(res, 404, "Karya pilihan tidak ditemukan");
    }

    const { data, status, pesan } = await validasi(req.body, id);
    if (pesan) return gagal(res, status, pesan);

    await pilihan.update(data);
    return sukses(res, 200, "Karya pilihan diperbarui", pilihan);
  } catch (error) {
    console.error("karyaPilihan.update:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/** DELETE /api/karya-pilihan/:id   (admin)   (REQ-63) */
const destroy = async (req, res) => {
  try {
    const id = idDariParam(req.params.id);
    const pilihan = id && (await db.KaryaPilihan.findByPk(id));
    if (!pilihan) {
      return gagal(res, 404, "Karya pilihan tidak ditemukan");
    }

    await pilihan.destroy();
    return sukses(res, 200, "Karya pilihan dihapus");
  } catch (error) {
    console.error("karyaPilihan.destroy:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { index, store, update, destroy };