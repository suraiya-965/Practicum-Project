const mongoose = require("mongoose");
require("dotenv").config();
const Word = require("./models/Word");

async function importLesson4() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const words = require("./data/lesson-4-words-final.json");

    if (words.length !== 100) {
      throw new Error("Expected exactly 100 words.");
    }

    const existing = await Word.find({
      $or: [
        { wordNumber: { $gte: 301, $lte: 400 } },
        { word: { $in: words.map(w => w.word) } }
      ]
    }).lean();

    if (existing.length > 0) {
      throw new Error(
        `Import stopped: ${existing.length} conflicting records found.`
      );
    }

    const result = await Word.insertMany(words, { ordered: true });

    console.log("SUCCESS: Lesson 4 imported.");
    console.log("Inserted words:", result.length);
  } catch (error) {
    console.error("IMPORT FAILED:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

importLesson4();
