const express = require("express");
const router = express.Router();

const auth = require("../middleware/authMiddleware");
const { uploadPdf } = require("../middleware/uploadMiddleware");
const authController = require("../controller/authController");
const universitasController = require("../controller/universitasController");
const kategoriController = require("../controller/kategoriController");
const jenisKaryaController = require("../controller/jenisKaryaController");
const reviewerController = require("../controller/reviewerController");
const karyaController = require("../controller/karyaController");
const reviewController = require("../controller/reviewController");
const koleksiController = require("../controller/koleksiController");
const karyaPilihanController = require("../controller/karyaPilihanController");
const dashboardController = require("../controller/dashboardController");
const chatbotController = require("../controller/chatbotController");

// Auth (publik)
router.post("/auth/register", authController.register);
router.post("/auth/login", authController.login);
router.post("/auth/refresh", authController.refresh);

// Auth (butuh login)
router.post("/auth/logout", auth(), authController.logout);
router.get("/auth/me", auth(), authController.me);

// Universitas (publik: untuk form registrasi dan filter)
router.get("/universitas", universitasController.index);

// Admin: kelola universitas
router.get("/admin/universitas", auth("admin"), universitasController.adminIndex);
router.get("/admin/universitas/:id", auth("admin"), universitasController.show);
router.post("/admin/universitas", auth("admin"), universitasController.store);
router.put("/admin/universitas/:id", auth("admin"), universitasController.update);
router.delete("/admin/universitas/:id", auth("admin"), universitasController.destroy);

// Kategori: baca untuk semua peran, kelola khusus admin
router.get("/kategori", auth(), kategoriController.index);
router.get("/kategori/:id", auth(), kategoriController.show);
router.post("/kategori", auth("admin"), kategoriController.store);
router.put("/kategori/:id", auth("admin"), kategoriController.update);
router.delete("/kategori/:id", auth("admin"), kategoriController.destroy);

// Jenis karya: baca untuk semua peran, kelola khusus admin
router.get("/jenis-karya", auth(), jenisKaryaController.index);
router.get("/jenis-karya/:id", auth(), jenisKaryaController.show);
router.post("/jenis-karya", auth("admin"), jenisKaryaController.store);
router.put("/jenis-karya/:id", auth("admin"), jenisKaryaController.update);
router.delete("/jenis-karya/:id", auth("admin"), jenisKaryaController.destroy);

// Admin: kelola akun reviewer
router.get("/admin/reviewer", auth("admin"), reviewerController.index);
router.get("/admin/reviewer/:id", auth("admin"), reviewerController.show);
router.post("/admin/reviewer", auth("admin"), reviewerController.store);
router.put("/admin/reviewer/:id", auth("admin"), reviewerController.update);
router.delete("/admin/reviewer/:id", auth("admin"), reviewerController.destroy);

// Karya
router.get("/karya/saya", auth("mahasiswa"), karyaController.saya);
router.get("/karya", auth(), karyaController.index);
router.get("/karya/:id", auth(), karyaController.show);
router.get("/karya/:id/berkas", auth(), karyaController.berkas);
router.post("/karya", auth("mahasiswa"), uploadPdf, karyaController.store);
router.put("/karya/:id", auth("mahasiswa"), uploadPdf, karyaController.update);
router.delete("/karya/:id", auth("mahasiswa"), karyaController.destroy);

// Review karya oleh reviewer
router.get("/review/karya", auth("reviewer"), reviewController.index);
router.patch("/review/karya/:id/status", auth("reviewer"), reviewController.ubahStatus);

// Koleksi pribadi mahasiswa
router.get("/koleksi", auth("mahasiswa"), koleksiController.index);
router.post("/koleksi", auth("mahasiswa"), koleksiController.store);
router.put("/koleksi/:id", auth("mahasiswa"), koleksiController.update);
router.delete("/koleksi/:id", auth("mahasiswa"), koleksiController.destroy);

// Karya pilihan (banner Beranda): baca untuk semua peran, kelola khusus admin
router.get("/karya-pilihan", auth(), karyaPilihanController.index);
router.post("/karya-pilihan", auth("admin"), karyaPilihanController.store);
router.put("/karya-pilihan/:id", auth("admin"), karyaPilihanController.update);
router.delete("/karya-pilihan/:id", auth("admin"), karyaPilihanController.destroy);

// Admin: ringkasan dashboard
router.get("/admin/stats", auth("admin"), dashboardController.stats);


// Chatbot (fitur tambahan): semua role yang sudah login
router.post("/chatbot", auth(), chatbotController.tanya);

module.exports = router;