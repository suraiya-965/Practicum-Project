const mongoose = require("mongoose");

const quizOptionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
    trim: true,
  },
});

const quizQuestionSchema = new mongoose.Schema(
  {
    lessonNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },

    question: {
      type: String,
      required: true,
      trim: true,
    },

    options: {
      type: [quizOptionSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 4,
        message: "Exactly 4 MCQ options are required.",
      },
      required: true,
    },

    correctOptionIndex: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
    },

    explanation: {
      type: String,
      default: "",
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

quizQuestionSchema.index({ lessonNumber: 1, isActive: 1 });

module.exports = mongoose.model("QuizQuestion", quizQuestionSchema);
