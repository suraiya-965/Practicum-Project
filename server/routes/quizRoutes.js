
const express = require("express");
const router = express.Router();

const {
  generateQuiz,
  submitQuiz,
} = require("../controllers/quizController");

const { protect } = require("../middleware/auth");

// Generate random 20 questions
router.get(
  "/:lessonNumber",
  protect,
  generateQuiz
);

// Submit quiz answers
router.post(
  "/:lessonNumber/submit",
  protect,
  submitQuiz
);
 console.log("QUIZ ROUTES LOADED");
module.exports = router;
