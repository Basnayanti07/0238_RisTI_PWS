const express = require("express");
const router = express.Router();

const authController = require("../controller/authController");

// Auth
router.post("/auth/register", authController.register);
router.post("/auth/login", authController.login);
router.post("/auth/refresh", authController.refresh);

module.exports = router;