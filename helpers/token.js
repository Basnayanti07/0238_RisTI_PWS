const crypto = require("crypto");
const jwt = require("jsonwebtoken");

/**
 * Access token: JWT berumur pendek (JWT_EXPIRES, misalnya 15m) berisi id dan role.
 * Dikirim di header Authorization: Bearer <token> pada setiap request terproteksi.
 */
function buatAccessToken(id, role) {
  return jwt.sign({ sub: id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES || "15m"
  });
}

/** Lama berlaku access token dalam detik, dibaca dari token itu sendiri. */
function masaAccessToken(accessToken) {
  const isi = jwt.decode(accessToken);
  return isi.exp - isi.iat;
}

/**
 * Refresh token: string acak berumur panjang (REFRESH_EXPIRES_DAYS hari) untuk meminta
 * access token baru tanpa login ulang. Bukan JWT, sehingga bisa dicabut saat logout.
 */
function buatRefreshToken() {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Yang disimpan di database hanya hash SHA-256 dari refresh token, sehingga token
 * asli tidak bisa dipakai walaupun isi database bocor.
 */
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function kedaluwarsaRefreshToken() {
  const hari = Number(process.env.REFRESH_EXPIRES_DAYS || 7);
  return new Date(Date.now() + hari * 24 * 60 * 60 * 1000);
}

module.exports = { buatAccessToken, masaAccessToken, buatRefreshToken, hashToken, kedaluwarsaRefreshToken };