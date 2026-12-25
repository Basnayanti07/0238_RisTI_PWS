const express = require("express");
const router = express.Router();

const auth = require("../middleware/authMiddleware");
const authController = require("../controller/authController");
const universitasController = require("../controller/universitasController");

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

module.exports = router;