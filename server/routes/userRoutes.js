const express = require("express");

const router = express.Router();

const {
  getUserProfile,
  updateUserProfile,
  changePassword,
  getUserProgress,
} = require("../controllers/userController");

const { protect, studentOnly } = require("../middleware/auth");

// Get Logged-in Student Profile & Summary Stats
router.get("/profile", protect, studentOnly, getUserProfile);

// Update Logged-in Student Profile (name)
router.put("/profile", protect, studentOnly, updateUserProfile);

// Change Logged-in Student Password
router.put("/password", protect, studentOnly, changePassword);

// Get Logged-in Student Learning Progress
router.get("/progress", protect, studentOnly, getUserProgress);

module.exports = router;
