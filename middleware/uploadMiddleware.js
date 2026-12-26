const multer = require("multer");
const { gagal } = require("../helpers/respon");

/** Batas ukuran PDF karya sesuai SRS REQ-23: maksimal 10 MB. */
const UKURAN_MAKS = 10 * 1024 * 1024;

/**
 * Multer menyimpan file di memori (buffer), bukan langsung ke disk.
 * Setelah lolos validasi, controller yang menyimpannya lewat helpers/penyimpanan.js
 * (folder lokal saat development, cloud storage saat production di Vercel).
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: UKURAN_MAKS, files: 1 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "bukan_pdf"));
    }
    cb(null, true);
  }
});

/**
 * Middleware unggah satu file PDF pada field "berkas".
 * Error dari multer diubah menjadi respons JSON 422 agar formatnya sama dengan endpoint lain.
 */
function uploadPdf(req, res, next) {
  upload.single("berkas")(req, res, (error) => {
    if (!error) return next();

    if (error.code === "LIMIT_FILE_SIZE") {
      return gagal(res, 422, "Ukuran file maksimal 10 MB");
    }
    if (error.field === "bukan_pdf") {
      return gagal(res, 422, "File harus berformat PDF");
    }
    if (error instanceof multer.MulterError) {
      return gagal(res, 422, "File gagal diunggah, gunakan field berkas berisi satu file PDF");
    }
    return next(error);
  });
}

/** Memastikan isi file benar-benar PDF (diawali "%PDF-"), bukan sekadar ekstensi atau mimetype. */
function isiPdfValid(file) {
  return Boolean(file && file.buffer && file.buffer.subarray(0, 5).toString("latin1") === "%PDF-");
}

module.exports = { uploadPdf, isiPdfValid };