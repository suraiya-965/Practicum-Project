
const express = require("express");
const router = express.Router();

const {
  testGemini,
  getDailyContent,
  generateStory,
  markStoryAsRead,
  evaluateWriting,
} = require("../controllers/geminiController");

const { protect } = require("../middleware/auth");

// Test Gemini API
router.get("/test", testGemini);

// Get saved AI story, writing evaluation, and day's target words
router.get(
  "/content/lesson/:lessonNumber/day/:dayNumber",
  protect,
  getDailyContent
);

// Generate AI Story
router.post("/generate-story", protect, generateStory);

// Mark Story as Read
router.put("/mark-story-read", protect, markStoryAsRead);

// Evaluate Student Writing
router.post("/evaluate-writing", protect, evaluateWriting);

module.exports = router;
