const express = require("express");

const router = express.Router();

const { getUserProfile } = require("../controllers/userController");
const { protect } = require("../middleware/auth");

// Get Logged-in User Profile
router.get("/profile", protect, getUserProfile);

module.exports = router;