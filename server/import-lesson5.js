
require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Word = require("./models/Word");

async function importLesson5() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected!");

    const filePath = path.join(
      __dirname,
      "data",
      "lesson-5-words-final.json"
    );

    const words = JSON.parse(fs.readFileSync(filePath, "utf8"));

    // Basic validation
    if (words.length !== 100) {
      throw new Error("Lesson 5 must contain exactly 100 words.");
    }

    if (words.some(w => w.lessonNumber !== 5)) {
      throw new Error("Invalid lesson number.");
    }

    const numbers = words.map(w => w.wordNumber);

    if (
      Math.min(...numbers) !== 401 ||
      Math.max(...numbers) !== 500 ||
      new Set(numbers).size !== 100
    ) {
      throw new Error("Invalid or duplicate word numbers.");
    }

    for (let day = 1; day <= 10; day++) {
      const count = words.filter(w => w.dayNumber === day).length;

      if (count !== 10) {
        throw new Error(`Day ${day} must contain exactly 10 words.`);
      }
    }

    // Check database conflicts
    const existing = await Word.find({
      $or: [
        { wordNumber: { $gte: 401, $lte: 500 } },
        { word: { $in: words.map(w => w.word) } }
      ]
    }).select("word wordNumber");

    if (existing.length > 0) {
      throw new Error(
        `Import stopped! ${existing.length} existing conflicts found.`
      );
    }

    // Insert only; never update or delete existing records
    await Word.insertMany(words, { ordered: true });

    console.log("SUCCESS: Lesson 5 imported!");
    console.log("Inserted words: 100");

    const total = await Word.countDocuments();
    console.log("Total words in database:", total);

  } catch (error) {
    console.error("IMPORT FAILED:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

importLesson5();
