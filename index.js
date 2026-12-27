require("dotenv").config({ quiet: true });
const express = require("express");
const connectDatabase = require("./config/db");
const { gagal } = require("./helpers/respon");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./docs/swagger");
const halamanChatbot = require("./views/chatbotPage");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// Di Express 5, req.body bernilai undefined jika request tidak membawa body.
// Dijadikan objek kosong supaya controller tidak error (500) dan bisa membalas 422.
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});


// Dokumentasi Swagger. Diletakkan sebelum koneksi database supaya tetap bisa dibuka
// walaupun database sedang bermasalah. Aset tampilan diambil dari CDN karena di Vercel
// file statis dari node_modules sering tidak ikut ter-deploy.
const CDN_SWAGGER = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5";
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerDocument, {
    customSiteTitle: "RisTI API Docs",
    customCssUrl: `${CDN_SWAGGER}/swagger-ui.css`,
    customJs: [`${CDN_SWAGGER}/swagger-ui-bundle.js`, `${CDN_SWAGGER}/swagger-ui-standalone-preset.js`]
  })
);

// Halaman chat untuk demo chatbot di browser (tidak butuh database).
app.get("/chatbot", (req, res) => {
  res.type("html").send(halamanChatbot);
});

// Pola Praktikum 10: database disiapkan sekali pada request pertama,
// karena di Vercel aplikasi tidak memiliki tahap "server start" yang tetap.
let databaseReady = false;
let databasePromise = null;

app.use(async (req, res, next) => {
  try {
    if (!databaseReady) {
      if (!databasePromise) {
        databasePromise = connectDatabase();
      }
      await databasePromise;
      databaseReady = true;
    }
    next();
  } catch (error) {
    console.error("Database initialization failed:", error.message);
    databasePromise = null;
    return res.status(500).json({
      success: false,
      message: "Database belum dapat diakses",
      data: null
    });
  }
});

// Cek cepat bahwa server berjalan.
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "RisTI API (Pengembangan Web Service) berjalan",
    data: null
  });
});

app.use("/api", require("./routes/api"));

// 404 dalam format JSON untuk endpoint yang tidak dikenal (pengganti halaman HTML bawaan Express).
app.use((req, res) => {
  return gagal(res, 404, "Endpoint tidak ditemukan");
});

// Error handler global: error yang tidak tertangani di controller tetap dibalas JSON.
// Express mengenali error handler dari jumlah parameternya (4), jadi "next" tetap ditulis.
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return gagal(res, 400, "Format JSON tidak valid");
  }
  if (error.type === "entity.too.large") {
    return gagal(res, 413, "Ukuran data terlalu besar");
  }
  console.error("Error tidak tertangani:", error);
  return gagal(res, 500, "Terjadi kesalahan pada server");
});

// Di Vercel, app diekspor dan dijalankan sebagai serverless function.
// Di laptop, app dijalankan langsung dengan "npm start".
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;