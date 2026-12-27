# RisTI PWS

**RisTI (Repositori Riset Teknologi Informasi)** adalah layanan web untuk menyimpan, meninjau, dan menelusuri karya ilmiah mahasiswa Teknologi Informasi lintas universitas.

Proyek ini adalah tugas akhir mata kuliah **Pengembangan Web Service**, dibangun dengan Node.js, Express.js, PostgreSQL, dan Sequelize.

> README lengkap (fitur, penggunaan API, ERD, Use Case, link deploy) akan diperbarui seiring progres.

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

## Log Progres

- **Jumat, 25 Desember 2026**: setup proyek Express, koneksi PostgreSQL dengan Sequelize, 9 model dan relasi, seeder data awal, autentikasi (register, login, refresh token, logout, middleware role), serta CRUDS universitas, kategori, dan jenis karya.
- **Sabtu, 26 Desember 2026**: CRUDS reviewer, upload PDF dengan Multer, unggah karya dengan pemilihan reviewer otomatis, daftar/cari/detail/unduh karya, Karya Saya (ubah dan hapus), review setujui/tolak, koleksi, karya pilihan, dashboard admin, dan error handler global.