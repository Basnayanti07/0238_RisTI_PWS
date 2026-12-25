const bcrypt = require("bcrypt");
const { Op } = require("sequelize");
const db = require("../models");
const { sukses, gagal } = require("../helpers/respon");
const { teks, emailValid, hanyaAngka } = require("../helpers/validasi");
const token = require("../helpers/token");

/**
 * Data akun yang dikirim ke client. password_hash tidak pernah ikut dikirim.
 * Mahasiswa dan admin ada di tabel users, reviewer ada di tabel reviewer.
 */
async function dataPengguna(id, role) {
  const model = role === "reviewer" ? db.Reviewer : db.User;
  const akun = await model.findByPk(id, {
    include: [{ model: db.Universitas, as: "universitas", attributes: ["id", "nama"] }]
  });

  return {
    id: akun.id,
    nama: akun.nama,
    nim: role === "reviewer" ? null : akun.nim,
    email: akun.email,
    role,
    universitas_id: akun.universitas ? akun.universitas.id : null,
    universitas: akun.universitas ? akun.universitas.nama : null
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

    return sukses(res, 201, "Registrasi berhasil, silakan masuk", await dataPengguna(user.id, "mahasiswa"));
  } catch (error) {
    // Dua pendaftaran bersamaan dengan email/NIM sama tetap ditolak oleh UNIQUE di database.
    if (error.name === "SequelizeUniqueConstraintError") {
      return gagal(res, 409, "Email atau NIM sudah terdaftar");
    }
    console.error("register:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * POST /api/auth/login
 * Body: email, password
 * Satu form login untuk tiga peran (SRS REQ-05..07). Akun dicari di tabel users
 * (mahasiswa dan admin), lalu di tabel reviewer. Peran ditentukan dari data akun.
 * Mengembalikan access token, refresh token, dan data pengguna.
 */
const login = async (req, res) => {
  try {
    const email = teks(req.body.email).toLowerCase();
    const password = req.body.password === undefined ? "" : String(req.body.password);

    if (!email || !password) {
      return gagal(res, 422, "Email dan password wajib diisi");
    }
    if (!emailValid(email)) {
      return gagal(res, 422, "Format email tidak valid");
    }

    let akun = null;

    // 1) Tabel users: mahasiswa dan admin.
    const user = await db.User.findOne({ where: { email } });
    if (user && (await bcrypt.compare(password, user.password_hash))) {
      akun = { id: user.id, role: user.role };
    }

    // 2) Tabel reviewer (email unik di kedua tabel, BR-07).
    if (!user) {
      const reviewer = await db.Reviewer.findOne({ where: { email } });
      if (reviewer && (await bcrypt.compare(password, reviewer.password_hash))) {
        akun = { id: reviewer.id, role: "reviewer" };
      }
    }

    // REQ-06: pesan sama untuk email tidak terdaftar dan password salah,
    // agar tidak membocorkan email mana yang terdaftar.
    if (!akun) {
      return gagal(res, 401, "Email atau password salah");
    }

    // Refresh token yang sudah kedaluwarsa dibersihkan setiap ada login.
    await db.RefreshToken.destroy({ where: { expires_at: { [Op.lt]: new Date() } } });

    const refreshToken = token.buatRefreshToken();
    await db.RefreshToken.create({
      user_id: akun.role === "reviewer" ? null : akun.id,
      reviewer_id: akun.role === "reviewer" ? akun.id : null,
      token_hash: token.hashToken(refreshToken),
      expires_at: token.kedaluwarsaRefreshToken()
    });

    const accessToken = token.buatAccessToken(akun.id, akun.role);

    return sukses(res, 200, "Login berhasil", {
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: "Bearer",
      expires_in: token.masaAccessToken(accessToken),
      user: await dataPengguna(akun.id, akun.role)
    });
  } catch (error) {
    console.error("login:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * POST /api/auth/refresh
 * Body: refresh_token
 * Menerbitkan access token baru tanpa login ulang (SRS REQ-08). Jika refresh token
 * tidak dikenal atau sudah kedaluwarsa, client harus login ulang (REQ-09).
 */
const refresh = async (req, res) => {
  try {
    const refreshToken = teks(req.body.refresh_token);
    if (!refreshToken) {
      return gagal(res, 401, "Sesi berakhir, silakan masuk kembali");
    }

    const tersimpan = await db.RefreshToken.findOne({
      where: { token_hash: token.hashToken(refreshToken) },
      include: [{ model: db.User, as: "user", attributes: ["id", "role"] }]
    });

    if (!tersimpan) {
      return gagal(res, 401, "Sesi berakhir, silakan masuk kembali");
    }
    if (tersimpan.expires_at < new Date()) {
      await tersimpan.destroy();
      return gagal(res, 401, "Sesi berakhir, silakan masuk kembali");
    }

    // Pemilik token: reviewer (reviewer_id) atau mahasiswa/admin (user_id, peran dari tabel users).
    const [id, role] = tersimpan.reviewer_id
      ? [tersimpan.reviewer_id, "reviewer"]
      : [tersimpan.user.id, tersimpan.user.role];

    const accessToken = token.buatAccessToken(id, role);

    return sukses(res, 200, "Token diperbarui", {
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: token.masaAccessToken(accessToken)
    });
  } catch (error) {
    console.error("refresh:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * POST /api/auth/logout   (butuh access token)
 * Body: refresh_token
 * Menghapus refresh token milik akun yang sedang login dari database (SRS REQ-10),
 * sehingga token itu tidak bisa dipakai lagi untuk meminta access token baru.
 */
const logout = async (req, res) => {
  try {
    const refreshToken = teks(req.body.refresh_token);
    const kolomPemilik = req.user.role === "reviewer" ? "reviewer_id" : "user_id";

    if (refreshToken) {
      await db.RefreshToken.destroy({
        where: { token_hash: token.hashToken(refreshToken), [kolomPemilik]: req.user.id }
      });
    }

    return sukses(res, 200, "Berhasil keluar");
  } catch (error) {
    console.error("logout:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

/**
 * GET /api/auth/me   (butuh access token)
 * Data akun yang sedang login, dipakai halaman profil.
 */
const me = async (req, res) => {
  try {
    const model = req.user.role === "reviewer" ? db.Reviewer : db.User;
    if (!(await model.findByPk(req.user.id))) {
      return gagal(res, 401, "Akun tidak ditemukan, silakan masuk kembali");
    }
    return sukses(res, 200, "Data akun", await dataPengguna(req.user.id, req.user.role));
  } catch (error) {
    console.error("me:", error);
    return gagal(res, 500, "Terjadi kesalahan pada server");
  }
};

module.exports = { register, login, refresh, logout, me };