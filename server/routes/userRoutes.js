const express = require("express");

const router = express.Router();

const {
  getUserProfile,
  updateUserProfile,
  changePassword,
  getUserProgress,
} = require("../controllers/userController");

const { protect } = require("../middleware/auth");

// Get Logged-in User Profile & Summary Stats
router.get("/profile", protect, getUserProfile);

// Update Logged-in User Profile (name)
router.put("/profile", protect, updateUserProfile);

// Change Logged-in User Password
router.put("/password", protect, changePassword);

// Get Logged-in User Learning Progress
router.get("/progress", protect, getUserProgress);

module.exports = router;
