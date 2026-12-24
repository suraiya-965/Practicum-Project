
const express = require("express");
const router = express.Router();

const {
  getAllWords,
  searchWords,
  getWordById,
  getWordsByLessonAndDay,
  getDailyProgress,
  updateWordProgress,
  completeDailyDay,
  updateDailyActivity,
} = require("../controllers/wordController");

const { protect } = require("../middleware/auth");

// Get all words
router.get("/", getAllWords);

// Search words by English or Bangla meaning (must be before /:id)
router.get("/search", searchWords);

// Get words by lesson and day
router.get(
  "/lesson/:lessonNumber/day/:dayNumber",
  getWordsByLessonAndDay
);

// Get daily progress
router.get(
  "/progress/lesson/:lessonNumber/day/:dayNumber",
  protect,
  getDailyProgress
);

// Update word progress
router.put("/progress", protect, updateWordProgress);

// Update AI Story / AI Writing activity
router.put(
  "/activity",
  protect,
  updateDailyActivity
);

// Complete daily activities
router.post(
  "/complete-day",
  protect,
  completeDailyDay
);

// Get a single word
router.get("/:id", getWordById);

module.exports = router;
