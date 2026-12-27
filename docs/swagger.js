// Dokumentasi OpenAPI 3.0 untuk RisTI API.
// Dibaca oleh swagger-ui-express dan ditampilkan di /api-docs.

// Helper kecil supaya penulisan tiap endpoint tidak berulang-ulang.
function bodyJson(properties, required = []) {
  return {
    required: true,
    content: {
      "application/json": {
        schema: { type: "object", required, properties }
      }
    }
  };
}

function respons(daftar) {
  const hasil = {};
  for (const [kode, keterangan] of Object.entries(daftar)) {
    hasil[kode] = {
      description: keterangan,
      content: { "application/json": { schema: { $ref: "#/components/schemas/Respon" } } }
    };
  }
  return hasil;
}

const login = [{ bearerAuth: [] }];

module.exports = {
  openapi: "3.0.3",
  info: {
    title: "RisTI API",
    version: "1.0.0",
    description:
      "Repositori Riset Teknologi Informasi. Backend Express + PostgreSQL untuk mata kuliah " +
      "Pengembangan Web Service.\n\n" +
      "Cara mencoba endpoint yang butuh login: jalankan **POST /api/auth/login**, salin " +
      "`access_token` dari respons, klik tombol **Authorize**, lalu tempel token tersebut."
  },
  servers: [{ url: "/", description: "Server yang sedang dibuka" }],
  tags: [
    { name: "Auth", description: "Registrasi, login, refresh token, logout" },
    { name: "Universitas", description: "Data universitas (publik dan admin)" }
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" }
    },
    schemas: {
      Respon: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Berhasil" },
          data: { nullable: true }
        }
      }
    },
    parameters: {
      id: { name: "id", in: "path", required: true, schema: { type: "integer" }, example: 1 },
      q: { name: "q", in: "query", required: false, schema: { type: "string" }, description: "Kata kunci pencarian" }
    }
  },
  paths: {
    "/api/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Registrasi mahasiswa",
        requestBody: bodyJson(
          {
            nama: { type: "string", example: "Rina Lestari" },
            nim: { type: "string", example: "20230140238" },
            universitas_id: { type: "integer", example: 1 },
            email: { type: "string", example: "rina@mail.com" },
            password: { type: "string", example: "rahasia123" }
          },
          ["nama", "nim", "universitas_id", "email", "password"]
        ),
        responses: respons({ 201: "Registrasi berhasil", 409: "Email atau NIM sudah terdaftar", 422: "Data tidak valid" })
      }
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Login mahasiswa, reviewer, atau admin",
        requestBody: bodyJson(
          {
            email: { type: "string", example: "admin@risti.id" },
            password: { type: "string", example: "admin123" }
          },
          ["email", "password"]
        ),
        responses: respons({ 200: "Login berhasil, berisi access_token dan refresh_token", 401: "Email atau password salah", 422: "Data tidak lengkap" })
      }
    },
    "/api/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Minta access token baru memakai refresh token",
        requestBody: bodyJson({ refresh_token: { type: "string" } }, ["refresh_token"]),
        responses: respons({ 200: "Token baru", 401: "Refresh token tidak valid atau kedaluwarsa" })
      }
    },
    "/api/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Logout (refresh token dicabut)",
        security: login,
        requestBody: bodyJson({ refresh_token: { type: "string" } }, ["refresh_token"]),
        responses: respons({ 200: "Logout berhasil", 401: "Belum login" })
      }
    },
    "/api/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Profil pengguna yang sedang login",
        security: login,
        responses: respons({ 200: "Data profil", 401: "Belum login" })
      }
    },
    "/api/universitas": {
      get: {
        tags: ["Universitas"],
        summary: "Daftar universitas (publik, untuk form registrasi)",
        parameters: [{ $ref: "#/components/parameters/q" }],
        responses: respons({ 200: "Daftar universitas" })
      }
    }
  }
};