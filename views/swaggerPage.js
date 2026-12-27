// Halaman Swagger UI. Tampilan diambil dari CDN dan spesifikasi dari /api-docs.json,
// jadi tidak bergantung pada file statis di node_modules (yang tidak ikut ter-deploy di Vercel)
// dan tidak bergantung pada koneksi database.
const CDN = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5";

module.exports = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RisTI API Docs</title>
  <link rel="stylesheet" href="${CDN}/swagger-ui.css">
  <style>body { margin: 0; } .swagger-ui .topbar { display: none; }</style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="${CDN}/swagger-ui-bundle.js"></script>
  <script>
    window.ui = SwaggerUIBundle({
      url: "/api-docs.json",
      dom_id: "#swagger-ui",
      deepLinking: true
    });
  </script>
</body>
</html>`;