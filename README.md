# RisTI PWS

**RisTI (Repositori Riset Teknologi Informasi)** adalah REST API untuk menyimpan, meninjau, dan menelusuri karya ilmiah mahasiswa Teknologi Informasi (skripsi, jurnal, dan lainnya). Proyek akhir mata kuliah **Pengembangan Web Service**.

## Tautan

| | |
|---|---|
| API (Vercel) | https://0238-risti-pws.vercel.app |
| Dokumentasi Swagger | https://0238-risti-pws.vercel.app/api-docs |
| Halaman demo chatbot | https://0238-risti-pws.vercel.app/chatbot |
| ERD dan Use Case (Google Docs) | https://docs.google.com/document/d/1wKsIMW81Reye6UGPQdJM2ARZwKylfRxdq-ZbNyZ-x30/edit?usp=sharing |

## Fitur Utama

- **Autentikasi JWT** dengan access token (15 menit) dan refresh token (7 hari, disimpan sebagai hash SHA-256, dicabut saat logout).
- **Tiga role**: mahasiswa, reviewer, dan admin. Setiap endpoint dibatasi sesuai role.
- **Unggah karya PDF** (maksimal 10 MB, dicek dari tipe dan isi file `%PDF-`). Nama file diacak.
- **Penugasan reviewer otomatis**: reviewer dari universitas yang sama, diutamakan yang keahliannya sesuai kategori dan bebannya paling sedikit.
- **Review double blind**: reviewer tidak melihat nama penulis. Penolakan wajib disertai alasan (minimal 10 karakter).
- **Beranda**: hanya karya Disetujui, bisa dicari dan difilter berdasarkan universitas, jenis, dan kategori.
- **Koleksi** karya pribadi dengan catatan, dan **karya pilihan** (banner) yang dikelola admin.
- **Admin**: kelola universitas, kategori, jenis karya, akun reviewer, karya pilihan, serta dashboard statistik.
- **Chatbot AI (fitur tambahan)**: menjawab hanya berdasarkan karya Disetujui (OpenRouter, model `openrouter/free`) dan mengingat riwayat percakapan.
- Format respons seragam `{ success, message, data }` dengan kode status yang konsisten (200, 201, 400, 401, 403, 404, 409, 413, 422, 500, 502, 503, 504).

## Teknologi

Node.js, Express 5, PostgreSQL, Sequelize, JSON Web Token, bcrypt, Multer, Swagger UI (OpenAPI 3.0), Supabase (database dan storage), Vercel, OpenRouter.

## Arsitektur

Routes → Middleware (autentikasi, role, upload) → Controller → Model (Sequelize) → PostgreSQL.

| Bagian | Layanan |
|---|---|
| Kode API (serverless) | Vercel |
| Database PostgreSQL | Supabase (transaction pooler, port 6543) |
| File PDF | Supabase Storage, bucket private `karya` |
| Model AI chatbot | OpenRouter |

Di production, tabel tidak disinkronkan pada setiap cold start (mencegah bentrok `ALTER TABLE` antar-instance). Tabel dibuat atau disesuaikan sekali lewat `npm run seed`.

## Akun Demo

| Role | Email | Password |
|---|---|---|
| Admin | admin@risti.id | admin123 |
| Mahasiswa | rina@mail.com | rahasia123 |
| Reviewer | dewi@umy.ac.id | reviewer123 |

## Cara Menjalankan di Lokal

1. Clone repo, lalu jalankan `npm install`.
2. Buat database PostgreSQL kosong, misalnya `risti_pws`.
3. Salin `.env.example` menjadi `.env`, lalu isi nilainya (lihat tabel di bawah).
4. Jalankan `npm run seed` untuk membuat tabel, data universitas, dan akun admin.
5. Jalankan `npm start`, lalu buka http://localhost:3000/api-docs.

| Variabel | Keterangan |
|---|---|
| `NODE_ENV` | `development` di laptop, `production` di Vercel |
| `DB_USER`, `DB_PASS`, `DB_DATABASE`, `DB_HOST`, `DB_PORT`, `DB_DIALECT` | Koneksi PostgreSQL lokal |
| `POSTGRES_URL` | Connection string Supabase (hanya production) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Akun admin yang dibuat seeder |
| `JWT_SECRET`, `JWT_EXPIRES`, `REFRESH_EXPIRES_DAYS` | Pengaturan token |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | Chatbot |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_BUCKET` | Penyimpanan PDF. Jika kosong, file disimpan di folder `uploads/` |

## Cara Mencoba API

1. Buka `/api-docs`, lalu jalankan **POST /api/auth/login** dengan salah satu akun demo.
2. Salin `access_token`, klik **Authorize**, lalu tempel token itu.
3. Jalankan endpoint sesuai role akun tersebut.

Alur utama: admin menambah kategori, jenis karya, dan reviewer → mahasiswa registrasi lalu unggah karya → reviewer menolak (dengan alasan) atau menyetujui → karya Disetujui muncul di Beranda, bisa diunduh, dan bisa ditanyakan ke chatbot.

## Daftar Endpoint

Semua endpoint diawali `/api`. Endpoint yang butuh login memakai header `Authorization: Bearer <access_token>`.

| Method | Endpoint | Keterangan | Akses |
|---|---|---|---|
| POST | `/api/auth/register` | Registrasi mahasiswa | Publik |
| POST | `/api/auth/login` | Login mahasiswa, reviewer, atau admin | Publik |
| POST | `/api/auth/refresh` | Minta access token baru memakai refresh token | Publik |
| POST | `/api/auth/logout` | Logout (refresh token dicabut) | Semua role login |
| GET | `/api/auth/me` | Profil pengguna yang sedang login | Semua role login |
| GET | `/api/universitas` | Daftar universitas (untuk form registrasi) | Publik |
| GET | `/api/admin/universitas` | Daftar universitas beserta jumlah mahasiswa dan reviewer | Admin |
| POST | `/api/admin/universitas` | Tambah universitas | Admin |
| GET | `/api/admin/universitas/:id` | Detail universitas | Admin |
| PUT | `/api/admin/universitas/:id` | Ubah universitas | Admin |
| DELETE | `/api/admin/universitas/:id` | Hapus universitas | Admin |
| GET | `/api/kategori` | Daftar kategori | Semua role login |
| POST | `/api/kategori` | Tambah kategori | Admin |
| GET | `/api/kategori/:id` | Detail kategori | Semua role login |
| PUT | `/api/kategori/:id` | Ubah kategori | Admin |
| DELETE | `/api/kategori/:id` | Hapus kategori | Admin |
| GET | `/api/jenis-karya` | Daftar jenis karya | Semua role login |
| POST | `/api/jenis-karya` | Tambah jenis karya | Admin |
| GET | `/api/jenis-karya/:id` | Detail jenis karya | Semua role login |
| PUT | `/api/jenis-karya/:id` | Ubah jenis karya | Admin |
| DELETE | `/api/jenis-karya/:id` | Hapus jenis karya | Admin |
| GET | `/api/admin/reviewer` | Daftar reviewer | Admin |
| POST | `/api/admin/reviewer` | Tambah reviewer | Admin |
| GET | `/api/admin/reviewer/:id` | Detail reviewer | Admin |
| PUT | `/api/admin/reviewer/:id` | Ubah reviewer (password kosong berarti tidak diubah) | Admin |
| DELETE | `/api/admin/reviewer/:id` | Hapus reviewer | Admin |
| GET | `/api/karya` | Beranda: karya Disetujui, bisa dicari dan difilter | Semua role login |
| POST | `/api/karya` | Unggah karya baru; reviewer dipilih otomatis | Mahasiswa |
| GET | `/api/karya/saya` | Karya Saya: semua karya milik mahasiswa yang login | Mahasiswa |
| GET | `/api/karya/:id` | Detail karya | Semua role login |
| PUT | `/api/karya/:id` | Ubah karya milik sendiri (berkas opsional); status kembali Menunggu | Mahasiswa |
| DELETE | `/api/karya/:id` | Hapus karya milik sendiri | Mahasiswa |
| GET | `/api/karya/:id/berkas` | Unduh berkas PDF karya | Semua role login |
| GET | `/api/review/karya` | Karya yang ditugaskan ke reviewer (tanpa nama penulis) | Reviewer |
| PATCH | `/api/review/karya/:id/status` | Setujui atau tolak karya; alasan wajib jika ditolak | Reviewer |
| GET | `/api/koleksi` | Daftar koleksi | Mahasiswa |
| POST | `/api/koleksi` | Simpan karya ke koleksi | Mahasiswa |
| PUT | `/api/koleksi/:id` | Ubah catatan koleksi | Mahasiswa |
| DELETE | `/api/koleksi/:id` | Hapus dari koleksi | Mahasiswa |
| GET | `/api/karya-pilihan` | Daftar banner karya pilihan | Semua role login |
| POST | `/api/karya-pilihan` | Tambah karya pilihan | Admin |
| PUT | `/api/karya-pilihan/:id` | Ubah karya pilihan | Admin |
| DELETE | `/api/karya-pilihan/:id` | Hapus karya pilihan | Admin |
| GET | `/api/admin/stats` | Statistik ringkas dashboard admin | Admin |
| POST | `/api/chatbot` | Tanya chatbot tentang karya di RisTI | Semua role login |

Endpoint pendukung: `GET /` (status API), `GET /api-docs` (Swagger), `GET /api-docs.json` (spesifikasi OpenAPI), `GET /chatbot` (halaman demo chatbot).

## Keterbatasan

- Di Vercel, ukuran body request dibatasi sekitar **4,5 MB**, sehingga PDF di atas ukuran itu ditolak di versi online. Di lokal batasnya tetap 10 MB.
- Chatbot memakai model gratis OpenRouter, sehingga kadang lambat atau terkena batas jumlah request. Jika gagal, kirim ulang pertanyaan.

## Progress

- [x] Setup proyek Express
- [x] Koneksi PostgreSQL dengan Sequelize
- [x] Model dan relasi 9 tabel (universitas, kategori, jenis_karya, users, reviewer, karya, koleksi, karya_pilihan, refresh_tokens)
- [x] Seeder data awal: 9 universitas (PDDikti) dan akun admin
- [x] Register mahasiswa (`POST /api/auth/register`)
- [x] Login 3 peran dengan access token (JWT) dan refresh token (`POST /api/auth/login`)
- [x] Refresh token untuk access token baru (`POST /api/auth/refresh`)
- [x] Middleware autentikasi dan otorisasi role, logout, dan data akun (`POST /api/auth/logout`, `GET /api/auth/me`)
- [x] CRUDS Universitas: daftar publik dan kelola admin dengan pencarian (`/api/universitas`, `/api/admin/universitas`)
- [x] CRUDS Kategori: baca semua peran, kelola admin, dengan pencarian (`/api/kategori`)
- [x] CRUDS Jenis Karya: baca semua peran, kelola admin, dengan pencarian (`/api/jenis-karya`)
- [x] CRUDS Reviewer oleh admin dengan pencarian (`/api/admin/reviewer`)
- [x] Middleware upload PDF (Multer, maks. 10 MB, cek isi file PDF) dan penyimpanan file
- [x] Unggah karya oleh mahasiswa dengan pemilihan reviewer otomatis (`POST /api/karya`)
- [x] Daftar, pencarian, filter, detail, dan unduh PDF karya Disetujui (`GET /api/karya`, `/api/karya/:id`, `/api/karya/:id/berkas`)
- [x] Karya Saya: daftar dengan status, ubah (status kembali Menunggu), dan hapus beserta file (`/api/karya/saya`, `PUT/DELETE /api/karya/:id`)
- [x] Review karya oleh reviewer: daftar tugas per status dan setujui/tolak dengan alasan (`/api/review/karya`)
- [x] CRUDS Koleksi pribadi mahasiswa dengan catatan dan pencarian (`/api/koleksi`)
- [x] CRUDS Karya Pilihan (banner Beranda) dengan lima warna tetap dan pencarian (`/api/karya-pilihan`)
- [x] Dashboard admin: ringkasan jumlah universitas, reviewer, mahasiswa, dan karya per status (`GET /api/admin/stats`)
- [x] Penanganan error global: 404 JSON, JSON tidak valid (400), body terlalu besar (413), dan error server (500)
- [x] Setup Swagger UI di /api-docs dan dokumentasi endpoint Auth
- [x] Dokumentasi Swagger untuk semua endpoint (44 operasi)
- [x] Chatbot POST /api/chatbot (OpenRouter) yang menjawab dari karya Disetujui
- [x] Halaman chat /chatbot untuk demo chatbot di browser
- [x] Penyimpanan PDF di Supabase Storage (fallback folder lokal saat development)
- [x] Deploy ke Vercel + database dan storage Supabase: https://0238-risti-pws.vercel.app
- [x] README lengkap: fitur, teknologi, arsitektur, cara menjalankan, daftar endpoint, akun demo

## Log Progres

- **Jumat, 25 Desember 2026**: setup proyek Express, koneksi PostgreSQL dengan Sequelize, 9 model dan relasi, seeder data awal, autentikasi (register, login, refresh token, logout, middleware role), serta CRUDS universitas, kategori, dan jenis karya.
- **Sabtu, 26 Desember 2026**: CRUDS reviewer, upload PDF dengan Multer, unggah karya dengan pemilihan reviewer otomatis, daftar/cari/detail/unduh karya, Karya Saya (ubah dan hapus), review setujui/tolak, koleksi, karya pilihan, dashboard admin, dan error handler global.
- **Minggu, 27 Desember 2026**: dokumentasi Swagger di `/api-docs` untuk semua endpoint (dokumentasi lengkap ikut tergabung di commit chatbot `56f1eab`), perbaikan request tanpa body agar tidak error 500, chatbot `POST /api/chatbot` dengan OpenRouter dan halaman demo `/chatbot`, penyimpanan PDF di Supabase Storage, serta deploy ke Vercel dengan database Supabase (seeder dijalankan ke database online). Dua masalah deploy diperbaiki: (1) "Unknown constraint error" karena beberapa instance Vercel menjalankan `sync({ alter: true })` bersamaan, sehingga sinkronisasi tabel di production kini hanya lewat seeder; (2) Swagger UI kosong karena browser memblokir file CSS/JS dari CDN, sehingga file tersebut kini dilayani dari domain sendiri.
- **Senin, 28 Desember 2026**: chatbot mengingat riwayat percakapan (pola praktikum chatbot) dan penyesuaian batas token serta waktu tunggu untuk model gratis, uji alur lengkap di Vercel (admin, registrasi, unggah PDF, tolak dengan alasan, setujui, Beranda, unduh, chatbot), README lengkap, serta ERD dan Use Case di Google Docs.