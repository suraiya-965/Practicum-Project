
const crypto = require("crypto");
const mongoose = require("mongoose");
const Word = require("../models/Word");
const Progress = require("../models/Progress");
const QuizQuestion = require("../models/QuizQuestion");

const generateCertificateId = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `EJ-CERT-${datePart}-${randomPart}`;
};

// Fisher-Yates shuffle
const shuffle = (array) => {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
};

// Check all 10 days completed
const hasCompletedAllDays = (userProgress, lessonNumber) => {
  const completedDays = userProgress.completedDays
    .filter(
      (day) =>
        day.lessonNumber === lessonNumber &&
        day.isCompleted
    )
    .map((day) => day.dayNumber);

  return new Set(completedDays).size === 10;
};

// Generate 20 random MCQ questions
const generateQuiz = async (req, res) => {
  try {
    const lessonNumber = Number(req.params.lessonNumber);
    const userId = req.user.id;

    if (
      !Number.isInteger(lessonNumber) ||
      lessonNumber < 1 ||
      lessonNumber > 10
    ) {
      return res.status(400).json({
        message: "Invalid lesson number.",
      });
    }

    const userProgress = await Progress.findOne({
      user: userId,
    });

    if (!userProgress) {
      return res.status(403).json({
        message: "User progress not found.",
      });
    }

    // Check lesson access
    if (!userProgress.unlockedLessons.includes(lessonNumber)) {
      return res.status(403).json({
        message: "This lesson is locked.",
      });
    }

    // Check all 10 days completed
    if (!hasCompletedAllDays(userProgress, lessonNumber)) {
      return res.status(403).json({
        message: "Complete all 10 days before starting the quiz.",
      });
    }

    // Prevent retaking completed quiz
    const existingQuiz = userProgress.finalQuizzes.find(
      (quiz) =>
        quiz.lessonNumber === lessonNumber &&
        quiz.isCompleted
    );

    if (existingQuiz) {
      return res.status(409).json({
        message: "This lesson quiz has already been completed.",
      });
    }

    // Get active admin-managed custom questions + lesson words
    const [customQuestions, words] = await Promise.all([
      QuizQuestion.find({ lessonNumber, isActive: true }).lean(),
      Word.find({ lessonNumber }).select("_id word banglaMeaning"),
    ]);

    if (customQuestions.length < 20 && words.length !== 100) {
      return res.status(400).json({
        message: "This lesson must contain 100 words or 20 custom questions.",
      });
    }

    // Prioritize custom admin questions (up to 20), then fill remaining slots from lesson words
    const selectedCustom = shuffle(customQuestions).slice(0, 20);
    const remainingSlots = 20 - selectedCustom.length;

    const customQuestionItems = selectedCustom.map((cq) => {
      const correctOpt = cq.options[cq.correctOptionIndex];
      const shuffledOptions = shuffle(cq.options);

      return {
        session: {
          wordId: cq._id,
          correctOptionId: correctOpt._id,
          allowedOptionIds: cq.options.map((opt) => opt._id),
        },
        publicQuestion: {
          wordId: cq._id.toString(),
          question: cq.question,
          isCustom: true,
          options: shuffledOptions.map((opt) => ({
            optionId: opt._id.toString(),
            meaning: opt.text,
          })),
        },
      };
    });

    const selectedWords =
      remainingSlots > 0 ? shuffle(words).slice(0, remainingSlots) : [];

    const wordQuestionItems = selectedWords.map((word) => {
      const distractors = shuffle(
        words.filter((item) => item._id.toString() !== word._id.toString())
      ).slice(0, 3);

      const optionWords = shuffle([word, ...distractors]);

      return {
        session: {
          wordId: word._id,
          correctOptionId: word._id,
          allowedOptionIds: optionWords.map((item) => item._id),
        },
        publicQuestion: {
          wordId: word._id.toString(),
          question: word.word,
          isCustom: false,
          options: optionWords.map((item) => ({
            optionId: item._id.toString(),
            meaning: item.banglaMeaning,
          })),
        },
      };
    });

    const combinedItems = shuffle([...customQuestionItems, ...wordQuestionItems]);

    const sessionQuestions = combinedItems.map((item) => item.session);
    const publicQuestions = combinedItems.map((item, index) => ({
      questionNumber: index + 1,
      ...item.publicQuestion,
    }));

    // Save active quiz session
    userProgress.activeQuiz = {
      lessonNumber,
      questions: sessionQuestions,
      createdAt: new Date(),
    };

    await userProgress.save();

    return res.status(200).json({
      message: "Quiz generated successfully.",
      lessonNumber,
      totalQuestions: 20,
      questions: publicQuestions,
    });
  } catch (error) {
    console.error("Generate quiz error:", error);

    return res.status(500).json({
      message: "Failed to generate quiz.",
    });
  }
};

// Submit quiz and calculate result
const submitQuiz = async (req, res) => {
  try {
    const userId = req.user.id;
    const lessonNumber = Number(req.params.lessonNumber);
    const { answers } = req.body;

    if (
      !Number.isInteger(lessonNumber) ||
      lessonNumber < 1 ||
      lessonNumber > 10
    ) {
      return res.status(400).json({
        message: "Invalid lesson number.",
      });
    }

    if (!Array.isArray(answers) || answers.length !== 20) {
      return res.status(400).json({
        message: "Exactly 20 answers are required.",
      });
    }

    // Validate answer format
    if (
      answers.some(
        (answer) =>
          !answer ||
          !mongoose.Types.ObjectId.isValid(answer.wordId) ||
          !mongoose.Types.ObjectId.isValid(answer.selectedOptionId)
      )
    ) {
      return res.status(400).json({
        message: "Invalid answer format.",
      });
    }

    // Prevent duplicate question IDs
    const questionIds = answers.map((answer) =>
      String(answer.wordId)
    );

    if (new Set(questionIds).size !== 20) {
      return res.status(400).json({
        message: "Duplicate questions are not allowed.",
      });
    }

    const userProgress = await Progress.findOne({
      user: userId,
    });

    if (!userProgress) {
      return res.status(404).json({
        message: "User progress not found.",
      });
    }

    // Verify lesson is unlocked
    if (!userProgress.unlockedLessons.includes(lessonNumber)) {
      return res.status(403).json({
        message: "This lesson is locked.",
      });
    }

    // Prevent resubmission
    const existingQuiz = userProgress.finalQuizzes.find(
      (quiz) =>
        quiz.lessonNumber === lessonNumber &&
        quiz.isCompleted
    );

    if (existingQuiz) {
      return res.status(409).json({
        message: "This quiz has already been submitted.",
      });
    }

    // Verify active quiz session
    const activeQuiz = userProgress.activeQuiz;

    if (
      !activeQuiz ||
      activeQuiz.lessonNumber !== lessonNumber ||
      activeQuiz.questions.length !== 20
    ) {
      return res.status(400).json({
        message: "No valid active quiz session found. Start a new quiz.",
      });
    }

    // Verify all 10 days completed
    if (!hasCompletedAllDays(userProgress, lessonNumber)) {
      return res.status(403).json({
        message: "Complete all 10 days before submitting the quiz.",
      });
    }

    const sessionQuestions = activeQuiz.questions;

    // Calculate score using server-side saved answers
    let score = 0;

    for (const sessionQuestion of sessionQuestions) {
      const submittedAnswer = answers.find(
        (answer) =>
          String(answer.wordId) ===
          sessionQuestion.wordId.toString()
      );

      if (!submittedAnswer) {
        return res.status(400).json({
          message: "All original quiz questions must be answered.",
        });
      }

      const selectedOptionId = String(
        submittedAnswer.selectedOptionId
      );

      const allowedOptions =
        sessionQuestion.allowedOptionIds.map((id) => id.toString());

      if (!allowedOptions.includes(selectedOptionId)) {
        return res.status(400).json({
          message: "Invalid option selected.",
        });
      }

      if (
        selectedOptionId ===
        sessionQuestion.correctOptionId.toString()
      ) {
        score++;
      }
    }

    const percentage = (score / 20) * 100;

    // Save completed quiz
    userProgress.finalQuizzes.push({
      lessonNumber,
      score,
      totalQuestions: 20,
      percentage,
      isCompleted: true,
      completedAt: new Date(),
    });

    // Clear active quiz session
    userProgress.activeQuiz = null;

    // Unlock next lesson: Lessons 6–10 require completed course payment
    const nextLessonNumber = lessonNumber < 10 ? lessonNumber + 1 : null;
    const requiresPaymentForNext =
      nextLessonNumber !== null &&
      nextLessonNumber >= 6 &&
      !userProgress.hasPaid;

    let unlockedNextLesson = false;

    if (nextLessonNumber !== null && !requiresPaymentForNext) {
      if (!userProgress.unlockedLessons.includes(nextLessonNumber)) {
        userProgress.unlockedLessons.push(nextLessonNumber);
        userProgress.unlockedLessons.sort((a, b) => a - b);
      }

      userProgress.currentLesson = Math.max(
        userProgress.currentLesson,
        nextLessonNumber
      );

      userProgress.currentDay = 1;
      unlockedNextLesson = true;
    }

    // Calculate aggregate score
    const completedQuizzes = userProgress.finalQuizzes.filter(
      (quiz) => quiz.isCompleted
    );

    const totalObtainedMarks = completedQuizzes.reduce(
      (total, quiz) => total + quiz.score,
      0
    );

    const totalFullMarks = completedQuizzes.reduce(
      (total, quiz) => total + quiz.totalQuestions,
      0
    );

    const overallScore =
      totalFullMarks > 0
        ? (totalObtainedMarks / totalFullMarks) * 100
        : 0;

    // Course completion
    const courseCompleted =
      lessonNumber === 10 &&
      completedQuizzes.length === 10;

    // Certificate eligibility (requires all 10 quizzes, >=70% overall, and paid access)
    const certificateEligible =
      courseCompleted &&
      overallScore >= 70 &&
      Boolean(userProgress.hasPaid) &&
      userProgress.certificateStatus !== "revoked";

    if (certificateEligible && !userProgress.certificateId) {
      userProgress.certificateId = generateCertificateId();
      userProgress.certificateIssuedAt = new Date();
      userProgress.certificateStatus = "issued";
    }

    await userProgress.save();

    return res.status(200).json({
      message: "Quiz submitted successfully.",
      lessonNumber,
      score,
      totalQuestions: 20,
      percentage,
      isCompleted: true,

      unlockedNextLesson,
      nextLesson: unlockedNextLesson ? nextLessonNumber : null,
      paymentRequired: requiresPaymentForNext,

      completedQuizCount: completedQuizzes.length,
      totalObtainedMarks,
      totalFullMarks,
      overallScore: Number(overallScore.toFixed(2)),

      courseCompleted,
      certificateEligible,
      certificateId: userProgress.certificateId || null,
      certificateIssuedAt: userProgress.certificateIssuedAt || null,
    });
  } catch (error) {
    console.error("Submit quiz error:", error);

    return res.status(500).json({
      message: "Failed to submit quiz.",
    });
  }
};

module.exports = {
  generateQuiz,
  submitQuiz,
};
