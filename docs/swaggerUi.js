const express = require("express");
const swaggerDocument = require("./swagger");
const { gagal } = require("../helpers/respon");

/**
 * Halaman dokumentasi Swagger UI.
 * - GET /api-docs.json          : spesifikasi OpenAPI
 * - GET /api-docs               : halaman Swagger UI
 * - GET /api-docs/aset/:nama    : file CSS/JS Swagger UI
 *
 * File CSS/JS diambil server dari CDN lalu dikirim dari domain kita sendiri (same-origin),
 * karena browser memblokir file CDN yang dimuat langsung dari halaman di Vercel
 * (ERR_BLOCKED_BY_RESPONSE). Hasilnya disimpan di memori supaya CDN hanya dihubungi sekali.
 * Semua route ini tidak membutuhkan database.
 */
const router = express.Router();

const CDN = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5";
const ASET = {
  "swagger-ui.css": "text/css",
  "swagger-ui-bundle.js": "application/javascript"
};
const cacheAset = {};

const halaman = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RisTI API Docs</title>
  <link rel="stylesheet" href="/api-docs/aset/swagger-ui.css">
  <style>body { margin: 0; } .swagger-ui .topbar { display: none; }</style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="/api-docs/aset/swagger-ui-bundle.js"></script>
  <script>
    window.ui = SwaggerUIBundle({
      url: "/api-docs.json",
      dom_id: "#swagger-ui",
      deepLinking: true
    });
  </script>
</body>
</html>`;

router.get("/api-docs.json", (req, res) => {
  res.json(swaggerDocument);
});

router.get(["/api-docs", "/api-docs/"], (req, res) => {
  res.type("html").send(halaman);
});

router.get("/api-docs/aset/:nama", async (req, res) => {
  const nama = req.params.nama;
  const tipe = ASET[nama];
  if (!tipe) {
    return gagal(res, 404, "Endpoint tidak ditemukan");
  }

  try {
    if (!cacheAset[nama]) {
      const balasan = await fetch(`${CDN}/${nama}`, { signal: AbortSignal.timeout(10000) });
      if (!balasan.ok) throw new Error(`CDN membalas ${balasan.status}`);
      cacheAset[nama] = Buffer.from(await balasan.arrayBuffer());
    }
    res.set("Cache-Control", "public, max-age=86400");
    return res.type(tipe).send(cacheAset[nama]);
  } catch (error) {
    console.error("swagger aset:", error.message);
    return gagal(res, 502, "Tampilan dokumentasi tidak dapat dimuat, coba lagi");
  }
});

module.exports = router;