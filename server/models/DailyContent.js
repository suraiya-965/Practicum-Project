
const mongoose = require("mongoose");

const dailyContentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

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

    story: {
      title: {
        type: String,
        default: "",
      },
      content: {
        type: String,
        default: "",
      },
      banglaMeaning: {
        type: String,
        default: "",
      },
      vocabularyExplanation: [
        {
          word: String,
          meaning: String,
          example: String,
        },
      ],
      isRead: {
        type: Boolean,
        default: false,
      },
      generatedAt: {
        type: Date,
        default: null,
      },
    },

    writing: {
      submission: {
        type: String,
        default: "",
      },
      correctedText: {
        type: String,
        default: "",
      },
      grammarFeedback: {
        type: [String],
        default: [],
      },
      spellingFeedback: {
        type: [String],
        default: [],
      },
      vocabularyFeedback: {
        type: [String],
        default: [],
      },
      suggestions: {
        type: [String],
        default: [],
      },
      score: {
        type: Number,
        min: 0,
        max: 100,
        default: null,
      },
      evaluatedAt: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  }
);

dailyContentSchema.index(
  { user: 1, lessonNumber: 1, dayNumber: 1 },
  { unique: true }
);

module.exports = mongoose.model("DailyContent", dailyContentSchema);
