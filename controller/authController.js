const bcrypt = require("bcrypt");
const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");
const { teks, emailValid, hanyaAngka } = require("../helpers/validasi");

/**
 * Data akun yang dikirim ke client. password_hash tidak pernah ikut dikirim.
 */
async function dataPengguna(id) {
  const user = await db.User.findByPk(id, {
    include: [{ model: db.Universitas, as: "universitas", attributes: ["id", "nama"] }]
  });

  return {
    id: user.id,
    nama: user.nama,
    nim: user.nim,
    email: user.email,
    role: user.role,
    universitas_id: user.universitas ? user.universitas.id : null,
    universitas: user.universitas ? user.universitas.nama : null
  };
}

/**
 * POST /api/auth/register
 * Body: nama, nim, universitas_id, email, password
 * Mendaftarkan akun mahasiswa (SRS REQ-01..03, BR-01, BR-07).
 * Peran hasil registrasi selalu mahasiswa: admin dibuat lewat seeder, reviewer dibuat admin.
 */
const register = async (req, res) => {
  try {
    const nama = teks(req.body.nama);
    const nim = teks(req.body.nim);
    const universitasId = teks(req.body.universitas_id);
    const email = teks(req.body.email).toLowerCase();
    const password = req.body.password === undefined ? "" : String(req.body.password);

    // REQ-02: data kosong, NIM bukan angka, email salah format, password kurang dari 8 karakter.
    if (!nama || !nim || !universitasId || !email || !password) {
      return gagal(res, 422, "Semua data wajib diisi");
    }
    if (!hanyaAngka(nim)) {
      return gagal(res, 422, "NIM harus berupa angka");
    }
    if (nim.length > 11) {
      return gagal(res, 422, "NIM maksimal 11 digit");
    }
    if (nama.length > 100) {
      return gagal(res, 422, "Nama maksimal 100 karakter");
    }
    if (!emailValid(email)) {
      return gagal(res, 422, "Format email tidak valid");
    }
    if (password.length < 8) {
      return gagal(res, 422, "Password minimal 8 karakter");
    }
    if (!hanyaAngka(universitasId)) {
      return gagal(res, 422, "Universitas tidak valid");
    }

    const universitas = await db.Universitas.findByPk(Number(universitasId));
    if (!universitas) {
      return gagal(res, 422, "Universitas tidak ditemukan");
    }

    // BR-07: email unik di seluruh akun (mahasiswa, admin, dan reviewer).
    const emailDipakai =
      (await db.User.findOne({ where: { email } })) ||
      (await db.Reviewer.findOne({ where: { email } }));
    if (emailDipakai) {
      return gagal(res, 409, "Email sudah terdaftar");
    }

    // BR-07: NIM unik.
    if (await db.User.findOne({ where: { nim } })) {
      return gagal(res, 409, "NIM sudah terdaftar");
    }

    // SRS 5.3: password disimpan sebagai hash bcrypt.
    const user = await db.User.create({
      universitas_id: universitas.id,
      nama,
      nim,
      email,
      password_hash: await bcrypt.hash(password, 10),
      role: "mahasiswa"
    });

    return sukses(res, 201, "Registrasi berhasil, silakan masuk", await dataPengguna(user.id));
  } catch (error) {
    // Dua pendaftaran bersamaan dengan email/NIM sama tetap ditolak oleh UNIQUE di database.
    if (error.name === "SequelizeUniqueConstraintError") {
      return gagal(res, 409, "Email atau NIM sudah terdaftar");
    }
    console.error("register:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { register };