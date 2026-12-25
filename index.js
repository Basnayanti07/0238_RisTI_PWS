require("dotenv").config({ quiet: true });
const express = require("express");
const connectDatabase = require("./config/db");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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

// Di Vercel, app diekspor dan dijalankan sebagai serverless function.
app.use("/api", require("./routes/api"));
// Di laptop, app dijalankan langsung dengan "npm start".
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;