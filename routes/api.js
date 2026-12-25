const express = require("express");
const router = express.Router();

const authController = require("../controller/authController");

// Auth
router.post("/auth/register", authController.register);

module.exports = router;