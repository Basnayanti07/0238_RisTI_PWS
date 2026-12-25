const express = require("express");
const router = express.Router();

const auth = require("../middleware/authMiddleware");
const authController = require("../controller/authController");

// Auth (publik)
router.post("/auth/register", authController.register);
router.post("/auth/login", authController.login);
router.post("/auth/refresh", authController.refresh);

// Auth (butuh login)
router.post("/auth/logout", auth(), authController.logout);
router.get("/auth/me", auth(), authController.me);

module.exports = router;