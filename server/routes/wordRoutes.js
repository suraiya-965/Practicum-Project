
const express = require("express");
const router = express.Router();

const {
  getAllWords,
  getWordById,
  getWordsByLessonAndDay,
  getDailyProgress,
  updateWordProgress,
} = require("../controllers/wordController");

const { protect } = require("../middleware/auth");

// Get all vocabulary words
router.get("/", getAllWords);

// Get words by lesson and day
router.get(
  "/lesson/:lessonNumber/day/:dayNumber",
  getWordsByLessonAndDay
);

// Get logged-in user's daily progress
router.get(
  "/progress/lesson/:lessonNumber/day/:dayNumber",
  protect,
  getDailyProgress
);

// Save or update word progress
router.put("/progress", protect, updateWordProgress);

// Get a single word by ID (keep this last)
router.get("/:id", getWordById);

module.exports = router;
