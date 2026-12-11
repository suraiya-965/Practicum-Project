
const mongoose = require("mongoose");
const Word = require("../models/Word");
const UserWord = require("../models/UserWord");
const Progress = require("../models/Progress");

// Get all words
const getAllWords = async (req, res) => {
  try {
    const words = await Word.find().sort({
      lessonNumber: 1,
      dayNumber: 1,
      wordNumber: 1,
    });

    res.status(200).json(words);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch words",
      error: error.message,
    });
  }
};

// Get a single word
const getWordById = async (req, res) => {
  try {
    const word = await Word.findById(req.params.id);

    if (!word) {
      return res.status(404).json({
        message: "Word not found",
      });
    }

    res.status(200).json(word);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch word",
      error: error.message,
    });
  }
};

// Get words by lesson and day
const getWordsByLessonAndDay = async (req, res) => {
  try {
    const lessonNumber = Number(req.params.lessonNumber);
    const dayNumber = Number(req.params.dayNumber);

    const words = await Word.find({
      lessonNumber,
      dayNumber,
    }).sort({ wordNumber: 1 });

    res.status(200).json(words);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch daily words",
      error: error.message,
    });
  }
};

// Complete a day after viewing all 10 words
const completeDailyDay = async (req, res) => {
  try {
    const userId = req.user.id;
    const lessonNumber = Number(req.body.lessonNumber);
    const dayNumber = Number(req.body.dayNumber);

    if (
      !Number.isInteger(lessonNumber) ||
      lessonNumber < 1 ||
      lessonNumber > 10 ||
      !Number.isInteger(dayNumber) ||
      dayNumber < 1 ||
      dayNumber > 10
    ) {
      return res.status(400).json({
        message: "Invalid lesson or day number",
      });
    }

    const totalWords = await Word.countDocuments({
      lessonNumber,
      dayNumber,
    });

    if (totalWords !== 10) {
      return res.status(400).json({
        message: "This day does not contain exactly 10 words",
      });
    }

    let userProgress = await Progress.findOne({
      user: userId,
    });

    if (!userProgress) {
      userProgress = await Progress.create({
        user: userId,
      });
    }

    const existingDay = userProgress.completedDays.find(
      (day) =>
        day.lessonNumber === lessonNumber &&
        day.dayNumber === dayNumber
    );

    if (!existingDay) {
      userProgress.completedDays.push({
        lessonNumber,
        dayNumber,
        quizScore: 0,
        isCompleted: true,
        completedAt: new Date(),
      });
    } else {
      existingDay.isCompleted = true;
      existingDay.completedAt =
        existingDay.completedAt || new Date();
    }

    await userProgress.save();

    res.status(200).json({
      message: "Day completed successfully",
      isCompleted: true,
      lessonNumber,
      dayNumber,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to complete day",
      error: error.message,
    });
  }
};

// Get daily progress including saved day completion
const getDailyProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const lessonNumber = Number(req.params.lessonNumber);
    const dayNumber = Number(req.params.dayNumber);

    const words = await Word.find({
      lessonNumber,
      dayNumber,
    }).select("_id");

    const wordIds = words.map((word) => word._id);

    // Get user's word progress
    const progress = await UserWord.find({
      user: userId,
      word: { $in: wordIds },
    }).populate("word");

    const learnedCount = progress.filter(
      (item) => item.status === "learned"
    ).length;

    // Get user's saved daily completion
    const userProgress = await Progress.findOne({
      user: userId,
    });

    const completedDay = userProgress?.completedDays.find(
      (day) =>
        day.lessonNumber === lessonNumber &&
        day.dayNumber === dayNumber
    );

    res.status(200).json({
      message: "Daily progress fetched successfully",
      lessonNumber,
      dayNumber,
      totalWords: words.length,
      learnedCount,
      isCompleted: completedDay?.isCompleted || false,
      completedAt: completedDay?.completedAt || null,
      progress,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch daily progress",
      error: error.message,
    });
  }
};

// Update word progress
const updateWordProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { wordId, status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(wordId)) {
      return res.status(400).json({
        message: "Invalid word ID",
      });
    }

    if (!["learned", "weak"].includes(status)) {
      return res.status(400).json({
        message: "Status must be learned or weak",
      });
    }

    const word = await Word.findById(wordId);

    if (!word) {
      return res.status(404).json({
        message: "Word not found",
      });
    }

    const existingProgress = await UserWord.findOne({
      user: userId,
      word: wordId,
    });

    const update = {
      status,
      lastReviewedAt: new Date(),
    };

    if (existingProgress) {
      if (existingProgress.status !== status) {
        update.reviewCount =
          (existingProgress.reviewCount || 0) + 1;
      }
    } else {
      update.reviewCount = 1;
    }

    const savedProgress = await UserWord.findOneAndUpdate(
      {
        user: userId,
        word: wordId,
      },
      {
        $set: update,
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      message: "Word progress updated successfully",
      progress: savedProgress,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update word progress",
      error: error.message,
    });
  }
};

module.exports = {
  getAllWords,
  getWordById,
  getWordsByLessonAndDay,
  getDailyProgress,
  updateWordProgress,
  completeDailyDay,
};
