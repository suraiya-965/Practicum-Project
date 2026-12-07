const mongoose = require("mongoose");

const userWordSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    word: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Word",
      required: true,
    },

    status: {
      type: String,
      enum: ["weak", "bookmarked", "learned"],
      required: true,
    },

    reviewCount: {
      type: Number,
      default: 0,
    },

    lastReviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userWordSchema.index(
  { user: 1, word: 1 },
  { unique: true }
);

module.exports = mongoose.model("UserWord", userWordSchema);