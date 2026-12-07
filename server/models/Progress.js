const mongoose = require("mongoose");

const dailyProgressSchema = new mongoose.Schema(
  {
    lessonNumber: {
      type: Number,
      required: true,
    },

    dayNumber: {
      type: Number,
      required: true,
    },

    quizScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    isCompleted: {
      type: Boolean,
      default: false,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const progressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    completedDays: {
      type: [dailyProgressSchema],
      default: [],
    },

    currentLesson: {
      type: Number,
      default: 1,
    },

    currentDay: {
      type: Number,
      default: 1,
    },

    unlockedLessons: {
      type: [Number],
      default: [1],
    },

    totalWordsLearned: {
      type: Number,
      default: 0,
    },

    streak: {
      type: Number,
      default: 0,
    },

    lastActivityDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Progress", progressSchema);