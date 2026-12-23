require("dotenv").config();
const mongoose = require("mongoose");
const fs = require("fs");
const Word = require("./models/Word");

async function importLesson3() {
  try {
    const words = JSON.parse(
      fs.readFileSync("./data/lesson-3-words-corrected.json", "utf8")
    );

    if (words.length !== 100) {
      throw new Error(`Expected 100 words, found ${words.length}`);
    }

    if (words.some(w => w.lessonNumber !== 3)) {
      throw new Error("Invalid lesson number found");
    }

    const numbers = words.map(w => w.wordNumber);
    if (new Set(numbers).size !== 100 ||
        numbers.some(n => n < 201 || n > 300)) {
      throw new Error("Invalid or duplicate wordNumber found");
    }

    for (let day = 1; day <= 10; day++) {
      if (words.filter(w => w.dayNumber === day).length !== 10) {
        throw new Error(`Day ${day} does not have exactly 10 words`);
      }
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const existing = await Word.find({
      $or: [
        { wordNumber: { $gte: 201, $lte: 300 } },
        { word: { $in: words.map(w => w.word) } }
      ]
    }).lean();

    if (existing.length > 0) {
      throw new Error(`Safety check failed: ${existing.length} conflicts found`);
    }

    const inserted = await Word.insertMany(words, { ordered: true });

    console.log("SUCCESS: Lesson 3 imported.");
    console.log("Inserted words:", inserted.length);

  } catch (error) {
    console.log("Import failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

importLesson3();
