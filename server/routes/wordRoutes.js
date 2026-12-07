const express = require("express");

const router = express.Router();

const {
  getAllWords,
  getWordById,
  getWordsByLessonAndDay,
} = require("../controllers/wordController");

// Get all vocabulary words
router.get("/", getAllWords);

// Get words by lesson and day
router.get("/lesson/:lessonNumber/day/:dayNumber", getWordsByLessonAndDay);

// Get a single word by ID
router.get("/:id", getWordById);

module.exports = router;