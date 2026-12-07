const mongoose = require("mongoose");

const lessonSchema = new mongoose.Schema(
  {
    lessonNumber: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
      max: 10,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    difficulty: {
      type: String,
      enum: [
        "Beginner",
        "Elementary",
        "Intermediate",
        "Upper-Intermediate",
        "Advanced",
      ],
      required: true,
    },

    startWord: {
      type: Number,
      required: true,
    },

    endWord: {
      type: Number,
      required: true,
    },

    isLocked: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Lesson", lessonSchema);