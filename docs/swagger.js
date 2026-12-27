// Dokumentasi OpenAPI 3.0 untuk RisTI API.
// Dibaca oleh swagger-ui-express dan ditampilkan di /api-docs.

// Helper kecil supaya penulisan tiap endpoint tidak berulang-ulang.
function bodyJson(properties, required = []) {
  return {
    required: true,
    content: {
      "application/json": {
        // OpenAPI 3.0 tidak menerima "required" berupa array kosong.
        schema: required.length ? { type: "object", required, properties } : { type: "object", properties }
      }
    }
  };
}

function bodyForm(properties, required = []) {
  return {
    required: true,
    content: {
      "multipart/form-data": {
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
const paramId = [{ $ref: "#/components/parameters/id" }];
const paramQ = [{ $ref: "#/components/parameters/q" }];

// Field yang dipakai berulang di beberapa endpoint.
const fieldUniversitas = {
  kode_pt: { type: "string", example: "051013", description: "6 digit angka" },
  nama: { type: "string", example: "Universitas Muhammadiyah Yogyakarta" },
  singkatan: { type: "string", example: "UMY" },
  kota: { type: "string", example: "Yogyakarta" }
};
const fieldReviewer = {
  nama: { type: "string", example: "Dewi Kartika" },
  nidn: { type: "string", example: "0512038801", description: "10 digit angka" },
  universitas_id: { type: "integer", example: 1 },
  kategori_id: { type: "integer", example: 1, description: "Bidang keahlian" },
  email: { type: "string", example: "dewi@umy.ac.id" },
  password: { type: "string", example: "reviewer123", description: "Wajib saat tambah, opsional saat ubah" }
};
const fieldKarya = {
  judul: { type: "string", example: "Sistem Repositori Karya Ilmiah Berbasis REST API" },
  abstrak: { type: "string", example: "Penelitian ini membangun layanan web untuk menyimpan karya ilmiah." },
  tahun: { type: "integer", example: 2026 },
  kategori_id: { type: "integer", example: 1 },
  jenis_id: { type: "integer", example: 1 },
  berkas: { type: "string", format: "binary", description: "File PDF, maksimal 10 MB" }
};
const fieldPilihan = {
  karya_id: { type: "integer", example: 1, description: "Hanya karya berstatus Disetujui" },
  label: { type: "string", example: "Karya Terbaik 2026" },
  warna: { type: "string", enum: ["#0B6B3A", "#B8892B", "#0F7C7A", "#1F4E9E", "#7A1F2B"], example: "#0B6B3A" }
};

// Endpoint referensi (kategori dan jenis karya) polanya sama, jadi dibuat dengan satu fungsi.
function referensi(tag, nama) {
  return {
    daftar: {
      get: {
        tags: [tag], summary: `Daftar ${nama} (semua role)`, security: login, parameters: paramQ,
        responses: respons({ 200: `Daftar ${nama}`, 401: "Belum login" })
      },
      post: {
        tags: [tag], summary: `Tambah ${nama} (admin)`, security: login,
        requestBody: bodyJson({ nama: { type: "string" } }, ["nama"]),
        responses: respons({ 201: "Berhasil ditambahkan", 403: "Bukan admin", 409: "Nama sudah ada", 422: "Data tidak valid" })
      }
    },
    satu: {
      get: {
        tags: [tag], summary: `Detail ${nama}`, security: login, parameters: paramId,
        responses: respons({ 200: `Detail ${nama}`, 404: "Tidak ditemukan" })
      },
      put: {
        tags: [tag], summary: `Ubah ${nama} (admin)`, security: login, parameters: paramId,
        requestBody: bodyJson({ nama: { type: "string" } }, ["nama"]),
        responses: respons({ 200: "Berhasil diubah", 404: "Tidak ditemukan", 409: "Nama sudah ada", 422: "Data tidak valid" })
      },
      delete: {
        tags: [tag], summary: `Hapus ${nama} (admin)`, security: login, parameters: paramId,
        responses: respons({ 200: "Berhasil dihapus", 404: "Tidak ditemukan", 409: "Masih dipakai data lain" })
      }
    }
  };
}
const kategori = referensi("Kategori", "kategori");
const jenisKarya = referensi("Jenis Karya", "jenis karya");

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
    { name: "Universitas", description: "Data universitas (publik dan admin)" },
    { name: "Kategori", description: "Kategori / bidang karya" },
    { name: "Jenis Karya", description: "Skripsi, jurnal, dan jenis lainnya" },
    { name: "Reviewer", description: "Kelola akun reviewer (admin)" },
    { name: "Karya", description: "Telusur dan kelola karya ilmiah" },
    { name: "Review", description: "Peninjauan karya oleh reviewer (double blind)" },
    { name: "Koleksi", description: "Karya yang disimpan mahasiswa" },
    { name: "Karya Pilihan", description: "Banner karya pilihan di Beranda" },
    { name: "Dashboard", description: "Statistik untuk admin" },
    { name: "Chatbot", description: "Asisten AI yang menjawab dari karya Disetujui (fitur tambahan)" }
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
    },
    "/api/admin/universitas": {
      get: {
        tags: ["Universitas"], summary: "Daftar universitas beserta jumlah mahasiswa dan reviewer (admin)", security: login, parameters: paramQ,
        responses: respons({ 200: "Daftar universitas", 403: "Bukan admin" })
      },
      post: {
        tags: ["Universitas"], summary: "Tambah universitas (admin)", security: login,
        requestBody: bodyJson(fieldUniversitas, ["kode_pt", "nama", "singkatan", "kota"]),
        responses: respons({ 201: "Berhasil ditambahkan", 409: "Kode PT atau nama sudah ada", 422: "Data tidak valid" })
      }
    },
    "/api/admin/universitas/{id}": {
      get: {
        tags: ["Universitas"], summary: "Detail universitas (admin)", security: login, parameters: paramId,
        responses: respons({ 200: "Detail universitas", 404: "Tidak ditemukan" })
      },
      put: {
        tags: ["Universitas"], summary: "Ubah universitas (admin)", security: login, parameters: paramId,
        requestBody: bodyJson(fieldUniversitas, ["kode_pt", "nama", "singkatan", "kota"]),
        responses: respons({ 200: "Berhasil diubah", 404: "Tidak ditemukan", 409: "Kode PT atau nama sudah ada", 422: "Data tidak valid" })
      },
      delete: {
        tags: ["Universitas"], summary: "Hapus universitas (admin)", security: login, parameters: paramId,
        responses: respons({ 200: "Berhasil dihapus", 404: "Tidak ditemukan", 409: "Masih dipakai mahasiswa atau reviewer" })
      }
    },
    "/api/kategori": kategori.daftar,
    "/api/kategori/{id}": kategori.satu,
    "/api/jenis-karya": jenisKarya.daftar,
    "/api/jenis-karya/{id}": jenisKarya.satu,
    "/api/admin/reviewer": {
      get: {
        tags: ["Reviewer"], summary: "Daftar reviewer (admin)", security: login, parameters: paramQ,
        responses: respons({ 200: "Daftar reviewer", 403: "Bukan admin" })
      },
      post: {
        tags: ["Reviewer"], summary: "Tambah reviewer (admin)", security: login,
        requestBody: bodyJson(fieldReviewer, ["nama", "nidn", "universitas_id", "kategori_id", "email", "password"]),
        responses: respons({ 201: "Berhasil ditambahkan", 409: "Email atau NIDN sudah dipakai", 422: "Data tidak valid" })
      }
    },
    "/api/admin/reviewer/{id}": {
      get: {
        tags: ["Reviewer"], summary: "Detail reviewer (admin)", security: login, parameters: paramId,
        responses: respons({ 200: "Detail reviewer", 404: "Tidak ditemukan" })
      },
      put: {
        tags: ["Reviewer"], summary: "Ubah reviewer (admin); password kosong berarti tidak diubah", security: login, parameters: paramId,
        requestBody: bodyJson(fieldReviewer, ["nama", "nidn", "universitas_id", "kategori_id", "email"]),
        responses: respons({ 200: "Berhasil diubah", 404: "Tidak ditemukan", 409: "Email atau NIDN sudah dipakai", 422: "Data tidak valid" })
      },
      delete: {
        tags: ["Reviewer"], summary: "Hapus reviewer (admin)", security: login, parameters: paramId,
        responses: respons({ 200: "Berhasil dihapus", 404: "Tidak ditemukan", 409: "Masih memegang karya" })
      }
    },
    "/api/karya": {
      get: {
        tags: ["Karya"], summary: "Beranda: daftar karya Disetujui, bisa dicari dan difilter", security: login,
        parameters: [
          { $ref: "#/components/parameters/q" },
          { name: "universitas", in: "query", schema: { type: "integer" }, description: "Filter id universitas penulis" },
          { name: "jenis", in: "query", schema: { type: "integer" }, description: "Filter id jenis karya" },
          { name: "kategori", in: "query", schema: { type: "integer" }, description: "Filter id kategori" }
        ],
        responses: respons({ 200: "Daftar karya", 401: "Belum login" })
      },
      post: {
        tags: ["Karya"], summary: "Unggah karya baru (mahasiswa); reviewer dipilih otomatis", security: login,
        requestBody: bodyForm(fieldKarya, ["judul", "abstrak", "tahun", "kategori_id", "jenis_id", "berkas"]),
        responses: respons({ 201: "Karya diunggah dengan status Menunggu", 403: "Bukan mahasiswa", 413: "File lebih dari 10 MB", 422: "Data tidak valid atau belum ada reviewer di universitas" })
      }
    },
    "/api/karya/saya": {
      get: {
        tags: ["Karya"], summary: "Karya Saya: semua karya milik mahasiswa yang login", security: login, parameters: paramQ,
        responses: respons({ 200: "Daftar karya milik sendiri", 403: "Bukan mahasiswa" })
      }
    },
    "/api/karya/{id}": {
      get: {
        tags: ["Karya"], summary: "Detail karya", security: login, parameters: paramId,
        responses: respons({ 200: "Detail karya", 404: "Tidak ditemukan" })
      },
      put: {
        tags: ["Karya"], summary: "Ubah karya milik sendiri (berkas opsional); status kembali Menunggu", security: login, parameters: paramId,
        requestBody: bodyForm(fieldKarya, ["judul", "abstrak", "tahun", "kategori_id", "jenis_id"]),
        responses: respons({ 200: "Berhasil diubah", 403: "Bukan pemilik", 404: "Tidak ditemukan", 422: "Data tidak valid" })
      },
      delete: {
        tags: ["Karya"], summary: "Hapus karya milik sendiri", security: login, parameters: paramId,
        responses: respons({ 200: "Berhasil dihapus", 403: "Bukan pemilik", 404: "Tidak ditemukan" })
      }
    },
    "/api/karya/{id}/berkas": {
      get: {
        tags: ["Karya"], summary: "Unduh berkas PDF karya", security: login, parameters: paramId,
        responses: {
          200: { description: "File PDF", content: { "application/pdf": { schema: { type: "string", format: "binary" } } } },
          404: { description: "Karya atau berkas tidak ditemukan" }
        }
      }
    },
    "/api/review/karya": {
      get: {
        tags: ["Review"], summary: "Daftar karya yang ditugaskan ke reviewer (tanpa nama penulis)", security: login,
        parameters: [
          { name: "status", in: "query", schema: { type: "string", enum: ["Menunggu", "Disetujui", "Ditolak"] } },
          { $ref: "#/components/parameters/q" }
        ],
        responses: respons({ 200: "Jumlah per status dan daftar karya", 403: "Bukan reviewer", 422: "Status tidak valid" })
      }
    },
    "/api/review/karya/{id}/status": {
      patch: {
        tags: ["Review"], summary: "Setujui atau tolak karya; alasan wajib (min. 10 karakter) jika ditolak", security: login, parameters: paramId,
        requestBody: bodyJson(
          {
            status: { type: "string", enum: ["Disetujui", "Ditolak"], example: "Ditolak" },
            alasan: { type: "string", example: "Metodologi penelitian belum dijelaskan." }
          },
          ["status"]
        ),
        responses: respons({ 200: "Status diperbarui", 403: "Bukan reviewer karya ini", 404: "Tidak ditemukan", 422: "Status atau alasan tidak valid" })
      }
    },
    "/api/koleksi": {
      get: {
        tags: ["Koleksi"], summary: "Daftar koleksi mahasiswa", security: login, parameters: paramQ,
        responses: respons({ 200: "Daftar koleksi", 403: "Bukan mahasiswa" })
      },
      post: {
        tags: ["Koleksi"], summary: "Simpan karya ke koleksi", security: login,
        requestBody: bodyJson({ karya_id: { type: "integer", example: 1 } }, ["karya_id"]),
        responses: respons({ 201: "Disimpan ke koleksi", 404: "Karya tidak ditemukan", 409: "Sudah ada di koleksi", 422: "Data tidak valid" })
      }
    },
    "/api/koleksi/{id}": {
      put: {
        tags: ["Koleksi"], summary: "Ubah catatan koleksi", security: login, parameters: paramId,
        requestBody: bodyJson({ catatan: { type: "string", example: "Referensi bab 2" } }),
        responses: respons({ 200: "Catatan diubah", 403: "Bukan koleksi milik sendiri", 404: "Tidak ditemukan", 422: "Data tidak valid" })
      },
      delete: {
        tags: ["Koleksi"], summary: "Hapus dari koleksi", security: login, parameters: paramId,
        responses: respons({ 200: "Dihapus dari koleksi", 403: "Bukan koleksi milik sendiri", 404: "Tidak ditemukan" })
      }
    },
    "/api/karya-pilihan": {
      get: {
        tags: ["Karya Pilihan"], summary: "Daftar banner karya pilihan", security: login, parameters: paramQ,
        responses: respons({ 200: "Daftar karya pilihan", 401: "Belum login" })
      },
      post: {
        tags: ["Karya Pilihan"], summary: "Tambah karya pilihan (admin)", security: login,
        requestBody: bodyJson(fieldPilihan, ["karya_id", "label", "warna"]),
        responses: respons({ 201: "Berhasil ditambahkan", 404: "Karya tidak ditemukan", 409: "Karya sudah menjadi karya pilihan", 422: "Data tidak valid" })
      }
    },
    "/api/karya-pilihan/{id}": {
      put: {
        tags: ["Karya Pilihan"], summary: "Ubah karya pilihan (admin)", security: login, parameters: paramId,
        requestBody: bodyJson(fieldPilihan, ["karya_id", "label", "warna"]),
        responses: respons({ 200: "Berhasil diubah", 404: "Tidak ditemukan", 409: "Karya sudah menjadi karya pilihan", 422: "Data tidak valid" })
      },
      delete: {
        tags: ["Karya Pilihan"], summary: "Hapus karya pilihan (admin)", security: login, parameters: paramId,
        responses: respons({ 200: "Berhasil dihapus", 404: "Tidak ditemukan" })
      }
    },
    "/api/admin/stats": {
      get: {
        tags: ["Dashboard"], summary: "Statistik ringkas untuk dashboard admin", security: login,
                responses: respons({ 200: "Jumlah data", 403: "Bukan admin" })
      }
    },
    "/api/chatbot": {
      post: {
        tags: ["Chatbot"], summary: "Tanya chatbot tentang karya di RisTI", security: login,
                requestBody: bodyJson(
          {
            pesan: { type: "string", example: "Ada karya tentang rekayasa perangkat lunak?" },
            riwayat: {
              type: "array",
              description: "Opsional. Percakapan sebelumnya (maksimal 10 pesan terakhir dipakai)",
              items: {
                type: "object",
                properties: {
                  role: { type: "string", enum: ["user", "assistant"] },
                  content: { type: "string" }
                }
              },
              example: []
            }
          },
          ["pesan"]
        ),
        responses: respons({
          200: "Jawaban chatbot",
          401: "Belum login",
          422: "Pesan kosong, lebih dari 500 karakter, atau format riwayat salah",
          502: "Layanan AI sedang bermasalah",
          503: "API key OpenRouter belum diisi",
          504: "Layanan AI terlalu lama merespons"
        })
      }
    }
  }
};