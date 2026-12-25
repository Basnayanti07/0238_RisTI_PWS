require("dotenv").config({ quiet: true });
const express = require("express");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cek cepat bahwa server berjalan.
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "RisTI API (Pengembangan Web Service) berjalan",
    data: null
  });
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