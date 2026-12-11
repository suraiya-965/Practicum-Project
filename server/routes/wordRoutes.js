
const express = require("express");
const router = express.Router();

const {
  getAllWords,
  getWordById,
  getWordsByLessonAndDay,
  getDailyProgress,
  updateWordProgress,
  completeDailyDay,
} = require("../controllers/wordController");

const { protect } = require("../middleware/auth");

router.get("/", getAllWords);

router.get(
  "/lesson/:lessonNumber/day/:dayNumber",
  getWordsByLessonAndDay
);

router.get(
  "/progress/lesson/:lessonNumber/day/:dayNumber",
  protect,
  getDailyProgress
);

router.put("/progress", protect, updateWordProgress);

router.post("/complete-day", protect, completeDailyDay);

router.get("/:id", getWordById);

module.exports = router;
