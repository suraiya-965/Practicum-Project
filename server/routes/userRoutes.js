
const express = require("express");

const router = express.Router();

const {
  getUserProfile,
  getUserProgress,
} = require("../controllers/userController");

const { protect } = require("../middleware/auth");

// Get Logged-in User Profile
router.get("/profile", protect, getUserProfile);

// Get Logged-in User Learning Progress
router.get("/progress", protect, getUserProgress);

module.exports = router;
