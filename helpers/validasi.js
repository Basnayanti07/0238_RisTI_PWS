// Fungsi bantu validasi input yang dipakai di banyak controller.

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Mengambil nilai teks dari body: dibersihkan spasinya, "" jika kosong atau tidak dikirim.
function teks(nilai) {
  if (nilai === undefined || nilai === null) return "";
  return String(nilai).trim();
}

function emailValid(email) {
  return email.length <= 100 && POLA_EMAIL.test(email);
}

function hanyaAngka(nilai) {
  return /^\d+$/.test(nilai);
}

// Mengambil id dari parameter URL (misalnya /universitas/:id). null jika bukan bilangan bulat positif.
function idDariParam(nilai) {
  return /^[1-9]\d{0,9}$/.test(String(nilai)) ? Number(nilai) : null;
}

module.exports = { teks, emailValid, hanyaAngka, idDariParam };