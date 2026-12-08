
const mongoose = require("mongoose");

const wordSchema = new mongoose.Schema(
  {
    wordNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 1000,
    
    },

    word: {
      type: String,
      required: true,
      trim: true,
    },

    banglaMeaning: {
      type: String,
      required: true,
      trim: true,
    },

    englishMeaning: {
      type: String,
      required: true,
      trim: true,
    },

    partOfSpeech: {
      type: String,
      required: true,
    },

    pronunciation: {
      type: String,
      default: "",
    },

    exampleSentence: {
      type: String,
      required: true,
    },

    exampleTranslation: {
      type: String,
      required: true,
    },

    synonyms: {
      type: [String],
      default: [],
    },

    antonyms: {
      type: [String],
      default: [],
    },

    mnemonic: {
      type: String,
      default: "",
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
  },
  {
    timestamps: true,
  }
);

wordSchema.index(
  { wordNumber: 1 },
  { unique: true, sparse: true }
);

module.exports = mongoose.model("Word", wordSchema);
