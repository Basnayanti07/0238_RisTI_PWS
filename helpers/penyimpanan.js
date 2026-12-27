const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

/**
 * Penyimpanan file PDF karya.
 * - Jika SUPABASE_URL dan SUPABASE_SECRET_KEY diisi: file disimpan di Supabase Storage
 *   (dipakai di Vercel, karena disk Vercel tidak permanen).
 * - Jika tidak diisi: file disimpan di folder uploads/karya di laptop (development).
 * Controller tidak perlu tahu lokasi penyimpanan, cukup memanggil tiga fungsi di bawah.
 */
const FOLDER_LOKAL = path.join(__dirname, "..", "uploads", "karya");
const BUCKET = process.env.SUPABASE_BUCKET || "karya";

// Kunci rahasia hanya dipakai di server, tidak pernah dikirim ke klien.
const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
        auth: { persistSession: false, autoRefreshToken: false }
      })
    : null;

/** Nama acak: tidak bisa ditebak dan tidak memuat nama atau NIM penulis (double blind, BR-13). */
function namaAcak() {
  return `${crypto.randomBytes(16).toString("hex")}.pdf`;
}

/** Hanya nama file yang dipakai, supaya tidak bisa keluar folder (misalnya "../.env"). */
function namaAman(nama) {
  return path.basename(String(nama));
}

/** Menyimpan buffer PDF lalu mengembalikan nama filenya. */
async function simpanPdf(buffer) {
  const nama = namaAcak();

  if (supabase) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(nama, buffer, { contentType: "application/pdf", upsert: false });
    if (error) throw new Error(`Gagal mengunggah ke Supabase Storage: ${error.message}`);
    return nama;
  }

  await fs.mkdir(FOLDER_LOKAL, { recursive: true });
  await fs.writeFile(path.join(FOLDER_LOKAL, nama), buffer);
  return nama;
}

/** Membaca isi PDF. Mengembalikan null bila file tidak ada. */
async function bacaPdf(nama) {
  if (supabase) {
    const { data, error } = await supabase.storage.from(BUCKET).download(namaAman(nama));
    if (error) {
      // Supabase membalas "not found" (status 400/404) bila file tidak ada.
      const status = Number(error.statusCode || error.status || error.originalError?.status);
      if (status === 404 || status === 400 || /not.?found/i.test(error.message)) return null;
      throw new Error(`Gagal membaca dari Supabase Storage: ${error.message}`);
    }
    return Buffer.from(await data.arrayBuffer());
  }

  try {
    return await fs.readFile(path.join(FOLDER_LOKAL, namaAman(nama)));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

/** Menghapus PDF. Tidak error bila file sudah tidak ada. */
async function hapusPdf(nama) {
  if (!nama) return;

  if (supabase) {
    const { error } = await supabase.storage.from(BUCKET).remove([namaAman(nama)]);
    if (error) throw new Error(`Gagal menghapus dari Supabase Storage: ${error.message}`);
    return;
  }

  await fs.rm(path.join(FOLDER_LOKAL, namaAman(nama)), { force: true });
}

module.exports = { simpanPdf, bacaPdf, hapusPdf };