
const mongoose = require("mongoose");

// Daily learning activities schema
const dailyActivitiesSchema = new mongoose.Schema(
  {
    wordsCompleted: {
      type: Boolean,
      default: false,
    },

    storyCompleted: {
      type: Boolean,
      default: false,
    },

    writingCompleted: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

// Daily progress schema
const dailyProgressSchema = new mongoose.Schema(
  {
    lessonNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },

    dayNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },

    // Three daily learning activities
    activities: {
      type: dailyActivitiesSchema,
      default: () => ({}),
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

// Final lesson quiz result schema
const finalQuizSchema = new mongoose.Schema(
  {
    lessonNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },

    score: {
      type: Number,
      default: 0,
      min: 0,
      max: 20,
    },

    totalQuestions: {
      type: Number,
      default: 20,
    },

    percentage: {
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

// Active quiz session schema
const activeQuizSchema = new mongoose.Schema(
  {
    lessonNumber: {
      type: Number,
      required: true,
    },

    questions: [
      {
        wordId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Word",
          required: true,
        },

        correctOptionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Word",
          required: true,
        },

        allowedOptionIds: [
          {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Word",
          },
        ],
      },
    ],

    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

// Main progress schema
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

    finalQuizzes: {
      type: [finalQuizSchema],
      default: [],
    },

    // Store active quiz session securely
    activeQuiz: {
      type: activeQuizSchema,
      default: null,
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

    // Course payment status (required to unlock Lessons 6–10)
    hasPaid: {
      type: Boolean,
      default: false,
    },

    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },

    paidAt: {
      type: Date,
      default: null,
    },

    // Issued certificate metadata (set once when eligible)
    certificateId: {
      type: String,
      default: null,
    },

    certificateIssuedAt: {
      type: Date,
      default: null,
    },

    certificateStatus: {
      type: String,
      enum: ["pending", "issued", "revoked"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Progress", progressSchema);
