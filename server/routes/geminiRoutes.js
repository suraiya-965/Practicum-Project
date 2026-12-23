
const express = require("express");
const router = express.Router();

const {
  testGemini,
  generateStory,
  markStoryAsRead,
  evaluateWriting,
} = require("../controllers/geminiController");

const { protect } = require("../middleware/auth");

// Test Gemini API
router.get("/test", testGemini);

// Generate AI Story
router.post("/generate-story", protect, generateStory);

// Mark Story as Read
router.put("/mark-story-read", protect, markStoryAsRead);

// Evaluate Student Writing
router.post("/evaluate-writing", protect, evaluateWriting);

module.exports = router;
