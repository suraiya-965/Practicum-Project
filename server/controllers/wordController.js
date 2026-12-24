
const mongoose = require("mongoose");
const Word = require("../models/Word");
const UserWord = require("../models/UserWord");
const Progress = require("../models/Progress");

// Check whether all three activities are completed
const checkDayCompletion = (dayProgress) => {
  const activities = dayProgress.activities || {};

  const allCompleted =
    activities.wordsCompleted === true &&
    activities.storyCompleted === true &&
    activities.writingCompleted === true;

  dayProgress.isCompleted = allCompleted;

  if (allCompleted && !dayProgress.completedAt) {
    dayProgress.completedAt = new Date();
  }

  if (!allCompleted) {
    dayProgress.completedAt = null;
  }

  return allCompleted;
};

// Update streak only once when a day becomes completed
const updateDayCompletionAndStreak = (dayProgress, userProgress) => {
  const wasCompleted = dayProgress.isCompleted === true;

  const isCompleted = checkDayCompletion(dayProgress);

  // Increase streak only on the first transition to completed
  if (isCompleted && !wasCompleted) {
    userProgress.streak = (userProgress.streak || 0) + 1;
    userProgress.lastActivityDate = new Date();
  }

  return isCompleted;
};

// Find or create daily progress
const getOrCreateDayProgress = async (
  userProgress,
  lessonNumber,
  dayNumber
) => {
  let dayProgress = userProgress.completedDays.find(
    (day) =>
      day.lessonNumber === lessonNumber &&
      day.dayNumber === dayNumber
  );

  if (!dayProgress) {
    userProgress.completedDays.push({
      lessonNumber,
      dayNumber,
      activities: {
        wordsCompleted: false,
        storyCompleted: false,
        writingCompleted: false,
      },
      quizScore: 0,
      isCompleted: false,
      completedAt: null,
    });

    dayProgress = userProgress.completedDays.find(
      (day) =>
        day.lessonNumber === lessonNumber &&
        day.dayNumber === dayNumber
    );
  }

  return dayProgress;
};

// Validate lesson and day numbers
const validateLessonAndDay = (lessonNumber, dayNumber) => {
  return (
    Number.isInteger(lessonNumber) &&
    lessonNumber >= 1 &&
    lessonNumber <= 10 &&
    Number.isInteger(dayNumber) &&
    dayNumber >= 1 &&
    dayNumber <= 10
  );
};

// Check whether the lesson is unlocked
const checkLessonAccess = async (userProgress, lessonNumber) => {
  return userProgress.unlockedLessons.includes(lessonNumber);
};

// Update Word activity automatically after all 10 words are learned
const updateWordsActivity = async (
  userId,
  lessonNumber,
  dayNumber,
  userProgress
) => {
  const words = await Word.find({
    lessonNumber,
    dayNumber,
  }).distinct("_id");

  const totalWords = words.length;

  const learnedCount = await UserWord.countDocuments({
    user: userId,
    status: "learned",
    word: { $in: words },
  });

  const dayProgress = await getOrCreateDayProgress(
    userProgress,
    lessonNumber,
    dayNumber
  );

  dayProgress.activities.wordsCompleted =
    totalWords === 10 && learnedCount === 10;

  updateDayCompletionAndStreak(dayProgress, userProgress);

  return {
    totalWords,
    learnedCount,
    dayProgress,
  };
};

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

const searchWords = async (req, res) => {
  try {
    const query = typeof req.query.q === "string" ? req.query.q.trim() : "";

    if (!query || query.length < 2) {
      return res.status(200).json({
        success: true,
        word: null,
      });
    }

    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const exactRegex = new RegExp(`^${escaped}$`, "i");
    const prefixRegex = new RegExp(`^${escaped}`, "i");
    const partialRegex = new RegExp(escaped, "i");

    const fields =
      "wordNumber word banglaMeaning englishMeaning partOfSpeech pronunciation exampleSentence exampleTranslation synonyms antonyms mnemonic lessonNumber dayNumber";

    // 1. Exact match on English word or Bangla meaning
    let match = await Word.findOne({
      $or: [{ word: exactRegex }, { banglaMeaning: exactRegex }],
    }).select(fields);

    // 2. Prefix match on English word
    if (!match) {
      match = await Word.findOne({ word: prefixRegex })
        .sort({ wordNumber: 1 })
        .select(fields);
    }

    // 3. Partial match on English word or Bangla meaning only
    if (!match) {
      match = await Word.findOne({
        $or: [{ word: partialRegex }, { banglaMeaning: partialRegex }],
      })
        .sort({ wordNumber: 1 })
        .select(fields);
    }

    return res.status(200).json({
      success: true,
      word: match || null,
    });
  } catch (error) {
    console.error("Search words error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to search vocabulary.",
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

    if (!validateLessonAndDay(lessonNumber, dayNumber)) {
      return res.status(400).json({
        message: "Invalid lesson or day number",
      });
    }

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

// Update daily activity: AI Story or AI Writing
const updateDailyActivity = async (req, res) => {
  try {
    const userId = req.user.id;

    const lessonNumber = Number(req.body.lessonNumber);
    const dayNumber = Number(req.body.dayNumber);
    const { activityType, completed } = req.body;

    if (!validateLessonAndDay(lessonNumber, dayNumber)) {
      return res.status(400).json({
        message: "Invalid lesson or day number",
      });
    }

    if (!["story", "writing"].includes(activityType)) {
      return res.status(400).json({
        message: "Activity must be story or writing",
      });
    }

    if (completed !== true) {
      return res.status(400).json({
        message: "Activity can only be marked completed after finishing it",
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

    const isUnlocked = await checkLessonAccess(
      userProgress,
      lessonNumber
    );

    if (!isUnlocked) {
      return res.status(403).json({
        message: "This lesson is locked",
      });
    }

    // Story and Writing require all 10 words to be learned first
    const words = await Word.find({
      lessonNumber,
      dayNumber,
    }).distinct("_id");

    const learnedCount = await UserWord.countDocuments({
      user: userId,
      word: { $in: words },
      status: "learned",
    });

    if (learnedCount !== 10) {
      return res.status(400).json({
        message: "Please complete all 10 words first",
        learnedCount,
        requiredWords: 10,
      });
    }

    const dayProgress = await getOrCreateDayProgress(
      userProgress,
      lessonNumber,
      dayNumber
    );

    if (activityType === "story") {
      dayProgress.activities.storyCompleted = true;
    }

    if (activityType === "writing") {
      dayProgress.activities.writingCompleted = true;
    }

    const isCompleted = updateDayCompletionAndStreak(
      dayProgress,
      userProgress
    );

    await userProgress.save();

    res.status(200).json({
      message: "Daily activity updated successfully",
      lessonNumber,
      dayNumber,
      activityType,
      activities: dayProgress.activities,
      isCompleted,
      streak: userProgress.streak,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update daily activity",
      error: error.message,
    });
  }
};

// Complete a day after all 10 words are learned
const completeDailyDay = async (req, res) => {
  try {
    const userId = req.user.id;
    const lessonNumber = Number(req.body.lessonNumber);
    const dayNumber = Number(req.body.dayNumber);

    if (!validateLessonAndDay(lessonNumber, dayNumber)) {
      return res.status(400).json({
        message: "Invalid lesson or day number",
      });
    }

    const words = await Word.find({
      lessonNumber,
      dayNumber,
    }).distinct("_id");

    if (words.length !== 10) {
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

    const isUnlocked = await checkLessonAccess(
      userProgress,
      lessonNumber
    );

    if (!isUnlocked) {
      return res.status(403).json({
        message: "This lesson is locked",
      });
    }

    const learnedCount = await UserWord.countDocuments({
      user: userId,
      word: { $in: words },
      status: "learned",
    });

    if (learnedCount !== 10) {
      return res.status(400).json({
        message: "Please learn all 10 words first",
        learnedCount,
        requiredWords: 10,
      });
    }

    const dayProgress = await getOrCreateDayProgress(
      userProgress,
      lessonNumber,
      dayNumber
    );

    dayProgress.activities.wordsCompleted = true;

    const isCompleted = updateDayCompletionAndStreak(
      dayProgress,
      userProgress
    );

    await userProgress.save();

    res.status(200).json({
      message: isCompleted
        ? "Day completed successfully"
        : "Words completed. Finish the remaining activities.",
      activities: dayProgress.activities,
      isCompleted,
      lessonNumber,
      dayNumber,
      streak: userProgress.streak,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to complete day",
      error: error.message,
    });
  }
};

// Get daily progress including all three activities
const getDailyProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const lessonNumber = Number(req.params.lessonNumber);
    const dayNumber = Number(req.params.dayNumber);

    if (!validateLessonAndDay(lessonNumber, dayNumber)) {
      return res.status(400).json({
        message: "Invalid lesson or day number",
      });
    }

    const words = await Word.find({
      lessonNumber,
      dayNumber,
    }).select("_id");

    const wordIds = words.map((word) => word._id);

    const wordProgress = await UserWord.find({
      user: userId,
      word: { $in: wordIds },
    }).populate("word");

    const learnedCount = wordProgress.filter(
      (item) => item.status === "learned"
    ).length;

    let userProgress = await Progress.findOne({
      user: userId,
    });

    let dayProgress = null;

    if (userProgress) {
      dayProgress = await getOrCreateDayProgress(
        userProgress,
        lessonNumber,
        dayNumber
      );

      // Keep words activity synchronized with actual word progress
      dayProgress.activities.wordsCompleted =
        words.length === 10 && learnedCount === 10;

      updateDayCompletionAndStreak(dayProgress, userProgress);

      await userProgress.save();
    }

    const activities = dayProgress?.activities || {
      wordsCompleted: false,
      storyCompleted: false,
      writingCompleted: false,
    };

    const completedActivities = [
      activities.wordsCompleted,
      activities.storyCompleted,
      activities.writingCompleted,
    ].filter(Boolean).length;

    res.status(200).json({
      message: "Daily progress fetched successfully",
      lessonNumber,
      dayNumber,
      totalWords: words.length,
      learnedCount,
      activities,
      completedActivities,
      totalActivities: 3,
      dailyProgressPercentage: Math.round(
        (completedActivities / 3) * 100
      ),
      isCompleted: dayProgress?.isCompleted || false,
      completedAt: dayProgress?.completedAt || null,
      streak: userProgress?.streak || 0,
      progress: wordProgress,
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

    let userProgress = await Progress.findOne({
      user: userId,
    });

    if (!userProgress) {
      userProgress = await Progress.create({
        user: userId,
      });
    }

    const isUnlocked = await checkLessonAccess(
      userProgress,
      word.lessonNumber
    );

    if (!isUnlocked) {
      return res.status(403).json({
        message: "This lesson is locked",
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

    // Automatically update the 10-word activity
    await updateWordsActivity(
      userId,
      word.lessonNumber,
      word.dayNumber,
      userProgress
    );

    await userProgress.save();

    res.status(200).json({
      message: "Word progress updated successfully",
      progress: savedProgress,
      streak: userProgress.streak || 0,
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
  searchWords,
  getWordById,
  getWordsByLessonAndDay,
  getDailyProgress,
  updateWordProgress,
  completeDailyDay,
  updateDailyActivity,
};
