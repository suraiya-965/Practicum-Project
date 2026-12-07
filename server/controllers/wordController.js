const Word = require("../models/Word");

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

module.exports = {
  getAllWords,
  getWordById,
  getWordsByLessonAndDay,
};