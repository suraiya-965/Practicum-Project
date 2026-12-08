
const mongoose = require("mongoose");
const Word = require("../models/Word");
const UserWord = require("../models/UserWord");

// Get All Words
const getAllWords = async (req, res) => {
  try {
    const words = await Word.find().sort({
      lessonNumber: 1,
      dayNumber: 1,
      word: 1,
    });

    return res.status(200).json({
      message: "Words fetched successfully!",
      totalWords: words.length,
      words,
    });
  } catch (error) {
    console.error("Get all words error:", error);

    return res.status(500).json({
      message: "Failed to fetch words.",
    });
  }
};

// Get Single Word
const getWordById = async (req, res) => {
  try {
    const word = await Word.findById(req.params.id);

    if (!word) {
      return res.status(404).json({
        message: "Word not found.",
      });
    }

    return res.status(200).json({
      message: "Word fetched successfully!",
      word,
    });
  } catch (error) {
    console.error("Get single word error:", error);

    return res.status(500).json({
      message: "Failed to fetch word.",
    });
  }
};

// Get Words by Lesson and Day
const getWordsByLessonAndDay = async (req, res) => {
  try {
    const { lessonNumber, dayNumber } = req.params;

    const words = await Word.find({
      lessonNumber: Number(lessonNumber),
      dayNumber: Number(dayNumber),
    }).sort({ word: 1 });

    return res.status(200).json({
      message: "Daily words fetched successfully!",
      lessonNumber: Number(lessonNumber),
      dayNumber: Number(dayNumber),
      totalWords: words.length,
      words,
    });
  } catch (error) {
    console.error("Get daily words error:", error);

    return res.status(500).json({
      message: "Failed to fetch daily words.",
    });
  }
};

// Get Logged-in User's Progress for a Lesson Day
const getDailyProgress = async (req, res) => {
  try {
    const { lessonNumber, dayNumber } = req.params;

    const words = await Word.find({
      lessonNumber: Number(lessonNumber),
      dayNumber: Number(dayNumber),
    }).select("_id");

    const wordIds = words.map((word) => word._id);

    const progress = await UserWord.find({
      user: req.user.id,
      word: { $in: wordIds },
    });

    return res.status(200).json({
      message: "Daily progress fetched successfully!",
      progress,
    });
  } catch (error) {
    console.error("Get daily progress error:", error);

    return res.status(500).json({
      message: "Failed to fetch daily progress.",
    });
  }
};

// Save or Update Word Progress
const updateWordProgress = async (req, res) => {
  try {
    const { wordId, status } = req.body;

    if (
      !wordId ||
      !mongoose.Types.ObjectId.isValid(wordId) ||
      !["learned", "weak"].includes(status)
    ) {
      return res.status(400).json({
        message: "Valid wordId and status are required.",
      });
    }

    const wordExists = await Word.findById(wordId);

    if (!wordExists) {
      return res.status(404).json({
        message: "Word not found.",
      });
    }

    const existingProgress = await UserWord.findOne({
      user: req.user.id,
      word: wordId,
    });

    const update = {
      $set: {
        status,
        lastReviewedAt: new Date(),
      },
      $setOnInsert: {
        user: req.user.id,
        word: wordId,
      },
    };

    if (status === "weak" && existingProgress?.status !== "weak") {
      update.$inc = { reviewCount: 1 };
    }

    const progress = await UserWord.findOneAndUpdate(
      {
        user: req.user.id,
        word: wordId,
      },
      update,
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    return res.status(200).json({
      message: "Word progress saved successfully!",
      progress,
    });
  } catch (error) {
    console.error("Update word progress error:", error);

    return res.status(500).json({
      message: "Failed to save word progress.",
    });
  }
};

module.exports = {
  getAllWords,
  getWordById,
  getWordsByLessonAndDay,
  getDailyProgress,
  updateWordProgress,
};
