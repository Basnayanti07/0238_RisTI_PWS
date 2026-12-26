const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");

/**
 * Penyimpanan file PDF karya.
 * Development: folder uploads/karya di laptop (tidak di-commit).
 * Production (Vercel) akan memakai cloud storage, karena disk Vercel tidak permanen.
 */
const FOLDER_LOKAL = path.join(__dirname, "..", "uploads", "karya");

/**
 * Menyimpan buffer PDF dengan nama acak, lalu mengembalikan nama filenya.
 * Nama acak tidak bisa ditebak dan tidak memuat nama atau NIM penulis (double blind, BR-13).
 */
async function simpanPdf(buffer) {
  const nama = `${crypto.randomBytes(16).toString("hex")}.pdf`;
  await fs.mkdir(FOLDER_LOKAL, { recursive: true });
  await fs.writeFile(path.join(FOLDER_LOKAL, nama), buffer);
  return nama;
}

/** Membaca isi PDF. Mengembalikan null bila file tidak ada. */
async function bacaPdf(nama) {
  try {
    return await fs.readFile(path.join(FOLDER_LOKAL, path.basename(nama)));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

/** Menghapus PDF. Tidak error bila file sudah tidak ada. */
async function hapusPdf(nama) {
  if (!nama) return;
  await fs.rm(path.join(FOLDER_LOKAL, path.basename(nama)), { force: true });
}

module.exports = { simpanPdf, bacaPdf, hapusPdf };